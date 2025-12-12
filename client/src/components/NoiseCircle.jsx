import { useRef, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Vector2 } from 'three';

// --- Background Noise Shader (Unchanged) ---
const bgFragmentShader = `
uniform float uTime;
uniform vec2 uMouse;
uniform float uGrainStrength;

varying vec2 vUv;

vec3 permute(vec3 x) { return mod(((x*34.0)+1.0)*x, 289.0); }

float snoise(vec2 v){
  const vec4 C = vec4(0.211324865405187, 0.366025403784439,
           -0.577350269189626, 0.024390243902439);
  vec2 i  = floor(v + dot(v, C.yy) );
  vec2 x0 = v -   i + dot(i, C.xx);
  vec2 i1;
  i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;
  i = mod(i, 289.0);
  vec3 p = permute( permute( i.y + vec3(0.0, i1.y, 1.0 ))
  + i.x + vec3(0.0, i1.x, 1.0 ));
  vec3 m = max(0.5 - vec3(dot(x0,x0), dot(x12.xy,x12.xy), dot(x12.zw,x12.zw)), 0.0);
  m = m*m ;
  m = m*m ;
  vec3 x = 2.0 * fract(p * C.www) - 1.0;
  vec3 h = abs(x) - 0.5;
  vec3 ox = floor(x + 0.5);
  vec3 a0 = x - ox;
  m *= 1.79284291400159 - 0.85373472095314 * ( a0*a0 + h*h );
  vec3 g;
  g.x  = a0.x  * x0.x  + h.x  * x0.y;
  g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}

void main() {
    vec2 uv = vUv;
    vec2 pos = uv * 2.0 - 1.0;
    float dist = distance(pos, uMouse);
    float interaction = smoothstep(0.6, 0.0, dist);
    
    float staticGrain = snoise(uv * 800.0);
    float dynamicNoise = snoise(uv * 300.0 + uTime * 2.0 + interaction * 2.0);
    
    float grain = mix(
        staticGrain * 0.15,
        dynamicNoise * 0.3 + 0.1,
        interaction
    );
    
    vec3 color = vec3(0.98);
    color -= vec3(grain * uGrainStrength);

    gl_FragColor = vec4(color, 1.0);
}
`;

const bgVertexShader = `
varying vec2 vUv;
varying vec2 vUv_screen;
void main() {
  vUv = uv;
  vUv_screen = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

// --- Donut SDF Shader (New) ---
const donutVertexShader = `
uniform vec2 uOffset;

varying vec2 vUv;

void main() {
  vUv = uv;
  // Apply offset to position the donut at top-right
  gl_Position = vec4(position.xy + uOffset, 0.0, 1.0);
}
`;

const donutFragmentShader = `
uniform float uTime;
uniform vec2 uMouse;

varying vec2 vUv;
varying vec2 vUv_screen;

// Reuse simplex noise
vec3 permute(vec3 x) { return mod(((x*34.0)+1.0)*x, 289.0); }
float snoise(vec2 v){
  const vec4 C = vec4(0.211324865405187, 0.366025403784439,
           -0.577350269189626, 0.024390243902439);
  vec2 i  = floor(v + dot(v, C.yy) );
  vec2 x0 = v -   i + dot(i, C.xx);
  vec2 i1;
  i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;
  i = mod(i, 289.0);
  vec3 p = permute( permute( i.y + vec3(0.0, i1.y, 1.0 ))
  + i.x + vec3(0.0, i1.x, 1.0 ));
  vec3 m = max(0.5 - vec3(dot(x0,x0), dot(x12.xy,x12.xy), dot(x12.zw,x12.zw)), 0.0);
  m = m*m ;
  m = m*m ;
  vec3 x = 2.0 * fract(p * C.www) - 1.0;
  vec3 h = abs(x) - 0.5;
  vec3 ox = floor(x + 0.5);
  vec3 a0 = x - ox;
  m *= 1.79284291400159 - 0.85373472095314 * ( a0*a0 + h*h );
  vec3 g;
  g.x  = a0.x  * x0.x  + h.x  * x0.y;
  g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}

// HSV to RGB conversion
vec3 hsv2rgb(vec3 c) {
  vec4 K = vec4(1.0, 2.0 / 3.0, 1.0 / 3.0, 3.0);
  vec3 p = abs(fract(c.xxx + K.xyz) * 6.0 - K.www);
  return c.z * mix(K.xxx, clamp(p - K.xxx, 0.0, 1.0), c.y);
}

void main() {
    vec2 uv = vUv * 2.0 - 1.0; // -1 to 1
    
    // Ring parameters - huge donut with thickness animation
    float innerRadius = 0.47; // Huge inner radius (about 300% scale)
    
    // Calculate distance from center for chromatic aberration (like Creatura)
    float distFromCenter = length(uv);
    
    // ===== CREATURA-STYLE CHROMATIC ABERRATION =====
    // Intensity increases with distance, using sqrt for smooth progression
    float aberrationIntensity = sqrt(distFromCenter / 1.4142); // Normalized by diagonal
    
    // Calculate offset strength for RGB channels (like Creatura's approach)
    // Maximum offset at edge of circle (distFromCenter ~= 1.4142)
    float maxOffsetStrength = 0.25; // Controls how far RGB channels shift
    float offsetR = maxOffsetStrength * aberrationIntensity;
    float offsetB = -maxOffsetStrength * aberrationIntensity;
    float offsetG = 0.0; // Green stays in center (reference)
    
    // Angle-based thickness modulation (position along the ring)
    float angle = atan(uv.y, uv.x) / (3.14159 * 2.0); // 0 to 1
    float angleThicknessWave = sin(angle * 2.0 * 3.14159) * 0.5 + 0.5;
    
    // Time-based base thickness with two alternating cycles
    float normalizedTime = mod(uTime * 4.5, 3.14159 * 2.0);
    float wavePattern = sin(normalizedTime) * 0.5 + 0.5;
    
    // Determine which cycle we're in (based on whether we're past π)
    float cycleSelector = step(3.14159, normalizedTime);
    
    // Cycle 1: extremely thin (0.0001 to 0.025) - almost disappears
    float thickness1 = 0.0001 + wavePattern * 0.0249;
    
    // Cycle 2: much thicker (0.02 to 0.07) - clearly thicker, 200x at minimum
    float thickness2 = 0.02 + wavePattern * 0.05;
    
    // Select between cycles
    float baseThickness = mix(thickness1, thickness2, cycleSelector);
    
    // Apply angle-based modulation to the thickness
    float outerThickness = baseThickness * (0.3 + angleThicknessWave * 0.7);
    
    // ===== CHROMATIC ABERRATION: COMPUTE THREE SEPARATE SDF EVALUATIONS =====
    float softness = 0.08;
    float radiusBase = innerRadius + outerThickness / 2.0;
    float thicknessValue = outerThickness / 2.0;
    
    // Red channel: offset position toward outer edge
    vec2 uvR = uv * (1.0 + offsetR * 0.1);
    float distR = length(uvR);
    float radiusR = radiusBase * (1.0 + offsetR * 0.05);
    float sdfR = abs(distR - radiusR) - thicknessValue;
    
    // Green channel: no offset (reference)
    float distG = length(uv);
    float sdfG = abs(distG - radiusBase) - thicknessValue;
    
    // Blue channel: offset position toward inner center
    vec2 uvB = uv * (1.0 + offsetB * 0.1);
    float distB = length(uvB);
    float radiusB = radiusBase * (1.0 + offsetB * 0.05);
    float sdfB = abs(distB - radiusB) - thicknessValue;
    
    // Create alpha for each channel with aberration
    float alphaR = 1.0 - smoothstep(0.0, softness, sdfR);
    float alphaG = 1.0 - smoothstep(0.0, softness, sdfG);
    float alphaB = 1.0 - smoothstep(0.0, softness, sdfB);
    
    // Edge distance for coloring
    float edgeDistanceG = smoothstep(-softness, softness, sdfG);
    
    // Add noise for a rough, grainy texture at the edges
    float edgeNoise = snoise(uv * 200.0 + vec2(uTime * 0.5)) * 0.15;
    
    // Combine distance and angle for hue variation
    float hueShift = angle + edgeDistanceG * 0.3;
    
    // Create rainbow color (Green reference)
    vec3 rainbowColor = hsv2rgb(vec3(hueShift, 1.0, 0.85 + edgeNoise * 0.15));
    
    // Apply hue shifts for Red and Blue aberration
    vec3 rainbowColorR = hsv2rgb(vec3(hueShift + 0.15, 1.0, 0.85 + edgeNoise * 0.15)); // Red shift
    vec3 rainbowColorB = hsv2rgb(vec3(hueShift - 0.15, 1.0, 0.85 + edgeNoise * 0.15)); // Blue shift
    
    // Extract channel colors
    float rChannel = rainbowColorR.r * alphaR;
    float gChannel = rainbowColor.g * alphaG;
    float bChannel = rainbowColorB.b * alphaB;
    
    // Blend colors: solid dark in center, rainbow with aberration at edges
    vec3 finalColor = vec3(
        mix(0.1, rChannel, edgeDistanceG * (1.0 - alphaG) + 0.3),
        mix(0.1, gChannel, edgeDistanceG * (1.0 - alphaG) + 0.3),
        mix(0.1, bChannel, edgeDistanceG * (1.0 - alphaG) + 0.3)
    );
    
    // Alpha: smooth variation from 0.5 (thinner but more visible) to 1.0 (opaque)
    // 140° position will be the thinnest point
    float angleShifted = angle - (140.0 / 360.0);
    float simpleWave = sin(angleShifted * 2.0 * 3.14159) * 0.5 + 0.5;
    float baseAlpha = 1.0 - smoothstep(0.0, softness, sdfG);
    float alpha = baseAlpha * (0.5 + simpleWave * 0.5);
    
    gl_FragColor = vec4(finalColor, alpha);
}
`;

const NoiseBackground = () => {
  const materialRef = useRef(null);
  const uniforms = useMemo(() => ({
      uTime: { value: 0 },
      uMouse: { value: new Vector2(9999, 9999) },
      uGrainStrength: { value: 0.9 } 
  }), []);

  useFrame((state) => {
    if (materialRef.current) {
      materialRef.current.uniforms.uTime.value = state.clock.getElapsedTime();
      materialRef.current.uniforms.uMouse.value.lerp(state.pointer, 0.15);
    }
  });

  return (
    <mesh>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial
        ref={materialRef}
        vertexShader={bgVertexShader}
        fragmentShader={bgFragmentShader}
        uniforms={uniforms}
        depthTest={false}
      />
    </mesh>
  );
};

const ShaderDonut = () => {
  const materialRef = useRef(null);
  const meshRef = useRef(null);
  
  const uniforms = useMemo(() => ({
    uTime: { value: 0 },
    uMouse: { value: new Vector2(0, 0) },
    uOffset: { value: new Vector2(0.6, 0.6) }  // Position at top-right
  }), []);

  useFrame((state) => {
    if (materialRef.current) {
      materialRef.current.uniforms.uTime.value = state.clock.getElapsedTime();
    }
    
    // Apply jerky movement with small range to uOffset
    if (materialRef.current) {
      const time = state.clock.getElapsedTime();
      
      // Create stepped/jerky movement by quantizing time, then add small variations
      const stepTime = Math.floor(time * 2) * 0.5; // Updates every 0.5 seconds
      const noiseX = Math.sin(stepTime * 0.5) * 0.02 + Math.sin(stepTime * 0.3 + 2.0) * 0.015;
      const noiseY = Math.cos(stepTime * 0.4) * 0.02 + Math.cos(stepTime * 0.25 + 1.5) * 0.015;
      
      // Base position at top-right + small jerky offset
      const offsetX = 0.6 + noiseX;
      const offsetY = 0.6 + noiseY;
      
      materialRef.current.uniforms.uOffset.value.set(offsetX, offsetY);
    }
  });

  return (
    <mesh ref={meshRef} position={[0, 0, 0.1]}>
      <planeGeometry args={[1, 1]} />
      <shaderMaterial
        ref={materialRef}
        vertexShader={donutVertexShader}
        fragmentShader={donutFragmentShader}
        uniforms={uniforms}
        transparent={true}
      />
    </mesh>
  );
};

export default function NoiseCircle() {
  return (
    <div className="w-full h-full rounded-full overflow-hidden relative">
      <Canvas camera={{ position: [0, 0, 1] }}>
        <NoiseBackground />
        <ShaderDonut />
      </Canvas>
    </div>
  );
}

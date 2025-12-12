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
    // Animate thickness from thick to thin
    float outerThickness = 0.041 + sin(uTime * 4.5) * 0.029;
    
    // Calculate radius and thickness for SDF
    float radius = innerRadius + outerThickness / 2.0;
    float thickness = outerThickness / 2.0;
    float softness = 0.08;
    
    // Base SDF calculation
    float dist = length(uv);
    float sdf = abs(dist - radius) - thickness;
    
    // Create smooth edge for the main shape
    float baseAlpha = 1.0 - smoothstep(0.0, softness, sdf);
    
    // Calculate edge distance for rainbow coloring
    // Normalize SDF to 0-1 range for the edge area
    float edgeDistance = smoothstep(-softness, softness, sdf);
    
    // Angle-based hue shift creates iridescent/rainbow effect around the ring
    float angle = atan(uv.y, uv.x) / (3.14159 * 2.0); // 0 to 1
    
    // Create variable opacity with two different cycles around the ring
    // Cycle 1 (0-180deg): opacity 0.1 to 1.0 (very thin to opaque)
    // Cycle 2 (180-360deg): opacity 0.5 to 0.9 (thicker baseline)
    
    // Determine which half of the circle we're in
    float halfSelector = step(0.5, angle);  // 0 for first half, 1 for second half
    
    // Local angle within each half (0 to 1)
    float localAngle = mod(angle * 2.0, 1.0);
    
    // Create sine wave for each cycle
    float wavePattern = sin(localAngle * 3.14159) * 0.5 + 0.5;
    
    // First cycle: 0.1 to 1.0 opacity
    float alpha1 = 0.1 + wavePattern * 0.9;
    
    // Second cycle: 0.5 to 0.9 opacity (5x thicker at minimum)
    float alpha2 = 0.5 + wavePattern * 0.4;
    
    // Select between the two cycles based on angle
    float angleVariation = mix(alpha1, alpha2, halfSelector);
    
    // Combine distance and angle for hue variation
    // When close to edge (sdf near -softness to softness), apply rainbow
    float hueShift = angle + edgeDistance * 0.3;
    
    // Create rainbow effect at the edges
    // Only show colors when we're at the edge (baseAlpha is fading out)
    vec3 rainbowColor = hsv2rgb(vec3(hueShift, 1.0, 0.6));
    
    // Blend: solid dark in center, rainbow at edges
    vec3 finalColor = mix(vec3(0.1), rainbowColor, edgeDistance * (1.0 - baseAlpha));
    
    // Alpha: use the dual-cycle variation
    float alpha = baseAlpha * angleVariation;
    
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
  const uniforms = useMemo(() => ({
    uTime: { value: 0 },
    uMouse: { value: new Vector2(0, 0) }
  }), []);

  useFrame((state) => {
    if (materialRef.current) {
      materialRef.current.uniforms.uTime.value = state.clock.getElapsedTime();
    }
  });

  return (
    <mesh position={[0, 0, 0.1]}>
      <planeGeometry args={[1, 1]} />
      <shaderMaterial
        ref={materialRef}
        vertexShader={bgVertexShader} // Reusing simple vertex shader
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

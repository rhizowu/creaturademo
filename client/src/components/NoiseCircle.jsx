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
    float innerRadius = 0.564; // Huge inner radius (about 360% scale, 20% larger)
    
    // Angle-based thickness modulation (position along the ring)
    float angle = atan(uv.y, uv.x) / (3.14159 * 2.0); // 0 to 1
    float angleThicknessWave = sin(angle * 2.0 * 3.14159) * 0.5 + 0.5;
    
    // Time-based four-stage thickness animation (like Creatura)
    // Smooth continuous animation with equal intervals
    float cycleTime = mod(uTime * 1.0, 4.0); // 4-second cycle
    
    // Thickness values for each stage
    float thick1 = 0.3906; // Stage 1: 200px
    float thick2 = 0.0977; // Stage 2: 50px
    float thick3 = 0.3906; // Stage 3: 200px
    float thick4 = 0.0020; // Stage 4: 1px
    
    // Smooth transitions between all stages using smoothstep
    float baseThickness;
    if (cycleTime < 1.0) {
        // Stage 1→2: 30px→15px
        baseThickness = mix(thick1, thick2, smoothstep(0.0, 1.0, cycleTime));
    } else if (cycleTime < 2.0) {
        // Stage 2→3: 15px→30px
        baseThickness = mix(thick2, thick3, smoothstep(1.0, 2.0, cycleTime));
    } else if (cycleTime < 3.0) {
        // Stage 3→4: 30px→0.5px
        baseThickness = mix(thick3, thick4, smoothstep(2.0, 3.0, cycleTime));
    } else {
        // Stage 4→1: 0.5px→30px (smooth return)
        baseThickness = mix(thick4, thick1, smoothstep(3.0, 4.0, cycleTime));
    }
    
    // Apply angle-based modulation to the thickness
    float outerThickness = baseThickness * (0.3 + angleThicknessWave * 0.7);
    
    // ===== LOCAL ENLARGEMENT AT INTERSECTION POINTS =====
    // Right side intersection: angle ≈ 0.0 (or 1.0)
    // Top side intersection: angle ≈ 0.25
    float distToRight = min(abs(angle - 0.0), abs(angle - 1.0));
    float distToTop = abs(angle - 0.25);
    
    // Create smooth falloff cones around these points (±0.01 range)
    float rightMagnitude = smoothstep(0.01, 0.0, distToRight);
    float topMagnitude = smoothstep(0.01, 0.0, distToTop);
    float intersectionMagnitude = max(rightMagnitude, topMagnitude);
    
    // Create flare/trumpet effect: expand outward with angle-based modulation
    // This creates a spreading effect as the donut approaches the circle edge
    float flareExpansion = intersectionMagnitude * 0.05; // Radial expansion outward
    float flarethickness = intersectionMagnitude * 0.05; // Thickness increase (up to 1.05x)
    
    float localEnlargedThickness = outerThickness * (1.0 + flarethickness);
    float finalOuterThickness = mix(outerThickness, localEnlargedThickness, intersectionMagnitude);
    
    // Calculate radius and thickness for SDF with outward flare
    float radius = innerRadius + finalOuterThickness / 2.0 + flareExpansion;
    float thickness = finalOuterThickness / 2.0;
    float softness = 0.08;
    
    // Base SDF calculation
    float dist = length(uv);
    float sdf = abs(dist - radius) - thickness;
    
    // Create smooth edge for the main shape
    float baseAlpha = 1.0 - smoothstep(0.0, softness, sdf);
    
    // Calculate edge distance for rainbow coloring
    // Normalize SDF to 0-1 range for the edge area
    float edgeDistance = smoothstep(-softness, softness, sdf);
    
    // Combine distance and angle for hue variation
    // When close to edge (sdf near -softness to softness), apply rainbow
    // Rotate 180 degrees so red appears at opposite diagonal (12px circle edge)
    float hueShift = (angle + 0.5) + edgeDistance * 0.3;
    
    // Add noise for a rough, grainy texture at the edges
    float edgeNoise = snoise(uv * 200.0 + vec2(uTime * 0.5)) * 0.15;
    
    // Create rainbow effect at the edges with more vibrant, warm colors
    // Higher brightness (0.93) for hotter appearance, saturation at 1.0 for vivid colors
    vec3 rainbowColor = hsv2rgb(vec3(hueShift + edgeNoise * 0.2, 1.0, 0.93 + edgeNoise * 0.15));
    
    // Stage 4 color adjustment: keep rainbow colors but make transparent
    float alphaMultiplier = 1.0;
    if (cycleTime >= 3.0 && cycleTime < 4.0) {
        // Keep the rainbow color, only adjust transparency
        alphaMultiplier = 0.93; // Extremely thin/transparent
    }
    
    // Blend: solid dark (pure black) in center, rainbow at edges
    vec3 finalColor = mix(vec3(0.0), rainbowColor, edgeDistance * (1.0 - baseAlpha) * 1.0);
    
    // Apply alpha with Stage 4 adjustment
    float alpha = baseAlpha * alphaMultiplier;
    
    // ===== FILM GRAIN / NOISE EFFECT =====
    // Add noisy texture to create Creatura-style grainy appearance
    // Increase grain when approaching circle edge (intersectionMagnitude)
    float grainMultiplier = 1.0 + intersectionMagnitude * 2.0; // Up to 3x grain at edges
    float filmGrain = snoise(uv * 800.0 + uTime * 3.0) * 0.15 * grainMultiplier;
    float fineGrain = snoise(uv * 2000.0 + uTime * 5.0) * 0.08 * grainMultiplier;
    float grainNoise = filmGrain + fineGrain;
    
    // Apply grain more prominently near the donut edges
    float grainIntensity = mix(grainNoise * 0.4, grainNoise * 0.8, baseAlpha);
    
    // ===== LENS DISTORTION =====
    // Create subtle barrel/pincushion distortion for Creatura aesthetic
    // Increase distortion when approaching circle edge (intersectionMagnitude)
    vec2 distortedUv = uv;
    float baseDistortionStrength = 0.05;
    float distortionStrength = baseDistortionStrength * (1.0 + intersectionMagnitude * 3.0); // Up to 4x distortion at edges
    float lensDistortion = dot(uv, uv);
    distortedUv = mix(uv, uv * (1.0 + lensDistortion * distortionStrength), 0.3);
    
    // Apply lens distortion effect by recalculating with distorted UVs
    float distDist = length(distortedUv);
    float distSdf = abs(distDist - radius) - thickness;
    float distAlpha = 1.0 - smoothstep(0.0, softness, distSdf);
    
    // Blend lens-distorted alpha with grain
    finalColor = mix(finalColor, finalColor + vec3(grainIntensity), 0.6);
    alpha = mix(alpha * distAlpha, alpha, 0.7);
    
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

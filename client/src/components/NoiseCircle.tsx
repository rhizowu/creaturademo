import { useRef, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Vector2, Color } from 'three';

const fragmentShader = `
uniform float uTime;
uniform vec2 uResolution;
uniform float uGrainStrength;

varying vec2 vUv;

// Pseudo-random function
float random(vec2 st) {
    return fract(sin(dot(st.xy, vec2(12.9898,78.233))) * 43758.5453123);
}

// Simplex 2D noise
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
    
    // 1. Film Grain (High frequency noise)
    float grain = random(uv * uTime) * uGrainStrength;
    
    // 2. Organic "Cracks" / Cells using Domain Warping
    vec2 warpedUv = uv + vec2(
        snoise(uv * 3.0 + uTime * 0.05),
        snoise(uv * 3.0 - uTime * 0.05)
    ) * 0.05;
    
    float noise1 = snoise(warpedUv * 8.0);
    float noise2 = snoise(warpedUv * 24.0 + noise1 * 2.0);
    
    // Create "cracks" by creating sharp ridges
    float cracks = smoothstep(0.4, 0.6, noise1 * 0.5 + noise2 * 0.5);
    
    // Base color (White/Light Grey)
    vec3 color = vec3(0.98);
    
    // Apply cracks (darker lines)
    color -= vec3(cracks * 0.05); // Subtle darkening
    
    // Apply grain
    color -= vec3(grain);

    gl_FragColor = vec4(color, 1.0);
}
`;

const vertexShader = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const NoiseMaterial = () => {
  const materialRef = useRef<any>(null);
  
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uResolution: { value: new Vector2(512, 512) },
      uGrainStrength: { value: 0.15 } // Adjust grain intensity
    }),
    []
  );

  useFrame((state) => {
    if (materialRef.current) {
      materialRef.current.uniforms.uTime.value = state.clock.getElapsedTime();
    }
  });

  return (
    <shaderMaterial
      ref={materialRef}
      vertexShader={vertexShader}
      fragmentShader={fragmentShader}
      uniforms={uniforms}
    />
  );
};

export default function NoiseCircle() {
  return (
    <div className="w-full h-full rounded-full overflow-hidden">
      <Canvas camera={{ position: [0, 0, 1] }}>
        <mesh>
          <planeGeometry args={[2, 2]} />
          <NoiseMaterial />
        </mesh>
      </Canvas>
    </div>
  );
}

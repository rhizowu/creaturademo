import { useRef, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Vector2 } from 'three';

const fragmentShader = `
uniform float uTime;
uniform vec2 uResolution;
uniform float uGrainStrength;

varying vec2 vUv;

// Pseudo-random function
float random(vec2 st) {
    return fract(sin(dot(st.xy, vec2(12.9898,78.233))) * 43758.5453123);
}

void main() {
    vec2 uv = vUv;
    
    // 1. Film Grain (High frequency noise)
    float grain = random(uv * uTime) * uGrainStrength;
    
    // Base color (White/Light Grey)
    vec3 color = vec3(0.98);
    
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
  const materialRef = useRef(null);
  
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

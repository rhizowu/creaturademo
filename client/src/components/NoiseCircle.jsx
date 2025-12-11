import { useRef, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Vector2 } from 'three';
import { Torus } from '@react-three/drei';

const fragmentShader = `
uniform float uTime;
uniform vec2 uResolution;
uniform vec2 uMouse;
uniform float uGrainStrength;

varying vec2 vUv;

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
    
    // Convert UV to -1.0 to 1.0
    vec2 pos = uv * 2.0 - 1.0;
    
    // Mouse distance (uMouse is -1 to 1)
    float dist = distance(pos, uMouse);
    
    // Interaction radius (smooth falloff)
    float interaction = smoothstep(0.8, 0.0, dist);
    
    // Static base grain (very subtle)
    float staticGrain = snoise(uv * 500.0);
    
    // Dynamic grain reacting to mouse
    // Mouse interaction changes the noise scale and threshold
    float dynamicNoise = snoise(uv * 200.0 + interaction * 5.0);
    
    // Mix grains based on interaction
    // Default: staticGrain (almost invisible or very light)
    // Interaction: dynamicNoise changes density
    
    float grain = mix(
        staticGrain * 0.2,             // Resting state
        dynamicNoise * 0.2 + 0.1,      // Active state
        interaction
    );
    
    // Base color
    vec3 color = vec3(0.98);
    
    // Apply grain
    color -= vec3(grain * uGrainStrength);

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

const NoiseBackground = () => {
  const materialRef = useRef(null);
  
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uMouse: { value: new Vector2(0, 0) },
      uResolution: { value: new Vector2(512, 512) },
      uGrainStrength: { value: 0.5 } 
    }),
    []
  );

  useFrame((state) => {
    if (materialRef.current) {
      materialRef.current.uniforms.uTime.value = state.clock.getElapsedTime();
      materialRef.current.uniforms.uMouse.value.lerp(state.pointer, 0.1);
    }
  });

  return (
    <mesh position={[0, 0, -1]}>
      <planeGeometry args={[4, 4]} />
      <shaderMaterial
        ref={materialRef}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
      />
    </mesh>
  );
};

const FloatingDonut = () => {
  const meshRef = useRef(null);

  useFrame((state) => {
    if (meshRef.current) {
      // Rotate slowly
      meshRef.current.rotation.x = state.clock.getElapsedTime() * 0.5;
      meshRef.current.rotation.y = state.clock.getElapsedTime() * 0.3;
    }
  });

  return (
    <Torus ref={meshRef} args={[0.5, 0.2, 16, 32]}>
      <meshStandardMaterial color="#333" roughness={0.4} metalness={0.1} />
    </Torus>
  );
};

export default function NoiseCircle() {
  return (
    <div className="w-full h-full rounded-full overflow-hidden">
      <Canvas camera={{ position: [0, 0, 2] }}>
        <ambientLight intensity={1} />
        <pointLight position={[2, 2, 2]} intensity={2} />
        
        {/* Background Noise */}
        <NoiseBackground />
        
        {/* 3D Object */}
        <FloatingDonut />
      </Canvas>
    </div>
  );
}

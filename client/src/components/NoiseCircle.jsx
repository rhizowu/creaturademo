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
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

// --- Donut SDF Shader (New) ---
const donutFragmentShader = `
uniform float uTime;
uniform vec2 uMouse;

varying vec2 vUv;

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

void main() {
    vec2 uv = vUv * 2.0 - 1.0; // -1 to 1
    
    // Ring parameters (radius: 0.225 = middle of 0.15 and 0.3)
    float radius = 0.225;
    float thickness = 0.075;
    
    // Blur / Softness
    float softness = 0.08;
    
    // Chromatic Aberration Effect
    // Offset each RGB channel slightly differently based on time
    float chromaticStrength = 0.015;
    float timeShift = sin(uTime * 2.0) * 0.5 + 0.5; // Oscillate between 0 and 1
    
    // Calculate SDF with offset for each color channel
    // Red channel
    vec2 uvR = uv + vec2(cos(uTime * 0.5) * chromaticStrength, sin(uTime * 0.3) * chromaticStrength);
    float distR = length(uvR);
    float sdfR = abs(distR - radius) - thickness;
    float alphaR = 1.0 - smoothstep(0.0, softness, sdfR);
    
    // Green channel
    vec2 uvG = uv + vec2(cos(uTime * 0.4 + 2.0) * chromaticStrength * 0.7, sin(uTime * 0.5 + 2.0) * chromaticStrength * 0.7);
    float distG = length(uvG);
    float sdfG = abs(distG - radius) - thickness;
    float alphaG = 1.0 - smoothstep(0.0, softness, sdfG);
    
    // Blue channel
    vec2 uvB = uv + vec2(cos(uTime * 0.6 + 4.0) * chromaticStrength * 0.5, sin(uTime * 0.7 + 4.0) * chromaticStrength * 0.5);
    float distB = length(uvB);
    float sdfB = abs(distB - radius) - thickness;
    float alphaB = 1.0 - smoothstep(0.0, softness, sdfB);
    
    // Combine channels with chromatic aberration colors
    vec3 color = vec3(alphaR * 0.15, alphaG * 0.12, alphaB * 0.08);
    
    // Use the maximum alpha for overall transparency
    float alpha = max(max(alphaR, alphaG), alphaB);
    
    gl_FragColor = vec4(color, alpha);
}
`;

const NoiseBackground = () => {
  const materialRef = useRef(null);
  const uniforms = useMemo(() => ({
      uTime: { value: 0 },
      uMouse: { value: new Vector2(9999, 9999) },
      uGrainStrength: { value: 0.5 } 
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

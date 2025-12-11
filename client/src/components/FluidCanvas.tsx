import { useRef, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Color, Vector2 } from 'three';
import { vertexShader, fragmentShader } from './shaders';

const FluidMaterial = ({ mouse }: { mouse: React.MutableRefObject<Vector2> }) => {
  const materialRef = useRef<any>(null);
  
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uMouse: { value: new Vector2(0, 0) },
      uColor1: { value: new Color('#43cea2') },
      uColor2: { value: new Color('#185a9d') },
      uResolution: { value: new Vector2(window.innerWidth, window.innerHeight) }
    }),
    []
  );

  useFrame((state) => {
    if (materialRef.current) {
      materialRef.current.uniforms.uTime.value = state.clock.getElapsedTime();
      // Smoothly interpolate mouse values
      materialRef.current.uniforms.uMouse.value.lerp(mouse.current, 0.1);
    }
  });

  return (
    <shaderMaterial
      ref={materialRef}
      vertexShader={vertexShader}
      fragmentShader={fragmentShader}
      uniforms={uniforms}
      transparent
    />
  );
};

const Scene = () => {
  const mouse = useRef(new Vector2(0, 0));

  const handlePointerMove = (e: any) => {
    // Normalize mouse coordinates to -1 to 1
    mouse.current.set(
      (e.clientX / window.innerWidth) * 2 - 1,
      -(e.clientY / window.innerHeight) * 2 + 1
    );
  };

  return (
    <div className="absolute inset-0 z-0" onPointerMove={handlePointerMove}>
      <Canvas camera={{ position: [0, 0, 1] }}>
        <mesh scale={[2, 2, 1]}>
          <planeGeometry args={[1, 1]} />
          <FluidMaterial mouse={mouse} />
        </mesh>
      </Canvas>
    </div>
  );
};

export default Scene;

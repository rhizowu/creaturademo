import { useRef, useEffect, useState } from 'react';
import NoiseCircle from '@/components/NoiseCircle';

export default function Home() {
  const containerRef = useRef<HTMLDivElement>(null);
  const circleRef = useRef<HTMLDivElement>(null);
  const [shadowOffset, setShadowOffset] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!containerRef.current || !circleRef.current) return;

      const rect = containerRef.current.getBoundingClientRect();
      const centerX = rect.width / 2;
      const centerY = rect.height / 2;

      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;

      // マウス位置から中央への相対距離を計算 (動きを小さくするために係数を小さく変更)
      const offsetX = (mouseX - centerX) * 0.05;
      const offsetY = (mouseY - centerY) * 0.05;

      setShadowOffset({ x: offsetX, y: offsetY });
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  return (
    <div
      ref={containerRef}
      className="w-screen h-screen bg-white flex items-center justify-center overflow-hidden"
    >
      <div
        ref={circleRef}
        className="w-[512px] h-[512px] rounded-full bg-white relative"
        style={{
          // ボックスシャドウの色をグレーに変更し、広がりを調整
          boxShadow: `
            ${shadowOffset.x}px ${shadowOffset.y}px 60px rgba(0, 0, 0, 0.1),
            ${shadowOffset.x * 0.5}px ${shadowOffset.y * 0.5}px 30px rgba(0, 0, 0, 0.05)
          `,
          transition: 'box-shadow 0.1s ease-out'
        }}
      >
        <NoiseCircle />
      </div>
    </div>
  );
}
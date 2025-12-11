import { useRef, useEffect, useState } from 'react';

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

      // マウス位置から中央への相対距離を計算
      const offsetX = (mouseX - centerX) * 0.3;
      const offsetY = (mouseY - centerY) * 0.3;

      setShadowOffset({ x: offsetX, y: offsetY });
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  return (
    <div
      ref={containerRef}
      className="w-screen h-screen bg-black flex items-center justify-center overflow-hidden"
    >
      <div
        ref={circleRef}
        className="w-48 h-48 rounded-full bg-white relative"
        style={{
          boxShadow: `
            ${shadowOffset.x * 2}px ${shadowOffset.y * 2}px 40px rgba(255, 255, 255, 0.3),
            ${shadowOffset.x * 4}px ${shadowOffset.y * 4}px 80px rgba(255, 255, 255, 0.2),
            ${shadowOffset.x * 6}px ${shadowOffset.y * 6}px 120px rgba(255, 255, 255, 0.1)
          `,
          transition: 'box-shadow 0.1s ease-out'
        }}
      />
    </div>
  );
}
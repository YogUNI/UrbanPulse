import React, { useEffect, useRef } from 'react';

export function CyberParticlesCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const onResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', onResize, { passive: true });

    // Lightweight star pool (O(N) rendering only, ZERO nested O(N^2) loops for 120 FPS!)
    const STAR_COUNT = Math.min(65, Math.floor(width / 24));
    const stars = Array.from({ length: STAR_COUNT }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vy: Math.random() * 0.25 + 0.05,
      size: Math.random() * 1.6 + 0.6,
      baseAlpha: Math.random() * 0.5 + 0.2,
      phase: Math.random() * Math.PI * 2,
      speed: Math.random() * 0.02 + 0.008,
      color: Math.random() > 0.4 ? '#38bdf8' : Math.random() > 0.5 ? '#818cf8' : '#34d399',
    }));

    let rafId: number;
    let t = 0;
    let isRunning = true;

    const render = () => {
      if (!isRunning) return;
      ctx.clearRect(0, 0, width, height);
      t += 0.015;

      // Pure O(N) fast render
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        s.y -= s.vy;
        if (s.y < 0) {
          s.y = height;
          s.x = Math.random() * width;
        }

        const alpha = s.baseAlpha + Math.sin(t + s.phase) * 0.2;
        ctx.fillStyle = s.color;
        ctx.globalAlpha = Math.max(0.08, Math.min(0.85, alpha));
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalAlpha = 1;
      rafId = requestAnimationFrame(render);
    };

    const handleVisibility = () => {
      if (document.hidden) {
        isRunning = false;
        cancelAnimationFrame(rafId);
      } else {
        if (!isRunning) {
          isRunning = true;
          rafId = requestAnimationFrame(render);
        }
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    render();

    return () => {
      isRunning = false;
      cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-0 opacity-60"
      style={{ willChange: 'transform', transform: 'translateZ(0)' }}
    />
  );
}

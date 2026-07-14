"use client";

import React, { useEffect, useRef } from "react";

export function AiCommandCenterBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationFrameId: number;
    let particles: {
      x: number;
      y: number;
      vx: number;
      vy: number;
      radius: number;
    }[] = [];
    
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const init = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
      const count = Math.min(Math.floor((width * height) / 16000), 75);
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.35,
        vy: (Math.random() - 0.5) * 0.35,
        radius: Math.random() * 1.2 + 0.6,
      }));
    };

    const drawConnections = () => {
      const maxDistance = 115;
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist < maxDistance) {
            const alpha = (1 - dist / maxDistance) * 0.09;
            ctx.strokeStyle = `rgba(249, 115, 22, ${alpha})`;
            ctx.lineWidth = 0.75;
            ctx.beginPath();
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.stroke();
          }
        }
      }
    };

    const animate = () => {
      ctx.clearRect(0, 0, width, height);

      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;

        if (p.x < 0 || p.x > width) p.vx = -p.vx;
        if (p.y < 0 || p.y > height) p.vy = -p.vy;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(255, 255, 255, 0.22)";
        ctx.fill();
      });

      drawConnections();
      animationFrameId = requestAnimationFrame(animate);
    };

    const handleResize = () => {
      init();
    };

    window.addEventListener("resize", handleResize);
    init();
    animate();

    return () => {
      window.removeEventListener("resize", handleResize);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  const gridStyle: React.CSSProperties = {
    backgroundImage: `
      linear-gradient(to right, rgba(249, 115, 22, 0.03) 1px, transparent 1px),
      linear-gradient(to bottom, rgba(249, 115, 22, 0.03) 1px, transparent 1px)
    `,
    backgroundSize: "36px 36px",
  };

  return (
    <div className="absolute inset-0 bg-[#071329] overflow-hidden pointer-events-none z-0">
      {/* Layer 1: Central Gradient Backdrop */}
      <div className="absolute inset-0 bg-gradient-to-br from-[#071329] via-[#0B1739] to-[#071329] opacity-95" />

      {/* Layer 2: Ambient Grid Overlay */}
      <div className="absolute inset-0" style={gridStyle} />

      {/* Layer 3: Ambient Glow Blue (Top-Right) */}
      <div 
        className="absolute top-0 right-0 w-[700px] h-[700px] rounded-full blur-[140px] opacity-40"
        style={{
          background: "radial-gradient(circle at top right, rgba(59, 130, 246, 0.22), transparent 70%)"
        }}
      />

      {/* Layer 4: Hotspot Glow Orange (Bottom-Center) */}
      <div 
        className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[900px] h-[450px] rounded-full blur-[150px] opacity-35"
        style={{
          background: "radial-gradient(ellipse at bottom, rgba(249, 115, 22, 0.35), transparent 70%)"
        }}
      />

      {/* Particle Canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 block" />

      {/* Glass Blur Overlay */}
      <div className="absolute inset-0 bg-[#071329]/10 backdrop-blur-[0.5px]" />
    </div>
  );
}

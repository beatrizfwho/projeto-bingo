"use client";

import { useEffect, useRef } from "react";

const COLORS = ["#1747b5", "#d92b1c", "#fbc21b", "#2f9e58", "#f29a9a", "#7cb4eb"];
const DEFAULT_PIECES = 180;

interface Piece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  angle: number;
  spin: number;
  wobble: number;
  color: string;
}

export interface ConfettiProps {
  /** Change this value to fire a new burst. */
  burstKey: number;
  /** How many pieces to throw; smaller bursts also end sooner. */
  pieces?: number;
  onDone?: () => void;
}

/** Full-screen confetti burst drawn on a canvas; ignores pointer events. */
export function Confetti({
  burstKey,
  pieces: pieceCount = DEFAULT_PIECES,
  onDone,
}: ConfettiProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const onDoneRef = useRef(onDone);
  useEffect(() => {
    onDoneRef.current = onDone;
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      onDoneRef.current?.();
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const width = window.innerWidth;
    const height = window.innerHeight;
    // Two cannons at the bottom corners plus a shower from the top.
    const durationMs = pieceCount >= DEFAULT_PIECES ? 4200 : 2800;
    const pieces: Piece[] = Array.from({ length: pieceCount }, (_, i) => {
      const fromTop = i % 3 === 2;
      const fromLeft = i % 3 === 0;
      const speed = 9 + Math.random() * 9;
      const spread = (Math.random() - 0.5) * 0.6;
      const dir = fromLeft ? -Math.PI / 3 + spread : (-2 * Math.PI) / 3 + spread;
      return {
        x: fromTop ? Math.random() * width : fromLeft ? -10 : width + 10,
        y: fromTop ? -20 - Math.random() * height * 0.5 : height * 0.85,
        vx: fromTop ? (Math.random() - 0.5) * 2 : Math.cos(dir) * speed,
        vy: fromTop ? 2 + Math.random() * 3 : Math.sin(dir) * speed * 1.3,
        w: 6 + Math.random() * 6,
        h: 10 + Math.random() * 8,
        angle: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.3,
        wobble: Math.random() * Math.PI * 2,
        color: COLORS[i % COLORS.length],
      };
    });

    const start = performance.now();
    let frame = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      ctx.clearRect(0, 0, width, height);
      ctx.globalAlpha = Math.max(0, Math.min(1, (durationMs - elapsed) / 800));

      for (const p of pieces) {
        p.vy += 0.25;
        p.vx *= 0.99;
        p.vy *= 0.99;
        p.wobble += 0.1;
        p.x += p.vx + Math.sin(p.wobble) * 0.8;
        p.y += p.vy;
        p.angle += p.spin;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        // Flip effect: scale the piece's height as it tumbles.
        ctx.scale(1, Math.cos(p.wobble));
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }

      if (elapsed < durationMs) {
        frame = requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, width, height);
        onDoneRef.current?.();
      }
    };
    frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
    };
  }, [burstKey, pieceCount]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 h-full w-full"
    />
  );
}

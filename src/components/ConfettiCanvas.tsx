import { useEffect, useRef } from 'react';

interface Particle {
  kind: 'heart' | 'petal' | 'confetti';
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vRot: number;
  size: number;
  color: string;
  phase: number;
}

interface ConfettiCanvasProps {
  active: boolean;
  burstKey: number;
}

const COLORS = ['#d44c6a', '#ecc9c4', '#e88b9c', '#e9c27a', '#ffffff'];

export function ConfettiCanvas({ active, burstKey }: ConfettiCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const activeRef = useRef(active);
  activeRef.current = active;

  useEffect(() => {
    if (!active) {
      particlesRef.current = [];
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        ctx?.clearRect(0, 0, canvas.width, canvas.height);
      }
      return;
    }

    const spawn = (count: number, burst: boolean) => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      for (let i = 0; i < count; i++) {
        const r = Math.random();
        particlesRef.current.push({
          kind: r < 0.45 ? 'heart' : r < 0.78 ? 'petal' : 'confetti',
          x: burst ? w * 0.5 : Math.random() * w,
          y: burst ? h * 0.58 : -20,
          vx: burst ? (Math.random() - 0.5) * 14 : (Math.random() - 0.5) * 1.1,
          vy: burst ? -Math.random() * 13 - 3.5 : Math.random() * 1.4 + 0.7,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.1,
          size: 9 + Math.random() * 14,
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
          phase: Math.random() * Math.PI * 2,
        });
      }
    };

    spawn(95, true);
    const t = window.setTimeout(() => spawn(65, true), 450);
    return () => window.clearTimeout(t);
  }, [active, burstKey]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let last = performance.now();
    let spawnAcc = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
    };
    resize();
    window.addEventListener('resize', resize);

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      if (activeRef.current) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

        spawnAcc += dt;
        if (spawnAcc > 0.16) {
          spawnAcc = 0;
          const r = Math.random();
          particlesRef.current.push({
            kind: r < 0.5 ? 'heart' : 'petal',
            x: Math.random() * window.innerWidth,
            y: -20,
            vx: (Math.random() - 0.5) * 1.1,
            vy: Math.random() * 1.3 + 0.75,
            rot: Math.random() * Math.PI * 2,
            vRot: (Math.random() - 0.5) * 0.08,
            size: 9 + Math.random() * 13,
            color: COLORS[Math.floor(Math.random() * COLORS.length)],
            phase: Math.random() * Math.PI * 2,
          });
        }

        const next: Particle[] = [];
        for (const p of particlesRef.current) {
          const isConf = p.kind === 'confetti';
          p.vy += (isConf ? 0.25 : 0.024) * 30 * dt;
          p.vx *= isConf ? 0.985 : 0.99;
          p.x += p.vx + (isConf ? 0 : Math.sin(p.y * 0.02 + p.phase) * 0.55);
          p.y += p.vy;
          if (isConf && p.vy > 5) p.vy = 5;
          p.rot += p.vRot;

          if (p.y < window.innerHeight + 40) {
            next.push(p);
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rot);
            ctx.fillStyle = p.color;
            if (p.kind === 'heart') {
              const s = p.size;
              ctx.beginPath();
              ctx.moveTo(0, s * 0.35);
              ctx.bezierCurveTo(-s * 0.9, -s * 0.1, -s * 0.4, -s * 0.75, 0, -s * 0.3);
              ctx.bezierCurveTo(s * 0.4, -s * 0.75, s * 0.9, -s * 0.1, 0, s * 0.35);
              ctx.fill();
            } else if (p.kind === 'petal') {
              ctx.beginPath();
              ctx.ellipse(0, 0, p.size * 0.5, p.size * 0.28, 0, 0, Math.PI * 2);
              ctx.fill();
            } else {
              ctx.fillRect(-p.size * 0.25, -p.size * 0.12, p.size * 0.5, p.size * 0.24);
            }
            ctx.restore();
          }
        }
        particlesRef.current = next;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 w-full h-full pointer-events-none z-40"
      aria-hidden="true"
    />
  );
}

import React, { useEffect, useRef } from "react";

interface Snowflake {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  opacity: number;
}

const COLUMN_WIDTH = 8;
const BASE_BANK_HEIGHT = 10;
const MAX_BANK_HEIGHT = 38;
const MELT_RATE_PER_SEC = 0.65;

function createFlake(width: number, height: number, spawnAbove = false): Snowflake {
  const radius = 1.2 + Math.random() * 2.8;
  return {
    x: Math.random() * width,
    y: spawnAbove ? -radius - Math.random() * 40 : Math.random() * height,
    radius,
    speedY: 18 + radius * 11 + Math.random() * 14,
    swayAmp: 8 + Math.random() * 18,
    swayFreq: 0.4 + Math.random() * 0.65,
    phase: Math.random() * Math.PI * 2,
    opacity: 0.42 + Math.random() * 0.48,
  };
}

/**
 * Lightweight falling snow overlay with an undulating snowbank that
 * accumulates gently along the bottom edge and slowly compacts/melts.
 */
export const SnowfallCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let cols = Math.ceil(width / COLUMN_WIDTH) + 1;
    let bank = new Float32Array(cols);
    let bankScratch = new Float32Array(cols);

    const initBank = () => {
      cols = Math.ceil(width / COLUMN_WIDTH) + 1;
      const next = new Float32Array(cols);
      for (let i = 0; i < cols; i++) {
        // Gentle initial storybook drift curve
        next[i] = BASE_BANK_HEIGHT + Math.sin(i * 0.24) * 3.5 + Math.cos(i * 0.09) * 2.2;
      }
      bank = next;
      bankScratch = new Float32Array(cols);
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      initBank();
    };

    resize();

    const flakeCount = prefersReduced
      ? 0
      : Math.min(90, Math.max(38, Math.floor(width / 18)));
    const flakes: Snowflake[] = Array.from({ length: flakeCount }, () =>
      createFlake(width, height, false)
    );

    const depositSnow = (x: number, amount: number) => {
      const center = Math.round(x / COLUMN_WIDTH);
      for (let offset = -2; offset <= 2; offset++) {
        const idx = center + offset;
        if (idx >= 0 && idx < cols) {
          const weight = Math.exp(-(offset * offset) / 2.2);
          bank[idx] = Math.min(MAX_BANK_HEIGHT, bank[idx] + amount * weight);
        }
      }
    };

    const smoothAndMelt = (dt: number) => {
      for (let i = 0; i < cols; i++) {
        const left = bank[Math.max(0, i - 1)];
        const mid = bank[i];
        const right = bank[Math.min(cols - 1, i + 1)];
        // Smooth neighboring columns for a natural snow drift
        const smoothed = mid * 0.94 + ((left + right) * 0.5) * 0.06;
        // Slowly compact/melt excess snow so it never grows into a wall
        const target = BASE_BANK_HEIGHT + Math.sin(i * 0.24) * 3.0;
        const melted =
          smoothed > target
            ? Math.max(target, smoothed - MELT_RATE_PER_SEC * dt * (0.45 + (smoothed - target) / 14))
            : smoothed;
        bankScratch[i] = melted;
      }
      const tmp = bank;
      bank = bankScratch;
      bankScratch = tmp;
    };

    const drawSnowbank = () => {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, height);
      for (let i = 0; i < cols; i++) {
        const x = i * COLUMN_WIDTH;
        const y = height - bank[i];
        if (i === 0) {
          ctx.lineTo(x, y);
        } else {
          const prevX = (i - 1) * COLUMN_WIDTH;
          const prevY = height - bank[i - 1];
          const midX = (prevX + x) * 0.5;
          const midY = (prevY + y) * 0.5;
          ctx.quadraticCurveTo(prevX, prevY, midX, midY);
        }
      }
      ctx.lineTo(width, height - bank[cols - 1]);
      ctx.lineTo(width, height);
      ctx.closePath();

      const grad = ctx.createLinearGradient(0, height - MAX_BANK_HEIGHT, 0, height);
      grad.addColorStop(0, "rgba(255, 252, 248, 0.96)");
      grad.addColorStop(0.55, "rgba(241, 245, 252, 0.94)");
      grad.addColorStop(1, "rgba(222, 230, 242, 0.98)");
      ctx.fillStyle = grad;
      ctx.fill();

      // Subtle cool-blue crest highlight
      ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
    };

    if (prefersReduced) {
      const handleReducedResize = () => {
        resize();
        drawSnowbank();
      };
      drawSnowbank();
      window.addEventListener("resize", handleReducedResize);
      return () => {
        window.removeEventListener("resize", handleReducedResize);
      };
    }

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += dt;

      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.y += f.speedY * dt;
        const driftX = Math.sin(elapsed * f.swayFreq + f.phase) * f.swayAmp;
        const drawX = f.x + driftX;

        const colIdx = Math.max(0, Math.min(cols - 1, Math.round(drawX / COLUMN_WIDTH)));
        const surfaceY = height - bank[colIdx];

        if (f.y + f.radius >= surfaceY) {
          depositSnow(drawX, 0.34 + f.radius * 0.14);
          flakes[i] = createFlake(width, height, true);
          continue;
        }

        ctx.beginPath();
        ctx.arc(drawX, f.y, f.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 252, 246, ${f.opacity})`;
        ctx.fill();
      }

      smoothAndMelt(dt);
      drawSnowbank();

      rafId = window.requestAnimationFrame(tick);
    };

    window.addEventListener("resize", resize);
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return <canvas ref={canvasRef} className="snowfall-canvas" aria-hidden="true" />;
};

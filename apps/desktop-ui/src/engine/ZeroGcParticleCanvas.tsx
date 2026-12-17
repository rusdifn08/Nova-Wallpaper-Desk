import React, { useEffect, useRef } from 'react';
import type { PerformanceMode, PowerEcoSettings } from '../bindings';

const MAX_PARTICLES = 100;

interface SoAParticlePool {
  count: number;
  x: Float32Array;
  y: Float32Array;
  vx: Float32Array;
  vy: Float32Array;
  size: Float32Array;
  angle: Float32Array;
  spin: Float32Array;
  alpha: Float32Array;
  phase: Float32Array;
}

function presetColor(preset: string): string {
  switch (preset) {
    case 'konoha_leaves':
      return '#EA580C';
    case 'wisteria_petals':
      return '#C084FC';
    case 'ocean_glint':
      return '#7DD3FC';
    case 'cursed_sparks':
      return '#6366F1';
    case 'meteor_stars':
      return '#FDE047';
    case 'neon_rain':
      return '#22D3EE';
    case 'alchemy_embers':
      return '#F59E0B';
    case 'soot_floats':
      return '#334155';
    case 'fireflies':
      return '#BEF264';
    case 'sakura_snow':
    default:
      return '#F9A8D4';
  }
}

/**
 * Zero-GC Struct-of-Arrays (SoA) Canvas 2D Anime Particle Engine.
 * Pre-allocates Float32Array buffers once, pauses completely (0 FPS / 0 CPU)
 * when `paused_0`, `ultra_battery`, or tab visibility is hidden.
 */
export const ZeroGcParticleCanvas: React.FC<{
  preset: string | undefined;
  density: number;
  animationsEnabled: boolean;
  performanceMode: PerformanceMode;
  powerEco: PowerEcoSettings | null;
}> = ({ preset, density, animationsEnabled, performanceMode, powerEco }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const poolRef = useRef<SoAParticlePool | null>(null);

  const isStaticPaused =
    !preset ||
    !animationsEnabled ||
    density <= 0.05 ||
    performanceMode === 'paused_0' ||
    powerEco?.eco_profile === 'ultra_battery';

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || isStaticPaused || !preset) return;

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const resize = () => {
      canvas.width = Math.max(320, window.innerWidth || 1280);
      canvas.height = Math.max(240, window.innerHeight || 720);
    };
    resize();
    window.addEventListener('resize', resize);

    const ecoFactor = performanceMode === 'eco_15' || performanceMode === 'occluded_5' ? 0.5 : 1.0;
    const targetCount = Math.min(
      MAX_PARTICLES,
      Math.max(8, Math.round(36 * density * ecoFactor)),
    );

    if (!poolRef.current) {
      poolRef.current = {
        count: MAX_PARTICLES,
        x: new Float32Array(MAX_PARTICLES),
        y: new Float32Array(MAX_PARTICLES),
        vx: new Float32Array(MAX_PARTICLES),
        vy: new Float32Array(MAX_PARTICLES),
        size: new Float32Array(MAX_PARTICLES),
        angle: new Float32Array(MAX_PARTICLES),
        spin: new Float32Array(MAX_PARTICLES),
        alpha: new Float32Array(MAX_PARTICLES),
        phase: new Float32Array(MAX_PARTICLES),
      };
    }

    const pool = poolRef.current;
    const isRain = preset === 'neon_rain';
    const isRising = preset === 'alchemy_embers' || preset === 'fireflies' || preset === 'soot_floats';

    for (let i = 0; i < targetCount; i++) {
      pool.x[i] = Math.random() * canvas.width;
      pool.y[i] = Math.random() * canvas.height;
      pool.vx[i] = isRain ? -1.4 : (Math.random() - 0.5) * 0.7;
      pool.vy[i] = isRain
        ? 5.5 + Math.random() * 4.5
        : isRising
        ? -(0.35 + Math.random() * 0.65)
        : 0.45 + Math.random() * 0.85;
      pool.size[i] = isRain ? 12 + Math.random() * 10 : 3.5 + Math.random() * 4.5;
      pool.angle[i] = Math.random() * Math.PI * 2;
      pool.spin[i] = (Math.random() - 0.5) * 0.04;
      pool.alpha[i] = 0.25 + Math.random() * 0.55;
      pool.phase[i] = Math.random() * Math.PI * 2;
    }

    const targetFps =
      performanceMode === 'eco_15'
        ? Math.min(20, powerEco?.battery_max_fps ?? 20)
        : Math.min(30, powerEco?.ac_max_fps ?? 30);
    const frameMs = 1000 / Math.max(10, targetFps);
    const color = presetColor(preset);

    let rafId = 0;
    let lastTick = performance.now();

    const step = (now: number) => {
      if (document.hidden) {
        rafId = 0;
        return;
      }
      if (now - lastTick >= frameMs) {
        lastTick = now;
        const w = canvas.width;
        const h = canvas.height;
        ctx.clearRect(0, 0, w, h);
        ctx.fillStyle = color;
        ctx.strokeStyle = color;

        for (let i = 0; i < targetCount; i++) {
          pool.phase[i] += 0.03;
          pool.x[i] += pool.vx[i] + (isRain ? 0 : Math.sin(pool.phase[i]) * 0.28);
          pool.y[i] += pool.vy[i];
          pool.angle[i] += pool.spin[i];

          if (pool.y[i] > h + 20) pool.y[i] = -12;
          if (pool.y[i] < -20) pool.y[i] = h + 12;
          if (pool.x[i] > w + 20) pool.x[i] = -12;
          if (pool.x[i] < -20) pool.x[i] = w + 12;

          ctx.globalAlpha = pool.alpha[i];
          if (isRain) {
            ctx.lineWidth = 1.25;
            ctx.beginPath();
            ctx.moveTo(pool.x[i], pool.y[i]);
            ctx.lineTo(pool.x[i] - 3, pool.y[i] + pool.size[i]);
            ctx.stroke();
          } else {
            ctx.save();
            ctx.translate(pool.x[i], pool.y[i]);
            ctx.rotate(pool.angle[i]);
            ctx.beginPath();
            ctx.ellipse(0, 0, pool.size[i], pool.size[i] * 0.56, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }
        ctx.globalAlpha = 1.0;
      }
      rafId = requestAnimationFrame(step);
    };

    const onVisibility = () => {
      if (document.hidden && rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      } else if (!document.hidden && !rafId) {
        lastTick = performance.now();
        rafId = requestAnimationFrame(step);
      }
    };

    document.addEventListener('visibilitychange', onVisibility);
    rafId = requestAnimationFrame(step);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('resize', resize);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
  }, [preset, density, animationsEnabled, performanceMode, powerEco?.eco_profile, powerEco?.ac_max_fps, powerEco?.battery_max_fps, isStaticPaused]);

  if (isStaticPaused) return null;

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-[5] w-full h-full"
    />
  );
};

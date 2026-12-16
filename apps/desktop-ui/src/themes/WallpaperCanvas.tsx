import React, { useEffect, useRef, useState } from 'react';
import { Application } from 'pixi.js';
import type { Habit, PerformanceMode } from '../bindings';
import { ParticleSystem, type WeatherKind } from './ParticleSystem';
import { SceneRenderer } from './SceneRenderer';
import { getThemeDef } from './themeCatalog';

interface WallpaperCanvasProps {
  themeId: string;
  timeOverride: string;
  weatherOverride: string;
  particleDensity: number;
  parallaxEnabled: boolean;
  parallaxIntensity: number;
  performanceMode: PerformanceMode;
  animationsEnabled?: boolean;
  pointerNorm: { x: number; y: number };
  habits: Habit[];
  onHotspotClick?: (label: string, sfx: string, reaction: string, emoji: string) => void;
}

export const WallpaperCanvas: React.FC<WallpaperCanvasProps> = ({
  themeId,
  timeOverride,
  weatherOverride,
  particleDensity,
  parallaxEnabled,
  parallaxIntensity,
  performanceMode,
  animationsEnabled = true,
  pointerNorm,
  habits,
  onHotspotClick,
}) => {
  const hostRef = useRef<HTMLDivElement>(null);
  const appRef = useRef<Application | null>(null);
  const sceneRef = useRef<SceneRenderer | null>(null);
  const particlesRef = useRef<ParticleSystem | null>(null);
  const [toast, setToast] = useState<{ emoji: string; text: string } | null>(null);

  const theme = getThemeDef(themeId);
  const activeWeather: WeatherKind =
    weatherOverride === 'theme_default'
      ? theme.defaultWeather
      : (weatherOverride as WeatherKind);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    let destroyed = false;
    const app = new Application();

    (async () => {
      await app.init({
        resizeTo: el,
        backgroundAlpha: 0,
        antialias: true,
        preference: 'webgl',
        powerPreference: 'low-power',
      });
      if (destroyed) {
        app.destroy(true, { children: true });
        return;
      }

      el.innerHTML = '';
      el.appendChild(app.canvas as HTMLCanvasElement);

      const scene = new SceneRenderer();
      const particles = new ParticleSystem();
      scene.resize(app.screen.width, app.screen.height);
      particles.resize(app.screen.width, app.screen.height);

      app.stage.addChild(scene.root);
      app.stage.addChild(particles.container);

      appRef.current = app;
      sceneRef.current = scene;
      particlesRef.current = particles;

      scene.renderScene(theme, timeOverride, habits);
      particles.configure(activeWeather, particleDensity);

      app.ticker.add((ticker) => {
        const dtFactor = Math.min(2.5, ticker.deltaTime);
        scene.tick(dtFactor);
        particles.update(dtFactor);
      });
    })();

    const onResize = () => {
      if (appRef.current && sceneRef.current && particlesRef.current) {
        const w = appRef.current.screen.width;
        const h = appRef.current.screen.height;
        sceneRef.current.resize(w, h);
        particlesRef.current.resize(w, h);
      }
    };
    window.addEventListener('resize', onResize);

    return () => {
      destroyed = true;
      window.removeEventListener('resize', onResize);
      appRef.current?.destroy(true, { children: true });
      appRef.current = null;
      sceneRef.current = null;
      particlesRef.current = null;
    };
  }, []);

  useEffect(() => {
    sceneRef.current?.renderScene(theme, timeOverride, habits);
  }, [themeId, timeOverride]);

  useEffect(() => {
    sceneRef.current?.updatePlantsOnly(theme, timeOverride, habits);
  }, [habits, themeId, timeOverride]);

  useEffect(() => {
    particlesRef.current?.configure(activeWeather, particleDensity);
  }, [activeWeather, particleDensity]);

  useEffect(() => {
    sceneRef.current?.setParallax(parallaxEnabled, parallaxIntensity);
  }, [parallaxEnabled, parallaxIntensity]);

  useEffect(() => {
    sceneRef.current?.setPointer(pointerNorm.x, pointerNorm.y);
  }, [pointerNorm.x, pointerNorm.y]);

  useEffect(() => {
    const app = appRef.current;
    if (!app) return;
    if (performanceMode === 'paused_0' || !animationsEnabled) {
      app.ticker.stop();
      return;
    }
    if (!app.ticker.started) {
      app.ticker.start();
    }
    app.ticker.maxFPS =
      performanceMode === 'high_60'
        ? 60
        : performanceMode === 'balanced_30'
        ? 30
        : performanceMode === 'eco_15'
        ? 15
        : 5;
  }, [performanceMode, animationsEnabled]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    for (const hs of theme.hotspots) {
      const dist = Math.hypot((nx - hs.nx) * rect.width, (ny - hs.ny) * rect.height);
      if (dist <= hs.radius + 12) {
        const accentNum = parseInt(theme.accentHex.replace('#', ''), 16) || 0xff7b9c;
        sceneRef.current?.spawnBurst(e.clientX - rect.left, e.clientY - rect.top, accentNum);
        setToast({ emoji: hs.emoji, text: hs.reaction });
        setTimeout(() => setToast(null), 3200);
        onHotspotClick?.(hs.label, hs.sfx, hs.reaction, hs.emoji);
        return;
      }
    }
  };

  return (
    <div className="relative w-full h-full overflow-hidden" onClick={handleCanvasClick}>
      <div ref={hostRef} className="absolute inset-0 w-full h-full" />

      {/* Interactive Hotspot Badges */}
      {theme.hotspots.map((hs) => (
        <button
          key={hs.id}
          type="button"
          title={hs.label}
          onClick={(ev) => {
            ev.stopPropagation();
            const parent = ev.currentTarget.parentElement?.getBoundingClientRect();
            if (parent) {
              const accentNum = parseInt(theme.accentHex.replace('#', ''), 16) || 0xff7b9c;
              sceneRef.current?.spawnBurst(hs.nx * parent.width, hs.ny * parent.height, accentNum);
            }
            setToast({ emoji: hs.emoji, text: hs.reaction });
            setTimeout(() => setToast(null), 3200);
            onHotspotClick?.(hs.label, hs.sfx, hs.reaction, hs.emoji);
          }}
          style={{
            left: `${hs.nx * 100}%`,
            top: `${hs.ny * 100}%`,
            transform: 'translate(-50%, -50%)',
          }}
          className="absolute z-10 w-10 h-10 rounded-full flex items-center justify-center text-lg bg-white/80 hover:scale-115 active:scale-95 transition-transform shadow-md cursor-pointer border border-white/80"
        >
          {hs.emoji}
        </button>
      ))}

      {toast && (
        <div className="absolute bottom-28 right-8 z-20 px-4 py-2 rounded-full mochi-widget-surface text-sm font-medium flex items-center gap-2 animate-bounce">
          <span>{toast.emoji}</span>
          <span>{toast.text}</span>
        </div>
      )}
    </div>
  );
};

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Sliders } from 'lucide-react';
import { commands, type PerformanceMode, type RoamingPetConfig } from '../../bindings';
import { useMochiStore } from '../../store/useMochiStore';
import { getThemeDef } from '../../themes/themeCatalog';
import {
  getSpeciesMeta,
  resolvePetColors,
  usePetCustomProfile,
} from './petCustomization';
import {
  drawRefined32PixelPet,
  StudioVectorPetSvg,
  type StudioPetState,
} from './StudioVectorPetSvg';

interface ProPetCanvasProps {
  config: RoamingPetConfig;
  isFocusing: boolean;
  performanceMode: PerformanceMode;
  animationsEnabled: boolean;
  celebrateStamp: number;
  language?: string;
  onReportHitbox?: (rect: { id: string; x: number; y: number; w: number; h: number } | null) => void;
  onOpenCustomize?: () => void;
}

export const ProPetCanvas: React.FC<ProPetCanvasProps> = ({
  config,
  isFocusing,
  performanceMode,
  animationsEnabled,
  celebrateStamp,
  language = 'id',
  onReportHitbox,
  onOpenCustomize,
}) => {
  const custom = usePetCustomProfile();
  const pointerNorm = useMochiStore((s) => s.pointerNorm);
  const activeThemeId = useMochiStore((s) => s.settings?.wallpaper.theme_id ?? 'mochi_cat_cafe');
  const activeTheme = useMemo(() => getThemeDef(activeThemeId), [activeThemeId]);
  const speciesMeta = useMemo(() => getSpeciesMeta(custom.speciesId), [custom.speciesId]);
  const colors = useMemo(
    () => resolvePetColors(custom, activeTheme.accentHex),
    [custom, activeTheme.accentHex],
  );

  const [x, setX] = useState(380);
  const [dir, setDir] = useState<1 | -1>(1);
  const [petState, setPetState] = useState<StudioPetState>('idle');
  const [phase, setPhase] = useState(0);
  const [blinking, setBlinking] = useState(false);
  const [emote, setEmote] = useState<string | null>(null);
  const [heartBurst, setHeartBurst] = useState<number>(0);
  const [hovered, setHovered] = useState(false);
  const [dragging, setDragging] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pointerNormRef = useRef(pointerNorm);
  pointerNormRef.current = pointerNorm;
  const emoteTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stateRef = useRef({
    x: 380,
    dir: 1 as 1 | -1,
    petState: 'walk' as StudioPetState,
    phase: 0,
    frame: 0,
    lastFrameAt: 0,
    lastRenderAt: 0,
    nextSwitchAt: Date.now() + 4500,
    celebrateUntil: 0,
    dragging: false,
    dragStartX: 0,
    origX: 380,
  });

  const petSize = Math.max(58, Math.min(138, Math.round(78 * Math.max(0.75, Math.min(1.75, config.scale || 1)))));
  const frozen = performanceMode === 'paused_0' || !animationsEnabled;
  const effectiveSpeed = Math.max(0.35, Math.min(2.2, config.roam_speed || 1));

  // Natural blinking loop
  useEffect(() => {
    if (frozen) return;
    const id = window.setInterval(() => {
      setBlinking(true);
      window.setTimeout(() => setBlinking(false), 150);
    }, 3400 + Math.random() * 1800);
    return () => window.clearInterval(id);
  }, [frozen]);

  const showEmote = (msg: string, duration = 2200) => {
    if (!config.show_emote_bubbles) return;
    setEmote(msg);
    if (emoteTimerRef.current) clearTimeout(emoteTimerRef.current);
    emoteTimerRef.current = setTimeout(() => setEmote(null), duration);
  };

  useEffect(() => {
    if (celebrateStamp > 0) {
      stateRef.current.celebrateUntil = Date.now() + 2000;
      stateRef.current.petState = 'celebrate';
      setPetState('celebrate');
      setHeartBurst((n) => n + 1);
      showEmote(language === 'en' ? 'Nice job!' : 'Kerja bagus!', 2200);
    }
  }, [celebrateStamp, language]);

  // Smooth autonomous FSM + behavior engine (0 FPS when paused_0!)
  useEffect(() => {
    if (!config.is_enabled) {
      onReportHitbox?.(null);
      return;
    }

    const readCorridorObstacles = (): { dockRight: number; barLeft: number } => {
      try {
        const raw = localStorage.getItem('novadesk_bottom_obstacles');
        if (raw) {
          const parsed = JSON.parse(raw) as {
            folderDock?: { left?: number; right?: number };
            bottomBar?: { left?: number; right?: number };
          };
          return {
            dockRight: typeof parsed.folderDock?.right === 'number' ? parsed.folderDock.right : 320,
            barLeft:
              typeof parsed.bottomBar?.left === 'number'
                ? parsed.bottomBar.left
                : Math.max(480, window.innerWidth || 1280) - 24,
          };
        }
      } catch {
        // ignore storage errors
      }
      return {
        dockRight: 320,
        barLeft: Math.max(480, window.innerWidth || 1280) - 24,
      };
    };

    let obstacles = readCorridorObstacles();
    const obsTimer = window.setInterval(() => {
      obstacles = readCorridorObstacles();
    }, 500);

    let rafId = 0;
    const tick = (ts: number) => {
      const s = stateRef.current;
      const now = Date.now();
      const vpW = Math.max(480, window.innerWidth || 1280);
      const minX = Math.max(24, Math.min(vpW - petSize - 140, Math.round(obstacles.dockRight + 16)));
      const maxX = Math.max(
        minX + 70,
        Math.min(vpW - petSize - 24, Math.round(obstacles.barLeft - petSize - 16)),
      );

      if (s.x < minX) {
        s.x = minX;
        s.dir = 1;
        setDir(1);
        setX(Math.round(s.x));
      } else if (s.x > maxX) {
        s.x = maxX;
        s.dir = -1;
        setDir(-1);
        setX(Math.round(s.x));
      }

      if (!frozen && !s.dragging) {
        s.phase += 0.045 * (s.petState === 'walk' ? Math.max(0.8, effectiveSpeed) : 1);

        if (s.celebrateUntil > now) {
          s.petState = 'celebrate';
        } else if (custom.behaviorMode === 'sleepy_loaf' || (config.sleep_during_focus && isFocusing)) {
          s.petState = 'sleep';
        } else if (custom.behaviorMode === 'desk_guardian') {
          if (now >= s.nextSwitchAt) {
            const roll = Math.random();
            s.petState = roll < 0.55 ? 'sit' : roll < 0.85 ? 'idle' : 'groom';
            setPetState(s.petState);
            s.nextSwitchAt = now + 4500 + Math.random() * 5000;
          }
        } else if (custom.behaviorMode === 'curious_cursor') {
          const targetX = Math.max(
            minX,
            Math.min(maxX, pointerNormRef.current.x * vpW - petSize * 0.5),
          );
          const dx = targetX - s.x;
          if (Math.abs(dx) > 42) {
            const step = Math.sign(dx) * 1.15 * effectiveSpeed;
            s.x = Math.max(minX, Math.min(maxX, s.x + step));
            s.dir = dx >= 0 ? 1 : -1;
            s.petState = 'walk';
            setDir(s.dir);
            setX(Math.round(s.x));
          } else {
            s.petState = 'sit';
            s.dir = dx >= 0 ? 1 : -1;
            setDir(s.dir);
          }
        } else {
          // roam_free
          if (s.petState === 'walk') {
            const nextX = s.x + s.dir * 0.78 * effectiveSpeed;
            if (nextX <= minX) {
              s.x = minX;
              s.dir = 1;
              setDir(1);
            } else if (nextX >= maxX) {
              s.x = maxX;
              s.dir = -1;
              setDir(-1);
            } else {
              s.x = nextX;
            }
            setX(Math.round(s.x));
          }

          if (now >= s.nextSwitchAt) {
            const roll = Math.random();
            if (roll < 0.44) s.petState = 'walk';
            else if (roll < 0.68) s.petState = 'idle';
            else if (roll < 0.84) s.petState = 'sit';
            else if (roll < 0.94) s.petState = 'groom';
            else s.petState = 'sleep';

            if (s.petState === 'walk' && Math.random() < 0.4) {
              s.dir = s.dir === 1 ? -1 : 1;
              setDir(s.dir);
            }
            setPetState(s.petState);
            s.nextSwitchAt = now + 3800 + Math.random() * 4800;
          }
        }
      }

      if (custom.renderStyle === 'crisp_pixel') {
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (canvas && ctx) {
          const fps = s.petState === 'walk' || s.petState === 'celebrate' ? 8 : s.petState === 'sleep' ? 2 : 4;
          if (!frozen && ts - s.lastFrameAt >= 1000 / fps) {
            s.frame = (s.frame + 1) % 4;
            s.lastFrameAt = ts;
          }
          ctx.imageSmoothingEnabled = false;
          drawRefined32PixelPet(ctx, colors, custom.speciesId, custom.headwear, custom.neckwear, s.petState, s.frame);
        }
      } else if (ts - s.lastRenderAt >= 33) {
        s.lastRenderAt = ts;
        setPhase(s.phase);
        if (petState !== s.petState) setPetState(s.petState);
      }

      onReportHitbox?.({
        id: 'pet_pro_hero',
        x: s.x,
        y: (window.innerHeight || 720) - petSize - 18,
        w: petSize,
        h: petSize + 14,
      });

      if (!frozen) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      window.clearInterval(obsTimer);
    };
  }, [
    config.is_enabled,
    config.sleep_during_focus,
    effectiveSpeed,
    frozen,
    isFocusing,
    custom.renderStyle,
    custom.speciesId,
    custom.headwear,
    custom.neckwear,
    custom.behaviorMode,
    colors,
    petSize,
  ]);

  if (!config.is_enabled) return null;

  const lookOffset = {
    x: (pointerNorm.x - 0.5) * dir,
    y: pointerNorm.y - 0.5,
  };

  const triggerPetReaction = (msg?: string) => {
    void commands.petCompanion();
    void commands.playUiSfx('mascot_purr');
    stateRef.current.celebrateUntil = Date.now() + 1650;
    stateRef.current.petState = 'celebrate';
    setPetState('celebrate');
    setHeartBurst((n) => n + 1);
    showEmote(msg ?? (Math.random() > 0.5 ? `Meow ~ ${config.pet_name}` : 'Purr...'), 2100);
  };

  return (
    <div
      data-overlay-hitbox="pet_pro_hero"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onOpenCustomize?.();
      }}
      onDoubleClick={(e) => {
        e.stopPropagation();
        triggerPetReaction('Nyam! Enak');
      }}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.stopPropagation();
        const s = stateRef.current;
        s.dragging = true;
        s.dragStartX = e.clientX;
        s.origX = s.x;
        setDragging(true);

        const onMove = (ev: PointerEvent) => {
          const dx = ev.clientX - s.dragStartX;
          s.x = Math.max(24, Math.min((window.innerWidth || 1280) - petSize - 24, s.origX + dx));
          setX(Math.round(s.x));
        };
        const onUp = (ev: PointerEvent) => {
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
          s.dragging = false;
          setDragging(false);
          if (Math.abs(ev.clientX - s.dragStartX) < 5) {
            triggerPetReaction();
          }
        };
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
      }}
      title={`${config.pet_name} (${speciesMeta.name}) — Klik elus · Klik 2× camilan · Klik kanan kustomisasi`}
      className="pointer-events-auto fixed bottom-2 z-30 flex flex-col items-center select-none group"
      style={{
        left: `${x}px`,
        cursor: dragging ? 'grabbing' : 'grab',
      }}
    >
      {/* Floating Customize Shortcut on Hover */}
      {hovered && onOpenCustomize && (
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onOpenCustomize();
          }}
          title="Kustomisasi warna, aksesori & perilaku hewan"
          className="mb-1 px-2 py-0.5 rounded-full bg-[var(--surface-widget-elevated,rgba(24,24,32,0.92))] text-[var(--text-primary)] border border-[var(--border-subtle)] shadow-md text-[10px] font-bold flex items-center gap-1 hover:bg-[var(--accent-primary)] hover:text-white transition-colors cursor-pointer"
        >
          <Sliders className="w-2.5 h-2.5" /> Kustom
        </button>
      )}

      {/* Subtle Speech Bubble / Sleep Zz */}
      {(emote || petState === 'sleep') && (
        <div className="mb-0.5 px-2.5 py-0.5 rounded-full bg-[#FFFDF9] text-[#2B1E1A] border border-black/15 text-[10px] font-extrabold shadow-sm whitespace-nowrap">
          {emote ?? 'zZz'}
        </div>
      )}

      {/* Vector Heart Reaction Burst */}
      {heartBurst > 0 && petState === 'celebrate' && (
        <div key={heartBurst} className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 flex gap-1.5">
          {[0, 1, 2].map((i) => (
            <svg
              key={i}
              width="12"
              height="12"
              viewBox="0 0 24 24"
              fill="#FB7185"
              className="animate-bounce"
              style={{ animationDelay: `${i * 110}ms` }}
            >
              <path d="M12 21s-7-4.5-9.5-9C.5 8.5 2.5 5 6.5 5c2.2 0 3.7 1.2 5.5 3.1C13.8 6.2 15.3 5 17.5 5c4 0 6 3.5 4 7-2.5 4.5-9.5 9-9.5 9z" />
            </svg>
          ))}
        </div>
      )}

      {/* Dual-Engine Pet Visual */}
      <div
        style={{
          width: `${petSize}px`,
          height: `${petSize}px`,
          transform: `scaleX(${dir})`,
          transition: dragging ? 'none' : 'transform 180ms ease-out',
        }}
      >
        {custom.renderStyle === 'crisp_pixel' ? (
          <canvas
            ref={canvasRef}
            width={32}
            height={32}
            className="w-full h-full"
            style={{ imageRendering: 'pixelated' }}
          />
        ) : (
          <StudioVectorPetSvg
            speciesId={custom.speciesId}
            colors={colors}
            headwear={custom.headwear}
            neckwear={custom.neckwear}
            aura={custom.aura}
            state={petState}
            phase={phase}
            blinking={blinking}
            lookOffset={lookOffset}
            className="w-full h-full drop-shadow-[0_6px_12px_rgba(0,0,0,0.22)]"
          />
        )}
      </div>
    </div>
  );
};

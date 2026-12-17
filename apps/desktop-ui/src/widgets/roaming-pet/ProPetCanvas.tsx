import React, { useEffect, useMemo, useRef, useState } from 'react';
import { commands, type PerformanceMode, type RoamingPetConfig } from '../../bindings';
import { resolvePetPack, type PetSpritePackDef } from './spriteManifest';

type PetState = 'walk' | 'idle' | 'sit' | 'sleep' | 'groom' | 'celebrate';

interface ProPetCanvasProps {
  config: RoamingPetConfig;
  isFocusing: boolean;
  performanceMode: PerformanceMode;
  animationsEnabled: boolean;
  celebrateStamp: number;
  language?: string;
  onReportHitbox?: (rect: { id: string; x: number; y: number; w: number; h: number } | null) => void;
}

function px(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

/**
 * Draws a sharp 24x24 pixel-art sprite frame on an integer pixel grid
 * (`imageSmoothingEnabled = false`), tailored by species, state, and frame index.
 */
function drawCrispPixelPetFrame(
  ctx: CanvasRenderingContext2D,
  pack: PetSpritePackDef,
  state: PetState,
  frameIdx: number,
) {
  ctx.clearRect(0, 0, 24, 24);
  const { coat, coatShade, belly, accent, eye, nose } = pack.palette;
  const f = frameIdx % 4;
  const bobY = state === 'walk' && f % 2 === 1 ? -1 : state === 'celebrate' ? (f % 2 === 0 ? -3 : -1) : 0;
  const sleeping = state === 'sleep';
  const sitting = state === 'sit' || state === 'groom';

  // Tail (pixel-stepped wag)
  const tailWag = sleeping ? 0 : (f % 2 === 0 ? 0 : -1);
  if (pack.species === 'bunny') {
    px(ctx, 4, 15 + bobY, 2, 2, '#FFFFFF');
  } else if (pack.species === 'capybara') {
    // Capybara stays chunky and rounded cleanly without long cat tail
  } else if (pack.species === 'fox' || pack.species === 'dog') {
    px(ctx, 3, 12 + bobY + tailWag, 3, 3, coat);
    px(ctx, 2, 11 + bobY + tailWag, 2, 2, belly);
  } else {
    px(ctx, 4, 11 + bobY + tailWag, 2, 4, coatShade);
    px(ctx, 3, 9 + bobY + tailWag, 2, 2, accent);
  }

  // Torso body
  if (sleeping) {
    px(ctx, 6, 15 + bobY, 12, 5, coat);
    px(ctx, 7, 14 + bobY, 10, 2, coatShade);
    px(ctx, 9, 18 + bobY, 6, 2, belly);
  } else if (sitting) {
    px(ctx, 7, 13 + bobY, 9, 7, coat);
    px(ctx, 10, 14 + bobY, 5, 6, belly);
  } else {
    px(ctx, 6, 13 + bobY, 11, 6, coat);
    px(ctx, 8, 17 + bobY, 6, 2, belly);
    if (pack.packId === 'luizmelo_cat_calico') {
      px(ctx, 8, 13 + bobY, 4, 3, accent);
      px(ctx, 13, 14 + bobY, 2, 2, '#27272A');
    }
  }

  // Legs (animated walk cycle vs sitting paws)
  if (!sleeping) {
    if (sitting) {
      px(ctx, 8, 20, 2, 2, belly);
      px(ctx, 14, 20, 2, 2, belly);
    } else if (state === 'walk') {
      const stepA = f < 2 ? 0 : -1;
      const stepB = f < 2 ? -1 : 0;
      px(ctx, 7, 19 + stepA, 2, 3, coatShade);
      px(ctx, 10, 19 + stepB, 2, 3, belly);
      px(ctx, 13, 19 + stepA, 2, 3, coatShade);
      px(ctx, 15, 19 + stepB, 2, 3, belly);
    } else {
      px(ctx, 7, 19, 2, 3, coatShade);
      px(ctx, 10, 19, 2, 3, belly);
      px(ctx, 13, 19, 2, 3, coatShade);
      px(ctx, 15, 19, 2, 3, belly);
    }
  }

  // Head
  const hx = sleeping ? 12 : 12;
  const hy = (sleeping ? 12 : 7) + bobY;
  px(ctx, hx, hy, 8, 7, coat);
  px(ctx, hx + 1, hy + 4, 6, 3, belly);

  // Ears (distinct silhouette per species)
  if (pack.species === 'bunny') {
    px(ctx, hx + 1, hy - 5, 2, 5, coat);
    px(ctx, hx + 2, hy - 4, 1, 3, accent);
    px(ctx, hx + 5, hy - 5, 2, 5, coat);
    px(ctx, hx + 6, hy - 4, 1, 3, accent);
  } else if (pack.species === 'capybara') {
    px(ctx, hx + 1, hy - 1, 2, 2, coatShade);
    px(ctx, hx + 5, hy - 1, 2, 2, coatShade);
    // Tiny cute yuzu citrus on capybara's head!
    px(ctx, hx + 3, hy - 3, 3, 3, accent);
    px(ctx, hx + 4, hy - 4, 1, 1, '#22C55E');
  } else {
    px(ctx, hx + 1, hy - 2, 2, 2, coatShade);
    px(ctx, hx + 5, hy - 2, 2, 2, coatShade);
    px(ctx, hx + 2, hy - 1, 1, 1, nose);
    px(ctx, hx + 6, hy - 1, 1, 1, nose);
  }

  // Eyes (blinking cleanly on frame 3)
  if (sleeping || (state === 'idle' && f === 3)) {
    px(ctx, hx + 2, hy + 3, 2, 1, eye);
    px(ctx, hx + 5, hy + 3, 2, 1, eye);
  } else {
    px(ctx, hx + 2, hy + 2, 1, 2, eye);
    px(ctx, hx + 6, hy + 2, 1, 2, eye);
  }

  // Nose & Groom paw
  px(ctx, hx + 4, hy + 4, 1, 1, nose);
  if (state === 'groom' && f % 2 === 1) {
    px(ctx, hx + 5, hy + 5, 2, 2, belly);
  }
}

export const ProPetCanvas: React.FC<ProPetCanvasProps> = ({
  config,
  isFocusing,
  performanceMode,
  animationsEnabled,
  celebrateStamp,
  language = 'id',
  onReportHitbox,
}) => {
  const pack = useMemo(() => resolvePetPack(config.pet_species), [config.pet_species]);
  const [x, setX] = useState(320);
  const [dir, setDir] = useState<1 | -1>(1);
  const [petState, setPetState] = useState<PetState>('walk');
  const [emote, setEmote] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const externalSheetRef = useRef<HTMLImageElement | null>(null);
  const emoteTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stateRef = useRef({
    x: 320,
    dir: 1 as 1 | -1,
    petState: 'walk' as PetState,
    frame: 0,
    lastFrameAt: 0,
    nextSwitchAt: Date.now() + 5000,
    celebrateUntil: 0,
    dragging: false,
    dragStartX: 0,
    origX: 320,
  });

  const integerScale = Math.max(2, Math.min(3, Math.round((config.scale || 1) * pack.recommendedScale)));
  const pxW = pack.frameWidth * integerScale;
  const pxH = pack.frameHeight * integerScale;
  const frozen = performanceMode === 'paused_0' || !animationsEnabled;

  // Attempt loading optional external CC0/itch.io PNG sprite sheet via nova-asset://
  useEffect(() => {
    externalSheetRef.current = null;
    const img = new Image();
    img.onload = () => {
      externalSheetRef.current = img;
    };
    img.onerror = () => {
      externalSheetRef.current = null;
    };
    img.src = `http://nova-asset.localhost/pets/${pack.packId}/sheet.png`;
  }, [pack.packId]);

  const showEmote = (msg: string, duration = 2100) => {
    if (!config.show_emote_bubbles) return;
    setEmote(msg);
    if (emoteTimerRef.current) clearTimeout(emoteTimerRef.current);
    emoteTimerRef.current = setTimeout(() => setEmote(null), duration);
  };

  useEffect(() => {
    if (celebrateStamp > 0) {
      stateRef.current.celebrateUntil = Date.now() + 1800;
      stateRef.current.petState = 'celebrate';
      setPetState('celebrate');
      showEmote(language === 'en' ? 'yay! ♥' : 'yeay! ♥', 2200);
    }
  }, [celebrateStamp, language]);

  // Crisp animation & autonomous FSM loop (0 FPS when fullscreen game / paused_0!)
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
            dockRight: typeof parsed.folderDock?.right === 'number' ? parsed.folderDock.right : 360,
            barLeft:
              typeof parsed.bottomBar?.left === 'number'
                ? parsed.bottomBar.left
                : Math.max(480, window.innerWidth || 1280) - 28,
          };
        }
      } catch {
        // ignore storage errors
      }
      return {
        dockRight: 360,
        barLeft: Math.max(480, window.innerWidth || 1280) - 28,
      };
    };

    let obstacles = readCorridorObstacles();
    const obsTimer = setInterval(() => {
      obstacles = readCorridorObstacles();
    }, 450);

    let rafId = 0;
    const tick = (ts: number) => {
      const s = stateRef.current;
      const now = Date.now();
      const vpW = Math.max(480, window.innerWidth || 1280);
      const minX = Math.max(24, Math.min(vpW - pxW - 140, Math.round(obstacles.dockRight + 20)));
      const maxX = Math.max(
        minX + 60,
        Math.min(vpW - pxW - 24, Math.round(obstacles.barLeft - pxW - 20)),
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
        if (s.celebrateUntil > now) {
          s.petState = 'celebrate';
        } else if (config.sleep_during_focus && isFocusing) {
          s.petState = 'sleep';
        } else {
          if (s.petState === 'walk') {
            const nextX = s.x + s.dir * 0.72 * config.roam_speed;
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
            if (roll < 0.45) s.petState = 'walk';
            else if (roll < 0.70) s.petState = 'idle';
            else if (roll < 0.85) s.petState = 'sit';
            else if (roll < 0.94) s.petState = 'groom';
            else s.petState = 'sleep';
            if (s.petState === 'walk' && Math.random() < 0.4) {
              s.dir = s.dir === 1 ? -1 : 1;
              setDir(s.dir);
            }
            setPetState(s.petState);
            s.nextSwitchAt = now + 3800 + Math.random() * 4500;
          }
        }
      }

      // Draw crisp pixel frame onto <canvas>
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (canvas && ctx) {
        const animSpec = pack.animations[s.petState] ?? pack.animations.idle;
        const frameInterval = 1000 / Math.max(1, animSpec.fps);
        if (!frozen && ts - s.lastFrameAt >= frameInterval) {
          s.frame = (s.frame + 1) % animSpec.frames;
          s.lastFrameAt = ts;
        }
        ctx.imageSmoothingEnabled = false;
        const ext = externalSheetRef.current;
        if (ext && ext.complete && ext.naturalWidth >= pack.frameWidth) {
          ctx.clearRect(0, 0, pack.frameWidth, pack.frameHeight);
          const sx = (s.frame % animSpec.frames) * pack.frameWidth;
          const sy = animSpec.row * pack.frameHeight;
          ctx.drawImage(
            ext,
            sx,
            Math.min(sy, Math.max(0, ext.naturalHeight - pack.frameHeight)),
            pack.frameWidth,
            pack.frameHeight,
            0,
            0,
            pack.frameWidth,
            pack.frameHeight,
          );
        } else {
          drawCrispPixelPetFrame(ctx, pack, s.petState, s.frame);
        }
      }

      onReportHitbox?.({
        id: 'pet_pro_hero',
        x: s.x,
        y: (window.innerHeight || 720) - pxH - 14,
        w: pxW,
        h: pxH + 8,
      });

      if (!frozen) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      clearInterval(obsTimer);
    };
  }, [config.is_enabled, config.roam_speed, config.sleep_during_focus, frozen, isFocusing, pack, pxW, pxH]);

  if (!config.is_enabled) return null;

  return (
    <div
      data-overlay-hitbox="pet_pro_hero"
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
          s.x = Math.max(36, Math.min((window.innerWidth || 1280) - pxW - 24, s.origX + dx));
          setX(Math.round(s.x));
        };
        const onUp = (ev: PointerEvent) => {
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
          s.dragging = false;
          setDragging(false);
          if (Math.abs(ev.clientX - s.dragStartX) < 5) {
            // Single click = pet!
            void commands.petCompanion();
            void commands.playUiSfx('mascot_purr');
            s.celebrateUntil = Date.now() + 1600;
            setPetState('celebrate');
            showEmote(Math.random() > 0.5 ? '♥' : `${config.pet_name}!`, 2000);
          }
        };
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
      }}
      title={`${config.pet_name} (${pack.displayName}) — Klik untuk elus, geser di meja`}
      className="pointer-events-auto fixed bottom-3 z-30 flex flex-col items-center select-none"
      style={{
        left: `${x}px`,
        cursor: dragging ? 'grabbing' : 'grab',
      }}
    >
      {/* Crisp Mini Comic Speech Bubble */}
      {(emote || petState === 'sleep') && (
        <div className="mb-0.5 px-2 py-0.5 rounded-full bg-[#FFFDF8] text-[#2B1E1A] border border-black/15 text-[10px] font-extrabold shadow-sm whitespace-nowrap">
          {emote ?? 'zZz'}
        </div>
      )}

      {/* Grounded Crisp Pixel-Art Canvas (flipped horizontally by walking dir) */}
      <div className="relative flex flex-col items-center">
        <canvas
          ref={canvasRef}
          width={pack.frameWidth}
          height={pack.frameHeight}
          style={{
            width: `${pxW}px`,
            height: `${pxH}px`,
            imageRendering: 'pixelated',
            transform: `scaleX(${dir})`,
          }}
        />
        {/* Grounding Elliptical Contact Shadow on Desk Ledge */}
        <div
          className="-mt-1.5 rounded-full pointer-events-none"
          style={{
            width: `${Math.round(pxW * 0.64)}px`,
            height: '6px',
            backgroundColor: 'rgba(20, 14, 10, 0.26)',
            filter: 'blur(1px)',
          }}
        />
      </div>
    </div>
  );
};

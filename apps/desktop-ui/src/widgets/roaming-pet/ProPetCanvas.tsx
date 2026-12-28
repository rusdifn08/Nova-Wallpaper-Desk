import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  CalendarDays,
  Check,
  Droplets,
  Eye,
  Moon,
  Pause,
  Play,
  ShieldAlert,
  Sliders,
  Timer,
  X,
} from 'lucide-react';
import { commands, type PerformanceMode, type RoamingPetConfig } from '../../bindings';
import { usePopupPrefs } from '../../components/ui/AutoDismissToastCard';
import { useMochiStore } from '../../store/useMochiStore';
import { getThemeDef } from '../../themes/themeCatalog';
import {
  getSpeciesMeta,
  getSpeciesVoiceCue,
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

interface ActivePetBubble {
  key: string;
  kind: 'water' | 'stretch' | 'eye_care' | 'bedtime' | 'calendar' | 'distraction';
  accent: string;
  title: string;
  message: string;
  actionLabel: string;
  guidedSec?: number;
  onAction: () => Promise<void>;
  onSecondary?: { label: string; onClick: () => Promise<void> };
  onDismiss: () => void;
}

function pickDestinationX(curX: number, minX: number, maxX: number): number {
  const span = Math.max(80, maxX - minX);
  const third = span / 3;
  const curZone = curX < minX + third ? 0 : curX < minX + third * 2 ? 1 : 2;
  // 75% bias toward a DIFFERENT horizontal zone so the pet genuinely explores Left, Center & Right!
  let targetZone = curZone;
  if (Math.random() < 0.78) {
    const others = [0, 1, 2].filter((z) => z !== curZone);
    targetZone = others[Math.floor(Math.random() * others.length)];
  } else {
    targetZone = Math.floor(Math.random() * 3);
  }
  const zoneStart = minX + targetZone * third;
  return Math.round(Math.max(minX, Math.min(maxX, zoneStart + Math.random() * third)));
}

function pickRandomAntic(
  prev: StudioPetState,
  justArrived: boolean,
): { next: StudioPetState; durMs: number; speedFactor: number; needsTarget: boolean } {
  const roll = Math.random();
  let next: StudioPetState;

  if (justArrived) {
    // Arrived at a new spot across the screen: perform an expressive pose/antic!
    if (roll < 0.16) next = 'sit';
    else if (roll < 0.28) next = 'groom';
    else if (roll < 0.40) next = 'stretch';
    else if (roll < 0.52) next = 'sniff';
    else if (roll < 0.64) next = 'play_ball';
    else if (roll < 0.74) next = 'chase_butterfly';
    else if (roll < 0.83) next = 'yawn';
    else if (roll < 0.90) next = 'loaf';
    else if (roll < 0.95) next = 'sleep';
    else next = 'pounce';
  } else {
    // Ready to move or switch antic spontaneously!
    if (roll < 0.30) next = 'walk';
    else if (roll < 0.48) next = 'trot';
    else if (roll < 0.59) next = 'zoomies';
    else if (roll < 0.67) next = 'pounce';
    else if (roll < 0.74) next = 'play_ball';
    else if (roll < 0.81) next = 'chase_butterfly';
    else if (roll < 0.87) next = 'stretch';
    else if (roll < 0.92) next = 'groom';
    else if (roll < 0.96) next = 'yawn';
    else next = 'sniff';
  }

  // Prevent repetitive identical stationary pose back-to-back
  if (next === prev && next !== 'walk' && next !== 'trot' && next !== 'zoomies') {
    next = Math.random() < 0.65 ? 'walk' : 'zoomies';
  }

  const needsTarget = next === 'walk' || next === 'trot' || next === 'zoomies' || next === 'pounce';
  const durMs =
    next === 'zoomies'
      ? 3800 + Math.random() * 2600
      : next === 'trot'
      ? 4500 + Math.random() * 3500
      : next === 'walk'
      ? 6000 + Math.random() * 6000
      : next === 'pounce'
      ? 2200 + Math.random() * 1400
      : next === 'stretch' || next === 'yawn'
      ? 2600 + Math.random() * 1500
      : next === 'play_ball' || next === 'chase_butterfly'
      ? 4000 + Math.random() * 2800
      : next === 'sleep'
      ? 6500 + Math.random() * 5500
      : 3200 + Math.random() * 3600;

  const speedFactor =
    next === 'zoomies'
      ? 2.25 + Math.random() * 0.55
      : next === 'trot'
      ? 1.45 + Math.random() * 0.35
      : next === 'pounce'
      ? 1.25 + Math.random() * 0.35
      : next === 'walk'
      ? 0.82 + Math.random() * 0.48
      : 0;

  return { next, durMs, speedFactor, needsTarget };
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
  const popupPrefs = usePopupPrefs();
  const pointerNorm = useMochiStore((s) => s.pointerNorm);
  const activeThemeId = useMochiStore((s) => s.settings?.wallpaper.theme_id ?? 'mochi_cat_cafe');
  const activeWellnessReminder = useMochiStore((s) => s.activeWellnessReminder);
  const activeCalendarReminder = useMochiStore((s) => s.activeCalendarReminder);
  const activeDistraction = useMochiStore((s) => s.activeDistraction);
  const clearWellnessReminder = useMochiStore((s) => s.clearWellnessReminder);
  const clearCalendarReminder = useMochiStore((s) => s.clearCalendarReminder);
  const clearDistraction = useMochiStore((s) => s.clearDistraction);
  const refreshBootstrap = useMochiStore((s) => s.refreshBootstrap);

  const activeTheme = useMemo(() => getThemeDef(activeThemeId), [activeThemeId]);
  const speciesMeta = useMemo(() => getSpeciesMeta(custom.speciesId), [custom.speciesId]);
  const colors = useMemo(
    () => resolvePetColors(custom, activeTheme.accentHex),
    [custom, activeTheme.accentHex],
  );

  const [x, setX] = useState(380);
  const [dir, setDir] = useState<1 | -1>(1);
  const [petState, setPetState] = useState<StudioPetState>('walk');
  const [phase, setPhase] = useState(0);
  const [blinking, setBlinking] = useState(false);
  const [emote, setEmote] = useState<string | null>(null);
  const [heartBurst, setHeartBurst] = useState<number>(0);
  const [hovered, setHovered] = useState(false);
  const [bubbleHovered, setBubbleHovered] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [bubbleRemMs, setBubbleRemMs] = useState(0);
  const [guidedLeft, setGuidedLeft] = useState<number | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const pointerNormRef = useRef(pointerNorm);
  pointerNormRef.current = pointerNorm;
  const emoteTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stateRef = useRef({
    x: 380,
    dir: 1 as 1 | -1,
    petState: 'walk' as StudioPetState,
    phase: 0,
    curSpeed: 0.9,
    targetSpeed: 0.9,
    targetX: null as number | null,
    lastAutoSfxAt: 0,
    frame: 0,
    lastFrameAt: 0,
    lastRenderAt: 0,
    nextSwitchAt: Date.now() + 4200,
    celebrateUntil: 0,
    dragging: false,
    dragStartX: 0,
    origX: 380,
  });

  const petSize = Math.max(58, Math.min(138, Math.round(78 * Math.max(0.75, Math.min(1.75, config.scale || 1)))));
  const frozen = performanceMode === 'paused_0' || !animationsEnabled;
  const effectiveSpeed = Math.max(0.35, Math.min(2.2, config.roam_speed || 1));

  // Build active interactive reminder bubble if user selected 'pet_bubble' or 'both'
  const showReminderViaPet =
    popupPrefs.deliveryMode === 'pet_bubble' || popupPrefs.deliveryMode === 'both';

  const activeBubble: ActivePetBubble | null = useMemo(() => {
    if (!showReminderViaPet) return null;
    if (activeWellnessReminder) {
      const rt = activeWellnessReminder.reminder_type;
      if (rt === 'water') {
        return {
          key: `w-${activeWellnessReminder.title}-${activeWellnessReminder.message}`,
          kind: 'water',
          accent: '#0EA5E9',
          title: activeWellnessReminder.title,
          message: activeWellnessReminder.message,
          actionLabel: '+250ml Air',
          onAction: async () => {
            await commands.logWellness('water', 250);
            await commands.playUiSfx('water_drop');
            await refreshBootstrap();
          },
          onSecondary: {
            label: '+500ml',
            onClick: async () => {
              await commands.logWellness('water', 500);
              await commands.playUiSfx('water_drop');
              await refreshBootstrap();
            },
          },
          onDismiss: clearWellnessReminder,
        };
      }
      if (rt === 'stretch') {
        return {
          key: `s-${activeWellnessReminder.title}`,
          kind: 'stretch',
          accent: '#10B981',
          title: activeWellnessReminder.title,
          message: activeWellnessReminder.message,
          actionLabel: 'Sudah Stretch',
          guidedSec: 20,
          onAction: async () => {
            await commands.logWellness('stretch', 30);
            await refreshBootstrap();
          },
          onDismiss: clearWellnessReminder,
        };
      }
      if (rt === 'eye_care') {
        return {
          key: `e-${activeWellnessReminder.title}`,
          kind: 'eye_care',
          accent: '#06B6D4',
          title: activeWellnessReminder.title,
          message: activeWellnessReminder.message,
          actionLabel: 'Mata Segar',
          guidedSec: 20,
          onAction: async () => {
            await commands.logWellness('eye_care', 20);
            await refreshBootstrap();
          },
          onDismiss: clearWellnessReminder,
        };
      }
      return {
        key: `b-${activeWellnessReminder.title}`,
        kind: 'bedtime',
        accent: '#6366F1',
        title: activeWellnessReminder.title,
        message: activeWellnessReminder.message,
        actionLabel: 'Siap Istirahat',
        onAction: async () => clearWellnessReminder(),
        onDismiss: clearWellnessReminder,
      };
    }
    if (activeCalendarReminder) {
      return {
        key: `c-${activeCalendarReminder.event_id}-${activeCalendarReminder.title}`,
        kind: 'calendar',
        accent: '#EC4899',
        title: activeCalendarReminder.title,
        message:
          activeCalendarReminder.minutes_until <= 1
            ? 'Agenda dimulai sekarang!'
            : `Dimulai dalam ${activeCalendarReminder.minutes_until} menit.`,
        actionLabel: 'Mengerti',
        onAction: async () => clearCalendarReminder(),
        onDismiss: clearCalendarReminder,
      };
    }
    if (activeDistraction) {
      return {
        key: `d-${activeDistraction.app_name}`,
        kind: 'distraction',
        accent: '#F59E0B',
        title: 'Tetap Fokus Ya',
        message: `Terdeteksi membuka ${activeDistraction.app_name} saat sesi fokus.`,
        actionLabel: 'Kembali Fokus',
        onAction: async () => clearDistraction(),
        onSecondary: {
          label: 'Snooze 5m',
          onClick: async () => {
            await commands.snoozeDistractionShield(5);
            clearDistraction();
          },
        },
        onDismiss: clearDistraction,
      };
    }
    return null;
  }, [
    showReminderViaPet,
    activeWellnessReminder,
    activeCalendarReminder,
    activeDistraction,
    refreshBootstrap,
    clearWellnessReminder,
    clearCalendarReminder,
    clearDistraction,
  ]);

  const totalBubbleMs = Math.max(3000, popupPrefs.autoDismissSec * 1000);

  // Reset & gently alert pet when a reminder bubble arrives
  useEffect(() => {
    if (!activeBubble) {
      setBubbleRemMs(0);
      setGuidedLeft(null);
      return;
    }
    setBubbleRemMs(totalBubbleMs);
    setGuidedLeft(null);
    stateRef.current.petState = activeBubble.kind === 'stretch' ? 'stretch' : 'sit';
    stateRef.current.nextSwitchAt = Date.now() + 4500;
    setPetState(stateRef.current.petState);
  }, [activeBubble?.key, totalBubbleMs]);

  // Auto-dismiss countdown for pet reminder bubble
  useEffect(() => {
    if (!activeBubble || guidedLeft !== null) return;
    if (popupPrefs.pauseOnHover && bubbleHovered) return;
    const step = 60;
    const timer = window.setInterval(() => {
      setBubbleRemMs((prev) => {
        const next = prev - step;
        if (next <= 0) {
          window.clearInterval(timer);
          activeBubble.onDismiss();
          return 0;
        }
        return next;
      });
    }, step);
    return () => window.clearInterval(timer);
  }, [activeBubble?.key, bubbleHovered, popupPrefs.pauseOnHover, guidedLeft]);

  // Inline guided timer inside pet bubble (Posture Stretch / Eye Care)
  useEffect(() => {
    if (!activeBubble || guidedLeft === null) return;
    const timer = window.setInterval(() => {
      setGuidedLeft((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          window.clearInterval(timer);
          void activeBubble.onAction().finally(() => activeBubble.onDismiss());
          return null;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activeBubble?.key, guidedLeft !== null]);

  // Natural blinking loop
  useEffect(() => {
    if (frozen) return;
    const id = window.setInterval(() => {
      setBlinking(true);
      window.setTimeout(() => setBlinking(false), 140);
    }, 2800 + Math.random() * 2400);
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

  // Full-width zone-aware autonomous roaming AI & throttled SFX (0 FPS when paused_0!)
  useEffect(() => {
    if (!config.is_enabled) {
      onReportHitbox?.(null);
      return;
    }

    const playAnticSfx = (stateName: StudioPetState, now: number) => {
      if (!custom.petSoundsEnabled || frozen) return;
      if (now - stateRef.current.lastAutoSfxAt < 22000) return;
      if (stateName === 'zoomies') {
        stateRef.current.lastAutoSfxAt = now;
        void commands.playUiSfx('pet_zoomies');
      } else if (stateName === 'yawn') {
        stateRef.current.lastAutoSfxAt = now;
        void commands.playUiSfx('pet_yawn');
      } else if (stateName === 'pounce') {
        stateRef.current.lastAutoSfxAt = now;
        void commands.playUiSfx('pet_bunny_hop');
      } else if (stateName === 'chase_butterfly' || stateName === 'play_ball') {
        stateRef.current.lastAutoSfxAt = now;
        void commands.playUiSfx(getSpeciesVoiceCue(custom.speciesId));
      }
    };

    let rafId = 0;
    const tick = (ts: number) => {
      const s = stateRef.current;
      const now = Date.now();
      const vpW = Math.max(480, window.innerWidth || 1280);
      // Full-screen horizontal roaming (never trapped behind Folder Dock at bottom-right!)
      const minX = 20;
      const maxX = Math.max(minX + 120, vpW - petSize - 20);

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
        const paceMult =
          s.petState === 'zoomies'
            ? 1.95
            : s.petState === 'trot'
            ? 1.45
            : s.petState === 'walk'
            ? Math.max(0.85, effectiveSpeed)
            : 1;
        s.phase += 0.044 * paceMult;

        if (s.celebrateUntil > now) {
          s.petState = 'celebrate';
          s.targetSpeed = 0;
        } else if (activeBubble && bubbleHovered) {
          // Sit attentively while user interacts with the pet's reminder bubble
          s.petState = 'sit';
          s.targetSpeed = 0;
        } else if (custom.behaviorMode === 'sleepy_loaf' || (config.sleep_during_focus && isFocusing)) {
          s.petState = 'sleep';
          s.targetSpeed = 0;
        } else if (custom.behaviorMode === 'desk_guardian') {
          s.targetSpeed = 0;
          if (now >= s.nextSwitchAt) {
            const pick = Math.random();
            s.petState =
              pick < 0.25
                ? 'sit'
                : pick < 0.45
                ? 'loaf'
                : pick < 0.62
                ? 'groom'
                : pick < 0.76
                ? 'stretch'
                : pick < 0.88
                ? 'yawn'
                : 'sniff';
            setPetState(s.petState);
            playAnticSfx(s.petState, now);
            s.nextSwitchAt = now + 3800 + Math.random() * 4800;
          }
        } else if (custom.behaviorMode === 'curious_cursor') {
          const cursorTarget = Math.max(
            minX,
            Math.min(maxX, pointerNormRef.current.x * vpW - petSize * 0.5),
          );
          const dx = cursorTarget - s.x;
          if (Math.abs(dx) > 48) {
            s.dir = dx >= 0 ? 1 : -1;
            s.petState = Math.abs(dx) > 360 ? 'zoomies' : Math.abs(dx) > 190 ? 'trot' : 'walk';
            s.targetSpeed =
              (s.petState === 'zoomies' ? 2.15 : s.petState === 'trot' ? 1.45 : 0.98) *
              effectiveSpeed;
            setDir(s.dir);
          } else {
            s.targetSpeed = 0;
            if (s.petState === 'walk' || s.petState === 'trot' || s.petState === 'zoomies') {
              s.petState = Math.random() < 0.5 ? 'sit' : Math.random() < 0.5 ? 'play_ball' : 'idle';
              setPetState(s.petState);
            }
          }
        } else {
          // Organic zone-switching roam_free explorer across the entire screen!
          const isMoving =
            s.petState === 'walk' ||
            s.petState === 'trot' ||
            s.petState === 'zoomies' ||
            s.petState === 'pounce';

          let arrived = false;
          if (isMoving && s.targetX !== null) {
            const dx = s.targetX - s.x;
            if (Math.abs(dx) <= 14) {
              arrived = true;
              s.targetX = null;
            } else {
              const wantDir: 1 | -1 = dx >= 0 ? 1 : -1;
              if (wantDir !== s.dir) {
                s.dir = wantDir;
                setDir(wantDir);
              }
            }
          } else if (isMoving && s.targetX === null) {
            s.targetX = pickDestinationX(s.x, minX, maxX);
            s.dir = s.targetX >= s.x ? 1 : -1;
            setDir(s.dir);
          }

          if (arrived || now >= s.nextSwitchAt) {
            const picked = pickRandomAntic(s.petState, arrived);
            s.petState = picked.next;
            s.targetSpeed = picked.speedFactor * effectiveSpeed;
            if (picked.needsTarget) {
              s.targetX = pickDestinationX(s.x, minX, maxX);
              s.dir = s.targetX >= s.x ? 1 : -1;
              setDir(s.dir);
            } else {
              s.targetX = null;
            }
            setPetState(s.petState);
            playAnticSfx(s.petState, now);
            s.nextSwitchAt = now + picked.durMs;
          }
        }

        // Smooth acceleration/deceleration easing
        s.curSpeed += (s.targetSpeed - s.curSpeed) * 0.085;
        if (s.curSpeed > 0.04) {
          const nextX = s.x + s.dir * s.curSpeed;
          if (nextX <= minX) {
            s.x = minX;
            s.dir = 1;
            s.targetX = pickDestinationX(minX, minX, maxX);
            setDir(1);
          } else if (nextX >= maxX) {
            s.x = maxX;
            s.dir = -1;
            s.targetX = pickDestinationX(maxX, minX, maxX);
            setDir(-1);
          } else {
            s.x = nextX;
          }
          setX(Math.round(s.x));
        }
      }

      if (custom.renderStyle === 'crisp_pixel') {
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (canvas && ctx) {
          const fps =
            s.petState === 'zoomies'
              ? 12
              : s.petState === 'trot'
              ? 10
              : s.petState === 'walk' || s.petState === 'celebrate'
              ? 8
              : s.petState === 'sleep'
              ? 2
              : 4;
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

      // Report tight bounding rect including reminder bubble when visible
      const elRect = containerRef.current?.getBoundingClientRect();
      if (elRect && elRect.width > 0 && elRect.height > 0) {
        onReportHitbox?.({
          id: 'pet_pro_hero',
          x: elRect.left,
          y: elRect.top,
          w: elRect.width,
          h: elRect.height,
        });
      } else {
        onReportHitbox?.({
          id: 'pet_pro_hero',
          x: s.x,
          y: (window.innerHeight || 720) - petSize - 18,
          w: petSize,
          h: petSize + 14,
        });
      }

      if (!frozen) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
    };
  }, [
    config.is_enabled,
    config.sleep_during_focus,
    effectiveSpeed,
    frozen,
    isFocusing,
    activeBubble?.key,
    bubbleHovered,
    custom.renderStyle,
    custom.speciesId,
    custom.headwear,
    custom.neckwear,
    custom.behaviorMode,
    custom.petSoundsEnabled,
    colors,
    petSize,
  ]);

  if (!config.is_enabled) return null;

  const lookOffset = {
    x: (pointerNorm.x - 0.5) * dir,
    y: pointerNorm.y - 0.5,
  };

  const triggerPetReaction = (msg?: string, customSfx?: string) => {
    void commands.petCompanion();
    const voice = customSfx ?? getSpeciesVoiceCue(custom.speciesId);
    void commands.playUiSfx(voice);
    stateRef.current.celebrateUntil = Date.now() + 1650;
    stateRef.current.petState = 'celebrate';
    setPetState('celebrate');
    setHeartBurst((n) => n + 1);
    const cheer =
      speciesMeta.group === 'cat'
        ? Math.random() > 0.5
          ? `Meow ~ ${config.pet_name}`
          : 'Purr...'
        : speciesMeta.id === 'shiba_inu' || speciesMeta.id === 'corgi_pup'
        ? `Arf! ${config.pet_name}`
        : speciesMeta.id === 'golden_duck'
        ? 'Kwek kwek!'
        : speciesMeta.id === 'snow_owl'
        ? 'Hoo ~ hoo'
        : speciesMeta.id === 'penguin_chick'
        ? 'Peep!'
        : `${config.pet_name} senang!`;
    showEmote(msg ?? cheer, 2100);
  };

  const BubbleIcon =
    activeBubble?.kind === 'water'
      ? Droplets
      : activeBubble?.kind === 'stretch'
      ? Activity
      : activeBubble?.kind === 'eye_care'
      ? Eye
      : activeBubble?.kind === 'bedtime'
      ? Moon
      : activeBubble?.kind === 'calendar'
      ? CalendarDays
      : ShieldAlert;

  const bubblePct = Math.max(0, Math.min(100, (bubbleRemMs / totalBubbleMs) * 100));
  const vpWNow = typeof window !== 'undefined' ? window.innerWidth || 1280 : 1280;
  const bubbleAlignRight = x > vpWNow - 290;

  return (
    <div
      ref={containerRef}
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
        triggerPetReaction('Nyam! Enak', 'pet_nibble');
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
      {/* === INTERACTIVE PET REMINDER SPEECH BUBBLE (Auto-Dismiss) === */}
      {activeBubble && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          onMouseEnter={() => setBubbleHovered(true)}
          onMouseLeave={() => setBubbleHovered(false)}
          className={`mb-1.5 relative w-[248px] rounded-2xl overflow-hidden mochi-widget-surface backdrop-blur-2xl shadow-2xl border transition-all ${
            bubbleAlignRight ? 'self-end' : 'self-center'
          }`}
          style={{
            borderColor: `${activeBubble.accent}80`,
            boxShadow: `0 14px 32px -10px rgba(0,0,0,0.35), 0 0 0 1px ${activeBubble.accent}22`,
          }}
        >
          <div className="p-2.5 flex flex-col gap-1.5">
            <div className="flex items-start justify-between gap-1.5">
              <div className="flex items-center gap-1.5 min-w-0">
                <span
                  className="w-6 h-6 rounded-lg shrink-0 flex items-center justify-center"
                  style={{ backgroundColor: `${activeBubble.accent}22`, color: activeBubble.accent }}
                >
                  <BubbleIcon className="w-3.5 h-3.5" />
                </span>
                <div className="min-w-0">
                  <div className="text-[11px] font-extrabold text-[var(--text-primary)] leading-tight truncate">
                    {activeBubble.title}
                  </div>
                  <div className="text-[9.5px] font-semibold text-[var(--text-muted)] inline-flex items-center gap-1">
                    {guidedLeft !== null ? (
                      <>
                        <Timer className="w-2.5 h-2.5 text-emerald-500" /> {guidedLeft}d tersisa
                      </>
                    ) : popupPrefs.pauseOnHover && bubbleHovered ? (
                      <>
                        <Pause className="w-2.5 h-2.5" /> Dijeda
                      </>
                    ) : (
                      <span>Tutup {Math.ceil(bubbleRemMs / 1000)}d</span>
                    )}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={activeBubble.onDismiss}
                className="p-0.5 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer shrink-0"
                title="Tutup"
              >
                <X className="w-3 h-3" />
              </button>
            </div>

            <p className="text-[10.5px] leading-snug text-[var(--text-secondary)]">
              {guidedLeft !== null
                ? `Ikuti perlahan bersama ${config.pet_name} — otomatis tercatat saat selesai.`
                : activeBubble.message}
            </p>

            <div className="flex items-center gap-1 flex-wrap pt-0.5">
              {activeBubble.guidedSec && guidedLeft === null && (
                <button
                  type="button"
                  onClick={() => setGuidedLeft(activeBubble.guidedSec ?? 20)}
                  className="px-2 py-1 rounded-lg text-[10px] font-bold text-white flex items-center gap-1 cursor-pointer hover:brightness-110"
                  style={{ backgroundColor: activeBubble.accent }}
                >
                  <Play className="w-2.5 h-2.5 fill-current" /> Mulai {activeBubble.guidedSec}d
                </button>
              )}
              <button
                type="button"
                onClick={() => void activeBubble.onAction().finally(() => activeBubble.onDismiss())}
                className={`px-2 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 cursor-pointer ${
                  activeBubble.guidedSec
                    ? 'bg-[var(--surface-interactive)] text-[var(--text-primary)]'
                    : 'text-white hover:brightness-110'
                }`}
                style={activeBubble.guidedSec ? undefined : { backgroundColor: activeBubble.accent }}
              >
                {!activeBubble.guidedSec && <Check className="w-2.5 h-2.5" />}
                <span>{activeBubble.actionLabel}</span>
              </button>
              {activeBubble.onSecondary && (
                <button
                  type="button"
                  onClick={() => void activeBubble.onSecondary!.onClick().finally(() => activeBubble.onDismiss())}
                  className="px-2 py-1 rounded-lg bg-[var(--surface-interactive)] text-[var(--text-primary)] text-[10px] font-bold cursor-pointer hover:brightness-95"
                >
                  {activeBubble.onSecondary.label}
                </button>
              )}
            </div>
          </div>

          <div className="h-[3px] w-full bg-[var(--surface-interactive)]/80">
            <div
              className="h-full transition-[width] duration-75 linear"
              style={{
                width: `${guidedLeft !== null ? (guidedLeft / Math.max(1, activeBubble.guidedSec ?? 20)) * 100 : bubblePct}%`,
                backgroundColor: activeBubble.accent,
              }}
            />
          </div>
        </div>
      )}

      {/* Floating Customize Shortcut on Hover */}
      {hovered && !activeBubble && onOpenCustomize && (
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
      {!activeBubble && (emote || petState === 'sleep') && (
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

import React, { useEffect, useRef, useState } from 'react';
import { commands, type PerformanceMode, type RoamingPetConfig } from '../bindings';

export type RoamingPetSpecies =
  | 'cat_calico'
  | 'cat_tuxedo'
  | 'cat_orange'
  | 'cat_grey'
  | 'cat_white'
  | 'cat_void'
  | 'shiba_mini'
  | 'capy_mini';

export const ROAMING_PET_SPECIES: { id: RoamingPetSpecies; label: string }[] = [
  { id: 'cat_calico', label: 'Belang Tiga (Calico)' },
  { id: 'cat_tuxedo', label: 'Tuxedo Cat' },
  { id: 'cat_orange', label: 'Kucing Oyen' },
  { id: 'cat_grey', label: 'Grey Scottish Fold' },
  { id: 'cat_white', label: 'White Mochi Cat' },
  { id: 'cat_void', label: 'Black Void Cat' },
  { id: 'shiba_mini', label: 'Mini Shiba Inu' },
  { id: 'capy_mini', label: 'Mini Capybara' },
];

type FsmState = 'WalkLeft' | 'WalkRight' | 'IdleSit' | 'Sleep' | 'JumpCelebrate' | 'Dragged' | 'Petted';

interface RoamingTaskbarPetProps {
  config: RoamingPetConfig;
  isFocusing: boolean;
  performanceMode: PerformanceMode;
  animationsEnabled: boolean;
  celebrateStamp: number;
  language?: string;
  onReportHitbox?: (rect: { id: string; x: number; y: number; w: number; h: number } | null) => void;
}

export const RoamingTaskbarPet: React.FC<RoamingTaskbarPetProps> = ({
  config,
  isFocusing,
  performanceMode,
  animationsEnabled,
  celebrateStamp,
  language = 'id',
  onReportHitbox,
}) => {
  const [x, setX] = useState(260);
  const [yOffset, setYOffset] = useState(0); // 0 = perched right on taskbar ledge
  const [dir, setDir] = useState<1 | -1>(1);
  const [fsm, setFsm] = useState<FsmState>('WalkRight');
  const [phase, setPhase] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [emoteText, setEmoteText] = useState<string | null>(null);
  const emoteTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pokeStreakRef = useRef<{ count: number; resetAt: number }>({ count: 0, resetAt: 0 });
  const nextAutoEmoteAtRef = useRef(Date.now() + 8000);

  const triggerEmote = (msg: string, durationMs = 2000) => {
    if (!config.show_emote_bubbles) return;
    setEmoteText(msg);
    if (emoteTimerRef.current) clearTimeout(emoteTimerRef.current);
    emoteTimerRef.current = setTimeout(() => setEmoteText(null), durationMs);
  };

  const stateRef = useRef({
    x: 260,
    yOffset: 0,
    dir: 1 as 1 | -1,
    fsm: 'WalkRight' as FsmState,
    dragging: false,
    dragStartX: 0,
    dragStartY: 0,
    origX: 260,
    origYOffset: 0,
    nextSwitchAt: Date.now() + 5000,
    celebrateUntil: 0,
    pettedUntil: 0,
  });

  useEffect(() => {
    if (celebrateStamp > 0) {
      stateRef.current.celebrateUntil = Date.now() + 1800;
      stateRef.current.fsm = 'JumpCelebrate';
      triggerEmote(language === 'en' ? 'yay! ✨' : 'yeay! ✨', 2200);
    }
  }, [celebrateStamp, language]);

  useEffect(() => {
    if (!config.is_enabled) {
      onReportHitbox?.(null);
      return;
    }

    const paused = performanceMode === 'paused_0' || !animationsEnabled;
    if (paused) return;

    const timer = setInterval(() => {
      const s = stateRef.current;
      const now = Date.now();
      const maxX = Math.max(200, (window.innerWidth || 1280) - 56);

      if (s.dragging) {
        s.fsm = 'Dragged';
      } else if (s.yOffset < 0) {
        // Gentle gravity landing back onto taskbar edge
        s.yOffset = Math.min(0, s.yOffset + 8);
      } else if (now < s.celebrateUntil) {
        s.fsm = 'JumpCelebrate';
      } else if (now < s.pettedUntil) {
        s.fsm = 'Petted';
      } else if (config.sleep_during_focus && isFocusing) {
        s.fsm = 'Sleep';
      } else {
        if (now >= s.nextSwitchAt) {
          const r = Math.random();
          if (r < 0.36) {
            s.fsm = 'WalkRight';
            s.dir = 1;
          } else if (r < 0.72) {
            s.fsm = 'WalkLeft';
            s.dir = -1;
          } else if (r < 0.90) {
            s.fsm = 'IdleSit';
          } else {
            s.fsm = 'Sleep';
          }
          s.nextSwitchAt = now + 2600 + Math.random() * 4400;
        }

        const speed = 1.65 * Math.max(0.25, config.roam_speed);
        if (s.fsm === 'WalkRight') {
          s.x += speed;
          if (s.x >= maxX) {
            s.x = maxX;
            s.dir = -1;
            s.fsm = 'WalkLeft';
          }
        } else if (s.fsm === 'WalkLeft') {
          s.x -= speed;
          if (s.x <= 42) {
            s.x = 42;
            s.dir = 1;
            s.fsm = 'WalkRight';
          }
        }
      }

      setX(s.x);
      setYOffset(s.yOffset);
      setDir(s.dir);
      setFsm(s.fsm);
      setPhase((p) => p + 0.22);

      // Periodic contextual comic micro-emote bubbles
      if (config.show_emote_bubbles && now >= nextAutoEmoteAtRef.current && !s.dragging) {
        const cooldownBase =
          config.emote_frequency === 'chatty'
            ? 8500
            : config.emote_frequency === 'low'
            ? 32000
            : 18000;
        nextAutoEmoteAtRef.current = now + cooldownBase + Math.random() * 6000;
        const h = new Date().getHours();
        if (s.fsm === 'Sleep' || h >= 22 || h < 5) {
          triggerEmote(language === 'en' ? 'zzz...' : 'ngantuk...', 2200);
        } else if (isFocusing) {
          triggerEmote(language === 'en' ? 'focus~' : 'fokus~', 1900);
        } else {
          const idlePool = language === 'en' ? ['meow~', '♥', 'purrr~'] : ['meow~', '♥', 'semangat!'];
          triggerEmote(idlePool[Math.floor(Math.random() * idlePool.length)], 1800);
        }
      }

      const petSize = 54 * config.scale;
      const topY = (window.innerHeight || 720) - petSize + s.yOffset;
      onReportHitbox?.({
        id: 'pet_taskbar_roamer',
        x: s.x - petSize * 0.5,
        y: topY,
        w: petSize,
        h: petSize,
      });
    }, 60);

    return () => clearInterval(timer);
  }, [config, isFocusing, performanceMode, animationsEnabled]);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      const s = stateRef.current;
      if (!s.dragging) return;
      s.x = Math.max(32, Math.min((window.innerWidth || 1280) - 32, s.origX + (e.clientX - s.dragStartX)));
      s.yOffset = Math.min(0, Math.max(-(window.innerHeight || 720) + 80, s.origYOffset + (e.clientY - s.dragStartY)));
    };
    const onUp = () => {
      if (stateRef.current.dragging) {
        stateRef.current.dragging = false;
        stateRef.current.fsm = 'IdleSit';
      }
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, []);

  if (!config.is_enabled) return null;

  const jumpDy = fsm === 'JumpCelebrate' ? -Math.abs(Math.sin(phase * 2.2)) * 18 : 0;

  return (
    <div
      data-overlay-hitbox="pet_taskbar_roamer"
      data-hitbox-id="pet_taskbar_roamer"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onMouseDown={(e) => {
        e.stopPropagation();
        const s = stateRef.current;
        s.dragging = true;
        s.dragStartX = e.clientX;
        s.dragStartY = e.clientY;
        s.origX = s.x;
        s.origYOffset = s.yOffset;
      }}
      onClick={(e) => {
        e.stopPropagation();
        const now = Date.now();
        if (now > pokeStreakRef.current.resetAt) {
          pokeStreakRef.current = { count: 1, resetAt: now + 3000 };
        } else {
          pokeStreakRef.current.count += 1;
          pokeStreakRef.current.resetAt = now + 3000;
        }
        stateRef.current.pettedUntil = now + 1400;
        commands.playUiSfx('cat_meow');
        if (pokeStreakRef.current.count >= 3) {
          triggerEmote(language === 'en' ? 'grrr!' : 'grrr / nyaa?!', 1800);
        } else {
          triggerEmote(Math.random() > 0.5 ? '♥' : 'purrr~', 1600);
        }
      }}
      style={{
        left: `${x}px`,
        bottom: `${Math.max(0, -yOffset - jumpDy)}px`,
        transform: `translateX(-50%) scale(${config.scale})`,
        transformOrigin: 'bottom center',
      }}
      className="pointer-events-auto fixed z-40 cursor-grab active:cursor-grabbing select-none"
    >
      {emoteText && (
        <div
          className="mb-1 mx-auto w-fit px-2 py-0.5 rounded-full bg-white text-[#2E2118] border border-[#2E2118]/30 text-[10px] font-extrabold shadow-xs whitespace-nowrap"
          style={{ fontFamily: 'var(--font-handwriting, var(--font-sans))' }}
        >
          {emoteText}
        </div>
      )}

      {hovered && !emoteText && (
        <div className="mb-1 px-2.5 py-0.5 rounded-full mochi-widget-surface text-[10px] font-bold whitespace-nowrap shadow-sm text-center">
          {config.pet_name} lagi nemenin kamu fokus~
        </div>
      )}

      {(fsm === 'Petted' || fsm === 'JumpCelebrate') && (
        <div className="text-center text-xs -mb-1 animate-bounce">💗</div>
      )}

      <div style={{ transform: `scaleX(${dir})` }}>
        <PetSpriteSvg species={config.pet_species} fsm={fsm} phase={phase} />
      </div>
    </div>
  );
};

const PetSpriteSvg: React.FC<{ species: string; fsm: FsmState; phase: number }> = ({
  species,
  fsm,
  phase,
}) => {
  const step = fsm === 'WalkLeft' || fsm === 'WalkRight' ? Math.sin(phase * 2.6) * 3 : 0;
  const isSleep = fsm === 'Sleep';

  const colors = (() => {
    switch (species) {
      case 'cat_tuxedo':
        return { base: '#2D3142', patch: '#FFFFFF', ear: '#FF9EBB', eye: '#FFD43B' };
      case 'cat_orange':
        return { base: '#F4A261', patch: '#FFF3E0', ear: '#E76F51', eye: '#3B2B25' };
      case 'cat_grey':
        return { base: '#ADB5BD', patch: '#F8F9FA', ear: '#FF9EBB', eye: '#3B2B25' };
      case 'cat_white':
        return { base: '#FFFDF7', patch: '#FFF0F5', ear: '#FFB3C6', eye: '#3B2B25' };
      case 'cat_void':
        return { base: '#1F1E24', patch: '#2D2B36', ear: '#7950F2', eye: '#FFE066' };
      case 'shiba_mini':
        return { base: '#E78B3D', patch: '#FFF6E8', ear: '#C86D25', eye: '#3B2B25' };
      case 'capy_mini':
        return { base: '#9C6644', patch: '#B08968', ear: '#7F5539', eye: '#3B2B25' };
      default: // cat_calico
        return { base: '#FFF9F0', patch: '#F4A261', ear: '#3B2B25', eye: '#3B2B25' };
    }
  })();

  if (isSleep) {
    return (
      <svg width="56" height="44" viewBox="0 0 56 44" fill="none">
        <ellipse cx="28" cy="39" rx="18" ry="3.5" fill="rgba(0,0,0,0.16)" />
        <ellipse cx="28" cy="30" rx="17" ry="11" fill={colors.base} stroke="#2D232E" strokeWidth="2.2" />
        <circle cx="38" cy="27" r="8" fill={colors.base} stroke="#2D232E" strokeWidth="2.2" />
        <path d="M35 27 Q37.5 29 40 27" stroke={colors.eye} strokeWidth="1.8" strokeLinecap="round" />
        <text x="41" y="15" fontSize="10" fontWeight="bold" fill="#74C0FC">zZ</text>
      </svg>
    );
  }

  return (
    <svg width="56" height="50" viewBox="0 0 56 50" fill="none">
      <ellipse cx="28" cy="45" rx="15" ry="3" fill="rgba(0,0,0,0.18)" />
      {/* Tail */}
      <path
        d={species === 'capy_mini' ? 'M12 31 L10 31' : 'M13 30 Q5 20 10 13'}
        stroke={species === 'cat_calico' ? '#3B2B25' : colors.base}
        strokeWidth="4.2"
        strokeLinecap="round"
        fill="none"
      />
      {/* Body */}
      <rect x="14" y="21" width="25" height="18" rx="9" fill={colors.base} stroke="#2D232E" strokeWidth="2.2" />
      {species === 'cat_calico' && <circle cx="22" cy="28" r="5" fill="#F4A261" />}
      {/* Head */}
      <circle cx="36" cy="20" r="10.5" fill={colors.base} stroke="#2D232E" strokeWidth="2.2" />
      {species === 'cat_tuxedo' && <ellipse cx="38" cy="24" rx="7" ry="5" fill="#FFFFFF" />}
      {species === 'capy_mini' && <circle cx="36" cy="9" r="3.5" fill="#FF9F1C" stroke="#2D232E" strokeWidth="1.2" />}
      {/* Ears */}
      {species === 'capy_mini' ? (
        <>
          <circle cx="30" cy="11" r="3" fill={colors.ear} stroke="#2D232E" strokeWidth="1.5" />
          <circle cx="42" cy="11" r="3" fill={colors.ear} stroke="#2D232E" strokeWidth="1.5" />
        </>
      ) : (
        <>
          <polygon points="29,13 31,4 35,10" fill={colors.ear} stroke="#2D232E" strokeWidth="1.6" />
          <polygon points="37,10 41,4 43,13" fill={species === 'cat_calico' ? '#F4A261' : colors.ear} stroke="#2D232E" strokeWidth="1.6" />
        </>
      )}
      {/* Eyes & Cheek */}
      <circle cx="39.5" cy="18.5" r="1.8" fill={colors.eye} />
      <circle cx="33.5" cy="18.5" r="1.6" fill={colors.eye} />
      <ellipse cx="38" cy="22" rx="2.6" ry="1.6" fill="#FF9EBB" opacity="0.8" />
      {/* Walking paws */}
      <line x1="18" y1="39" x2={18 + step} y2="45" stroke="#2D232E" strokeWidth="2.8" strokeLinecap="round" />
      <line x1="25" y1="39" x2={25 - step} y2="45" stroke="#2D232E" strokeWidth="2.8" strokeLinecap="round" />
      <line x1="33" y1="39" x2={33 + step} y2="45" stroke="#2D232E" strokeWidth="2.8" strokeLinecap="round" />
    </svg>
  );
};

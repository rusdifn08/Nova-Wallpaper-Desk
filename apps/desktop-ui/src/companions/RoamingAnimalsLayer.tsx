import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { AnimalSettings } from '../bindings';
import { useMochiStore } from '../store/useMochiStore';
import { getThemeDef } from '../themes/themeCatalog';
import { usePetCustomProfile } from '../widgets/roaming-pet/petCustomization';

interface RoamingCreature {
  id: string;
  kind: 'roaming_cat' | 'duckling' | 'hopping_shiba' | 'butterfly' | 'koi' | 'owl';
  x: number;
  y: number;
  vx: number;
  vy: number;
  dir: 1 | -1;
  phase: number;
  happyUntil: number;
}

interface RoamingAnimalsLayerProps {
  animals: AnimalSettings;
  surface: 'wallpaper' | 'overlay';
  paused: boolean;
  calmMode: boolean;
  onRegisterHitboxes?: (rects: { id: string; x: number; y: number; w: number; h: number }[]) => void;
  onAnimalClick?: (kind: string) => void;
}

export const RoamingAnimalsLayer: React.FC<RoamingAnimalsLayerProps> = ({
  animals,
  surface,
  paused,
  calmMode,
  onRegisterHitboxes,
  onAnimalClick,
}) => {
  const custom = usePetCustomProfile();
  const activeThemeId = useMochiStore((s) => s.settings?.wallpaper.theme_id ?? 'mochi_cat_cafe');
  const activeTheme = useMemo(() => getThemeDef(activeThemeId), [activeThemeId]);

  const containerRef = useRef<HTMLDivElement>(null);
  const [creatures, setCreatures] = useState<RoamingCreature[]>([]);
  const creaturesRef = useRef<RoamingCreature[]>([]);

  const enabledOnSurface =
    surface === 'wallpaper' ? animals.show_on_wallpaper : animals.show_on_overlay;

  useEffect(() => {
    if (!enabledOnSurface) {
      setCreatures([]);
      creaturesRef.current = [];
      return;
    }

    const w = containerRef.current?.clientWidth || window.innerWidth || 1280;
    const h = containerRef.current?.clientHeight || window.innerHeight || 720;
    const groundY = surface === 'overlay' ? h - 54 : h * 0.80;
    const next: RoamingCreature[] = [];

    if (animals.roaming_cat) {
      next.push({
        id: 'pet_roaming_cat',
        kind: 'roaming_cat',
        x: w * 0.28,
        y: groundY,
        vx: 0.9,
        vy: 0,
        dir: 1,
        phase: 0,
        happyUntil: 0,
      });
    }
    if (animals.waddling_ducklings) {
      next.push({
        id: 'pet_duckling_1',
        kind: 'duckling',
        x: w * 0.44,
        y: groundY + 4,
        vx: -0.75,
        vy: 0,
        dir: -1,
        phase: 1.2,
        happyUntil: 0,
      });
      if (animals.animal_density >= 5) {
        next.push({
          id: 'pet_duckling_2',
          kind: 'duckling',
          x: w * 0.48,
          y: groundY + 4,
          vx: -0.75,
          vy: 0,
          dir: -1,
          phase: 2.1,
          happyUntil: 0,
        });
      }
    }
    if (animals.hopping_shiba) {
      next.push({
        id: 'pet_hopping_shiba',
        kind: 'hopping_shiba',
        x: w * 0.62,
        y: groundY - 2,
        vx: 1.05,
        vy: 0,
        dir: 1,
        phase: 0.7,
        happyUntil: 0,
      });
    }
    if (animals.butterflies) {
      const bfCount = animals.animal_density >= 7 ? 3 : 2;
      for (let i = 0; i < bfCount; i++) {
        next.push({
          id: `pet_butterfly_${i}`,
          kind: 'butterfly',
          x: w * (0.2 + i * 0.28),
          y: surface === 'overlay' ? h * 0.35 + i * 40 : h * 0.30 + i * 55,
          vx: (i % 2 === 0 ? 1 : -1) * 0.85,
          vy: 0.4,
          dir: i % 2 === 0 ? 1 : -1,
          phase: i * 1.9,
          happyUntil: 0,
        });
      }
    }
    if (animals.koi_fish && surface === 'wallpaper') {
      next.push({
        id: 'pet_koi_1',
        kind: 'koi',
        x: w * 0.35,
        y: h * 0.87,
        vx: 0.65,
        vy: 0,
        dir: 1,
        phase: 0.4,
        happyUntil: 0,
      });
    }
    if (animals.blinking_owl) {
      next.push({
        id: 'pet_owl',
        kind: 'owl',
        x: surface === 'overlay' ? w - 92 : w * 0.88,
        y: surface === 'overlay' ? 78 : h * 0.22,
        vx: 0,
        vy: 0,
        dir: 1,
        phase: 0,
        happyUntil: 0,
      });
    }

    creaturesRef.current = next;
    setCreatures(next);
  }, [
    enabledOnSurface,
    surface,
    animals.roaming_cat,
    animals.waddling_ducklings,
    animals.hopping_shiba,
    animals.butterflies,
    animals.koi_fish,
    animals.blinking_owl,
    animals.animal_density,
  ]);

  useEffect(() => {
    if (!enabledOnSurface || paused || calmMode) return;
    const speedMult = Math.max(0.2, Math.min(2.2, animals.movement_speed));
    const timer = setInterval(() => {
      const w = containerRef.current?.clientWidth || window.innerWidth || 1280;
      const h = containerRef.current?.clientHeight || window.innerHeight || 720;
      const groundY = surface === 'overlay' ? h - 54 : h * 0.80;
      const now = Date.now();

      const updated = creaturesRef.current.map((c) => {
        const nextPhase = c.phase + 0.14 * speedMult;
        if (c.kind === 'owl') {
          return { ...c, phase: nextPhase };
        }
        let nx = c.x + c.vx * speedMult * 2.1;
        let ny = c.y;
        let dir = c.dir;
        let vx = c.vx;

        if (nx < 54) {
          nx = 54;
          vx = Math.abs(vx);
          dir = 1;
        } else if (nx > w - 64) {
          nx = w - 64;
          vx = -Math.abs(vx);
          dir = -1;
        }

        if (c.kind === 'butterfly') {
          ny = c.y + Math.sin(nextPhase * 1.1) * 1.3;
          ny = Math.max(50, Math.min(h - 90, ny));
        } else if (c.kind === 'hopping_shiba') {
          ny = groundY - Math.abs(Math.sin(nextPhase * 1.35)) * 8.5;
        } else if (c.kind === 'koi') {
          ny = h * 0.87 + Math.sin(nextPhase * 0.7) * 12;
        } else {
          ny = groundY + Math.sin(nextPhase * 1.7) * 1.4;
        }

        const happyBoost = c.happyUntil > now ? -8 : 0;
        return {
          ...c,
          x: nx,
          y: ny + happyBoost,
          vx,
          dir,
          phase: nextPhase,
        };
      });

      creaturesRef.current = updated;
      setCreatures(updated);
      onRegisterHitboxes?.(
        updated.map((c) => ({
          id: c.id,
          x: c.x - 30,
          y: c.y - 30,
          w: 60,
          h: 60,
        })),
      );
    }, 50);

    return () => clearInterval(timer);
  }, [enabledOnSurface, paused, calmMode, animals.movement_speed, surface]);

  if (!enabledOnSurface || creatures.length === 0) {
    return <div ref={containerRef} className="pointer-events-none absolute inset-0" />;
  }

  const paletteTint =
    custom.ambientColorMode === 'theme_accent'
      ? activeTheme.accentHex
      : custom.ambientColorMode === 'pastel_dream'
      ? '#F9A8D4'
      : null;

  return (
    <div ref={containerRef} className="pointer-events-none absolute inset-0 overflow-hidden z-20">
      {creatures.map((c) => {
        const isHappy = c.happyUntil > Date.now();
        return (
          <div
            key={c.id}
            onClick={(e) => {
              e.stopPropagation();
              creaturesRef.current = creaturesRef.current.map((item) =>
                item.id === c.id ? { ...item, happyUntil: Date.now() + 950 } : item,
              );
              onAnimalClick?.(c.kind);
            }}
            style={{
              left: `${c.x}px`,
              top: `${c.y}px`,
              transform: `translate(-50%, -50%) scaleX(${c.dir}) scale(${custom.ambientScale})`,
            }}
            className="pointer-events-auto absolute cursor-pointer transition-transform duration-150 hover:brightness-105"
            title="Klik untuk menyapa"
          >
            {isHappy && (
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="#FB7185"
                className="absolute -top-5 left-1/2 -translate-x-1/2 drop-shadow-sm"
                style={{ transform: `scaleX(${c.dir})` }}
              >
                <path d="M12 21s-7-4.5-9.5-9C.5 8.5 2.5 5 6.5 5c2.2 0 3.7 1.2 5.5 3.1C13.8 6.2 15.3 5 17.5 5c4 0 6 3.5 4 7-2.5 4.5-9.5 9-9.5 9z" />
              </svg>
            )}
            <StudioAmbientAnimalSvg kind={c.kind} phase={c.phase} accentTint={paletteTint} />
          </div>
        );
      })}
    </div>
  );
};

const StudioAmbientAnimalSvg: React.FC<{
  kind: RoamingCreature['kind'];
  phase: number;
  accentTint: string | null;
}> = ({ kind, phase, accentTint }) => {
  const step = Math.sin(phase * 2.5) * 3.2;
  const tail = Math.sin(phase * 2.1) * 5;
  const blink = Math.sin(phase * 0.45) > 0.93;

  switch (kind) {
    case 'roaming_cat': {
      const coat = accentTint ?? '#FFF4E6';
      const ear = accentTint ? '#FFFFFF' : '#F9B4C6';
      return (
        <svg width="62" height="52" viewBox="0 0 62 52" fill="none" className="drop-shadow-[0_3px_6px_rgba(0,0,0,0.18)]">
          <ellipse cx="31" cy="46" rx="16" ry="3.5" fill="rgba(28,19,15,0.2)" />
          <path d={`M15 29 C6 26, 5 ${16 + tail * 0.4}, 12 ${11 + tail * 0.3}`} stroke="#3A2821" strokeWidth="6" strokeLinecap="round" fill="none" />
          <path d={`M15 29 C6 26, 5 ${16 + tail * 0.4}, 12 ${11 + tail * 0.3}`} stroke={coat} strokeWidth="3.5" strokeLinecap="round" fill="none" />
          <rect x={17 - step} y="34" width="5.5" height="10" rx="2.7" fill="#E8D8C8" stroke="#3A2821" strokeWidth="1.6" />
          <rect x={34 + step} y="34" width="5.5" height="10" rx="2.7" fill="#E8D8C8" stroke="#3A2821" strokeWidth="1.6" />
          <rect x="14" y="21" width="29" height="17" rx="8.5" fill={coat} stroke="#3A2821" strokeWidth="1.8" />
          <rect x={20 + step} y="35" width="5.5" height="10" rx="2.7" fill={coat} stroke="#3A2821" strokeWidth="1.6" />
          <rect x={37 - step} y="35" width="5.5" height="10" rx="2.7" fill={coat} stroke="#3A2821" strokeWidth="1.6" />
          <ellipse cx="42" cy="19" rx="11.5" ry="9.8" fill={coat} stroke="#3A2821" strokeWidth="1.8" />
          <path d="M33 13 L32 4 L39 10 Z" fill={coat} stroke="#3A2821" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M34 12 L34 7 L38 10 Z" fill={ear} />
          <path d="M44 10 L50 4 L51 13 Z" fill={coat} stroke="#3A2821" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M45 10 L49 7 L49 12 Z" fill={ear} />
          <ellipse cx="38" cy="22" rx="2.5" ry="1.5" fill="#FF9EBB" opacity="0.65" />
          <ellipse cx="49" cy="22" rx="2.5" ry="1.5" fill="#FF9EBB" opacity="0.65" />
          {blink ? (
            <path d="M39 18 Q41 20 43 18 M45 18 Q47 20 49 18" stroke="#2A1F1B" strokeWidth="1.6" strokeLinecap="round" fill="none" />
          ) : (
            <>
              <circle cx="40.5" cy="18.5" r="1.9" fill="#2A1F1B" />
              <circle cx="47.2" cy="18.5" r="1.9" fill="#2A1F1B" />
              <circle cx="40" cy="17.9" r="0.7" fill="#FFFFFF" />
              <circle cx="46.7" cy="17.9" r="0.7" fill="#FFFFFF" />
            </>
          )}
          <ellipse cx="44" cy="21.5" rx="1.6" ry="1.1" fill="#F48FB1" />
        </svg>
      );
    }
    case 'duckling': {
      const body = accentTint ?? '#FFE066';
      const wing = Math.sin(phase * 3.5) * 4;
      return (
        <svg width="46" height="44" viewBox="0 0 46 44" fill="none" className="drop-shadow-[0_3px_5px_rgba(0,0,0,0.16)]">
          <ellipse cx="23" cy="39" rx="11" ry="3" fill="rgba(28,19,15,0.18)" />
          <rect x={16 + step * 0.6} y="32" width="4" height="7" rx="2" fill="#F97316" stroke="#3A2821" strokeWidth="1.2" />
          <rect x={24 - step * 0.6} y="32" width="4" height="7" rx="2" fill="#F97316" stroke="#3A2821" strokeWidth="1.2" />
          <ellipse cx="21" cy="27" rx="12" ry="9" fill={body} stroke="#3A2821" strokeWidth="1.7" />
          <ellipse cx="18" cy={27 + wing * 0.25} rx="6" ry="4" transform={`rotate(${wing} 18 27)`} fill="#FFFFFF" opacity="0.55" />
          <circle cx="29" cy="15" r="8.5" fill={body} stroke="#3A2821" strokeWidth="1.7" />
          <path d="M36 14 L43 16.5 L36 19 Z" fill="#FB923C" stroke="#3A2821" strokeWidth="1.4" strokeLinejoin="round" />
          <circle cx="31.5" cy="13.5" r="1.7" fill="#2A1F1B" />
          <circle cx="31" cy="13" r="0.6" fill="#FFFFFF" />
          <ellipse cx="28" cy="17.5" rx="2.2" ry="1.3" fill="#FDA4AF" opacity="0.7" />
        </svg>
      );
    }
    case 'hopping_shiba': {
      const coat = accentTint ?? '#E5954E';
      return (
        <svg width="62" height="52" viewBox="0 0 62 52" fill="none" className="drop-shadow-[0_3px_6px_rgba(0,0,0,0.18)]">
          <ellipse cx="31" cy="46" rx="16" ry="3.5" fill="rgba(28,19,15,0.2)" />
          <path d={`M15 24 C8 19, 10 10, ${18 + tail * 0.25} 12`} stroke="#3A2821" strokeWidth="7.5" strokeLinecap="round" fill="none" />
          <path d={`M15 24 C8 19, 10 10, ${18 + tail * 0.25} 12`} stroke={coat} strokeWidth="4.6" strokeLinecap="round" fill="none" />
          <rect x="14" y="21" width="29" height="17" rx="8.5" fill={coat} stroke="#3A2821" strokeWidth="1.8" />
          <ellipse cx="31" cy="33" rx="10" ry="4" fill="#FFF6E8" />
          <rect x={19 + step} y="35" width="5.5" height="10" rx="2.7" fill={coat} stroke="#3A2821" strokeWidth="1.6" />
          <rect x={37 - step} y="35" width="5.5" height="10" rx="2.7" fill={coat} stroke="#3A2821" strokeWidth="1.6" />
          <ellipse cx="42" cy="19" rx="11.5" ry="10" fill={coat} stroke="#3A2821" strokeWidth="1.8" />
          <ellipse cx="44" cy="22.5" rx="7.5" ry="5" fill="#FFF6E8" />
          <path d="M33 12 L32 3 L39 9 Z" fill={coat} stroke="#3A2821" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M44 9 L50 3 L51 12 Z" fill={coat} stroke="#3A2821" strokeWidth="1.6" strokeLinejoin="round" />
          <circle cx="40.5" cy="17.5" r="1.9" fill="#231A15" />
          <circle cx="47.5" cy="17.5" r="1.9" fill="#231A15" />
          <circle cx="39.5" cy="13.5" r="1.2" fill="#FFF6E8" />
          <circle cx="46.5" cy="13.5" r="1.2" fill="#FFF6E8" />
          <ellipse cx="44.5" cy="21" rx="2" ry="1.4" fill="#231A15" />
        </svg>
      );
    }
    case 'butterfly': {
      const flap = 0.55 + 0.45 * Math.sin(phase * 5.2);
      const wingA = accentTint ?? '#F9A8D4';
      const wingB = accentTint ? '#FFFFFF' : '#FDE68A';
      return (
        <svg width="38" height="34" viewBox="0 0 38 34" fill="none" className="drop-shadow-[0_2px_4px_rgba(0,0,0,0.16)]">
          <ellipse cx="13" cy="13" rx={9.5 * flap} ry="7" fill={wingA} stroke="#3A2821" strokeWidth="1.3" />
          <ellipse cx="25" cy="13" rx={9.5 * flap} ry="7" fill={wingA} stroke="#3A2821" strokeWidth="1.3" />
          <ellipse cx="14" cy="22" rx={7 * flap} ry="5" fill={wingB} stroke="#3A2821" strokeWidth="1.3" />
          <ellipse cx="24" cy="22" rx={7 * flap} ry="5" fill={wingB} stroke="#3A2821" strokeWidth="1.3" />
          <rect x="17.5" y="8" width="3" height="16" rx="1.5" fill="#3A2821" />
        </svg>
      );
    }
    case 'koi': {
      const spot = accentTint ?? '#F97316';
      const sw = Math.sin(phase * 3) * 3;
      return (
        <svg width="58" height="32" viewBox="0 0 58 32" fill="none" className="drop-shadow-[0_3px_6px_rgba(0,0,0,0.18)]">
          <path d={`M14 16 L3 ${8 + sw} L7 16 L3 ${24 + sw} Z`} fill={spot} opacity="0.88" />
          <ellipse cx="30" cy="16" rx="18" ry="9" fill="#FFFDF9" stroke={spot} strokeWidth="2" />
          <ellipse cx="27" cy="14" rx="6" ry="4" fill={spot} opacity="0.92" />
          <circle cx="37" cy="18" r="3" fill={spot} opacity="0.85" />
          <circle cx="42" cy="14" r="1.6" fill="#2A1F1B" />
        </svg>
      );
    }
    case 'owl': {
      const body = accentTint ?? '#8D6E63';
      return (
        <svg width="50" height="54" viewBox="0 0 50 54" fill="none" className="drop-shadow-[0_4px_8px_rgba(0,0,0,0.2)]">
          <rect x="9" y="10" width="32" height="36" rx="16" fill={body} stroke="#3A2821" strokeWidth="2" />
          <path d="M12 13 L11 6 L19 11 Z M38 13 L39 6 L31 11 Z" fill={body} stroke="#3A2821" strokeWidth="1.6" strokeLinejoin="round" />
          <ellipse cx="25" cy="33" rx="10.5" ry="11" fill="#F5EBE0" />
          <circle cx="19" cy="21" r="5.5" fill="#FFF8DC" stroke="#3A2821" strokeWidth="1.4" />
          <circle cx="31" cy="21" r="5.5" fill="#FFF8DC" stroke="#3A2821" strokeWidth="1.4" />
          {blink ? (
            <>
              <path d="M16 21 Q19 23.5 22 21" stroke="#2A1F1B" strokeWidth="1.8" strokeLinecap="round" fill="none" />
              <path d="M28 21 Q31 23.5 34 21" stroke="#2A1F1B" strokeWidth="1.8" strokeLinecap="round" fill="none" />
            </>
          ) : (
            <>
              <circle cx="19" cy="21" r="2.4" fill="#2A1F1B" />
              <circle cx="31" cy="21" r="2.4" fill="#2A1F1B" />
              <circle cx="18.2" cy="20.2" r="0.8" fill="#FFFFFF" />
              <circle cx="30.2" cy="20.2" r="0.8" fill="#FFFFFF" />
            </>
          )}
          <polygon points="22.5,25 27.5,25 25,29.5" fill="#F59E0B" stroke="#3A2821" strokeWidth="1.1" strokeLinejoin="round" />
        </svg>
      );
    }
  }
};

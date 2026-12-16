import React, { useEffect, useRef, useState } from 'react';
import type { AnimalSettings } from '../bindings';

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
    const groundY = surface === 'overlay' ? h - 54 : h * 0.78;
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
      const groundY = surface === 'overlay' ? h - 54 : h * 0.78;
      const now = Date.now();

      const updated = creaturesRef.current.map((c) => {
        const nextPhase = c.phase + 0.12 * speedMult;
        if (c.kind === 'owl') {
          return { ...c, phase: nextPhase };
        }
        let nx = c.x + c.vx * speedMult * 2.2;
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
          ny = c.y + Math.sin(nextPhase * 1.1) * 1.4;
          ny = Math.max(50, Math.min(h - 90, ny));
        } else if (c.kind === 'hopping_shiba') {
          ny = groundY - Math.abs(Math.sin(nextPhase * 1.4)) * 9;
        } else if (c.kind === 'koi') {
          ny = h * 0.87 + Math.sin(nextPhase * 0.7) * 12;
        } else {
          ny = groundY + Math.sin(nextPhase * 1.8) * 1.5;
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
          x: c.x - 28,
          y: c.y - 28,
          w: 56,
          h: 56,
        })),
      );
    }, 55);

    return () => clearInterval(timer);
  }, [enabledOnSurface, paused, calmMode, animals.movement_speed, surface]);

  if (!enabledOnSurface || creatures.length === 0) {
    return <div ref={containerRef} className="pointer-events-none absolute inset-0" />;
  }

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
                item.id === c.id ? { ...item, happyUntil: Date.now() + 900 } : item,
              );
              onAnimalClick?.(c.kind);
            }}
            style={{
              left: `${c.x}px`,
              top: `${c.y}px`,
              transform: `translate(-50%, -50%) scaleX(${c.dir})`,
            }}
            className="pointer-events-auto absolute cursor-pointer transition-transform duration-150 hover:scale-125"
            title="Click to greet!"
          >
            {isHappy && (
              <span
                className="absolute -top-5 left-1/2 -translate-x-1/2 text-xs"
                style={{ transform: `scaleX(${c.dir})` }}
              >
                💛
              </span>
            )}
            <AnimalSvg kind={c.kind} phase={c.phase} />
          </div>
        );
      })}
    </div>
  );
};

const AnimalSvg: React.FC<{ kind: RoamingCreature['kind']; phase: number }> = ({ kind, phase }) => {
  const step = Math.sin(phase * 2.4) * 2.5;
  switch (kind) {
    case 'roaming_cat':
      return (
        <svg width="52" height="44" viewBox="0 0 52 44" fill="none">
          <ellipse cx="26" cy="39" rx="14" ry="3" fill="rgba(0,0,0,0.16)" />
          <path d="M12 24 Q5 17 9 11" stroke="#4A352D" strokeWidth="3.5" strokeLinecap="round" fill="none" />
          <rect x="13" y="18" width="24" height="16" rx="8" fill="#FFF4E6" stroke="#4A352D" strokeWidth="2.2" />
          <circle cx="34" cy="17" r="9" fill="#FFF4E6" stroke="#4A352D" strokeWidth="2.2" />
          <polygon points="28,11 30,4 34,9" fill="#FFB3C6" stroke="#4A352D" strokeWidth="1.6" />
          <polygon points="35,9 39,4 41,11" fill="#FFB3C6" stroke="#4A352D" strokeWidth="1.6" />
          <circle cx="37" cy="16" r="1.6" fill="#3B2B25" />
          <line x1="17" y1="34" x2={17 + step} y2="39" stroke="#4A352D" strokeWidth="2.6" strokeLinecap="round" />
          <line x1="31" y1="34" x2={31 - step} y2="39" stroke="#4A352D" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      );
    case 'duckling':
      return (
        <svg width="40" height="38" viewBox="0 0 40 38" fill="none">
          <ellipse cx="20" cy="34" rx="10" ry="2.5" fill="rgba(0,0,0,0.14)" />
          <ellipse cx="18" cy="23" rx="10" ry="8" fill="#FFE066" stroke="#5C4033" strokeWidth="2" />
          <circle cx="25" cy="14" r="7" fill="#FFE066" stroke="#5C4033" strokeWidth="2" />
          <polygon points="31,14 37,16 31,18" fill="#FF922B" stroke="#5C4033" strokeWidth="1.4" />
          <circle cx="27" cy="13" r="1.5" fill="#3B2B25" />
          <line x1="16" y1="30" x2={16 + step} y2="34" stroke="#FF922B" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="22" y1="30" x2={22 - step} y2="34" stroke="#FF922B" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case 'hopping_shiba':
      return (
        <svg width="52" height="44" viewBox="0 0 52 44" fill="none">
          <ellipse cx="26" cy="39" rx="14" ry="3" fill="rgba(0,0,0,0.16)" />
          <path d="M12 20 Q8 12 15 13" stroke="#F4A261" strokeWidth="5" strokeLinecap="round" fill="none" />
          <rect x="13" y="18" width="24" height="16" rx="8" fill="#F4A261" stroke="#4A352D" strokeWidth="2.2" />
          <circle cx="34" cy="17" r="9.5" fill="#F4A261" stroke="#4A352D" strokeWidth="2.2" />
          <ellipse cx="36" cy="19" rx="6" ry="5" fill="#FFF3E0" />
          <polygon points="28,10 30,3 34,9" fill="#F4A261" stroke="#4A352D" strokeWidth="1.6" />
          <polygon points="35,9 39,3 41,10" fill="#F4A261" stroke="#4A352D" strokeWidth="1.6" />
          <circle cx="37" cy="15.5" r="1.6" fill="#3B2B25" />
          <line x1="17" y1="34" x2={17 + step} y2="39" stroke="#4A352D" strokeWidth="2.6" strokeLinecap="round" />
          <line x1="31" y1="34" x2={31 - step} y2="39" stroke="#4A352D" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      );
    case 'butterfly': {
      const flap = 0.65 + 0.35 * Math.sin(phase * 4.5);
      return (
        <svg width="34" height="30" viewBox="0 0 34 30" fill="none">
          <ellipse cx="12" cy="13" rx={8 * flap} ry="6" fill="#FF9EBB" stroke="#4A352D" strokeWidth="1.4" />
          <ellipse cx="22" cy="13" rx={8 * flap} ry="6" fill="#FF9EBB" stroke="#4A352D" strokeWidth="1.4" />
          <ellipse cx="13" cy="20" rx={6 * flap} ry="4.5" fill="#FFD43B" stroke="#4A352D" strokeWidth="1.4" />
          <ellipse cx="21" cy="20" rx={6 * flap} ry="4.5" fill="#FFD43B" stroke="#4A352D" strokeWidth="1.4" />
          <rect x="15.5" y="9" width="3" height="14" rx="1.5" fill="#4A352D" />
        </svg>
      );
    }
    case 'koi':
      return (
        <svg width="48" height="28" viewBox="0 0 48 28" fill="none">
          <path d="M12 14 L3 7 L6 14 L3 21 Z" fill="#FF6B6B" />
          <ellipse cx="25" cy="14" rx="15" ry="8" fill="#FFFFFF" stroke="#FF6B6B" strokeWidth="2" />
          <circle cx="24" cy="12" r="4" fill="#FF6B6B" />
          <circle cx="34" cy="13" r="1.5" fill="#3B2B25" />
        </svg>
      );
    case 'owl': {
      const blink = Math.sin(phase * 0.4) > 0.94;
      return (
        <svg width="44" height="48" viewBox="0 0 44 48" fill="none">
          <rect x="8" y="10" width="28" height="32" rx="14" fill="#8D6E63" stroke="#4A352D" strokeWidth="2.2" />
          <ellipse cx="22" cy="30" rx="9" ry="10" fill="#F5EBE0" />
          <circle cx="16" cy="19" r="5" fill="#FFF3BF" stroke="#4A352D" strokeWidth="1.5" />
          <circle cx="28" cy="19" r="5" fill="#FFF3BF" stroke="#4A352D" strokeWidth="1.5" />
          {blink ? (
            <>
              <line x1="13" y1="19" x2="19" y2="19" stroke="#3B2B25" strokeWidth="2" />
              <line x1="25" y1="19" x2="31" y2="19" stroke="#3B2B25" strokeWidth="2" />
            </>
          ) : (
            <>
              <circle cx="16" cy="19" r="2.2" fill="#3B2B25" />
              <circle cx="28" cy="19" r="2.2" fill="#3B2B25" />
            </>
          )}
          <polygon points="20,23 24,23 22,27" fill="#FFB703" />
        </svg>
      );
    }
  }
};

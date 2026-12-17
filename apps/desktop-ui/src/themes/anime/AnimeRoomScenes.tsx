import React from 'react';
import type { ThemeDef } from '../themeCatalog';
import { AnimeHeroScenesSvg, WEBP_ANIME_THEME_IDS } from './AnimeHeroScenesSvg';

function hexNum(n: number): string {
  return `#${n.toString(16).padStart(6, '0')}`;
}

/**
 * Full-bleed Anime Room Backdrop shared seamlessly across the Desktop Wallpaper.
 * Combines 12 bespoke AI-generated character artworks (WebP) and 13 multi-layered
 * cel-shaded character & scenery compositions, grounded with a 44px desk ledge.
 */
export const AnimeRoomScenes: React.FC<{
  theme: ThemeDef;
  animationsEnabled: boolean;
  paused: boolean;
  pointerNorm?: { x: number; y: number };
  parallaxEnabled?: boolean;
}> = ({ theme, animationsEnabled, paused, pointerNorm, parallaxEnabled = true }) => {
  const tid = theme.id;
  const p = theme.dayPalette;
  const skyTop = hexNum(p.skyTop);
  const skyBottom = hexNum(p.skyBottom);
  const desk = hexNum(p.deskColor);
  const trim = hexNum(p.deskTrim);
  const anim = animationsEnabled && !paused;
  const hasWebp = WEBP_ANIME_THEME_IDS.has(tid);

  // Subtle GPU-composited 2.5D mouse-reactive depth offset (capped to ±5px)
  const px = anim && parallaxEnabled && pointerNorm ? Math.max(-5, Math.min(5, (pointerNorm.x - 0.5) * -10)) : 0;
  const py = anim && parallaxEnabled && pointerNorm ? Math.max(-5, Math.min(5, (pointerNorm.y - 0.5) * -8)) : 0;
  const depthStyle: React.CSSProperties =
    px !== 0 || py !== 0
      ? {
          transform: `scale(1.028) translate3d(${px.toFixed(2)}px, ${py.toFixed(2)}px, 0)`,
          transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
        }
      : {
          transform: 'scale(1.015)',
          transition: 'transform 350ms ease-out',
        };

  return (
    <div
      className="pointer-events-none fixed inset-0 z-[4] overflow-hidden select-none"
      style={{
        background: `linear-gradient(180deg, ${skyTop} 0%, ${skyBottom} 76%, ${desk} 100%)`,
      }}
    >
      {hasWebp ? (
        <>
          <img
            src={`/anime-scenes/${tid}.webp`}
            alt={theme.name}
            draggable={false}
            style={depthStyle}
            className="absolute inset-0 w-full h-full object-cover object-center select-none pointer-events-none will-change-transform"
          />
          {/* Gentle peripheral contrast veil so left/right desktop cards remain crisp */}
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse at 50% 48%, rgba(8,10,18,0.02) 38%, rgba(8,10,18,0.28) 100%)',
            }}
          />
        </>
      ) : (
        <div
          style={depthStyle}
          className="absolute inset-0 w-full h-full will-change-transform"
        >
          <AnimeHeroScenesSvg theme={theme} />
        </div>
      )}

      {/* Subtle Floating Breath Shimmer */}
      {anim && (
        <div
          className="absolute left-1/2 bottom-14 -translate-x-1/2 w-[380px] h-16 rounded-full opacity-20 blur-2xl animate-pulse"
          style={{ background: theme.accentHex }}
        />
      )}

      {/* 44px Architectural Desk Ledge flush at bottom where Folder Dock & Pro Pet sit */}
      <div
        className="absolute inset-x-0 bottom-0 h-11 border-t-2 shadow-[0_-4px_18px_rgba(0,0,0,0.25)]"
        style={{
          background: `linear-gradient(180deg, ${trim} 0%, ${desk} 100%)`,
          borderColor: `${theme.accentHex}88`,
        }}
      />
    </div>
  );
};

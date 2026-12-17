import React, { useEffect, useState } from 'react';
import { commands } from '../../bindings';
import type { ThemeDef } from '../../themes/themeCatalog';

export interface PegPreviewEventDetail {
  active: boolean;
  rect: { x: number; y: number; w: number; h: number };
  holes: { x: number; y: number }[];
}

export const PEG_PREVIEW_EVENT = 'novadesk:peg-preview';

/**
 * Pure SVG-pattern Pegboard Wall Surface (0% GPU usage when idle).
 * Renders staggered IKEA Skadis oval slots or circular dot grids, interactive
 * hanging wall props (headphone / shelf), plus glowing target peg holes during card drag.
 */
export const PegboardWallSurface: React.FC<{
  theme: ThemeDef;
  onOpenStudio?: () => void;
}> = ({ theme, onOpenStudio }) => {
  const [preview, setPreview] = useState<PegPreviewEventDetail | null>(null);
  const [headphoneSwing, setHeadphoneSwing] = useState(false);

  useEffect(() => {
    const handler = (ev: Event) => {
      const custom = ev as CustomEvent<PegPreviewEventDetail | null>;
      setPreview(custom.detail?.active ? custom.detail : null);
    };
    window.addEventListener(PEG_PREVIEW_EVENT, handler);
    return () => window.removeEventListener(PEG_PREVIEW_EVENT, handler);
  }, []);

  const pattern = theme.pegPattern ?? 'skadis_staggered';
  const stepX = theme.pegStepX ?? (pattern === 'skadis_staggered' ? 32 : 24);
  const stepY = theme.pegStepY ?? (pattern === 'skadis_staggered' ? 48 : 24);
  const wallBottomPct = theme.has3dDeskPlane ? 100 - (theme.deskPlaneHeightPct ?? 28) : 100;

  const isDark = theme.dayPalette.isDark;
  const boardBg =
    theme.id === 'peg_skadis_matte_black' || theme.id === 'pegdesk_black_walnut_3d'
      ? '#1F2124'
      : theme.id === 'pegdesk_gamer_modular_rgb'
      ? '#151822'
      : theme.id === 'peg_natural_oak_dots'
      ? '#C89D6C'
      : theme.id === 'peg_birch_workshop'
      ? '#E5CFAF'
      : theme.id === 'pegdesk_cozy_dotgrid_retro'
      ? '#F7EDDA'
      : theme.id === 'pegdesk_clamp_figurine_stand'
      ? '#F7F3EC'
      : '#F1F3F5';

  const holeFill = isDark
    ? 'rgba(8, 10, 14, 0.72)'
    : theme.pegPattern === 'dot_grid'
    ? 'rgba(92, 58, 28, 0.42)'
    : 'rgba(15, 23, 42, 0.24)';

  const holeStroke = isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(255, 255, 255, 0.55)';

  return (
    <div
      className="pointer-events-none fixed inset-x-0 top-0 z-[4] overflow-hidden select-none"
      style={{
        height: `${wallBottomPct}%`,
        backgroundColor: boardBg,
      }}
    >
      {/* Crisp Vector Pegboard Slot / Dot Grid */}
      <svg className="w-full h-full opacity-95">
        <defs>
          {pattern === 'skadis_staggered' ? (
            <pattern
              id={`peg-pat-${theme.id}`}
              width={stepX}
              height={stepY}
              patternUnits="userSpaceOnUse"
            >
              <rect
                x={stepX * 0.25 - 2.5}
                y={6}
                width={5}
                height={15}
                rx={2.5}
                fill={holeFill}
                stroke={holeStroke}
                strokeWidth={0.7}
              />
              <rect
                x={stepX * 0.75 - 2.5}
                y={stepY * 0.5 + 6}
                width={5}
                height={15}
                rx={2.5}
                fill={holeFill}
                stroke={holeStroke}
                strokeWidth={0.7}
              />
            </pattern>
          ) : (
            <pattern
              id={`peg-pat-${theme.id}`}
              width={stepX}
              height={stepY}
              patternUnits="userSpaceOnUse"
            >
              <circle
                cx={stepX * 0.5}
                cy={stepY * 0.5}
                r={3.2}
                fill={holeFill}
                stroke={holeStroke}
                strokeWidth={0.7}
              />
            </pattern>
          )}
        </defs>
        <rect width="100%" height="100%" fill={`url(#peg-pat-${theme.id})`} />
      </svg>

      {/* Cozy retro left shelf / pegboard hanging accessory */}
      <div className="pointer-events-auto hidden md:flex items-center gap-3 absolute left-1/2 -translate-x-1/2 top-[11%] z-10">
        <button
          type="button"
          onClick={() => {
            setHeadphoneSwing(true);
            setTimeout(() => setHeadphoneSwing(false), 600);
            void commands.playDragSfx('peg_lock_metal');
            onOpenStudio?.();
          }}
          title="Klik Headphone gantung untuk buka Studio Audio"
          className={`flex flex-col items-center px-3 py-2 rounded-2xl border backdrop-blur-xs shadow-sm cursor-pointer transition-transform ${
            headphoneSwing ? 'rotate-6 scale-105' : 'hover:scale-105'
          }`}
          style={{
            background: isDark ? 'rgba(30, 34, 42, 0.75)' : 'rgba(255, 255, 255, 0.72)',
            borderColor: `${theme.accentHex}55`,
          }}
        >
          <span className="text-xl leading-none">🎧</span>
          <span className="text-[9.5px] font-bold mt-1 opacity-75">Headphone Hook</span>
        </button>

        {theme.id === 'pegdesk_cozy_dotgrid_retro' && (
          <div className="px-3 py-2 rounded-2xl border border-amber-900/25 bg-[#FFFDF8]/85 shadow-sm text-[10px] font-bold text-[#5C3D28]">
            📺 Retro TV • 📼 Lo-Fi Cassette
          </div>
        )}
      </div>

      {/* Live Glowing Target Peg Holes + Ghost Snap Outline during card drag */}
      {preview && (
        <>
          <div
            className="pointer-events-none absolute rounded-2xl border-2 border-dashed transition-all duration-75"
            style={{
              left: `${preview.rect.x}px`,
              top: `${preview.rect.y}px`,
              width: `${preview.rect.w}px`,
              height: `${preview.rect.h}px`,
              borderColor: theme.accentHex,
              backgroundColor: `${theme.accentHex}14`,
            }}
          />
          {preview.holes.map((h, idx) => (
            <span
              key={idx}
              className="pointer-events-none absolute w-4 h-4 -ml-2 -mt-2 rounded-full animate-ping opacity-80"
              style={{
                left: `${h.x}px`,
                top: `${h.y}px`,
                backgroundColor: theme.accentHex,
              }}
            />
          ))}
        </>
      )}
    </div>
  );
};

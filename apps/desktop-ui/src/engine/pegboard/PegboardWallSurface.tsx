import React, { useEffect, useState } from 'react';
import { commands } from '../../bindings';
import { FeatureBadgeSvg } from '../../components/icons/StudioIcons';
import type { ThemeDef } from '../../themes/themeCatalog';

export interface PegPreviewEventDetail {
  active: boolean;
  rect: { x: number; y: number; w: number; h: number };
  holes: { x: number; y: number }[];
}

export const PEG_PREVIEW_EVENT = 'novadesk:peg-preview';

/**
 * Pure SVG-pattern Pegboard Wall Surface (0% GPU usage when idle).
 * Renders staggered IKEA Skadis oval slots or circular dot grids alongside
 * distinct per-theme architectural structures (acoustic slats, RGB hex aura,
 * overhead studio light bars, desk C-clamps, or retro shelves) plus glowing target peg holes.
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

  const tid = theme.id;
  const pattern = theme.pegPattern ?? 'skadis_staggered';
  const stepX = theme.pegStepX ?? (pattern === 'skadis_staggered' ? 32 : 24);
  const stepY = theme.pegStepY ?? (pattern === 'skadis_staggered' ? 48 : 24);
  const wallBottomPct = theme.has3dDeskPlane ? 100 - (theme.deskPlaneHeightPct ?? 28) : 100;

  const isDark = theme.dayPalette.isDark;
  const boardBg =
    tid === 'peg_skadis_matte_black' || tid === 'pegdesk_black_walnut_3d'
      ? '#1F2124'
      : tid === 'pegdesk_gamer_modular_rgb'
      ? '#141722'
      : tid === 'peg_natural_oak_dots'
      ? '#C89D6C'
      : tid === 'peg_birch_workshop'
      ? '#E5CFAF'
      : tid === 'pegdesk_cozy_dotgrid_retro'
      ? '#F7EDDA'
      : tid === 'pegdesk_clamp_figurine_stand'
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
      {/* Acoustic Wood Slats Flanking Left & Right for Walnut / Oak 3D Desk Themes */}
      {(tid === 'pegdesk_black_walnut_3d' || tid === 'pegdesk_white_oak_minimal') && (
        <>
          <div
            className="hidden md:block absolute inset-y-0 left-0 w-[10%] opacity-90"
            style={{
              backgroundImage:
                tid === 'pegdesk_black_walnut_3d'
                  ? 'repeating-linear-gradient(90deg, #432818 0px, #432818 11px, #121316 11px, #121316 18px)'
                  : 'repeating-linear-gradient(90deg, #D4A97D 0px, #D4A97D 11px, #ECE6DC 11px, #ECE6DC 18px)',
            }}
          />
          <div
            className="hidden md:block absolute inset-y-0 right-0 w-[10%] opacity-90"
            style={{
              backgroundImage:
                tid === 'pegdesk_black_walnut_3d'
                  ? 'repeating-linear-gradient(90deg, #432818 0px, #432818 11px, #121316 11px, #121316 18px)'
                  : 'repeating-linear-gradient(90deg, #D4A97D 0px, #D4A97D 11px, #ECE6DC 11px, #ECE6DC 18px)',
            }}
          />
        </>
      )}

      {/* RGB Ambient Backlight Aura behind Modular Gamer Boards */}
      {tid === 'pegdesk_gamer_modular_rgb' && (
        <div
          className="absolute inset-0 opacity-65"
          style={{
            background:
              'radial-gradient(circle at 30% 42%, rgba(56,189,248,0.22) 0%, transparent 45%), radial-gradient(circle at 70% 42%, rgba(168,85,247,0.22) 0%, transparent 45%)',
          }}
        />
      )}

      {/* Birch Workshop Faint Precision Drafting Grid Overlay */}
      {tid === 'peg_birch_workshop' && (
        <div
          className="absolute inset-0 opacity-35"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(13,148,136,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(13,148,136,0.22) 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />
      )}

      {/* Crisp Vector Pegboard Slot / Dot Grid */}
      <svg className="w-full h-full opacity-95">
        <defs>
          {pattern === 'skadis_staggered' ? (
            <pattern
              id={`peg-pat-${tid}`}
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
              id={`peg-pat-${tid}`}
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
        <rect width="100%" height="100%" fill={`url(#peg-pat-${tid})`} />
      </svg>

      {/* Overhead Linear Aluminum Task Light Bar for Matte Black / Walnut Studios */}
      {(tid === 'peg_skadis_matte_black' || tid === 'pegdesk_black_walnut_3d') && (
        <div className="hidden md:flex flex-col items-center absolute inset-x-[28%] top-[5%] z-10">
          <div className="w-full h-2.5 rounded-full bg-gradient-to-r from-zinc-700 via-zinc-500 to-zinc-700 border border-white/15 shadow-lg" />
          <div
            className="w-[92%] h-14 -mt-0.5 blur-lg opacity-35"
            style={{ background: 'linear-gradient(180deg, rgba(255,214,150,0.75) 0%, transparent 100%)' }}
          />
        </div>
      )}

      {/* Desk C-Clamps Anchored at Wall Seam for Clamp Figurine Theme */}
      {tid === 'pegdesk_clamp_figurine_stand' && (
        <div className="hidden md:flex justify-between absolute inset-x-[30%] bottom-0 z-10">
          {[0, 1].map((idx) => (
            <div key={idx} className="flex flex-col items-center">
              <div className="w-6 h-5 rounded-t-md bg-zinc-700 border border-zinc-400/50 shadow" />
              <div className="w-9 h-2 bg-zinc-800 rounded-t-xs" />
            </div>
          ))}
        </div>
      )}

      {/* Per-Theme Bespoke Wall Center Hardware Strip (No generic uniform pill!) */}
      <div className="pointer-events-auto hidden md:flex items-center gap-3 absolute left-1/2 -translate-x-1/2 top-[11%] z-10">
        {tid === 'peg_skadis_matte_black' && (
          <div className="flex items-center gap-2.5 px-3.5 py-2 rounded-2xl border border-orange-500/40 bg-[#181A1E]/90 text-slate-100 shadow-lg backdrop-blur-xs">
            <span className="w-2.5 h-2.5 rounded-full bg-orange-500" />
            <span className="text-[10px] font-bold tracking-wide uppercase">Anodized Tool Rail</span>
            <button
              type="button"
              onClick={() => {
                setHeadphoneSwing(true);
                setTimeout(() => setHeadphoneSwing(false), 600);
                void commands.playDragSfx('peg_lock_metal');
                onOpenStudio?.();
              }}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white/10 hover:bg-orange-500 hover:text-white text-[10px] font-bold cursor-pointer transition-all ${
                headphoneSwing ? 'rotate-3 scale-105' : ''
              }`}
            >
              <FeatureBadgeSvg kind="headphones" className="w-3.5 h-3.5" />
              <span>Studio Audio</span>
            </button>
          </div>
        )}

        {tid === 'peg_nordic_white_studio' && (
          <div className="flex items-center gap-3 px-4 py-2 rounded-2xl border border-blue-500/25 bg-white/88 text-slate-800 shadow-sm backdrop-blur-xs">
            <svg viewBox="0 0 28 28" className="w-6 h-6 shrink-0">
              <rect x="6" y="14" width="16" height="11" rx="3" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1.5" />
              <path d="M14 14V5M14 9L19 6M14 11L9 8" stroke="#15803D" strokeWidth="2" strokeLinecap="round" />
            </svg>
            <div className="h-5 w-px bg-slate-300" />
            <button
              type="button"
              onClick={() => {
                void commands.playDragSfx('peg_drop_wood');
                onOpenStudio?.();
              }}
              className="inline-flex items-center gap-1.5 text-[10.5px] font-bold text-blue-700 hover:underline cursor-pointer"
            >
              <FeatureBadgeSvg kind="headphones" className="w-3.5 h-3.5" />
              <span>Nordic Sound Rail</span>
            </button>
          </div>
        )}

        {tid === 'peg_natural_oak_dots' && (
          <div className="flex items-center gap-3 px-4 py-2 rounded-xl border-2 border-[#784925]/45 bg-[#FFF7EC]/90 text-[#45240E] shadow-md">
            <span className="w-3 h-3 rounded-full bg-[#8C5A3C] border border-amber-200" />
            <span className="text-[10.5px] font-extrabold tracking-tight">Oak Dowel Ledge</span>
            <button
              type="button"
              onClick={() => {
                void commands.playDragSfx('peg_drop_wood');
                onOpenStudio?.();
              }}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#784925] text-white text-[10px] font-bold cursor-pointer hover:opacity-90"
            >
              <FeatureBadgeSvg kind="headphones" className="w-3 h-3" />
              <span>Audio</span>
            </button>
          </div>
        )}

        {tid === 'peg_birch_workshop' && (
          <div className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl border border-teal-700/35 bg-[#FDFBF7]/92 text-teal-950 shadow-sm">
            <span className="font-mono text-[10px] font-black px-1.5 py-0.5 rounded bg-teal-600/15 text-teal-800">
              24mm GRID
            </span>
            <span className="text-[10.5px] font-bold">Acrylic Parts Bin</span>
            <button
              type="button"
              onClick={() => {
                void commands.playDragSfx('peg_lock_metal');
                onOpenStudio?.();
              }}
              className="p-1 rounded-lg bg-teal-700 text-white cursor-pointer hover:opacity-90"
              title="Open Audio Studio"
            >
              <FeatureBadgeSvg kind="headphones" className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {(tid === 'pegdesk_black_walnut_3d' ||
          tid === 'pegdesk_white_oak_minimal' ||
          tid === 'pegdesk_gamer_modular_rgb' ||
          tid === 'pegdesk_clamp_figurine_stand') && (
          <button
            type="button"
            onClick={() => {
              setHeadphoneSwing(true);
              setTimeout(() => setHeadphoneSwing(false), 600);
              void commands.playDragSfx('peg_lock_metal');
              onOpenStudio?.();
            }}
            title="Open Audio Studio"
            className={`flex items-center gap-2 px-3.5 py-2 rounded-2xl border backdrop-blur-xs shadow-sm cursor-pointer transition-transform ${
              headphoneSwing ? 'rotate-3 scale-105' : 'hover:scale-105'
            }`}
            style={{
              background: isDark ? 'rgba(22, 26, 36, 0.88)' : 'rgba(255, 255, 255, 0.88)',
              borderColor: `${theme.accentHex}77`,
              color: isDark ? '#F8FAFC' : '#1E293B',
            }}
          >
            <FeatureBadgeSvg kind="headphones" className="w-4 h-4" />
            <span className="text-[10.5px] font-bold">
              {tid === 'pegdesk_gamer_modular_rgb'
                ? 'Pro RGB Headset Dock'
                : tid === 'pegdesk_clamp_figurine_stand'
                ? 'Collectible Display Shelf'
                : 'Mounted Studio Headphone'}
            </span>
          </button>
        )}

        {tid === 'pegdesk_cozy_dotgrid_retro' && (
          <div className="flex items-center gap-2.5 px-3.5 py-2 rounded-2xl border border-amber-900/25 bg-[#FFFDF8]/92 shadow-sm text-[#5C3D28]">
            <FeatureBadgeSvg kind="retro_tv" className="w-4 h-4 text-[#E07A5F]" />
            <span className="text-[10.5px] font-bold">Retro TV • Lo-Fi Tape Shelf</span>
            <button
              type="button"
              onClick={() => {
                void commands.playDragSfx('peg_drop_wood');
                onOpenStudio?.();
              }}
              className="p-1 rounded-lg bg-[#E07A5F] text-white cursor-pointer hover:opacity-90"
              title="Open Audio Studio"
            >
              <FeatureBadgeSvg kind="headphones" className="w-3.5 h-3.5" />
            </button>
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

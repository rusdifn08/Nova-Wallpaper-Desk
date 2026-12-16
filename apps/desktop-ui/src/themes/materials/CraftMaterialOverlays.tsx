import React from 'react';
import { PostageStampSticker, WaxSealBadge } from '../../components/craft/CraftHardware';
import { getThemeDef } from '../themeCatalog';
import { resolveThemeDesignKit } from '../themeDesignKits';

export const CraftMaterialOverlays: React.FC<{
  themeId: string;
  animationsEnabled: boolean;
  paused: boolean;
}> = ({ themeId, animationsEnabled, paused }) => {
  const activeBlink = animationsEnabled && !paused;
  const themeDef = getThemeDef(themeId);
  const kit = resolveThemeDesignKit(themeDef);

  // 1. GABUS DENIM — Stitched indigo denim pocket + "SPECIAL" fabric label
  if (themeId === 'gabus_denim') {
    return (
      <div className="pointer-events-none fixed bottom-0 right-6 z-[8] select-none">
        <div
          className="relative w-64 h-48 rounded-t-lg shadow-xl overflow-hidden border-t-2 border-x-2 border-[#2A3F5C]"
          style={{
            backgroundColor: '#3B5578',
            backgroundImage:
              'repeating-linear-gradient(135deg, rgba(255,255,255,0.04) 0px, rgba(255,255,255,0.04) 2px, transparent 2px, transparent 6px)',
          }}
        >
          <svg className="absolute inset-0 w-full h-full" viewBox="0 0 256 192">
            <path
              d="M 10 10 L 246 10 L 246 184 L 10 184 Z"
              fill="none"
              stroke="#E8C07D"
              strokeWidth="2"
              strokeDasharray="6 4"
            />
            <path
              d="M 28 36 Q 128 72 228 36"
              fill="none"
              stroke="#E8C07D"
              strokeWidth="2.2"
              strokeDasharray="5 3"
            />
          </svg>
          <div className="absolute top-3 left-4 px-2.5 py-0.5 bg-[#FFFDF8] text-[#2A3F5C] text-[10px] font-black tracking-[0.2em] border border-[#2A3F5C]/40 shadow-xs -rotate-2">
            SPECIAL
          </div>
          <div className="absolute bottom-4 right-5 flex items-center gap-2 text-lg">
            <span className="drop-shadow-sm">⭐</span>
            <span className="drop-shadow-sm">💙</span>
          </div>
        </div>
      </div>
    );
  }

  // 2. NATAL GABUS — Illustrated Christmas Tree with twinkling fairy bulbs + tartan + stamp
  if (themeId === 'natal_gabus') {
    const bulbs = [
      { cx: 90, cy: 52, color: '#FDE047', delay: '0s' },
      { cx: 74, cy: 76, color: '#EF4444', delay: '0.4s' },
      { cx: 106, cy: 78, color: '#38BDF8', delay: '0.8s' },
      { cx: 64, cy: 106, color: '#FDE047', delay: '0.2s' },
      { cx: 90, cy: 104, color: '#FB7185', delay: '1.1s' },
      { cx: 118, cy: 108, color: '#4ADE80', delay: '0.6s' },
      { cx: 52, cy: 138, color: '#38BDF8', delay: '0.9s' },
      { cx: 80, cy: 136, color: '#FDE047', delay: '0.3s' },
      { cx: 106, cy: 140, color: '#EF4444', delay: '1.3s' },
      { cx: 130, cy: 142, color: '#FDE047', delay: '0.5s' },
      { cx: 66, cy: 164, color: '#EF4444', delay: '0.7s' },
      { cx: 114, cy: 166, color: '#38BDF8', delay: '1.0s' },
    ];

    return (
      <div className="pointer-events-none fixed inset-0 z-[8] select-none overflow-hidden">
        <div
          className="absolute top-14 left-6 w-24 h-24 rounded-md shadow-md opacity-85 -rotate-6 border border-white/60"
          style={{
            backgroundColor: '#B91C1C',
            backgroundImage:
              'repeating-linear-gradient(0deg, rgba(21,94,59,0.55) 0 10px, transparent 10px 22px), repeating-linear-gradient(90deg, rgba(21,94,59,0.55) 0 10px, transparent 10px 22px), repeating-linear-gradient(0deg, rgba(253,224,71,0.35) 0 2px, transparent 2px 22px)',
          }}
        />
        <PostageStampSticker
          label="NATAL"
          sublabel="HO HO HO"
          className="absolute top-16 right-8 rotate-6"
        />
        <div className="absolute bottom-6 right-8 flex flex-col items-center">
          <svg width="180" height="220" viewBox="0 0 180 220" className="drop-shadow-lg">
            <polygon
              points="90,8 95,21 109,21 98,29 102,42 90,34 78,42 82,29 71,21 85,21"
              fill="#FBBF24"
              stroke="#92400E"
              strokeWidth="1.5"
            />
            <polygon points="90,32 56,88 124,88" fill="#1F5C3B" />
            <polygon points="90,66 42,130 138,130" fill="#184C30" />
            <polygon points="90,98 28,176 152,176" fill="#144028" />
            <rect x="78" y="176" width="24" height="30" rx="3" fill="#78350F" />
            {bulbs.map((b, i) => (
              <circle
                key={i}
                cx={b.cx}
                cy={b.cy}
                r="4"
                fill={b.color}
                className={activeBlink ? 'nova-fairy-blink' : ''}
                style={{ color: b.color, animationDelay: b.delay }}
              />
            ))}
          </svg>
          <div className="px-3 py-1 rounded-xs bg-[#FFFDF8] text-[#B91C1C] text-[10px] font-black tracking-widest border border-[#B91C1C]/30 shadow-xs -mt-2 rotate-2">
            SELAMAT NATAL
          </div>
        </div>
      </div>
    );
  }

  // 3. PAPAN GABUS POLAROID — Air Mail Stamp & Memories Wax Seal
  if (themeId === 'papan_gabus_polaroid') {
    return (
      <div className="pointer-events-none fixed inset-0 z-[8] select-none">
        <PostageStampSticker
          label="AIR MAIL"
          sublabel="MEMORIES"
          className="absolute top-14 left-8 -rotate-6 opacity-90"
        />
        <WaxSealBadge label="♥" className="absolute bottom-14 right-10 rotate-12" />
      </div>
    );
  }

  // 4. DESIGN-KIT UNIVERSAL ATMOSPHERIC VISUAL ASSETS FOR ALL REMAINING 30+ THEMES
  if (kit.id === 'pixel_cyber') {
    return (
      <div className="pointer-events-none fixed inset-0 z-[6] select-none overflow-hidden">
        {/* Neon CRT Scanlines + Pixel Horizon */}
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'repeating-linear-gradient(to bottom, transparent 0px, transparent 3px, rgba(0, 0, 0, 0.35) 3px, rgba(0, 0, 0, 0.35) 4px)',
          }}
        />
        {/* Top Neon Hanging Sign */}
        <div
          className="absolute top-12 left-1/2 -translate-x-1/2 px-4 py-1 rounded-md border text-[10px] font-mono font-bold tracking-[0.25em] uppercase shadow-lg"
          style={{
            borderColor: themeDef.accentHex,
            color: themeDef.accentHex,
            backgroundColor: 'rgba(15, 12, 30, 0.72)',
            boxShadow: `0 0 18px ${themeDef.accentHex}55`,
          }}
        >
          ★ {themeDef.name} ★
        </div>
        {/* Animated Equalizer Soundbars bottom-right */}
        <div className="absolute bottom-4 right-8 flex items-end gap-1 h-8 opacity-75">
          {[0.4, 0.9, 0.6, 1.0, 0.5, 0.8].map((h, i) => (
            <span
              key={i}
              className={`w-1.5 rounded-t ${activeBlink ? 'nova-eq-bar' : ''}`}
              style={{
                height: `${Math.round(h * 26)}px`,
                backgroundColor: themeDef.accentHex,
                animationDelay: `${i * 0.14}s`,
              }}
            />
          ))}
        </div>
      </div>
    );
  }

  if (kit.id === 'minimal_obsidian_crt') {
    return (
      <div className="pointer-events-none fixed inset-0 z-[6] select-none overflow-hidden">
        {/* Hairline Technical HUD Frame */}
        <div className="absolute inset-4 rounded-xl border border-[#38BDF8]/15" />
        <div className="absolute bottom-14 right-6 px-3 py-1.5 rounded-md border border-[#38BDF8]/25 bg-[#0D1117]/80 font-mono text-[10px] text-[#38BDF8]/80 tracking-widest">
          NOVAWALLDESK // {themeDef.id.toUpperCase()}
        </div>
      </div>
    );
  }

  if (kit.id === 'retro_bauhaus') {
    return (
      <div className="pointer-events-none fixed inset-0 z-[6] select-none overflow-hidden">
        {/* Bold Bauhaus Geometric Corner Art */}
        <svg className="absolute bottom-0 right-6 w-40 h-28 opacity-85" viewBox="0 0 160 112">
          <circle cx="48" cy="72" r="32" fill="#2563EB" stroke="#1E1E1E" strokeWidth="2.5" />
          <rect x="78" y="34" width="44" height="44" fill="#EAB308" stroke="#1E1E1E" strokeWidth="2.5" />
          <polygon points="122,96 152,96 137,60" fill={themeDef.accentHex} stroke="#1E1E1E" strokeWidth="2.5" />
        </svg>
      </div>
    );
  }

  if (kit.id === 'coquette_pastel') {
    return (
      <div className="pointer-events-none fixed inset-0 z-[6] select-none overflow-hidden">
        <WaxSealBadge label="♥" className="absolute bottom-14 right-8 rotate-12 opacity-90" />
        {/* Delicate Satin Bow Garland corner */}
        <svg className="absolute top-12 right-12 w-24 h-16 opacity-80" viewBox="0 0 96 64">
          <path
            d="M48 30 C32 10, 12 16, 16 32 C20 46, 36 38, 48 30 Z M48 30 C64 10, 84 16, 80 32 C76 46, 60 38, 48 30 Z"
            fill={themeDef.accentHex}
            fillOpacity="0.35"
            stroke={themeDef.accentHex}
            strokeWidth="2"
          />
          <circle cx="48" cy="30" r="5" fill="#FFFDF9" stroke={themeDef.accentHex} strokeWidth="2" />
        </svg>
      </div>
    );
  }

  if (kit.id === 'botanical_zen') {
    return (
      <div className="pointer-events-none fixed inset-0 z-[6] select-none overflow-hidden">
        {/* Hanging Conservatory Leaf Branch top-right */}
        <svg className="absolute top-0 right-16 w-44 h-28 opacity-70" viewBox="0 0 180 110">
          <path d="M90 0 Q96 52 132 92" fill="none" stroke="#40916C" strokeWidth="2.5" />
          <ellipse cx="78" cy="28" rx="16" ry="8" transform="rotate(-24 78 28)" fill="#52B788" />
          <ellipse cx="108" cy="48" rx="17" ry="8" transform="rotate(20 108 48)" fill="#74C69D" />
          <ellipse cx="102" cy="74" rx="15" ry="7" transform="rotate(-18 102 74)" fill="#40916C" />
        </svg>
      </div>
    );
  }

  if (kit.id === 'cork_scrapbook') {
    return (
      <div className="pointer-events-none fixed inset-0 z-[6] select-none overflow-hidden">
        <PostageStampSticker
          label="STUDIO"
          sublabel={themeDef.name.slice(0, 10)}
          className="absolute bottom-14 right-8 rotate-6 opacity-90"
        />
      </div>
    );
  }

  if (kit.id === 'festive_seasonal') {
    return (
      <div className="pointer-events-none fixed inset-0 z-[6] select-none overflow-hidden">
        <PostageStampSticker
          label="2026"
          sublabel="FESTIVE"
          className="absolute top-16 right-8 rotate-6"
        />
      </div>
    );
  }

  // Default Cafe Storybook subtle awning / cozy stamp accent
  return (
    <div className="pointer-events-none fixed inset-0 z-[6] select-none overflow-hidden">
      <div className="absolute top-0 left-0 right-0 h-2.5 flex opacity-65">
        {Array.from({ length: 24 }).map((_, i) => (
          <div
            key={i}
            className="flex-1 h-full rounded-b-md"
            style={{
              backgroundColor: i % 2 === 0 ? themeDef.accentHex : 'rgba(255,250,244,0.85)',
            }}
          />
        ))}
      </div>
    </div>
  );
};

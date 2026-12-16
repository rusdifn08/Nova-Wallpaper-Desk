import React from 'react';
import { PostageStampSticker, WaxSealBadge } from '../../components/craft/CraftHardware';

export const CraftMaterialOverlays: React.FC<{
  themeId: string;
  animationsEnabled: boolean;
  paused: boolean;
}> = ({ themeId, animationsEnabled, paused }) => {
  const activeBlink = animationsEnabled && !paused;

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
          {/* Golden Dashed Denim Top Seam */}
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
          {/* Woven White SPECIAL Patch */}
          <div className="absolute top-3 left-4 px-2.5 py-0.5 bg-[#FFFDF8] text-[#2A3F5C] text-[10px] font-black tracking-[0.2em] border border-[#2A3F5C]/40 shadow-xs -rotate-2">
            SPECIAL
          </div>
          {/* Embroidered Denim Star & Heart Patches */}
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
        {/* Tartan Plaid Swatch Corner */}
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

        {/* Illustrated Cozy Christmas Tree bottom-right */}
        <div className="absolute bottom-6 right-8 flex flex-col items-center">
          <svg width="180" height="220" viewBox="0 0 180 220" className="drop-shadow-lg">
            {/* Star on top */}
            <polygon
              points="90,8 95,21 109,21 98,29 102,42 90,34 78,42 82,29 71,21 85,21"
              fill="#FBBF24"
              stroke="#92400E"
              strokeWidth="1.5"
            />
            {/* Evergreen layers */}
            <polygon points="90,32 56,88 124,88" fill="#1F5C3B" />
            <polygon points="90,66 42,130 138,130" fill="#184C30" />
            <polygon points="90,98 28,176 152,176" fill="#144028" />
            {/* Trunk */}
            <rect x="78" y="176" width="24" height="30" rx="3" fill="#78350F" />
            {/* Twinkling Fairy Light Bulbs */}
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

  // 4. MINIMAL HITAM CRT — Subtle retro CRT terminal monitor bezel outline
  if (themeId === 'minimal_hitam_crt') {
    return (
      <div className="pointer-events-none fixed inset-0 z-[5] flex items-center justify-center select-none opacity-45">
        <div className="w-[460px] h-[300px] rounded-2xl border border-[#38BDF8]/25 bg-[#0D1117]/70 flex flex-col justify-between p-4 shadow-2xl">
          <div className="flex items-center justify-between text-[10px] font-mono text-[#64748B]">
            <span>NOVAWALLDESK // CRT-01</span>
            <span>READY</span>
          </div>
          <div className="text-center font-mono text-xs text-[#38BDF8]/50">
            _ terminal workspace online
          </div>
          <div className="h-1 w-24 mx-auto rounded-full bg-[#38BDF8]/20" />
        </div>
      </div>
    );
  }

  return null;
};

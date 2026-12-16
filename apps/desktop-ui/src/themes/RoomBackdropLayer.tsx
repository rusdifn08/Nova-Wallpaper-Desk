import React from 'react';
import type { ThemeDef } from './themeCatalog';

/**
 * Renders the 3 cohesive architectural planes behind desktop widgets:
 *  1) Wall & Focal Architectural Prop (desk lamp beam, speaker shelves, snowy cabin window, sakura round window, etc.)
 *  2) Ambient Atmospheric Lighting / Soft Bokeh
 *  3) 48px Grounding Desk Ledge flush along the bottom edge where the App Folder Dock & Pro Pet physically sit.
 */
export const RoomBackdropLayer: React.FC<{
  theme: ThemeDef;
  animationsEnabled: boolean;
  paused: boolean;
}> = ({ theme, animationsEnabled, paused }) => {
  const anim = animationsEnabled && !paused;
  const tid = theme.id;

  // Desk ledge colors coordinated per architectural room
  const ledgeStyle = (() => {
    if (tid === 'dark_study_lamp' || tid === 'studio_gitar_gelap' || tid === 'minimal_hitam_crt') {
      return { bg: 'linear-gradient(180deg, #5C3D2E 0%, #3E271E 100%)', trim: '#7A5440' };
    }
    if (tid === 'natal_jendela_salju' || tid === 'natal_gabus') {
      return { bg: 'linear-gradient(180deg, #6E472D 0%, #4A2E1B 100%)', trim: '#8C5C3D' };
    }
    if (tid === 'sakura_round_window' || tid === 'jendela_pantai_cerah' || tid === 'studio_speaker_desk') {
      return { bg: 'linear-gradient(180deg, #D9B99B 0%, #B08968 100%)', trim: '#EAD5C0' };
    }
    if (theme.dayPalette.isDark) {
      return { bg: 'linear-gradient(180deg, #322A44 0%, #1F192B 100%)', trim: 'rgba(255,255,255,0.14)' };
    }
    return { bg: 'linear-gradient(180deg, #C89B72 0%, #9E734E 100%)', trim: '#DFBA98' };
  })();

  return (
    <div className="pointer-events-none fixed inset-0 z-[4] overflow-hidden select-none">
      {/* 1. THEME-SPECIFIC ARCHITECTURAL FOCAL ILLUSTRATION (IN PROTECTED CENTER ART ZONE) */}
      {tid === 'dark_study_lamp' && (
        <>
          {/* Warm Charcoal Room Vignette */}
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 66% 36%, rgba(253, 224, 138, 0.14) 0%, rgba(24, 25, 28, 0.45) 68%)',
            }}
          />
          {/* Minimal Architectural Desk Lamp + Glowing Light Cone */}
          <svg
            className="hidden md:block absolute bottom-12 right-[26%] w-72 h-72 opacity-90"
            viewBox="0 0 280 280"
          >
            <polygon points="180,92 60,280 250,280" fill="rgba(255, 226, 154, 0.08)" />
            <line x1="226" y1="280" x2="226" y2="148" stroke="#64748B" strokeWidth="5" strokeLinecap="round" />
            <line x1="226" y1="148" x2="180" y2="96" stroke="#94A3B8" strokeWidth="4" strokeLinecap="round" />
            <path d="M150 92 L204 82 L194 114 L156 108 Z" fill="#1F2937" stroke="#475569" strokeWidth="2" />
            <ellipse cx="176" cy="108" rx="14" ry="5" fill="#FDE68A" />
          </svg>
          {/* Minimal Ceramic Mug + Monstera Leaf Silhouettes resting on Desk Ledge */}
          <svg className="hidden md:block absolute bottom-11 left-[29%] w-32 h-28 opacity-85" viewBox="0 0 128 112">
            <path d="M26 110 L32 82 L58 82 L64 110 Z" fill="#B46A4D" />
            <path d="M45 82 Q34 52 18 44 Q32 34 46 56 Q50 30 68 28 Q64 56 46 82 Z" fill="#2D6A4F" />
          </svg>
        </>
      )}

      {tid === 'studio_speaker_desk' && (
        <>
          {/* Warm Floating Wooden Shelves + Plants + Vinyl Centerpiece */}
          <div className="hidden md:block absolute top-[22%] left-1/2 -translate-x-1/2 w-[360px] h-3 rounded-sm bg-[#7B4B2A] shadow-md" />
          <div className="hidden md:flex items-end gap-5 absolute top-[12%] left-1/2 -translate-x-1/2">
            <div className="w-8 h-12 rounded-t-full bg-[#40916C] border-b-8 border-[#D97757]" />
            <div className="w-12 h-12 rounded-md bg-[#231F20] p-1.5 flex items-center justify-center shadow">
              <div className="w-8 h-8 rounded-full border-2 border-[#E9A825] bg-[#18181B]" />
            </div>
            <div className="w-10 h-14 rounded-t-md bg-[#E76F51] border border-black/15 shadow" />
          </div>
          {/* Studio Speaker Pair Flanking Center */}
          <div className="hidden lg:flex items-center justify-between absolute bottom-14 left-1/2 -translate-x-1/2 w-[320px] opacity-85">
            {[0, 1].map((i) => (
              <div key={i} className="w-14 h-24 rounded-lg bg-[#27272A] border-2 border-[#3F3F46] flex flex-col items-center justify-center gap-2 shadow-lg">
                <span className="w-5 h-5 rounded-full bg-[#18181B] border border-[#71717A]" />
                <span className="w-8 h-8 rounded-full bg-[#18181B] border-2 border-[#A1A1AA]" />
              </div>
            ))}
          </div>
        </>
      )}

      {tid === 'natal_jendela_salju' && (
        <>
          {/* Top Festive Rope Lights */}
          <div className="absolute top-1.5 inset-x-10 flex justify-between px-8 opacity-90">
            {Array.from({ length: 14 }).map((_, i) => (
              <span
                key={i}
                className={`w-2.5 h-2.5 rounded-full ${anim ? 'nova-fairy-blink' : ''}`}
                style={{
                  backgroundColor: i % 2 === 0 ? '#FDE047' : '#FB7185',
                  color: i % 2 === 0 ? '#FDE047' : '#FB7185',
                  animationDelay: `${i * 0.18}s`,
                }}
              />
            ))}
          </div>
          {/* Central Snowy Cabin Window */}
          <div className="hidden md:flex absolute top-[18%] left-1/2 -translate-x-1/2 w-56 h-56 rounded-xl border-8 border-[#FFFDF8] bg-gradient-to-b from-[#0F294A] to-[#1E4068] shadow-2xl overflow-hidden flex-col justify-end">
            <div className="h-14 bg-[#F1F5F9] rounded-t-[40%]" />
            <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-2 bg-[#FFFDF8]" />
            <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-2 bg-[#FFFDF8]" />
          </div>
        </>
      )}

      {tid === 'sakura_round_window' && (
        <div className="hidden md:flex absolute top-[16%] left-1/2 -translate-x-1/2 w-60 h-60 rounded-full border-8 border-[#9C6E49] bg-gradient-to-b from-[#FFE4EC] to-[#FFFDF8] shadow-inner overflow-hidden items-center justify-center">
          <svg className="w-full h-full" viewBox="0 0 240 240">
            <path d="M0 150 Q90 95 190 120" stroke="#5C3D2E" strokeWidth="8" fill="none" strokeLinecap="round" />
            <circle cx="95" cy="108" r="18" fill="#FF9EBB" opacity="0.85" />
            <circle cx="135" cy="96" r="22" fill="#FFB3C6" opacity="0.85" />
            <circle cx="170" cy="118" r="16" fill="#FF7597" opacity="0.8" />
            <circle cx="70" cy="126" r="14" fill="#FFC2D1" opacity="0.85" />
          </svg>
        </div>
      )}

      {tid === 'jendela_pantai_cerah' && (
        <div className="hidden md:flex flex-col justify-end absolute top-[16%] left-1/2 -translate-x-1/2 w-64 h-52 rounded-t-full border-8 border-white bg-gradient-to-b from-[#BAE6FD] via-[#7DD3FC] to-[#38BDF8] shadow-lg overflow-hidden">
          <div className="h-14 bg-[#0284C7]/60" />
          <div className="h-6 bg-[#FDE68A]" />
        </div>
      )}

      {(tid === 'kafe_lampu_gantung' || tid === 'tahun_baru') && (
        <div className="absolute top-0 inset-x-16 flex justify-around opacity-90">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="flex flex-col items-center">
              <div className="w-0.5 h-8 bg-[#A8A29E]/50" />
              <div
                className={`w-4 h-4 rounded-full bg-[#FDE047] shadow-lg ${anim ? 'nova-fairy-blink' : ''}`}
                style={{ color: '#FDE047', animationDelay: `${i * 0.25}s` }}
              />
            </div>
          ))}
        </div>
      )}

      {/* 2. FLUSH BOTTOM GROUNDING DESK LEDGE (48px wooden/crafted shelf right above OS Taskbar) */}
      <div
        className="absolute bottom-0 inset-x-0 h-11 shadow-inner"
        style={{
          background: ledgeStyle.bg,
          borderTop: `2.5px solid ${ledgeStyle.trim}`,
        }}
      />
    </div>
  );
};

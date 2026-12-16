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
      return { bg: 'linear-gradient(180deg, #744A2E 0%, #4E301B 100%)', trim: '#986643' };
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
          {/* Warm Charcoal Room Vignette & Soft Ceiling Halo */}
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 60% 34%, rgba(253, 224, 138, 0.14) 0%, rgba(20, 22, 26, 0.48) 70%)',
            }}
          />
          {/* Minimal Architectural Studio Desk Lamp + Warm Glowing Beam */}
          <svg
            className="hidden md:block absolute bottom-11 left-[52%] -translate-x-1/2 w-80 h-80 opacity-95"
            viewBox="0 0 320 320"
          >
            <defs>
              <linearGradient id="lampBeam" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="rgba(253, 224, 138, 0.24)" />
                <stop offset="100%" stopColor="rgba(253, 224, 138, 0.01)" />
              </linearGradient>
            </defs>
            <polygon points="184,104 42,320 278,320" fill="url(#lampBeam)" />
            {/* Desk Lamp Base & Articulated Arm */}
            <rect x="214" y="308" width="54" height="10" rx="5" fill="#1F2937" />
            <line x1="242" y1="308" x2="246" y2="168" stroke="#64748B" strokeWidth="5.5" strokeLinecap="round" />
            <circle cx="246" cy="168" r="5" fill="#94A3B8" />
            <line x1="246" y1="168" x2="188" y2="108" stroke="#94A3B8" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M150 106 L210 92 L200 128 L158 122 Z" fill="#1E293B" stroke="#475569" strokeWidth="2" />
            <ellipse cx="179" cy="122" rx="18" ry="6" fill="#FDE68A" />
            {/* Ceramic Coffee Mug on Desk */}
            <rect x="116" y="286" width="24" height="26" rx="4" fill="#F5EDE3" stroke="#D6C6B4" strokeWidth="1.5" />
            <path d="M140 293 C148 293 148 306 140 306" fill="none" stroke="#F5EDE3" strokeWidth="3" />
          </svg>
          {/* Potted Monstera Silhouette on Left Edge of Center Ledge */}
          <svg className="hidden md:block absolute bottom-11 left-[30%] w-36 h-32 opacity-90" viewBox="0 0 144 128">
            <path d="M30 126 L36 92 L68 92 L74 126 Z" fill="#B46A4D" />
            <rect x="26" y="88" width="52" height="7" rx="3" fill="#C97B5D" />
            <path d="M52 88 Q36 56 16 46 Q32 32 50 58 Q56 26 78 24 Q74 56 54 88 Z" fill="#2D6A4F" />
            <path d="M54 88 Q74 56 96 52 Q88 38 66 56 Z" fill="#40916C" />
          </svg>
        </>
      )}

      {tid === 'studio_speaker_desk' && (
        <>
          {/* Warm Floating Oak Shelves + Succulent + Vinyl Sleeve + Books */}
          <div className="hidden md:block absolute top-[24%] left-1/2 -translate-x-1/2 w-[340px] h-3.5 rounded-sm bg-[#7B4B2A] shadow-md border-b border-[#53301A]" />
          <div className="hidden md:flex items-end gap-5 absolute top-[13%] left-1/2 -translate-x-1/2">
            {/* Terracotta plant */}
            <div className="flex flex-col items-center">
              <div className="w-7 h-7 rounded-t-full bg-[#40916C]" />
              <div className="w-8 h-5 rounded-b-md bg-[#D97757]" />
            </div>
            {/* Framed Vinyl Album */}
            <div className="w-12 h-12 rounded-md bg-[#231F20] p-1.5 flex items-center justify-center shadow-md border border-[#3F3F46]">
              <div className="w-8 h-8 rounded-full border-2 border-[#E9A825] bg-[#18181B] flex items-center justify-center">
                <span className="w-2 h-2 rounded-full bg-[#E9A825]" />
              </div>
            </div>
            {/* Stacked Study Books */}
            <div className="flex items-end gap-0.5">
              <div className="w-3.5 h-12 rounded-t-sm bg-[#E76F51] border border-black/15 shadow" />
              <div className="w-3.5 h-10 rounded-t-sm bg-[#2A9D8F] border border-black/15 shadow" />
              <div className="w-3.5 h-11 rounded-t-sm bg-[#E9C46A] border border-black/15 shadow" />
            </div>
          </div>
          {/* Studio Monitor Speakers Flanking Desk Ledge Center */}
          <div className="hidden lg:flex items-center justify-between absolute bottom-11 left-1/2 -translate-x-1/2 w-[310px] opacity-90">
            {[0, 1].map((i) => (
              <div
                key={i}
                className="w-14 h-24 rounded-lg bg-[#27272A] border-2 border-[#3F3F46] flex flex-col items-center justify-center gap-2 shadow-xl"
              >
                <span className="w-5 h-5 rounded-full bg-[#18181B] border border-[#71717A]" />
                <span className="w-9 h-9 rounded-full bg-[#18181B] border-2 border-[#A1A1AA] flex items-center justify-center">
                  <span className="w-3 h-3 rounded-full bg-[#3F3F46]" />
                </span>
              </div>
            ))}
          </div>
        </>
      )}

      {tid === 'natal_jendela_salju' && (
        <>
          {/* Warm Pine Cabin Glow Behind Window */}
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 50% 34%, rgba(253, 224, 71, 0.08) 0%, rgba(16, 40, 29, 0.42) 72%)',
            }}
          />
          {/* Top Festive Warm Garland & Rope Lights */}
          <div className="absolute top-2 inset-x-12 flex justify-between px-8 opacity-95">
            {Array.from({ length: 16 }).map((_, i) => (
              <span
                key={i}
                className={`w-2.5 h-2.5 rounded-full ${anim ? 'nova-fairy-blink' : ''}`}
                style={{
                  backgroundColor: i % 3 === 0 ? '#FDE047' : i % 3 === 1 ? '#FB7185' : '#A7F3D0',
                  color: i % 3 === 0 ? '#FDE047' : i % 3 === 1 ? '#FB7185' : '#A7F3D0',
                  animationDelay: `${i * 0.16}s`,
                }}
              />
            ))}
          </div>

          {/* Illustrated Snowy Cabin Window in Protected Center Art Zone */}
          <svg
            className="hidden md:block absolute top-[15%] left-1/2 -translate-x-1/2 w-64 h-64 drop-shadow-2xl"
            viewBox="0 0 256 256"
          >
            <defs>
              <linearGradient id="nightSkyGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0C1E38" />
                <stop offset="65%" stopColor="#1A3B66" />
                <stop offset="100%" stopColor="#28507E" />
              </linearGradient>
              <clipPath id="windowGlassClip">
                <rect x="24" y="20" width="208" height="204" rx="10" />
              </clipPath>
            </defs>

            {/* Outer Wooden Cabin Window Frame */}
            <rect x="14" y="10" width="228" height="224" rx="14" fill="#FFFDF8" stroke="#D9CEBE" strokeWidth="3" />

            <g clipPath="url(#windowGlassClip)">
              {/* Night Sky */}
              <rect x="24" y="20" width="208" height="204" fill="url(#nightSkyGrad)" />
              {/* Crescent Moon + Halo */}
              <circle cx="72" cy="64" r="18" fill="rgba(254, 240, 138, 0.14)" />
              <path d="M74 52 A12 12 0 1 0 84 72 A10 10 0 1 1 74 52 Z" fill="#FEF08A" />
              {/* Stars & Falling Snowflakes */}
              {[
                [112, 48, 1.8],
                [146, 72, 2.2],
                [188, 44, 1.7],
                [208, 86, 2.0],
                [48, 102, 1.6],
                [168, 114, 1.9],
                [96, 92, 1.4],
              ].map(([cx, cy, r], idx) => (
                <circle key={idx} cx={cx} cy={cy} r={r} fill="#F8FAFC" opacity="0.88" />
              ))}

              {/* Distant Snow-Capped Pine Silhouettes */}
              <polygon points="44,174 62,126 80,174" fill="#184E3B" />
              <polygon points="53,150 62,126 71,150" fill="#F1F5F9" />
              <polygon points="74,176 92,136 110,176" fill="#1B4332" />
              <polygon points="84,154 92,136 100,154" fill="#F1F5F9" />

              {/* Glowing Warm Cottage */}
              <rect x="150" y="150" width="44" height="30" fill="#8C5332" />
              <polygon points="144,152 172,132 200,152" fill="#F8FAFC" />
              <rect x="160" y="158" width="11" height="11" rx="1.5" fill="#FDE047" />
              <rect x="177" y="158" width="11" height="16" rx="1.5" fill="#5B341E" />

              {/* Rolling Snowdrifts */}
              <path d="M24 180 Q95 162 152 178 Q195 186 232 170 L232 224 L24 224 Z" fill="#E2E8F0" />
              <path d="M24 192 Q110 176 232 192 L232 224 L24 224 Z" fill="#F8FAFC" />
            </g>

            {/* Wooden Window Muntins (Cross Bars) */}
            <rect x="124" y="16" width="8" height="212" fill="#FFFDF8" />
            <rect x="20" y="118" width="216" height="8" fill="#FFFDF8" />
            {/* Heavy Wooden Window Sill */}
            <rect x="6" y="226" width="244" height="14" rx="5" fill="#E8DCCB" stroke="#C5B39A" strokeWidth="2" />
          </svg>

          {/* Hanging Evergreen Wreath beside Window */}
          <svg className="hidden lg:block absolute top-[18%] right-[29%] w-24 h-24 opacity-90 drop-shadow-lg" viewBox="0 0 96 96">
            <line x1="48" y1="0" x2="48" y2="20" stroke="#C92A2A" strokeWidth="2.5" />
            <circle cx="48" cy="52" r="24" fill="none" stroke="#1E563B" strokeWidth="14" />
            <circle cx="48" cy="52" r="24" fill="none" stroke="#2D6A4F" strokeWidth="8" strokeDasharray="8 6" />
            <circle cx="34" cy="36" r="3" fill="#EF4444" />
            <circle cx="63" cy="40" r="3" fill="#FDE047" />
            <circle cx="62" cy="64" r="3" fill="#EF4444" />
            <circle cx="35" cy="64" r="3" fill="#FDE047" />
            <path d="M40 74 L48 64 L56 74 L52 84 L48 76 L44 84 Z" fill="#C92A2A" />
          </svg>

          {/* Lit Pine Tree & Steaming Cocoa Mug resting on the Desk Ledge */}
          <svg className="hidden md:block absolute bottom-11 left-[58%] w-28 h-32 opacity-95 drop-shadow" viewBox="0 0 112 128">
            <rect x="68" y="108" width="12" height="18" fill="#5C3A21" />
            <polygon points="44,110 74,72 104,110" fill="#1B4332" />
            <polygon points="50,86 74,50 98,86" fill="#2D6A4F" />
            <polygon points="56,64 74,30 92,64" fill="#40916C" />
            <polygon points="74,18 77,26 85,26 78,31 81,39 74,34 67,39 70,31 63,26 71,26" fill="#FDE047" />
            <circle cx="64" cy="96" r="3" fill="#EF4444" />
            <circle cx="84" cy="94" r="3" fill="#FDE047" />
            <circle cx="72" cy="70" r="3" fill="#FDE047" />
            {/* Cocoa Mug */}
            <rect x="18" y="104" width="20" height="22" rx="4" fill="#C92A2A" />
            <path d="M38 110 C45 110 45 120 38 120" fill="none" stroke="#C92A2A" strokeWidth="2.5" />
            <path d="M24 98 Q22 92 26 88 M31 99 Q29 93 33 89" fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </>
      )}

      {tid === 'sakura_round_window' && (
        <div className="hidden md:flex absolute top-[15%] left-1/2 -translate-x-1/2 w-60 h-60 rounded-full border-8 border-[#9C6E49] bg-gradient-to-b from-[#FFE4EC] via-[#FFF1F5] to-[#FFFDF8] shadow-inner overflow-hidden items-center justify-center">
          <svg className="w-full h-full" viewBox="0 0 240 240">
            <path d="M0 154 Q90 95 198 120" stroke="#5C3D2E" strokeWidth="8" fill="none" strokeLinecap="round" />
            <path d="M88 122 Q114 96 140 76" stroke="#5C3D2E" strokeWidth="4.5" fill="none" strokeLinecap="round" />
            <circle cx="95" cy="108" r="18" fill="#FF9EBB" opacity="0.88" />
            <circle cx="135" cy="92" r="22" fill="#FFB3C6" opacity="0.88" />
            <circle cx="170" cy="118" r="16" fill="#FF7597" opacity="0.82" />
            <circle cx="70" cy="126" r="14" fill="#FFC2D1" opacity="0.88" />
            <circle cx="144" cy="70" r="12" fill="#FFE5EC" opacity="0.92" />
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

      {/* 2. FLUSH BOTTOM GROUNDING DESK LEDGE (44px wooden/crafted shelf right above OS Taskbar) */}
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

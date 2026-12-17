import React from 'react';
import { commands } from '../bindings';
import { AnimeRoomScenes } from './anime/AnimeRoomScenes';
import { isV7Theme, V7RoomScenes } from './v7/V7RoomScenes';
import type { ThemeDef } from './themeCatalog';

/**
 * Renders the 3 cohesive architectural planes behind desktop widgets:
 *  1) Wall & Focal Architectural Prop matching every theme's room identity (25+ bespoke rooms)
 *  2) Ambient Atmospheric Lighting / Soft Bokeh
 *  3) 44px Grounding Desk Ledge flush along the bottom edge where the Folder Dock & Pro Pet sit.
 */
export const RoomBackdropLayer: React.FC<{
  theme: ThemeDef;
  animationsEnabled: boolean;
  paused: boolean;
  pointerNorm?: { x: number; y: number };
  parallaxEnabled?: boolean;
}> = ({ theme, animationsEnabled, paused, pointerNorm, parallaxEnabled }) => {
  const anim = animationsEnabled && !paused;
  if (theme.category === 'anime') {
    return (
      <AnimeRoomScenes
        theme={theme}
        animationsEnabled={animationsEnabled}
        paused={paused}
        pointerNorm={pointerNorm}
        parallaxEnabled={parallaxEnabled}
      />
    );
  }
  if (isV7Theme(theme)) {
    return (
      <V7RoomScenes
        theme={theme}
        animationsEnabled={animationsEnabled}
        paused={paused}
        onOpenStudio={() => void commands.openDashboardWithView('audio')}
      />
    );
  }
  const tid = theme.id;

  // Desk ledge colors coordinated per architectural room
  const ledgeStyle = (() => {
    if (tid === 'dark_study_lamp' || tid === 'studio_gitar_gelap' || tid === 'minimal_hitam_crt') {
      return { bg: 'linear-gradient(180deg, #5C3D2E 0%, #3E271E 100%)', trim: '#7A5440' };
    }
    if (tid === 'natal_jendela_salju' || tid === 'natal_gabus') {
      return { bg: 'linear-gradient(180deg, #744A2E 0%, #4E301B 100%)', trim: '#986643' };
    }
    if (tid === 'meja_gamer' || tid === 'cyber_kawaii_ramen' || tid === 'rainy_pixel_lofi') {
      return { bg: 'linear-gradient(180deg, #1E1B3A 0%, #110F24 100%)', trim: '#38BDF8' };
    }
    if (tid === 'retro_70an' || tid === 'kabin_gunung' || tid === 'perpustakaan_vintage') {
      return { bg: 'linear-gradient(180deg, #7C4A27 0%, #522E15 100%)', trim: '#A4683D' };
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
      {/* 1. THEME-SPECIFIC ARCHITECTURAL FOCAL ILLUSTRATION */}
      {(tid === 'pegboard_kuning' || tid === 'retro_pop_polka') && (
        <>
          <div
            className="hidden md:block absolute inset-x-[24%] top-[10%] bottom-20 rounded-2xl border-4 border-[#B87D3B]/35 opacity-80"
            style={{
              backgroundColor: 'rgba(232, 168, 56, 0.14)',
              backgroundImage: 'radial-gradient(rgba(120, 72, 24, 0.28) 2px, transparent 2px)',
              backgroundSize: '22px 22px',
            }}
          />
          <svg className="hidden md:block absolute bottom-11 left-1/2 -translate-x-1/2 w-64 h-40 opacity-90" viewBox="0 0 260 160">
            <rect x="65" y="42" width="130" height="8" rx="3" fill="#8C5828" />
            <rect x="82" y="18" width="24" height="24" rx="4" fill="#D94848" />
            <circle cx="155" cy="28" r="14" fill="#2D6A4F" />
            <rect x="145" y="34" width="20" height="10" rx="2" fill="#E07A5F" />
          </svg>
        </>
      )}

      {(tid === 'dark_study_lamp' || tid === 'dark_forest_malam') && (
        <>
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 60% 34%, rgba(253, 224, 138, 0.14) 0%, rgba(20, 22, 26, 0.48) 70%)',
            }}
          />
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
            <rect x="214" y="308" width="54" height="10" rx="5" fill="#1F2937" />
            <line x1="242" y1="308" x2="246" y2="168" stroke="#64748B" strokeWidth="5.5" strokeLinecap="round" />
            <circle cx="246" cy="168" r="5" fill="#94A3B8" />
            <line x1="246" y1="168" x2="188" y2="108" stroke="#94A3B8" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M150 106 L210 92 L200 128 L158 122 Z" fill="#1E293B" stroke="#475569" strokeWidth="2" />
            <ellipse cx="179" cy="122" rx="18" ry="6" fill="#FDE68A" />
            <rect x="116" y="286" width="24" height="26" rx="4" fill="#F5EDE3" stroke="#D6C6B4" strokeWidth="1.5" />
            <path d="M140 293 C148 293 148 306 140 306" fill="none" stroke="#F5EDE3" strokeWidth="3" />
          </svg>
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
          <div className="hidden md:block absolute top-[24%] left-1/2 -translate-x-1/2 w-[340px] h-3.5 rounded-sm bg-[#7B4B2A] shadow-md border-b border-[#53301A]" />
          <div className="hidden md:flex items-end gap-5 absolute top-[13%] left-1/2 -translate-x-1/2">
            <div className="flex flex-col items-center">
              <div className="w-7 h-7 rounded-t-full bg-[#40916C]" />
              <div className="w-8 h-5 rounded-b-md bg-[#D97757]" />
            </div>
            <div className="w-12 h-12 rounded-md bg-[#231F20] p-1.5 flex items-center justify-center shadow-md border border-[#3F3F46]">
              <div className="w-8 h-8 rounded-full border-2 border-[#E9A825] bg-[#18181B] flex items-center justify-center">
                <span className="w-2 h-2 rounded-full bg-[#E9A825]" />
              </div>
            </div>
            <div className="flex items-end gap-0.5">
              <div className="w-3.5 h-12 rounded-t-sm bg-[#E76F51] border border-black/15 shadow" />
              <div className="w-3.5 h-10 rounded-t-sm bg-[#2A9D8F] border border-black/15 shadow" />
              <div className="w-3.5 h-11 rounded-t-sm bg-[#E9C46A] border border-black/15 shadow" />
            </div>
          </div>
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

      {(tid === 'natal_jendela_salju' || tid === 'natal_gabus') && (
        <>
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 50% 34%, rgba(253, 224, 71, 0.08) 0%, rgba(16, 40, 29, 0.42) 72%)',
            }}
          />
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
            <rect x="14" y="10" width="228" height="224" rx="14" fill="#FFFDF8" stroke="#D9CEBE" strokeWidth="3" />
            <g clipPath="url(#windowGlassClip)">
              <rect x="24" y="20" width="208" height="204" fill="url(#nightSkyGrad)" />
              <circle cx="72" cy="64" r="18" fill="rgba(254, 240, 138, 0.14)" />
              <path d="M74 52 A12 12 0 1 0 84 72 A10 10 0 1 1 74 52 Z" fill="#FEF08A" />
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
              <polygon points="44,174 62,126 80,174" fill="#184E3B" />
              <polygon points="53,150 62,126 71,150" fill="#F1F5F9" />
              <polygon points="74,176 92,136 110,176" fill="#1B4332" />
              <polygon points="84,154 92,136 100,154" fill="#F1F5F9" />
              <rect x="150" y="150" width="44" height="30" fill="#8C5332" />
              <polygon points="144,152 172,132 200,152" fill="#F8FAFC" />
              <rect x="160" y="158" width="11" height="11" rx="1.5" fill="#FDE047" />
              <rect x="177" y="158" width="11" height="16" rx="1.5" fill="#5B341E" />
              <path d="M24 180 Q95 162 152 178 Q195 186 232 170 L232 224 L24 224 Z" fill="#E2E8F0" />
              <path d="M24 192 Q110 176 232 192 L232 224 L24 224 Z" fill="#F8FAFC" />
            </g>
            <rect x="124" y="16" width="8" height="212" fill="#FFFDF8" />
            <rect x="20" y="118" width="216" height="8" fill="#FFFDF8" />
            <rect x="6" y="226" width="244" height="14" rx="5" fill="#E8DCCB" stroke="#C5B39A" strokeWidth="2" />
          </svg>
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
          <svg className="hidden md:block absolute bottom-11 left-[58%] w-28 h-32 opacity-95 drop-shadow" viewBox="0 0 112 128">
            <rect x="68" y="108" width="12" height="18" fill="#5C3A21" />
            <polygon points="44,110 74,72 104,110" fill="#1B4332" />
            <polygon points="50,86 74,50 98,86" fill="#2D6A4F" />
            <polygon points="56,64 74,30 92,64" fill="#40916C" />
            <polygon points="74,18 77,26 85,26 78,31 81,39 74,34 67,39 70,31 63,26 71,26" fill="#FDE047" />
            <circle cx="64" cy="96" r="3" fill="#EF4444" />
            <circle cx="84" cy="94" r="3" fill="#FDE047" />
            <circle cx="72" cy="70" r="3" fill="#FDE047" />
            <rect x="18" y="104" width="20" height="22" rx="4" fill="#C92A2A" />
            <path d="M38 110 C45 110 45 120 38 120" fill="none" stroke="#C92A2A" strokeWidth="2.5" />
            <path d="M24 98 Q22 92 26 88 M31 99 Q29 93 33 89" fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </>
      )}

      {tid === 'tahun_baru' && (
        <>
          <div
            className="hidden md:flex flex-col items-center justify-center absolute top-[14%] left-[44%] w-56 h-48 rounded-2xl border-2 border-[#EAB308]/40 bg-[#0B1228]/85 shadow-2xl overflow-hidden"
          >
            <div className="text-3xl font-black tracking-widest text-[#FDE047]" style={{ fontFamily: 'var(--font-mono)' }}>
              2027
            </div>
            <div className="text-[11px] uppercase tracking-[0.22em] text-[#BAE6FD] mt-1">happy new year ✨</div>
          </div>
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
        </>
      )}

      {(tid === 'sakura_round_window' || tid === 'sakura_bento_journal') && (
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

      {(tid === 'kafe_lampu_gantung' || tid === 'mochi_cat_cafe' || tid === 'cottagecore_bakery') && (
        <>
          <div className="absolute top-0 inset-x-16 flex justify-around opacity-90">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="flex flex-col items-center">
                <div className="w-0.5 h-8 bg-[#A8A29E]/60" />
                <div
                  className={`w-4 h-4 rounded-full bg-[#FDE047] shadow-lg ${anim ? 'nova-fairy-blink' : ''}`}
                  style={{ color: '#FDE047', animationDelay: `${i * 0.25}s` }}
                />
              </div>
            ))}
          </div>
          {tid === 'kafe_lampu_gantung' && (
            <div className="hidden md:block absolute top-[20%] left-[34%] w-32 h-40 rounded-lg bg-[#1F2421]/90 border-4 border-[#8C5828] p-2.5 shadow-xl opacity-85">
              <div className="text-[10px] font-bold text-[#FDE68A] tracking-widest border-b border-white/15 pb-1">CAFE MENU</div>
              <div className="text-[9px] text-white/75 mt-1.5 space-y-1">
                <div>Matcha Latte</div>
                <div>Caramel Coldbrew</div>
                <div>Fresh Croissant</div>
              </div>
            </div>
          )}
        </>
      )}

      {(tid === 'meja_gamer' || tid === 'cyber_kawaii_ramen' || tid === 'rainy_pixel_lofi') && (
        <>
          <div className="hidden md:block absolute top-[18%] left-1/2 -translate-x-1/2 w-80 h-44 rounded-xl border-4 border-[#334155] bg-[#0B0F1F] shadow-2xl overflow-hidden">
            <svg viewBox="0 0 320 176" className="w-full h-full">
              <defs>
                <linearGradient id="gamerHorizon" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#1E1B4B" />
                  <stop offset="60%" stopColor="#7C3AED" />
                  <stop offset="100%" stopColor="#EC4899" />
                </linearGradient>
              </defs>
              <rect width="320" height="176" fill="url(#gamerHorizon)" />
              <circle cx="160" cy="88" r="34" fill="#FDE047" opacity="0.85" />
              <polygon points="30,176 110,92 185,176" fill="#0F172A" opacity="0.85" />
              <polygon points="135,176 225,84 300,176" fill="#090D1A" opacity="0.92" />
            </svg>
          </div>
          <div className="hidden md:block absolute bottom-11 left-1/2 -translate-x-1/2 w-12 h-8 bg-[#1E293B] border-x border-[#475569]" />
        </>
      )}

      {tid === 'retro_70an' && (
        <svg className="hidden md:block absolute bottom-11 left-1/2 -translate-x-1/2 w-[520px] h-72 opacity-90" viewBox="0 0 520 288">
          <path d="M20 288 A240 240 0 0 1 500 288 Z" fill="#D9480F" />
          <path d="M70 288 A190 190 0 0 1 450 288 Z" fill="#E8590C" />
          <path d="M120 288 A140 140 0 0 1 400 288 Z" fill="#F59F00" />
          <path d="M170 288 A90 90 0 0 1 350 288 Z" fill="#FCC419" />
        </svg>
      )}

      {(tid === 'study_pennant_party' || tid === 'blueberry_milk_memo') && (
        <svg className="hidden md:block absolute top-2 inset-x-16 w-[calc(100%-8rem)] h-12 opacity-90" viewBox="0 0 800 48" preserveAspectRatio="none">
          <path d="M0 6 Q400 32 800 6" stroke="#64748B" strokeWidth="1.5" fill="none" />
          {[80, 140, 200, 260, 320, 380, 440, 500, 560, 620, 680, 720].map((x, idx) => {
            const colors = ['#EF4444', '#F59E0B', '#10B981', '#3B82F6', '#EC4899'];
            return <polygon key={x} points={`${x - 14},14 ${x + 14},14 ${x},38`} fill={colors[idx % colors.length]} opacity="0.85" />;
          })}
        </svg>
      )}

      {tid === 'kabin_gunung' && (
        <svg className="hidden md:block absolute top-[14%] left-1/2 -translate-x-1/2 w-72 h-48 drop-shadow-xl" viewBox="0 0 288 192">
          <rect x="8" y="8" width="272" height="176" rx="10" fill="#5C3A21" stroke="#3E271E" strokeWidth="4" />
          <defs>
            <linearGradient id="alpineSunset" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1E1B4B" />
              <stop offset="55%" stopColor="#9D4EDD" />
              <stop offset="100%" stopColor="#F97316" />
            </linearGradient>
          </defs>
          <rect x="20" y="20" width="248" height="152" rx="4" fill="url(#alpineSunset)" />
          <polygon points="20,172 95,86 175,172" fill="#2D1B4E" opacity="0.8" />
          <polygon points="110,172 205,74 268,172" fill="#1E1138" opacity="0.88" />
          <circle cx="144" cy="72" r="18" fill="#FDBA74" opacity="0.85" />
        </svg>
      )}

      {(tid === 'perpustakaan_vintage' || tid === 'witch_potion_library') && (
        <svg className="hidden md:block absolute bottom-11 left-1/2 -translate-x-1/2 w-64 h-64 opacity-90" viewBox="0 0 256 256">
          <ellipse cx="184" cy="76" rx="28" ry="38" fill="#2D1A18" stroke="#D97706" strokeWidth="4" />
          <rect x="78" y="210" width="96" height="36" rx="6" fill="#27272A" stroke="#52525B" strokeWidth="2" />
          <rect x="96" y="176" width="60" height="38" rx="3" fill="#FFFDF8" />
          <line x1="106" y1="190" x2="146" y2="190" stroke="#9CA3AF" strokeWidth="2" />
          <line x1="106" y1="198" x2="138" y2="198" stroke="#9CA3AF" strokeWidth="2" />
        </svg>
      )}

      {(tid === 'studio_gitar_gelap' || tid === 'studio_musik') && (
        <svg className="hidden md:block absolute top-[18%] left-[36%] w-80 h-64 opacity-90" viewBox="0 0 320 256">
          {/* Hanging Acoustic Guitar */}
          <rect x="52" y="16" width="8" height="72" rx="2" fill="#5C3A21" />
          <ellipse cx="56" cy="112" rx="24" ry="28" fill="#B45309" />
          <ellipse cx="56" cy="144" rx="32" ry="34" fill="#92400E" />
          <circle cx="56" cy="126" r="9" fill="#1C1917" stroke="#FDE68A" strokeWidth="1.5" />
          {/* 3 Framed Vinyl Covers */}
          <rect x="130" y="24" width="44" height="44" rx="4" fill="#1E293B" stroke="#475569" strokeWidth="2" />
          <circle cx="152" cy="46" r="14" fill="#F97316" />
          <rect x="184" y="24" width="44" height="44" rx="4" fill="#0F172A" stroke="#475569" strokeWidth="2" />
          <circle cx="206" cy="46" r="14" fill="#38BDF8" />
          <rect x="238" y="24" width="44" height="44" rx="4" fill="#18181B" stroke="#475569" strokeWidth="2" />
          <circle cx="260" cy="46" r="14" fill="#A855F7" />
        </svg>
      )}

      {(tid === 'y2k_smiley_monitor' || tid === 'retro_tamagotchi_desk' || tid === 'minimal_hitam_crt' || tid === 'monochrome_muji_grid') && (
        <svg className="hidden md:block absolute bottom-11 left-1/2 -translate-x-1/2 w-56 h-44 opacity-85" viewBox="0 0 224 176">
          <rect x="32" y="26" width="160" height="106" rx="12" fill={theme.dayPalette.isDark ? '#18181B' : '#E7E5E4'} stroke="#71717A" strokeWidth="3" />
          <rect x="44" y="38" width="136" height="82" rx="6" fill={tid === 'minimal_hitam_crt' ? '#09090B' : '#1E293B'} />
          {(tid === 'y2k_smiley_monitor' || tid === 'retro_tamagotchi_desk') && (
            <circle cx="112" cy="79" r="22" fill="#FDE047" opacity="0.9" />
          )}
          <rect x="96" y="132" width="32" height="22" fill="#71717A" />
          <rect x="74" y="152" width="76" height="8" rx="4" fill="#52525B" />
        </svg>
      )}

      {(tid === 'papan_gabus_polaroid' || tid === 'gabus_denim' || tid === 'vintage_kraft_corkboard' || tid === 'dinding_galeri') && (
        <div
          className="hidden md:block absolute top-[12%] left-[26%] right-[26%] h-64 rounded-2xl border-8 border-[#8C5828]/80 shadow-xl opacity-80"
          style={{
            background: 'linear-gradient(135deg, rgba(203, 153, 96, 0.55) 0%, rgba(176, 125, 72, 0.45) 100%)',
          }}
        />
      )}

      {(tid === 'skyward_greenhouse' || tid === 'matcha_zen_garden' || tid === 'matcha_grid_planner' || tid === 'meja_teratai') && (
        <svg className="hidden md:block absolute top-[14%] left-1/2 -translate-x-1/2 w-72 h-56 opacity-75" viewBox="0 0 288 224">
          <path d="M24 216 V96 Q24 20 144 20 Q264 20 264 96 V216 Z" fill="rgba(255,255,255,0.28)" stroke="rgba(255,255,255,0.75)" strokeWidth="4" />
          <line x1="144" y1="20" x2="144" y2="216" stroke="rgba(255,255,255,0.65)" strokeWidth="3" />
          <line x1="24" y1="112" x2="264" y2="112" stroke="rgba(255,255,255,0.65)" strokeWidth="3" />
        </svg>
      )}

      {(tid === 'coquette_pink_scrapbook' || tid === 'kamar_boba') && (
        <div className="hidden md:flex flex-col items-center absolute top-[14%] left-1/2 -translate-x-1/2 opacity-85">
          <span className="text-3xl drop-shadow-sm">🎀</span>
          <div className="mt-2 w-48 h-40 rounded-2xl border-4 border-white/85 bg-[#D8F3DC]/45 shadow-md" />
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

import React from 'react';
import type { ThemeDef } from '../themeCatalog';

function hexNum(n: number): string {
  return `#${n.toString(16).padStart(6, '0')}`;
}

/**
 * Architectural & atmospheric illustrated center backdrops for the 25 Anime Themes.
 * Leaves the left/right widget columns breathable while placing rich anime landmarks in center frame.
 */
export const AnimeRoomScenes: React.FC<{
  theme: ThemeDef;
  animationsEnabled: boolean;
  paused: boolean;
}> = ({ theme, animationsEnabled, paused }) => {
  const tid = theme.id;
  const p = theme.dayPalette;
  const skyTop = hexNum(p.skyTop);
  const skyBottom = hexNum(p.skyBottom);
  const desk = hexNum(p.deskColor);
  const trim = hexNum(p.deskTrim);
  const anim = animationsEnabled && !paused;

  return (
    <div
      className="pointer-events-none fixed inset-0 z-[4] overflow-hidden select-none"
      style={{
        background: `linear-gradient(180deg, ${skyTop} 0%, ${skyBottom} 76%, ${desk} 100%)`,
      }}
    >
      {/* Ambient Atmospheric Glow Orb behind centerpiece */}
      <div
        className="absolute left-1/2 top-[34%] -translate-x-1/2 -translate-y-1/2 w-[520px] h-[520px] rounded-full opacity-35 blur-3xl"
        style={{
          background: `radial-gradient(circle, ${theme.accentHex}55 0%, transparent 72%)`,
        }}
      />

      {/* Center Architectural SVG Landmark Showcase (25 distinct anime worlds) */}
      <svg
        viewBox="0 0 800 460"
        preserveAspectRatio="xMidYMid meet"
        className="hidden md:block absolute left-1/2 top-[46%] -translate-x-1/2 -translate-y-1/2 w-[min(700px,62vw)] h-[min(420px,58vh)] opacity-90"
      >
        {/* Subtle window / shrine / studio frame common anchor */}
        {tid === 'anime_konoha_sunset' && (
          <g>
            {/* Sunset Village Silhouettes & Hokage Cliff + Ramen Stand Curtain */}
            <circle cx="400" cy="185" r="88" fill="#FDE68A" opacity="0.72" />
            <path d="M120 330 Q260 210 400 265 Q540 195 690 330 Z" fill="#9A3412" opacity="0.55" />
            <path d="M140 60 H660 V115 Q605 132 550 115 Q495 132 440 115 Q385 132 330 115 Q275 132 220 115 Q180 130 140 115 Z" fill="#7C2D12" />
            <rect x="200" y="68" width="400" height="30" rx="6" fill="#FEF3C7" opacity="0.16" />
            {/* Glowing Hanging Ramen Lantern */}
            <rect x="612" y="112" width="4" height="34" fill="#451A03" />
            <ellipse cx="614" cy="168" rx="22" ry="28" fill="#EA580C" />
            <ellipse cx="614" cy="168" rx="16" ry="20" fill="#FDBA74" opacity="0.7" />
          </g>
        )}

        {tid === 'anime_grand_line_cabin' && (
          <g>
            {/* Timber Ship Cabin Wall & Giant Round Ocean Porthole */}
            <circle cx="400" cy="195" r="136" fill="#B45309" stroke="#78350F" strokeWidth="14" />
            <circle cx="400" cy="195" r="118" fill="#BAE6FD" />
            <path d="M282 220 Q340 202 400 218 T518 214 V312 H282 Z" fill="#0284C7" opacity="0.88" />
            <ellipse cx="350" cy="145" rx="34" ry="15" fill="#FFFFFF" opacity="0.85" />
            <ellipse cx="448" cy="134" rx="24" ry="11" fill="#FFFFFF" opacity="0.75" />
            <line x1="400" y1="77" x2="400" y2="313" stroke="#78350F" strokeWidth="6" />
            <line x1="282" y1="195" x2="518" y2="195" stroke="#78350F" strokeWidth="6" />
          </g>
        )}

        {tid === 'anime_wisteria_taisho' && (
          <g>
            {/* Full Moon, Vermilion Torii Gate & Hanging Purple Wisteria Clusters */}
            <circle cx="400" cy="148" r="78" fill="#F5F3FF" opacity="0.85" />
            <rect x="260" y="176" width="280" height="18" rx="6" fill="#991B1B" />
            <rect x="288" y="210" width="224" height="12" rx="4" fill="#B91C1C" />
            <rect x="310" y="192" width="18" height="150" fill="#7F1D1D" />
            <rect x="472" y="192" width="18" height="150" fill="#7F1D1D" />
            {[160, 210, 560, 620].map((cx, i) => (
              <g key={cx} opacity="0.88">
                <ellipse cx={cx} cy={95 + i * 6} rx="18" ry="44" fill="#A855F7" />
                <ellipse cx={cx + 12} cy={112 + i * 5} rx="14" ry="34" fill="#C084FC" />
              </g>
            ))}
          </g>
        )}

        {(tid === 'anime_jujutsu_domain' || tid === 'anime_monarch_system') && (
          <g>
            {/* Dark Domain Portal / `[SYSTEM]` Architectural Frame */}
            <polygon
              points="180,68 620,68 650,98 650,330 620,360 180,360 150,330 150,98"
              fill="rgba(15, 23, 42, 0.72)"
              stroke={theme.accentHex}
              strokeWidth="2.5"
            />
            <circle cx="400" cy="214" r="96" fill="none" stroke={theme.accentHex} strokeWidth="2" strokeDasharray="8 6" opacity="0.7" />
            <circle cx="400" cy="214" r="64" fill="none" stroke="#38BDF8" strokeWidth="1.5" opacity="0.5" />
            {tid === 'anime_monarch_system' && (
              <text x="400" y="220" textAnchor="middle" fill="#60A5FA" fontSize="22" fontWeight="700" fontFamily="monospace" letterSpacing="4">
                [ SYSTEM ]
              </text>
            )}
          </g>
        )}

        {tid === 'anime_spirit_bathhouse' && (
          <g>
            {/* Bathhouse Warm Lantern Bridge over Shallow Mirror Sea */}
            <rect x="260" y="96" width="280" height="190" rx="16" fill="#7C2D12" />
            <path d="M235 104 L400 54 L565 104 Z" fill="#991B1B" />
            <rect x="295" y="128" width="60" height="90" rx="6" fill="#FDE68A" opacity="0.88" />
            <rect x="445" y="128" width="60" height="90" rx="6" fill="#FDE68A" opacity="0.88" />
            <rect x="120" y="290" width="560" height="8" fill="#B91C1C" />
            <rect x="135" y="318" width="530" height="40" fill="#0EA5E9" opacity="0.32" />
          </g>
        )}

        {tid === 'anime_twilight_comet' && (
          <g>
            {/* Kataware-doki Mountain Ridge, Lake Reflection & Split Comet Trail */}
            <path d="M210 78 Q380 128 575 182" stroke="#FDE047" strokeWidth="5" strokeLinecap="round" fill="none" opacity="0.9" />
            <path d="M235 92 Q390 142 560 198" stroke="#EC4899" strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.75" />
            <circle cx="575" cy="182" r="9" fill="#FEF08A" />
            <path d="M120 315 L290 215 L400 268 L525 198 L680 315 Z" fill="#3B0764" opacity="0.72" />
            <ellipse cx="400" cy="340" rx="260" ry="28" fill="#F472B6" opacity="0.25" />
          </g>
        )}

        {tid === 'anime_neon_edgerunner' && (
          <g>
            {/* Cyberpunk Apartment Skyline Window + Neon Hologram Sky */}
            <rect x="170" y="70" width="460" height="270" rx="10" fill="#0F0720" stroke="#334155" strokeWidth="10" />
            <rect x="210" y="130" width="52" height="205" fill="#1E1B4B" />
            <rect x="278" y="95" width="76" height="240" fill="#31104E" />
            <rect x="372" y="148" width="66" height="187" fill="#164E63" />
            <rect x="456" y="110" width="84" height="225" fill="#1E1B4B" />
            <rect x="290" y="136" width="52" height="14" rx="3" fill="#FACC15" opacity="0.9" />
            <rect x="470" y="160" width="56" height="14" rx="3" fill="#06B6D4" opacity="0.9" />
            <line x1="400" y1="70" x2="400" y2="340" stroke="#1E293B" strokeWidth="8" />
          </g>
        )}

        {tid === 'anime_kame_island' && (
          <g>
            {/* Sunny Kame Tropical Island, Turquoise Sea & Orange House Dome */}
            <ellipse cx="400" cy="316" rx="250" ry="34" fill="#FDE68A" />
            <rect x="315" y="196" width="170" height="114" rx="12" fill="#FFF7ED" />
            <path d="M300 202 Q400 135 500 202 Z" fill="#EA580C" />
            <rect x="380" y="244" width="40" height="66" rx="4" fill="#9A3412" />
            <path d="M210 308 Q195 225 225 170" stroke="#78350F" strokeWidth="10" fill="none" />
            <ellipse cx="225" cy="166" rx="44" ry="16" fill="#16A34A" />
          </g>
        )}

        {(tid === 'anime_alchemy_library' || tid === 'anime_frieren_meadow' || tid === 'anime_postal_typewriter') && (
          <g>
            {/* Classical Wooden Library Arch Window / Glowing Magic Mandala */}
            <path d="M240 325 V175 A160 135 0 0 1 560 175 V325 Z" fill="rgba(255,255,255,0.12)" stroke={trim} strokeWidth="10" />
            <circle cx="400" cy="205" r="74" fill="none" stroke={theme.accentHex} strokeWidth="2.5" opacity="0.65" />
            <polygon points="400,136 460,242 340,242" fill="none" stroke={theme.accentHex} strokeWidth="2" opacity="0.55" />
          </g>
        )}

        {tid === 'anime_silver_moon' && (
          <g>
            {/* 90s Crescent Moon Balcony */}
            <circle cx="400" cy="175" r="88" fill="#FEF08A" />
            <circle cx="432" cy="160" r="76" fill={skyTop} />
            <rect x="190" y="295" width="420" height="14" rx="5" fill="#FDF2F8" />
            {[230, 310, 400, 490, 570].map((bx) => (
              <rect key={bx} x={bx} y="309" width="12" height="54" fill="#FCE7F3" />
            ))}
          </g>
        )}

        {![
          'anime_konoha_sunset',
          'anime_grand_line_cabin',
          'anime_wisteria_taisho',
          'anime_jujutsu_domain',
          'anime_monarch_system',
          'anime_spirit_bathhouse',
          'anime_twilight_comet',
          'anime_neon_edgerunner',
          'anime_kame_island',
          'anime_alchemy_library',
          'anime_frieren_meadow',
          'anime_postal_typewriter',
          'anime_silver_moon',
        ].includes(tid) && (
          <g>
            {/* Shared Crisp Scenic Picture Window for remaining anime rooms (Haikyuu, Bleach, AOT, Spy x Family, Bebop, Bocchi, Death Note, etc.) */}
            <rect x="200" y="78" width="400" height="250" rx="14" fill={skyBottom} fillOpacity="0.45" stroke={trim} strokeWidth="10" />
            <line x1="400" y1="78" x2="400" y2="328" stroke={trim} strokeWidth="7" />
            <line x1="200" y1="205" x2="600" y2="205" stroke={trim} strokeWidth="6" />
            <circle cx="475" cy="145" r="36" fill={theme.accentHex} opacity="0.6" />
          </g>
        )}
      </svg>

      {/* Subtle Floating Breath Shimmer */}
      {anim && (
        <div
          className="absolute left-1/2 bottom-14 -translate-x-1/2 w-[380px] h-16 rounded-full opacity-25 blur-2xl animate-pulse"
          style={{ background: theme.accentHex }}
        />
      )}

      {/* 44px Architectural Desk Ledge flush at bottom where Folder Dock & Pro Pet sit */}
      <div
        className="absolute inset-x-0 bottom-0 h-11 border-t-2"
        style={{
          background: `linear-gradient(180deg, ${trim} 0%, ${desk} 100%)`,
          borderColor: `${theme.accentHex}66`,
        }}
      />
    </div>
  );
};

import React from 'react';
import type { ThemeDef } from '../themeCatalog';

/**
 * List of anime themes backed by rasterized 1280x720 WebP character illustrations under `/anime-scenes/<id>.webp`.
 */
export const WEBP_ANIME_THEME_IDS = new Set<string>([
  'anime_konoha_sunset',
  'anime_grand_line_cabin',
  'anime_wisteria_taisho',
  'anime_jujutsu_domain',
  'anime_spirit_bathhouse',
  'anime_scout_citadel',
  'anime_berlint_cozy',
  'anime_frieren_meadow',
  'anime_twilight_comet',
  'anime_monarch_system',
  'anime_neon_edgerunner',
  'anime_postal_typewriter',
  'anime_soul_moonlight',
  'anime_sunset_gym',
  'anime_kame_island',
  'anime_pallet_lab',
  'anime_silver_moon',
  'anime_hunter_diner',
  'anime_whale_island',
  'anime_hero_rooftop',
  'anime_bebop_lounge',
  'anime_alchemy_library',
  'anime_midnight_desk',
  'anime_starry_guitar',
  'anime_psychic_neon',
]);

function hexNum(n: number): string {
  return `#${n.toString(16).padStart(6, '0')}`;
}

/**
 * Shared stylized anime eyes helper with sclera, iris, highlight glint & crisp upper lashes.
 */
const AnimeEyesPair: React.FC<{
  cx1: number;
  cx2: number;
  cy: number;
  irisColor: string;
  smile?: boolean;
}> = ({ cx1, cx2, cy, irisColor, smile = true }) => (
  <g>
    {[cx1, cx2].map((cx) => (
      <g key={cx}>
        <ellipse cx={cx} cy={cy} rx="4.2" ry="5.2" fill="#FFFFFF" />
        <ellipse cx={cx} cy={cy + 0.4} rx="2.9" ry="4.1" fill={irisColor} />
        <circle cx={cx} cy={cy + 0.8} r="1.4" fill="#0F172A" />
        <circle cx={cx - 1.2} cy={cy - 1.4} r="1.2" fill="#FFFFFF" />
        <path
          d={`M${cx - 4.6} ${cy - 2.6} Q${cx} ${cy - 6.2} ${cx + 4.6} ${cy - 2.6}`}
          stroke="#0F172A"
          strokeWidth="1.9"
          strokeLinecap="round"
          fill="none"
        />
      </g>
    ))}
    {smile && (
      <path
        d={`M${(cx1 + cx2) / 2 - 4} ${cy + 10} Q${(cx1 + cx2) / 2} ${cy + 13} ${(cx1 + cx2) / 2 + 4} ${cy + 10}`}
        stroke="#7C2D12"
        strokeWidth="1.8"
        strokeLinecap="round"
        fill="none"
      />
    )}
  </g>
);

/**
 * Rich multi-layered 1280x720 cel-shaded anime character & iconic scenery SVGs with highlights,
 * depth rim lighting, anime eyes, and signature props — shared identically between desktop & Theme Cards.
 */
export const AnimeHeroScenesSvg: React.FC<{
  theme: ThemeDef;
  compact?: boolean;
}> = ({ theme, compact = false }) => {
  const tid = theme.id;
  const p = theme.dayPalette;
  const skyTop = hexNum(p.skyTop);
  const skyBottom = hexNum(p.skyBottom);
  const far = hexNum(p.farLayer);
  const mid = hexNum(p.midLayer);
  const desk = hexNum(p.deskColor);
  const trim = hexNum(p.deskTrim);
  const gPrefix = `${tid}-${compact ? 'mini' : 'full'}`;

  return (
    <svg
      viewBox="0 0 1280 720"
      preserveAspectRatio="xMidYMid slice"
      className="w-full h-full block select-none"
      aria-label={`Ilustrasi anime ${theme.name}`}
    >
      <defs>
        <linearGradient id={`${gPrefix}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={skyTop} />
          <stop offset="72%" stopColor={skyBottom} />
          <stop offset="100%" stopColor={mid} />
        </linearGradient>
        <radialGradient id={`${gPrefix}-glow`} cx="50%" cy="44%" r="50%">
          <stop offset="0%" stopColor={theme.accentHex} stopOpacity="0.48" />
          <stop offset="68%" stopColor={theme.accentHex} stopOpacity="0.1" />
          <stop offset="100%" stopColor={theme.accentHex} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${gPrefix}-desk`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={trim} />
          <stop offset="100%" stopColor={desk} />
        </linearGradient>
      </defs>

      <rect width="1280" height="720" fill={`url(#${gPrefix}-sky)`} />
      <rect width="1280" height="720" fill={`url(#${gPrefix}-glow)`} />

      {/* Distant atmospheric skyline hills & mist */}
      <path d="M0 540 Q260 440 540 510 T1060 470 T1280 510 V720 H0Z" fill={far} opacity="0.58" />
      <path d="M0 585 Q340 520 690 565 T1280 545 V720 H0Z" fill={mid} opacity="0.75" />

      {/* Subtle anime speedlines / star shimmer */}
      {!compact &&
        [
          [260, 120],
          [380, 90],
          [905, 115],
          [1015, 175],
          [310, 260],
          [970, 285],
        ].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={i % 2 === 0 ? 2.4 : 1.6} fill="#FFFFFF" opacity="0.55" />
        ))}

      {/* 1. BLEACH — Soul Reaper Engawa Moonlight & Sakura + Orange-Hair Protagonist & Black Zanpakuto */}
      {tid === 'anime_soul_moonlight' && (
        <g>
          <circle cx="640" cy="245" r="178" fill="#E2E8F0" opacity="0.14" />
          <circle cx="640" cy="245" r="146" fill="#F8FAFC" opacity="0.96" />
          <circle cx="592" cy="205" r="24" fill="#CBD5E1" opacity="0.34" />
          <circle cx="688" cy="278" r="34" fill="#CBD5E1" opacity="0.26" />
          <rect x="280" y="90" width="152" height="470" fill="#1E293B" stroke="#0F172A" strokeWidth="10" />
          <rect x="298" y="110" width="116" height="430" fill="#FEF3C7" opacity="0.24" />
          {[190, 280, 370, 460].map((y) => (
            <line key={y} x1="286" y1={y} x2="426" y2={y} stroke="#0F172A" strokeWidth="5" />
          ))}
          <rect x="848" y="90" width="152" height="470" fill="#1E293B" stroke="#0F172A" strokeWidth="10" />
          <rect x="866" y="110" width="116" height="430" fill="#FEF3C7" opacity="0.24" />
          {[190, 280, 370, 460].map((y) => (
            <line key={y} x1="854" y1={y} x2="994" y2={y} stroke="#0F172A" strokeWidth="5" />
          ))}
          {/* Giant Black Zanpakuto */}
          <g transform="rotate(-14 745 450)">
            <rect x="655" y="198" width="46" height="318" rx="4" fill="#090D16" stroke="#CBD5E1" strokeWidth="2.5" />
            <polygon points="655,198 701,170 701,198" fill="#F1F5F9" />
            <path d="M678 516 V566" stroke="#DC2626" strokeWidth="8" strokeLinecap="round" />
            <line x1="696" y1="204" x2="696" y2="508" stroke="#FFFFFF" strokeWidth="1.5" opacity="0.35" />
          </g>
          {/* Seated Orange-Haired Soul Reaper */}
          <g transform="translate(562, 340)">
            <ellipse cx="75" cy="198" rx="78" ry="38" fill="#0F172A" />
            <path d="M20 105 Q75 95 130 108 L146 218 H4 Z" fill="#111827" stroke="#334155" strokeWidth="2.5" />
            <path d="M44 106 L75 150 L106 106" fill="#F8FAFC" opacity="0.95" />
            <rect x="26" y="112" width="15" height="90" rx="4" fill="#B91C1C" transform="rotate(-8 26 112)" />
            <circle cx="75" cy="68" r="30" fill="#FDE4CF" />
            <AnimeEyesPair cx1={63} cx2={87} cy={70} irisColor="#9A3412" smile={false} />
            <path d="M40 65 L30 42 L51 46 L49 20 L68 38 L78 14 L89 37 L111 23 L103 47 L122 43 L109 66 Q94 44 75 46 Q56 44 40 65 Z" fill="#F97316" stroke="#9A3412" strokeWidth="2" />
            <path d="M56 32 L78 20 L92 34" stroke="#FDBA74" strokeWidth="2.5" fill="none" opacity="0.7" />
          </g>
          <rect x="470" y="470" width="40" height="60" rx="6" fill="#F59E0B" opacity="0.9" stroke="#451A03" strokeWidth="3" />
          {[
            [495, 195], [538, 150], [728, 175], [785, 240], [505, 315], [770, 345], [610, 120],
          ].map(([cx, cy], idx) => (
            <ellipse key={idx} cx={cx} cy={cy} rx="9" ry="5" fill="#FBCFE8" transform={`rotate(${idx * 32} ${cx} ${cy})`} opacity="0.92" />
          ))}
        </g>
      )}

      {/* 2. HAIKYUU — Golden Sunset Gym, Volleyball Net & Orange/Dark Setters */}
      {tid === 'anime_sunset_gym' && (
        <g>
          {[330, 520, 710, 890].map((x) => (
            <g key={x}>
              <rect x={x} y="82" width="128" height="106" rx="4" fill="#FEF08A" opacity="0.94" stroke="#78350F" strokeWidth="6" />
              <polygon points={`${x},188 ${x + 128},188 ${x - 75},580 ${x + 55},580`} fill="#FDE047" opacity="0.18" />
            </g>
          ))}
          <rect x="0" y="510" width="1280" height="210" fill="#B45309" opacity="0.88" />
          <line x1="180" y1="560" x2="1100" y2="560" stroke="#FEF3C7" strokeWidth="4" opacity="0.7" />
          <rect x="330" y="340" width="8" height="210" fill="#1E293B" />
          <rect x="942" y="340" width="8" height="210" fill="#1E293B" />
          <rect x="338" y="346" width="604" height="84" fill="rgba(255,255,255,0.16)" stroke="#F8FAFC" strokeWidth="4" />
          {[390, 460, 530, 600, 670, 740, 810, 880].map((x) => (
            <line key={x} x1={x} y1="348" x2={x} y2="428" stroke="#E2E8F0" strokeWidth="1.5" opacity="0.58" />
          ))}
          <g transform="translate(640, 250)">
            <circle cx="0" cy="0" r="30" fill="#FACC15" stroke="#0F172A" strokeWidth="3" />
            <path d="M-26 -8 Q0 -25 26 -6 M-24 10 Q0 -5 24 12" stroke="#1D4ED8" strokeWidth="7" fill="none" />
          </g>
          {/* #10 Orange Spiky Spiker */}
          <g transform="translate(465, 355)">
            <path d="M22 90 H82 L94 205 H10 Z" fill="#0F172A" />
            <rect x="34" y="92" width="36" height="90" fill="#EA580C" />
            <text x="52" y="148" textAnchor="middle" fontSize="28" fontWeight="900" fill="#FFFFFF">10</text>
            <circle cx="52" cy="56" r="27" fill="#FDE4CF" />
            <AnimeEyesPair cx1={42} cx2={62} cy={58} irisColor="#9A3412" />
            <path d="M20 56 L16 30 L35 37 L44 14 L58 34 L72 14 L76 39 L94 34 L82 58 Q66 41 52 42 Q36 41 20 56Z" fill="#F97316" stroke="#9A3412" strokeWidth="2" />
          </g>
          {/* #9 Dark-Hair Setter */}
          <g transform="translate(715, 336)">
            <path d="M22 92 H86 L96 220 H12 Z" fill="#111827" />
            <rect x="36" y="94" width="36" height="96" fill="#EA580C" />
            <text x="54" y="150" textAnchor="middle" fontSize="28" fontWeight="900" fill="#FFFFFF">9</text>
            <circle cx="54" cy="56" r="27" fill="#FDE4CF" />
            <AnimeEyesPair cx1={44} cx2={64} cy={58} irisColor="#1E3A8A" smile={false} />
            <path d="M26 52 Q30 22 54 22 Q80 22 82 54 Q66 40 54 46 Q42 38 26 52Z" fill="#0F172A" />
          </g>
        </g>
      )}

      {/* 3. DRAGON BALL — Kame House Tropical Island, Goku in Orange Gi & 7 Glowing Star Orbs */}
      {tid === 'anime_kame_island' && (
        <g>
          <ellipse cx="460" cy="140" rx="115" ry="38" fill="#FFFFFF" opacity="0.9" />
          <ellipse cx="830" cy="122" rx="95" ry="32" fill="#FFFFFF" opacity="0.85" />
          <rect x="0" y="450" width="1280" height="270" fill="#0284C7" opacity="0.84" />
          <path d="M0 455 Q160 442 320 455 T640 455 T960 455 T1280 455" stroke="#BAE6FD" strokeWidth="5" fill="none" />
          <ellipse cx="640" cy="545" rx="345" ry="74" fill="#FDE68A" />
          <g transform="translate(520, 290)">
            <rect x="18" y="88" width="215" height="140" rx="8" fill="#FB7185" stroke="#881337" strokeWidth="4" />
            <polygon points="0,95 125,18 250,95" fill="#BE123C" stroke="#881337" strokeWidth="4" />
            <rect x="135" y="130" width="66" height="58" rx="4" fill="#FFFBEB" stroke="#78350F" strokeWidth="4" />
            <rect x="44" y="132" width="52" height="96" rx="4" fill="#78350F" />
          </g>
          <path d="M445 535 Q415 415 445 315" stroke="#78350F" strokeWidth="18" fill="none" strokeLinecap="round" />
          <path d="M445 315 Q370 285 335 330 Q395 322 445 315 M445 315 Q485 260 545 290 Q495 308 445 315 M445 315 Q420 245 455 215 Q462 275 445 315" fill="#16A34A" />
          <g transform="translate(765, 362)">
            <path d="M24 92 L12 205 H108 L92 92 Z" fill="#EA580C" stroke="#9A3412" strokeWidth="3" />
            <rect x="28" y="142" width="66" height="16" fill="#1D4ED8" />
            <circle cx="58" cy="58" r="28" fill="#FCD5B5" />
            <AnimeEyesPair cx1={48} cx2={68} cy={59} irisColor="#0F172A" />
            <path d="M26 56 L6 38 L28 34 L16 14 L44 26 L56 4 L69 25 L96 12 L84 36 L114 34 L89 56 Q72 40 58 42 Q42 40 26 56Z" fill="#0F172A" />
          </g>
          {[435, 480, 525, 570, 615, 660, 705].map((cx, idx) => (
            <g key={cx} transform={`translate(${cx}, ${582 + (idx % 2) * 14})`}>
              <circle cx="0" cy="0" r="17" fill="#F59E0B" stroke="#B45309" strokeWidth="2" />
              <circle cx="-5" cy="-5" r="4" fill="#FEF3C7" opacity="0.85" />
              <circle cx="1" cy="2" r="3.4" fill="#DC2626" />
            </g>
          ))}
        </g>
      )}

      {/* 4. POKEMON PALLET LAB — Bright Lab Window + Cap Trainer & Yellow Electric Partner + Capsule Orbs */}
      {tid === 'anime_pallet_lab' && (
        <g>
          <rect x="330" y="95" width="620" height="330" rx="18" fill="#BAE6FD" stroke="#F8FAFC" strokeWidth="14" />
          <path d="M337 325 Q490 250 645 305 T943 295 V418 H337Z" fill="#4ADE80" />
          <circle cx="840" cy="170" r="42" fill="#FDE047" />
          <rect x="380" y="458" width="520" height="24" rx="8" fill="#D97706" stroke="#78350F" strokeWidth="3" />
          {[440, 515, 590].map((cx) => (
            <g key={cx} transform={`translate(${cx}, 434)`}>
              <circle cx="0" cy="0" r="24" fill="#FFFFFF" stroke="#0F172A" strokeWidth="3" />
              <path d="M-24 0 A24 24 0 0 1 24 0 Z" fill="#EF4444" stroke="#0F172A" strokeWidth="3" />
              <line x1="-24" y1="0" x2="24" y2="0" stroke="#0F172A" strokeWidth="4" />
              <circle cx="0" cy="0" r="7" fill="#FFFFFF" stroke="#0F172A" strokeWidth="3" />
            </g>
          ))}
          <g transform="translate(690, 345)">
            <polygon points="88,125 128,85 112,82 146,38 110,64 124,68" fill="#FACC15" stroke="#B45309" strokeWidth="2.5" />
            <ellipse cx="22" cy="18" rx="11" ry="34" fill="#FACC15" transform="rotate(-24 22 18)" stroke="#B45309" strokeWidth="2" />
            <ellipse cx="82" cy="18" rx="11" ry="34" fill="#FACC15" transform="rotate(24 82 18)" stroke="#B45309" strokeWidth="2" />
            <circle cx="12" cy="-6" r="8" fill="#0F172A" />
            <circle cx="92" cy="-6" r="8" fill="#0F172A" />
            <ellipse cx="52" cy="108" rx="38" ry="44" fill="#FACC15" stroke="#B45309" strokeWidth="2.5" />
            <circle cx="52" cy="54" r="36" fill="#FACC15" stroke="#B45309" strokeWidth="2.5" />
            <circle cx="29" cy="64" r="8.5" fill="#EF4444" />
            <circle cx="75" cy="64" r="8.5" fill="#EF4444" />
            <AnimeEyesPair cx1={39} cx2={65} cy={50} irisColor="#0F172A" />
          </g>
          <g transform="translate(530, 338)">
            <path d="M22 92 H90 L98 205 H12Z" fill="#2563EB" stroke="#1E3A8A" strokeWidth="3" />
            <circle cx="56" cy="54" r="28" fill="#FDE4CF" />
            <AnimeEyesPair cx1={46} cx2={66} cy={56} irisColor="#78350F" />
            <path d="M24 44 C26 18 86 18 88 44 Z" fill="#EF4444" stroke="#0F172A" strokeWidth="2" />
            <rect x="26" y="42" width="76" height="8" rx="4" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" />
            <path d="M44 26 H68 V37 H44 Z" fill="#FFFFFF" />
          </g>
        </g>
      )}

      {/* 5. SAILOR MOON — Starry Pastel Balcony, Golden Crescent Moon, Blonde Guardian & Black Cat */}
      {tid === 'anime_silver_moon' && (
        <g>
          <circle cx="640" cy="245" r="142" fill="#FDE047" />
          <circle cx="688" cy="222" r="120" fill={skyTop} />
          {[
            [350, 145], [440, 95], [855, 130], [920, 215], [385, 310], [870, 330],
          ].map(([cx, cy], i) => (
            <polygon
              key={i}
              points={`${cx},${cy - 14} ${cx + 4},${cy - 4} ${cx + 14},${cy} ${cx + 4},${cy + 4} ${cx},${cy + 14} ${cx - 4},${cy + 4} ${cx - 14},${cy} ${cx - 4},${cy - 4}`}
              fill="#FEF08A"
            />
          ))}
          <rect x="300" y="510" width="680" height="22" rx="8" fill="#FDF4FF" opacity="0.88" />
          <g transform="translate(545, 310)">
            <path d="M24 68 C-28 95 -18 195 16 235" stroke="#FACC15" strokeWidth="26" strokeLinecap="round" fill="none" />
            <path d="M108 68 C160 95 150 195 116 235" stroke="#FACC15" strokeWidth="26" strokeLinecap="round" fill="none" />
            <circle cx="28" cy="52" r="14" fill="#FDE047" stroke="#EAB308" strokeWidth="2" />
            <circle cx="104" cy="52" r="14" fill="#FDE047" stroke="#EAB308" strokeWidth="2" />
            <path d="M28 118 H104 L118 245 H14Z" fill="#FFFFFF" />
            <polygon points="28,118 66,162 104,118" fill="#2563EB" />
            <polygon points="48,142 66,154 84,142 66,168" fill="#EC4899" />
            <circle cx="66" cy="70" r="30" fill="#FFE4D6" />
            <AnimeEyesPair cx1={54} cx2={78} cy={72} irisColor="#2563EB" />
            <path d="M32 64 Q44 26 66 28 Q88 26 100 64 Q78 44 66 50 Q52 44 32 64Z" fill="#FDE047" />
            <polygon points="66,44 71,52 66,57 61,52" fill="#EC4899" />
          </g>
          <g transform="translate(760, 445)">
            <ellipse cx="32" cy="54" rx="22" ry="28" fill="#1E1B4B" />
            <circle cx="32" cy="24" r="19" fill="#1E1B4B" />
            <polygon points="15,12 22,-4 28,10" fill="#1E1B4B" />
            <polygon points="36,10 42,-4 49,12" fill="#1E1B4B" />
            <path d="M28 16 A5 5 0 1 0 36 16 A3.5 3.5 0 1 1 28 16" fill="#FDE047" />
            <circle cx="24" cy="26" r="2.8" fill="#EC4899" />
            <circle cx="40" cy="26" r="2.8" fill="#EC4899" />
          </g>
        </g>
      )}

      {/* 6. CHAINSAW MAN — Gritty 90s Diner, Spiky Blonde Devil Hunter + Cute Orange Pochita & Coffee/Toast */}
      {tid === 'anime_hunter_diner' && (
        <g>
          <rect x="330" y="96" width="620" height="320" rx="10" fill="#1E293B" stroke="#475569" strokeWidth="10" />
          {[390, 470, 560, 740, 845].map((x, idx) => (
            <rect key={x} x={x} y={180 + (idx % 2) * 35} width="54" height="225" fill="#0F172A" opacity="0.85" />
          ))}
          <rect x="520" y="135" width="140" height="44" rx="6" fill="none" stroke="#FB7185" strokeWidth="4" opacity="0.85" />
          <g transform="translate(505, 310)">
            <path d="M18 98 H108 L122 250 H4 Z" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="2.5" />
            <polygon points="56,98 70,98 66,188 63,196 60,188" fill="#0F172A" />
            <circle cx="63" cy="60" r="30" fill="#FDE4CF" />
            <AnimeEyesPair cx1={51} cx2={75} cy={62} irisColor="#B45309" />
            <path d="M26 56 L18 30 L42 36 L52 14 L68 32 L86 16 L89 40 L108 38 L94 62 Q78 44 63 46 Q46 44 26 56Z" fill="#FDE047" stroke="#CA8A04" strokeWidth="2" />
          </g>
          <g transform="translate(690, 425)">
            <ellipse cx="48" cy="48" rx="44" ry="34" fill="#F97316" stroke="#9A3412" strokeWidth="3" />
            <rect x="28" y="4" width="38" height="10" rx="5" fill="#1E293B" />
            <rect x="86" y="34" width="44" height="16" rx="4" fill="#94A3B8" stroke="#1E293B" strokeWidth="2" />
            <AnimeEyesPair cx1={38} cx2={60} cy={43} irisColor="#0F172A" />
          </g>
          <rect x="405" y="485" width="76" height="24" rx="4" fill="#FEF3C7" stroke="#92400E" strokeWidth="2.5" />
          <rect x="415" y="476" width="54" height="10" rx="3" fill="#DC2626" opacity="0.85" />
        </g>
      )}

      {/* 7. HUNTER X HUNTER — Whale Island Sunny Cliff, Huge Oak Tree, Gon & Killua */}
      {tid === 'anime_whale_island' && (
        <g>
          <circle cx="940" cy="145" r="56" fill="#FEF08A" />
          <path d="M220 480 Q440 420 690 485 L690 720 H220 Z" fill="#16A34A" />
          <rect x="690" y="480" width="590" height="240" fill="#0284C7" opacity="0.84" />
          <rect x="360" y="255" width="34" height="240" rx="8" fill="#78350F" />
          <circle cx="377" cy="210" r="105" fill="#15803D" />
          <circle cx="315" cy="240" r="76" fill="#22C55E" />
          <circle cx="445" cy="235" r="74" fill="#16A34A" />
          <g transform="translate(530, 325)">
            <path d="M18 90 H82 L94 210 H6 Z" fill="#16A34A" stroke="#14532D" strokeWidth="2.5" />
            <circle cx="50" cy="54" r="28" fill="#FDE4CF" />
            <AnimeEyesPair cx1={40} cx2={60} cy={56} irisColor="#9A3412" />
            <path d="M16 56 L12 18 L34 28 L46 2 L60 24 L74 2 L84 30 L94 22 L82 58 Q66 38 50 40 Q34 38 16 56Z" fill="#064E3B" />
          </g>
          <g transform="translate(650, 330)">
            <path d="M18 90 H82 L92 205 H8 Z" fill="#4338CA" />
            <rect x="28" y="92" width="42" height="106" fill="#F8FAFC" opacity="0.9" />
            <circle cx="50" cy="54" r="27" fill="#FFF1F2" />
            <AnimeEyesPair cx1={40} cx2={60} cy={56} irisColor="#2563EB" />
            <path d="M18 52 L10 30 L30 34 L38 12 L52 28 L66 12 L74 34 L94 30 L84 54 Q66 40 50 42 Q34 40 18 52Z" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="2" />
          </g>
        </g>
      )}

      {/* 8. MY HERO ACADEMIA — UA Dorm Sunset Rooftop, Green Curly Hero & Notebook #13 */}
      {tid === 'anime_hero_rooftop' && (
        <g>
          <circle cx="640" cy="240" r="105" fill="#FDE047" opacity="0.82" />
          <rect x="280" y="425" width="720" height="8" fill="#1E293B" />
          {[320, 460, 600, 740, 880].map((x) => (
            <rect key={x} x={x} y="425" width="8" height="140" fill="#1E293B" />
          ))}
          <g transform="translate(560, 315)">
            <path d="M16 96 H104 L118 245 H4 Z" fill="#1E293B" />
            <path d="M44 96 L60 156 L76 96 Z" fill="#FFFFFF" />
            <polygon points="56,104 64,104 62,148 58,148" fill="#DC2626" />
            <circle cx="60" cy="58" r="29" fill="#FDE4CF" />
            <AnimeEyesPair cx1={48} cx2={72} cy={59} irisColor="#16A34A" />
            <circle cx="48" cy="67" r="1.5" fill="#64748B" />
            <circle cx="72" cy="67" r="1.5" fill="#64748B" />
            <circle cx="36" cy="40" r="18" fill="#065F46" />
            <circle cx="60" cy="30" r="20" fill="#047857" />
            <circle cx="84" cy="40" r="18" fill="#065F46" />
            <circle cx="30" cy="56" r="13" fill="#064E3B" />
            <circle cx="90" cy="56" r="13" fill="#064E3B" />
          </g>
          <g transform="translate(410, 480) rotate(-6)">
            <rect x="0" y="0" width="110" height="72" rx="4" fill="#F8FAFC" stroke="#0F172A" strokeWidth="3" />
            <line x1="55" y1="2" x2="55" y2="70" stroke="#94A3B8" strokeWidth="2.5" />
            <path d="M12 20 H44 M12 34 H40 M66 20 H98 M66 34 H92" stroke="#16A34A" strokeWidth="3" strokeLinecap="round" />
          </g>
          <path d="M510 340 L530 320 L522 355" stroke="#4ADE80" strokeWidth="4" fill="none" />
          <path d="M720 350 L745 330 L735 366" stroke="#4ADE80" strokeWidth="4" fill="none" />
        </g>
      )}

      {/* 9. COWBOY BEBOP — Neo-Noir Lounge Sofa + Fluffy Bounty Hunter + Cute Corgi & Saturn Space Window */}
      {tid === 'anime_bebop_lounge' && (
        <g>
          <polygon points="340,95 940,95 995,150 995,435 940,490 340,490 285,435 285,150" fill="#090D16" stroke="#475569" strokeWidth="10" />
          <circle cx="775" cy="245" r="56" fill="#F59E0B" opacity="0.88" />
          <ellipse cx="775" cy="245" rx="115" ry="22" fill="none" stroke="#FDE68A" strokeWidth="6" transform="rotate(-18 775 245)" />
          <g transform="translate(495, 325)">
            <rect x="-45" y="128" width="235" height="90" rx="18" fill="#78350F" stroke="#451A03" strokeWidth="3" />
            <path d="M22 92 H108 L120 190 H10 Z" fill="#1E3A8A" />
            <polygon points="48,92 65,148 82,92" fill="#FACC15" />
            <circle cx="65" cy="54" r="28" fill="#FCD5B5" />
            <AnimeEyesPair cx1={55} cx2={75} cy={56} irisColor="#78350F" />
            <path d="M28 54 C24 22 104 20 100 54 Q84 36 65 40 Q46 36 28 54Z" fill="#1E293B" />
          </g>
          <g transform="translate(690, 445)">
            <ellipse cx="44" cy="48" rx="34" ry="24" fill="#D97706" />
            <ellipse cx="44" cy="56" rx="18" ry="14" fill="#FFFFFF" />
            <circle cx="24" cy="24" r="22" fill="#D97706" />
            <polygon points="8,10 14,-10 24,8" fill="#B45309" />
            <polygon points="26,8 36,-10 42,10" fill="#B45309" />
            <AnimeEyesPair cx1={17} cx2={32} cy={24} irisColor="#0F172A" />
          </g>
        </g>
      )}

      {/* 10. FULLMETAL ALCHEMIST — Classical Wooden Alchemy Library + Blond Alchemist & Golden Circle */}
      {tid === 'anime_alchemy_library' && (
        <g>
          <rect x="290" y="90" width="175" height="460" rx="6" fill="#451A03" stroke="#78350F" strokeWidth="4" />
          <rect x="815" y="90" width="175" height="460" rx="6" fill="#451A03" stroke="#78350F" strokeWidth="4" />
          {[140, 225, 310, 395].map((y) => (
            <g key={y}>
              <line x1="298" y1={y} x2="458" y2={y} stroke="#92400E" strokeWidth="6" />
              <line x1="822" y1={y} x2="982" y2={y} stroke="#92400E" strokeWidth="6" />
            </g>
          ))}
          <g transform="translate(640, 245)" opacity="0.86">
            <circle cx="0" cy="0" r="118" fill="none" stroke="#FACC15" strokeWidth="4" />
            <circle cx="0" cy="0" r="88" fill="none" stroke="#FDE047" strokeWidth="2.5" />
            <polygon points="0,-108 94,54 -94,54" fill="none" stroke="#FACC15" strokeWidth="3" />
            <polygon points="0,108 94,-54 -94,-54" fill="none" stroke="#FDE047" strokeWidth="2" />
          </g>
          <g transform="translate(570, 325)">
            <path d="M10 95 H125 L145 245 H-5 Z" fill="#B91C1C" stroke="#7F1D1D" strokeWidth="3" />
            <rect x="44" y="95" width="46" height="140" fill="#0F172A" />
            <circle cx="67" cy="54" r="28" fill="#FDE4CF" />
            <AnimeEyesPair cx1={57} cx2={77} cy={56} irisColor="#D97706" />
            <path d="M36 52 Q46 18 67 20 Q88 18 98 52 Q78 38 67 44 Q54 38 36 52Z" fill="#FACC15" />
            <path d="M67 20 Q72 2 84 6" stroke="#FACC15" strokeWidth="5" fill="none" strokeLinecap="round" />
            <circle cx="118" cy="182" r="20" fill="#E2E8F0" stroke="#64748B" strokeWidth="3" />
            <line x1="118" y1="182" x2="118" y2="170" stroke="#0F172A" strokeWidth="2.5" />
            <line x1="118" y1="182" x2="128" y2="184" stroke="#0F172A" strokeWidth="2" />
          </g>
        </g>
      )}

      {/* 11. DEATH NOTE — Midnight Spotlight Desk, Notebook, Red Apple & Shadowy Ryuk Silhouette */}
      {tid === 'anime_midnight_desk' && (
        <g>
          <g transform="translate(650, 125)" opacity="0.94">
            <path d="M95 95 C40 120 12 230 18 390 H248 C252 230 220 115 162 95 Z" fill="#07090F" stroke="#1E293B" strokeWidth="3" />
            <ellipse cx="128" cy="68" rx="44" ry="52" fill="#07090F" />
            <circle cx="110" cy="60" r="9" fill="#FACC15" />
            <circle cx="146" cy="60" r="9" fill="#FACC15" />
            <circle cx="110" cy="60" r="3.5" fill="#0F172A" />
            <circle cx="146" cy="60" r="3.5" fill="#0F172A" />
          </g>
          <g transform="translate(460, 325)">
            <path d="M18 96 H108 L122 245 H4 Z" fill="#1E293B" />
            <circle cx="63" cy="58" r="29" fill="#FDE4CF" />
            <AnimeEyesPair cx1={51} cx2={75} cy={60} irisColor="#92400E" smile={false} />
            <path d="M30 56 Q34 18 63 18 Q94 18 96 56 Q76 38 63 46 Q50 38 30 56Z" fill="#78350F" />
          </g>
          <rect x="440" y="492" width="135" height="90" rx="6" fill="#090D16" stroke="#475569" strokeWidth="3" />
          <circle cx="645" cy="528" r="32" fill="#DC2626" stroke="#7F1D1D" strokeWidth="3" />
          <ellipse cx="635" cy="515" rx="8" ry="5" fill="#FCA5A5" opacity="0.6" />
          <path d="M645 496 Q650 480 660 478" stroke="#16A34A" strokeWidth="5" fill="none" strokeLinecap="round" />
        </g>
      )}

      {/* 12. BOCCHI THE ROCK! — Cozy Starry Closet, Pink Tracksuit Guitarist & Gold-Trim Les Paul + Amp */}
      {tid === 'anime_starry_guitar' && (
        <g>
          <path d="M260 135 Q640 205 1020 135" stroke="#FDE68A" strokeWidth="2.5" fill="none" />
          {[330, 440, 560, 680, 800, 920].map((x, i) => (
            <circle key={x} cx={x} cy={145 + (i % 2) * 18} r="7" fill="#FDE047" />
          ))}
          <rect x="780" y="370" width="138" height="190" rx="10" fill="#18181B" stroke="#52525B" strokeWidth="4" />
          <circle cx="849" cy="435" r="34" fill="#27272A" stroke="#71717A" strokeWidth="3" />
          <circle cx="849" cy="518" r="24" fill="#27272A" stroke="#71717A" strokeWidth="3" />
          <g transform="translate(520, 315)">
            <path d="M18 98 H108 L124 245 H4 Z" fill="#FB7185" stroke="#BE185D" strokeWidth="3" />
            <path d="M26 56 Q34 18 63 18 Q94 18 102 58 L112 165 H16 Z" fill="#F9A8D4" opacity="0.96" />
            <circle cx="63" cy="58" r="25" fill="#FFF1F2" />
            <AnimeEyesPair cx1={53} cx2={73} cy={60} irisColor="#0EA5E9" />
            <rect x="86" y="42" width="10" height="10" rx="2" fill="#3B82F6" />
            <rect x="86" y="54" width="10" height="10" rx="2" fill="#FACC15" />
            <g transform="rotate(-18 68 152)">
              <ellipse cx="75" cy="158" rx="44" ry="54" fill="#090D16" stroke="#FACC15" strokeWidth="3.5" />
              <rect x="115" y="148" width="110" height="12" fill="#78350F" />
            </g>
          </g>
        </g>
      )}

      {/* 13. MOB PSYCHO 100 — Bowl-Cut Esper + Swirling Neon Cyan/Magenta Psychic Aura & Bent Spoons */}
      {tid === 'anime_psychic_neon' && (
        <g>
          <circle cx="640" cy="340" r="195" fill="none" stroke="#EC4899" strokeWidth="4" opacity="0.68" />
          <circle cx="640" cy="340" r="158" fill="none" stroke="#22D3EE" strokeWidth="3.5" opacity="0.74" />
          <circle cx="640" cy="340" r="120" fill="none" stroke="#FACC15" strokeWidth="3" opacity="0.78" />
          {[
            [420, 250, -25], [840, 235, 30], [455, 410, 18], [820, 395, -22],
          ].map(([x, y, rot], idx) => (
            <g key={idx} transform={`translate(${x}, ${y}) rotate(${rot})`}>
              <ellipse cx="0" cy="-22" rx="11" ry="16" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="2" />
              <path d="M0 -6 Q8 16 2 44" stroke="#E2E8F0" strokeWidth="6" fill="none" strokeLinecap="round" />
            </g>
          ))}
          <g transform="translate(565, 295)">
            <path d="M22 92 H104 L118 250 H10 Z" fill="#0F172A" stroke="#38BDF8" strokeWidth="2.5" />
            <circle cx="63" cy="54" r="28" fill="#FDE4CF" />
            <AnimeEyesPair cx1={52} cx2={74} cy={58} irisColor="#0F172A" smile={false} />
            <path d="M31 46 C31 18 95 18 95 46 L95 52 L31 52 Z" fill="#0F172A" />
          </g>
        </g>
      )}

      {/* Grounding Architectural Desk Ledge flush at bottom */}
      <rect x="0" y="646" width="1280" height="74" fill={`url(#${gPrefix}-desk)`} />
      <line x1="0" y1="646" x2="1280" y2="646" stroke={theme.accentHex} strokeWidth="4" opacity="0.75" />
    </svg>
  );
};

import React from 'react';
import type { ThemeDef } from '../themeCatalog';

function hex(n: number): string {
  return `#${n.toString(16).padStart(6, '0')}`;
}

/**
 * Shared expressive kawaii eyes & blush cheeks primitive.
 */
const KawaiiEyes: React.FC<{
  cx1: number;
  cx2: number;
  cy: number;
  iris?: string;
  closed?: boolean;
}> = ({ cx1, cx2, cy, iris = '#1E293B', closed = false }) => (
  <g>
    <ellipse cx={cx1 - 9} cy={cy + 6} rx="6" ry="3.2" fill="#FDA4AF" opacity="0.72" />
    <ellipse cx={cx2 + 9} cy={cy + 6} rx="6" ry="3.2" fill="#FDA4AF" opacity="0.72" />
    {closed ? (
      <>
        <path d={`M${cx1 - 4} ${cy} Q${cx1} ${cy + 4} ${cx1 + 4} ${cy}`} stroke="#1E293B" strokeWidth="2.4" fill="none" strokeLinecap="round" />
        <path d={`M${cx2 - 4} ${cy} Q${cx2} ${cy + 4} ${cx2 + 4} ${cy}`} stroke="#1E293B" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      </>
    ) : (
      [cx1, cx2].map((cx) => (
        <g key={cx}>
          <ellipse cx={cx} cy={cy} rx="4.6" ry="5.5" fill={iris} />
          <circle cx={cx - 1.5} cy={cy - 1.8} r="1.8" fill="#FFFFFF" />
          <circle cx={cx + 1.4} cy={cy + 1.8} r="0.9" fill="#FFFFFF" />
        </g>
      ))
    )}
  </g>
);

/**
 * Five genuinely distinct architectural & illustrated room centerpieces for Kategori Kawaii & Pastel.
 * Shared identically between Desktop Wallpaper (`V7RoomScenes`) and Theme Card Previews (`ThemeDesktopMiniPreview`).
 */
export const KawaiiRoomIllustration: React.FC<{
  theme: ThemeDef;
  compact?: boolean;
  vinylSpinning?: boolean;
  anim?: boolean;
}> = ({ theme, compact = false, vinylSpinning = true, anim = true }) => {
  const tid = theme.id;
  const p = theme.dayPalette;
  const skyTop = hex(p.skyTop);
  const skyBottom = hex(p.skyBottom);
  const mid = hex(p.midLayer);
  const desk = hex(p.deskColor);
  const trim = hex(p.deskTrim);
  const g = `${tid}-${compact ? 'mini' : 'full'}`;

  return (
    <svg
      viewBox="0 0 1280 720"
      preserveAspectRatio="xMidYMid slice"
      className="w-full h-full block select-none"
      aria-label={`Desain ruangan ${theme.name}`}
    >
      <defs>
        <linearGradient id={`${g}-bg`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={skyTop} />
          <stop offset="76%" stopColor={skyBottom} />
          <stop offset="100%" stopColor={mid} />
        </linearGradient>
        <linearGradient id={`${g}-desk`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={trim} />
          <stop offset="100%" stopColor={desk} />
        </linearGradient>
        <pattern id={`${g}-grid`} width="28" height="28" patternUnits="userSpaceOnUse">
          <path d="M 28 0 L 0 0 0 28" fill="none" stroke="rgba(255,255,255,0.52)" strokeWidth="1.2" />
        </pattern>
        <pattern id={`${g}-dots`} width="22" height="22" patternUnits="userSpaceOnUse">
          <circle cx="11" cy="11" r="2" fill="rgba(244,63,94,0.16)" />
        </pattern>
        <pattern id={`${g}-gingham`} width="40" height="40" patternUnits="userSpaceOnUse">
          <rect width="40" height="40" fill="rgba(255,255,255,0.35)" />
          <rect width="20" height="40" fill="rgba(59,130,246,0.12)" />
          <rect width="40" height="20" fill="rgba(59,130,246,0.12)" />
        </pattern>
      </defs>

      <rect width="1280" height="720" fill={`url(#${g}-bg)`} />

      {/* 1. BUNNERFLIES PASTEL GRID — Pastel Graph Wall + Pearl Arch + Fairy Bunny w/ Butterfly Wings & Roses */}
      {tid === 'kawaii_bunnerflies_lavender' && (
        <g>
          <rect width="1280" height="650" fill={`url(#${g}-grid)`} />
          {/* Ornate Scalloped Pastel Salon Arch */}
          <rect x="360" y="96" width="560" height="420" rx="180" fill="rgba(255,255,255,0.58)" stroke="#FFFFFF" strokeWidth="10" />
          <rect x="380" y="116" width="520" height="380" rx="164" fill="#F5E8FF" stroke="#EC4899" strokeWidth="3" strokeDasharray="10 8" />

          {/* Floating Pearl String Garlands & Satin Bow */}
          <path d="M360 150 Q640 210 920 150" stroke="#FFFDF9" strokeWidth="4" strokeDasharray="4 10" fill="none" strokeLinecap="round" />
          <g transform="translate(640, 124)">
            <ellipse cx="-24" cy="0" rx="22" ry="12" fill="#F472B6" transform="rotate(-14 -24 0)" />
            <ellipse cx="24" cy="0" rx="22" ry="12" fill="#F472B6" transform="rotate(14 24 0)" />
            <circle cx="0" cy="0" r="8" fill="#EC4899" />
          </g>

          {/* Fairy Butterfly Wings behind Bunny */}
          <g transform="translate(640, 345)">
            <ellipse cx="-110" cy="-22" rx="76" ry="52" fill="#C084FC" opacity="0.58" stroke="#FFFFFF" strokeWidth="3" transform="rotate(-22 -110 -22)" />
            <ellipse cx="110" cy="-22" rx="76" ry="52" fill="#C084FC" opacity="0.58" stroke="#FFFFFF" strokeWidth="3" transform="rotate(22 110 -22)" />
            <ellipse cx="-82" cy="48" rx="54" ry="38" fill="#F472B6" opacity="0.52" stroke="#FFFFFF" strokeWidth="2.5" transform="rotate(16 -82 48)" />
            <ellipse cx="82" cy="48" rx="54" ry="38" fill="#F472B6" opacity="0.52" stroke="#FFFFFF" strokeWidth="2.5" transform="rotate(-16 82 48)" />

            {/* Fluffy Bunny Character with Lace Collar & Pastel Rose Bouquet */}
            <ellipse cx="0" cy="64" rx="58" ry="66" fill="#FFFFFF" stroke="#E9D5FF" strokeWidth="3" />
            <path d="M-40 24 Q0 42 40 24 L46 42 Q0 58 -46 42Z" fill="#FCE7F3" />
            <ellipse cx="-24" cy="-98" rx="17" ry="48" fill="#FFFFFF" stroke="#E9D5FF" strokeWidth="3" transform="rotate(-8 -24 -98)" />
            <ellipse cx="-24" cy="-96" rx="8" ry="32" fill="#FBCFE8" transform="rotate(-8 -24 -96)" />
            <ellipse cx="24" cy="-98" rx="17" ry="48" fill="#FFFFFF" stroke="#E9D5FF" strokeWidth="3" transform="rotate(8 24 -98)" />
            <ellipse cx="24" cy="-96" rx="8" ry="32" fill="#FBCFE8" transform="rotate(8 24 -96)" />
            <circle cx="0" cy="-24" r="54" fill="#FFFFFF" stroke="#E9D5FF" strokeWidth="3" />
            <KawaiiEyes cx1={-19} cx2={19} cy={-26} iris="#7E22CE" />
            <ellipse cx="0" cy="-16" rx="4.5" ry="3.2" fill="#FB7185" />
            <path d="M-8 -9 Q0 -4 8 -9" stroke="#9D174D" strokeWidth="2" fill="none" strokeLinecap="round" />

            {/* Left/Right Pastel Rose Vases */}
            <g transform="translate(-165, 76)">
              <rect x="-18" y="20" width="36" height="44" rx="10" fill="#FFFDF9" stroke="#F472B6" strokeWidth="2.5" />
              <circle cx="-8" cy="14" r="14" fill="#FB7185" />
              <circle cx="10" cy="12" r="13" fill="#F472B6" />
              <circle cx="0" cy="2" r="12" fill="#FDA4AF" />
            </g>
            <g transform="translate(165, 76)">
              <rect x="-18" y="20" width="36" height="44" rx="10" fill="#FFFDF9" stroke="#A855F7" strokeWidth="2.5" />
              <circle cx="-8" cy="14" r="14" fill="#C084FC" />
              <circle cx="10" cy="12" r="13" fill="#F472B6" />
              <circle cx="0" cy="2" r="12" fill="#E9D5FF" />
            </g>
          </g>

          {/* Twinkling Gold Atelier Sparkles */}
          {[
            [430, 190], [850, 210], [455, 420], [825, 415],
          ].map(([cx, cy], i) => (
            <polygon
              key={i}
              points={`${cx},${cy - 12} ${cx + 3},${cy - 3} ${cx + 12},${cy} ${cx + 3},${cy + 3} ${cx},${cy + 12} ${cx - 3},${cy + 3} ${cx - 12},${cy} ${cx - 3},${cy - 3}`}
              fill="#FDE047"
            />
          ))}
        </g>
      )}

      {/* 2. RUANG SOFA JENDELA CERAH — Sunlit Arched French Window, Sage Sofa, Cat+Shiba & Vinyl Turntable */}
      {tid === 'kawaii_sunny_sofa_room' && (
        <g>
          {/* Warm Plaster Wall Base + Wainscoting Paneling */}
          <rect x="0" y="455" width="1280" height="205" fill="#F5EFE6" />
          <line x1="0" y1="455" x2="1280" y2="455" stroke="#D6C7B2" strokeWidth="5" />

          {/* Tall Arched French Window overlooking Sunny Hills */}
          <g transform="translate(415, 76)">
            <rect x="0" y="0" width="450" height="340" rx="220" ry="150" fill="#BAE6FD" stroke="#FFFFFF" strokeWidth="14" />
            <clipPath id={`${g}-winclip`}>
              <rect x="7" y="7" width="436" height="326" rx="212" ry="142" />
            </clipPath>
            <g clipPath={`url(#${g}-winclip)`}>
              <circle cx="330" cy="95" r="38" fill="#FEF08A" />
              <path d="M0 245 Q115 180 235 225 T460 205 V340 H0Z" fill="#86EFAC" />
              <path d="M0 278 Q150 235 290 265 T460 250 V340 H0Z" fill="#4ADE80" />
            </g>
            {/* Window Mullions */}
            <line x1="225" y1="6" x2="225" y2="334" stroke="#FFFFFF" strokeWidth="8" />
            <line x1="12" y1="195" x2="438" y2="195" stroke="#FFFFFF" strokeWidth="8" />
            {/* Sheer Lace Side Curtains */}
            <path d="M-20 -10 H92 Q54 170 98 355 H-20 Z" fill="rgba(255,255,255,0.72)" stroke="#F1E8DC" strokeWidth="3" />
            <path d="M358 -10 H470 V355 H352 Q396 170 358 -10 Z" fill="rgba(255,255,255,0.72)" stroke="#F1E8DC" strokeWidth="3" />
          </g>

          {/* Diagonal Morning Sunbeams */}
          <polygon points="480,260 810,260 980,650 340,650" fill="#FEF9C3" opacity="0.22" />

          {/* Plush Sage-Green Loveseat Sofa */}
          <g transform="translate(385, 388)">
            <rect x="0" y="34" width="380" height="128" rx="34" fill="#65A30D" stroke="#3F6212" strokeWidth="3" />
            <rect x="26" y="72" width="160" height="62" rx="18" fill="#84CC16" />
            <rect x="194" y="72" width="160" height="62" rx="18" fill="#84CC16" />
            <rect x="0" y="70" width="40" height="88" rx="16" fill="#4D7C0F" />
            <rect x="340" y="70" width="40" height="88" rx="16" fill="#4D7C0F" />
            {/* Cozy Striped Pillows */}
            <rect x="46" y="38" width="54" height="50" rx="12" fill="#FEF3C7" transform="rotate(-8 46 38)" />

            {/* Sleeping Calico Cat + Cheerful Shiba Puppy on Sofa */}
            <g transform="translate(115, 22)">
              <ellipse cx="44" cy="48" rx="34" ry="22" fill="#FFFBEB" stroke="#D97706" strokeWidth="2" />
              <circle cx="28" cy="30" r="21" fill="#FFFBEB" stroke="#D97706" strokeWidth="2" />
              <polygon points="12,18 18,2 26,15" fill="#F97316" />
              <polygon points="30,15 38,2 44,18" fill="#1E293B" />
              <KawaiiEyes cx1={20} cx2={36} cy={31} closed />
            </g>
            <g transform="translate(215, 16)">
              <ellipse cx="46" cy="54" rx="32" ry="24" fill="#F59E0B" stroke="#B45309" strokeWidth="2" />
              <circle cx="46" cy="28" r="24" fill="#F59E0B" stroke="#B45309" strokeWidth="2" />
              <ellipse cx="46" cy="34" rx="18" ry="14" fill="#FFFBEB" />
              <polygon points="24,14 29,-4 38,10" fill="#D97706" />
              <polygon points="54,10 63,-4 68,14" fill="#D97706" />
              <KawaiiEyes cx1={36} cx2={56} cy={27} iris="#1E293B" />
            </g>
          </g>

          {/* Honey-Oak Side Table + Spinning Vinyl Record Player */}
          <g transform="translate(795, 422)">
            <rect x="8" y="64" width="136" height="16" rx="6" fill="#B45309" />
            <rect x="24" y="80" width="14" height="120" fill="#92400E" />
            <rect x="114" y="80" width="14" height="120" fill="#92400E" />
            {/* Vinyl Turntable */}
            <rect x="22" y="22" width="108" height="44" rx="8" fill="#FFFBEB" stroke="#78350F" strokeWidth="3" />
            <g transform="translate(68, 44)">
              <circle
                cx="0"
                cy="0"
                r="24"
                fill="#1E293B"
                className={vinylSpinning && anim ? 'nova-vinyl-disc is-spinning' : ''}
              />
              <circle cx="0" cy="0" r="8" fill="#84CC16" />
              <circle cx="0" cy="0" r="2.5" fill="#FFFFFF" />
            </g>
            <line x1="112" y1="28" x2="90" y2="48" stroke="#78350F" strokeWidth="3.5" strokeLinecap="round" />
          </g>

          {/* Potted Monstera on Left */}
          <g transform="translate(300, 445)">
            <rect x="16" y="72" width="46" height="44" rx="8" fill="#E07A5F" />
            <ellipse cx="20" cy="46" rx="22" ry="30" fill="#16A34A" transform="rotate(-24 20 46)" />
            <ellipse cx="56" cy="42" rx="22" ry="32" fill="#22C55E" transform="rotate(20 56 42)" />
            <ellipse cx="38" cy="30" rx="18" ry="28" fill="#15803D" />
          </g>
        </g>
      )}

      {/* 3. CAT PLANT COZY GAMER — Streamer Blush Wall, Hanging Shelf Pothos Vines, Cat-Ear Monitor & Pink Gamepad */}
      {tid === 'kawaii_cat_plant_gamer' && (
        <g>
          <rect width="1280" height="650" fill={`url(#${g}-dots)`} />
          {/* Warm Floating Oak Shelf with Potted Plants & Trailing Ivy + String Lights */}
          <rect x="350" y="138" width="580" height="18" rx="6" fill="#C28D63" stroke="#8C5A3C" strokeWidth="3" />
          <path d="M360 156 Q640 202 920 156" stroke="#FDE68A" strokeWidth="2.5" fill="none" />
          {[420, 515, 640, 765, 860].map((x) => (
            <circle key={x} cx={x} cy={x === 640 ? 179 : 168} r="7" fill="#FEF08A" />
          ))}
          {/* Trailing Pothos Leaves hanging down */}
          <path d="M385 138 Q365 215 390 285" stroke="#16A34A" strokeWidth="4" fill="none" />
          {[185, 225, 265].map((y, idx) => (
            <ellipse key={y} cx={380 + (idx % 2) * 14} cy={y} rx="12" ry="8" fill="#22C55E" />
          ))}
          <rect x="820" y="84" width="46" height="54" rx="8" fill="#FDA4AF" stroke="#BE123C" strokeWidth="2.5" />
          <circle cx="843" cy="68" r="24" fill="#16A34A" />

          {/* Cat-Ear Pastel Gaming Monitor */}
          <g transform="translate(475, 228)">
            <polygon points="44,24 68,-26 98,24" fill="#F43F5E" />
            <polygon points="54,20 68,-10 86,20" fill="#FFE4E6" />
            <polygon points="286,24 262,-26 232,24" fill="#F43F5E" />
            <polygon points="276,20 262,-10 244,20" fill="#FFE4E6" />
            <rect x="12" y="18" width="306" height="200" rx="22" fill="#FFFDF9" stroke="#F43F5E" strokeWidth="6" />
            <rect x="28" y="34" width="274" height="168" rx="14" fill="#1E1B4B" />
            {/* Cozy Pixel Heart & Equalizer Screen */}
            <path d="M165 142 C165 142 128 116 128 96 C128 84 140 76 151 82 C158 86 165 94 165 94 C165 94 172 86 179 82 C190 76 202 84 202 96 C202 116 165 142 165 142Z" fill="#FB7185" />
            {[74, 96, 214, 236].map((x, idx) => (
              <rect key={x} x={x} y={136 - idx * 6} width="12" height={34 + idx * 6} rx="3" fill="#34D399" opacity="0.82" />
            ))}
            {/* Stand */}
            <rect x="142" y="218" width="46" height="34" fill="#FBCFE8" />
            <rect x="108" y="246" width="114" height="12" rx="6" fill="#F43F5E" />
          </g>

          {/* Pastel Wireless Gamepad Controller */}
          <g transform="translate(550, 482)">
            <rect x="16" y="12" width="148" height="72" rx="34" fill="#FFF1F2" stroke="#F43F5E" strokeWidth="4" />
            <rect x="44" y="40" width="26" height="10" rx="3" fill="#64748B" />
            <rect x="52" y="32" width="10" height="26" rx="3" fill="#64748B" />
            <circle cx="132" cy="34" r="6" fill="#FACC15" />
            <circle cx="144" cy="46" r="6" fill="#34D399" />
            <circle cx="132" cy="58" r="6" fill="#F472B6" />
            <circle cx="120" cy="46" r="6" fill="#38BDF8" />
          </g>

          {/* Chubby Sleepy Pink-White Kitty beside Cactus */}
          <g transform="translate(365, 452)">
            <ellipse cx="56" cy="64" rx="46" ry="30" fill="#FFFFFF" stroke="#FDA4AF" strokeWidth="3" />
            <circle cx="38" cy="40" r="26" fill="#FFFFFF" stroke="#FDA4AF" strokeWidth="3" />
            <polygon points="18,22 24,2 34,18" fill="#FB7185" />
            <polygon points="44,18 54,2 60,22" fill="#FB7185" />
            <KawaiiEyes cx1={29} cx2={47} cy={40} closed />
          </g>
        </g>
      )}

      {/* 4. SAKURA DRAGON MUSIM SEMI — Sky-to-Blossom Watercolor Clouds, Flowing Sakura Tree & Baby White Dragon */}
      {tid === 'kawaii_sakura_dragon' && (
        <g>
          {/* Radiant Gold-Rimmed Nimbus Clouds */}
          <g fill="#FFFFFF" stroke="#FDE68A" strokeWidth="3" opacity="0.92">
            <ellipse cx="440" cy="215" rx="125" ry="44" />
            <ellipse cx="835" cy="185" rx="115" ry="40" />
            <ellipse cx="640" cy="445" rx="225" ry="52" />
          </g>

          {/* Sweeping Cherry Blossom Branches Left & Right */}
          <path d="M250 115 Q360 155 445 128" stroke="#78350F" strokeWidth="10" fill="none" strokeLinecap="round" />
          <path d="M1030 135 Q915 170 830 142" stroke="#78350F" strokeWidth="10" fill="none" strokeLinecap="round" />
          {[
            [295, 118], [345, 145], [395, 128], [435, 138], [860, 145], [910, 162], [965, 142],
          ].map(([cx, cy], i) => (
            <circle key={i} cx={cx} cy={cy} r={18 + (i % 3) * 4} fill={i % 2 === 0 ? '#F9A8D4' : '#FBCFE8'} />
          ))}

          {/* Coiled Cute White & Sakura Celestial Dragon */}
          <g transform="translate(505, 215)">
            {/* Graceful S-curved pearl body */}
            <path d="M40 165 C20 95 95 75 140 120 C190 168 255 155 268 96" stroke="#FFFFFF" strokeWidth="44" fill="none" strokeLinecap="round" />
            <path d="M40 165 C20 95 95 75 140 120 C190 168 255 155 268 96" stroke="#FBCFE8" strokeWidth="16" fill="none" strokeLinecap="round" />
            {/* Sakura Belly & Pink Winglet */}
            <ellipse cx="145" cy="96" rx="28" ry="18" fill="#F472B6" transform="rotate(-18 145 96)" stroke="#FFFFFF" strokeWidth="2.5" />
            {/* Dragon Head */}
            <circle cx="88" cy="76" r="36" fill="#FFFFFF" stroke="#F9A8D4" strokeWidth="3" />
            {/* Golden Horns & Whiskers */}
            <path d="M68 46 Q56 22 66 12" stroke="#FBBF24" strokeWidth="6" fill="none" strokeLinecap="round" />
            <path d="M108 46 Q120 22 110 12" stroke="#FBBF24" strokeWidth="6" fill="none" strokeLinecap="round" />
            <KawaiiEyes cx1={76} cx2={100} cy={76} iris="#BE185D" />
            {/* Floating Blossom Crest */}
            <circle cx="88" cy="40" r="9" fill="#F472B6" />
          </g>

          {/* Drifting Blossom Petals */}
          {[
            [420, 320], [520, 410], [775, 290], [845, 370], [640, 155],
          ].map(([cx, cy], idx) => (
            <ellipse key={idx} cx={cx} cy={cy} rx="10" ry="5.5" fill="#F472B6" opacity="0.85" transform={`rotate(${idx * 35} ${cx} ${cy})`} />
          ))}
        </g>
      )}

      {/* 5. JENDELA BIRU KUCING & TANAMAN — Blue Gingham Wall, Tall Colonial Window, Hanging Plants & Two White Cats */}
      {tid === 'kawaii_blue_cats_plants' && (
        <g>
          <rect width="1280" height="650" fill={`url(#${g}-gingham)`} />
          {/* Tall Colonial White & Blue Window */}
          <g transform="translate(415, 86)">
            <rect x="0" y="0" width="450" height="385" rx="14" fill="#93C5FD" stroke="#FFFFFF" strokeWidth="16" />
            <ellipse cx="145" cy="110" rx="58" ry="22" fill="#FFFFFF" opacity="0.88" />
            <ellipse cx="325" cy="160" rx="68" ry="24" fill="#FFFFFF" opacity="0.82" />
            <line x1="225" y1="0" x2="225" y2="385" stroke="#FFFFFF" strokeWidth="10" />
            <line x1="0" y1="192" x2="450" y2="192" stroke="#FFFFFF" strokeWidth="10" />
            {/* Crisp Blue Window Frame Border */}
            <rect x="8" y="8" width="434" height="369" rx="8" fill="none" stroke="#2563EB" strokeWidth="3" />
          </g>

          {/* Hanging Delft Blue Porcelain Planters */}
          {[365, 915].map((cx) => (
            <g key={cx} transform={`translate(${cx}, 110)`}>
              <line x1="0" y1="0" x2="-22" y2="75" stroke="#92400E" strokeWidth="2.5" />
              <line x1="0" y1="0" x2="22" y2="75" stroke="#92400E" strokeWidth="2.5" />
              <path d="M-28 75 H28 L20 120 H-20 Z" fill="#FFFFFF" stroke="#2563EB" strokeWidth="4" />
              <circle cx="0" cy="68" r="24" fill="#10B981" />
              <circle cx="-18" cy="76" r="16" fill="#059669" />
              <circle cx="18" cy="76" r="16" fill="#34D399" />
            </g>
          ))}

          {/* Fluffy White Window Cat + Cobalt Porcelain Teacup */}
          <g transform="translate(520, 390)">
            <ellipse cx="48" cy="62" rx="34" ry="38" fill="#FFFFFF" stroke="#93C5FD" strokeWidth="3" />
            <circle cx="48" cy="18" r="28" fill="#FFFFFF" stroke="#93C5FD" strokeWidth="3" />
            <polygon points="24,4 32,-16 42,2" fill="#FFFFFF" stroke="#93C5FD" strokeWidth="2.5" />
            <polygon points="54,2 64,-16 72,4" fill="#FFFFFF" stroke="#93C5FD" strokeWidth="2.5" />
            <KawaiiEyes cx1={38} cx2={58} cy={18} iris="#2563EB" />
          </g>
          <g transform="translate(705, 425)">
            <rect x="0" y="26" width="54" height="36" rx="14" fill="#FFFFFF" stroke="#2563EB" strokeWidth="3" />
            <path d="M54 34 Q68 34 68 44 Q68 54 54 54" stroke="#2563EB" strokeWidth="3" fill="none" />
          </g>
        </g>
      )}

      {/* Grounding Coordinated Desk Ledge */}
      <rect x="0" y="646" width="1280" height="74" fill={`url(#${g}-desk)`} />
      <line x1="0" y1="646" x2="1280" y2="646" stroke={theme.accentHex} strokeWidth="4" opacity="0.78" />
    </svg>
  );
};

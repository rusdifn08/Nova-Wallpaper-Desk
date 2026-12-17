import React from 'react';
import type { ThemeDef } from '../themeCatalog';

function hex(n: number): string {
  return `#${n.toString(16).padStart(6, '0')}`;
}

/**
 * Shared 16:9 high-craft architectural room illustrations for Academia (`modular_shelf`),
 * Craft Pixel (`craft_pixel`), Frutiger Aero (`aero_scenic`), and Bento Clean (`editorial_bento`) themes.
 * Guarantees each theme has distinct architecture rather than just swapped colors, and matches
 * Theme Card 16:9 previews 1-to-1 with the real desktop room!
 */
export const V7StudioRoomIllustration: React.FC<{
  theme: ThemeDef;
  compact?: boolean;
  kallaxLampOn?: boolean;
  pondVariant?: 'moss' | 'pastel';
  impastoVariant?: 'snowy' | 'valley';
}> = ({
  theme,
  compact = false,
  kallaxLampOn = true,
  pondVariant = 'moss',
  impastoVariant = 'snowy',
}) => {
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
      aria-label={`Ruangan studio ${theme.name}`}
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
        <radialGradient id={`${g}-aqua`} cx="35%" cy="30%" r="68%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
          <stop offset="35%" stopColor="#7DD3FC" stopOpacity="0.72" />
          <stop offset="100%" stopColor="#0284C7" stopOpacity="0.88" />
        </radialGradient>
        <pattern id={`${g}-feltgingham`} width="36" height="36" patternUnits="userSpaceOnUse">
          <rect width="36" height="36" fill="rgba(255,255,255,0.22)" />
          <rect width="18" height="36" fill="rgba(59,130,246,0.16)" />
          <rect width="36" height="18" fill="rgba(59,130,246,0.16)" />
        </pattern>
        <pattern id={`${g}-orangegingham`} width="32" height="32" patternUnits="userSpaceOnUse">
          <rect width="32" height="32" fill="rgba(255,255,255,0.18)" />
          <rect width="16" height="32" fill="rgba(245,158,11,0.16)" />
          <rect width="32" height="16" fill="rgba(245,158,11,0.16)" />
        </pattern>
        <pattern id={`${g}-swiss`} width="32" height="32" patternUnits="userSpaceOnUse">
          <path d="M32 0L0 0 0 32" fill="none" stroke="rgba(164,136,116,0.14)" strokeWidth="1" />
        </pattern>
      </defs>

      <rect width="1280" height="720" fill={`url(#${g}-bg)`} />

      {/* 1. ACADEMIA: Kallax Botanical Cube Shelf */}
      {tid === 'shelf_kallax_botanical' && (
        <g>
          {kallaxLampOn && <circle cx="640" cy="110" r="190" fill="#FEF08A" opacity="0.28" />}
          <line x1="640" y1="0" x2="640" y2="85" stroke="#5C3D28" strokeWidth="5" />
          <path d="M598 85 H682 L700 122 H580 Z" fill="#15803D" stroke="#064E3B" strokeWidth="3" />
          {/* Wooden 3x2 Stepped Kallax Cube Frame */}
          <g transform="translate(360, 145)">
            <rect x="0" y="0" width="560" height="415" rx="10" fill="#A47148" stroke="#5C3D28" strokeWidth="8" />
            <rect x="22" y="22" width="160" height="170" fill="#F5EBE0" />
            <rect x="200" y="22" width="160" height="170" fill="#F5EBE0" />
            <rect x="378" y="22" width="160" height="170" fill="#F5EBE0" />
            <rect x="22" y="212" width="248" height="180" fill="#F5EBE0" />
            <rect x="290" y="212" width="248" height="180" fill="#F5EBE0" />
            {/* Potted Monstera inside Cubby 1 */}
            <rect x="78" y="138" width="46" height="46" rx="6" fill="#E07A5F" />
            <ellipse cx="82" cy="112" rx="22" ry="30" fill="#15803D" transform="rotate(-18 82 112)" />
            <ellipse cx="118" cy="108" rx="22" ry="30" fill="#22C55E" transform="rotate(18 118 108)" />
            {/* Glass Bottle Terrarium in Cubby 3 */}
            <circle cx="458" cy="134" r="38" fill="#A7F3D0" stroke="#059669" strokeWidth="3" />
            <ellipse cx="458" cy="148" rx="26" ry="12" fill="#16A34A" />
            {/* Stacked Hardcover Books in Bottom Cubby */}
            <rect x="52" y="275" width="24" height="108" rx="3" fill="#2D6A4F" />
            <rect x="79" y="290" width="22" height="93" rx="3" fill="#D97706" />
            <rect x="104" y="268" width="26" height="115" rx="3" fill="#5C3D28" />
            {/* Pothos Trailing from Cubby 5 */}
            <rect x="375" y="265" width="60" height="42" rx="8" fill="#FFFFFF" stroke="#059669" strokeWidth="2.5" />
            <path d="M405 268 Q435 320 412 375" stroke="#16A34A" strokeWidth="4" fill="none" />
            <circle cx="422" cy="336" r="10" fill="#22C55E" />
            <circle cx="412" cy="368" r="9" fill="#15803D" />
          </g>
        </g>
      )}

      {/* 2. ACADEMIA: Dark Walnut Library Nook */}
      {tid === 'shelf_dark_academia_nook' && (
        <g>
          {/* Arched Mahogany & Walnut Bookcases */}
          <rect x="315" y="75" width="650" height="495" rx="22" fill="#2B1A12" stroke="#5C3E2E" strokeWidth="10" />
          {[195, 315, 435].map((y) => (
            <line key={y} x1="330" y1={y} x2="950" y2={y} stroke="#784E28" strokeWidth="8" />
          ))}
          {/* Gold-Spined Leather Volumes */}
          {[
            [355, 118, 24, 72, '#7F1D1D'],
            [383, 126, 20, 64, '#1E3A8A'],
            [407, 112, 26, 78, '#14532D'],
            [825, 118, 24, 72, '#92400E'],
            [853, 124, 22, 66, '#581C87'],
            [879, 110, 28, 80, '#7F1D1D'],
          ].map(([x, y, w, h, fill], i) => (
            <g key={i}>
              <rect x={x as number} y={y as number} width={w as number} height={h as number} rx="2" fill={fill as string} />
              <line x1={(x as number) + 3} y1={(y as number) + 12} x2={(x as number) + (w as number) - 3} y2={(y as number) + 12} stroke="#FBBF24" strokeWidth="2" />
            </g>
          ))}
          {/* Gilded Oval Botanical/Astronomy Centerpiece Portrait */}
          <ellipse cx="640" cy="245" rx="92" ry="118" fill="#17110D" stroke="#D97706" strokeWidth="8" />
          <circle cx="640" cy="235" r="56" fill="none" stroke="#FBBF24" strokeWidth="2" opacity="0.65" />
          <polygon points="640,188 680,262 600,262" fill="none" stroke="#FDE68A" strokeWidth="1.8" opacity="0.7" />
          {/* Warm Flickering Candle Brass Holder & Apothecary Bottle */}
          <circle cx="485" cy="495" r="65" fill="#F59E0B" opacity="0.22" />
          <rect x="475" y="486" width="20" height="58" rx="3" fill="#FFFBEB" />
          <ellipse cx="485" cy="474" rx="7" ry="12" fill="#FDE047" />
          <circle cx="790" cy="505" r="34" fill="#92400E" stroke="#FBBF24" strokeWidth="3" />
          <line x1="752" y1="538" x2="828" y2="538" stroke="#D97706" strokeWidth="5" />
        </g>
      )}

      {/* 3. ACADEMIA: Autumn Botanical Sketch Desk */}
      {tid === 'shelf_autumn_doodle_desk' && (
        <g>
          <rect x="360" y="95" width="560" height="430" rx="18" fill="#FFFBF2" stroke="#D97706" strokeWidth="4" />
          {/* Arched Terracotta Study Lamp casting warm glow */}
          <polygon points="480,195 360,515 625,515" fill="#F59E0B" opacity="0.16" />
          <path d="M415 510 V275 Q415 170 500 185" stroke="#9A3412" strokeWidth="9" fill="none" strokeLinecap="round" />
          <polygon points="465,175 535,175 552,218 450,218" fill="#EA580C" />
          {/* Pinned Pressed Maple & Oak Leaves + Botanical Sketch Sheet */}
          <rect x="610" y="160" width="220" height="280" rx="6" fill="#FEF3C7" stroke="#B45309" strokeWidth="2.5" />
          <path d="M720 385 Q710 290 735 215" stroke="#78350F" strokeWidth="4" fill="none" />
          <ellipse cx="695" cy="275" rx="22" ry="13" fill="#D97706" transform="rotate(-28 695 275)" />
          <ellipse cx="755" cy="255" rx="22" ry="13" fill="#84A98C" transform="rotate(25 755 255)" />
          <ellipse cx="700" cy="335" rx="20" ry="12" fill="#B45309" transform="rotate(-20 700 335)" />
          <circle cx="720" cy="172" r="7" fill="#DC2626" />
        </g>
      )}

      {/* 4. CRAFT PIXEL: Handmade Felt World */}
      {tid === 'craft_handmade_felt_world' && (
        <g>
          <rect width="1280" height="650" fill={`url(#${g}-feltgingham)`} />
          {/* Stitched Cotton Clouds */}
          <g fill="#FFFFFF" stroke="#93C5FD" strokeWidth="4" strokeDasharray="10 6">
            <ellipse cx="385" cy="168" rx="88" ry="42" />
            <ellipse cx="890" cy="148" rx="96" ry="44" />
          </g>
          {/* Rolling Blanket-Stitched Emerald Hills */}
          <path d="M180 565 Q410 380 650 485 T1100 445 V650 H180Z" fill="#4ADE80" stroke="#FFFBEB" strokeWidth="6" strokeDasharray="14 8" />
          {/* Handmade Stitched Felt Cottage */}
          <g transform="translate(515, 295)">
            <rect x="35" y="105" width="180" height="145" rx="18" fill="#FDE68A" stroke="#92400E" strokeWidth="5" strokeDasharray="12 7" />
            <polygon points="10,115 125,20 240,115" fill="#E11D48" stroke="#FFFBEB" strokeWidth="5" strokeDasharray="11 6" />
            <rect x="98" y="165" width="54" height="85" rx="18" fill="#9A3412" />
            <circle cx="125" cy="108" r="14" fill="#FFFBEB" stroke="#92400E" strokeWidth="3" />
          </g>
        </g>
      )}

      {/* 5. CRAFT PIXEL: 16-Bit Ducky Frog Pixel Pond */}
      {tid === 'craft_ducky_frog_pixel_pond' && (
        <g>
          <rect width="1280" height="650" fill={`url(#${g}-orangegingham)`} />
          <rect x="320" y="110" width="640" height="400" rx="22" fill="#38BDF8" stroke="#F59E0B" strokeWidth="14" />
          <rect x="415" y="230" width="135" height="72" rx="10" fill="#16A34A" />
          <rect x="705" y="305" width="150" height="78" rx="10" fill="#22C55E" />
          {/* Stepped Pixel Sun Sparkles */}
          <rect x="490" y="165" width="18" height="18" fill="#FFFFFF" opacity="0.7" />
          <rect x="785" y="190" width="18" height="18" fill="#FFFFFF" opacity="0.7" />
          {/* 16-Bit Pixel Frog */}
          <g transform="translate(450, 178)">
            <rect x="0" y="14" width="62" height="46" rx="8" fill="#4ADE80" stroke="#14532D" strokeWidth="4" />
            <rect x="8" y="0" width="18" height="18" rx="4" fill="#FFFFFF" stroke="#14532D" strokeWidth="3" />
            <rect x="36" y="0" width="18" height="18" rx="4" fill="#FFFFFF" stroke="#14532D" strokeWidth="3" />
            <rect x="14" y="6" width="6" height="6" fill="#0F172A" />
            <rect x="42" y="6" width="6" height="6" fill="#0F172A" />
          </g>
          {/* 16-Bit Pixel Ducky */}
          <g transform="translate(745, 248)">
            <rect x="0" y="18" width="64" height="46" rx="8" fill="#FACC15" stroke="#B45309" strokeWidth="4" />
            <rect x="58" y="26" width="22" height="14" rx="4" fill="#F97316" stroke="#9A3412" strokeWidth="3" />
            <rect x="40" y="26" width="7" height="7" fill="#0F172A" />
          </g>
        </g>
      )}

      {/* 6. CRAFT PIXEL: Pond Bottle Terrarium */}
      {tid === 'craft_pond_bottle_terrarium' && (
        <g>
          {/* Large Cork-Stoppered Apothecary Terrarium Bottle */}
          <g transform="translate(465, 108)">
            <rect x="130" y="0" width="90" height="46" rx="8" fill="#B45309" stroke="#78350F" strokeWidth="4" />
            <rect x="115" y="42" width="120" height="24" rx="8" fill="rgba(255,255,255,0.65)" />
            <rect
              x="25"
              y="64"
              width="300"
              height="395"
              rx="110"
              fill={pondVariant === 'pastel' ? '#E0F2FE' : '#ECFDF5'}
              stroke="#FFFFFF"
              strokeWidth="8"
            />
            {/* Layered Soil/Moss inside bottle */}
            <path
              d="M32 340 Q175 295 318 340 V385 C318 425 275 454 175 454 C75 454 32 425 32 385 Z"
              fill={pondVariant === 'pastel' ? '#38BDF8' : '#10B981'}
            />
            <ellipse cx="140" cy="285" rx="34" ry="52" fill={pondVariant === 'pastel' ? '#F472B6' : '#059669'} />
            <ellipse cx="215" cy="295" rx="28" ry="44" fill={pondVariant === 'pastel' ? '#FDE047' : '#34D399'} />
            <circle cx="110" cy="185" r="10" fill="none" stroke="#FFFFFF" strokeWidth="3" />
            <circle cx="240" cy="165" r="7" fill="none" stroke="#FFFFFF" strokeWidth="2.5" />
          </g>
        </g>
      )}

      {/* 7. FRUTIGER AERO: 2000s Glossy Aqua Globe */}
      {tid === 'aero_aqua_globe_3d' && (
        <g>
          <path d="M0 540 Q320 400 660 490 T1280 450 V680 H0Z" fill="#4ADE80" opacity="0.88" />
          <path d="M0 590 Q420 510 860 565 T1280 535 V680 H0Z" fill="#16A34A" opacity="0.85" />
          <ellipse cx="640" cy="545" rx="185" ry="26" fill="rgba(2,132,199,0.28)" />
          <circle cx="640" cy="325" r="192" fill={`url(#${g}-aqua)`} stroke="#FFFFFF" strokeWidth="6" />
          <ellipse cx="580" cy="235" rx="76" ry="34" transform="rotate(-18 580 235)" fill="#FFFFFF" opacity="0.72" />
          {/* Swimming Goldfish inside Glass Globe */}
          <ellipse cx="635" cy="348" rx="34" ry="18" fill="#F97316" />
          <polygon points="665,348 696,330 696,366" fill="#FB923C" />
          <circle cx="614" cy="343" r="4" fill="#1E293B" />
          <circle cx="555" cy="295" r="10" fill="none" stroke="#FFFFFF" strokeWidth="2.5" opacity="0.85" />
          <circle cx="705" cy="265" r="7" fill="none" stroke="#FFFFFF" strokeWidth="2.5" opacity="0.75" />
        </g>
      )}

      {/* 8. FRUTIGER AERO / SCENIC: Winter Christmas Market Loft */}
      {tid === 'scenic_market_loft_christmas' && (
        <g>
          {/* Glowing Snowy Market Window + Warm Timber Loft Hearth */}
          <rect x="440" y="96" width="400" height="270" rx="16" fill="#0F172A" stroke="#78350F" strokeWidth="12" />
          <circle cx="520" cy="175" r="24" fill="#FEF08A" opacity="0.88" />
          <polygon points="600,360 660,210 720,360" fill="#15803D" />
          <polygon points="695,360 740,240 785,360" fill="#166534" />
          <line x1="640" y1="96" x2="640" y2="366" stroke="#78350F" strokeWidth="8" />
          <line x1="440" y1="230" x2="840" y2="230" stroke="#78350F" strokeWidth="8" />
          {/* Warm Glowing Hearth Fireplace */}
          <rect x="495" y="425" width="290" height="175" rx="14" fill="#451A03" stroke="#9A3412" strokeWidth="6" />
          <path d="M585 595 Q640 465 695 595 Z" fill="#F97316" />
          <path d="M608 595 Q640 505 672 595 Z" fill="#FDE047" />
        </g>
      )}

      {/* 9. FRUTIGER AERO / SCENIC: Fine Art Impasto Oil Gallery */}
      {tid === 'scenic_impasto_winter_valley' && (
        <g>
          <rect x="375" y="102" width="530" height="395" rx="8" fill="#B45309" stroke="#78350F" strokeWidth="12" />
          <rect
            x="402"
            y="128"
            width="476"
            height="343"
            fill={impastoVariant === 'valley' ? '#FDE68A' : '#E2E8F0'}
          />
          {impastoVariant === 'valley' ? (
            <>
              <circle cx="725" cy="215" r="44" fill="#F97316" />
              <path d="M402 415 L560 265 L695 385 L878 245 V471 H402Z" fill="#0F766E" />
            </>
          ) : (
            <>
              <circle cx="725" cy="205" r="38" fill="#FFFBEB" />
              <polygon points="480,471 575,265 670,471" fill="#1E293B" />
              <polygon points="620,471 710,295 800,471" fill="#334155" />
            </>
          )}
          {/* Brushed Brass Gallery Picture Light */}
          <rect x="575" y="72" width="130" height="16" rx="6" fill="#D97706" />
        </g>
      )}

      {/* 10. BENTO CLEAN: Poodle Meadow Collage */}
      {tid === 'bento_poodle_meadow_collage' && (
        <g>
          <rect width="1280" height="650" fill={`url(#${g}-swiss)`} />
          <g transform="translate(380, 128)">
            <rect x="0" y="0" width="520" height="235" rx="34" fill="#FDF8F4" stroke="#D99B8C" strokeWidth="4" />
            <path d="M12 185 Q140 120 265 162 T508 145 V225 H12Z" fill="#84A98C" opacity="0.65" />
            <circle cx="145" cy="145" r="14" fill="#F472B6" />
            <circle cx="375" cy="135" r="16" fill="#FB7185" />
            {/* Cozy Cream Toy Poodle */}
            <circle cx="260" cy="128" r="36" fill="#F5E6D8" stroke="#D99B8C" strokeWidth="3" />
            <circle cx="226" cy="124" r="14" fill="#E8CFC0" />
            <circle cx="294" cy="124" r="14" fill="#E8CFC0" />
            <circle cx="248" cy="124" r="3.5" fill="#3B2B25" />
            <circle cx="272" cy="124" r="3.5" fill="#3B2B25" />
          </g>
          <rect x="430" y="395" width="420" height="150" rx="30" fill="#FFFDF9" stroke="#D99B8C" strokeWidth="3" />
        </g>
      )}

      {/* 11. BENTO CLEAN: Minimal Neutral That Girl Studio */}
      {tid === 'bento_that_girl_neutral' && (
        <g>
          <rect width="1280" height="650" fill={`url(#${g}-swiss)`} />
          {/* Travertine Recessed Arch Niche + Ceramic Arch Lamp */}
          <rect x="445" y="95" width="390" height="450" rx="195" fill="#EFE6DA" stroke="#D6C6B4" strokeWidth="6" />
          <path d="M565 495 C565 375 715 375 715 495" fill="none" stroke="#C8B6A2" strokeWidth="18" strokeLinecap="round" />
          <circle cx="640" cy="245" r="64" fill="#FFFDF9" opacity="0.88" />
        </g>
      )}

      {/* 44px Grounding Desk Ledge */}
      <rect x="0" y="646" width="1280" height="74" fill={`url(#${g}-desk)`} />
      <line x1="0" y1="646" x2="1280" y2="646" stroke={theme.accentHex} strokeWidth="4" opacity="0.72" />
    </svg>
  );
};

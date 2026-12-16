import React from 'react';
import type { ThemeDef } from './themeCatalog';

function hex(n: number): string {
  return `#${n.toString(16).padStart(6, '0')}`;
}

type Centerpiece = 'snow_window' | 'lamp' | 'round_window' | 'speakers' | 'beach' | 'greenhouse' | 'cafe' | 'neon' | 'cork' | 'window';

function pickCenterpiece(theme: ThemeDef): Centerpiece {
  const id = theme.id;
  const scene = theme.sceneType as string;
  if (id.includes('natal') || id.includes('christmas') || scene === 'craft_christmas_cork') return 'snow_window';
  if (id.includes('lamp') || id.includes('forest') || id.includes('gitar') || id.includes('study_lamp')) return 'lamp';
  if (id.includes('sakura')) return 'round_window';
  if (id.includes('speaker') || scene === 'craft_music_studio') return 'speakers';
  if (id.includes('pantai') || scene === 'onsen') return 'beach';
  if (scene === 'greenhouse' || scene === 'zen_garden' || id.includes('matcha') || id.includes('lotus')) return 'greenhouse';
  if (scene === 'cafe' || scene === 'bakery' || id.includes('kafe') || id.includes('boba')) return 'cafe';
  if (
    scene === 'pixel_lofi' ||
    scene === 'ramen_bar' ||
    scene === 'tamagotchi' ||
    scene === 'minimal_crt_dark' ||
    scene === 'craft_gamer_neon' ||
    id.includes('crt') ||
    id.includes('y2k')
  )
    return 'neon';
  if (id.includes('gabus') || id.includes('cork') || scene.includes('cork') || scene.includes('gallery')) return 'cork';
  return 'window';
}

/**
 * Miniature 16:9 desktop preview: backdrop + architectural centerpiece + the real
 * productivity cards (calendar, progress, to-do, pomodoro) + polaroids + desk ledge.
 */
export const ThemeDesktopMiniPreview: React.FC<{ theme: ThemeDef; compact?: boolean }> = ({
  theme,
  compact = false,
}) => {
  const p = theme.dayPalette;
  const dark = p.isDark;
  const top = hex(p.skyTop);
  const bottom = hex(p.skyBottom);
  const far = hex(p.farLayer);
  const mid = hex(p.midLayer);
  const desk = hex(p.deskColor);
  const trim = hex(p.deskTrim);
  const accent = theme.accentHex;
  const card = dark ? 'rgba(20,24,34,0.88)' : 'rgba(255,253,248,0.92)';
  const ink = dark ? 'rgba(248,250,252,0.75)' : 'rgba(36,30,27,0.55)';
  const cp = pickCenterpiece(theme);

  return (
    <svg
      viewBox="0 0 160 90"
      preserveAspectRatio="xMidYMid slice"
      className="w-full h-full block"
      role="img"
      aria-label={`Pratinjau desktop ${theme.name}`}
    >
      <defs>
        <linearGradient id={`bg-${theme.id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={top} />
          <stop offset="1" stopColor={bottom} />
        </linearGradient>
      </defs>
      <rect width="160" height="90" fill={`url(#bg-${theme.id})`} />
      {/* Far & mid hills */}
      <path d="M0 62 Q40 46 80 58 T160 54 L160 90 L0 90Z" fill={far} opacity="0.9" />
      <path d="M0 68 Q50 56 100 66 T160 62 L160 90 L0 90Z" fill={mid} />

      {dark && (
        <g fill="#fff" opacity="0.7">
          {[[18, 10], [44, 18], [70, 8], [96, 14], [122, 7], [142, 20], [30, 28], [112, 30]].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="0.7" />
          ))}
        </g>
      )}

      {/* Centerpiece */}
      {cp === 'snow_window' && (
        <g>
          <rect x="62" y="12" width="36" height="38" rx="2" fill="#FFFDF8" />
          <rect x="65" y="15" width="30" height="32" fill="#16355F" />
          <path d="M65 42 Q80 37 95 42 L95 47 L65 47Z" fill="#F1F5F9" />
          <rect x="79" y="15" width="2" height="32" fill="#FFFDF8" />
          <rect x="65" y="30" width="30" height="2" fill="#FFFDF8" />
          <circle cx="71" cy="21" r="2" fill="#FEF08A" />
          <polygon points="108,60 114,46 120,60" fill="#2D6A4F" />
          <polygon points="110,52 114,42 118,52" fill="#40916C" />
          {[10, 28, 46, 64, 82, 100, 118, 136, 150].map((x, i) => (
            <circle key={i} cx={x} cy="4" r="1.3" fill={i % 2 ? '#FB7185' : '#FDE047'} />
          ))}
        </g>
      )}
      {cp === 'lamp' && (
        <g>
          <polygon points="86,26 62,68 112,68" fill="#FDE68A" opacity="0.22" />
          <line x1="104" y1="68" x2="102" y2="40" stroke="#94A3B8" strokeWidth="1.4" />
          <line x1="102" y1="40" x2="88" y2="28" stroke="#CBD5E1" strokeWidth="1.2" />
          <path d="M80 28 L94 24 L92 33 L82 32Z" fill="#1E293B" />
          <ellipse cx="87" cy="32" rx="4" ry="1.3" fill="#FDE68A" />
          <rect x="50" y="58" width="9" height="10" rx="1.5" fill="#B46A4D" />
          <path d="M54 58 Q48 48 42 46 Q50 44 55 52Z" fill="#2D6A4F" />
        </g>
      )}
      {cp === 'round_window' && (
        <g>
          <circle cx="80" cy="30" r="20" fill="#FFF1F5" stroke="#9C6E49" strokeWidth="2.4" />
          <path d="M62 38 Q78 26 98 30" stroke="#5C3D2E" strokeWidth="1.6" fill="none" />
          {[[72, 29], [82, 25], [91, 30], [67, 34]].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="4" fill={i % 2 ? '#FF9EBB' : '#FFC2D1'} />
          ))}
        </g>
      )}
      {cp === 'speakers' && (
        <g>
          <rect x="52" y="24" width="56" height="2.5" fill="#7B4B2A" />
          <rect x="60" y="14" width="8" height="10" fill="#E76F51" />
          <circle cx="82" cy="19" r="5" fill="#231F20" stroke="#E9A825" strokeWidth="1" />
          <rect x="92" y="16" width="5" height="8" fill="#2A9D8F" />
          <rect x="48" y="46" width="12" height="20" rx="2" fill="#27272A" />
          <circle cx="54" cy="58" r="3.4" fill="#18181B" stroke="#A1A1AA" strokeWidth="0.6" />
          <rect x="100" y="46" width="12" height="20" rx="2" fill="#27272A" />
          <circle cx="106" cy="58" r="3.4" fill="#18181B" stroke="#A1A1AA" strokeWidth="0.6" />
        </g>
      )}
      {cp === 'beach' && (
        <g>
          <path d="M62 50 V26 Q62 12 80 12 Q98 12 98 26 V50Z" fill="#BAE6FD" stroke="#fff" strokeWidth="2.4" />
          <path d="M64 40 H96 V48 H64Z" fill="#0284C7" opacity="0.7" />
          <rect x="64" y="44" width="32" height="4" fill="#FDE68A" />
          <circle cx="88" cy="22" r="3.4" fill="#FDE047" />
        </g>
      )}
      {cp === 'greenhouse' && (
        <g>
          <path d="M56 52 V28 Q56 12 80 12 Q104 12 104 28 V52Z" fill="#E6F4EA" opacity="0.8" stroke="#fff" strokeWidth="1.6" />
          <line x1="80" y1="12" x2="80" y2="52" stroke="#fff" strokeWidth="1.2" />
          <line x1="56" y1="32" x2="104" y2="32" stroke="#fff" strokeWidth="1.2" />
          <circle cx="94" cy="22" r="4" fill="#FDE047" />
          <path d="M60 52 Q80 38 100 52Z" fill="#74C69D" />
        </g>
      )}
      {cp === 'cafe' && (
        <g>
          {[58, 80, 102].map((x, i) => (
            <g key={i}>
              <line x1={x} y1="0" x2={x} y2={14 + (i % 2) * 4} stroke="#A8A29E" strokeWidth="0.6" />
              <circle cx={x} cy={16 + (i % 2) * 4} r="3" fill="#FDE047" />
            </g>
          ))}
          <rect x="54" y="34" width="52" height="2.5" fill="#8C5C3D" />
          <rect x="60" y="26" width="7" height="8" rx="1" fill="#F9A8D4" />
          <rect x="74" y="24" width="9" height="10" rx="1" fill="#FCD9A8" />
          <rect x="90" y="27" width="8" height="7" rx="1" fill="#BBF7D0" />
        </g>
      )}
      {cp === 'neon' && (
        <g>
          <rect x="58" y="14" width="44" height="30" rx="3" fill="#0B1020" stroke={accent} strokeWidth="1.6" />
          {[20, 26, 32, 38].map((y) => (
            <line key={y} x1="61" y1={y} x2="99" y2={y} stroke={accent} strokeWidth="0.4" opacity="0.5" />
          ))}
          <text x="80" y="32" textAnchor="middle" fontSize="9" fontFamily="monospace" fill={accent}>
            25:00
          </text>
          <rect x="72" y="44" width="16" height="3" fill="#1F2937" />
        </g>
      )}
      {cp === 'cork' && (
        <g>
          <rect x="52" y="10" width="56" height="42" rx="2" fill="#C79A63" stroke="#8C6239" strokeWidth="1.6" />
          <path d="M54 16 Q80 24 106 16" stroke="#8C6239" strokeWidth="0.8" strokeDasharray="2 1.4" fill="none" />
          <rect x="60" y="20" width="14" height="16" fill="#fff" transform="rotate(-4 67 28)" />
          <rect x="84" y="21" width="14" height="16" fill="#fff" transform="rotate(4 91 29)" />
          <rect x="62" y="22" width="10" height="9" fill="#9DB4C0" transform="rotate(-4 67 28)" />
          <rect x="86" y="23" width="10" height="9" fill="#E5B7A0" transform="rotate(4 91 29)" />
        </g>
      )}
      {cp === 'window' && (
        <g>
          <rect x="62" y="14" width="36" height="34" rx="3" fill="#fff" opacity="0.92" />
          <rect x="65" y="17" width="30" height="28" rx="1.5" fill={top} />
          <line x1="80" y1="17" x2="80" y2="45" stroke="#fff" strokeWidth="1.4" />
          <line x1="65" y1="31" x2="95" y2="31" stroke="#fff" strokeWidth="1.4" />
          <circle cx="88" cy="24" r="3" fill="#FDE047" opacity="0.9" />
        </g>
      )}

      {/* Productivity cards */}
      <g>
        {/* Calendar (top-left) */}
        <rect x="4" y="6" width="38" height="34" rx="3" fill={card} />
        <rect x="7" y="9" width="14" height="2.4" rx="1" fill={accent} />
        {Array.from({ length: 20 }).map((_, i) => (
          <circle
            key={i}
            cx={9 + (i % 7) * 5}
            cy={16 + Math.floor(i / 7) * 5}
            r="1"
            fill={i === 9 ? accent : ink}
            opacity={i === 9 ? 1 : 0.6}
          />
        ))}
        <rect x="7" y="33" width="28" height="2" rx="1" fill={ink} opacity="0.4" />

        {/* Progress & journal (bottom-left) */}
        <rect x="4" y="43" width="38" height="20" rx="3" fill={card} />
        {[0, 1, 2].map((i) => (
          <rect key={i} x={7 + i * 11} y="46" width="9" height="7" rx="2" fill={accent} opacity="0.25" />
        ))}
        <rect x="7" y="56" width="32" height="5" rx="2" fill={accent} />

        {/* To-do (top-right) */}
        <rect x="118" y="6" width="38" height="34" rx="3" fill={card} />
        <rect x="122" y="9" width="16" height="2.4" rx="1" fill={accent} />
        {[0, 1, 2].map((i) => (
          <g key={i}>
            <circle cx="123" cy={18 + i * 7} r="1.8" fill="none" stroke={accent} strokeWidth="0.8" />
            <rect x="128" y={17 + i * 7} width={22 - i * 3} height="2" rx="1" fill={ink} opacity="0.55" />
          </g>
        ))}

        {/* Pomodoro (bottom-right) */}
        <rect x="118" y="43" width="38" height="20" rx="3" fill={card} />
        <rect x="122" y="46" width="14" height="2.2" rx="1" fill={accent} />
        <rect x="122" y="51" width="30" height="8" rx="2" fill={ink} opacity="0.14" />
        <text x="126" y="57.4" fontSize="5.4" fontFamily="monospace" fill={ink}>
          25:00
        </text>
        <circle cx="147" cy="55" r="2.6" fill={accent} />
      </g>

      {/* Polaroids */}
      {!compact && (
        <g>
          <g transform="rotate(-5 56 70)">
            <rect x="48" y="62" width="16" height="17" fill="#fff" />
            <rect x="50" y="64" width="12" height="10" fill="#B8C4CE" />
          </g>
          <g transform="rotate(4 100 70)">
            <rect x="92" y="62" width="16" height="17" fill="#fff" />
            <rect x="94" y="64" width="12" height="10" fill="#E8C4B0" />
          </g>
        </g>
      )}

      {/* Desk ledge + pet */}
      <rect x="0" y="80" width="160" height="10" fill={desk} />
      <rect x="0" y="80" width="160" height="1.4" fill={trim} />
      <rect x="76" y="75" width="5" height="5" rx="1" fill="#F59E0B" />
    </svg>
  );
};

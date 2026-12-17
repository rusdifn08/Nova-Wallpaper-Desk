import React from 'react';
import type { ThemeDef } from './themeCatalog';
import { AnimeHeroScenesSvg, WEBP_ANIME_THEME_IDS } from './anime/AnimeHeroScenesSvg';
import { KawaiiRoomIllustration } from './v7/KawaiiRoomIllustrations';
import { V7StudioRoomIllustration } from './v7/V7StudioRoomIllustrations';

function hex(n: number): string {
  return `#${n.toString(16).padStart(6, '0')}`;
}

type Centerpiece =
  | 'snow_window'
  | 'newyear'
  | 'retro70'
  | 'pennant'
  | 'alpine'
  | 'vintage_library'
  | 'guitar_studio'
  | 'pegboard'
  | 'lamp'
  | 'round_window'
  | 'speakers'
  | 'beach'
  | 'greenhouse'
  | 'cafe'
  | 'neon'
  | 'smiley_crt'
  | 'cork'
  | 'coquette'
  | 'window'
  | 'anime_shrine'
  | 'anime_porthole'
  | 'anime_system'
  | 'anime_comet'
  | 'anime_bathhouse'
  | 'anime_island'
  | 'v7_pegboard'
  | 'v7_pegdesk_3d'
  | 'v7_kawaii'
  | 'v7_shelf'
  | 'v7_felt'
  | 'v7_pixel_pond'
  | 'v7_aqua_globe'
  | 'v7_bento';

function pickCenterpiece(theme: ThemeDef): Centerpiece {
  const id = theme.id;
  if (theme.category === 'pegboard_wall') return 'v7_pegboard';
  if (theme.category === 'pegboard_3d_desk') return 'v7_pegdesk_3d';
  if (theme.category === 'kawaii_pastel') return 'v7_kawaii';
  if (theme.category === 'modular_shelf') return 'v7_shelf';
  if (id === 'craft_handmade_felt_world') return 'v7_felt';
  if (id === 'craft_ducky_frog_pixel_pond') return 'v7_pixel_pond';
  if (id === 'aero_aqua_globe_3d' || theme.category === 'aero_scenic') return 'v7_aqua_globe';
  if (theme.category === 'editorial_bento') return 'v7_bento';
  if (id === 'anime_konoha_sunset' || id === 'anime_wisteria_taisho' || id === 'anime_soul_moonlight')
    return 'anime_shrine';
  if (id === 'anime_grand_line_cabin') return 'anime_porthole';
  if (id === 'anime_monarch_system' || id === 'anime_jujutsu_domain') return 'anime_system';
  if (id === 'anime_twilight_comet' || id === 'anime_frieren_meadow' || id === 'anime_silver_moon')
    return 'anime_comet';
  if (id === 'anime_spirit_bathhouse' || id === 'anime_hunter_diner') return 'anime_bathhouse';
  if (id === 'anime_kame_island' || id === 'anime_whale_island' || id === 'anime_pallet_lab')
    return 'anime_island';
  if (id === 'anime_neon_edgerunner' || id === 'anime_midnight_desk') return 'neon';
  if (id === 'anime_starry_guitar') return 'guitar_studio';
  if (id === 'anime_alchemy_library') return 'vintage_library';
  if (id === 'anime_bebop_lounge') return 'speakers';
  const scene = theme.sceneType as string;
  if (id === 'tahun_baru' || scene === 'craft_new_year') return 'newyear';
  if (id === 'retro_70an' || scene === 'craft_retro_70s') return 'retro70';
  if (id === 'study_pennant_party' || id === 'blueberry_milk_memo' || scene === 'stationery_pennant') return 'pennant';
  if (id === 'kabin_gunung' || scene === 'craft_alpine_cabin') return 'alpine';
  if (id === 'perpustakaan_vintage' || id === 'witch_potion_library' || scene === 'witch_library') return 'vintage_library';
  if (id === 'studio_gitar_gelap' || id === 'studio_musik' || scene === 'craft_music_studio') return 'guitar_studio';
  if (id === 'pegboard_kuning' || id === 'retro_pop_polka' || scene === 'craft_pegboard_yellow') return 'pegboard';
  if (id.includes('natal') || id.includes('christmas') || scene === 'craft_christmas_cork') return 'snow_window';
  if (id === 'dark_study_lamp' || id === 'dark_forest_malam' || scene === 'stationery_dark_forest') return 'lamp';
  if (id.includes('sakura')) return 'round_window';
  if (id === 'studio_speaker_desk') return 'speakers';
  if (id.includes('pantai') || scene === 'onsen') return 'beach';
  if (scene === 'greenhouse' || scene === 'zen_garden' || id.includes('matcha') || id.includes('lotus')) return 'greenhouse';
  if (scene === 'cafe' || scene === 'bakery' || id.includes('kafe')) return 'cafe';
  if (id === 'coquette_pink_scrapbook' || id === 'kamar_boba' || scene === 'stationery_coquette') return 'coquette';
  if (id === 'y2k_smiley_monitor' || id === 'retro_tamagotchi_desk') return 'smiley_crt';
  if (
    scene === 'pixel_lofi' ||
    scene === 'ramen_bar' ||
    scene === 'minimal_crt_dark' ||
    scene === 'craft_gamer_neon' ||
    id.includes('crt')
  )
    return 'neon';
  if (id.includes('gabus') || id.includes('cork') || scene.includes('cork') || scene.includes('gallery')) return 'cork';
  return 'window';
}

/**
 * Miniature 16:9 desktop preview mirroring the 25+ architectural room showcase.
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
  const card = dark ? 'rgba(20,24,34,0.90)' : 'rgba(255,253,248,0.94)';
  const ink = dark ? 'rgba(248,250,252,0.78)' : 'rgba(36,30,27,0.58)';
  const cp = pickCenterpiece(theme);

  // Authentic Anime Theme Cards: render the EXACT character artwork / cel-shaded vector scene
  // matching the full desktop room, with miniature translucent widget overlay cards.
  if (theme.category === 'anime') {
    const hasWebp = WEBP_ANIME_THEME_IDS.has(theme.id);
    return (
      <div
        className="relative w-full h-full overflow-hidden select-none"
        role="img"
        aria-label={`Pratinjau desktop ${theme.name}`}
      >
        {hasWebp ? (
          <img
            src={`/anime-scenes/${theme.id}.webp`}
            alt={theme.name}
            draggable={false}
            loading="lazy"
            className="w-full h-full object-cover object-center block"
          />
        ) : (
          <AnimeHeroScenesSvg theme={theme} compact />
        )}

        <svg
          viewBox="0 0 160 90"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full pointer-events-none"
        >
          {/* Mini translucent widget cards on left & right mirroring the real desktop layout */}
          <rect x="4" y="6" width="34" height="30" rx="3" fill={card} />
          <rect x="7" y="9" width="12" height="2.2" rx="1" fill={accent} />
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => (
            <circle
              key={i}
              cx={8 + (i % 4) * 6.5}
              cy={16 + Math.floor(i / 4) * 5.2}
              r="1"
              fill={i === 5 ? accent : ink}
            />
          ))}
          <rect x="4" y="39" width="34" height="19" rx="3" fill={card} />
          <rect x="7" y="50" width="28" height="4.5" rx="1.5" fill={accent} />

          <rect x="122" y="6" width="34" height="30" rx="3" fill={card} />
          <rect x="125" y="9" width="14" height="2.2" rx="1" fill={accent} />
          {[0, 1, 2].map((i) => (
            <rect key={i} x="126" y={15 + i * 6} width={22 - i * 3} height="2" rx="1" fill={ink} />
          ))}
          <rect x="122" y="39" width="34" height="19" rx="3" fill={card} />
          <circle cx="148" cy="48.5" r="2.6" fill={accent} />

          {/* Coordinated bottom desk bar */}
          <rect x="0" y="81" width="160" height="9" fill={desk} />
          <rect x="0" y="81" width="160" height="1.2" fill={accent} opacity="0.8" />
        </svg>
      </div>
    );
  }

  // Bespoke Kawaii & Pastel Theme Cards: mirror the exact architectural room & distinct card style
  if (theme.category === 'kawaii_pastel') {
    const isRound = theme.id === 'kawaii_bunnerflies_lavender' || theme.id === 'kawaii_sakura_dragon';
    const isGamer = theme.id === 'kawaii_cat_plant_gamer';
    const isPorcelain = theme.id === 'kawaii_blue_cats_plants';
    const cardRx = isRound ? 5.5 : isGamer ? 2.8 : isPorcelain ? 2 : 3.5;

    return (
      <div
        className="relative w-full h-full overflow-hidden select-none"
        role="img"
        aria-label={`Pratinjau desktop ${theme.name}`}
      >
        <KawaiiRoomIllustration theme={theme} compact />

        <svg
          viewBox="0 0 160 90"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full pointer-events-none"
        >
          {[
            { x: 4, y: 6, w: 34, h: 30, kind: 'cal' },
            { x: 4, y: 39, w: 34, h: 19, kind: 'prog' },
            { x: 122, y: 6, w: 34, h: 30, kind: 'todo' },
            { x: 122, y: 39, w: 34, h: 19, kind: 'pomo' },
          ].map((box, idx) => (
            <g key={idx}>
              {isGamer && (
                <rect x={box.x} y={box.y + 1.4} width={box.w} height={box.h} rx={cardRx} fill={accent} opacity="0.65" />
              )}
              <rect
                x={box.x}
                y={box.y}
                width={box.w}
                height={box.h}
                rx={cardRx}
                fill={card}
                stroke={accent}
                strokeWidth={isPorcelain ? 0.6 : 0.85}
                strokeOpacity={0.65}
              />
              {isPorcelain && (
                <rect x={box.x} y={box.y} width={box.w} height="2.2" rx="1" fill="#2563EB" />
              )}
            </g>
          ))}

          {/* Mini card details */}
          <rect x="7" y="10" width="12" height="2.2" rx="1" fill={accent} />
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => (
            <circle
              key={i}
              cx={8 + (i % 4) * 6.5}
              cy={17 + Math.floor(i / 4) * 5.2}
              r="1"
              fill={i === 5 ? accent : ink}
            />
          ))}
          <rect x="7" y="50" width="28" height="4.5" rx="1.5" fill={accent} />

          <rect x="125" y="10" width="14" height="2.2" rx="1" fill={accent} />
          {[0, 1, 2].map((i) => (
            <rect key={i} x="126" y={16 + i * 6} width={22 - i * 3} height="2" rx="1" fill={ink} />
          ))}
          <circle cx="148" cy="48.5" r="2.6" fill={accent} />

          {/* Coordinated bottom desk bar */}
          <rect x="0" y="81" width="160" height="9" fill={desk} />
          <rect x="0" y="81" width="160" height="1.2" fill={accent} opacity="0.8" />
        </svg>
      </div>
    );
  }

  // Bespoke Academia, Craft Pixel, Frutiger Aero & Bento Clean Theme Cards
  if (
    theme.category === 'modular_shelf' ||
    theme.category === 'craft_pixel' ||
    theme.category === 'aero_scenic' ||
    theme.category === 'editorial_bento'
  ) {
    const isPixelPond = theme.id === 'craft_ducky_frog_pixel_pond';
    const isBento = theme.category === 'editorial_bento';
    const isDarkWalnut = theme.id === 'shelf_dark_academia_nook';
    const cardRx = isBento ? 5.5 : isPixelPond ? 1.5 : 3;

    return (
      <div
        className="relative w-full h-full overflow-hidden select-none"
        role="img"
        aria-label={`Pratinjau desktop ${theme.name}`}
      >
        <V7StudioRoomIllustration theme={theme} compact />

        <svg
          viewBox="0 0 160 90"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full pointer-events-none"
        >
          {[
            { x: 4, y: 6, w: 34, h: 30 },
            { x: 4, y: 39, w: 34, h: 19 },
            { x: 122, y: 6, w: 34, h: 30 },
            { x: 122, y: 39, w: 34, h: 19 },
          ].map((box, idx) => (
            <g key={idx}>
              {isPixelPond && (
                <rect x={box.x + 1.2} y={box.y + 1.2} width={box.w} height={box.h} rx={cardRx} fill="#166534" opacity="0.7" />
              )}
              <rect
                x={box.x}
                y={box.y}
                width={box.w}
                height={box.h}
                rx={cardRx}
                fill={isDarkWalnut ? 'rgba(34,22,17,0.94)' : card}
                stroke={accent}
                strokeWidth={isPixelPond ? 0.9 : 0.7}
                strokeOpacity={0.72}
              />
            </g>
          ))}
          <rect x="7" y="10" width="12" height="2.2" rx="1" fill={accent} />
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => (
            <circle key={i} cx={8 + (i % 4) * 6.5} cy={17 + Math.floor(i / 4) * 5.2} r="1" fill={i === 5 ? accent : ink} />
          ))}
          <rect x="7" y="50" width="28" height="4.5" rx="1.5" fill={accent} />
          <rect x="125" y="10" width="14" height="2.2" rx="1" fill={accent} />
          {[0, 1, 2].map((i) => (
            <rect key={i} x="126" y={16 + i * 6} width={22 - i * 3} height="2" rx="1" fill={ink} />
          ))}
          <circle cx="148" cy="48.5" r="2.6" fill={accent} />
          <rect x="0" y="81" width="160" height="9" fill={desk} />
          <rect x="0" y="81" width="160" height="1.2" fill={accent} opacity="0.8" />
        </svg>
      </div>
    );
  }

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
      {cp !== 'v7_pegboard' && cp !== 'v7_pegdesk_3d' && cp !== 'v7_bento' && (
        <>
          <path d="M0 62 Q40 46 80 58 T160 54 L160 90 L0 90Z" fill={far} opacity="0.88" />
          <path d="M0 68 Q50 56 100 66 T160 62 L160 90 L0 90Z" fill={mid} />
        </>
      )}

      {dark && (
        <g fill="#fff" opacity="0.65">
          {[[18, 10], [44, 18], [70, 8], [96, 14], [122, 7], [142, 20]].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="0.7" />
          ))}
        </g>
      )}

      {cp === 'v7_pegboard' && (
        <g>
          {theme.pegPattern === 'dot_grid'
            ? [32, 48, 64, 80, 96, 112, 128].map((x) =>
                [16, 30, 44].map((y) => (
                  <circle key={`${x}-${y}`} cx={x} cy={y} r="1.4" fill={dark ? '#0B0C0E' : 'rgba(92,58,28,0.42)'} />
                )),
              )
            : [32, 48, 64, 80, 96, 112, 128].map((x) =>
                [14, 28, 42].map((y) => (
                  <rect key={`${x}-${y}`} x={x - 0.8} y={y} width="1.6" height="5" rx="0.8" fill={dark ? '#0B0C0E' : 'rgba(15,23,42,0.28)'} />
                )),
              )}
          {theme.id === 'peg_skadis_matte_black' && (
            <rect x="44" y="6" width="72" height="3" rx="1.5" fill={accent} opacity="0.9" />
          )}
          {theme.id === 'peg_nordic_white_studio' && (
            <rect x="52" y="18" width="56" height="3" rx="1" fill="#D4A97D" />
          )}
          {theme.id === 'peg_birch_workshop' && (
            <rect x="54" y="16" width="52" height="22" rx="2" fill="none" stroke="#0D9488" strokeWidth="0.6" strokeDasharray="3 2" />
          )}
          <rect x="64" y="24" width="32" height="24" rx="3" fill={card} stroke={accent} strokeWidth="1" />
        </g>
      )}
      {cp === 'v7_pegdesk_3d' && (
        <g>
          {/* Distinct acoustic slats on walnut / oak 3D desk themes */}
          {(theme.id === 'pegdesk_black_walnut_3d' || theme.id === 'pegdesk_white_oak_minimal') && (
            <g opacity="0.85">
              {[2, 6, 10, 148, 152, 156].map((x) => (
                <rect
                  key={x}
                  x={x}
                  y="0"
                  width="2"
                  height="64"
                  fill={theme.id === 'pegdesk_black_walnut_3d' ? '#432818' : '#C89D6C'}
                />
              ))}
            </g>
          )}
          {/* Neon gamer wall glow */}
          {theme.id === 'pegdesk_gamer_modular_rgb' && (
            <rect x="34" y="8" width="92" height="44" rx="6" fill="none" stroke="#38BDF8" strokeWidth="1.2" opacity="0.7" />
          )}
          {/* Overhead shelf + retro TV on Cozy Dotgrid Retro */}
          {theme.id === 'pegdesk_cozy_dotgrid_retro' && (
            <g>
              <rect x="50" y="12" width="60" height="3.5" rx="1" fill="#8C5828" />
              <rect x="72" y="18" width="16" height="12" rx="2" fill="#1E293B" stroke="#E07A5F" strokeWidth="0.9" />
            </g>
          )}
          {[38, 54, 70, 86, 102, 118].map((x) =>
            [16, 30, 44].map((y) => (
              <rect key={`${x}-${y}`} x={x} y={y} width="2" height="6" rx="1" fill={dark ? '#0B0C0E' : 'rgba(0,0,0,0.3)'} />
            )),
          )}
          <rect x="0" y="64" width="160" height="26" fill={desk} />
          {/* C-Clamps on Clamp Desk Stand */}
          {theme.id === 'pegdesk_clamp_figurine_stand' && (
            <>
              <rect x="50" y="59" width="5" height="6" rx="1" fill="#3F3F46" />
              <rect x="105" y="59" width="5" height="6" rx="1" fill="#3F3F46" />
            </>
          )}
          <rect x="60" y="54" width="18" height="12" rx="2" fill="#171920" stroke="#fff" strokeWidth="0.5" />
          <rect x="86" y="54" width="14" height="12" rx="2" fill={accent} />
        </g>
      )}
      {cp === 'v7_kawaii' && (
        <g>
          <circle cx="80" cy="40" r="16" fill="#FFFFFF" opacity="0.88" />
          <ellipse cx="73" cy="24" rx="4" ry="9" fill="#FFF1F2" stroke="#F472B6" strokeWidth="0.9" />
          <ellipse cx="87" cy="24" rx="4" ry="9" fill="#FFF1F2" stroke="#F472B6" strokeWidth="0.9" />
          <circle cx="48" cy="26" r="2.2" fill="#FDE047" />
          <circle cx="114" cy="28" r="2.2" fill="#F472B6" />
        </g>
      )}
      {cp === 'v7_shelf' && (
        <g>
          <rect x="44" y="14" width="72" height="54" rx="2" fill="#A47148" stroke="#5C3D28" strokeWidth="1.5" />
          <rect x="48" y="18" width="20" height="20" fill="#F5EBE0" />
          <rect x="70" y="18" width="20" height="20" fill="#F5EBE0" />
          <rect x="92" y="18" width="20" height="20" fill="#F5EBE0" />
          <circle cx="58" cy="30" r="4" fill="#2D6A4F" />
        </g>
      )}
      {cp === 'v7_felt' && (
        <g>
          <rect x="58" y="28" width="44" height="30" rx="4" fill="#FDE68A" stroke="#92400E" strokeWidth="1.2" strokeDasharray="3 2" />
          <polygon points="54,30 80,14 106,30" fill="#E11D48" stroke="#FFFBEB" strokeWidth="1.2" strokeDasharray="3 2" />
        </g>
      )}
      {cp === 'v7_pixel_pond' && (
        <g>
          <rect x="44" y="18" width="72" height="46" rx="4" fill="#38BDF8" stroke="#F59E0B" strokeWidth="3" />
          <rect x="56" y="34" width="16" height="10" rx="2" fill="#16A34A" />
          <rect x="86" y="38" width="18" height="10" rx="2" fill="#22C55E" />
          <rect x="90" y="32" width="10" height="7" rx="1.5" fill="#FACC15" />
        </g>
      )}
      {cp === 'v7_aqua_globe' && (
        <g>
          <circle cx="80" cy="40" r="22" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="1.8" opacity="0.9" />
          <ellipse cx="73" cy="30" rx="8" ry="4" fill="#FFFFFF" opacity="0.7" />
          <ellipse cx="82" cy="44" rx="5" ry="3" fill="#F97316" />
        </g>
      )}
      {cp === 'v7_bento' && (
        <g>
          <rect x="42" y="14" width="36" height="24" rx="4" fill="#D1FAE5" stroke="#FFFDF9" strokeWidth="1" />
          <rect x="82" y="14" width="36" height="24" rx="4" fill="#FCE7F3" stroke="#FFFDF9" strokeWidth="1" />
          <rect x="42" y="42" width="76" height="20" rx="4" fill={card} stroke={accent} strokeWidth="0.8" />
        </g>
      )}
      {cp === 'anime_shrine' && (
        <g>
          <circle cx="80" cy="30" r="14" fill="#FDE68A" opacity="0.82" />
          <rect x="52" y="34" width="56" height="4" rx="1.5" fill="#991B1B" />
          <rect x="58" y="42" width="44" height="3" rx="1" fill="#B91C1C" />
          <rect x="62" y="38" width="4" height="30" fill="#7F1D1D" />
          <rect x="94" y="38" width="4" height="30" fill="#7F1D1D" />
          <ellipse cx="118" cy="34" rx="4" ry="5.5" fill={accent} />
        </g>
      )}
      {cp === 'anime_porthole' && (
        <g>
          <circle cx="80" cy="38" r="22" fill="#B45309" stroke="#78350F" strokeWidth="3" />
          <circle cx="80" cy="38" r="18" fill="#BAE6FD" />
          <path d="M62 42 Q71 38 80 42 T98 41 V56 H62 Z" fill="#0284C7" />
        </g>
      )}
      {cp === 'anime_system' && (
        <g>
          <rect x="44" y="18" width="72" height="42" rx="4" fill="rgba(10,16,32,0.85)" stroke={accent} strokeWidth="1.3" />
          <text x="80" y="39" textAnchor="middle" fontSize="8" fontFamily="monospace" fontWeight="bold" fill="#60A5FA">
            [SYSTEM]
          </text>
          <circle cx="80" cy="48" r="5" fill="none" stroke="#38BDF8" strokeWidth="0.9" opacity="0.8" />
        </g>
      )}
      {cp === 'anime_comet' && (
        <g>
          <path d="M48 16 Q78 26 112 36" stroke="#FDE047" strokeWidth="2.2" strokeLinecap="round" fill="none" />
          <circle cx="112" cy="36" r="2.8" fill="#FEF08A" />
          <path d="M36 62 L66 40 L84 52 L104 38 L126 62Z" fill="#4C1D95" opacity="0.7" />
        </g>
      )}
      {cp === 'anime_bathhouse' && (
        <g>
          <rect x="54" y="20" width="52" height="36" rx="3" fill="#7C2D12" />
          <path d="M48 22 L80 12 L112 22Z" fill="#991B1B" />
          <rect x="62" y="28" width="12" height="16" rx="1.5" fill="#FDE68A" />
          <rect x="86" y="28" width="12" height="16" rx="1.5" fill="#FDE68A" />
          <rect x="34" y="56" width="92" height="3" fill="#B91C1C" />
        </g>
      )}
      {cp === 'anime_island' && (
        <g>
          <ellipse cx="80" cy="60" rx="44" ry="8" fill="#FDE68A" />
          <rect x="64" y="38" width="32" height="20" rx="2" fill="#FFF7ED" />
          <path d="M60 40 Q80 26 100 40Z" fill={accent} />
          <circle cx="48" cy="54" r="3" fill="#F59E0B" />
        </g>
      )}
      {cp === 'pegboard' && (
        <g>
          <rect x="46" y="8" width="68" height="58" rx="3" fill="#E69F22" opacity="0.35" stroke="#B87D3B" strokeWidth="0.8" />
          <rect x="58" y="28" width="44" height="3" fill="#8C5828" />
          <circle cx="90" cy="22" r="4" fill="#2D6A4F" />
          <rect x="64" y="18" width="8" height="10" rx="1.5" fill="#D94848" />
        </g>
      )}
      {cp === 'snow_window' && (
        <g>
          <rect x="62" y="12" width="36" height="38" rx="2" fill="#FFFDF8" />
          <rect x="65" y="15" width="30" height="32" fill="#16355F" />
          <path d="M65 42 Q80 37 95 42 L95 47 L65 47Z" fill="#F1F5F9" />
          <rect x="79" y="15" width="2" height="32" fill="#FFFDF8" />
          <rect x="65" y="30" width="30" height="2" fill="#FFFDF8" />
          <circle cx="71" cy="21" r="2" fill="#FEF08A" />
          <polygon points="106,60 112,46 118,60" fill="#2D6A4F" />
          {[12, 32, 52, 72, 92, 112, 132, 150].map((x, i) => (
            <circle key={i} cx={x} cy="4" r="1.2" fill={i % 2 ? '#FB7185' : '#FDE047'} />
          ))}
        </g>
      )}
      {cp === 'newyear' && (
        <g>
          <rect x="54" y="12" width="52" height="38" rx="3" fill="#0B1228" stroke="#EAB308" strokeWidth="1" />
          <text x="80" y="33" textAnchor="middle" fontSize="11" fontWeight="bold" fontFamily="monospace" fill="#FDE047">
            2027
          </text>
          <circle cx="64" cy="20" r="2.2" fill="#FB7185" opacity="0.8" />
          <circle cx="96" cy="20" r="2" fill="#38BDF8" opacity="0.8" />
        </g>
      )}
      {cp === 'retro70' && (
        <g>
          <path d="M36 80 A44 44 0 0 1 124 80Z" fill="#D9480F" opacity="0.85" />
          <path d="M48 80 A32 32 0 0 1 112 80Z" fill="#F59F00" opacity="0.85" />
          <path d="M60 80 A20 20 0 0 1 100 80Z" fill="#FCC419" opacity="0.9" />
          <rect x="70" y="66" width="20" height="12" rx="2" fill="#FFFDF8" />
        </g>
      )}
      {cp === 'pennant' && (
        <g>
          <path d="M24 6 Q80 18 136 6" stroke="#64748B" strokeWidth="0.8" fill="none" />
          {[38, 52, 66, 80, 94, 108, 122].map((x, idx) => {
            const cols = ['#EF4444', '#F59E0B', '#10B981', '#3B82F6', '#EC4899'];
            return <polygon key={x} points={`${x - 4},10 ${x + 4},10 ${x},19`} fill={cols[idx % cols.length]} />;
          })}
          <circle cx="80" cy="48" r="9" fill="#38BDF8" opacity="0.7" />
        </g>
      )}
      {cp === 'alpine' && (
        <g>
          <rect x="52" y="14" width="56" height="36" rx="2" fill="#9D4EDD" stroke="#5C3A21" strokeWidth="2.4" />
          <polygon points="54,48 72,28 90,48" fill="#2D1B4E" />
          <polygon points="74,48 92,24 106,48" fill="#1E1138" />
          <circle cx="80" cy="24" r="4" fill="#FDBA74" />
        </g>
      )}
      {cp === 'vintage_library' && (
        <g>
          <ellipse cx="96" cy="26" rx="8" ry="11" fill="#2D1A18" stroke="#D97706" strokeWidth="1.4" />
          <rect x="64" y="64" width="28" height="14" rx="2" fill="#27272A" />
          <rect x="70" y="54" width="16" height="11" fill="#FFFDF8" />
        </g>
      )}
      {cp === 'guitar_studio' && (
        <g>
          <rect x="53" y="14" width="3" height="22" fill="#5C3A21" />
          <ellipse cx="54.5" cy="46" rx="8" ry="11" fill="#B45309" />
          <rect x="70" y="16" width="13" height="13" fill="#F97316" rx="1" />
          <rect x="86" y="16" width="13" height="13" fill="#38BDF8" rx="1" />
          <rect x="102" y="16" width="13" height="13" fill="#A855F7" rx="1" />
        </g>
      )}
      {cp === 'lamp' && (
        <g>
          <polygon points="86,26 62,68 112,68" fill="#FDE68A" opacity="0.22" />
          <line x1="104" y1="68" x2="102" y2="40" stroke="#94A3B8" strokeWidth="1.4" />
          <line x1="102" y1="40" x2="88" y2="28" stroke="#CBD5E1" strokeWidth="1.2" />
          <path d="M80 28 L94 24 L92 33 L82 32Z" fill="#1E293B" />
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
          <rect x="48" y="46" width="12" height="20" rx="2" fill="#27272A" />
          <rect x="100" y="46" width="12" height="20" rx="2" fill="#27272A" />
        </g>
      )}
      {cp === 'beach' && (
        <g>
          <path d="M62 50 V26 Q62 12 80 12 Q98 12 98 26 V50Z" fill="#BAE6FD" stroke="#fff" strokeWidth="2.4" />
          <path d="M64 40 H96 V48 H64Z" fill="#0284C7" opacity="0.7" />
          <rect x="64" y="44" width="32" height="4" fill="#FDE68A" />
        </g>
      )}
      {cp === 'greenhouse' && (
        <g>
          <path d="M56 52 V28 Q56 12 80 12 Q104 12 104 28 V52Z" fill="#E6F4EA" opacity="0.8" stroke="#fff" strokeWidth="1.6" />
          <line x1="80" y1="12" x2="80" y2="52" stroke="#fff" strokeWidth="1.2" />
          <line x1="56" y1="32" x2="104" y2="32" stroke="#fff" strokeWidth="1.2" />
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
        </g>
      )}
      {cp === 'coquette' && (
        <g>
          <rect x="62" y="24" width="36" height="30" rx="4" fill="#D8F3DC" stroke="#fff" strokeWidth="2" />
          <circle cx="76" cy="14" r="4" fill="#F06595" />
          <circle cx="84" cy="14" r="4" fill="#F06595" />
        </g>
      )}
      {cp === 'smiley_crt' && (
        <g>
          <rect x="56" y="30" width="48" height="36" rx="4" fill="#E7E5E4" stroke="#71717A" strokeWidth="1.4" />
          <rect x="61" y="35" width="38" height="26" rx="2" fill="#1E293B" />
          <circle cx="80" cy="48" r="8" fill="#FDE047" />
        </g>
      )}
      {cp === 'neon' && (
        <g>
          <rect x="58" y="14" width="44" height="30" rx="3" fill="#0B1020" stroke={accent} strokeWidth="1.6" />
          <polygon points="62,42 75,26 88,42" fill="#EC4899" opacity="0.65" />
          <polygon points="74,42 89,22 98,42" fill="#38BDF8" opacity="0.7" />
        </g>
      )}
      {cp === 'cork' && (
        <g>
          <rect x="52" y="10" width="56" height="42" rx="2" fill="#C79A63" stroke="#8C6239" strokeWidth="1.6" />
          <rect x="60" y="20" width="14" height="16" fill="#fff" transform="rotate(-4 67 28)" />
          <rect x="84" y="21" width="14" height="16" fill="#fff" transform="rotate(4 91 29)" />
        </g>
      )}
      {cp === 'window' && (
        <g>
          <rect x="62" y="14" width="36" height="34" rx="3" fill="#fff" opacity="0.92" />
          <rect x="65" y="17" width="30" height="28" rx="1.5" fill={top} />
          <line x1="80" y1="17" x2="80" y2="45" stroke="#fff" strokeWidth="1.4" />
          <line x1="65" y1="31" x2="95" y2="31" stroke="#fff" strokeWidth="1.4" />
        </g>
      )}

      {/* Productivity cards */}
      <g>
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
        <rect x="4" y="43" width="38" height="20" rx="3" fill={card} />
        {[0, 1, 2].map((i) => (
          <rect key={i} x={7 + i * 11} y="46" width="9" height="7" rx="2" fill={accent} opacity="0.25" />
        ))}
        <rect x="7" y="56" width="32" height="5" rx="2" fill={accent} />
        <rect x="118" y="6" width="38" height="34" rx="3" fill={card} />
        <rect x="122" y="9" width="16" height="2.4" rx="1" fill={accent} />
        {[0, 1, 2].map((i) => (
          <g key={i}>
            <circle cx="123" cy={18 + i * 7} r="1.8" fill="none" stroke={accent} strokeWidth="0.8" />
            <rect x="128" y={17 + i * 7} width={22 - i * 3} height="2" rx="1" fill={ink} opacity="0.55" />
          </g>
        ))}
        <rect x="118" y="43" width="38" height="20" rx="3" fill={card} />
        <rect x="122" y="51" width="30" height="8" rx="2" fill={ink} opacity="0.14" />
        <circle cx="147" cy="55" r="2.6" fill={accent} />
      </g>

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

      <rect x="0" y="80" width="160" height="10" fill={desk} />
      <rect x="0" y="80" width="160" height="1.4" fill={trim} />
      <rect x="76" y="75" width="5" height="5" rx="1" fill="#F59E0B" />
    </svg>
  );
};

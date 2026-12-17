import React from 'react';
import type { SkinPackId, ThemeDef } from './themeCatalog';

export type ThemeDesignKitId =
  | 'cafe_storybook'
  | 'pixel_cyber'
  | 'cork_scrapbook'
  | 'retro_bauhaus'
  | 'minimal_obsidian_crt'
  | 'botanical_zen'
  | 'festive_seasonal'
  | 'coquette_pastel';

export type CardHardwareKind =
  | 'botanical_corner'
  | 'neon_led_bar'
  | 'binder_or_pin'
  | 'bauhaus_stripe'
  | 'crt_brackets'
  | 'zen_leaf'
  | 'festive_holly'
  | 'satin_ribbon';

export interface ThemeDesignKit {
  id: ThemeDesignKitId;
  label: string;
  defaultSkinPack: SkinPackId;
  cardHardware: CardHardwareKind;
  fontDisplay: string;
  fontBody: string;
  cardRadius: string;
  borderStyle: string;
  iconStyle: 'rounded' | 'pixel' | 'geometric' | 'tech' | 'craft' | 'organic' | 'festive' | 'ribbon';
  ambientBadge: string;
  folderStyle: 'tab_craft' | 'tab_neon' | 'tab_bauhaus' | 'tab_crt' | 'tab_botanical' | 'tab_pastel' | 'tab_festive' | 'tab_cafe';
}

export const THEME_DESIGN_KITS: Record<ThemeDesignKitId, ThemeDesignKit> = {
  cafe_storybook: {
    id: 'cafe_storybook',
    label: 'Cozy Storybook & Cafe',
    defaultSkinPack: 'mochi-glass',
    cardHardware: 'botanical_corner',
    fontDisplay: "'Quicksand', 'Fredoka', 'Plus Jakarta Sans', sans-serif",
    fontBody: "'Plus Jakarta Sans', system-ui, sans-serif",
    cardRadius: '20px',
    borderStyle: '1.5px solid rgba(140, 102, 82, 0.22)',
    iconStyle: 'rounded',
    ambientBadge: '☕ Cozy Study',
    folderStyle: 'tab_cafe',
  },
  pixel_cyber: {
    id: 'pixel_cyber',
    label: 'Hi-Bit Pixel & Neon Synth',
    defaultSkinPack: 'minimal-hitam-crt',
    cardHardware: 'neon_led_bar',
    fontDisplay: "'Silkscreen', 'JetBrains Mono', monospace",
    fontBody: "'Plus Jakarta Sans', 'Inter', sans-serif",
    cardRadius: '8px',
    borderStyle: '2px solid rgba(139, 124, 246, 0.55)',
    iconStyle: 'pixel',
    ambientBadge: '👾 Arcade Deck',
    folderStyle: 'tab_neon',
  },
  cork_scrapbook: {
    id: 'cork_scrapbook',
    label: 'Corkboard Craft & Denim',
    defaultSkinPack: 'corkboard-denim-craft',
    cardHardware: 'binder_or_pin',
    fontDisplay: "'Fredoka', 'Plus Jakarta Sans', sans-serif",
    fontBody: "'Plus Jakarta Sans', system-ui, sans-serif",
    cardRadius: '10px',
    borderStyle: '1px solid rgba(92, 62, 36, 0.24)',
    iconStyle: 'craft',
    ambientBadge: '📌 Pinboard Studio',
    folderStyle: 'tab_craft',
  },
  retro_bauhaus: {
    id: 'retro_bauhaus',
    label: 'Bauhaus & Retro Pop Grid',
    defaultSkinPack: 'retro-pop-stationery',
    cardHardware: 'bauhaus_stripe',
    fontDisplay: "'Plus Jakarta Sans', 'Fredoka', sans-serif",
    fontBody: "'Inter', 'Plus Jakarta Sans', sans-serif",
    cardRadius: '12px',
    borderStyle: '2px solid #231F20',
    iconStyle: 'geometric',
    ambientBadge: '◼ Architectural Pop',
    folderStyle: 'tab_bauhaus',
  },
  minimal_obsidian_crt: {
    id: 'minimal_obsidian_crt',
    label: 'Minimal Obsidian Terminal',
    defaultSkinPack: 'minimal-hitam-crt',
    cardHardware: 'crt_brackets',
    fontDisplay: "'Space Grotesk', 'JetBrains Mono', monospace",
    fontBody: "'Inter', 'Plus Jakarta Sans', sans-serif",
    cardRadius: '8px',
    borderStyle: '1px solid rgba(56, 189, 248, 0.30)',
    iconStyle: 'tech',
    ambientBadge: '⌘ CRT Telemetry',
    folderStyle: 'tab_crt',
  },
  botanical_zen: {
    id: 'botanical_zen',
    label: 'Botanical Greenhouse & Zen',
    defaultSkinPack: 'mochi-glass',
    cardHardware: 'zen_leaf',
    fontDisplay: "'Quicksand', 'Plus Jakarta Sans', sans-serif",
    fontBody: "'Plus Jakarta Sans', system-ui, sans-serif",
    cardRadius: '18px',
    borderStyle: '1.5px solid rgba(64, 145, 108, 0.28)',
    iconStyle: 'organic',
    ambientBadge: '🌿 Sanctuary',
    folderStyle: 'tab_botanical',
  },
  festive_seasonal: {
    id: 'festive_seasonal',
    label: 'Festive & Seasonal Celebration',
    defaultSkinPack: 'festive-christmas-cork',
    cardHardware: 'festive_holly',
    fontDisplay: "'Fredoka', 'Playfair Display', serif",
    fontBody: "'Plus Jakarta Sans', system-ui, sans-serif",
    cardRadius: '14px',
    borderStyle: '1.5px solid rgba(201, 42, 42, 0.34)',
    iconStyle: 'festive',
    ambientBadge: '✨ Seasonal Spirit',
    folderStyle: 'tab_festive',
  },
  coquette_pastel: {
    id: 'coquette_pastel',
    label: 'Coquette Ribbon & Silk Diary',
    defaultSkinPack: 'coquette-scrapbook',
    cardHardware: 'satin_ribbon',
    fontDisplay: "'Georgia', 'Quicksand', serif",
    fontBody: "'Plus Jakarta Sans', system-ui, sans-serif",
    cardRadius: '22px',
    borderStyle: '1.5px solid rgba(240, 101, 149, 0.40)',
    iconStyle: 'ribbon',
    ambientBadge: '🎀 Satin Atelier',
    folderStyle: 'tab_pastel',
  },
};

const THEME_ID_TO_KIT: Record<string, ThemeDesignKitId> = {
  // Living & Storybook themes
  mochi_cat_cafe: 'cafe_storybook',
  cottagecore_bakery: 'cafe_storybook',
  capybara_winter_onsen: 'cafe_storybook',
  kamar_boba: 'cafe_storybook',
  kabin_gunung: 'botanical_zen',
  studio_musik: 'pixel_cyber',
  bento_minimalist_studio: 'retro_bauhaus',
  // Pixel / Cyber / Gamer themes
  rainy_pixel_lofi: 'pixel_cyber',
  cyber_kawaii_ramen: 'pixel_cyber',
  retro_tamagotchi_desk: 'pixel_cyber',
  astronaut_shiba_station: 'pixel_cyber',
  meja_gamer: 'pixel_cyber',
  // Minimal CRT Dark
  minimal_hitam_crt: 'minimal_obsidian_crt',
  monochrome_muji_grid: 'retro_bauhaus',
  // Botanical & Zen Sanctuary
  skyward_greenhouse: 'botanical_zen',
  matcha_zen_garden: 'botanical_zen',
  dark_forest_malam: 'minimal_obsidian_crt',
  matcha_grid_planner: 'botanical_zen',
  meja_teratai: 'botanical_zen',
  axolotl_reef_sanctuary: 'minimal_obsidian_crt',
  // Coquette & Pastel Diaries
  coquette_pink_scrapbook: 'coquette_pastel',
  sakura_bento_journal: 'coquette_pastel',
  blueberry_milk_memo: 'coquette_pastel',
  lavender_dream_diary: 'coquette_pastel',
  witch_potion_library: 'pixel_cyber',
  dinding_galeri: 'coquette_pastel',
  // Bauhaus & Retro Pop
  retro_pop_polka: 'retro_bauhaus',
  bauhaus_studio_grid: 'retro_bauhaus',
  y2k_smiley_monitor: 'retro_bauhaus',
  study_pennant_party: 'retro_bauhaus',
  pegboard_kuning: 'retro_bauhaus',
  retro_70an: 'retro_bauhaus',
  // Corkboard Craft & Denim
  vintage_kraft_corkboard: 'cork_scrapbook',
  gabus_denim: 'cork_scrapbook',
  papan_gabus_polaroid: 'cork_scrapbook',
  walkman_garis_hijau: 'cork_scrapbook',
  // Festive & Seasonal
  natal_gabus: 'festive_seasonal',
  tahun_baru: 'festive_seasonal',
  natal_jendela_salju: 'festive_seasonal',
  // v4.0 Flagship Architectural Desk Themes
  dark_study_lamp: 'minimal_obsidian_crt',
  studio_speaker_desk: 'retro_bauhaus',
  sakura_round_window: 'coquette_pastel',
  jendela_pantai_cerah: 'cafe_storybook',
  kafe_lampu_gantung: 'cafe_storybook',
  perpustakaan_vintage: 'cork_scrapbook',
  studio_gitar_gelap: 'minimal_obsidian_crt',
  // v7.0 Kawaii & Pastel — 5 bespoke design kits for structural diversity
  kawaii_bunnerflies_lavender: 'coquette_pastel',
  kawaii_sunny_sofa_room: 'botanical_zen',
  kawaii_cat_plant_gamer: 'retro_bauhaus',
  kawaii_sakura_dragon: 'cafe_storybook',
  kawaii_blue_cats_plants: 'cork_scrapbook',
};

export function resolveThemeDesignKit(theme: ThemeDef): ThemeDesignKit {
  const mapped = THEME_ID_TO_KIT[theme.id];
  if (mapped) {
    const candidate = THEME_DESIGN_KITS[mapped];
    // Never return a light paper kit if the underlying theme palette is dark
    if (
      theme.dayPalette.isDark &&
      candidate.id !== 'minimal_obsidian_crt' &&
      candidate.id !== 'pixel_cyber'
    ) {
      return theme.category === 'minimal_dark'
        ? THEME_DESIGN_KITS.minimal_obsidian_crt
        : THEME_DESIGN_KITS.pixel_cyber;
    }
    return candidate;
  }
  if (
    theme.skinPack === 'minimal-hitam-crt' ||
    theme.skinPack === 'pegboard-metal-matte' ||
    theme.animeUiFamily === 'cyber-holo-system'
  ) {
    return THEME_DESIGN_KITS.minimal_obsidian_crt;
  }
  if (
    theme.dayPalette.isDark ||
    theme.uiPalette === 'midnight-matcha' ||
    theme.uiPalette === 'pixel-retro' ||
    theme.skinPack === 'dark-forest-study'
  ) {
    return theme.category === 'minimal_dark'
      ? THEME_DESIGN_KITS.minimal_obsidian_crt
      : THEME_DESIGN_KITS.pixel_cyber;
  }
  if (theme.category === 'cork_photo') return THEME_DESIGN_KITS.cork_scrapbook;
  if (theme.category === 'seasonal') return THEME_DESIGN_KITS.festive_seasonal;
  if (theme.skinPack === 'bauhaus-grid' || theme.skinPack === 'retro-pop-stationery') {
    return THEME_DESIGN_KITS.retro_bauhaus;
  }
  if (theme.skinPack === 'coquette-scrapbook') return THEME_DESIGN_KITS.coquette_pastel;
  if (theme.skinPack === 'corkboard-denim-craft') return THEME_DESIGN_KITS.cork_scrapbook;
  return THEME_DESIGN_KITS.cafe_storybook;
}

export const ThemeWidgetIcon: React.FC<{
  widgetType: string;
  kitId: ThemeDesignKitId;
  accent?: string;
  className?: string;
}> = ({ widgetType, kitId, accent = 'var(--accent-primary)', className = 'w-4 h-4' }) => {
  const normalized = widgetType.startsWith('app_fence:') ? 'app_folders' : widgetType;

  // 1. Bauhaus Geometric SVG emblems
  if (kitId === 'retro_bauhaus') {
    if (normalized === 'pomodoro' || normalized === 'fokus_fm' || normalized === 'clock') {
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="12" r="9" fill="#EAB308" stroke="#1E1E1E" strokeWidth="2" />
          <path d="M12 6v6l4 2" stroke="#1E1E1E" strokeWidth="2.2" strokeLinecap="square" />
        </svg>
      );
    }
    if (normalized === 'app_folders') {
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none">
          <rect x="3" y="3" width="8" height="8" fill="#E11D48" stroke="#1E1E1E" strokeWidth="2" />
          <rect x="13" y="3" width="8" height="8" fill="#2563EB" stroke="#1E1E1E" strokeWidth="2" />
          <rect x="3" y="13" width="8" height="8" fill="#EAB308" stroke="#1E1E1E" strokeWidth="2" />
          <circle cx="17" cy="17" r="4" fill="#FFFFFF" stroke="#1E1E1E" strokeWidth="2" />
        </svg>
      );
    }
    return (
      <svg className={className} viewBox="0 0 24 24" fill="none">
        <polygon points="12,3 21,20 3,20" fill={accent} stroke="#1E1E1E" strokeWidth="2" />
      </svg>
    );
  }

  // 2. Pixel Cyber Retro SVG emblems
  if (kitId === 'pixel_cyber') {
    if (normalized === 'app_folders') {
      return (
        <svg className={className} viewBox="0 0 16 16" shapeRendering="crispEdges">
          <rect x="1" y="2" width="6" height="2" fill={accent} />
          <rect x="1" y="4" width="14" height="10" fill="#22D3EE" />
          <rect x="3" y="6" width="10" height="6" fill="#0F172A" />
        </svg>
      );
    }
    return (
      <svg className={className} viewBox="0 0 16 16" shapeRendering="crispEdges">
        <rect x="2" y="2" width="12" height="12" fill="none" stroke={accent} strokeWidth="2" />
        <rect x="5" y="5" width="2" height="2" fill="#50FA7B" />
        <rect x="9" y="5" width="2" height="2" fill="#50FA7B" />
        <rect x="5" y="9" width="6" height="2" fill={accent} />
      </svg>
    );
  }

  // 3. Minimal Obsidian CRT technical glyph emblems
  if (kitId === 'minimal_obsidian_crt') {
    return (
      <svg className={className} viewBox="0 0 24 24" fill="none">
        <path d="M4 8V4h4M16 4h4v4M4 16v4h4M16 20h4v-4" stroke={accent} strokeWidth="2" strokeLinecap="square" />
        <rect x="8" y="9" width="8" height="6" rx="1" stroke="#94A3B8" strokeWidth="1.5" />
      </svg>
    );
  }

  // 4. Corkboard Scrapbook pushpin / clip emblems
  if (kitId === 'cork_scrapbook') {
    return (
      <svg className={className} viewBox="0 0 24 24" fill="none">
        <circle cx="12" cy="8" r="5" fill={accent} stroke="#2E2118" strokeWidth="1.5" />
        <path d="M12 13v8" stroke="#2E2118" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  // 5. Coquette Ribbon / Bow / Heart emblems
  if (kitId === 'coquette_pastel') {
    return (
      <svg className={className} viewBox="0 0 24 24" fill="none">
        <path
          d="M12 12C9 8 4 8 4 11.5C4 14.5 9 14 12 12ZM12 12C15 8 20 8 20 11.5C20 14.5 15 14 12 12Z"
          fill={accent}
          stroke="#FFFFFF"
          strokeWidth="1.2"
        />
        <circle cx="12" cy="12" r="2.2" fill="#FFFFFF" />
      </svg>
    );
  }

  // 6. Botanical Zen leaf emblems
  if (kitId === 'botanical_zen') {
    return (
      <svg className={className} viewBox="0 0 24 24" fill="none">
        <path
          d="M5 19C5 10 11 5 20 5C20 14 15 19 5 19Z"
          fill={accent}
          fillOpacity="0.25"
          stroke={accent}
          strokeWidth="2"
        />
        <path d="M5 19L15 9" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }

  // 7. Festive Holly & Star emblems
  if (kitId === 'festive_seasonal') {
    return (
      <svg className={className} viewBox="0 0 24 24" fill="none">
        <polygon
          points="12,2 14.8,8.5 22,9.2 16.5,14 18.2,21 12,17.2 5.8,21 7.5,14 2,9.2 9.2,8.5"
          fill="#FBBF24"
          stroke={accent}
          strokeWidth="1.5"
        />
      </svg>
    );
  }

  // 8. Default Cafe Storybook soft charm emblem
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="8" fill={accent} fillOpacity="0.22" stroke={accent} strokeWidth="1.8" />
      <circle cx="12" cy="12" r="3" fill={accent} />
    </svg>
  );
};

import { ANIME_THEMES } from './anime/animeThemeRegistry';
import { V7_THEMES } from './v7/v7ThemeRegistry';

export interface ThemePhaseColors {
  skyTop: number;
  skyBottom: number;
  farLayer: number;
  midLayer: number;
  deskColor: number;
  deskTrim: number;
  windowGlow: number;
  lampGlow: number;
  lampAlpha: number;
  isDark: boolean;
}

export interface ThemeHotspotDef {
  id: string;
  label: string;
  nx: number; // 0..1
  ny: number; // 0..1
  radius: number;
  sfx: string;
  reaction: string;
  emoji: string;
}

export type SkinPackId =
  | 'mochi-glass'
  | 'retro-pop-stationery'
  | 'coquette-scrapbook'
  | 'bauhaus-grid'
  | 'dark-forest-study'
  | 'corkboard-denim-craft'
  | 'minimal-hitam-crt'
  | 'festive-christmas-cork'
  | 'handmade-felt-craft'
  | 'frutiger-aero-gloss'
  | 'editorial-bento-neutral'
  | 'pegboard-metal-matte'
  | 'pegboard-wood-oak';

export type PomodoroGadgetSkinId =
  | 'ring_glass'
  | 'fokus_fm'
  | 'slow_focus_wood'
  | 'studio_monitor'
  | 'kamera_kenangan'
  | 'lagi_diputar'
  | 'crt_terminal'
  | 'starry_mini';

export interface ThemeDef {
  id: string;
  name: string;
  tagline: string;
  styleLabel: string;
  category?:
    | 'living'
    | 'stationery'
    | 'cork_photo'
    | 'minimal_dark'
    | 'seasonal'
    | 'anime'
    | 'pegboard_wall'
    | 'pegboard_3d_desk'
    | 'kawaii_pastel'
    | 'modular_shelf'
    | 'craft_pixel'
    | 'aero_scenic'
    | 'editorial_bento';
  hasPegboardSnap?: boolean;
  pegPattern?: 'dot_grid' | 'skadis_staggered';
  pegStepX?: number;
  pegStepY?: number;
  has3dDeskPlane?: boolean;
  deskPlaneHeightPct?: number;
  dragPhysicsProfile?: string;
  hookStyle?: 'metal_j_hook' | 'wood_dowel' | 'binder_clip' | 'washi_tape' | 'felt_stitch' | 'none';
  folderThemeSkin?: string;
  animeVibe?: string;
  animeSubgenre?: 'shonen' | 'cozy_ghibli' | 'cyber_dark' | 'retro_classic';
  animeUiFamily?:
    | 'ukiyo-e-scroll'
    | 'ghibli-watercolor'
    | 'shonen-manga-pop'
    | 'cyber-holo-system'
    | 'vintage-analog-noir';
  particlePreset?: string;
  bgmLabel?: string;
  sfxLabel?: string;
  pomodoroSkinName?: string;
  skinPack?: SkinPackId;
  defaultGadgetSkin?: PomodoroGadgetSkinId;
  defaultPosterLine1?: string;
  defaultPosterLine2?: string;
  photoSlotCount?: number;
  photoLayout?: 'none' | 'twine4' | 'strip3' | 'gallery6' | 'polaroid2' | 'polaroid1' | 'newyear3' | 'strip_plus_twine7';
  hasPoster?: boolean;
  hasEffects?: boolean;
  hasBinderClip?: boolean;
  uiPalette: 'mochi-cream' | 'midnight-matcha' | 'pixel-retro';
  defaultWeather: 'clear' | 'rain' | 'storm' | 'snow' | 'sakura' | 'leaves' | 'fireflies' | 'bubbles';
  defaultCompanion: string;
  defaultSoundPreset: string;
  previewGradient: string;
  accentHex: string;
  sceneType:
    | 'cafe'
    | 'pixel_lofi'
    | 'greenhouse'
    | 'ramen_bar'
    | 'onsen'
    | 'space_station'
    | 'zen_garden'
    | 'witch_library'
    | 'axolotl_reef'
    | 'tamagotchi'
    | 'bakery'
    | 'bento_minimal'
    | 'stationery_polka'
    | 'stationery_coquette'
    | 'stationery_bauhaus'
    | 'stationery_y2k'
    | 'stationery_pennant'
    | 'stationery_dark_forest'
    | 'stationery_sakura'
    | 'stationery_matcha'
    | 'stationery_blueberry'
    | 'stationery_corkboard'
    | 'stationery_lavender'
    | 'stationery_muji'
    | 'craft_denim_cork'
    | 'craft_memory_cork'
    | 'craft_christmas_cork'
    | 'minimal_crt_dark'
    | 'craft_pegboard_yellow'
    | 'craft_gallery_wall'
    | 'craft_vintage_mint'
    | 'craft_boba_room'
    | 'craft_alpine_cabin'
    | 'craft_music_studio'
    | 'craft_retro_70s'
    | 'craft_gamer_neon'
    | 'craft_lotus_calm'
    | 'craft_new_year';
  hotspots: ThemeHotspotDef[];
  dayPalette: ThemePhaseColors;
  nightPalette: ThemePhaseColors;
}

export const LAUNCH_THEMES: ThemeDef[] = [
  {
    id: 'mochi_cat_cafe',
    name: 'Mochi Cat Cafe',
    tagline: 'Warm wooden study corner & steamed matcha',
    styleLabel: 'Soft Pastel / Hand-Drawn',
    uiPalette: 'mochi-cream',
    defaultWeather: 'sakura',
    defaultCompanion: 'mochi_cat',
    defaultSoundPreset: 'Cozy Rainy Cafe',
    previewGradient: 'linear-gradient(135deg, #FFE4EC 0%, #FFF6E9 55%, #D8F3DC 100%)',
    accentHex: '#FF7B9C',
    sceneType: 'cafe',
    hotspots: [
      { id: 'espresso', label: 'Steam Matcha Latte', nx: 0.72, ny: 0.74, radius: 42, sfx: 'water_drop', reaction: 'Fresh matcha brewed! ~', emoji: '🍵' },
      { id: 'bell', label: 'Ring Cafe Doorbell', nx: 0.22, ny: 0.22, radius: 36, sfx: 'pomo_finish', reaction: 'Ding-dong! A kitty customer peeked in!', emoji: '🔔' },
    ],
    dayPalette: {
      skyTop: 0xffe4ec,
      skyBottom: 0xfff7ec,
      farLayer: 0xf4d3df,
      midLayer: 0xe6c3b3,
      deskColor: 0xd9b391,
      deskTrim: 0xb98b68,
      windowGlow: 0xfff8e8,
      lampGlow: 0xffd166,
      lampAlpha: 0.18,
      isDark: false,
    },
    nightPalette: {
      skyTop: 0x1a1b2e,
      skyBottom: 0x352b48,
      farLayer: 0x26233d,
      midLayer: 0x3c324a,
      deskColor: 0x6b4c3b,
      deskTrim: 0x4b3327,
      windowGlow: 0x403860,
      lampGlow: 0xffc857,
      lampAlpha: 0.55,
      isDark: true,
    },
  },
  {
    id: 'rainy_pixel_lofi',
    name: 'Rainy Pixel Lo-Fi Room',
    tagline: 'Late-night neon rain & spinning vinyl',
    styleLabel: 'Hi-Bit Cozy Pixel Art',
    uiPalette: 'pixel-retro',
    defaultWeather: 'rain',
    defaultCompanion: 'mochi_cat',
    defaultSoundPreset: 'Deep Coding Focus',
    previewGradient: 'linear-gradient(135deg, #1E1B3A 0%, #302B63 60%, #6C5CE7 100%)',
    accentHex: '#FF79C6',
    sceneType: 'pixel_lofi',
    hotspots: [
      { id: 'vinyl', label: 'Spin Lo-Fi Vinyl', nx: 0.24, ny: 0.74, radius: 44, sfx: 'key_click', reaction: 'Vinyl crackling warmly ~', emoji: '💿' },
      { id: 'neon', label: 'Toggle Neon Glow', nx: 0.78, ny: 0.26, radius: 40, sfx: 'pomo_start', reaction: 'Lo-Fi vibes engaged!', emoji: '✨' },
    ],
    dayPalette: {
      skyTop: 0x2d3250,
      skyBottom: 0x424769,
      farLayer: 0x242842,
      midLayer: 0x363b5e,
      deskColor: 0x504673,
      deskTrim: 0x362f52,
      windowGlow: 0x7077a1,
      lampGlow: 0xf6b17a,
      lampAlpha: 0.42,
      isDark: true,
    },
    nightPalette: {
      skyTop: 0x120f24,
      skyBottom: 0x241d42,
      farLayer: 0x191432,
      midLayer: 0x28214a,
      deskColor: 0x382e5c,
      deskTrim: 0x221b3d,
      windowGlow: 0x473c7a,
      lampGlow: 0xff79c6,
      lampAlpha: 0.65,
      isDark: true,
    },
  },
  {
    id: 'skyward_greenhouse',
    name: 'Skyward Greenhouse',
    tagline: 'Ghibli sunlit conservatory & drifting clouds',
    styleLabel: 'Watercolor Conservatory',
    uiPalette: 'mochi-cream',
    defaultWeather: 'leaves',
    defaultCompanion: 'red_panda',
    defaultSoundPreset: 'Matcha Forest Zen',
    previewGradient: 'linear-gradient(135deg, #BAE6FD 0%, #E0F2FE 45%, #BBF7D0 100%)',
    accentHex: '#40A777',
    sceneType: 'greenhouse',
    hotspots: [
      { id: 'watering_can', label: 'Mist Greenhouse', nx: 0.76, ny: 0.75, radius: 40, sfx: 'water_drop', reaction: 'Plants sparkle in the sunlight!', emoji: '🌿' },
    ],
    dayPalette: {
      skyTop: 0x8ecae6,
      skyBottom: 0xe6f7ff,
      farLayer: 0xb7e4c7,
      midLayer: 0x74c69d,
      deskColor: 0xd8c3a5,
      deskTrim: 0x9c7a54,
      windowGlow: 0xf0fff4,
      lampGlow: 0xffe066,
      lampAlpha: 0.25,
      isDark: false,
    },
    nightPalette: {
      skyTop: 0x132a3e,
      skyBottom: 0x1f4959,
      farLayer: 0x1b4332,
      midLayer: 0x2d6a4f,
      deskColor: 0x4a3b2c,
      deskTrim: 0x302418,
      windowGlow: 0x264653,
      lampGlow: 0xf4d35e,
      lampAlpha: 0.58,
      isDark: true,
    },
  },
  {
    id: 'cyber_kawaii_ramen',
    name: 'Cyber-Kawaii Ramen Bar',
    tagline: 'Steaming broth, paper lanterns & pastel neon',
    styleLabel: 'Warm Neon / Cozy Synth',
    uiPalette: 'midnight-matcha',
    defaultWeather: 'fireflies',
    defaultCompanion: 'shiba_inu',
    defaultSoundPreset: 'Cozy Rainy Cafe',
    previewGradient: 'linear-gradient(135deg, #241538 0%, #592652 55%, #FF758F 100%)',
    accentHex: '#FF94B2',
    sceneType: 'ramen_bar',
    hotspots: [
      { id: 'ramen_bowl', label: 'Stir Hot Ramen', nx: 0.65, ny: 0.74, radius: 42, sfx: 'water_drop', reaction: 'Steaming miso ramen ready!', emoji: '🍜' },
      { id: 'lantern', label: 'Sway Paper Lantern', nx: 0.20, ny: 0.22, radius: 38, sfx: 'key_click', reaction: 'Lantern glows softly ~', emoji: '🏮' },
    ],
    dayPalette: {
      skyTop: 0x3d2352,
      skyBottom: 0x7b3b64,
      farLayer: 0x2d1b42,
      midLayer: 0x4d2a56,
      deskColor: 0x8d5b4c,
      deskTrim: 0x5e382e,
      windowGlow: 0xffb5a7,
      lampGlow: 0xff758f,
      lampAlpha: 0.45,
      isDark: true,
    },
    nightPalette: {
      skyTop: 0x160f29,
      skyBottom: 0x30193d,
      farLayer: 0x1d1333,
      midLayer: 0x2d1a45,
      deskColor: 0x5c362c,
      deskTrim: 0x381e18,
      windowGlow: 0x542344,
      lampGlow: 0xff5c8a,
      lampAlpha: 0.68,
      isDark: true,
    },
  },
  {
    id: 'capybara_winter_onsen',
    name: 'Capybara Winter Onsen',
    tagline: 'Steaming turquoise spring & falling snow',
    styleLabel: 'Warm Minimalist Storybook',
    uiPalette: 'mochi-cream',
    defaultWeather: 'snow',
    defaultCompanion: 'capybara',
    defaultSoundPreset: 'Midnight Hearth',
    previewGradient: 'linear-gradient(135deg, #E2E8F0 0%, #A7F3D0 55%, #FDE68A 100%)',
    accentHex: '#FFB703',
    sceneType: 'onsen',
    hotspots: [
      { id: 'yuzu_splash', label: 'Drop Fresh Yuzu', nx: 0.70, ny: 0.72, radius: 44, sfx: 'water_drop', reaction: 'Splash! Yuzu citrus aroma ~', emoji: '🍊' },
    ],
    dayPalette: {
      skyTop: 0xcbd5e1,
      skyBottom: 0xf1f5f9,
      farLayer: 0x94a3b8,
      midLayer: 0x4ecdc4,
      deskColor: 0x64b5b0,
      deskTrim: 0x8d6e63,
      windowGlow: 0xfff3b0,
      lampGlow: 0xffb703,
      lampAlpha: 0.35,
      isDark: false,
    },
    nightPalette: {
      skyTop: 0x1b263b,
      skyBottom: 0x314563,
      farLayer: 0x263850,
      midLayer: 0x2a6f6b,
      deskColor: 0x2b7a78,
      deskTrim: 0x5c4033,
      windowGlow: 0xffe6a7,
      lampGlow: 0xffb703,
      lampAlpha: 0.62,
      isDark: true,
    },
  },
  {
    id: 'astronaut_shiba_station',
    name: 'Astronaut Shiba Station',
    tagline: 'Zero-G observation deck & shooting stars',
    styleLabel: 'Flat Vector / Space Cozy',
    uiPalette: 'midnight-matcha',
    defaultWeather: 'fireflies',
    defaultCompanion: 'shiba_inu',
    defaultSoundPreset: 'Deep Coding Focus',
    previewGradient: 'linear-gradient(135deg, #0F172A 0%, #1E293B 55%, #38BDF8 100%)',
    accentHex: '#74C0FC',
    sceneType: 'space_station',
    hotspots: [
      { id: 'telescope', label: 'Spot Shooting Star', nx: 0.75, ny: 0.32, radius: 44, sfx: 'pomo_finish', reaction: 'Make a wish on a shooting star!', emoji: '🌠' },
    ],
    dayPalette: {
      skyTop: 0x0f172a,
      skyBottom: 0x1e293b,
      farLayer: 0x334155,
      midLayer: 0x475569,
      deskColor: 0x64748b,
      deskTrim: 0x38bdf8,
      windowGlow: 0x7dd3fc,
      lampGlow: 0x7dd3fc,
      lampAlpha: 0.40,
      isDark: true,
    },
    nightPalette: {
      skyTop: 0x070b16,
      skyBottom: 0x111936,
      farLayer: 0x1e294b,
      midLayer: 0x2c3a63,
      deskColor: 0x3b486e,
      deskTrim: 0x74c0fc,
      windowGlow: 0x93c5fd,
      lampGlow: 0x60a5fa,
      lampAlpha: 0.58,
      isDark: true,
    },
  },
  {
    id: 'matcha_zen_garden',
    name: 'Matcha Zen Garden',
    tagline: 'Koi pond ripples, bamboo & falling sakura',
    styleLabel: 'Japanese Woodblock / Calm',
    uiPalette: 'mochi-cream',
    defaultWeather: 'sakura',
    defaultCompanion: 'capybara',
    defaultSoundPreset: 'Matcha Forest Zen',
    previewGradient: 'linear-gradient(135deg, #D8F3DC 0%, #B7E4C7 55%, #FFD6E0 100%)',
    accentHex: '#52B788',
    sceneType: 'zen_garden',
    hotspots: [
      { id: 'shishi_odoshi', label: 'Tap Bamboo Fountain', nx: 0.76, ny: 0.72, radius: 42, sfx: 'key_click', reaction: 'Klok~ Peaceful bamboo echo.', emoji: '🎋' },
    ],
    dayPalette: {
      skyTop: 0xe8f5e9,
      skyBottom: 0xfff8e7,
      farLayer: 0xa5d6a7,
      midLayer: 0x81c784,
      deskColor: 0x4fb0c6,
      deskTrim: 0xa4886d,
      windowGlow: 0xfffde7,
      lampGlow: 0xffd166,
      lampAlpha: 0.22,
      isDark: false,
    },
    nightPalette: {
      skyTop: 0x132620,
      skyBottom: 0x1e3b32,
      farLayer: 0x19332a,
      midLayer: 0x264c40,
      deskColor: 0x1f4e5f,
      deskTrim: 0x5c4738,
      windowGlow: 0xfde68a,
      lampGlow: 0xffd166,
      lampAlpha: 0.56,
      isDark: true,
    },
  },
  {
    id: 'witch_potion_library',
    name: "Witch's Potion Library",
    tagline: 'Floating candles, spellbooks & blinking owl',
    styleLabel: 'Cozy Fantasy Dark Mode',
    uiPalette: 'midnight-matcha',
    defaultWeather: 'fireflies',
    defaultCompanion: 'little_ghost',
    defaultSoundPreset: 'Midnight Hearth',
    previewGradient: 'linear-gradient(135deg, #1E1433 0%, #3B2259 55%, #9775FA 100%)',
    accentHex: '#B197FC',
    sceneType: 'witch_library',
    hotspots: [
      { id: 'cauldron', label: 'Stir Starlight Potion', nx: 0.68, ny: 0.75, radius: 44, sfx: 'water_drop', reaction: 'Sparkling focus elixir brewed!', emoji: '🧪' },
    ],
    dayPalette: {
      skyTop: 0x2d1e4a,
      skyBottom: 0x4b3275,
      farLayer: 0x25193d,
      midLayer: 0x3b275c,
      deskColor: 0x5e3c2e,
      deskTrim: 0x3d241b,
      windowGlow: 0xd0bfff,
      lampGlow: 0xfcc419,
      lampAlpha: 0.45,
      isDark: true,
    },
    nightPalette: {
      skyTop: 0x130b24,
      skyBottom: 0x261742,
      farLayer: 0x1a1030,
      midLayer: 0x2a1b4a,
      deskColor: 0x42281e,
      deskTrim: 0x26150e,
      windowGlow: 0x9775fa,
      lampGlow: 0xffd43b,
      lampAlpha: 0.68,
      isDark: true,
    },
  },
  {
    id: 'axolotl_reef_sanctuary',
    name: 'Axolotl Reef Sanctuary',
    tagline: 'Glowing coral cavern & gentle focus bubbles',
    styleLabel: 'Bioluminescent Underwater',
    uiPalette: 'midnight-matcha',
    defaultWeather: 'bubbles',
    defaultCompanion: 'axolotl',
    defaultSoundPreset: 'Matcha Forest Zen',
    previewGradient: 'linear-gradient(135deg, #0A2E46 0%, #115E78 55%, #FF7597 100%)',
    accentHex: '#FF7597',
    sceneType: 'axolotl_reef',
    hotspots: [
      { id: 'coral', label: 'Glow Coral Reef', nx: 0.24, ny: 0.72, radius: 44, sfx: 'water_drop', reaction: 'Blub blub~ Coral shimmers brightly!', emoji: '🫧' },
    ],
    dayPalette: {
      skyTop: 0x0e4d64,
      skyBottom: 0x188fa7,
      farLayer: 0x136f86,
      midLayer: 0x229eb3,
      deskColor: 0xf4a261,
      deskTrim: 0xe76f51,
      windowGlow: 0xa8dadc,
      lampGlow: 0xff7597,
      lampAlpha: 0.38,
      isDark: true,
    },
    nightPalette: {
      skyTop: 0x061f30,
      skyBottom: 0x0c3d59,
      farLayer: 0x082d44,
      midLayer: 0x124e6e,
      deskColor: 0x2d6a7a,
      deskTrim: 0xff7597,
      windowGlow: 0x72efdd,
      lampGlow: 0xff8fab,
      lampAlpha: 0.64,
      isDark: true,
    },
  },
  {
    id: 'retro_tamagotchi_desk',
    name: 'Retro 90s Tamagotchi Desk',
    tagline: 'Vapor-pastel grid, clicky buttons & CRT glow',
    styleLabel: 'Crisp LCD / Vapor-Pastel',
    uiPalette: 'pixel-retro',
    defaultWeather: 'clear',
    defaultCompanion: 'mochi_cat',
    defaultSoundPreset: 'Deep Coding Focus',
    previewGradient: 'linear-gradient(135deg, #2B194D 0%, #6D4C9E 55%, #FF9CE3 100%)',
    accentHex: '#50FA7B',
    sceneType: 'tamagotchi',
    hotspots: [
      { id: 'console_btn', label: 'Press A-Button', nx: 0.72, ny: 0.76, radius: 42, sfx: 'key_click', reaction: 'Beep-boop! +100 Nostalgia!', emoji: '👾' },
    ],
    dayPalette: {
      skyTop: 0x3b2667,
      skyBottom: 0xbc78ec,
      farLayer: 0x4b307f,
      midLayer: 0x734b9c,
      deskColor: 0xe2cfea,
      deskTrim: 0x8be9fd,
      windowGlow: 0x50fa7b,
      lampGlow: 0xff79c6,
      lampAlpha: 0.35,
      isDark: true,
    },
    nightPalette: {
      skyTop: 0x160e2c,
      skyBottom: 0x331d5c,
      farLayer: 0x1e133b,
      midLayer: 0x2e1c59,
      deskColor: 0x3e2a66,
      deskTrim: 0xff79c6,
      windowGlow: 0x8be9fd,
      lampGlow: 0x50fa7b,
      lampAlpha: 0.55,
      isDark: true,
    },
  },
  {
    id: 'cottagecore_bakery',
    name: 'Cottagecore Bakery',
    tagline: 'Warm brick oven, fresh croissants & flour dust',
    styleLabel: 'Storybook Illustration',
    uiPalette: 'mochi-cream',
    defaultWeather: 'leaves',
    defaultCompanion: 'red_panda',
    defaultSoundPreset: 'Cozy Rainy Cafe',
    previewGradient: 'linear-gradient(135deg, #FEF3C7 0%, #FDE68A 55%, #FCA5A5 100%)',
    accentHex: '#E89611',
    sceneType: 'bakery',
    hotspots: [
      { id: 'oven', label: 'Check Warm Oven', nx: 0.73, ny: 0.71, radius: 44, sfx: 'pomo_finish', reaction: 'Golden croissants rising nicely!', emoji: '🥐' },
    ],
    dayPalette: {
      skyTop: 0xfef3c7,
      skyBottom: 0xfffbeb,
      farLayer: 0xfde68a,
      midLayer: 0xf59e0b,
      deskColor: 0xe6ccb2,
      deskTrim: 0xb08968,
      windowGlow: 0xfff8dc,
      lampGlow: 0xffb703,
      lampAlpha: 0.30,
      isDark: false,
    },
    nightPalette: {
      skyTop: 0x2b1d16,
      skyBottom: 0x4a3123,
      farLayer: 0x38241a,
      midLayer: 0x5c3a28,
      deskColor: 0x7f5539,
      deskTrim: 0x582f0e,
      windowGlow: 0xfcd34d,
      lampGlow: 0xff9f1c,
      lampAlpha: 0.65,
      isDark: true,
    },
  },
  {
    id: 'bento_minimalist_studio',
    name: 'Bento Minimalist Studio',
    tagline: 'Ultra-lightweight washi paper & clean focus geometry',
    styleLabel: 'Clean Swiss-Kawaii',
    uiPalette: 'mochi-cream',
    defaultWeather: 'clear',
    defaultCompanion: 'mochi_cat',
    defaultSoundPreset: 'Deep Coding Focus',
    previewGradient: 'linear-gradient(135deg, #FAF7F2 0%, #F3EDE2 60%, #FFE4EC 100%)',
    accentHex: '#FF7B9C',
    sceneType: 'bento_minimal',
    hotspots: [
      { id: 'stamp', label: 'Stamp Daily Card', nx: 0.74, ny: 0.75, radius: 40, sfx: 'task_complete', reaction: 'Crisp & focused! Ready to ship.', emoji: '💮' },
    ],
    dayPalette: {
      skyTop: 0xfaf7f2,
      skyBottom: 0xf2ece1,
      farLayer: 0xe6dfd3,
      midLayer: 0xd9d0c1,
      deskColor: 0xeee6da,
      deskTrim: 0xd5c9b8,
      windowGlow: 0xffffff,
      lampGlow: 0xff7b9c,
      lampAlpha: 0.14,
      isDark: false,
    },
    nightPalette: {
      skyTop: 0x181a20,
      skyBottom: 0x222630,
      farLayer: 0x1e222b,
      midLayer: 0x292e3b,
      deskColor: 0x2d3240,
      deskTrim: 0x3d4457,
      windowGlow: 0x4b5563,
      lampGlow: 0xff94b2,
      lampAlpha: 0.35,
      isDark: true,
    },
  },
  // ============================================================================
  // v2.0 CURATED STATIONERY & SCRAPBOOK BOARDS (12 NEW THEMES — TOTAL 24)
  // ============================================================================
  {
    id: 'retro_pop_polka',
    name: 'Retro Pop Polka Desk',
    tagline: 'Mustard polka dots, neo-brutalist cards & Fokus FM',
    styleLabel: 'Neo-Brutalist Stationery',
    category: 'stationery',
    skinPack: 'retro-pop-stationery',
    uiPalette: 'mochi-cream',
    defaultWeather: 'clear',
    defaultCompanion: 'mochi_cat',
    defaultSoundPreset: 'Cozy Rainy Cafe',
    previewGradient: 'linear-gradient(135deg, #F4C430 0%, #FFE066 55%, #FF5C77 100%)',
    accentHex: '#FF5C77',
    sceneType: 'stationery_polka',
    hotspots: [
      { id: 'retro_cam', label: 'Snap Retro Polaroid', nx: 0.88, ny: 0.80, radius: 36, sfx: 'radio_click', reaction: 'Click! Keep smiling today!', emoji: '📷' },
    ],
    dayPalette: {
      skyTop: 0xf4c430, skyBottom: 0xf9d65c, farLayer: 0xe6b422, midLayer: 0xffd6e0,
      deskColor: 0xffe082, deskTrim: 0x2d232e, windowGlow: 0xfffdf7, lampGlow: 0xff5c77, lampAlpha: 0.15, isDark: false,
    },
    nightPalette: {
      skyTop: 0xd9a724, skyBottom: 0xebb936, farLayer: 0xc29319, midLayer: 0xffd6e0,
      deskColor: 0xe6b83a, deskTrim: 0x2d232e, windowGlow: 0xfffdf7, lampGlow: 0xff5c77, lampAlpha: 0.25, isDark: false,
    },
  },
  {
    id: 'coquette_pink_scrapbook',
    name: 'Coquette Pink Scrapbook',
    tagline: 'Soft rose collage, bows, ribbons & dreamy diary',
    styleLabel: 'Soft Girly Collage',
    category: 'stationery',
    skinPack: 'coquette-scrapbook',
    uiPalette: 'mochi-cream',
    defaultWeather: 'sakura',
    defaultCompanion: 'mochi_cat',
    defaultSoundPreset: 'Cozy Rainy Cafe',
    previewGradient: 'linear-gradient(135deg, #FFF7FA 0%, #FFE3EE 55%, #F06595 100%)',
    accentHex: '#F06595',
    sceneType: 'stationery_coquette',
    hotspots: [
      { id: 'ribbon_bow', label: 'Tie Satin Ribbon', nx: 0.86, ny: 0.78, radius: 36, sfx: 'sticky_peel', reaction: 'LOVE LOVE LOVE ~', emoji: '🎀' },
    ],
    dayPalette: {
      skyTop: 0xfff7fa, skyBottom: 0xffeef5, farLayer: 0xffd6e7, midLayer: 0xffc2d4,
      deskColor: 0xffe3ee, deskTrim: 0xf06595, windowGlow: 0xffffff, lampGlow: 0xf06595, lampAlpha: 0.14, isDark: false,
    },
    nightPalette: {
      skyTop: 0xffeaf2, skyBottom: 0xffd9e8, farLayer: 0xffc2d4, midLayer: 0xfbb6ce,
      deskColor: 0xfad2e1, deskTrim: 0xe64980, windowGlow: 0xffffff, lampGlow: 0xf06595, lampAlpha: 0.20, isDark: false,
    },
  },
  {
    id: 'bauhaus_studio_grid',
    name: 'Bauhaus Studio Grid',
    tagline: 'Architectural graph paper & bold primary geometry',
    styleLabel: 'Modern Geometric Pop',
    category: 'stationery',
    skinPack: 'bauhaus-grid',
    uiPalette: 'mochi-cream',
    defaultWeather: 'clear',
    defaultCompanion: 'shiba_inu',
    defaultSoundPreset: 'Deep Coding Focus',
    previewGradient: 'linear-gradient(135deg, #F7F5EE 0%, #2563EB 55%, #E11D48 100%)',
    accentHex: '#E11D48',
    sceneType: 'stationery_bauhaus',
    hotspots: [
      { id: 'bauhaus_shape', label: 'Flip Geometry Block', nx: 0.87, ny: 0.78, radius: 36, sfx: 'radio_click', reaction: 'Form follows cozy function!', emoji: '🔺' },
    ],
    dayPalette: {
      skyTop: 0xf7f5ee, skyBottom: 0xf1efe7, farLayer: 0x2563eb, midLayer: 0xeab308,
      deskColor: 0xedeae0, deskTrim: 0x18181b, windowGlow: 0xffffff, lampGlow: 0xe11d48, lampAlpha: 0.14, isDark: false,
    },
    nightPalette: {
      skyTop: 0xeeebe1, skyBottom: 0xe4e0d3, farLayer: 0x1d4ed8, midLayer: 0xca8a04,
      deskColor: 0xe2ded0, deskTrim: 0x18181b, windowGlow: 0xffffff, lampGlow: 0xe11d48, lampAlpha: 0.18, isDark: false,
    },
  },
  {
    id: 'y2k_smiley_monitor',
    name: 'Y2K Smiley Monitor',
    tagline: 'Checkered baby-blue paper, smiley CRT & stars',
    styleLabel: 'Nostalgic Grid Pop',
    category: 'stationery',
    skinPack: 'retro-pop-stationery',
    uiPalette: 'mochi-cream',
    defaultWeather: 'clear',
    defaultCompanion: 'shiba_inu',
    defaultSoundPreset: 'Deep Coding Focus',
    previewGradient: 'linear-gradient(135deg, #DBEAFE 0%, #93C5FD 55%, #FDE047 100%)',
    accentHex: '#2563EB',
    sceneType: 'stationery_y2k',
    hotspots: [
      { id: 'crt_smile', label: 'Boop Smiley CRT', nx: 0.86, ny: 0.79, radius: 38, sfx: 'key_click', reaction: 'Y2K Happy Energy 100%!', emoji: '🙂' },
    ],
    dayPalette: {
      skyTop: 0xdbeafe, skyBottom: 0xeff6ff, farLayer: 0x93c5fd, midLayer: 0xfde047,
      deskColor: 0xbfdbfe, deskTrim: 0x1e293b, windowGlow: 0xffffff, lampGlow: 0xfde047, lampAlpha: 0.2, isDark: false,
    },
    nightPalette: {
      skyTop: 0xc7dcf9, skyBottom: 0xdbeafe, farLayer: 0x60a5fa, midLayer: 0xfacc15,
      deskColor: 0x93c5fd, deskTrim: 0x1e293b, windowGlow: 0xffffff, lampGlow: 0xfacc15, lampAlpha: 0.25, isDark: false,
    },
  },
  {
    id: 'study_pennant_party',
    name: 'Study Pennant Party',
    tagline: 'Dot-grid journal with colorful study bunting flags',
    styleLabel: 'Cozy Bullet Journal',
    category: 'stationery',
    skinPack: 'retro-pop-stationery',
    uiPalette: 'mochi-cream',
    defaultWeather: 'clear',
    defaultCompanion: 'mochi_cat',
    defaultSoundPreset: 'Matcha Forest Zen',
    previewGradient: 'linear-gradient(135deg, #FFFBEB 0%, #FDE68A 55%, #6EE7B7 100%)',
    accentHex: '#FF7B9C',
    sceneType: 'stationery_pennant',
    hotspots: [
      { id: 'study_lamp', label: 'Warm Desk Lamp', nx: 0.87, ny: 0.78, radius: 36, sfx: 'radio_click', reaction: 'Study party mode ON!', emoji: '🚩' },
    ],
    dayPalette: {
      skyTop: 0xfffdf5, skyBottom: 0xfef9e7, farLayer: 0xfde68a, midLayer: 0xa7f3d0,
      deskColor: 0xfdf2d0, deskTrim: 0x3b2b25, windowGlow: 0xffffff, lampGlow: 0xff9f1c, lampAlpha: 0.2, isDark: false,
    },
    nightPalette: {
      skyTop: 0xfaf3dd, skyBottom: 0xf5ebd0, farLayer: 0xfcd34d, midLayer: 0x6ee7b7,
      deskColor: 0xf3e5ba, deskTrim: 0x3b2b25, windowGlow: 0xffffff, lampGlow: 0xff9f1c, lampAlpha: 0.3, isDark: false,
    },
  },
  {
    id: 'dark_forest_malam',
    name: 'Dark Forest Malam Ini',
    tagline: 'Deep pine charcoal, amber desk lamp & fireflies',
    styleLabel: 'Cozy Dark Stationery',
    category: 'stationery',
    skinPack: 'dark-forest-study',
    uiPalette: 'midnight-matcha',
    defaultWeather: 'fireflies',
    defaultCompanion: 'little_ghost',
    defaultSoundPreset: 'Midnight Hearth',
    previewGradient: 'linear-gradient(135deg, #18211D 0%, #26352E 55%, #F0B429 100%)',
    accentHex: '#F0B429',
    sceneType: 'stationery_dark_forest',
    hotspots: [
      { id: 'amber_lamp', label: 'Adjust Desk Lamp', nx: 0.86, ny: 0.78, radius: 38, sfx: 'radio_click', reaction: 'Warm amber glow for late night focus.', emoji: '🕯️' },
    ],
    dayPalette: {
      skyTop: 0x18211d, skyBottom: 0x223029, farLayer: 0x1e2b25, midLayer: 0x2d3f37,
      deskColor: 0x26352e, deskTrim: 0xf0b429, windowGlow: 0xf5efe6, lampGlow: 0xf0b429, lampAlpha: 0.45, isDark: true,
    },
    nightPalette: {
      skyTop: 0x101714, skyBottom: 0x18211d, farLayer: 0x151e1a, midLayer: 0x223029,
      deskColor: 0x1d2722, deskTrim: 0xf0b429, windowGlow: 0xf5efe6, lampGlow: 0xf0b429, lampAlpha: 0.65, isDark: true,
    },
  },
  {
    id: 'sakura_bento_journal',
    name: 'Sakura Bento Journal',
    tagline: 'Soft pink washi paper, plaid tape & cherry blossoms',
    styleLabel: 'Japanese Stationery',
    category: 'stationery',
    skinPack: 'coquette-scrapbook',
    uiPalette: 'mochi-cream',
    defaultWeather: 'sakura',
    defaultCompanion: 'mochi_cat',
    defaultSoundPreset: 'Matcha Forest Zen',
    previewGradient: 'linear-gradient(135deg, #FFE4EC 0%, #FFC2D4 55%, #FF8FA3 100%)',
    accentHex: '#FF758F',
    sceneType: 'stationery_sakura',
    hotspots: [
      { id: 'sakura_seal', label: 'Stamp Sakura Seal', nx: 0.86, ny: 0.78, radius: 36, sfx: 'sticky_peel', reaction: 'Blooming sakura energy!', emoji: '🌸' },
    ],
    dayPalette: {
      skyTop: 0xfff0f5, skyBottom: 0xffe4ec, farLayer: 0xffccd5, midLayer: 0xffb3c1,
      deskColor: 0xffe5ec, deskTrim: 0xff758f, windowGlow: 0xffffff, lampGlow: 0xff758f, lampAlpha: 0.16, isDark: false,
    },
    nightPalette: {
      skyTop: 0xffe0eb, skyBottom: 0xffccd5, farLayer: 0xffb3c1, midLayer: 0xff8fa3,
      deskColor: 0xffd6e0, deskTrim: 0xc9184a, windowGlow: 0xffffff, lampGlow: 0xff758f, lampAlpha: 0.24, isDark: false,
    },
  },
  {
    id: 'matcha_grid_planner',
    name: 'Matcha Grid Planner',
    tagline: 'Calm sage graph paper, cream cards & iced matcha',
    styleLabel: 'Calm Sage Minimalist',
    category: 'stationery',
    skinPack: 'bauhaus-grid',
    uiPalette: 'mochi-cream',
    defaultWeather: 'leaves',
    defaultCompanion: 'capybara',
    defaultSoundPreset: 'Matcha Forest Zen',
    previewGradient: 'linear-gradient(135deg, #E9F5DB 0%, #CFE1B9 55%, #718355 100%)',
    accentHex: '#588157',
    sceneType: 'stationery_matcha',
    hotspots: [
      { id: 'iced_matcha', label: 'Sip Iced Matcha', nx: 0.86, ny: 0.78, radius: 36, sfx: 'water_drop', reaction: 'Cool, calm & razor-focused ~', emoji: '🍵' },
    ],
    dayPalette: {
      skyTop: 0xe9f5db, skyBottom: 0xf4f9ed, farLayer: 0xcfe1b9, midLayer: 0xb5c99a,
      deskColor: 0xdde5b6, deskTrim: 0x3a5a40, windowGlow: 0xffffff, lampGlow: 0x588157, lampAlpha: 0.15, isDark: false,
    },
    nightPalette: {
      skyTop: 0xd8ead0, skyBottom: 0xe9f5db, farLayer: 0xb5c99a, midLayer: 0x97a97c,
      deskColor: 0xcfe1b9, deskTrim: 0x344e41, windowGlow: 0xffffff, lampGlow: 0x588157, lampAlpha: 0.22, isDark: false,
    },
  },
  {
    id: 'blueberry_milk_memo',
    name: 'Blueberry Milk Memo',
    tagline: 'Korean pastel sky-blue memo windows & smiling clouds',
    styleLabel: 'Korean Pastel Desk',
    category: 'stationery',
    skinPack: 'coquette-scrapbook',
    uiPalette: 'mochi-cream',
    defaultWeather: 'clear',
    defaultCompanion: 'axolotl',
    defaultSoundPreset: 'Cozy Rainy Cafe',
    previewGradient: 'linear-gradient(135deg, #E0F2FE 0%, #BAE6FD 55%, #7DD3FC 100%)',
    accentHex: '#38BDF8',
    sceneType: 'stationery_blueberry',
    hotspots: [
      { id: 'cloud_puff', label: 'Poke Smiling Cloud', nx: 0.86, ny: 0.78, radius: 36, sfx: 'cat_meow', reaction: 'Fluffy cloud wishes you a great day!', emoji: '☁️' },
    ],
    dayPalette: {
      skyTop: 0xe0f2fe, skyBottom: 0xf0f9ff, farLayer: 0xbae6fd, midLayer: 0x7dd3fc,
      deskColor: 0xe0f2fe, deskTrim: 0x0284c7, windowGlow: 0xffffff, lampGlow: 0x38bdf8, lampAlpha: 0.15, isDark: false,
    },
    nightPalette: {
      skyTop: 0xbae6fd, skyBottom: 0xe0f2fe, farLayer: 0x7dd3fc, midLayer: 0x38bdf8,
      deskColor: 0xbae6fd, deskTrim: 0x0369a1, windowGlow: 0xffffff, lampGlow: 0x38bdf8, lampAlpha: 0.22, isDark: false,
    },
  },
  {
    id: 'vintage_kraft_corkboard',
    name: 'Vintage Kraft Corkboard',
    tagline: 'Warm kraft pinboard with red/gold pushpins',
    styleLabel: 'Warm Tactile Board',
    category: 'stationery',
    skinPack: 'retro-pop-stationery',
    uiPalette: 'mochi-cream',
    defaultWeather: 'leaves',
    defaultCompanion: 'red_panda',
    defaultSoundPreset: 'Midnight Hearth',
    previewGradient: 'linear-gradient(135deg, #DDB892 0%, #E6CCB2 55%, #B08968 100%)',
    accentHex: '#BC4749',
    sceneType: 'stationery_corkboard',
    hotspots: [
      { id: 'pushpin', label: 'Pin Creative Idea', nx: 0.86, ny: 0.78, radius: 36, sfx: 'sticky_peel', reaction: 'Pinned cleanly to your kraft board!', emoji: '📌' },
    ],
    dayPalette: {
      skyTop: 0xdcb892, skyBottom: 0xe6ccb2, farLayer: 0xc69c72, midLayer: 0xb08968,
      deskColor: 0xd5b08c, deskTrim: 0x4a352d, windowGlow: 0xfff8f0, lampGlow: 0xbc4749, lampAlpha: 0.18, isDark: false,
    },
    nightPalette: {
      skyTop: 0xc69c72, skyBottom: 0xd5b08c, farLayer: 0xb08968, midLayer: 0x9c6644,
      deskColor: 0xb88f68, deskTrim: 0x3b2b25, windowGlow: 0xfff8f0, lampGlow: 0xbc4749, lampAlpha: 0.25, isDark: false,
    },
  },
  {
    id: 'lavender_dream_diary',
    name: 'Lavender Dream Diary',
    tagline: 'Dreamy lilac gradients, crescent moons & starry sparkle',
    styleLabel: 'Soft Aesthetic Pastel',
    category: 'stationery',
    skinPack: 'coquette-scrapbook',
    uiPalette: 'mochi-cream',
    defaultWeather: 'fireflies',
    defaultCompanion: 'little_ghost',
    defaultSoundPreset: 'Midnight Hearth',
    previewGradient: 'linear-gradient(135deg, #F3E8FF 0%, #E9D5FF 55%, #C084FC 100%)',
    accentHex: '#9333EA',
    sceneType: 'stationery_lavender',
    hotspots: [
      { id: 'crescent', label: 'Twinkle Starlight', nx: 0.86, ny: 0.78, radius: 36, sfx: 'pomo_finish', reaction: 'Soft lavender stardust ~', emoji: '🌙' },
    ],
    dayPalette: {
      skyTop: 0xf3e8ff, skyBottom: 0xfaf5ff, farLayer: 0xe9d5ff, midLayer: 0xd8b4fe,
      deskColor: 0xf3e8ff, deskTrim: 0x7e22ce, windowGlow: 0xffffff, lampGlow: 0xa855f7, lampAlpha: 0.16, isDark: false,
    },
    nightPalette: {
      skyTop: 0xe9d5ff, skyBottom: 0xf3e8ff, farLayer: 0xd8b4fe, midLayer: 0xc084fc,
      deskColor: 0xe9d5ff, deskTrim: 0x6b21a8, windowGlow: 0xffffff, lampGlow: 0xa855f7, lampAlpha: 0.24, isDark: false,
    },
  },
  {
    id: 'monochrome_muji_grid',
    name: 'Monochrome Muji Grid',
    tagline: 'Ultra-clean Swiss paper grid with crisp ink focus',
    styleLabel: 'Ultra-Clean Ambis',
    category: 'stationery',
    skinPack: 'bauhaus-grid',
    uiPalette: 'mochi-cream',
    defaultWeather: 'clear',
    defaultCompanion: 'mochi_cat',
    defaultSoundPreset: 'Deep Coding Focus',
    previewGradient: 'linear-gradient(135deg, #F4F4F5 0%, #E4E4E7 60%, #DC2626 100%)',
    accentHex: '#DC2626',
    sceneType: 'stationery_muji',
    hotspots: [
      { id: 'ink_pen', label: 'Click Fountain Pen', nx: 0.86, ny: 0.78, radius: 36, sfx: 'key_click', reaction: 'Zero distractions. Pure flow.', emoji: '🖋️' },
    ],
    dayPalette: {
      skyTop: 0xf4f4f5, skyBottom: 0xfafafa, farLayer: 0xe4e4e7, midLayer: 0xd4d4d8,
      deskColor: 0xeeeeee, deskTrim: 0x18181b, windowGlow: 0xffffff, lampGlow: 0xdc2626, lampAlpha: 0.12, isDark: false,
    },
    nightPalette: {
      skyTop: 0xe4e4e7, skyBottom: 0xf4f4f5, farLayer: 0xd4d4d8, midLayer: 0xa1a1aa,
      deskColor: 0xe4e4e7, deskTrim: 0x18181b, windowGlow: 0xffffff, lampGlow: 0xdc2626, lampAlpha: 0.16, isDark: false,
    },
  },
  // ============================================================================
  // v3.0 MATERIAL, CRAFT, PHOTO WALL & SEASONAL EXPANSION (14 NEW THEMES -> 38 TOTAL)
  // ============================================================================
  {
    id: 'gabus_denim',
    name: 'Gabus Denim',
    tagline: 'Papan gabus hangat dengan kantong denim berjahit benang emas',
    styleLabel: 'Craft & Denim Pocket',
    category: 'cork_photo',
    skinPack: 'corkboard-denim-craft',
    defaultGadgetSkin: 'kamera_kenangan',
    defaultPosterLine1: 'Cintai diri sendiri,',
    defaultPosterLine2: 'setiap hari ✨',
    photoSlotCount: 2,
    photoLayout: 'polaroid2',
    hasPoster: true,
    hasEffects: true,
    hasBinderClip: true,
    uiPalette: 'mochi-cream',
    defaultWeather: 'clear',
    defaultCompanion: 'mochi_cat',
    defaultSoundPreset: 'Cozy Rainy Cafe',
    previewGradient: 'linear-gradient(135deg, #C89B6E 0%, #DFB892 52%, #3B5578 100%)',
    accentHex: '#3B5578',
    sceneType: 'craft_denim_cork',
    hotspots: [
      { id: 'pocket_tag', label: 'Sentuh Kantong Denim SPECIAL', nx: 0.85, ny: 0.78, radius: 42, sfx: 'camera_shutter', reaction: 'Jeans patch berkilau! Waktunya simpan kenangan.', emoji: '👖' },
    ],
    dayPalette: {
      skyTop: 0xc89b6e, skyBottom: 0xd9ad82, farLayer: 0xb08458, midLayer: 0x3b5578,
      deskColor: 0xc89b6e, deskTrim: 0x3b5578, windowGlow: 0xfff8f0, lampGlow: 0xe8c07d, lampAlpha: 0.22, isDark: false,
    },
    nightPalette: {
      skyTop: 0xa67c52, skyBottom: 0x8f6640, farLayer: 0x735032, midLayer: 0x2a3f5c,
      deskColor: 0x9b7048, deskTrim: 0x2a3f5c, windowGlow: 0xfff3e0, lampGlow: 0xe8c07d, lampAlpha: 0.28, isDark: false,
    },
  },
  {
    id: 'papan_gabus_polaroid',
    name: 'Papan Gabus Polaroid',
    tagline: 'Strip photobooth 3-shot & 4 polaroid tergantung jepitan kayu',
    styleLabel: 'Memory Corkboard (7 Foto)',
    category: 'cork_photo',
    skinPack: 'corkboard-denim-craft',
    defaultGadgetSkin: 'starry_mini',
    defaultPosterLine1: 'Momen kecil,',
    defaultPosterLine2: 'kebahagiaan besar',
    photoSlotCount: 7,
    photoLayout: 'strip_plus_twine7',
    hasPoster: true,
    hasEffects: true,
    hasBinderClip: true,
    uiPalette: 'mochi-cream',
    defaultWeather: 'clear',
    defaultCompanion: 'mochi_cat',
    defaultSoundPreset: 'Cozy Rainy Cafe',
    previewGradient: 'linear-gradient(135deg, #D4A373 0%, #FAEDCD 60%, #D94848 100%)',
    accentHex: '#D94848',
    sceneType: 'craft_memory_cork',
    hotspots: [
      { id: 'cork_pin', label: 'Tekan Pin Bintang', nx: 0.50, ny: 0.20, radius: 34, sfx: 'sticky_peel', reaction: 'Klik setiap bingkai foto untuk isi kenanganmu!', emoji: '📷' },
    ],
    dayPalette: {
      skyTop: 0xc89b6e, skyBottom: 0xddb892, farLayer: 0xb08968, midLayer: 0x8c6239,
      deskColor: 0xc89b6e, deskTrim: 0x5c3e24, windowGlow: 0xfff8f0, lampGlow: 0xd94848, lampAlpha: 0.18, isDark: false,
    },
    nightPalette: {
      skyTop: 0x9c7248, skyBottom: 0xb08458, farLayer: 0x7f5539, midLayer: 0x5c3e24,
      deskColor: 0x9c7248, deskTrim: 0x4a321d, windowGlow: 0xfff8f0, lampGlow: 0xd94848, lampAlpha: 0.24, isDark: false,
    },
  },
  {
    id: 'natal_gabus',
    name: 'Natal Gabus',
    tagline: 'Pohon Natal lampu kelap-kelip, tartan merah-hijau & prangko NATAL',
    styleLabel: 'Festive Christmas Cork',
    category: 'seasonal',
    skinPack: 'festive-christmas-cork',
    defaultGadgetSkin: 'fokus_fm',
    defaultPosterLine1: 'damai di hati,',
    defaultPosterLine2: 'hangat di meja 🎄',
    photoSlotCount: 2,
    photoLayout: 'polaroid2',
    hasPoster: true,
    hasEffects: true,
    hasBinderClip: true,
    uiPalette: 'mochi-cream',
    defaultWeather: 'snow',
    defaultCompanion: 'mochi_cat',
    defaultSoundPreset: 'Midnight Hearth',
    previewGradient: 'linear-gradient(135deg, #1F5C3B 0%, #C49363 52%, #C92A2A 100%)',
    accentHex: '#C92A2A',
    sceneType: 'craft_christmas_cork',
    hotspots: [
      { id: 'xmas_lights', label: 'Nyalakan Lampu Pohon Natal', nx: 0.84, ny: 0.72, radius: 44, sfx: 'pomo_finish', reaction: 'Ho ho! Lampu Natal berkelip hangat ✨', emoji: '🎄' },
    ],
    dayPalette: {
      skyTop: 0xc49363, skyBottom: 0xd4a373, farLayer: 0x1f5c3b, midLayer: 0xc92a2a,
      deskColor: 0xc49363, deskTrim: 0x1f5c3b, windowGlow: 0xfff8f0, lampGlow: 0xe6a919, lampAlpha: 0.26, isDark: false,
    },
    nightPalette: {
      skyTop: 0x8f663e, skyBottom: 0xa67a4e, farLayer: 0x15442b, midLayer: 0xa61e1e,
      deskColor: 0x8f663e, deskTrim: 0x15442b, windowGlow: 0xfff3d1, lampGlow: 0xe6a919, lampAlpha: 0.34, isDark: false,
    },
  },
  {
    id: 'minimal_hitam_crt',
    name: 'Minimal Hitam CRT',
    tagline: 'Monitor CRT monokrom ultra-bersih nol distraksi untuk fokus malam',
    styleLabel: 'Developer Minimal Dark',
    category: 'minimal_dark',
    skinPack: 'minimal-hitam-crt',
    defaultGadgetSkin: 'crt_terminal',
    defaultPosterLine1: 'focus > noise',
    defaultPosterLine2: 'build calmly tonight.',
    photoSlotCount: 1,
    photoLayout: 'polaroid1',
    hasPoster: true,
    hasEffects: false,
    hasBinderClip: false,
    uiPalette: 'midnight-matcha',
    defaultWeather: 'clear',
    defaultCompanion: 'little_ghost',
    defaultSoundPreset: 'Deep Coding Focus',
    previewGradient: 'linear-gradient(135deg, #0D1117 0%, #161C26 65%, #38BDF8 100%)',
    accentHex: '#38BDF8',
    sceneType: 'minimal_crt_dark',
    hotspots: [
      { id: 'crt_power', label: 'Toggle Phosphor Glow', nx: 0.50, ny: 0.52, radius: 46, sfx: 'radio_click', reaction: 'CRT monitor siap menemani sesi kodingmu.', emoji: '🖥️' },
    ],
    dayPalette: {
      skyTop: 0x0d1117, skyBottom: 0x111827, farLayer: 0x161c26, midLayer: 0x1f2937,
      deskColor: 0x0b0f14, deskTrim: 0x38bdf8, windowGlow: 0x38bdf8, lampGlow: 0x4ade80, lampAlpha: 0.20, isDark: true,
    },
    nightPalette: {
      skyTop: 0x090c10, skyBottom: 0x0d1117, farLayer: 0x141a23, midLayer: 0x1c2430,
      deskColor: 0x080b0f, deskTrim: 0x38bdf8, windowGlow: 0x38bdf8, lampGlow: 0x4ade80, lampAlpha: 0.24, isDark: true,
    },
  },
  {
    id: 'pegboard_kuning',
    name: 'Pegboard Kuning',
    tagline: 'Papan pegboard berlubang kuning hangat ala meja belajar modern',
    styleLabel: 'Pegboard Stationery Pop',
    category: 'stationery',
    skinPack: 'retro-pop-stationery',
    defaultGadgetSkin: 'fokus_fm',
    defaultPosterLine1: 'pelan-pelan',
    defaultPosterLine2: 'yang penting jalan',
    photoSlotCount: 2,
    photoLayout: 'polaroid2',
    hasPoster: true,
    hasEffects: false,
    hasBinderClip: true,
    uiPalette: 'mochi-cream',
    defaultWeather: 'clear',
    defaultCompanion: 'shiba_mini',
    defaultSoundPreset: 'Cozy Rainy Cafe',
    previewGradient: 'linear-gradient(135deg, #FDE047 0%, #FACC15 65%, #FF5B37 100%)',
    accentHex: '#FF5B37',
    sceneType: 'craft_pegboard_yellow',
    hotspots: [
      { id: 'peg_hook', label: 'Rapikan Pengait Pegboard', nx: 0.50, ny: 0.18, radius: 36, sfx: 'key_click', reaction: 'Pegboard rapi, pikiran jernih!', emoji: '📌' },
    ],
    dayPalette: {
      skyTop: 0xfde047, skyBottom: 0xfef08a, farLayer: 0xeab308, midLayer: 0xfacc15,
      deskColor: 0xfef3c7, deskTrim: 0x2b1e1a, windowGlow: 0xffffff, lampGlow: 0xff5b37, lampAlpha: 0.16, isDark: false,
    },
    nightPalette: {
      skyTop: 0xca8a04, skyBottom: 0xeab308, farLayer: 0xa16207, midLayer: 0xca8a04,
      deskColor: 0xfde68a, deskTrim: 0x2b1e1a, windowGlow: 0xfff8e7, lampGlow: 0xff5b37, lampAlpha: 0.22, isDark: false,
    },
  },
  {
    id: 'dinding_galeri',
    name: 'Dinding Galeri',
    tagline: 'Ruang pamer mini dinding krem hangat untuk 6 bingkai kenangan',
    styleLabel: 'Gallery Wall (6 Foto)',
    category: 'cork_photo',
    skinPack: 'coquette-scrapbook',
    defaultGadgetSkin: 'kamera_kenangan',
    defaultPosterLine1: 'Koleksi Momen',
    defaultPosterLine2: 'di sepanjang tahun',
    photoSlotCount: 6,
    photoLayout: 'gallery6',
    hasPoster: true,
    hasEffects: false,
    hasBinderClip: false,
    uiPalette: 'mochi-cream',
    defaultWeather: 'sakura',
    defaultCompanion: 'mochi_cat',
    defaultSoundPreset: 'Quiet Library Morning',
    previewGradient: 'linear-gradient(135deg, #FBF6EE 0%, #EFE4D4 62%, #B5838D 100%)',
    accentHex: '#B5838D',
    sceneType: 'craft_gallery_wall',
    hotspots: [
      { id: 'gallery_lamp', label: 'Nyalakan Lampu Sorot Galeri', nx: 0.50, ny: 0.16, radius: 40, sfx: 'camera_shutter', reaction: 'Sorotan hangat menerangi 6 bingkaimu!', emoji: '🖼️' },
    ],
    dayPalette: {
      skyTop: 0xfbf6ee, skyBottom: 0xf3eadc, farLayer: 0xe7dccb, midLayer: 0xd6c7b2,
      deskColor: 0xe9decb, deskTrim: 0x6d597a, windowGlow: 0xffffff, lampGlow: 0xffd166, lampAlpha: 0.18, isDark: false,
    },
    nightPalette: {
      skyTop: 0xded3c1, skyBottom: 0xebe2d3, farLayer: 0xc9bba6, midLayer: 0xb8a892,
      deskColor: 0xd6c9b4, deskTrim: 0x4a3f55, windowGlow: 0xfff8ea, lampGlow: 0xffd166, lampAlpha: 0.26, isDark: false,
    },
  },
  {
    id: 'walkman_garis_hijau',
    name: 'Walkman Garis Hijau',
    tagline: 'Split notebook garis sage-putih dengan Walkman LAGI DIPUTAR & gabus',
    styleLabel: 'Vintage Mint Walkman',
    category: 'stationery',
    skinPack: 'corkboard-denim-craft',
    defaultGadgetSkin: 'lagi_diputar',
    defaultPosterLine1: 'Lagu tenang,',
    defaultPosterLine2: 'kerjaan selesai ♪',
    photoSlotCount: 1,
    photoLayout: 'polaroid1',
    hasPoster: true,
    hasEffects: true,
    hasBinderClip: true,
    uiPalette: 'mochi-cream',
    defaultWeather: 'leaves',
    defaultCompanion: 'mochi_cat',
    defaultSoundPreset: 'Cozy Rainy Cafe',
    previewGradient: 'linear-gradient(135deg, #A3B18A 0%, #E9F0E6 50%, #C89B6E 100%)',
    accentHex: '#3A5A40',
    sceneType: 'craft_vintage_mint',
    hotspots: [
      { id: 'cassette_play', label: 'Putar Pita Kaset', nx: 0.22, ny: 0.55, radius: 38, sfx: 'radio_click', reaction: 'Kaset berputar lembut di latar belakang 🎧', emoji: '📼' },
    ],
    dayPalette: {
      skyTop: 0xd8e2dc, skyBottom: 0xc89b6e, farLayer: 0xa3b18a, midLayer: 0x588157,
      deskColor: 0xc89b6e, deskTrim: 0x3a5a40, windowGlow: 0xffffff, lampGlow: 0xa3b18a, lampAlpha: 0.16, isDark: false,
    },
    nightPalette: {
      skyTop: 0xa3b18a, skyBottom: 0x9c7248, farLayer: 0x588157, midLayer: 0x3a5a40,
      deskColor: 0x9c7248, deskTrim: 0x2d4732, windowGlow: 0xf4f7f2, lampGlow: 0xa3b18a, lampAlpha: 0.24, isDark: false,
    },
  },
  {
    id: 'kamar_boba',
    name: 'Kamar Boba',
    tagline: 'Susu gula aren lembut dengan gelembung boba mengambang manis',
    styleLabel: 'Boba Milk Tea Room',
    category: 'living',
    skinPack: 'mochi-glass',
    defaultGadgetSkin: 'starry_mini',
    defaultPosterLine1: 'sedikit manis',
    defaultPosterLine2: 'untuk hari sibukmu 🧋',
    photoSlotCount: 1,
    photoLayout: 'polaroid1',
    hasPoster: true,
    hasEffects: true,
    hasBinderClip: false,
    uiPalette: 'mochi-cream',
    defaultWeather: 'bubbles',
    defaultCompanion: 'capybara',
    defaultSoundPreset: 'Cozy Rainy Cafe',
    previewGradient: 'linear-gradient(135deg, #F5E6D3 0%, #DDB892 55%, #7F5539 100%)',
    accentHex: '#9C6644',
    sceneType: 'craft_boba_room',
    hotspots: [
      { id: 'boba_straw', label: 'Aduk Brown Sugar Boba', nx: 0.74, ny: 0.74, radius: 40, sfx: 'water_drop', reaction: 'Slurp! Brown sugar boba segar memberi energi +10!', emoji: '🧋' },
    ],
    dayPalette: {
      skyTop: 0xf5e6d3, skyBottom: 0xedd5b8, farLayer: 0xddb892, midLayer: 0xb08968,
      deskColor: 0xd4a373, deskTrim: 0x7f5539, windowGlow: 0xfff8ed, lampGlow: 0xf4a261, lampAlpha: 0.24, isDark: false,
    },
    nightPalette: {
      skyTop: 0x4a3525, skyBottom: 0x3b281c, farLayer: 0x5c402c, midLayer: 0x7f5539,
      deskColor: 0x6b4423, deskTrim: 0x3b2314, windowGlow: 0xffd166, lampGlow: 0xf4a261, lampAlpha: 0.36, isDark: true,
    },
  },
  {
    id: 'kabin_gunung',
    name: 'Kabin Gunung',
    tagline: 'Jendela kayu pinus menatap puncak bersalju & lentera perapian',
    styleLabel: 'Alpine Cozy Cabin',
    category: 'living',
    skinPack: 'dark-forest-study',
    defaultGadgetSkin: 'fokus_fm',
    defaultPosterLine1: 'hening di puncak,',
    defaultPosterLine2: 'hangat di dalam kabin',
    photoSlotCount: 1,
    photoLayout: 'polaroid1',
    hasPoster: true,
    hasEffects: true,
    hasBinderClip: false,
    uiPalette: 'midnight-matcha',
    defaultWeather: 'snow',
    defaultCompanion: 'red_panda',
    defaultSoundPreset: 'Midnight Hearth',
    previewGradient: 'linear-gradient(135deg, #2B2D42 0%, #4A5759 55%, #E09F3E 100%)',
    accentHex: '#E09F3E',
    sceneType: 'craft_alpine_cabin',
    hotspots: [
      { id: 'hearth', label: 'Besarkan Api Kabin', nx: 0.78, ny: 0.74, radius: 42, sfx: 'water_drop', reaction: 'Krak-kruk! Api kayu pinus menghangatkan kabin.', emoji: '🔥' },
    ],
    dayPalette: {
      skyTop: 0x90a4ae, skyBottom: 0xcfd8dc, farLayer: 0x607d8b, midLayer: 0x455a64,
      deskColor: 0x8d6e63, deskTrim: 0x4e342e, windowGlow: 0xeceff1, lampGlow: 0xffb703, lampAlpha: 0.26, isDark: true,
    },
    nightPalette: {
      skyTop: 0x16202a, skyBottom: 0x263238, farLayer: 0x1c2730, midLayer: 0x2d3b45,
      deskColor: 0x5d4037, deskTrim: 0x3e2723, windowGlow: 0x78909c, lampGlow: 0xffb703, lampAlpha: 0.42, isDark: true,
    },
  },
  {
    id: 'studio_musik',
    name: 'Studio Musik',
    tagline: 'Loteng vinyl & synthesizer dengan piringan hitam & rak kaset',
    styleLabel: 'Vinyl & Synth Loft',
    category: 'living',
    skinPack: 'dark-forest-study',
    defaultGadgetSkin: 'lagi_diputar',
    defaultPosterLine1: 'Putar vinyl,',
    defaultPosterLine2: 'temukan irama fokusmu 🎧',
    photoSlotCount: 2,
    photoLayout: 'polaroid2',
    hasPoster: true,
    hasEffects: true,
    hasBinderClip: false,
    uiPalette: 'midnight-matcha',
    defaultWeather: 'fireflies',
    defaultCompanion: 'mochi_cat',
    defaultSoundPreset: 'Lo-Fi Study Beats',
    previewGradient: 'linear-gradient(135deg, #1E1B2E 0%, #3F2E56 58%, #F77F00 100%)',
    accentHex: '#F77F00',
    sceneType: 'craft_music_studio',
    hotspots: [
      { id: 'turntable', label: 'Putar Piringan Hitam', nx: 0.72, ny: 0.72, radius: 42, sfx: 'radio_click', reaction: 'Vinyl berputar mulus, lo-fi hangat mengisi ruang.', emoji: '💿' },
    ],
    dayPalette: {
      skyTop: 0x2b2440, skyBottom: 0x3d315b, farLayer: 0x231d33, midLayer: 0x4b3b6e,
      deskColor: 0x6c464f, deskTrim: 0x2c1b22, windowGlow: 0xf77f00, lampGlow: 0xfcbf49, lampAlpha: 0.28, isDark: true,
    },
    nightPalette: {
      skyTop: 0x151221, skyBottom: 0x241e38, farLayer: 0x191528, midLayer: 0x33284d,
      deskColor: 0x4a2f35, deskTrim: 0x1f1215, windowGlow: 0xf77f00, lampGlow: 0xfcbf49, lampAlpha: 0.36, isDark: true,
    },
  },
  {
    id: 'retro_70an',
    name: 'Retro 70-an',
    tagline: 'Lengkung oranye terakota, mustard & alpukat groovy ala 1970-an',
    styleLabel: '70s Groovy Warmth',
    category: 'stationery',
    skinPack: 'retro-pop-stationery',
    defaultGadgetSkin: 'kamera_kenangan',
    defaultPosterLine1: 'Stay groovy,',
    defaultPosterLine2: 'keep blooming 🌼',
    photoSlotCount: 2,
    photoLayout: 'polaroid2',
    hasPoster: true,
    hasEffects: false,
    hasBinderClip: true,
    uiPalette: 'mochi-cream',
    defaultWeather: 'clear',
    defaultCompanion: 'capybara',
    defaultSoundPreset: 'Cozy Rainy Cafe',
    previewGradient: 'linear-gradient(135deg, #F4A261 0%, #E76F51 50%, #606C38 100%)',
    accentHex: '#D95D39',
    sceneType: 'craft_retro_70s',
    hotspots: [
      { id: 'lava_lamp', label: 'Sentuh Lava Lamp 70s', nx: 0.85, ny: 0.72, radius: 38, sfx: 'water_drop', reaction: 'Groovy waves bergerak tenang ✨', emoji: '🪩' },
    ],
    dayPalette: {
      skyTop: 0xfaf0ca, skyBottom: 0xf4d35e, farLayer: 0xee964b, midLayer: 0xf95738,
      deskColor: 0xead2ac, deskTrim: 0x5c3721, windowGlow: 0xffffff, lampGlow: 0xee964b, lampAlpha: 0.22, isDark: false,
    },
    nightPalette: {
      skyTop: 0xd9a05b, skyBottom: 0xc97b42, farLayer: 0xa44a3f, midLayer: 0x606c38,
      deskColor: 0xc2956e, deskTrim: 0x422819, windowGlow: 0xfff3d6, lampGlow: 0xf95738, lampAlpha: 0.28, isDark: false,
    },
  },
  {
    id: 'meja_gamer',
    name: 'Meja Gamer',
    tagline: 'Sudut desk neon cyan-violet gelap dengan HUD bersih beraksen RGB',
    styleLabel: 'Neon Synth Desk',
    category: 'minimal_dark',
    skinPack: 'minimal-hitam-crt',
    defaultGadgetSkin: 'crt_terminal',
    defaultPosterLine1: 'GG mode: ON',
    defaultPosterLine2: 'level up one quest at a time',
    photoSlotCount: 1,
    photoLayout: 'polaroid1',
    hasPoster: false,
    hasEffects: true,
    hasBinderClip: false,
    uiPalette: 'midnight-matcha',
    defaultWeather: 'fireflies',
    defaultCompanion: 'axolotl',
    defaultSoundPreset: 'Deep Coding Focus',
    previewGradient: 'linear-gradient(135deg, #0F172A 0%, #312E81 55%, #22D3EE 100%)',
    accentHex: '#22D3EE',
    sceneType: 'craft_gamer_neon',
    hotspots: [
      { id: 'rgb_strip', label: 'Ganti Denyut RGB', nx: 0.50, ny: 0.78, radius: 42, sfx: 'radio_click', reaction: 'Neon desk menyala presisi tanpa menyilaukan mata!', emoji: '🎮' },
    ],
    dayPalette: {
      skyTop: 0x0f172a, skyBottom: 0x1e1b4b, farLayer: 0x312e81, midLayer: 0x1e293b,
      deskColor: 0x090d16, deskTrim: 0x22d3ee, windowGlow: 0x22d3ee, lampGlow: 0xa855f7, lampAlpha: 0.30, isDark: true,
    },
    nightPalette: {
      skyTop: 0x080c17, skyBottom: 0x131130, farLayer: 0x1e1b4b, midLayer: 0x0f172a,
      deskColor: 0x05080f, deskTrim: 0x22d3ee, windowGlow: 0x22d3ee, lampGlow: 0xa855f7, lampAlpha: 0.36, isDark: true,
    },
  },
  {
    id: 'meja_teratai',
    name: 'Meja Teratai',
    tagline: 'Kolam hijau giok tenang dengan daun teratai & riak air meditatif',
    styleLabel: 'Lotus Pond Calm',
    category: 'living',
    skinPack: 'coquette-scrapbook',
    defaultGadgetSkin: 'ring_glass',
    defaultPosterLine1: 'tenang seperti air,',
    defaultPosterLine2: 'hadir di detik ini 🪷',
    photoSlotCount: 1,
    photoLayout: 'polaroid1',
    hasPoster: true,
    hasEffects: true,
    hasBinderClip: false,
    uiPalette: 'mochi-cream',
    defaultWeather: 'bubbles',
    defaultCompanion: 'capybara',
    defaultSoundPreset: 'Quiet Library Morning',
    previewGradient: 'linear-gradient(135deg, #D8F3DC 0%, #74C69D 55%, #FFAFCC 100%)',
    accentHex: '#40916C',
    sceneType: 'craft_lotus_calm',
    hotspots: [
      { id: 'lotus_ripple', label: 'Sentuh Bunga Teratai', nx: 0.50, ny: 0.70, radius: 42, sfx: 'water_drop', reaction: 'Riak air tenang menyebar lembut di kolam.', emoji: '🪷' },
    ],
    dayPalette: {
      skyTop: 0xd8f3dc, skyBottom: 0xb7e4c7, farLayer: 0x95d5b2, midLayer: 0x74c69d,
      deskColor: 0x52b788, deskTrim: 0x2d6a4f, windowGlow: 0xffffff, lampGlow: 0xffafcc, lampAlpha: 0.20, isDark: false,
    },
    nightPalette: {
      skyTop: 0x1b4332, skyBottom: 0x2d6a4f, farLayer: 0x40916c, midLayer: 0x1b4332,
      deskColor: 0x1b4332, deskTrim: 0x74c69d, windowGlow: 0xd8f3dc, lampGlow: 0xffafcc, lampAlpha: 0.28, isDark: true,
    },
  },
  {
    id: 'tahun_baru',
    name: 'Tahun Baru',
    tagline: 'Langit indigo malam hangat dengan kilau sparkler & aksen emas sampanye',
    styleLabel: 'Festive New Year Midnight',
    category: 'seasonal',
    skinPack: 'dark-forest-study',
    defaultGadgetSkin: 'starry_mini',
    defaultPosterLine1: 'babak baru dimulai,',
    defaultPosterLine2: 'wujudkan pelan-pelan ✨',
    photoSlotCount: 3,
    photoLayout: 'newyear3',
    hasPoster: true,
    hasEffects: true,
    hasBinderClip: false,
    uiPalette: 'midnight-matcha',
    defaultWeather: 'fireflies',
    defaultCompanion: 'little_ghost',
    defaultSoundPreset: 'Midnight Hearth',
    previewGradient: 'linear-gradient(135deg, #101935 0%, #273469 58%, #F4D03F 100%)',
    accentHex: '#F4D03F',
    sceneType: 'craft_new_year',
    hotspots: [
      { id: 'sparkler', label: 'Nyalakan Kembang Api Kecil', nx: 0.50, ny: 0.24, radius: 42, sfx: 'pomo_finish', reaction: 'Selamat tahun baru penuh harapan & fokus! 🎆', emoji: '🎆' },
    ],
    dayPalette: {
      skyTop: 0x1b264f, skyBottom: 0x274690, farLayer: 0x302b63, midLayer: 0x16213e,
      deskColor: 0x1e2749, deskTrim: 0xf4d03f, windowGlow: 0xf9e79f, lampGlow: 0xf4d03f, lampAlpha: 0.34, isDark: true,
    },
    nightPalette: {
      skyTop: 0x0b1026, skyBottom: 0x162044, farLayer: 0x1c2541, midLayer: 0x0f172a,
      deskColor: 0x121833, deskTrim: 0xf4d03f, windowGlow: 0xf9e79f, lampGlow: 0xf4d03f, lampAlpha: 0.42, isDark: true,
    },
  },
  // ============================================================================
  // v4.0 ARCHITECTURAL DESK ILLUSTRATION THEMES (PRO REFERENCE BENCHMARK)
  // ============================================================================
  {
    id: 'dark_study_lamp',
    name: 'Dark Study Lamp ("Malam Ini")',
    tagline: 'Meja arang elegan dengan sorot lampu belajar hangat & tanaman monstera',
    styleLabel: 'v4 Architectural Dark',
    category: 'minimal_dark',
    skinPack: 'dark-forest-study',
    defaultGadgetSkin: 'slow_focus_wood',
    defaultPosterLine1: 'malam ini',
    defaultPosterLine2: 'fokus tenang satu per satu',
    hasPoster: true,
    uiPalette: 'midnight-matcha',
    defaultWeather: 'clear',
    defaultCompanion: 'mochi_cat',
    defaultSoundPreset: 'Deep Coding Focus',
    previewGradient: 'linear-gradient(135deg, #1E1F22 0%, #2C2E33 65%, #F0B429 100%)',
    accentHex: '#E07A5F',
    sceneType: 'minimal_crt_dark',
    hotspots: [
      { id: 'desk_lamp', label: 'Sorot Lampu Meja', nx: 0.84, ny: 0.50, radius: 44, sfx: 'key_click', reaction: 'Lampu meja menyala hangat!', emoji: '💡' },
    ],
    dayPalette: {
      skyTop: 0x222326, skyBottom: 0x2e2f34, farLayer: 0x1b1c1f, midLayer: 0x28292d,
      deskColor: 0x6b4c3b, deskTrim: 0x4b3327, windowGlow: 0xfde68a, lampGlow: 0xffd166, lampAlpha: 0.45, isDark: true,
    },
    nightPalette: {
      skyTop: 0x18191b, skyBottom: 0x222327, farLayer: 0x121315, midLayer: 0x1d1e22,
      deskColor: 0x5c3e2e, deskTrim: 0x3b261c, windowGlow: 0xfde68a, lampGlow: 0xffc857, lampAlpha: 0.62, isDark: true,
    },
  },
  {
    id: 'studio_speaker_desk',
    name: 'Studio Meja Speaker & Monitor',
    tagline: 'Rak kayu hangat, speaker studio, vinyl & monitor pomodoro di tengah meja',
    styleLabel: 'v4 Architectural Cozy',
    category: 'stationery',
    skinPack: 'bauhaus-grid',
    defaultGadgetSkin: 'studio_monitor',
    defaultPosterLine1: 'deep work club',
    defaultPosterLine2: 'pelan tapi pasti',
    hasPoster: true,
    uiPalette: 'mochi-cream',
    defaultWeather: 'clear',
    defaultCompanion: 'cat_calico',
    defaultSoundPreset: 'Cozy Rainy Cafe',
    previewGradient: 'linear-gradient(135deg, #F5EFE6 0%, #E7DDD0 60%, #7B4B2A 100%)',
    accentHex: '#D95D39',
    sceneType: 'stationery_muji',
    hotspots: [
      { id: 'vinyl_spin', label: 'Putar Piringan Hitam', nx: 0.60, ny: 0.24, radius: 40, sfx: 'radio_click', reaction: 'Lo-fi groove berputar di studio!', emoji: '💿' },
    ],
    dayPalette: {
      skyTop: 0xf5efe6, skyBottom: 0xebe2d5, farLayer: 0xdccbb6, midLayer: 0xc2a88e,
      deskColor: 0x8d5b3e, deskTrim: 0x5e3a24, windowGlow: 0xfff8e7, lampGlow: 0xf4a261, lampAlpha: 0.25, isDark: false,
    },
    nightPalette: {
      skyTop: 0x28231e, skyBottom: 0x3a322b, farLayer: 0x221d19, midLayer: 0x322a24,
      deskColor: 0x5e3a24, deskTrim: 0x3d2415, windowGlow: 0xfef3c7, lampGlow: 0xf4a261, lampAlpha: 0.50, isDark: true,
    },
  },
  {
    id: 'natal_jendela_salju',
    name: 'Natal Jendela Salju',
    tagline: 'Dinding hijau pinus, jendela salju malam hangat, wreath & lampu tali Natal',
    styleLabel: 'v4 Seasonal Cabin',
    category: 'seasonal',
    skinPack: 'festive-christmas-cork',
    defaultGadgetSkin: 'slow_focus_wood',
    defaultPosterLine1: 'desember hangat',
    defaultPosterLine2: 'syukur & fokus setiap hari',
    hasPoster: true,
    uiPalette: 'midnight-matcha',
    defaultWeather: 'snow',
    defaultCompanion: 'cat_orange',
    defaultSoundPreset: 'Midnight Hearth',
    previewGradient: 'linear-gradient(135deg, #1A3A2A 0%, #244D39 60%, #C92A2A 100%)',
    accentHex: '#C92A2A',
    sceneType: 'craft_christmas_cork',
    hotspots: [
      { id: 'snow_window', label: 'Lihat Salju Turun', nx: 0.45, ny: 0.34, radius: 48, sfx: 'pomo_finish', reaction: 'Salju turun tenang di balik jendela!', emoji: '❄️' },
    ],
    dayPalette: {
      skyTop: 0x1b3b2b, skyBottom: 0x254e39, farLayer: 0x142b20, midLayer: 0x1f4231,
      deskColor: 0x7c5338, deskTrim: 0x523421, windowGlow: 0xdbeafe, lampGlow: 0xfde047, lampAlpha: 0.45, isDark: true,
    },
    nightPalette: {
      skyTop: 0x11261c, skyBottom: 0x1b3b2b, farLayer: 0x0d1d15, midLayer: 0x152f23,
      deskColor: 0x5c3c27, deskTrim: 0x3b2517, windowGlow: 0x93c5fd, lampGlow: 0xfacc15, lampAlpha: 0.60, isDark: true,
    },
  },
  {
    id: 'sakura_round_window',
    name: 'Jendela Bulat Sakura',
    tagline: 'Ruang shoji Zen Jepang dengan jendela bundar bunga sakura bermekaran',
    styleLabel: 'v4 Architectural Zen',
    category: 'living',
    skinPack: 'coquette-scrapbook',
    defaultGadgetSkin: 'fokus_fm',
    defaultPosterLine1: 'mekar perlahan',
    defaultPosterLine2: 'setiap langkah berarti',
    hasPoster: true,
    uiPalette: 'mochi-cream',
    defaultWeather: 'sakura',
    defaultCompanion: 'cat_white',
    defaultSoundPreset: 'Matcha Forest Zen',
    previewGradient: 'linear-gradient(135deg, #FFF5F7 0%, #FDE2E9 55%, #D8E2DC 100%)',
    accentHex: '#F06595',
    sceneType: 'stationery_sakura',
    hotspots: [
      { id: 'sakura_branch', label: 'Guncang Ranting Sakura', nx: 0.50, ny: 0.34, radius: 48, sfx: 'wind_chime', reaction: 'Kelopak sakura menari tertiup angin ~', emoji: '🌸' },
    ],
    dayPalette: {
      skyTop: 0xfbf4ec, skyBottom: 0xf7e8df, farLayer: 0xf2d0db, midLayer: 0xe6ccb2,
      deskColor: 0xc89b72, deskTrim: 0x9c6e49, windowGlow: 0xffe4ec, lampGlow: 0xffb3c6, lampAlpha: 0.20, isDark: false,
    },
    nightPalette: {
      skyTop: 0x2b222a, skyBottom: 0x3d2f3a, farLayer: 0x221a21, midLayer: 0x352832,
      deskColor: 0x6b4c3b, deskTrim: 0x4b3327, windowGlow: 0x9d6b80, lampGlow: 0xff8fab, lampAlpha: 0.45, isDark: true,
    },
  },
  {
    id: 'jendela_pantai_cerah',
    name: 'Jendela Pantai Cerah',
    tagline: 'Dinding putih sejuk menghadap laut biru pastel & semilir angin musim panas',
    styleLabel: 'v4 Architectural Summer',
    category: 'living',
    skinPack: 'mochi-glass',
    defaultGadgetSkin: 'fokus_fm',
    uiPalette: 'mochi-cream',
    defaultWeather: 'clear',
    defaultCompanion: 'shiba_inu',
    defaultSoundPreset: 'Cozy Rainy Cafe',
    previewGradient: 'linear-gradient(135deg, #E0F2FE 0%, #BAE6FD 55%, #FEF3C7 100%)',
    accentHex: '#0EA5E9',
    sceneType: 'bento_minimal',
    hotspots: [
      { id: 'ocean_breeze', label: 'Semilir Angin Pantai', nx: 0.50, ny: 0.32, radius: 46, sfx: 'water_drop', reaction: 'Ombak tenang menemani fokusmu ~', emoji: '🌊' },
    ],
    dayPalette: {
      skyTop: 0xe0f2fe, skyBottom: 0xf8fafc, farLayer: 0x7dd3fc, midLayer: 0xfde68a,
      deskColor: 0xd9b99b, deskTrim: 0xb08968, windowGlow: 0xe0f7ff, lampGlow: 0xfde047, lampAlpha: 0.18, isDark: false,
    },
    nightPalette: {
      skyTop: 0x0f172a, skyBottom: 0x1e293b, farLayer: 0x0c4a6e, midLayer: 0x334155,
      deskColor: 0x644937, deskTrim: 0x453124, windowGlow: 0x38bdf8, lampGlow: 0xfacc15, lampAlpha: 0.48, isDark: true,
    },
  },
  {
    id: 'kafe_lampu_gantung',
    name: 'Kafe Lampu Gantung',
    tagline: 'Dinding kayu hangat, deretan fairy lights & suasana kedai kopi senja',
    styleLabel: 'v4 Warm Bistro',
    category: 'living',
    skinPack: 'dark-forest-study',
    defaultGadgetSkin: 'slow_focus_wood',
    uiPalette: 'midnight-matcha',
    defaultWeather: 'fireflies',
    defaultCompanion: 'cat_calico',
    defaultSoundPreset: 'Cozy Rainy Cafe',
    previewGradient: 'linear-gradient(135deg, #3C2415 0%, #6F4E37 60%, #F4A261 100%)',
    accentHex: '#F4A261',
    sceneType: 'cafe',
    hotspots: [
      { id: 'fairy_lights', label: 'Pijarkan Fairy Lights', nx: 0.50, ny: 0.14, radius: 42, sfx: 'pomo_start', reaction: 'Lampu kafe berkelip lembut ✨', emoji: '☕' },
    ],
    dayPalette: {
      skyTop: 0x4a2c1d, skyBottom: 0x6b422d, farLayer: 0x3a2216, midLayer: 0x573524,
      deskColor: 0x8b5e3c, deskTrim: 0x5c3a21, windowGlow: 0xffedd5, lampGlow: 0xfbbf24, lampAlpha: 0.45, isDark: true,
    },
    nightPalette: {
      skyTop: 0x261710, skyBottom: 0x3d2418, farLayer: 0x1d110c, midLayer: 0x2f1c13,
      deskColor: 0x6b442b, deskTrim: 0x472c1a, windowGlow: 0xfed7aa, lampGlow: 0xf59e0b, lampAlpha: 0.62, isDark: true,
    },
  },
  {
    id: 'perpustakaan_vintage',
    name: 'Perpustakaan Mesin Tik Vintage',
    tagline: 'Nuansa burgundy klasik, mesin tik antik, bola dunia & catatan sastra',
    styleLabel: 'v4 Dark Academia',
    category: 'stationery',
    skinPack: 'corkboard-denim-craft',
    defaultGadgetSkin: 'kamera_kenangan',
    hasPoster: true,
    uiPalette: 'midnight-matcha',
    defaultWeather: 'clear',
    defaultCompanion: 'cat_black',
    defaultSoundPreset: 'Midnight Hearth',
    previewGradient: 'linear-gradient(135deg, #4A1C24 0%, #6E2E39 58%, #E8C07D 100%)',
    accentHex: '#E8C07D',
    sceneType: 'witch_library',
    hotspots: [
      { id: 'typewriter', label: 'Ketik Mesin Tik', nx: 0.50, ny: 0.72, radius: 44, sfx: 'key_click', reaction: 'Tik-tik-ding! Inspirasi menulis mengalir ~', emoji: '⌨️' },
    ],
    dayPalette: {
      skyTop: 0x4a1c24, skyBottom: 0x622631, farLayer: 0x38131a, midLayer: 0x521e28,
      deskColor: 0x6f4e37, deskTrim: 0x4b3322, windowGlow: 0xfde68a, lampGlow: 0xe8c07d, lampAlpha: 0.42, isDark: true,
    },
    nightPalette: {
      skyTop: 0x2b1015, skyBottom: 0x3e171e, farLayer: 0x1f0b0e, midLayer: 0x321218,
      deskColor: 0x543827, deskTrim: 0x382317, windowGlow: 0xfcd34d, lampGlow: 0xfbbf24, lampAlpha: 0.58, isDark: true,
    },
  },
  {
    id: 'studio_gitar_gelap',
    name: 'Studio Gitar Akustik Gelap',
    tagline: 'Panel akustik gelap, gitar akustik bersandar & timer gaya amp studio',
    styleLabel: 'v4 Acoustic Studio',
    category: 'minimal_dark',
    skinPack: 'minimal-hitam-crt',
    defaultGadgetSkin: 'crt_terminal',
    uiPalette: 'midnight-matcha',
    defaultWeather: 'clear',
    defaultCompanion: 'capybara',
    defaultSoundPreset: 'Deep Coding Focus',
    previewGradient: 'linear-gradient(135deg, #14181D 0%, #262E38 60%, #F77F00 100%)',
    accentHex: '#F77F00',
    sceneType: 'craft_music_studio',
    hotspots: [
      { id: 'guitar_strum', label: 'Petik Senar Gitar', nx: 0.34, ny: 0.62, radius: 44, sfx: 'wind_chime', reaction: 'Nada akustik hangat mengalun ♪', emoji: '🎸' },
    ],
    dayPalette: {
      skyTop: 0x1d232b, skyBottom: 0x2a333f, farLayer: 0x151a20, midLayer: 0x232a34,
      deskColor: 0x593d2b, deskTrim: 0x3a261a, windowGlow: 0xfdba74, lampGlow: 0xf77f00, lampAlpha: 0.40, isDark: true,
    },
    nightPalette: {
      skyTop: 0x101419, skyBottom: 0x192028, farLayer: 0x0c0f13, midLayer: 0x151b22,
      deskColor: 0x452e20, deskTrim: 0x2b1b12, windowGlow: 0xfb923c, lampGlow: 0xf77f00, lampAlpha: 0.55, isDark: true,
    },
  },
  ...ANIME_THEMES,
  ...V7_THEMES,
];

export function getThemeDef(themeId: string): ThemeDef {
  return LAUNCH_THEMES.find((t) => t.id === themeId) ?? LAUNCH_THEMES[0];
}

export type TimePhase = 'dawn' | 'morning' | 'afternoon' | 'dusk' | 'night' | 'midnight';

export function resolveTimePhase(override: string): TimePhase {
  if (
    override === 'dawn' ||
    override === 'morning' ||
    override === 'afternoon' ||
    override === 'dusk' ||
    override === 'night' ||
    override === 'midnight'
  ) {
    return override;
  }
  const h = new Date().getHours();
  if (h >= 5 && h < 7) return 'dawn';
  if (h >= 7 && h < 12) return 'morning';
  if (h >= 12 && h < 16) return 'afternoon';
  if (h >= 16 && h < 19) return 'dusk';
  if (h >= 19 && h < 23) return 'night';
  return 'midnight';
}

export function lerpColor(a: number, b: number, t: number): number {
  const ar = (a >> 16) & 0xff;
  const ag = (a >> 8) & 0xff;
  const ab = a & 0xff;
  const br = (b >> 16) & 0xff;
  const bg = (b >> 8) & 0xff;
  const bb = b & 0xff;
  const r = Math.round(ar + (br - ar) * t);
  const g = Math.round(ag + (bg - ag) * t);
  const bl = Math.round(ab + (bb - ab) * t);
  return (r << 16) | (g << 8) | bl;
}

export function getBlendedThemeColors(theme: ThemeDef, phase: TimePhase): ThemePhaseColors {
  const nightBlend =
    phase === 'morning' || phase === 'afternoon'
      ? 0.0
      : phase === 'dawn'
      ? 0.35
      : phase === 'dusk'
      ? 0.52
      : phase === 'night'
      ? 0.88
      : 1.0;

  const d = theme.dayPalette;
  const n = theme.nightPalette;
  return {
    skyTop: lerpColor(d.skyTop, n.skyTop, nightBlend),
    skyBottom: lerpColor(d.skyBottom, n.skyBottom, nightBlend),
    farLayer: lerpColor(d.farLayer, n.farLayer, nightBlend),
    midLayer: lerpColor(d.midLayer, n.midLayer, nightBlend),
    deskColor: lerpColor(d.deskColor, n.deskColor, nightBlend),
    deskTrim: lerpColor(d.deskTrim, n.deskTrim, nightBlend),
    windowGlow: lerpColor(d.windowGlow, n.windowGlow, nightBlend),
    lampGlow: lerpColor(d.lampGlow, n.lampGlow, nightBlend),
    lampAlpha: d.lampAlpha + (n.lampAlpha - d.lampAlpha) * nightBlend,
    isDark: nightBlend >= 0.5 || d.isDark,
  };
}

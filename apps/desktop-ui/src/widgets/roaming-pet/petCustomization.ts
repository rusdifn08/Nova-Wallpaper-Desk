import { useEffect, useState } from 'react';

export type PetRenderStyle = 'studio_vector' | 'crisp_pixel';

export type PetSpeciesId =
  | 'mochi_cat'
  | 'ginger_tabby'
  | 'calico_cat'
  | 'midnight_void'
  | 'siamese_cat'
  | 'shiba_inu'
  | 'corgi_pup'
  | 'capybara'
  | 'red_panda'
  | 'pastel_bunny'
  | 'woodland_fox'
  | 'axolotl'
  | 'snow_owl'
  | 'penguin_chick'
  | 'golden_duck'
  | 'baby_dragon';

export type PetLocomotion = 'quadruped' | 'hop' | 'waddle' | 'flutter';

export type PetCoatPresetId =
  | 'original'
  | 'cream_latte'
  | 'marmalade_gold'
  | 'sakura_blush'
  | 'matcha_sage'
  | 'obsidian_night'
  | 'snow_cloud'
  | 'lavender_mist'
  | 'cocoa_mocha'
  | 'custom';

export type PetHeadwearId =
  | 'none'
  | 'headphones'
  | 'beret'
  | 'wizard_hat'
  | 'leaf_sprout'
  | 'yuzu_citrus'
  | 'mini_crown'
  | 'round_glasses';

export type PetNeckwearId =
  | 'none'
  | 'bell_collar'
  | 'knitted_scarf'
  | 'bowtie'
  | 'explorer_bandana';

export type PetAuraId =
  | 'none'
  | 'music_notes'
  | 'starlight'
  | 'hearts'
  | 'sakura_petals';

export type PetBehaviorMode =
  | 'roam_free'
  | 'curious_cursor'
  | 'desk_guardian'
  | 'sleepy_loaf';

export type AmbientCritterColorMode = 'natural' | 'theme_accent' | 'pastel_dream';

export interface PetCustomProfile {
  renderStyle: PetRenderStyle;
  speciesId: PetSpeciesId;
  coatPreset: PetCoatPresetId;
  customCoatHex: string;
  customEyeHex: string;
  accentCollarHex: string;
  headwear: PetHeadwearId;
  neckwear: PetNeckwearId;
  aura: PetAuraId;
  behaviorMode: PetBehaviorMode;
  petSoundsEnabled: boolean;
  ambientColorMode: AmbientCritterColorMode;
  ambientScale: number;
}

export const PET_CUSTOM_STORAGE_KEY = 'novadesk_pet_custom_v1';
const PET_CUSTOM_EVENT = 'novadesk-pet-custom';

export interface ResolvedPetColors {
  coat: string;
  coatShade: string;
  belly: string;
  markings: string;
  earInner: string;
  eye: string;
  nose: string;
  accessoryAccent: string;
  outline: string;
  cheek: string;
}

export interface StudioPetSpeciesMeta {
  id: PetSpeciesId;
  legacyPackId: string;
  name: string;
  group: 'cat' | 'mammal' | 'unique';
  subtitle: string;
  voiceSfx: string;
  locomotion: PetLocomotion;
  defaultColors: {
    coat: string;
    coatShade: string;
    belly: string;
    markings: string;
    earInner: string;
    eye: string;
    nose: string;
    cheek: string;
  };
}

export const STUDIO_PET_SPECIES: StudioPetSpeciesMeta[] = [
  {
    id: 'mochi_cat',
    legacyPackId: 'luizmelo_cat_calico',
    name: 'Kucing Mochi',
    group: 'cat',
    subtitle: 'Lembut & bulat dengan telinga blush',
    voiceSfx: 'cat_meow',
    locomotion: 'quadruped',
    defaultColors: {
      coat: '#FFF5EB',
      coatShade: '#E6D3C3',
      belly: '#FFFFFF',
      markings: '#E9C5A8',
      earInner: '#F9B4C6',
      eye: '#2A1F1B',
      nose: '#F48FB1',
      cheek: '#FF9EBB',
    },
  },
  {
    id: 'ginger_tabby',
    legacyPackId: 'lasttick_cat_ginger',
    name: 'Kucing Oren Tabby',
    group: 'cat',
    subtitle: 'Belang jahe klasik & ekor bercincin',
    voiceSfx: 'cat_meow',
    locomotion: 'quadruped',
    defaultColors: {
      coat: '#F39C45',
      coatShade: '#CC7324',
      belly: '#FFF3DF',
      markings: '#B45309',
      earInner: '#F9B4B8',
      eye: '#261C15',
      nose: '#F0718D',
      cheek: '#FFA8B8',
    },
  },
  {
    id: 'calico_cat',
    legacyPackId: 'luizmelo_cat_calico',
    name: 'Kucing Kaliko',
    group: 'cat',
    subtitle: 'Belang tiga warna krem, oranye & arang',
    voiceSfx: 'cat_meow',
    locomotion: 'quadruped',
    defaultColors: {
      coat: '#FFFBF5',
      coatShade: '#E5DDD1',
      belly: '#FFFFFF',
      markings: '#E67332',
      earInner: '#F6B1C3',
      eye: '#1F2937',
      nose: '#F078A0',
      cheek: '#FFAAC0',
    },
  },
  {
    id: 'midnight_void',
    legacyPackId: 'lasttick_cat_black',
    name: 'Kucing Hitam Void',
    group: 'cat',
    subtitle: 'Hitam elegan dengan mata emas menyala',
    voiceSfx: 'mascot_purr',
    locomotion: 'quadruped',
    defaultColors: {
      coat: '#27272E',
      coatShade: '#17171D',
      belly: '#3A3A44',
      markings: '#4A4A57',
      earInner: '#7B5A6E',
      eye: '#FACC15',
      nose: '#EC7FA0',
      cheek: '#B86A86',
    },
  },
  {
    id: 'siamese_cat',
    legacyPackId: 'luizmelo_cat_tuxedo',
    name: 'Kucing Siam',
    group: 'cat',
    subtitle: 'Wajah cokelat anggun & mata biru safir',
    voiceSfx: 'cat_meow',
    locomotion: 'quadruped',
    defaultColors: {
      coat: '#F4EAE0',
      coatShade: '#D7C4B4',
      belly: '#FFFDF9',
      markings: '#5B4337',
      earInner: '#9E786E',
      eye: '#38BDF8',
      nose: '#5B4337',
      cheek: '#F2B1BE',
    },
  },
  {
    id: 'shiba_inu',
    legacyPackId: 'luizmelo_dog_akita',
    name: 'Shiba Inu',
    group: 'mammal',
    subtitle: 'Ekor sabit melengkung & alis ceria',
    voiceSfx: 'pet_dog_bark',
    locomotion: 'quadruped',
    defaultColors: {
      coat: '#E5954E',
      coatShade: '#BC6D2E',
      belly: '#FFF6E8',
      markings: '#FFF6E8',
      earInner: '#9C5C3D',
      eye: '#231A15',
      nose: '#231A15',
      cheek: '#FFA8B5',
    },
  },
  {
    id: 'corgi_pup',
    legacyPackId: 'luizmelo_dog_akita',
    name: 'Welsh Corgi',
    group: 'mammal',
    subtitle: 'Telinga radar lebar & kaki mungil lincah',
    voiceSfx: 'pet_dog_bark',
    locomotion: 'quadruped',
    defaultColors: {
      coat: '#ECA253',
      coatShade: '#C97B2F',
      belly: '#FFFBF3',
      markings: '#FFFFFF',
      earInner: '#F6B4B8',
      eye: '#241812',
      nose: '#1F1815',
      cheek: '#FFADBC',
    },
  },
  {
    id: 'capybara',
    legacyPackId: 'niffirg_capybara',
    name: 'Kapibara Santai',
    group: 'mammal',
    subtitle: 'Moncong lembut & pembawaan super kalem',
    voiceSfx: 'pet_axolotl_bloop',
    locomotion: 'quadruped',
    defaultColors: {
      coat: '#A47148',
      coatShade: '#7F5539',
      belly: '#CCA079',
      markings: '#69442D',
      earInner: '#5E3D28',
      eye: '#201612',
      nose: '#3E2723',
      cheek: '#E69B9B',
    },
  },
  {
    id: 'red_panda',
    legacyPackId: 'elthen_fox',
    name: 'Panda Merah',
    group: 'mammal',
    subtitle: 'Ekor tebal bergaris & pipi putih manis',
    voiceSfx: 'pet_fox_yip',
    locomotion: 'quadruped',
    defaultColors: {
      coat: '#D95E32',
      coatShade: '#A9411E',
      belly: '#3D2620',
      markings: '#FFF8F0',
      earInner: '#FFF8F0',
      eye: '#1F1512',
      nose: '#241814',
      cheek: '#FF9EBB',
    },
  },
  {
    id: 'pastel_bunny',
    legacyPackId: 'duckhive_bunny',
    name: 'Kelinci Pastel',
    group: 'mammal',
    subtitle: 'Telinga panjang kenyal & lompatan ringan',
    voiceSfx: 'pet_bunny_hop',
    locomotion: 'hop',
    defaultColors: {
      coat: '#FFF5F8',
      coatShade: '#E8D5DC',
      belly: '#FFFFFF',
      markings: '#F9CFD9',
      earInner: '#F4A9BD',
      eye: '#3B2828',
      nose: '#F472B6',
      cheek: '#FFB3C6',
    },
  },
  {
    id: 'woodland_fox',
    legacyPackId: 'elthen_fox',
    name: 'Rubah Hutan',
    group: 'mammal',
    subtitle: 'Telinga lancip & ekor ujung salju',
    voiceSfx: 'pet_fox_yip',
    locomotion: 'quadruped',
    defaultColors: {
      coat: '#E76A2E',
      coatShade: '#BA4C19',
      belly: '#FFF9F2',
      markings: '#2A2220',
      earInner: '#F4D8C7',
      eye: '#1C1615',
      nose: '#1C1615',
      cheek: '#FFADBC',
    },
  },
  {
    id: 'axolotl',
    legacyPackId: 'niffirg_capybara',
    name: 'Sakura Axolotl',
    group: 'unique',
    subtitle: 'Insang berbulu lentik & senyum imut',
    voiceSfx: 'pet_axolotl_bloop',
    locomotion: 'waddle',
    defaultColors: {
      coat: '#FBCFE8',
      coatShade: '#F49FC6',
      belly: '#FFF5FA',
      markings: '#F43F5E',
      earInner: '#FB7185',
      eye: '#1E293B',
      nose: '#EC4899',
      cheek: '#F9A8D4',
    },
  },
  {
    id: 'snow_owl',
    legacyPackId: 'duckhive_bunny',
    name: 'Burung Hantu Salju',
    group: 'unique',
    subtitle: 'Sayap lembut mengepak & mata emas tenang',
    voiceSfx: 'pet_owl_hoot',
    locomotion: 'flutter',
    defaultColors: {
      coat: '#F8FAFC',
      coatShade: '#CBD5E1',
      belly: '#FFFFFF',
      markings: '#94A3B8',
      earInner: '#E2E8F0',
      eye: '#1E293B',
      nose: '#F59E0B',
      cheek: '#FCA5A5',
    },
  },
  {
    id: 'penguin_chick',
    legacyPackId: 'luizmelo_cat_tuxedo',
    name: 'Penguin Mini',
    group: 'unique',
    subtitle: 'Jalan goyang menggemaskan & sirip lincah',
    voiceSfx: 'pet_penguin_chirp',
    locomotion: 'waddle',
    defaultColors: {
      coat: '#334155',
      coatShade: '#1E293B',
      belly: '#F8FAFC',
      markings: '#475569',
      earInner: '#94A3B8',
      eye: '#0F172A',
      nose: '#F97316',
      cheek: '#FDA4AF',
    },
  },
  {
    id: 'golden_duck',
    legacyPackId: 'duckhive_bunny',
    name: 'Bebek Emas',
    group: 'unique',
    subtitle: 'Paruh oranye ceria & jalan lenggang',
    voiceSfx: 'pet_duck_quack',
    locomotion: 'waddle',
    defaultColors: {
      coat: '#FDE047',
      coatShade: '#EAB308',
      belly: '#FEF9C3',
      markings: '#F59E0B',
      earInner: '#FACC15',
      eye: '#1F2937',
      nose: '#F97316',
      cheek: '#FDA4AF',
    },
  },
  {
    id: 'baby_dragon',
    legacyPackId: 'elthen_fox',
    name: 'Naga Awan Mini',
    group: 'unique',
    subtitle: 'Sayap kecil berkepak & tanduk mutiara',
    voiceSfx: 'pet_dragon_chime',
    locomotion: 'flutter',
    defaultColors: {
      coat: '#5EEAD4',
      coatShade: '#2DD4BF',
      belly: '#FEF3C7',
      markings: '#0F766E',
      earInner: '#FDE68A',
      eye: '#134E4A',
      nose: '#0D9488',
      cheek: '#FCA5A5',
    },
  },
];

export const COAT_PRESETS: {
  id: PetCoatPresetId;
  label: string;
  swatch: string;
  shade: string;
  belly: string;
  markings: string;
}[] = [
  { id: 'original', label: 'Asli', swatch: 'linear-gradient(135deg,#F39C45,#FFF5EB,#27272E)', shade: '', belly: '', markings: '' },
  { id: 'cream_latte', label: 'Krem Latte', swatch: '#EFE0CC', shade: '#CDB89D', belly: '#FFFBF5', markings: '#9E7D5E' },
  { id: 'marmalade_gold', label: 'Madu Oren', swatch: '#F59E0B', shade: '#C97709', belly: '#FFF3D4', markings: '#9A4D06' },
  { id: 'sakura_blush', label: 'Sakura', swatch: '#FAD2DF', shade: '#DFACBE', belly: '#FFF7FA', markings: '#F094B1' },
  { id: 'matcha_sage', label: 'Matcha', swatch: '#CFE2CF', shade: '#9FBFA0', belly: '#F4FAF4', markings: '#5E8A63' },
  { id: 'obsidian_night', label: 'Obsidian', swatch: '#2B2C38', shade: '#191922', belly: '#434555', markings: '#5E6278' },
  { id: 'snow_cloud', label: 'Salju', swatch: '#F8FAFC', shade: '#DCE3EC', belly: '#FFFFFF', markings: '#CBD5E1' },
  { id: 'lavender_mist', label: 'Lavender', swatch: '#DED5F7', shade: '#B5A6DF', belly: '#F8F5FF', markings: '#8B75C7' },
  { id: 'cocoa_mocha', label: 'Moka', swatch: '#8D6346', shade: '#6A462F', belly: '#D8BFA9', markings: '#4E311E' },
  { id: 'custom', label: 'Kustom', swatch: 'conic-gradient(#F43F5E,#F59E0B,#10B981,#3B82F6,#A855F7,#F43F5E)', shade: '', belly: '', markings: '' },
];

export const HEADWEAR_OPTIONS: { id: PetHeadwearId; label: string }[] = [
  { id: 'none', label: 'Polos' },
  { id: 'headphones', label: 'Headphone' },
  { id: 'beret', label: 'Topi Baret' },
  { id: 'wizard_hat', label: 'Topi Penyihir' },
  { id: 'leaf_sprout', label: 'Tunas Daun' },
  { id: 'yuzu_citrus', label: 'Jeruk Yuzu' },
  { id: 'mini_crown', label: 'Mahkota Mini' },
  { id: 'round_glasses', label: 'Kacamata Bulat' },
];

export const NECKWEAR_OPTIONS: { id: PetNeckwearId; label: string }[] = [
  { id: 'none', label: 'Tanpa' },
  { id: 'bell_collar', label: 'Kalung Lonceng' },
  { id: 'knitted_scarf', label: 'Syal Rajut' },
  { id: 'bowtie', label: 'Dasi Kupu' },
  { id: 'explorer_bandana', label: 'Bandana' },
];

export const AURA_OPTIONS: { id: PetAuraId; label: string }[] = [
  { id: 'none', label: 'Tanpa' },
  { id: 'music_notes', label: 'Nada Lo-Fi' },
  { id: 'starlight', label: 'Bintang' },
  { id: 'hearts', label: 'Hati Lembut' },
  { id: 'sakura_petals', label: 'Kelopak' },
];

export const BEHAVIOR_MODES: { id: PetBehaviorMode; label: string; desc: string }[] = [
  { id: 'roam_free', label: 'Bebas Jalan', desc: 'Berjalan santai, duduk, merawat bulu & tidur sendiri' },
  { id: 'curious_cursor', label: 'Ikuti Kursor', desc: 'Mendekat lembut & menoleh saat kursor melintas' },
  { id: 'desk_guardian', label: 'Penjaga Tenang', desc: 'Duduk anggun di satu titik menemani layar kerja' },
  { id: 'sleepy_loaf', label: 'Rebahan Santai', desc: 'Posisi tidur melingkar hangat dengan napas pelan' },
];

export const DEFAULT_PET_CUSTOM_PROFILE: PetCustomProfile = {
  renderStyle: 'studio_vector',
  speciesId: 'ginger_tabby',
  coatPreset: 'original',
  customCoatHex: '#F39C45',
  customEyeHex: '#261C15',
  accentCollarHex: '#F472B6',
  headwear: 'headphones',
  neckwear: 'bell_collar',
  aura: 'none',
  behaviorMode: 'roam_free',
  petSoundsEnabled: true,
  ambientColorMode: 'natural',
  ambientScale: 1.0,
};

export function mapLegacyPackToSpecies(packOrSpecies: string | undefined): PetSpeciesId {
  if (!packOrSpecies) return 'ginger_tabby';
  if (STUDIO_PET_SPECIES.some((s) => s.id === packOrSpecies)) {
    return packOrSpecies as PetSpeciesId;
  }
  switch (packOrSpecies) {
    case 'lasttick_cat_ginger':
    case 'cat_orange':
      return 'ginger_tabby';
    case 'luizmelo_cat_calico':
    case 'cat_calico':
      return 'calico_cat';
    case 'lasttick_cat_black':
    case 'cat_void':
      return 'midnight_void';
    case 'luizmelo_cat_tuxedo':
    case 'cat_tuxedo':
      return 'siamese_cat';
    case 'luizmelo_dog_akita':
    case 'shiba_mini':
      return 'shiba_inu';
    case 'niffirg_capybara':
    case 'capy_mini':
      return 'capybara';
    case 'elthen_fox':
    case 'cat_grey':
      return 'woodland_fox';
    case 'duckhive_bunny':
    case 'cat_white':
      return 'pastel_bunny';
    default:
      return 'mochi_cat';
  }
}

export function getSpeciesMeta(id: PetSpeciesId): StudioPetSpeciesMeta {
  return STUDIO_PET_SPECIES.find((s) => s.id === id) ?? STUDIO_PET_SPECIES[0];
}

export function getSpeciesVoiceCue(id: PetSpeciesId): string {
  return getSpeciesMeta(id).voiceSfx;
}

function darkenHex(hex: string, factor = 0.78): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '#8B6F5E';
  const r = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(0, 2), 16) * factor)));
  const g = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(2, 4), 16) * factor)));
  const b = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(4, 6), 16) * factor)));
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

function lightenHex(hex: string, mix = 0.78): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '#FFF9F2';
  const r = Math.round(parseInt(clean.slice(0, 2), 16) * (1 - mix) + 255 * mix);
  const g = Math.round(parseInt(clean.slice(2, 4), 16) * (1 - mix) + 255 * mix);
  const b = Math.round(parseInt(clean.slice(4, 6), 16) * (1 - mix) + 255 * mix);
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

function isDarkHex(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b < 86;
}

export function resolvePetColors(
  profile: PetCustomProfile,
  themeAccentHex?: string,
): ResolvedPetColors {
  const sp = getSpeciesMeta(profile.speciesId);
  const base = sp.defaultColors;
  const preset = COAT_PRESETS.find((p) => p.id === profile.coatPreset);

  let coat = base.coat;
  let coatShade = base.coatShade;
  let belly = base.belly;
  let markings = base.markings;
  let eye = base.eye;

  if (profile.coatPreset === 'custom') {
    coat = profile.customCoatHex || base.coat;
    coatShade = darkenHex(coat, 0.8);
    belly = lightenHex(coat, 0.72);
    markings = darkenHex(coat, 0.64);
    eye = profile.customEyeHex || base.eye;
  } else if (preset && preset.id !== 'original') {
    coat = preset.swatch;
    coatShade = preset.shade;
    belly = preset.belly;
    markings = preset.markings;
    if (isDarkHex(coat)) {
      eye = '#FACC15';
    }
  }

  return {
    coat,
    coatShade,
    belly,
    markings,
    earInner: base.earInner,
    eye,
    nose: base.nose,
    accessoryAccent: profile.accentCollarHex || themeAccentHex || '#F472B6',
    outline: isDarkHex(coat) ? '#0B0B10' : '#3A2821',
    cheek: base.cheek,
  };
}

export function loadPetCustomProfile(): PetCustomProfile {
  try {
    const raw = localStorage.getItem(PET_CUSTOM_STORAGE_KEY);
    if (!raw) return DEFAULT_PET_CUSTOM_PROFILE;
    const parsed = JSON.parse(raw) as Partial<PetCustomProfile>;
    return {
      ...DEFAULT_PET_CUSTOM_PROFILE,
      ...parsed,
      ambientScale:
        typeof parsed.ambientScale === 'number' && Number.isFinite(parsed.ambientScale)
          ? Math.max(0.65, Math.min(1.6, parsed.ambientScale))
          : DEFAULT_PET_CUSTOM_PROFILE.ambientScale,
    };
  } catch {
    return DEFAULT_PET_CUSTOM_PROFILE;
  }
}

export function savePetCustomProfile(patch: Partial<PetCustomProfile>): PetCustomProfile {
  const next: PetCustomProfile = { ...loadPetCustomProfile(), ...patch };
  try {
    localStorage.setItem(PET_CUSTOM_STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(PET_CUSTOM_EVENT, { detail: next }));
  } catch {
    // ignore storage errors
  }
  return next;
}

export function usePetCustomProfile(): PetCustomProfile {
  const [profile, setProfile] = useState<PetCustomProfile>(loadPetCustomProfile);

  useEffect(() => {
    const onCustom = (e: Event) => {
      const ce = e as CustomEvent<PetCustomProfile>;
      setProfile(ce.detail ?? loadPetCustomProfile());
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === PET_CUSTOM_STORAGE_KEY) {
        setProfile(loadPetCustomProfile());
      }
    };
    window.addEventListener(PET_CUSTOM_EVENT, onCustom);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(PET_CUSTOM_EVENT, onCustom);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  return profile;
}

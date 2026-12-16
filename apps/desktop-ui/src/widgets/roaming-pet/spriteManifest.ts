export interface PetSpriteAnimSpec {
  row: number;
  frames: number;
  fps: number;
  loop: boolean;
}

export interface PetSpritePackDef {
  packId: string;
  legacySpeciesAlias?: string;
  displayName: string;
  species: 'cat' | 'dog' | 'capybara' | 'fox' | 'red_panda' | 'bunny';
  authorCredit: string;
  licenseCode: 'CC0-1.0' | 'FREE-COMMERCIAL';
  sourceUrl: string;
  frameWidth: number;
  frameHeight: number;
  recommendedScale: 2 | 3;
  palette: {
    coat: string;
    coatShade: string;
    belly: string;
    accent: string;
    eye: string;
    nose: string;
  };
  animations: Record<'idle' | 'walk' | 'sit' | 'sleep' | 'groom' | 'celebrate', PetSpriteAnimSpec>;
}

const STANDARD_ANIMS: Record<'idle' | 'walk' | 'sit' | 'sleep' | 'groom' | 'celebrate', PetSpriteAnimSpec> = {
  idle: { row: 0, frames: 4, fps: 4, loop: true },
  walk: { row: 1, frames: 4, fps: 8, loop: true },
  sit: { row: 2, frames: 2, fps: 3, loop: true },
  sleep: { row: 3, frames: 2, fps: 2, loop: true },
  groom: { row: 4, frames: 4, fps: 5, loop: true },
  celebrate: { row: 5, frames: 4, fps: 8, loop: false },
};

export const PRO_PET_PACKS: PetSpritePackDef[] = [
  {
    packId: 'lasttick_cat_ginger',
    legacySpeciesAlias: 'cat_orange',
    displayName: 'Ginger Tabby Cat',
    species: 'cat',
    authorCredit: 'Last tick (64x64 Pixel Cats)',
    licenseCode: 'FREE-COMMERCIAL',
    sourceUrl: 'https://last-tick.itch.io/animated-pixel-cats-64x64',
    frameWidth: 24,
    frameHeight: 24,
    recommendedScale: 2,
    palette: { coat: '#F59E0B', coatShade: '#D97706', belly: '#FEF3C7', accent: '#B45309', eye: '#1F2937', nose: '#FB7185' },
    animations: STANDARD_ANIMS,
  },
  {
    packId: 'luizmelo_cat_calico',
    legacySpeciesAlias: 'cat_calico',
    displayName: 'Calico Studio Cat',
    species: 'cat',
    authorCredit: 'LuizMelo (Pet Cats Pack)',
    licenseCode: 'CC0-1.0',
    sourceUrl: 'https://luizmelo.itch.io/pet-cat-pack',
    frameWidth: 24,
    frameHeight: 24,
    recommendedScale: 2,
    palette: { coat: '#FFFDF8', coatShade: '#E7E0D3', belly: '#FFFFFF', accent: '#EA580C', eye: '#1E293B', nose: '#F472B6' },
    animations: STANDARD_ANIMS,
  },
  {
    packId: 'lasttick_cat_black',
    legacySpeciesAlias: 'cat_void',
    displayName: 'Midnight Void Cat',
    species: 'cat',
    authorCredit: 'Last tick (64x64 Pixel Cats)',
    licenseCode: 'FREE-COMMERCIAL',
    sourceUrl: 'https://last-tick.itch.io/animated-pixel-cats-64x64',
    frameWidth: 24,
    frameHeight: 24,
    recommendedScale: 2,
    palette: { coat: '#27272A', coatShade: '#18181B', belly: '#3F3F46', accent: '#52525B', eye: '#FDE047', nose: '#F472B6' },
    animations: STANDARD_ANIMS,
  },
  {
    packId: 'luizmelo_cat_tuxedo',
    legacySpeciesAlias: 'cat_tuxedo',
    displayName: 'Tuxedo Scholar Cat',
    species: 'cat',
    authorCredit: 'LuizMelo (Pet Cats Pack)',
    licenseCode: 'CC0-1.0',
    sourceUrl: 'https://luizmelo.itch.io/pet-cat-pack',
    frameWidth: 24,
    frameHeight: 24,
    recommendedScale: 2,
    palette: { coat: '#1E293B', coatShade: '#0F172A', belly: '#F8FAFC', accent: '#475569', eye: '#34D399', nose: '#FB7185' },
    animations: STANDARD_ANIMS,
  },
  {
    packId: 'luizmelo_dog_akita',
    legacySpeciesAlias: 'shiba_mini',
    displayName: 'Cozy Akita / Shiba',
    species: 'dog',
    authorCredit: 'LuizMelo (Pet Dogs Pack)',
    licenseCode: 'CC0-1.0',
    sourceUrl: 'https://luizmelo.itch.io/pet-dogs-pack',
    frameWidth: 24,
    frameHeight: 24,
    recommendedScale: 2,
    palette: { coat: '#E07A38', coatShade: '#B45309', belly: '#FFF8EB', accent: '#78350F', eye: '#1C1917', nose: '#1C1917' },
    animations: STANDARD_ANIMS,
  },
  {
    packId: 'niffirg_capybara',
    legacySpeciesAlias: 'capy_mini',
    displayName: 'Charlie Capybara',
    species: 'capybara',
    authorCredit: 'niffirgGames (Charlie Capybara)',
    licenseCode: 'FREE-COMMERCIAL',
    sourceUrl: 'https://niffirggames.itch.io/charliethecapybara',
    frameWidth: 24,
    frameHeight: 24,
    recommendedScale: 2,
    palette: { coat: '#A47148', coatShade: '#7F5539', belly: '#D4A373', accent: '#FB923C', eye: '#1F1612', nose: '#432818' },
    animations: STANDARD_ANIMS,
  },
  {
    packId: 'elthen_fox',
    legacySpeciesAlias: 'cat_grey',
    displayName: 'Woodland Pixel Fox',
    species: 'fox',
    authorCredit: 'Elthen Pixel Art Shop',
    licenseCode: 'FREE-COMMERCIAL',
    sourceUrl: 'https://elthen.itch.io/2d-pixel-art-fox-sprites',
    frameWidth: 24,
    frameHeight: 24,
    recommendedScale: 2,
    palette: { coat: '#EA580C', coatShade: '#C2410C', belly: '#FFF7ED', accent: '#27272A', eye: '#18181B', nose: '#18181B' },
    animations: STANDARD_ANIMS,
  },
  {
    packId: 'duckhive_bunny',
    legacySpeciesAlias: 'cat_white',
    displayName: 'Hip-Hop Pastel Bunny',
    species: 'bunny',
    authorCredit: 'Duckhive (CC0 Bunny)',
    licenseCode: 'CC0-1.0',
    sourceUrl: 'https://duckhive.itch.io/bunny',
    frameWidth: 24,
    frameHeight: 24,
    recommendedScale: 2,
    palette: { coat: '#FFF8FA', coatShade: '#F1DCE4', belly: '#FFFFFF', accent: '#FDA4AF', eye: '#3B2B25', nose: '#FB7185' },
    animations: STANDARD_ANIMS,
  },
];

export function resolvePetPack(speciesOrPackId: string): PetSpritePackDef {
  return (
    PRO_PET_PACKS.find(
      (p) => p.packId === speciesOrPackId || p.legacySpeciesAlias === speciesOrPackId,
    ) ?? PRO_PET_PACKS[1]
  );
}

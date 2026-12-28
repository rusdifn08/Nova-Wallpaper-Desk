import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ExternalLink,
  Heart,
  PawPrint,
  RotateCcw,
  Shuffle,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import { commands, type AppSettings } from '../../bindings';
import {
  savePopupPrefs,
  usePopupPrefs,
  type PopupDeliveryMode,
} from '../../components/ui/AutoDismissToastCard';
import { useMochiStore } from '../../store/useMochiStore';
import { getThemeDef } from '../../themes/themeCatalog';
import {
  AURA_OPTIONS,
  BEHAVIOR_MODES,
  COAT_PRESETS,
  DEFAULT_PET_CUSTOM_PROFILE,
  getSpeciesMeta,
  getSpeciesVoiceCue,
  HEADWEAR_OPTIONS,
  NECKWEAR_OPTIONS,
  resolvePetColors,
  savePetCustomProfile,
  STUDIO_PET_SPECIES,
  usePetCustomProfile,
  type AmbientCritterColorMode,
  type PetAuraId,
  type PetCoatPresetId,
  type PetHeadwearId,
  type PetNeckwearId,
  type PetSpeciesId,
} from './petCustomization';
import { StudioVectorPetSvg, type StudioPetState } from './StudioVectorPetSvg';

const AMBIENT_CREATURE_TOGGLES: {
  key: keyof Pick<
    AppSettings['animals'],
    | 'roaming_cat'
    | 'waddling_ducklings'
    | 'hopping_shiba'
    | 'butterflies'
    | 'koi_fish'
    | 'blinking_owl'
  >;
  label: string;
  desc: string;
}[] = [
  { key: 'roaming_cat', label: 'Kucing Jalan', desc: 'Kucing vector berjalan tenang di tepi bawah' },
  { key: 'waddling_ducklings', label: 'Anak Bebek', desc: 'Bebek kecil melenggang ceria di lantai meja' },
  { key: 'hopping_shiba', label: 'Shiba Lompat', desc: 'Anak anjing Shiba melompat riang' },
  { key: 'butterflies', label: 'Kupu-kupu', desc: 'Kupu-kupu pastel terbang melayang lembut' },
  { key: 'koi_fish', label: 'Ikan Koi', desc: 'Ikan koi berenang halus di area wallpaper' },
  { key: 'blinking_owl', label: 'Burung Hantu', desc: 'Burung hantu mungil berkedip di pojok atas' },
];

export const PetCustomizationStudio: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { roamingPet, settings, updateSettings, refreshBootstrap } = useMochiStore();
  const custom = usePetCustomProfile();
  const popupPrefs = usePopupPrefs();
  const themeId = settings?.wallpaper.theme_id ?? 'mochi_cat_cafe';
  const themeDef = useMemo(() => getThemeDef(themeId), [themeId]);
  const colors = useMemo(
    () => resolvePetColors(custom, themeDef.accentHex),
    [custom, themeDef.accentHex],
  );
  const currentSpecies = useMemo(() => getSpeciesMeta(custom.speciesId), [custom.speciesId]);

  const [previewState, setPreviewState] = useState<StudioPetState>('idle');
  const [previewPhase, setPreviewPhase] = useState(0);
  const [petNameDraft, setPetNameDraft] = useState(roamingPet?.pet_name ?? 'Mochi');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [subTab, setSubTab] = useState<'karakter' | 'aksesori' | 'perilaku' | 'hewan'>('karakter');
  const [speciesGroupFilter, setSpeciesGroupFilter] = useState<'all' | 'cat' | 'mammal' | 'unique'>('all');
  const previewTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const filteredSpecies = useMemo(
    () =>
      speciesGroupFilter === 'all'
        ? STUDIO_PET_SPECIES
        : STUDIO_PET_SPECIES.filter((s) => s.group === speciesGroupFilter),
    [speciesGroupFilter],
  );

  useEffect(() => {
    setPetNameDraft(roamingPet?.pet_name ?? 'Mochi');
  }, [roamingPet?.pet_name]);

  useEffect(() => {
    const id = window.setInterval(() => {
      setPreviewPhase((p) => p + 0.14);
    }, 55);
    return () => window.clearInterval(id);
  }, []);

  const flashStatus = (msg: string) => {
    setStatusMsg(msg);
    if (previewTimerRef.current) clearTimeout(previewTimerRef.current);
    previewTimerRef.current = setTimeout(() => setStatusMsg(null), 2600);
  };

  const syncBackendPet = async (
    patch: Partial<{
      is_enabled: boolean;
      pet_species: string;
      pet_name: string;
      scale: number;
      roam_speed: number;
      sleep_during_focus: boolean;
      show_emote_bubbles: boolean;
    }>,
  ) => {
    if (!roamingPet) return;
    const res = await commands.updateRoamingPetConfig({
      ...roamingPet,
      ...patch,
    });
    if (res.status === 'ok') {
      await refreshBootstrap();
    }
  };

  const handleSelectSpecies = async (id: PetSpeciesId) => {
    const meta = getSpeciesMeta(id);
    savePetCustomProfile({ speciesId: id });
    await syncBackendPet({ pet_species: meta.legacyPackId, is_enabled: true });
    setPreviewState('celebrate');
    window.setTimeout(() => setPreviewState('idle'), 1100);
    flashStatus(`Karakter diganti ke ${meta.name}`);
  };

  const handleRandomize = async () => {
    const sp = STUDIO_PET_SPECIES[Math.floor(Math.random() * STUDIO_PET_SPECIES.length)];
    const coat = COAT_PRESETS.filter((c) => c.id !== 'custom')[
      Math.floor(Math.random() * (COAT_PRESETS.length - 1))
    ];
    const hw = HEADWEAR_OPTIONS[Math.floor(Math.random() * HEADWEAR_OPTIONS.length)];
    const nw = NECKWEAR_OPTIONS[Math.floor(Math.random() * NECKWEAR_OPTIONS.length)];
    const au = AURA_OPTIONS[Math.floor(Math.random() * AURA_OPTIONS.length)];
    const accentChoices = ['#F472B6', '#38BDF8', '#10B981', '#F59E0B', '#A855F7', '#EF4444'];
    const accent = accentChoices[Math.floor(Math.random() * accentChoices.length)];
    savePetCustomProfile({
      speciesId: sp.id,
      coatPreset: coat.id,
      headwear: hw.id,
      neckwear: nw.id,
      aura: au.id,
      accentCollarHex: accent,
    });
    await syncBackendPet({ pet_species: sp.legacyPackId, is_enabled: true });
    setPreviewState('celebrate');
    window.setTimeout(() => setPreviewState('idle'), 1200);
    flashStatus(`Gaya acak diterapkan: ${sp.name}`);
  };

  const handleReset = async () => {
    savePetCustomProfile(DEFAULT_PET_CUSTOM_PROFILE);
    await syncBackendPet({
      pet_species: 'lasttick_cat_ginger',
      scale: 1.0,
      roam_speed: 1.0,
      is_enabled: true,
      sleep_during_focus: true,
      show_emote_bubbles: true,
    });
    flashStatus('Gaya hewan dikembalikan ke default');
  };

  const extraAmbientEnabled = Boolean(settings?.animals.show_extra_ambient_animals);

  const toggleExtraAmbient = async (next: boolean) => {
    if (!settings) return;
    await updateSettings({
      ...settings,
      animals: {
        ...settings.animals,
        show_extra_ambient_animals: next,
        show_on_wallpaper: next ? true : settings.animals.show_on_wallpaper,
        show_on_overlay: next ? true : settings.animals.show_on_overlay,
      },
    });
    flashStatus(
      next
        ? 'Hewan pendamping tambahan diaktifkan di desktop'
        : 'Hewan tambahan disembunyikan (hanya 1 pet utama)',
    );
  };

  const petScale = roamingPet?.scale ?? 1.0;
  const petSpeed = roamingPet?.roam_speed ?? 1.0;

  return (
    <div className="flex flex-col gap-3.5 text-[var(--text-primary)]">
      {/* === LIVE INTERACTIVE PREVIEW STAGE === */}
      <div
        className={`relative rounded-2xl border border-[var(--border-subtle)] overflow-hidden ${
          compact ? 'p-3' : 'p-4'
        }`}
        style={{
          background:
            'radial-gradient(circle at 50% 35%, color-mix(in srgb, var(--accent-primary) 16%, var(--surface-widget-elevated)), var(--surface-interactive))',
        }}
      >
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-7 h-7 rounded-xl bg-[var(--accent-primary)]/15 text-[var(--accent-primary)] flex items-center justify-center shrink-0">
              <PawPrint className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <div className="text-xs font-extrabold truncate">
                {roamingPet?.pet_name || 'Mochi'} · {currentSpecies.name}
              </div>
              <div className="text-[10px] text-[var(--text-secondary)] truncate">
                {custom.renderStyle === 'studio_vector' ? 'Vector Studio Halus' : 'Pixel Art 32-Bit'} ·{' '}
                {BEHAVIOR_MODES.find((b) => b.id === custom.behaviorMode)?.label}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                void commands.playUiSfx(getSpeciesVoiceCue(custom.speciesId));
                setPreviewState('celebrate');
                window.setTimeout(() => setPreviewState('idle'), 900);
              }}
              className="px-2 py-1 rounded-lg bg-[var(--surface-widget)] border border-[var(--border-subtle)] text-[10.5px] font-bold flex items-center gap-1 cursor-pointer hover:border-[var(--accent-primary)]"
              title={`Tes suara khas ${currentSpecies.name}`}
            >
              <Volume2 className="w-3 h-3 text-[var(--accent-secondary)]" /> Tes Suara
            </button>
            <button
              type="button"
              onClick={() => void handleRandomize()}
              className="px-2 py-1 rounded-lg bg-[var(--surface-widget)] border border-[var(--border-subtle)] text-[10.5px] font-bold flex items-center gap-1 cursor-pointer hover:border-[var(--accent-primary)]"
              title="Acak kombinasi ras, warna & aksesori"
            >
              <Shuffle className="w-3 h-3 text-[var(--accent-primary)]" /> Acak
            </button>
            <button
              type="button"
              onClick={() => void handleReset()}
              className="p-1.5 rounded-lg bg-[var(--surface-widget)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              title="Reset ke bawaan"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Stage Floor + Animated Pet */}
        <div className="relative flex flex-col items-center justify-end h-28 rounded-xl bg-black/5 dark:bg-black/20 border border-white/10 overflow-hidden">
          <div className="absolute inset-x-0 bottom-0 h-5 bg-gradient-to-t from-black/20 to-transparent" />
          <div
            className="relative z-10 cursor-pointer"
            onClick={() => {
              void commands.playUiSfx('mascot_purr');
              setPreviewState('celebrate');
              window.setTimeout(() => setPreviewState('idle'), 1200);
            }}
            title="Klik untuk tes reaksi elus"
          >
            <StudioVectorPetSvg
              speciesId={custom.speciesId}
              colors={colors}
              headwear={custom.headwear}
              neckwear={custom.neckwear}
              aura={custom.aura}
              state={previewState}
              phase={previewPhase}
              className={compact ? 'w-20 h-20' : 'w-24 h-24'}
            />
          </div>
        </div>

        {/* Action Test Pills + Style Switch */}
        <div className="mt-2.5 flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1 flex-wrap">
            {(
              [
                { id: 'walk', label: 'Jalan' },
                { id: 'zoomies', label: 'Zoomies' },
                { id: 'stretch', label: 'Stretch' },
                { id: 'play_ball', label: 'Main Bola' },
                { id: 'chase_butterfly', label: 'Kupu-kupu' },
                { id: 'yawn', label: 'Menguap' },
                { id: 'loaf', label: 'Loaf' },
                { id: 'sleep', label: 'Tidur' },
                { id: 'celebrate', label: 'Lompat' },
              ] as { id: StudioPetState; label: string }[]
            ).map((act) => (
              <button
                key={act.id}
                type="button"
                onClick={() => {
                  setPreviewState(act.id);
                  if (act.id === 'celebrate') {
                    void commands.playUiSfx(getSpeciesVoiceCue(custom.speciesId));
                  } else if (act.id === 'zoomies') {
                    void commands.playUiSfx('pet_zoomies');
                  } else if (act.id === 'yawn') {
                    void commands.playUiSfx('pet_yawn');
                  } else if (act.id === 'play_ball' || act.id === 'chase_butterfly') {
                    void commands.playUiSfx('pet_bunny_hop');
                  }
                }}
                className={`px-2 py-0.5 rounded-lg text-[10px] font-bold cursor-pointer transition-colors ${
                  previewState === act.id
                    ? 'bg-[var(--accent-primary)] text-white'
                    : 'bg-[var(--surface-widget)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {act.label}
              </button>
            ))}
          </div>

          <div className="inline-flex p-0.5 rounded-lg bg-[var(--surface-widget)] border border-[var(--border-subtle)] text-[10px] font-bold">
            <button
              type="button"
              onClick={() => savePetCustomProfile({ renderStyle: 'studio_vector' })}
              className={`px-2 py-0.5 rounded-md cursor-pointer ${
                custom.renderStyle === 'studio_vector'
                  ? 'bg-[var(--accent-primary)] text-white'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              Vector
            </button>
            <button
              type="button"
              onClick={() => savePetCustomProfile({ renderStyle: 'crisp_pixel' })}
              className={`px-2 py-0.5 rounded-md cursor-pointer ${
                custom.renderStyle === 'crisp_pixel'
                  ? 'bg-[var(--accent-primary)] text-white'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              Pixel 32
            </button>
          </div>
        </div>

        {statusMsg && (
          <div className="mt-2 px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 text-[10.5px] font-bold flex items-center gap-1">
            <Check className="w-3 h-3 shrink-0" /> {statusMsg}
          </div>
        )}
      </div>

      {/* === SUB-TAB BAR === */}
      <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-[var(--surface-interactive)]/80 border border-[var(--border-subtle)]">
        {(
          [
            { id: 'karakter', label: 'Karakter' },
            { id: 'aksesori', label: 'Aksesori' },
            { id: 'perilaku', label: 'Perilaku' },
            { id: 'hewan', label: 'Hewan Lain' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id)}
            className={`py-1.5 px-2 rounded-lg text-[10.5px] font-extrabold cursor-pointer transition-all ${
              subTab === t.id
                ? 'bg-[var(--surface-widget-elevated)] text-[var(--accent-primary)] shadow-xs'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* === SUB-TAB 1: KARAKTER & WARNA === */}
      {subTab === 'karakter' && (
        <div className="flex flex-col gap-3">
          {/* Pet Name + Master Show Toggle */}
          <div className="flex items-center gap-2 flex-wrap">
            <input
              type="text"
              value={petNameDraft}
              onChange={(e) => setPetNameDraft(e.target.value)}
              placeholder="Nama hewan..."
              className="flex-1 min-w-[120px] px-2.5 py-1.5 rounded-xl text-xs bg-[var(--surface-interactive)] border border-[var(--border-subtle)] outline-none focus:border-[var(--accent-primary)]"
            />
            <button
              type="button"
              onClick={() => {
                void syncBackendPet({ pet_name: petNameDraft.trim() || 'Mochi' });
                flashStatus(`Nama disimpan: ${petNameDraft.trim() || 'Mochi'}`);
              }}
              className="px-3 py-1.5 rounded-xl bg-[var(--accent-primary)] text-white text-[11px] font-bold cursor-pointer hover:brightness-110"
            >
              Simpan Nama
            </button>
            <label className="flex items-center gap-1.5 text-[11px] font-bold cursor-pointer px-2.5 py-1.5 rounded-xl bg-[var(--surface-interactive)] border border-[var(--border-subtle)]">
              <input
                type="checkbox"
                checked={roamingPet?.is_enabled !== false}
                onChange={(e) => void syncBackendPet({ is_enabled: e.target.checked })}
              />
              Tampil
            </label>
          </div>

          {/* Species Category Filter Pills */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {(
              [
                { id: 'all', label: `Semua (${STUDIO_PET_SPECIES.length})` },
                { id: 'cat', label: `Kucing (${STUDIO_PET_SPECIES.filter((s) => s.group === 'cat').length})` },
                { id: 'mammal', label: `Mamalia (${STUDIO_PET_SPECIES.filter((s) => s.group === 'mammal').length})` },
                { id: 'unique', label: `Burung & Unik (${STUDIO_PET_SPECIES.filter((s) => s.group === 'unique').length})` },
              ] as const
            ).map((grp) => (
              <button
                key={grp.id}
                type="button"
                onClick={() => setSpeciesGroupFilter(grp.id)}
                className={`px-2.5 py-1 rounded-full text-[10.5px] font-bold border cursor-pointer transition-all ${
                  speciesGroupFilter === grp.id
                    ? 'bg-[var(--accent-primary)] border-[var(--accent-primary)] text-white shadow-xs'
                    : 'bg-[var(--surface-widget)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--accent-primary)]/45'
                }`}
              >
                {grp.label}
              </button>
            ))}
          </div>

          {/* 16 Species Grid */}
          <div className={`grid gap-2 ${compact ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-4 md:grid-cols-6'}`}>
            {filteredSpecies.map((sp) => {
              const active = custom.speciesId === sp.id;
              const previewColors = resolvePetColors(
                { ...custom, speciesId: sp.id, coatPreset: 'original' },
                themeDef.accentHex,
              );
              return (
                <button
                  key={sp.id}
                  type="button"
                  onClick={() => void handleSelectSpecies(sp.id)}
                  className={`p-2 rounded-xl border-2 flex flex-col items-center gap-1 text-center cursor-pointer transition-all ${
                    active
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/12 shadow-xs'
                      : 'border-[var(--border-subtle)] bg-[var(--surface-widget)] hover:border-[var(--accent-primary)]/45'
                  }`}
                >
                  <StudioVectorPetSvg
                    speciesId={sp.id}
                    colors={previewColors}
                    headwear="none"
                    neckwear="none"
                    aura="none"
                    state="sit"
                    phase={0}
                    className="w-11 h-11"
                  />
                  <span className="text-[10.5px] font-extrabold leading-tight line-clamp-1">
                    {sp.name}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Coat Presets & Custom Color Pickers */}
          <div className="p-3 rounded-xl bg-[var(--surface-interactive)]/55 border border-[var(--border-subtle)] flex flex-col gap-2.5">
            <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-[var(--text-secondary)]">
              Warna Bulu &amp; Palet
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              {COAT_PRESETS.map((preset) => {
                const active = custom.coatPreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() =>
                      savePetCustomProfile({ coatPreset: preset.id as PetCoatPresetId })
                    }
                    className={`flex items-center gap-1.5 px-2 py-1 rounded-full border text-[10px] font-bold cursor-pointer transition-all ${
                      active
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/15 text-[var(--text-primary)]'
                        : 'border-[var(--border-subtle)] bg-[var(--surface-widget)] text-[var(--text-secondary)]'
                    }`}
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-black/15 shrink-0"
                      style={{ background: preset.swatch }}
                    />
                    <span>{preset.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-3 gap-2 pt-1">
              <label className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-[var(--surface-widget)] border border-[var(--border-subtle)] text-[10.5px] font-semibold cursor-pointer">
                <span>Bulu</span>
                <input
                  type="color"
                  value={custom.customCoatHex}
                  onChange={(e) =>
                    savePetCustomProfile({
                      coatPreset: 'custom',
                      customCoatHex: e.target.value,
                    })
                  }
                  className="w-6 h-5 rounded cursor-pointer border-0 bg-transparent p-0"
                />
              </label>
              <label className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-[var(--surface-widget)] border border-[var(--border-subtle)] text-[10.5px] font-semibold cursor-pointer">
                <span>Mata</span>
                <input
                  type="color"
                  value={custom.customEyeHex}
                  onChange={(e) =>
                    savePetCustomProfile({
                      coatPreset: 'custom',
                      customEyeHex: e.target.value,
                    })
                  }
                  className="w-6 h-5 rounded cursor-pointer border-0 bg-transparent p-0"
                />
              </label>
              <label className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-[var(--surface-widget)] border border-[var(--border-subtle)] text-[10.5px] font-semibold cursor-pointer">
                <span>Aksen</span>
                <input
                  type="color"
                  value={custom.accentCollarHex}
                  onChange={(e) => savePetCustomProfile({ accentCollarHex: e.target.value })}
                  className="w-6 h-5 rounded cursor-pointer border-0 bg-transparent p-0"
                />
              </label>
            </div>
          </div>
        </div>
      )}

      {/* === SUB-TAB 2: AKSESORI & AURA === */}
      {subTab === 'aksesori' && (
        <div className="flex flex-col gap-3">
          <div className="p-3 rounded-xl bg-[var(--surface-interactive)]/55 border border-[var(--border-subtle)] space-y-2">
            <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-[var(--text-secondary)]">
              Topi &amp; Kepala
            </div>
            <div className="flex flex-wrap gap-1.5">
              {HEADWEAR_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => savePetCustomProfile({ headwear: opt.id as PetHeadwearId })}
                  className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border cursor-pointer transition-colors ${
                    custom.headwear === opt.id
                      ? 'bg-[var(--accent-primary)] border-[var(--accent-primary)] text-white'
                      : 'bg-[var(--surface-widget)] border-[var(--border-subtle)] hover:border-[var(--accent-primary)]/50'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-[var(--surface-interactive)]/55 border border-[var(--border-subtle)] space-y-2">
            <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-[var(--text-secondary)]">
              Kalung &amp; Syal
            </div>
            <div className="flex flex-wrap gap-1.5">
              {NECKWEAR_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => savePetCustomProfile({ neckwear: opt.id as PetNeckwearId })}
                  className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border cursor-pointer transition-colors ${
                    custom.neckwear === opt.id
                      ? 'bg-[var(--accent-primary)] border-[var(--accent-primary)] text-white'
                      : 'bg-[var(--surface-widget)] border-[var(--border-subtle)] hover:border-[var(--accent-primary)]/50'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-[var(--surface-interactive)]/55 border border-[var(--border-subtle)] space-y-2">
            <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-[var(--text-secondary)] flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-[var(--accent-primary)]" /> Efek Aura Halus
            </div>
            <div className="flex flex-wrap gap-1.5">
              {AURA_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => savePetCustomProfile({ aura: opt.id as PetAuraId })}
                  className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border cursor-pointer transition-colors ${
                    custom.aura === opt.id
                      ? 'bg-[var(--accent-secondary)] border-[var(--accent-secondary)] text-white'
                      : 'bg-[var(--surface-widget)] border-[var(--border-subtle)] hover:border-[var(--accent-secondary)]/50'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* === SUB-TAB 3: PERILAKU, UKURAN & KECEPATAN === */}
      {subTab === 'perilaku' && (
        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {BEHAVIOR_MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => savePetCustomProfile({ behaviorMode: m.id })}
                className={`p-2.5 rounded-xl border-2 text-left cursor-pointer transition-all ${
                  custom.behaviorMode === m.id
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/12'
                    : 'border-[var(--border-subtle)] bg-[var(--surface-widget)] hover:border-[var(--accent-primary)]/45'
                }`}
              >
                <div className="text-xs font-extrabold">{m.label}</div>
                <div className="text-[10.5px] text-[var(--text-secondary)] mt-0.5 leading-snug">
                  {m.desc}
                </div>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-xl bg-[var(--surface-interactive)]/55 border border-[var(--border-subtle)]">
            <label className="block">
              <div className="flex justify-between text-[11px] font-bold mb-1">
                <span>Ukuran Hewan</span>
                <span className="tabular-nums text-[var(--accent-primary)]">{petScale.toFixed(2)}×</span>
              </div>
              <input
                type="range"
                min={0.75}
                max={1.75}
                step={0.05}
                value={petScale}
                onChange={(e) => void syncBackendPet({ scale: Number(e.target.value) })}
                className="w-full accent-[var(--accent-primary)]"
              />
            </label>

            <label className="block">
              <div className="flex justify-between text-[11px] font-bold mb-1">
                <span>Kecepatan Gerak</span>
                <span className="tabular-nums text-[var(--accent-secondary)]">{petSpeed.toFixed(1)}×</span>
              </div>
              <input
                type="range"
                min={0.4}
                max={2.0}
                step={0.1}
                value={petSpeed}
                onChange={(e) => void syncBackendPet({ roam_speed: Number(e.target.value) })}
                className="w-full accent-[var(--accent-secondary)]"
              />
            </label>
          </div>

          <div className="p-3 rounded-xl bg-[var(--surface-interactive)]/55 border border-[var(--border-subtle)] flex flex-col gap-2">
            <div>
              <div className="text-[11px] font-extrabold">Mode Pop-up Pengingat</div>
              <div className="text-[10px] text-[var(--text-secondary)]">
                Pilih apakah pengingat Hidrasi, Postur &amp; Mata tampil sebagai balon hewan saja, kartu sudut, atau keduanya.
              </div>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'pet_bubble', label: 'Hanya Kucing' },
                  { id: 'card', label: 'Kartu Sudut' },
                  { id: 'both', label: 'Keduanya' },
                ] as { id: PopupDeliveryMode; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    savePopupPrefs({ deliveryMode: opt.id });
                    flashStatus(`Mode pop-up diatur ke: ${opt.label}`);
                  }}
                  className={`px-2 py-1.5 rounded-xl text-[10.5px] font-bold border cursor-pointer transition-colors ${
                    popupPrefs.deliveryMode === opt.id
                      ? 'bg-[var(--accent-primary)] border-[var(--accent-primary)] text-white'
                      : 'bg-[var(--surface-widget)] border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--accent-primary)]/45'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-3 text-[11px] font-bold">
            <label className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[var(--surface-interactive)]/65 border border-[var(--border-subtle)] cursor-pointer">
              <input
                type="checkbox"
                checked={custom.petSoundsEnabled !== false}
                onChange={(e) => {
                  savePetCustomProfile({ petSoundsEnabled: e.target.checked });
                  flashStatus(
                    e.target.checked
                      ? 'Efek suara hewan otomatis diaktifkan'
                      : 'Efek suara hewan otomatis dimatikan',
                  );
                }}
              />
              Efek Suara Hewan Otomatis
            </label>
            <label className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[var(--surface-interactive)]/65 border border-[var(--border-subtle)] cursor-pointer">
              <input
                type="checkbox"
                checked={roamingPet?.sleep_during_focus !== false}
                onChange={(e) => void syncBackendPet({ sleep_during_focus: e.target.checked })}
              />
              Tidur tenang saat Pomodoro berjalan
            </label>
            <label className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[var(--surface-interactive)]/65 border border-[var(--border-subtle)] cursor-pointer">
              <input
                type="checkbox"
                checked={roamingPet?.show_emote_bubbles !== false}
                onChange={(e) => void syncBackendPet({ show_emote_bubbles: e.target.checked })}
              />
              Tampilkan balon sapaan mini
            </label>
          </div>
        </div>
      )}

      {/* === SUB-TAB 4: HEWAN PENDAMPING TAMBAHAN === */}
      {subTab === 'hewan' && settings && (
        <div className="flex flex-col gap-3">
          <div className="p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-interactive)]/55 flex items-center justify-between gap-2 flex-wrap">
            <div>
              <div className="text-xs font-extrabold flex items-center gap-1.5">
                <Heart className="w-3.5 h-3.5 text-[var(--accent-primary)]" /> Hewan Tambahan Bergerak
              </div>
              <div className="text-[10.5px] text-[var(--text-secondary)]">
                Aktifkan jika ingin lebih dari 1 hewan lucu berjalan di wallpaper/overlay.
              </div>
            </div>
            <button
              type="button"
              onClick={() => void toggleExtraAmbient(!extraAmbientEnabled)}
              className={`px-3 py-1.5 rounded-xl text-[11px] font-bold cursor-pointer transition-colors ${
                extraAmbientEnabled
                  ? 'bg-[var(--accent-secondary)] text-white'
                  : 'bg-[var(--surface-widget)] border border-[var(--border-subtle)] text-[var(--text-primary)]'
              }`}
            >
              {extraAmbientEnabled ? 'Aktif' : 'Nonaktif'}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {AMBIENT_CREATURE_TOGGLES.map((item) => {
              const on = Boolean(settings.animals[item.key]);
              return (
                <label
                  key={item.key}
                  className={`flex items-start gap-2.5 p-2.5 rounded-xl border cursor-pointer transition-colors ${
                    on
                      ? 'border-[var(--accent-primary)]/50 bg-[var(--accent-primary)]/8'
                      : 'border-[var(--border-subtle)] bg-[var(--surface-widget)]'
                  }`}
                >
                  <input
                    type="checkbox"
                    className="mt-0.5"
                    checked={on}
                    onChange={(e) =>
                      void updateSettings({
                        ...settings,
                        animals: {
                          ...settings.animals,
                          show_extra_ambient_animals: true,
                          show_on_wallpaper: true,
                          show_on_overlay: true,
                          [item.key]: e.target.checked,
                        },
                      })
                    }
                  />
                  <div>
                    <div className="text-xs font-bold">{item.label}</div>
                    <div className="text-[10.5px] text-[var(--text-secondary)]">{item.desc}</div>
                  </div>
                </label>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 p-3 rounded-xl bg-[var(--surface-interactive)]/55 border border-[var(--border-subtle)]">
            <label className="block">
              <span className="text-[10.5px] font-bold block mb-1">Harmoni Warna</span>
              <select
                value={custom.ambientColorMode}
                onChange={(e) =>
                  savePetCustomProfile({
                    ambientColorMode: e.target.value as AmbientCritterColorMode,
                  })
                }
                className="w-full px-2 py-1 rounded-lg bg-[var(--surface-widget)] border border-[var(--border-subtle)] text-[11px] font-semibold"
              >
                <option value="natural">Alami</option>
                <option value="theme_accent">Senada Tema</option>
                <option value="pastel_dream">Pastel</option>
              </select>
            </label>

            <label className="block">
              <div className="flex justify-between text-[10.5px] font-bold mb-1">
                <span>Ukuran</span>
                <span className="tabular-nums">{custom.ambientScale.toFixed(2)}×</span>
              </div>
              <input
                type="range"
                min={0.65}
                max={1.5}
                step={0.05}
                value={custom.ambientScale}
                onChange={(e) => savePetCustomProfile({ ambientScale: Number(e.target.value) })}
                className="w-full accent-[var(--accent-primary)]"
              />
            </label>

            <label className="block">
              <div className="flex justify-between text-[10.5px] font-bold mb-1">
                <span>Kecepatan</span>
                <span className="tabular-nums">{settings.animals.movement_speed.toFixed(1)}×</span>
              </div>
              <input
                type="range"
                min={0.3}
                max={2.0}
                step={0.1}
                value={settings.animals.movement_speed}
                onChange={(e) =>
                  void updateSettings({
                    ...settings,
                    animals: {
                      ...settings.animals,
                      movement_speed: Number(e.target.value),
                    },
                  })
                }
                className="w-full accent-[var(--accent-secondary)]"
              />
            </label>
          </div>
        </div>
      )}
    </div>
  );
};

export const DesktopPetQuickPopover: React.FC<{
  onClose: () => void;
  onOpenFullStudio?: () => void;
}> = ({ onClose, onOpenFullStudio }) => {
  return (
    <div
      data-hitbox-id="wallpaper_pet_popover"
      data-wallpaper-popover="true"
      className="fixed bottom-14 right-4 z-[66] w-[420px] max-w-[94vw] max-h-[78vh] overflow-y-auto mochi-scroll p-3.5 rounded-2xl mochi-widget-surface bg-[var(--surface-widget-elevated)] text-[var(--text-primary)] backdrop-blur-2xl border border-[var(--border-subtle)] shadow-2xl flex flex-col gap-2.5"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--text-secondary)] flex items-center gap-1.5">
          <PawPrint className="w-3.5 h-3.5 text-[var(--accent-primary)]" /> Studio Kustom Pet &amp; Hewan
        </span>
        <div className="flex items-center gap-1">
          {onOpenFullStudio && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenFullStudio();
              }}
              className="px-2 py-0.5 rounded-lg bg-[var(--surface-interactive)] text-[10px] font-bold flex items-center gap-1 hover:text-[var(--accent-primary)] cursor-pointer"
            >
              <ExternalLink className="w-2.5 h-2.5" /> Studio
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-[var(--surface-interactive)] cursor-pointer"
            title="Tutup (Esc)"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <PetCustomizationStudio compact />
    </div>
  );
};

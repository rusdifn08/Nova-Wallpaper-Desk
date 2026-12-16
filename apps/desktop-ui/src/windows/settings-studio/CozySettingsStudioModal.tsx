import React, { useEffect, useMemo, useState } from 'react';
import { open, save } from '@tauri-apps/plugin-dialog';
import {
  Ban,
  CalendarDays,
  Camera,
  Check,
  FolderOpen,
  ImagePlus,
  LayoutTemplate,
  Palette,
  PawPrint,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Settings2,
  ShieldAlert,
  Shuffle,
  Sparkles,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { commands } from '../../bindings';
import { ROAMING_PET_SPECIES } from '../../companions/RoamingTaskbarPet';
import { applyCuratedBoardLayout } from '../../design-system/applySkin';
import { useMochiStore } from '../../store/useMochiStore';
import { LAUNCH_THEMES, type SkinPackId } from '../../themes/themeCatalog';
import { getThemePhotoSlotSpecs } from '../../widgets/photo-wall/PhotoWallBoardLayer';
import { POMODORO_GADGET_SKINS } from '../../widgets/pomodoro/SkeuomorphicPomodoro';

type ThemeCategoryFilter =
  | 'all'
  | 'cork_photo'
  | 'stationery'
  | 'living'
  | 'minimal_dark'
  | 'seasonal';

const ACCENT_SWATCHES = [
  { label: 'Mochi Pink', hex: '#FF7B9C' },
  { label: 'Tomato Pop', hex: '#FF5B37' },
  { label: 'Matcha Mint', hex: '#2EB872' },
  { label: 'Bauhaus Cobalt', hex: '#1E5BFF' },
  { label: 'Denim Indigo', hex: '#3B5578' },
  { label: 'Crimson Clip', hex: '#D94848' },
];

function formatRelativeBackup(ms: number | null | undefined, sizeBytes: number): string {
  if (!ms) return 'Menunggu snapshot pertama...';
  const dt = new Date(ms);
  const hh = String(dt.getHours()).padStart(2, '0');
  const mm = String(dt.getMinutes()).padStart(2, '0');
  const mb = (Math.max(1024, sizeBytes) / (1024 * 1024)).toFixed(2);
  return `Terakhir dicadangkan: ${dt.toLocaleDateString('id-ID')}, ${hh}:${mm} (${mb} MB)`;
}

export const CozySettingsStudioModal: React.FC = () => {
  const {
    settingsStudioOpen,
    setSettingsStudioOpen,
    profile,
    settings,
    roamingPet,
    widgets,
    workArea,
    customThemes,
    calendarSources,
    calendarSubcalendars,
    userPhotos,
    favoriteThemeIds,
    autoBackupStatus,
    updateSettings,
    refreshBootstrap,
    setOnboardingOpen,
  } = useMochiStore();

  const [displayName, setDisplayName] = useState(profile?.display_name ?? 'Teman Fokus');
  const [posterQuote, setPosterQuote] = useState(profile?.poster_quote ?? '');
  const [posterQuoteLine2, setPosterQuoteLine2] = useState(
    profile?.poster_quote_line_2 ?? '',
  );
  const [showGreetingPill, setShowGreetingPill] = useState(
    profile?.show_greeting_pill !== false,
  );
  const [safeZone, setSafeZone] = useState(profile?.icon_safe_zone ?? 'left');
  const [safeMargin, setSafeMargin] = useState(profile?.icon_safe_margin_px ?? 116);
  const [animationsEnabled, setAnimationsEnabled] = useState(
    profile?.animations_enabled ?? true,
  );
  const [petName, setPetName] = useState(roamingPet?.pet_name ?? 'Mochi');
  const [petSpecies, setPetSpecies] = useState(roamingPet?.pet_species ?? 'cat_calico');
  const [petEnabled, setPetEnabled] = useState(roamingPet?.is_enabled ?? true);
  const [petSleepFocus, setPetSleepFocus] = useState(
    roamingPet?.sleep_during_focus ?? true,
  );
  const [petShowEmotes, setPetShowEmotes] = useState(
    roamingPet?.show_emote_bubbles ?? true,
  );
  const [petEmoteFreq, setPetEmoteFreq] = useState(
    roamingPet?.emote_frequency ?? 'normal',
  );
  const [themeFilter, setThemeFilter] = useState<ThemeCategoryFilter>('all');
  const [themeSearch, setThemeSearch] = useState('');

  // Calendar / Sync inputs
  const [icalName, setIcalName] = useState('Google Calendar (Private iCal)');
  const [icalUrl, setIcalUrl] = useState('');
  const [googleClientId, setGoogleClientId] = useState('');
  const [syncStatusMsg, setSyncStatusMsg] = useState<string | null>(null);
  const [calExpanded, setCalExpanded] = useState(true);

  // Vault / Reset state
  const [vaultPass, setVaultPass] = useState('novawalldesk');
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [resetKeyword, setResetKeyword] = useState('');
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  useEffect(() => {
    if (!settingsStudioOpen) return;
    setDisplayName(profile?.display_name ?? 'Teman Fokus');
    setPosterQuote(profile?.poster_quote ?? '');
    setPosterQuoteLine2(profile?.poster_quote_line_2 ?? '');
    setShowGreetingPill(profile?.show_greeting_pill !== false);
    setSafeZone(profile?.icon_safe_zone ?? 'left');
    setSafeMargin(profile?.icon_safe_margin_px ?? 116);
    setAnimationsEnabled(profile?.animations_enabled ?? true);
    setPetName(roamingPet?.pet_name ?? 'Mochi');
    setPetSpecies(roamingPet?.pet_species ?? 'cat_calico');
    setPetEnabled(roamingPet?.is_enabled ?? true);
    setPetSleepFocus(roamingPet?.sleep_during_focus ?? true);
    setPetShowEmotes(roamingPet?.show_emote_bubbles ?? true);
    setPetEmoteFreq(roamingPet?.emote_frequency ?? 'normal');
  }, [settingsStudioOpen, profile, roamingPet]);

  useEffect(() => {
    if (!settingsStudioOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSettingsStudioOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [settingsStudioOpen, setSettingsStudioOpen]);

  const filteredThemes = useMemo(() => {
    const q = themeSearch.trim().toLowerCase();
    const list = LAUNCH_THEMES.filter((t) => {
      const cat = t.category ?? 'living';
      if (themeFilter === 'cork_photo' && cat !== 'cork_photo') return false;
      if (themeFilter === 'stationery' && cat !== 'stationery') return false;
      if (themeFilter === 'living' && cat !== 'living') return false;
      if (
        themeFilter === 'minimal_dark' &&
        cat !== 'minimal_dark' &&
        !t.dayPalette.isDark
      ) {
        return false;
      }
      if (themeFilter === 'seasonal' && cat !== 'seasonal') return false;
      if (
        q &&
        !t.name.toLowerCase().includes(q) &&
        !t.tagline.toLowerCase().includes(q) &&
        !t.styleLabel.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
    // Sort starred favorite themes to the top
    return [...list].sort((a, b) => {
      const fa = favoriteThemeIds.includes(a.id) ? 0 : 1;
      const fb = favoriteThemeIds.includes(b.id) ? 0 : 1;
      return fa - fb;
    });
  }, [themeFilter, themeSearch, favoriteThemeIds]);

  if (!settingsStudioOpen || !settings) return null;

  const activeThemeDef =
    LAUNCH_THEMES.find((t) => t.id === settings.wallpaper.theme_id) ?? LAUNCH_THEMES[0];
  const connectedCalCount =
    calendarSubcalendars.filter((c) => c.is_selected).length ||
    calendarSources.filter((s) => s.is_enabled).length;

  const savePersonalization = async (overrides?: {
    icon_safe_zone?: string;
    icon_safe_margin_px?: number;
    animations_enabled?: boolean;
    poster_image_path?: string | null;
    show_greeting_pill?: boolean;
  }) => {
    const res = await commands.updateV2Personalization({
      display_name: displayName.trim() || 'Teman Fokus',
      poster_quote: posterQuote.trim(),
      poster_quote_line_2: posterQuoteLine2.trim(),
      poster_image_path: overrides?.poster_image_path ?? null,
      icon_safe_zone: overrides?.icon_safe_zone ?? safeZone,
      icon_safe_margin_px: overrides?.icon_safe_margin_px ?? safeMargin,
      animations_enabled: overrides?.animations_enabled ?? animationsEnabled,
      onboarding_completed: null,
      show_greeting_pill: overrides?.show_greeting_pill ?? showGreetingPill,
    });
    if (res.status === 'ok') {
      await refreshBootstrap();
      setStatusBanner('Personalisasi tersimpan.');
    }
  };

  const handlePickPosterPhoto = async () => {
    const selected = await open({
      multiple: false,
      title: 'Pilih Foto Poster',
      filters: [{ name: 'Gambar', extensions: ['png', 'jpg', 'jpeg', 'webp'] }],
    });
    if (typeof selected === 'string') {
      const res = await commands.importPosterPhoto(selected);
      if (res.status === 'ok') {
        await refreshBootstrap();
        setStatusBanner('Foto poster diperbarui!');
      } else {
        setStatusBanner(`Gagal mengimpor foto: ${res.error.message}`);
      }
    }
  };

  const handleBatchAddPhotos = async () => {
    const selected = await open({
      multiple: true,
      title: 'Tambah Foto ke Dinding Kenangan (WebP SIMD)',
      filters: [{ name: 'Foto', extensions: ['png', 'jpg', 'jpeg', 'webp', 'gif'] }],
    });
    const paths = Array.isArray(selected)
      ? selected
      : typeof selected === 'string'
      ? [selected]
      : [];
    if (paths.length === 0) return;

    const res = await commands.ingestUserPhotos(paths);
    if (res.status === 'ok') {
      // Automatically populate empty slots on current theme if any are empty
      const specs = getThemePhotoSlotSpecs(activeThemeDef);
      if (specs.length > 0 && res.data.length > 0) {
        await commands.assignPhotoToSlot(
          activeThemeDef.id,
          specs[0].slotKey,
          specs[0].frameStyle,
          specs[0].rotationDeg,
          res.data[0].id,
        );
      }
      await commands.playUiSfx('camera_shutter');
      await refreshBootstrap();
      setStatusBanner(`${res.data.length} foto dioptimalkan (WebP) & siap dipajang!`);
    } else {
      setStatusBanner(`Gagal impor foto: ${res.error.message}`);
    }
  };

  const handleShuffleAllFrames = async () => {
    const specs = getThemePhotoSlotSpecs(activeThemeDef);
    if (specs.length === 0) {
      setStatusBanner(
        `Tema "${activeThemeDef.name}" tidak memiliki slot bingkai foto khusus. Coba Gabus Denim atau Papan Gabus Polaroid!`,
      );
      return;
    }
    const tuples: [string, string, number][] = specs.map((s) => [
      s.slotKey,
      s.frameStyle,
      s.rotationDeg,
    ]);
    const res = await commands.shuffleThemePhotoSlots(activeThemeDef.id, tuples);
    if (res.status === 'ok') {
      await commands.playUiSfx('sticky_peel');
      await refreshBootstrap();
      setStatusBanner(
        userPhotos.length === 0
          ? 'Posisi bingkai dirapikan! Klik bingkai atau "+ Tambah foto" untuk mengisi foto.'
          : `${res.data.length} bingkai foto pada tema "${activeThemeDef.name}" diacak ulang!`,
      );
    }
  };

  const handleSelectTheme = async (themeId: string) => {
    const theme = LAUNCH_THEMES.find((t) => t.id === themeId);
    if (!theme) return;
    await updateSettings({
      ...settings,
      animals: {
        ...settings.animals,
        primary_companion: theme.defaultCompanion,
      },
      wallpaper: {
        ...settings.wallpaper,
        theme_id: themeId,
        ui_palette: 'auto',
        ui_skin_pack: 'auto',
        weather_override: 'theme_default',
      },
    });
    await applyCuratedBoardLayout(
      theme,
      widgets,
      workArea,
      safeZone,
      safeMargin,
      settings.wallpaper.preserve_layout_on_switch,
    );
    await refreshBootstrap();
  };

  const savePetConfig = async (
    patch?: Partial<{
      is_enabled: boolean;
      pet_species: string;
      sleep_during_focus: boolean;
      pet_name: string;
      show_emote_bubbles: boolean;
      emote_frequency: string;
    }>,
  ) => {
    if (!roamingPet) return;
    const next = {
      ...roamingPet,
      is_enabled: patch?.is_enabled ?? petEnabled,
      pet_species: patch?.pet_species ?? petSpecies,
      pet_name: (patch?.pet_name ?? petName).trim() || 'Mochi',
      sleep_during_focus: patch?.sleep_during_focus ?? petSleepFocus,
      show_emote_bubbles: patch?.show_emote_bubbles ?? petShowEmotes,
      emote_frequency: patch?.emote_frequency ?? petEmoteFreq,
    };
    const res = await commands.updateRoamingPetConfig(next);
    if (res.status === 'ok') {
      await refreshBootstrap();
      setStatusBanner('Pengaturan Pet diperbarui.');
    }
  };

  const handleExportVault = async () => {
    const path = await save({
      title: 'Simpan Cadangan .nova-vault',
      defaultPath: 'novawalldesk-backup.nova-vault',
    });
    if (!path) return;
    const res = await commands.exportVaultFile(path, vaultPass || 'novawalldesk');
    setStatusBanner(
      res.status === 'ok'
        ? `Cadangan tersimpan di ${res.data}`
        : `Gagal ekspor: ${res.error.message}`,
    );
  };

  const handleExportJson = async () => {
    const path = await save({
      title: 'Ekspor Bundle JSON',
      defaultPath: 'novawalldesk-bundle.json',
    });
    if (!path) return;
    const res = await commands.exportJsonBundle(path);
    setStatusBanner(
      res.status === 'ok'
        ? `Bundle JSON tersimpan di ${res.data}`
        : `Gagal ekspor: ${res.error.message}`,
    );
  };

  const handleRestoreVault = async () => {
    const path = await open({
      multiple: false,
      title: 'Pulihkan dari File (.nova-vault / .mochi-vault)',
    });
    if (typeof path !== 'string') return;
    const res = await commands.importVaultFile(path, vaultPass || 'novawalldesk');
    if (res.status === 'ok') {
      await refreshBootstrap();
      setStatusBanner('Cadangan berhasil dipulihkan!');
    } else {
      setStatusBanner(`Gagal memulihkan: ${res.error.message}`);
    }
  };

  const handleFactoryReset = async () => {
    if (resetKeyword.trim().toUpperCase() !== 'RESET') return;
    const res = await commands.factoryResetWithBackup();
    if (res.status === 'ok') {
      setResetConfirmOpen(false);
      setResetKeyword('');
      await refreshBootstrap();
      setStatusBanner(`Direset bersih! Snapshot darurat disimpan ke: ${res.data}`);
    } else {
      setStatusBanner(`Reset gagal: ${res.error.message}`);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
      onClick={() => setSettingsStudioOpen(false)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-5xl max-h-[90vh] rounded-2xl overflow-hidden flex flex-col"
        style={{
          background: 'var(--surface-widget)',
          color: 'var(--text-primary)',
          border: 'var(--border-width, 2px) solid var(--border-widget, rgba(43,30,26,0.18))',
          boxShadow: 'var(--shadow-widget, 0 24px 60px rgba(0,0,0,0.3))',
        }}
      >
        {/* Modal Header */}
        <div
          className="px-5 py-3.5 border-b flex items-center justify-between gap-3"
          style={{
            borderColor: 'var(--border-subtle, rgba(0,0,0,0.08))',
            background: 'var(--surface-widget-header, var(--surface-interactive))',
          }}
        >
          <div className="flex items-center gap-2 flex-wrap">
            <Settings2 className="w-4 h-4 text-[var(--accent-primary)]" />
            <span className="text-sm font-extrabold">
              NovaWalldesk Studio — Supernova Labs
            </span>
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-[var(--accent-primary)]/15 text-[var(--accent-primary)] font-bold">
              v3.0 Craft &amp; Memory · {LAUNCH_THEMES.length} Tema
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setSettingsStudioOpen(false);
                setOnboardingOpen(true);
              }}
              className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-[var(--surface-interactive)] hover:opacity-90 flex items-center gap-1 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-[var(--accent-primary)]" /> Panduan Awal
            </button>
            <button
              type="button"
              onClick={() => setSettingsStudioOpen(false)}
              className="p-1.5 rounded-lg hover:bg-black/10 cursor-pointer"
              title="Tutup (Esc)"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {statusBanner && (
          <div className="px-5 py-2 text-xs font-semibold bg-[var(--accent-primary)]/15 text-[var(--accent-primary)] flex items-center justify-between">
            <span>{statusBanner}</span>
            <button
              type="button"
              onClick={() => setStatusBanner(null)}
              className="text-[11px] underline cursor-pointer"
            >
              Tutup
            </button>
          </div>
        )}

        {/* 2-Column Scrollable Body */}
        <div className="flex-1 overflow-y-auto mochi-scroll p-5 grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* LEFT COLUMN: 2-Line Poster + Foto Kamu Wall + 38 Theme Gallery + Gadget Skin */}
          <div className="space-y-4">
            {/* Personalisasi & Kata-kata di poster (2 baris terpisah) */}
            <section className="rounded-xl p-4 border border-black/10 bg-black/[0.03] space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="text-xs font-extrabold uppercase tracking-wider text-[var(--text-secondary)]">
                  Namamu &amp; Kata-kata di Poster
                </div>
                <label className="flex items-center gap-1.5 text-[11px] font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showGreetingPill}
                    onChange={(e) => {
                      setShowGreetingPill(e.target.checked);
                      void savePersonalization({ show_greeting_pill: e.target.checked });
                    }}
                  />
                  Sapaan waktu (selamat sore)
                </label>
              </div>
              <label className="block">
                <span className="text-[11px] font-bold block mb-1">Namamu</span>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg text-xs border border-black/15 bg-white/85 text-[#2B1E1A] outline-none"
                />
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <label className="block">
                  <span className="text-[11px] font-bold block mb-1">Poster Baris 1 (Utama)</span>
                  <input
                    type="text"
                    value={posterQuote}
                    onChange={(e) => setPosterQuote(e.target.value)}
                    placeholder="Cintai diri sendiri,"
                    className="w-full px-2.5 py-1.5 rounded-lg text-xs border border-black/15 bg-white/85 text-[#2B1E1A] outline-none"
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] font-bold block mb-1">Poster Baris 2 (Penutup)</span>
                  <input
                    type="text"
                    value={posterQuoteLine2}
                    onChange={(e) => setPosterQuoteLine2(e.target.value)}
                    placeholder="setiap hari"
                    className="w-full px-2.5 py-1.5 rounded-lg text-xs border border-black/15 bg-white/85 text-[#2B1E1A] outline-none"
                  />
                </label>
              </div>
              <div className="text-[10px] text-[var(--text-muted)]">
                Kosongkan kedua baris untuk memakai kutipan bawaan tiap tema secara otomatis.
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={() => void savePersonalization()}
                  className="mochi-tactile-btn px-3 py-1.5 rounded-lg text-xs font-bold bg-[var(--accent-primary)] text-white flex items-center gap-1 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" /> Simpan Poster
                </button>
                <button
                  type="button"
                  onClick={() => void handlePickPosterPhoto()}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold bg-[var(--surface-interactive)] flex items-center gap-1 cursor-pointer"
                >
                  <ImagePlus className="w-3.5 h-3.5" /> Foto Poster
                </button>
                {profile?.poster_image_path && (
                  <button
                    type="button"
                    onClick={() => void savePersonalization({ poster_image_path: '' })}
                    className="px-2.5 py-1.5 rounded-lg text-xs font-bold text-rose-600 hover:bg-rose-500/10 flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Hapus
                  </button>
                )}
              </div>
            </section>

            {/* FOTO KAMU — Multi-Frame Personal Photo Wall Manager */}
            <section className="rounded-xl p-4 border border-black/10 bg-black/[0.03] space-y-2.5">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="text-xs font-extrabold uppercase tracking-wider text-[var(--text-secondary)] flex items-center gap-1.5">
                  <Camera className="w-3.5 h-3.5" /> Foto kamu ({userPhotos.length} tersimpan)
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => void handleBatchAddPhotos()}
                    className="mochi-tactile-btn px-2.5 py-1 rounded-lg text-[11px] font-bold bg-[var(--accent-primary)] text-white flex items-center gap-1 cursor-pointer"
                  >
                    <ImagePlus className="w-3 h-3" /> + Tambah foto
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleShuffleAllFrames()}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-[var(--surface-interactive)] flex items-center gap-1 cursor-pointer"
                  >
                    <Shuffle className="w-3 h-3" /> Pindahkan semua bingkai
                  </button>
                </div>
              </div>
              <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                Mau ganti satu bingkai saja? Klik langsung bingkainya di wallpaper! Seret fotonya untuk menggeser, scroll untuk zoom.
              </p>
              {userPhotos.length > 0 && (
                <div className="flex items-center gap-2 overflow-x-auto mochi-scroll pb-1">
                  {userPhotos.map((p) => (
                    <div
                      key={p.id}
                      className="relative group w-14 h-14 rounded-lg overflow-hidden border border-black/15 shrink-0 bg-white"
                    >
                      <img
                        src={p.thumb_url}
                        alt={p.original_filename}
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={async () => {
                          await commands.deleteUserPhoto(p.id);
                          await refreshBootstrap();
                        }}
                        title="Hapus foto dari galeri"
                        className="absolute top-0.5 right-0.5 p-0.5 rounded bg-black/70 text-white opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* GANTI TEMA (38+ Tema dengan Search, Kategori, Favorit ★ & Gadget Skin) */}
            <section className="rounded-xl p-4 border border-black/10 bg-black/[0.03] space-y-2.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="text-xs font-extrabold uppercase tracking-wider text-[var(--text-secondary)] flex items-center gap-1.5">
                  <Palette className="w-3.5 h-3.5" /> Ganti Tema ({LAUNCH_THEMES.length + customThemes.length})
                </div>
                <label className="flex items-center gap-1.5 text-[11px] font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.wallpaper.preserve_layout_on_switch}
                    onChange={(e) =>
                      void updateSettings({
                        ...settings,
                        wallpaper: {
                          ...settings.wallpaper,
                          preserve_layout_on_switch: e.target.checked,
                        },
                      })
                    }
                  />
                  Pertahankan tata letak saya
                </label>
              </div>

              {/* Search Input */}
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 opacity-50" />
                <input
                  type="text"
                  value={themeSearch}
                  onChange={(e) => setThemeSearch(e.target.value)}
                  placeholder="Cari tema (mis. gabus, natal, boba, crt)..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg text-xs border border-black/15 bg-white/85 text-[#2B1E1A] outline-none"
                />
              </div>

              {/* 6 Category Filter Pills */}
              <div className="flex flex-wrap gap-1">
                {[
                  { id: 'all', label: `Semua (${LAUNCH_THEMES.length})` },
                  { id: 'cork_photo', label: 'Papan Gabus & Foto' },
                  { id: 'stationery', label: 'Stationery' },
                  { id: 'living', label: 'Cozy Room' },
                  { id: 'minimal_dark', label: 'Minimal & Dark' },
                  { id: 'seasonal', label: 'Musiman' },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setThemeFilter(f.id as ThemeCategoryFilter)}
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold cursor-pointer ${
                      themeFilter === f.id
                        ? 'bg-[var(--accent-primary)] text-white'
                        : 'bg-[var(--surface-interactive)] opacity-85'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              {/* Theme Swatch Grid */}
              <div className="grid grid-cols-3 gap-2 max-h-56 overflow-y-auto mochi-scroll pr-1">
                {filteredThemes.map((t) => {
                  const active = settings.wallpaper.theme_id === t.id;
                  const fav = favoriteThemeIds.includes(t.id);
                  return (
                    <div
                      key={t.id}
                      onClick={() => void handleSelectTheme(t.id)}
                      className={`p-1.5 rounded-xl border-2 text-left transition-all cursor-pointer relative ${
                        active
                          ? 'border-[var(--accent-primary)] ring-1 ring-[var(--accent-primary)]'
                          : 'border-black/10 hover:border-black/25'
                      }`}
                    >
                      <div
                        className="h-9 rounded-lg mb-1 relative overflow-hidden border border-black/10"
                        style={{ background: t.previewGradient }}
                      >
                        <button
                          type="button"
                          onClick={async (e) => {
                            e.stopPropagation();
                            await commands.toggleFavoriteTheme(t.id);
                            await refreshBootstrap();
                          }}
                          title={fav ? 'Hapus dari Favorit' : 'Tandai Tema Favorit'}
                          className={`absolute top-1 left-1 p-0.5 rounded-full bg-black/45 cursor-pointer ${
                            fav ? 'text-amber-300' : 'text-white/75 hover:text-white'
                          }`}
                        >
                          <Star className={`w-2.5 h-2.5 ${fav ? 'fill-current' : ''}`} />
                        </button>
                        {active && (
                          <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[var(--accent-primary)] text-white flex items-center justify-center">
                            <Check className="w-2.5 h-2.5" />
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] font-bold truncate">{t.name}</div>
                      <div className="flex items-center justify-between text-[9px] text-[var(--text-secondary)]">
                        <span className="truncate">{t.styleLabel}</span>
                        <span className="shrink-0 ml-0.5">
                          {(t.photoSlotCount ?? 0) > 0 ? '📷' : ''}
                          {t.hasPoster ? '✎' : ''}
                          {t.hasEffects ? '✨' : ''}
                        </span>
                      </div>
                    </div>
                  );
                })}
                {customThemes.map((ct) => {
                  const active = settings.wallpaper.theme_id === ct.id;
                  return (
                    <button
                      key={ct.id}
                      type="button"
                      onClick={() =>
                        void updateSettings({
                          ...settings,
                          wallpaper: { ...settings.wallpaper, theme_id: ct.id },
                        })
                      }
                      className={`p-1.5 rounded-xl border-2 text-left cursor-pointer ${
                        active ? 'border-[var(--accent-primary)]' : 'border-black/10'
                      }`}
                    >
                      <div
                        className="h-9 rounded-lg mb-1 border border-black/10"
                        style={{
                          background: `linear-gradient(135deg, ${ct.palettes.day.sky_top}, ${ct.palettes.day.accent})`,
                        }}
                      />
                      <div className="text-[11px] font-bold truncate">{ct.name}</div>
                      <div className="text-[9px] text-[var(--text-secondary)]">Custom</div>
                    </button>
                  );
                })}
              </div>

              {/* Skin Pack + Gadget Pomodoro Skin + Accent Swatches */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-black/10">
                <label className="block">
                  <span className="text-[11px] font-bold block mb-1">UI Skin Pack</span>
                  <select
                    value={settings.wallpaper.ui_skin_pack}
                    onChange={(e) =>
                      void updateSettings({
                        ...settings,
                        wallpaper: {
                          ...settings.wallpaper,
                          ui_skin_pack: e.target.value as SkinPackId | 'auto',
                        },
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg text-xs border border-black/15 bg-white/85 text-[#2B1E1A]"
                  >
                    <option value="auto">Otomatis sesuai Tema</option>
                    <option value="corkboard-denim-craft">Corkboard &amp; Denim Craft</option>
                    <option value="festive-christmas-cork">Festive Christmas Cork</option>
                    <option value="minimal-hitam-crt">Minimal Hitam CRT Dark</option>
                    <option value="retro-pop-stationery">Retro Pop Stationery</option>
                    <option value="coquette-scrapbook">Coquette Scrapbook</option>
                    <option value="bauhaus-grid">Bauhaus Bold Grid</option>
                    <option value="dark-forest-study">Dark Forest Study</option>
                    <option value="mochi-glass">Mochi Glass Classic</option>
                  </select>
                </label>

                <label className="block">
                  <span className="text-[11px] font-bold block mb-1">Desain Timer Pomodoro</span>
                  <select
                    value={settings.wallpaper.pomodoro_gadget_skin}
                    onChange={(e) =>
                      void updateSettings({
                        ...settings,
                        wallpaper: {
                          ...settings.wallpaper,
                          pomodoro_gadget_skin: e.target.value,
                        },
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg text-xs border border-black/15 bg-white/85 text-[#2B1E1A]"
                  >
                    {POMODORO_GADGET_SKINS.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-[11px] font-bold">Aksen Warna Cepat</span>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {ACCENT_SWATCHES.map((sw) => (
                    <button
                      key={sw.hex}
                      type="button"
                      title={sw.label}
                      onClick={() =>
                        void updateSettings({
                          ...settings,
                          wallpaper: { ...settings.wallpaper, accent_override_hex: sw.hex },
                        })
                      }
                      className={`w-5 h-5 rounded-full border-2 cursor-pointer ${
                        settings.wallpaper.accent_override_hex === sw.hex
                          ? 'border-[#2B1E1A] scale-110'
                          : 'border-white'
                      }`}
                      style={{ background: sw.hex }}
                    />
                  ))}
                  <button
                    type="button"
                    onClick={() =>
                      void updateSettings({
                        ...settings,
                        wallpaper: { ...settings.wallpaper, accent_override_hex: null },
                      })
                    }
                    className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-[var(--surface-interactive)] cursor-pointer"
                  >
                    Reset
                  </button>
                </div>
              </div>
            </section>
          </div>

          {/* RIGHT COLUMN: Pet-ku (+ Tanpa pet + Emotes) + SafeZone (Tidak ada) + Multi-Cal + Auto-Backup */}
          <div className="space-y-4">
            {/* PET-KU (With Explicit "Tanpa pet" Card + Emote Bubbles) */}
            <section className="rounded-xl p-4 border border-black/10 bg-black/[0.03] space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="text-xs font-extrabold uppercase tracking-wider text-[var(--text-secondary)] flex items-center gap-1.5">
                  <PawPrint className="w-3.5 h-3.5" /> Pet-ku
                </div>
                <label className="flex items-center gap-1.5 text-[11px] font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={petShowEmotes}
                    onChange={(e) => {
                      setPetShowEmotes(e.target.checked);
                      void savePetConfig({ show_emote_bubbles: e.target.checked });
                    }}
                  />
                  Balon kata lucu pet (grrr, meow~)
                </label>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {/* Explicit Tanpa Pet Card */}
                <button
                  type="button"
                  onClick={() => {
                    setPetEnabled(false);
                    void savePetConfig({ is_enabled: false });
                  }}
                  className={`px-2 py-1.5 rounded-lg text-[11px] font-bold border text-left flex items-center gap-1.5 cursor-pointer ${
                    !petEnabled
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/15'
                      : 'border-black/10'
                  }`}
                >
                  <Ban className="w-3.5 h-3.5 shrink-0 opacity-70" /> Tanpa pet
                </button>
                {ROAMING_PET_SPECIES.map((sp) => {
                  const selected = petEnabled && petSpecies === sp.id;
                  return (
                    <button
                      key={sp.id}
                      type="button"
                      onClick={() => {
                        setPetEnabled(true);
                        setPetSpecies(sp.id);
                        void savePetConfig({ is_enabled: true, pet_species: sp.id });
                      }}
                      className={`px-2 py-1.5 rounded-lg text-[11px] font-bold border text-left truncate cursor-pointer ${
                        selected
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/15'
                          : 'border-black/10'
                      }`}
                    >
                      {sp.label}
                    </button>
                  );
                })}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={petName}
                  onChange={(e) => setPetName(e.target.value)}
                  placeholder="Nama pet..."
                  className="flex-1 min-w-[120px] px-2.5 py-1.5 rounded-lg text-xs border border-black/15 bg-white/85 text-[#2B1E1A]"
                />
                <select
                  value={petEmoteFreq}
                  onChange={(e) => {
                    setPetEmoteFreq(e.target.value);
                    void savePetConfig({ emote_frequency: e.target.value });
                  }}
                  className="px-2 py-1.5 rounded-lg text-[11px] border border-black/15 bg-white/85 text-[#2B1E1A]"
                  title="Frekuensi balon emote pet"
                >
                  <option value="low">Jarang</option>
                  <option value="normal">Normal</option>
                  <option value="chatty">Aktif</option>
                </select>
                <label className="flex items-center gap-1 text-[11px] font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={petSleepFocus}
                    onChange={(e) => {
                      setPetSleepFocus(e.target.checked);
                      void savePetConfig({ sleep_during_focus: e.target.checked });
                    }}
                  />
                  Tidur fokus
                </label>
                <button
                  type="button"
                  onClick={() => void savePetConfig()}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-[var(--surface-interactive)] cursor-pointer"
                >
                  Simpan
                </button>
              </div>
            </section>

            {/* TAMPILAN & TEMPAT IKON DESKTOP (Rata kiri | Rata kanan | Tidak ada) */}
            <section className="rounded-xl p-4 border border-black/10 bg-black/[0.03] space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="text-xs font-extrabold uppercase tracking-wider text-[var(--text-secondary)] flex items-center gap-1.5">
                  <LayoutTemplate className="w-3.5 h-3.5" /> Tempat Ikon Desktop
                </div>
                <label className="flex items-center gap-1.5 text-xs font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={animationsEnabled}
                    onChange={(e) => {
                      setAnimationsEnabled(e.target.checked);
                      void savePersonalization({ animations_enabled: e.target.checked });
                    }}
                  />
                  Animasi Halus
                </label>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'left', label: 'Rata kiri' },
                  { id: 'right', label: 'Rata kanan' },
                  { id: 'none', label: 'Tidak ada' },
                ].map((z) => (
                  <button
                    key={z.id}
                    type="button"
                    onClick={() => {
                      setSafeZone(z.id);
                      void savePersonalization({ icon_safe_zone: z.id });
                    }}
                    className={`py-1.5 px-2 rounded-lg text-xs font-bold border cursor-pointer ${
                      safeZone === z.id
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/15'
                        : 'border-black/10'
                    }`}
                  >
                    {z.label}
                  </button>
                ))}
              </div>
              {safeZone !== 'none' && (
                <div>
                  <div className="flex justify-between text-[11px] font-bold mb-1">
                    <span>Margin Aman Ikon</span>
                    <span className="tabular-nums">{safeMargin}px</span>
                  </div>
                  <input
                    type="range"
                    min={64}
                    max={260}
                    step={4}
                    value={safeMargin}
                    onChange={(e) => setSafeMargin(Number(e.target.value))}
                    onMouseUp={() => void savePersonalization({ icon_safe_margin_px: safeMargin })}
                    className="w-full accent-[var(--accent-primary)]"
                  />
                </div>
              )}
            </section>

            {/* KALENDER GOOGLE / iCAL — Status Badge + Granular Sub-Calendars */}
            <section className="rounded-xl p-4 border border-black/10 bg-black/[0.03] space-y-2.5">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="text-xs font-extrabold uppercase tracking-wider text-[var(--text-secondary)] flex items-center gap-1.5">
                  <CalendarDays className="w-3.5 h-3.5" /> Kalender Google &amp; iCal
                </div>
                <button
                  type="button"
                  onClick={() => setCalExpanded((v) => !v)}
                  className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-700 cursor-pointer"
                >
                  ✓ Tersambung ({connectedCalCount} kalender)
                </button>
              </div>

              {calendarSubcalendars.length > 0 && calExpanded && (
                <div className="space-y-1 max-h-24 overflow-y-auto mochi-scroll rounded-lg bg-white/45 p-2">
                  {calendarSubcalendars.map((sub) => (
                    <label
                      key={sub.id}
                      className="flex items-center justify-between text-[11px] font-semibold cursor-pointer"
                    >
                      <span className="flex items-center gap-2 truncate">
                        <input
                          type="checkbox"
                          checked={sub.is_selected}
                          onChange={async (e) => {
                            await commands.toggleCalendarSubcalendar(sub.id, e.target.checked);
                            await refreshBootstrap();
                          }}
                        />
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ background: sub.color_hex }}
                        />
                        <span className="truncate">{sub.summary}</span>
                      </span>
                      <span className="text-[10px] opacity-60">{sub.remote_calendar_id}</span>
                    </label>
                  ))}
                </div>
              )}

              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={icalName}
                  onChange={(e) => setIcalName(e.target.value)}
                  className="w-28 px-2 py-1 rounded-lg text-[11px] border border-black/15 bg-white/85 text-[#2B1E1A]"
                />
                <input
                  type="url"
                  value={icalUrl}
                  onChange={(e) => setIcalUrl(e.target.value)}
                  placeholder="URL iCal privat (.ics)..."
                  className="flex-1 px-2 py-1 rounded-lg text-[11px] border border-black/15 bg-white/85 text-[#2B1E1A]"
                />
                <button
                  type="button"
                  onClick={async () => {
                    if (!icalUrl.trim()) return;
                    const res = await commands.addIcalUrlSource(icalName, icalUrl.trim());
                    if (res.status === 'ok') {
                      await commands.syncGoogleSubcalendars(res.data.id);
                      setSyncStatusMsg('Sumber iCal ditambahkan!');
                    } else {
                      setSyncStatusMsg(res.error.message);
                    }
                    setIcalUrl('');
                    await refreshBootstrap();
                  }}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-[var(--accent-primary)] text-white cursor-pointer"
                >
                  Tambah
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={async () => {
                    const f = await open({
                      multiple: false,
                      filters: [{ name: 'iCalendar', extensions: ['ics'] }],
                    });
                    if (typeof f === 'string') {
                      const res = await commands.addIcalFileSource('File iCal Lokal', f);
                      if (res.status === 'ok') {
                        await commands.syncGoogleSubcalendars(res.data.id);
                        setSyncStatusMsg('File .ics berhasil diimpor!');
                      } else {
                        setSyncStatusMsg(res.error.message);
                      }
                      await refreshBootstrap();
                    }
                  }}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-[var(--surface-interactive)] flex items-center gap-1 cursor-pointer"
                >
                  <FolderOpen className="w-3 h-3" /> Impor .ics
                </button>
                <input
                  type="text"
                  value={googleClientId}
                  onChange={(e) => setGoogleClientId(e.target.value)}
                  placeholder="Google OAuth Client ID (opsional)..."
                  className="flex-1 min-w-[140px] px-2 py-1 rounded-lg text-[11px] border border-black/15 bg-white/85 text-[#2B1E1A]"
                />
                <button
                  type="button"
                  onClick={async () => {
                    if (!googleClientId.trim()) return;
                    const res = await commands.connectGoogleCalendar(googleClientId.trim());
                    setSyncStatusMsg(res.status === 'ok' ? res.data : res.error.message);
                    await refreshBootstrap();
                  }}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-[var(--surface-interactive)] cursor-pointer"
                >
                  Google OAuth
                </button>
              </div>
              {calendarSources.filter((s) => s.provider !== 'local').length > 0 && (
                <div className="space-y-1 max-h-20 overflow-y-auto mochi-scroll">
                  {calendarSources
                    .filter((s) => s.provider !== 'local')
                    .map((src) => (
                      <div
                        key={src.id}
                        className="flex items-center justify-between text-[11px] px-2 py-1 rounded bg-white/40"
                      >
                        <span className="truncate font-semibold">
                          {src.display_name} ({src.provider})
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={async () => {
                              const res = await commands.syncCalendarSourceNow(src.id);
                              await commands.syncGoogleSubcalendars(src.id);
                              setSyncStatusMsg(
                                res.status === 'ok'
                                  ? `Sinkronisasi selesai (${res.data} acara).`
                                  : res.error.message,
                              );
                              await refreshBootstrap();
                            }}
                            className="p-1 rounded hover:bg-black/10 cursor-pointer"
                            title="Sinkronkan sekarang"
                          >
                            <RefreshCw className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await commands.disconnectCalendarSource(src.id);
                              await refreshBootstrap();
                            }}
                            className="p-1 rounded hover:bg-rose-500/15 text-rose-600 cursor-pointer"
                            title="Putuskan sumber"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              )}
              {syncStatusMsg && (
                <div className="text-[11px] font-semibold text-[var(--accent-primary)]">
                  {syncStatusMsg}
                </div>
              )}
            </section>

            {/* CADANGAN TRANSPARAN + BUKA FOLDER + RESET AMAN */}
            <section className="rounded-xl p-4 border border-black/10 bg-black/[0.03] space-y-2.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="text-xs font-extrabold uppercase tracking-wider text-[var(--text-secondary)]">
                  Cadangan &amp; Auto-Backup
                </div>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-700">
                  ● Cadangan otomatis aktif ({autoBackupStatus?.backup_count ?? 1} file)
                </span>
              </div>

              <div className="p-2.5 rounded-lg bg-white/45 text-[11px] space-y-1">
                <div className="font-semibold">
                  {formatRelativeBackup(
                    autoBackupStatus?.last_backup_at ?? profile?.last_auto_backup_at,
                    autoBackupStatus?.last_backup_size_bytes ??
                      profile?.last_auto_backup_size_bytes ??
                      0,
                  )}
                </div>
                <div className="flex items-center justify-between gap-2 text-[10px] opacity-80">
                  <span className="truncate" title={autoBackupStatus?.backups_dir}>
                    {autoBackupStatus?.backups_dir || '%LOCALAPPDATA%\\SupernovaLabs\\NovaWalldesk\\backups'}
                  </span>
                  <button
                    type="button"
                    onClick={() => void commands.openBackupsFolder()}
                    className="px-2 py-0.5 rounded bg-[var(--surface-interactive)] font-bold shrink-0 flex items-center gap-1 hover:opacity-90 cursor-pointer"
                  >
                    <FolderOpen className="w-3 h-3" /> Buka folder
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <input
                  type="password"
                  value={vaultPass}
                  onChange={(e) => setVaultPass(e.target.value)}
                  placeholder="Passphrase vault"
                  className="w-28 px-2 py-1 rounded-lg text-[11px] border border-black/15 bg-white/85 text-[#2B1E1A]"
                />
                <button
                  type="button"
                  onClick={() => void handleExportVault()}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-[var(--surface-interactive)] cursor-pointer"
                >
                  Simpan cadangan (.nova-vault)
                </button>
                <button
                  type="button"
                  onClick={() => void handleExportJson()}
                  className="px-2 py-1 rounded-lg text-[11px] font-bold bg-[var(--surface-interactive)] cursor-pointer"
                >
                  JSON
                </button>
                <button
                  type="button"
                  onClick={() => void handleRestoreVault()}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-[var(--surface-interactive)] cursor-pointer"
                >
                  Pulihkan dari file
                </button>
              </div>

              <div className="pt-2 border-t border-black/10 flex items-center justify-between gap-2">
                <span className="text-[11px] text-[var(--text-secondary)]">
                  Mulai dari nol (otomatis simpan snapshot darurat dulu)
                </span>
                <button
                  type="button"
                  onClick={() => setResetConfirmOpen((v) => !v)}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-rose-500/15 text-rose-700 hover:bg-rose-500/25 flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" /> Hapus semua isi
                </button>
              </div>

              {resetConfirmOpen && (
                <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 space-y-2">
                  <div className="text-[11px] font-bold text-rose-700 flex items-center gap-1">
                    <ShieldAlert className="w-3.5 h-3.5" /> Ketik RESET untuk konfirmasi:
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={resetKeyword}
                      onChange={(e) => setResetKeyword(e.target.value)}
                      placeholder="RESET"
                      className="flex-1 px-2 py-1 rounded text-xs border border-rose-500/30 bg-white text-[#2B1E1A]"
                    />
                    <button
                      type="button"
                      disabled={resetKeyword.trim().toUpperCase() !== 'RESET'}
                      onClick={() => void handleFactoryReset()}
                      className="px-3 py-1 rounded text-xs font-bold bg-rose-600 text-white disabled:opacity-40 cursor-pointer"
                    >
                      Konfirmasi Reset
                    </button>
                  </div>
                </div>
              )}
            </section>
          </div>
        </div>
      </div>
    </div>
  );
};

import React, { useEffect, useMemo, useState } from 'react';
import { open, save } from '@tauri-apps/plugin-dialog';
import { SupernovaLogoMark } from '../../components/icons/StudioIcons';
import {
  CalendarDays,
  Camera,
  Check,
  Eye,
  EyeOff,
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
  Wand2,
  X,
} from 'lucide-react';
import { commands } from '../../bindings';
import { applyCuratedBoardLayout } from '../../design-system/applySkin';
import { autoHealLayoutV4 } from '../../layout/NovaBentoLayoutEngine';
import { useMochiStore } from '../../store/useMochiStore';
import { resolveEffectiveThemeId } from '../../themes/seasonalResolver';
import { LAUNCH_THEMES, type SkinPackId } from '../../themes/themeCatalog';
import { AppManagerDashboardSection } from '../../widgets/apps/AppGenreFoldersWidget';
import { getThemePhotoSlotSpecs } from '../../widgets/photo-wall/PhotoWallBoardLayer';
import { POMODORO_GADGET_SKINS } from '../../widgets/pomodoro/SkeuomorphicPomodoro';
import { PRO_PET_PACKS } from '../../widgets/roaming-pet/spriteManifest';

type StudioTab = 'themes' | 'layout' | 'vault' | 'pets' | 'photos' | 'data';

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
  { label: 'Warm Amber', hex: '#E07A5F' },
  { label: 'Matcha Mint', hex: '#2EB872' },
  { label: 'Bauhaus Cobalt', hex: '#1E5BFF' },
  { label: 'Crimson Clip', hex: '#C92A2A' },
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

  const [studioTab, setStudioTab] = useState<StudioTab>('themes');
  const [displayName, setDisplayName] = useState(profile?.display_name ?? 'Teman Fokus');
  const [posterQuote, setPosterQuote] = useState(profile?.poster_quote ?? '');
  const [posterQuoteLine2, setPosterQuoteLine2] = useState(profile?.poster_quote_line_2 ?? '');
  const [showGreetingPill, setShowGreetingPill] = useState(profile?.show_greeting_pill !== false);
  const [safeZone, setSafeZone] = useState(profile?.icon_safe_zone ?? 'left');
  const [safeMargin, setSafeMargin] = useState(profile?.icon_safe_margin_px ?? 116);
  const [animationsEnabled, setAnimationsEnabled] = useState(profile?.animations_enabled ?? true);

  const [petName, setPetName] = useState(roamingPet?.pet_name ?? 'Mochi');
  const [petSpecies, setPetSpecies] = useState(roamingPet?.pet_species ?? 'lasttick_cat_ginger');
  const [petEnabled, setPetEnabled] = useState(roamingPet?.is_enabled ?? true);
  const [petScale, setPetScale] = useState(roamingPet?.scale ?? 1.0);
  const [petSleepFocus, setPetSleepFocus] = useState(roamingPet?.sleep_during_focus ?? true);
  const [petShowEmotes, setPetShowEmotes] = useState(roamingPet?.show_emote_bubbles ?? true);
  const [petEmoteFreq, setPetEmoteFreq] = useState(roamingPet?.emote_frequency ?? 'normal');

  const [themeFilter, setThemeFilter] = useState<ThemeCategoryFilter>('all');
  const [themeSearch, setThemeSearch] = useState('');
  const [osIconsVisible, setOsIconsVisible] = useState<boolean | null>(null);

  const [icalName, setIcalName] = useState('Google Calendar (Private iCal)');
  const [icalUrl, setIcalUrl] = useState('');
  const [googleClientId, setGoogleClientId] = useState('');
  const [syncStatusMsg, setSyncStatusMsg] = useState<string | null>(null);
  const [calExpanded, setCalExpanded] = useState(true);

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
    setPetSpecies(roamingPet?.pet_species ?? 'lasttick_cat_ginger');
    setPetEnabled(roamingPet?.is_enabled ?? true);
    setPetScale(roamingPet?.scale ?? 1.0);
    setPetSleepFocus(roamingPet?.sleep_during_focus ?? true);
    setPetShowEmotes(roamingPet?.show_emote_bubbles ?? true);
    setPetEmoteFreq(roamingPet?.emote_frequency ?? 'normal');
    void commands.getWindowsDesktopIconsVisible().then((r) => {
      if (r.status === 'ok') setOsIconsVisible(r.data);
    });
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
      if (themeFilter === 'minimal_dark' && cat !== 'minimal_dark') return false;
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
    return [...list].sort((a, b) => {
      const fa = favoriteThemeIds.includes(a.id) ? 0 : 1;
      const fb = favoriteThemeIds.includes(b.id) ? 0 : 1;
      return fa - fb;
    });
  }, [themeFilter, themeSearch, favoriteThemeIds]);

  if (!settingsStudioOpen || !settings) return null;

  const { effectiveThemeId, isSeasonalOverride, seasonName } = resolveEffectiveThemeId(settings);
  const activeThemeDef = LAUNCH_THEMES.find((t) => t.id === effectiveThemeId) ?? LAUNCH_THEMES[0];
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
        base_theme_id: themeId,
        auto_seasonal_enabled: theme.category === 'seasonal' ? settings.wallpaper.auto_seasonal_enabled : false,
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
    const paths = Array.isArray(selected) ? selected : typeof selected === 'string' ? [selected] : [];
    if (paths.length === 0) return;

    const res = await commands.ingestUserPhotos(paths);
    if (res.status === 'ok') {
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
      await refreshBootstrap();
      setStatusBanner(`${res.data.length} foto ditambahkan ke galeri lokal.`);
    }
  };

  const handleShuffleAllFrames = async () => {
    const specs = getThemePhotoSlotSpecs(activeThemeDef);
    const res = await commands.shuffleThemePhotoSlots(
      activeThemeDef.id,
      specs.map((s) => [s.slotKey, s.frameStyle, s.rotationDeg] as [string, string, number]),
    );
    if (res.status === 'ok') {
      await refreshBootstrap();
      setStatusBanner(`Bingkai foto pada tema "${activeThemeDef.name}" diacak rapi.`);
    }
  };

  const savePetConfig = async (
    patch?: Partial<{
      is_enabled: boolean;
      pet_species: string;
      sleep_during_focus: boolean;
      pet_name: string;
      scale: number;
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
      scale: patch?.scale ?? petScale,
      sleep_during_focus: patch?.sleep_during_focus ?? petSleepFocus,
      show_emote_bubbles: patch?.show_emote_bubbles ?? petShowEmotes,
      emote_frequency: patch?.emote_frequency ?? petEmoteFreq,
    };
    const res = await commands.updateRoamingPetConfig(next);
    if (res.status === 'ok') {
      await refreshBootstrap();
      setStatusBanner('Pengaturan Pro Pixel Pet diperbarui.');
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
      res.status === 'ok' ? `Cadangan tersimpan di ${res.data}` : `Gagal ekspor: ${res.error.message}`,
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
      res.status === 'ok' ? `Bundle JSON tersimpan di ${res.data}` : `Gagal ekspor: ${res.error.message}`,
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

  const navTabs: { id: StudioTab; label: string; icon: React.ReactNode }[] = [
    { id: 'themes', label: 'Tema & Musim', icon: <Palette className="w-4 h-4" /> },
    { id: 'layout', label: 'Tata Letak & Slot', icon: <LayoutTemplate className="w-4 h-4" /> },
    { id: 'vault', label: 'Folder Desktop', icon: <FolderOpen className="w-4 h-4" /> },
    { id: 'pets', label: 'Pet & Animasi', icon: <PawPrint className="w-4 h-4" /> },
    { id: 'photos', label: 'Foto & Poster', icon: <Camera className="w-4 h-4" /> },
    { id: 'data', label: 'Kalender & Data', icon: <CalendarDays className="w-4 h-4" /> },
  ];

  const isSlotVisible = (wtype: string) => widgets.some((w) => w.widget_type === wtype && w.is_visible);

  const toggleSlotWidget = async (wtype: string) => {
    const target = widgets.find((w) => w.widget_type === wtype);
    if (target) {
      await commands.upsertWidgetInstance({
        ...target,
        is_visible: !target.is_visible,
        updated_at: Math.floor(Date.now() / 1000),
      });
      await refreshBootstrap();
    }
  };

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/55 backdrop-blur-sm p-4"
      onClick={() => setSettingsStudioOpen(false)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-5xl h-[86vh] max-h-[760px] rounded-2xl overflow-hidden flex flex-col"
        style={{
          background: 'var(--surface-widget)',
          color: 'var(--text-primary)',
          border: 'var(--border-width, 1.5px) solid var(--border-subtle)',
          boxShadow: 'var(--shadow-widget, 0 24px 60px rgba(0,0,0,0.35))',
        }}
      >
        {/* Top Modal Bar */}
        <div
          className="px-5 py-3 border-b flex items-center justify-between gap-3 shrink-0"
          style={{
            borderColor: 'var(--border-subtle)',
            background: 'var(--surface-widget-header, var(--surface-interactive))',
          }}
        >
          <div className="flex items-center gap-2.5 flex-wrap">
            <SupernovaLogoMark size={26} className="rounded-lg shadow-xs" />
            <span className="text-sm font-extrabold">NovaDesk Studio</span>
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-[var(--accent-primary)]/15 text-[var(--accent-primary)] font-bold">
              Supernova Labs Desktop · {LAUNCH_THEMES.length} Themes
            </span>
            {isSeasonalOverride && (
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 font-bold">
                ✦ Ikut Musim: {seasonName}
              </span>
            )}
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
          <div className="px-5 py-2 text-xs font-semibold bg-[var(--accent-primary)]/15 text-[var(--accent-primary)] flex items-center justify-between shrink-0">
            <span>{statusBanner}</span>
            <button type="button" onClick={() => setStatusBanner(null)} className="text-[11px] underline cursor-pointer">
              Tutup
            </button>
          </div>
        )}

        {/* 2-Pane Pro Studio Layout (220px Left Sidebar + Scrollable Content Pane) */}
        <div className="flex-1 min-h-0 flex">
          {/* Left Navigation Sidebar */}
          <aside className="w-56 shrink-0 border-r border-[var(--border-subtle)] p-3 flex flex-col justify-between bg-[var(--surface-interactive)]/35">
            <div className="space-y-1">
              {navTabs.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setStudioTab(t.id)}
                  className={`w-full px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-2.5 cursor-pointer transition-all ${
                    studioTab === t.id
                      ? 'bg-[var(--accent-primary)] text-white shadow-sm'
                      : 'hover:bg-[var(--surface-interactive)] text-[var(--text-secondary)]'
                  }`}
                >
                  {t.icon}
                  <span>{t.label}</span>
                </button>
              ))}
            </div>

            <div className="pt-3 border-t border-[var(--border-subtle)] space-y-1.5">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--text-muted)] px-1">
                Preset Cepat
              </div>
              <button
                type="button"
                onClick={async () => {
                  await autoHealLayoutV4(activeThemeDef, widgets, workArea);
                  await refreshBootstrap();
                  setStatusBanner('Preset Fokus Bersih diterapkan (Zero Overlap!).');
                }}
                className="w-full text-left px-2.5 py-1.5 rounded-lg bg-[var(--surface-interactive)] hover:opacity-90 text-[11px] font-semibold cursor-pointer flex items-center gap-1.5"
              >
                <Wand2 className="w-3 h-3 text-[var(--accent-secondary)]" /> Fokus Bersih v4
              </button>
              <button
                type="button"
                onClick={async () => {
                  await updateSettings({
                    ...settings,
                    wallpaper: { ...settings.wallpaper, theme_id: 'dark_study_lamp', auto_seasonal_enabled: false },
                  });
                  await autoHealLayoutV4(LAUNCH_THEMES.find((t) => t.id === 'dark_study_lamp') ?? activeThemeDef, widgets, workArea);
                  await refreshBootstrap();
                  setStatusBanner('Preset Belajar Ambis ("Malam Ini") diterapkan!');
                }}
                className="w-full text-left px-2.5 py-1.5 rounded-lg bg-[var(--surface-interactive)] hover:opacity-90 text-[11px] font-semibold cursor-pointer"
              >
                • Belajar Ambis (Gelap)
              </button>
              <div className="text-[10px] text-[var(--text-muted)] px-1 pt-2">
                Supernova Labs Desktop
              </div>
            </div>
          </aside>

          {/* Right Content Pane */}
          <div className="flex-1 overflow-y-auto mochi-scroll p-5 space-y-5">
            {/* TAB 1: TEMA & MUSIM */}
            {studioTab === 'themes' && (
              <div className="space-y-4">
                {/* Auto-Seasonal Toggle Card ("Ikut Musim") */}
                <div className="rounded-xl p-4 border border-[var(--border-subtle)] bg-[var(--surface-interactive)]/45 flex items-center justify-between gap-3 flex-wrap">
                  <div>
                    <div className="text-xs font-extrabold flex items-center gap-1.5">
                      ✨ Mode &quot;Ikut Musim&quot; Otomatis (Offline)
                    </div>
                    <div className="text-[11px] text-[var(--text-secondary)]">
                      Otomatis aktifkan Natal (Des 1–28), Tahun Baru, Sakura (Semi), Pantai (Panas), dan kembali ke tema utama Anda pada hari biasa.
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings.wallpaper.auto_seasonal_enabled}
                        onChange={(e) =>
                          void updateSettings({
                            ...settings,
                            wallpaper: {
                              ...settings.wallpaper,
                              auto_seasonal_enabled: e.target.checked,
                            },
                          })
                        }
                      />
                      Aktifkan Ikut Musim
                    </label>
                  </div>
                </div>

                {/* Search + Categories */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="relative flex-1 min-w-[220px]">
                    <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 opacity-50" />
                    <input
                      type="text"
                      value={themeSearch}
                      onChange={(e) => setThemeSearch(e.target.value)}
                      placeholder="Cari tema arsitektural (dark lamp, speaker, natal, sakura)..."
                      className="w-full pl-8 pr-3 py-1.5 rounded-lg text-xs border border-[var(--border-subtle)] bg-[var(--surface-interactive)] outline-none"
                    />
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {[
                      { id: 'all', label: `Semua (${LAUNCH_THEMES.length})` },
                      { id: 'minimal_dark', label: 'Dark Studio' },
                      { id: 'seasonal', label: 'Musiman' },
                      { id: 'living', label: 'Cozy Room' },
                      { id: 'stationery', label: 'Stationery' },
                      { id: 'cork_photo', label: 'Papan Gabus' },
                    ].map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setThemeFilter(f.id as ThemeCategoryFilter)}
                        className={`px-2.5 py-1 rounded-full text-[10px] font-bold cursor-pointer ${
                          themeFilter === f.id
                            ? 'bg-[var(--accent-primary)] text-white'
                            : 'bg-[var(--surface-interactive)] opacity-85'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 16:9 Visual Theme Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {filteredThemes.map((t) => {
                    const active = effectiveThemeId === t.id;
                    const fav = favoriteThemeIds.includes(t.id);
                    return (
                      <div
                        key={t.id}
                        onClick={() => void handleSelectTheme(t.id)}
                        className={`p-2 rounded-xl border-2 text-left transition-all cursor-pointer relative ${
                          active
                            ? 'border-[var(--accent-primary)] ring-1 ring-[var(--accent-primary)]'
                            : 'border-[var(--border-subtle)] hover:border-[var(--accent-primary)]/45'
                        }`}
                      >
                        <div
                          className="aspect-video rounded-lg mb-1.5 relative overflow-hidden border border-black/10"
                          style={{ background: t.previewGradient }}
                        >
                          <button
                            type="button"
                            onClick={async (e) => {
                              e.stopPropagation();
                              await commands.toggleFavoriteTheme(t.id);
                              await refreshBootstrap();
                            }}
                            className={`absolute top-1.5 left-1.5 p-1 rounded-full bg-black/45 cursor-pointer ${
                              fav ? 'text-amber-300' : 'text-white/75 hover:text-white'
                            }`}
                          >
                            <Star className={`w-3 h-3 ${fav ? 'fill-current' : ''}`} />
                          </button>
                          {active && (
                            <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-[var(--accent-primary)] text-white flex items-center justify-center shadow">
                              <Check className="w-3 h-3" />
                            </span>
                          )}
                        </div>
                        <div className="text-xs font-extrabold truncate">{t.name}</div>
                        <div className="text-[10px] text-[var(--text-secondary)] truncate">{t.styleLabel}</div>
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
                            wallpaper: { ...settings.wallpaper, theme_id: ct.id, auto_seasonal_enabled: false },
                          })
                        }
                        className={`p-2 rounded-xl border-2 text-left cursor-pointer ${
                          active ? 'border-[var(--accent-primary)]' : 'border-[var(--border-subtle)]'
                        }`}
                      >
                        <div
                          className="aspect-video rounded-lg mb-1.5 border border-black/10"
                          style={{
                            background: `linear-gradient(135deg, ${ct.palettes.day.sky_top}, ${ct.palettes.day.accent})`,
                          }}
                        />
                        <div className="text-xs font-extrabold truncate">{ct.name}</div>
                        <div className="text-[10px] text-[var(--text-secondary)]">Custom Pack</div>
                      </button>
                    );
                  })}
                </div>

                {/* Skin Pack & Accent Override */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[var(--border-subtle)]">
                  <label className="block">
                    <span className="text-[11px] font-bold block mb-1">UI Design Pack Override</span>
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
                      className="w-full px-2.5 py-1.5 rounded-lg text-xs border border-[var(--border-subtle)] bg-[var(--surface-interactive)]"
                    >
                      <option value="auto">Otomatis sesuai Tema (Direkomendasikan)</option>
                      <option value="dark-forest-study">Dark Study Lamp</option>
                      <option value="bauhaus-grid">Bauhaus Bold Grid</option>
                      <option value="festive-christmas-cork">Festive Christmas Cork</option>
                      <option value="minimal-hitam-crt">Minimal Hitam CRT</option>
                      <option value="corkboard-denim-craft">Corkboard &amp; Denim Craft</option>
                      <option value="retro-pop-stationery">Retro Pop Stationery</option>
                      <option value="coquette-scrapbook">Coquette Scrapbook</option>
                      <option value="mochi-glass">Mochi Glass Classic</option>
                    </select>
                  </label>

                  <div>
                    <span className="text-[11px] font-bold block mb-1">Aksen Warna Custom</span>
                    <div className="flex items-center gap-1.5 flex-wrap pt-1">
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
                          className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                            settings.wallpaper.accent_override_hex === sw.hex ? 'border-white scale-110 shadow' : 'border-black/20'
                          }`}
                          style={{ background: sw.hex }}
                        />
                      ))}
                      {settings.wallpaper.accent_override_hex && (
                        <button
                          type="button"
                          onClick={() =>
                            void updateSettings({
                              ...settings,
                              wallpaper: { ...settings.wallpaper, accent_override_hex: null },
                            })
                          }
                          className="text-[10px] underline cursor-pointer ml-1"
                        >
                          Reset
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: TATA LETAK & SLOT (VISUAL ZERO-OVERLAP BENTO EDITOR) */}
            {studioTab === 'layout' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div>
                    <div className="text-xs font-extrabold uppercase tracking-wider text-[var(--text-secondary)]">
                      Peta Slot Bento 6-Zona (Anti-Tumpang Tindih)
                    </div>
                    <div className="text-[11px] text-[var(--text-secondary)]">
                      Klik slot untuk menyalakan/mematikan kartu tanpa menabrak area karya seni di tengah.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await autoHealLayoutV4(activeThemeDef, widgets, workArea);
                      await refreshBootstrap();
                      setStatusBanner('Tata letak dirapikan ke grid Bento v4 (0 tumpang-tindih!).');
                    }}
                    className="mochi-tactile-btn px-3 py-1.5 rounded-xl bg-[var(--accent-primary)] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Wand2 className="w-3.5 h-3.5" /> ↺ Rapikan Tata Letak Otomatis
                  </button>
                </div>

                {/* Miniature 3-Column Bento Visual Blueprint */}
                <div className="grid grid-cols-3 gap-2.5 p-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-interactive)]/45">
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => void toggleSlotWidget('calendar_agenda')}
                      className={`w-full p-2.5 rounded-xl border text-left text-xs font-bold cursor-pointer ${
                        isSlotVisible('calendar_agenda')
                          ? 'bg-[var(--accent-primary)]/15 border-[var(--accent-primary)]'
                          : 'bg-[var(--surface-widget)] border-[var(--border-subtle)] opacity-60'
                      }`}
                    >
                      SLOT A: Kalender {isSlotVisible('calendar_agenda') ? '✓' : '○'}
                    </button>
                    <button
                      type="button"
                      onClick={() => void toggleSlotWidget('daily_progress')}
                      className={`w-full p-2.5 rounded-xl border text-left text-xs font-bold cursor-pointer ${
                        isSlotVisible('daily_progress')
                          ? 'bg-[var(--accent-primary)]/15 border-[var(--accent-primary)]'
                          : 'bg-[var(--surface-widget)] border-[var(--border-subtle)] opacity-60'
                      }`}
                    >
                      SLOT B: Progres &amp; Jurnal {isSlotVisible('daily_progress') ? '✓' : '○'}
                    </button>
                  </div>

                  <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-[var(--border-subtle)] p-2 text-center">
                    <span className="text-[11px] font-extrabold text-[var(--text-secondary)]">
                      Protected Center Art Zone
                    </span>
                    <span className="text-[10px] text-[var(--text-muted)]">35–45% Ruang Bernapas</span>
                  </div>

                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => void toggleSlotWidget('todo')}
                      className={`w-full p-2.5 rounded-xl border text-left text-xs font-bold cursor-pointer ${
                        isSlotVisible('todo')
                          ? 'bg-[var(--accent-primary)]/15 border-[var(--accent-primary)]'
                          : 'bg-[var(--surface-widget)] border-[var(--border-subtle)] opacity-60'
                      }`}
                    >
                      SLOT D: To-Do List {isSlotVisible('todo') ? '✓' : '○'}
                    </button>
                    <button
                      type="button"
                      onClick={() => void toggleSlotWidget('fokus_fm')}
                      className={`w-full p-2.5 rounded-xl border text-left text-xs font-bold cursor-pointer ${
                        isSlotVisible('fokus_fm')
                          ? 'bg-[var(--accent-primary)]/15 border-[var(--accent-primary)]'
                          : 'bg-[var(--surface-widget)] border-[var(--border-subtle)] opacity-60'
                      }`}
                    >
                      SLOT E: Pomodoro Tunggal {isSlotVisible('fokus_fm') ? '✓' : '○'}
                    </button>
                  </div>
                </div>

                {/* Single Active Pomodoro Skin Selector */}
                <div className="rounded-xl p-4 border border-[var(--border-subtle)] bg-[var(--surface-interactive)]/35 space-y-2.5">
                  <div className="text-xs font-extrabold uppercase tracking-wider text-[var(--text-secondary)]">
                    Gaya Timer Pomodoro (Hukum Anti-Duplikat: Hanya 1 Aktif)
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {POMODORO_GADGET_SKINS.map((g) => {
                      const active = settings.wallpaper.pomodoro_gadget_skin === g.id;
                      return (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() =>
                            void updateSettings({
                              ...settings,
                              wallpaper: { ...settings.wallpaper, pomodoro_gadget_skin: g.id },
                            })
                          }
                          className={`px-3 py-2 rounded-xl border text-left text-xs font-bold cursor-pointer ${
                            active
                              ? 'bg-[var(--accent-primary)] text-white border-transparent'
                              : 'bg-[var(--surface-widget)] border-[var(--border-subtle)]'
                          }`}
                        >
                          {g.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: FOLDER DESKTOP (IN-WALLPAPER APP VAULT) */}
            {studioTab === 'vault' && (
              <div className="space-y-4">
                <div className="rounded-xl p-4 border border-[var(--border-subtle)] bg-[var(--surface-interactive)]/45 space-y-3">
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <div>
                      <div className="text-xs font-extrabold flex items-center gap-1.5">
                        🧹 Mode Desktop Bersih (Sembunyikan Ikon Windows Secara Aman)
                      </div>
                      <div className="text-[11px] text-[var(--text-secondary)]">
                        100% Aman &amp; Non-Destruktif: File asli di Desktop tidak dihapus dan otomatis dipulihkan saat NovaWalldesk ditutup.
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        const wantVisible = osIconsVisible === false;
                        const res = await commands.setWindowsDesktopIconsVisible(wantVisible);
                        if (res.status === 'ok') {
                          setOsIconsVisible(res.data);
                          setStatusBanner(
                            res.data
                              ? 'Ikon Desktop Windows dipulihkan kembali!'
                              : 'Ikon Desktop Windows disembunyikan bersih — akses semua aplikasi dari Folder Dock!',
                          );
                          await refreshBootstrap();
                        }
                      }}
                      className={`px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 cursor-pointer ${
                        osIconsVisible === false
                          ? 'bg-[var(--accent-secondary)] text-white'
                          : 'bg-[var(--accent-primary)] text-white'
                      }`}
                    >
                      {osIconsVisible === false ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                      {osIconsVisible === false ? 'Pulihkan Ikon Windows' : 'Aktifkan Desktop Bersih'}
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[var(--border-subtle)]">
                    <label className="block">
                      <span className="text-[11px] font-bold block mb-1">Posisi Folder Portal Dock</span>
                      <select
                        value={settings.wallpaper.desktop_vault_dock_position}
                        onChange={(e) =>
                          void updateSettings({
                            ...settings,
                            wallpaper: {
                              ...settings.wallpaper,
                              desktop_vault_dock_position: e.target.value,
                            },
                          })
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg text-xs border border-[var(--border-subtle)] bg-[var(--surface-widget)]"
                      >
                        <option value="bottom_left">Bawah Kiri (Di atas Desk Ledge)</option>
                        <option value="left_rail">Sisi Kiri Vertikal</option>
                        <option value="top_pill">Atas Tengah (Pill)</option>
                        <option value="drawer_only">Sembunyikan (Buka lewat Tombol Folder)</option>
                      </select>
                    </label>
                    <label className="flex items-center gap-2 text-xs font-bold cursor-pointer self-end pb-1.5">
                      <input
                        type="checkbox"
                        checked={settings.wallpaper.desktop_vault_single_click}
                        onChange={(e) =>
                          void updateSettings({
                            ...settings,
                            wallpaper: {
                              ...settings.wallpaper,
                              desktop_vault_single_click: e.target.checked,
                            },
                          })
                        }
                      />
                      1× klik untuk langsung meluncurkan aplikasi
                    </label>
                  </div>
                </div>

                <AppManagerDashboardSection />
              </div>
            )}

            {/* TAB 4: PET & ANIMASI (PRO PIXEL-ART SPRITE ENGINE) */}
            {studioTab === 'pets' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div>
                    <div className="text-xs font-extrabold uppercase tracking-wider text-[var(--text-secondary)]">
                      Single Hero Pro Pixel-Art Pet (Terverifikasi CC0 / Free Commercial)
                    </div>
                    <div className="text-[11px] text-[var(--text-secondary)]">
                      Hanya 1 hewan utama menapak tajam di pinggir meja (pixel scaling bulat + contact shadow) agar kanvas tetap elegan.
                    </div>
                  </div>
                  <label className="flex items-center gap-1.5 text-xs font-bold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={petEnabled}
                      onChange={(e) => {
                        setPetEnabled(e.target.checked);
                        void savePetConfig({ is_enabled: e.target.checked });
                      }}
                    />
                    Tampilkan Pet
                  </label>
                </div>

                {/* Curated Pixel-Art Pet Packs Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {PRO_PET_PACKS.map((pk) => {
                    const selected = petSpecies === pk.packId || petSpecies === pk.legacySpeciesAlias;
                    return (
                      <button
                        key={pk.packId}
                        type="button"
                        onClick={() => {
                          setPetSpecies(pk.packId);
                          void savePetConfig({ pet_species: pk.packId, is_enabled: true });
                        }}
                        className={`p-3 rounded-xl border-2 text-left flex items-center justify-between gap-2 cursor-pointer transition-all ${
                          selected
                            ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/10'
                            : 'border-[var(--border-subtle)] bg-[var(--surface-widget)] hover:border-[var(--accent-primary)]/45'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-extrabold truncate">{pk.displayName}</div>
                          <div className="text-[10px] text-[var(--text-secondary)] truncate">{pk.authorCredit}</div>
                        </div>
                        <span className="px-2 py-0.5 rounded-full text-[9px] font-extrabold bg-emerald-500/15 text-emerald-700 shrink-0">
                          {pk.licenseCode}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-interactive)]/35">
                  <label className="block">
                    <span className="text-[11px] font-bold block mb-1">Nama Pet</span>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={petName}
                        onChange={(e) => setPetName(e.target.value)}
                        className="flex-1 px-2.5 py-1.5 rounded-lg text-xs border border-[var(--border-subtle)] bg-[var(--surface-widget)]"
                      />
                      <button
                        type="button"
                        onClick={() => void savePetConfig()}
                        className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-[var(--accent-primary)] text-white cursor-pointer"
                      >
                        Simpan
                      </button>
                    </div>
                  </label>

                  <label className="block">
                    <span className="text-[11px] font-bold block mb-1">Skala Pixel Bulat ({petScale.toFixed(1)}×)</span>
                    <input
                      type="range"
                      min={0.8}
                      max={1.6}
                      step={0.2}
                      value={petScale}
                      onChange={(e) => setPetScale(Number(e.target.value))}
                      onMouseUp={() => void savePetConfig({ scale: petScale })}
                      className="w-full accent-[var(--accent-primary)]"
                    />
                  </label>

                  <label className="block">
                    <span className="text-[11px] font-bold block mb-1">Frekuensi Balon Emote</span>
                    <select
                      value={petEmoteFreq}
                      onChange={(e) => {
                        setPetEmoteFreq(e.target.value);
                        void savePetConfig({ emote_frequency: e.target.value });
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg text-xs border border-[var(--border-subtle)] bg-[var(--surface-widget)]"
                    >
                      <option value="subtle">Kalem (Jarang)</option>
                      <option value="normal">Normal</option>
                      <option value="chatty">Ceria</option>
                    </select>
                  </label>
                </div>

                <div className="flex flex-wrap gap-4 text-xs font-semibold">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={petSleepFocus}
                      onChange={(e) => {
                        setPetSleepFocus(e.target.checked);
                        void savePetConfig({ sleep_during_focus: e.target.checked });
                      }}
                    />
                    Tidur tenang saat Pomodoro berjalan
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={petShowEmotes}
                      onChange={(e) => {
                        setPetShowEmotes(e.target.checked);
                        void savePetConfig({ show_emote_bubbles: e.target.checked });
                      }}
                    />
                    Balon emote mini
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={animationsEnabled}
                      onChange={(e) => {
                        setAnimationsEnabled(e.target.checked);
                        void savePersonalization({ animations_enabled: e.target.checked });
                      }}
                    />
                    Animasi wallpaper &amp; partikel cuaca aktif
                  </label>
                </div>
              </div>
            )}

            {/* TAB 5: FOTO & POSTER */}
            {studioTab === 'photos' && (
              <div className="space-y-4">
                <section className="rounded-xl p-4 border border-[var(--border-subtle)] bg-[var(--surface-interactive)]/35 space-y-2.5">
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
                      Sapaan waktu (selamat pagi/sore)
                    </label>
                  </div>
                  <label className="block">
                    <span className="text-[11px] font-bold block mb-1">Namamu</span>
                    <input
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg text-xs border border-[var(--border-subtle)] bg-[var(--surface-widget)] outline-none"
                    />
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <label className="block">
                      <span className="text-[11px] font-bold block mb-1">Poster Baris 1</span>
                      <input
                        type="text"
                        value={posterQuote}
                        onChange={(e) => setPosterQuote(e.target.value)}
                        placeholder="Cintai diri sendiri,"
                        className="w-full px-2.5 py-1.5 rounded-lg text-xs border border-[var(--border-subtle)] bg-[var(--surface-widget)] outline-none"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[11px] font-bold block mb-1">Poster Baris 2</span>
                      <input
                        type="text"
                        value={posterQuoteLine2}
                        onChange={(e) => setPosterQuoteLine2(e.target.value)}
                        placeholder="setiap hari"
                        className="w-full px-2.5 py-1.5 rounded-lg text-xs border border-[var(--border-subtle)] bg-[var(--surface-widget)] outline-none"
                      />
                    </label>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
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
                  </div>
                </section>

                <section className="rounded-xl p-4 border border-[var(--border-subtle)] bg-[var(--surface-interactive)]/35 space-y-2.5">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="text-xs font-extrabold uppercase tracking-wider text-[var(--text-secondary)] flex items-center gap-1.5">
                      <Camera className="w-3.5 h-3.5" /> Galeri Foto Lokal ({userPhotos.length} tersimpan)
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
                        <Shuffle className="w-3 h-3" /> Acak bingkai
                      </button>
                    </div>
                  </div>
                  {userPhotos.length > 0 && (
                    <div className="flex items-center gap-2 overflow-x-auto mochi-scroll pb-1">
                      {userPhotos.map((p) => (
                        <div
                          key={p.id}
                          className="relative group w-16 h-16 rounded-lg overflow-hidden border border-black/15 shrink-0 bg-white"
                        >
                          <img src={p.thumb_url} alt={p.original_filename} className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={async () => {
                              await commands.deleteUserPhoto(p.id);
                              await refreshBootstrap();
                            }}
                            className="absolute top-0.5 right-0.5 p-0.5 rounded bg-black/70 text-white opacity-0 group-hover:opacity-100 cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            )}

            {/* TAB 6: KALENDER & DATA */}
            {studioTab === 'data' && (
              <div className="space-y-4">
                <section className="rounded-xl p-4 border border-[var(--border-subtle)] bg-[var(--surface-interactive)]/35 space-y-2.5">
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
                    <div className="space-y-1 max-h-24 overflow-y-auto mochi-scroll rounded-lg bg-black/10 p-2">
                      {calendarSubcalendars.map((sub) => (
                        <label key={sub.id} className="flex items-center justify-between text-[11px] font-semibold cursor-pointer">
                          <span className="flex items-center gap-2 truncate">
                            <input
                              type="checkbox"
                              checked={sub.is_selected}
                              onChange={async (e) => {
                                await commands.toggleCalendarSubcalendar(sub.id, e.target.checked);
                                await refreshBootstrap();
                              }}
                            />
                            <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: sub.color_hex }} />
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
                      className="w-32 px-2 py-1 rounded-lg text-[11px] border border-[var(--border-subtle)] bg-[var(--surface-widget)]"
                    />
                    <input
                      type="url"
                      value={icalUrl}
                      onChange={(e) => setIcalUrl(e.target.value)}
                      placeholder="URL iCal privat (.ics)..."
                      className="flex-1 px-2 py-1 rounded-lg text-[11px] border border-[var(--border-subtle)] bg-[var(--surface-widget)]"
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
                      className="flex-1 min-w-[140px] px-2 py-1 rounded-lg text-[11px] border border-[var(--border-subtle)] bg-[var(--surface-widget)]"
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
                          <div key={src.id} className="flex items-center justify-between text-[11px] px-2 py-1 rounded bg-black/10">
                            <span className="truncate font-semibold">{src.display_name} ({src.provider})</span>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={async () => {
                                  const res = await commands.syncCalendarSourceNow(src.id);
                                  await commands.syncGoogleSubcalendars(src.id);
                                  setSyncStatusMsg(res.status === 'ok' ? `Sinkronisasi selesai (${res.data} acara).` : res.error.message);
                                  await refreshBootstrap();
                                }}
                                className="p-1 rounded hover:bg-black/10 cursor-pointer"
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
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        ))}
                    </div>
                  )}
                  {syncStatusMsg && <div className="text-[11px] font-semibold text-[var(--accent-primary)]">{syncStatusMsg}</div>}
                </section>

                <section className="rounded-xl p-4 border border-[var(--border-subtle)] bg-[var(--surface-interactive)]/35 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="text-xs font-extrabold uppercase tracking-wider text-[var(--text-secondary)]">
                      Cadangan &amp; Auto-Backup
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-700">
                      ● Cadangan otomatis aktif ({autoBackupStatus?.backup_count ?? 1} file)
                    </span>
                  </div>

                  <div className="p-2.5 rounded-lg bg-black/10 text-[11px] space-y-1">
                    <div className="font-semibold">
                      {formatRelativeBackup(
                        autoBackupStatus?.last_backup_at ?? profile?.last_auto_backup_at,
                        autoBackupStatus?.last_backup_size_bytes ?? profile?.last_auto_backup_size_bytes ?? 0,
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-2 text-[10px] opacity-80">
                      <span className="truncate">{autoBackupStatus?.backups_dir || '%LOCALAPPDATA%\\SupernovaLabs\\NovaWalldesk\\backups'}</span>
                      <button
                        type="button"
                        onClick={() => void commands.openBackupsFolder()}
                        className="px-2 py-0.5 rounded bg-[var(--surface-interactive)] font-bold shrink-0 flex items-center gap-1 cursor-pointer"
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
                      className="w-28 px-2 py-1 rounded-lg text-[11px] border border-[var(--border-subtle)] bg-[var(--surface-widget)]"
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

                  <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2">
                    <span className="text-[11px] text-[var(--text-secondary)]">
                      Mulai dari nol (otomatis simpan snapshot darurat dulu)
                    </span>
                    <button
                      type="button"
                      onClick={() => setResetConfirmOpen((v) => !v)}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-rose-500/15 text-rose-600 flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" /> Hapus semua isi
                    </button>
                  </div>

                  {resetConfirmOpen && (
                    <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 space-y-2">
                      <div className="text-[11px] font-bold text-rose-600 flex items-center gap-1">
                        <ShieldAlert className="w-3.5 h-3.5" /> Ketik RESET untuk konfirmasi:
                      </div>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={resetKeyword}
                          onChange={(e) => setResetKeyword(e.target.value)}
                          placeholder="RESET"
                          className="flex-1 px-2 py-1 rounded text-xs border border-rose-500/30 bg-[var(--surface-widget)]"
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
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

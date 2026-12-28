import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Activity,
  Check,
  Coins,
  Download,
  Droplets,
  Eye,
  EyeOff,
  Heart,
  Layers,
  LayoutGrid,
  Lock,
  Monitor,
  Music,
  Palette,
  Play,
  Plus,
  Search,
  Shield,
  ShoppingBag,
  Sparkles,
  Star,
  Trash2,
  Upload,
  Volume2,
  Wand2,
} from 'lucide-react';
import { open as openDialog, save as saveDialog } from '@tauri-apps/plugin-dialog';
import { commands, type AppSettings, type LayerVisibility } from '../../bindings';
import {
  savePopupPrefs,
  usePopupPrefs,
  type PopupDeliveryMode,
} from '../../components/ui/AutoDismissToastCard';
import { useMochiStore } from '../../store/useMochiStore';
import { PetCustomizationStudio } from '../../widgets/roaming-pet/PetCustomizationStudio';
import { LAUNCH_THEMES } from '../../themes/themeCatalog';
import {
  DEFAULT_WIDGET_SIZES,
  findSmartFreeSlot,
  getWallpaperLogicalViewport,
  type GridRect,
} from '../../layout/NovaBentoLayoutEngine';
import {
  CategorySvgIcon,
  FeatureBadgeSvg,
  THEME_CATEGORIES,
  type ThemeCategoryId,
} from '../../components/icons/StudioIcons';
import { ThemeDesktopMiniPreview } from '../../themes/ThemeDesktopMiniPreview';

// ============================================================================
// 8A. WORKSPACE PROFILES & ATMOSPHERE QUICK CONTROLS (DEDICATED SIDEBAR TAB)
// ============================================================================
export const ProfilesAndAtmosphereSection: React.FC = () => {
  const { settings, profiles, updateSettings } = useMochiStore();
  const [newProfileName, setNewProfileName] = useState('');
  const [msg, setMsg] = useState<string | null>(null);

  if (!settings) return null;

  const importThemeFile = async () => {
    const p = await openDialog({
      multiple: false,
      filters: [{ name: 'Mochi Theme', extensions: ['mochi-theme', 'zip', 'json'] }],
    });
    if (typeof p === 'string') {
      const res = await commands.importMochiTheme(p);
      if (res.status === 'ok') {
        setMsg(`Imported custom theme: ${res.data.name}`);
      } else {
        setMsg(`Error: ${res.error.message}`);
      }
    }
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Workspace Profiles Bar */}
      <div className="mochi-widget-surface p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="text-sm font-bold flex items-center gap-1.5">
            <Layers className="w-4 h-4 text-[var(--accent-primary)]" /> Workspace Room Profiles
          </div>
          <button
            type="button"
            onClick={importThemeFile}
            className="px-3 py-1.5 rounded-xl bg-[var(--surface-interactive)] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" /> Import .mochi-theme / manifest.json
          </button>
        </div>

        {msg && <div className="text-xs text-[var(--accent-primary)] font-semibold">{msg}</div>}

        <div className="flex flex-wrap gap-2">
          {profiles.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => commands.activateWorkspaceProfile(p.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                p.is_active
                  ? 'bg-[var(--accent-primary)] text-white border-transparent shadow-sm'
                  : 'bg-[var(--surface-interactive)] border-[var(--border-subtle)]'
              }`}
            >
              {p.name} · <span className="opacity-80">{p.theme_id.replace(/_/g, ' ')}</span>
            </button>
          ))}
        </div>

        <div className="flex gap-2">
          <input
            value={newProfileName}
            onChange={(e) => setNewProfileName(e.target.value)}
            placeholder="Save current theme + weather as new profile..."
            className="flex-1 px-3 py-1.5 rounded-xl bg-[var(--surface-interactive)] text-xs outline-none"
          />
          <button
            type="button"
            onClick={async () => {
              if (!newProfileName.trim()) return;
              await commands.saveWorkspaceProfile(
                newProfileName.trim(),
                'sparkles',
                settings.wallpaper.theme_id,
                settings.wallpaper.weather_override,
                settings.wallpaper.time_override,
              );
              setNewProfileName('');
            }}
            className="px-3.5 py-1.5 rounded-xl bg-[var(--accent-secondary)] text-white text-xs font-semibold cursor-pointer"
          >
            Save Profile
          </button>
        </div>
      </div>

      {/* Atmosphere Quick Controls */}
      <div className="mochi-widget-surface p-4 grid grid-cols-1 md:grid-cols-4 gap-3">
        <div>
          <label className="text-[11px] font-bold text-[var(--text-secondary)]">Time of Day Lighting</label>
          <select
            value={settings.wallpaper.time_override}
            onChange={(e) =>
              updateSettings({
                ...settings,
                wallpaper: { ...settings.wallpaper, time_override: e.target.value },
              })
            }
            className="w-full mt-1 px-2.5 py-1.5 rounded-xl bg-[var(--surface-interactive)] text-xs outline-none"
          >
            <option value="auto">Auto (Real Clock)</option>
            <option value="dawn">Dawn (05:00)</option>
            <option value="morning">Morning (09:00)</option>
            <option value="afternoon">Afternoon (14:00)</option>
            <option value="dusk">Golden Dusk (17:30)</option>
            <option value="night">Night (21:00)</option>
            <option value="midnight">Midnight (01:00)</option>
          </select>
        </div>

        <div>
          <label className="text-[11px] font-bold text-[var(--text-secondary)]">Weather Particles</label>
          <select
            value={settings.wallpaper.weather_override}
            onChange={(e) =>
              updateSettings({
                ...settings,
                wallpaper: { ...settings.wallpaper, weather_override: e.target.value },
              })
            }
            className="w-full mt-1 px-2.5 py-1.5 rounded-xl bg-[var(--surface-interactive)] text-xs outline-none"
          >
            <option value="theme_default">Theme Default</option>
            <option value="clear">Clear Sky</option>
            <option value="rain">Gentle Rain</option>
            <option value="storm">Rainstorm + Soft Thunder</option>
            <option value="snow">Winter Snow</option>
            <option value="sakura">Sakura Petals</option>
            <option value="leaves">Autumn Leaves</option>
            <option value="fireflies">Night Fireflies</option>
            <option value="bubbles">Reef Bubbles</option>
          </select>
        </div>

        <div>
          <label className="text-[11px] font-bold text-[var(--text-secondary)]">UI Surface Palette</label>
          <select
            value={settings.wallpaper.ui_palette}
            onChange={(e) =>
              updateSettings({
                ...settings,
                wallpaper: { ...settings.wallpaper, ui_palette: e.target.value },
              })
            }
            className="w-full mt-1 px-2.5 py-1.5 rounded-xl bg-[var(--surface-interactive)] text-xs outline-none"
          >
            <option value="auto">Auto Match Theme</option>
            <option value="mochi-cream">Mochi Cream (Light)</option>
            <option value="midnight-matcha">Midnight Matcha (Dark)</option>
            <option value="pixel-retro">Pixel Retro</option>
          </select>
        </div>

        <div>
          <label className="text-[11px] font-bold text-[var(--text-secondary)]">
            Particle Density ({Math.round(settings.wallpaper.particle_density * 100)}%)
          </label>
          <input
            type="range"
            min={0}
            max={1.5}
            step={0.1}
            value={settings.wallpaper.particle_density}
            onChange={(e) =>
              updateSettings({
                ...settings,
                wallpaper: { ...settings.wallpaper, particle_density: parseFloat(e.target.value) },
              })
            }
            className="w-full mt-3 accent-[var(--accent-primary)]"
          />
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 8. THEMES UNIVERSE GALLERY (CLEAN SEARCH + CATEGORY TABS + VISUAL PREVIEWS)
// ============================================================================
export const ThemesAndProfilesSection: React.FC = () => {
  const {
    settings,
    customThemes,
    favoriteThemeIds,
    themeAudioOverrides,
    updateSettings,
    refreshBootstrap,
  } = useMochiStore();
  const [themeSearch, setThemeSearch] = useState('');
  const [themeCategory, setThemeCategory] = useState<ThemeCategoryId>('all');
  const [animeSubgenre, setAnimeSubgenre] = useState<
    'all' | 'shonen' | 'cozy_ghibli' | 'cyber_dark' | 'retro_classic'
  >('all');
  const [msg, setMsg] = useState<string | null>(null);

  if (!settings) return null;

  const activeThemeDef =
    LAUNCH_THEMES.find((t) => t.id === settings.wallpaper.theme_id) ?? LAUNCH_THEMES[0];
  const activeOverride = themeAudioOverrides.find((o) => o.theme_id === activeThemeDef.id);

  const setTheme = async (themeId: string) => {
    const def = LAUNCH_THEMES.find((t) => t.id === themeId);
    await updateSettings({
      ...settings,
      animals: def
        ? { ...settings.animals, primary_companion: def.defaultCompanion }
        : settings.animals,
      wallpaper: {
        ...settings.wallpaper,
        theme_id: themeId,
        base_theme_id: themeId,
        ui_palette: def ? def.uiPalette : 'auto',
        ui_skin_pack: def?.skinPack ?? 'auto',
        weather_override: 'theme_default',
      },
    });
    if (def?.category === 'anime') {
      void commands.activateAnimeThemeAudio(themeId);
    }
    await refreshBootstrap();
  };

  const pickCustomBgmForActive = async () => {
    const selected = await openDialog({
      multiple: false,
      title: `Pilih OST / BGM Lokal untuk ${activeThemeDef.name}`,
      filters: [{ name: 'Audio', extensions: ['mp3', 'ogg', 'flac', 'wav'] }],
    });
    if (typeof selected === 'string' && selected.length > 0) {
      await commands.setThemeCustomAudioFile({
        theme_id: activeThemeDef.id,
        custom_bgm_path: selected,
        custom_pomo_start_path: null,
        custom_pomo_finish_path: null,
        custom_break_start_path: null,
        custom_task_done_path: null,
        bgm_volume: null,
        sfx_volume: null,
        auto_play_bgm_on_focus: true,
        duck_bgm_on_break: true,
      });
      setMsg(`OST lokal terpasang untuk ${activeThemeDef.name}!`);
      await refreshBootstrap();
    }
  };

  return (
    <div className="flex flex-col gap-5">
      {msg && (
        <div className="mochi-widget-surface px-4 py-2 text-xs text-[var(--accent-primary)] font-semibold">
          {msg}
        </div>
      )}

      {/* Professional Categorized Theme Explorer + Search */}
      <div className="mochi-widget-surface p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              value={themeSearch}
              onChange={(e) => setThemeSearch(e.target.value)}
              placeholder="Cari tema, nuansa anime (Naruto, One Piece, Frieren, Cyber), atau gaya..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-[var(--surface-interactive)] border border-[var(--border-subtle)] text-xs outline-none focus:border-[var(--accent-primary)]"
            />
          </div>

          <label className="flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={settings.wallpaper.preserve_layout_on_switch}
              onChange={(e) =>
                updateSettings({
                  ...settings,
                  wallpaper: {
                    ...settings.wallpaper,
                    preserve_layout_on_switch: e.target.checked,
                  },
                })
              }
            />
            Pertahankan tata letak saat ganti tema
          </label>
        </div>

        {/* Structured Category Filter Tabs (English 1-2 words, cohesive custom SVG icons) */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {THEME_CATEGORIES.map((c) => {
            const count =
              c.id === 'all'
                ? LAUNCH_THEMES.length
                : c.id === 'favorites'
                ? favoriteThemeIds.length
                : c.id === 'minimal_dark'
                ? LAUNCH_THEMES.filter((t) => t.category === 'minimal_dark' || t.dayPalette.isDark).length
                : c.id === 'living'
                ? LAUNCH_THEMES.filter((t) => (t.category ?? 'living') === 'living').length
                : LAUNCH_THEMES.filter((t) => t.category === c.id).length;

            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setThemeCategory(c.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                  themeCategory === c.id
                    ? 'bg-[var(--accent-primary)] text-white shadow-xs'
                    : 'bg-[var(--surface-interactive)] text-[var(--text-primary)] hover:opacity-85'
                }`}
              >
                <CategorySvgIcon category={c.id} className="w-3.5 h-3.5 shrink-0" />
                <span>{c.label}</span>
                <span className="opacity-75 text-[10.5px] tabular-nums">({count})</span>
              </button>
            );
          })}
        </div>

        {/* Anime Subgenre Filter + Direct Theme Audio & Custom OST Bar */}
        {(themeCategory === 'anime' || activeThemeDef.category === 'anime') && (
          <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between flex-wrap gap-2">
            {themeCategory === 'anime' ? (
              <div className="flex items-center gap-1 flex-wrap">
                {(
                  [
                    { id: 'all', label: 'Semua Anime (25)' },
                    { id: 'shonen', label: '⚔️ Shonen & Aksi' },
                    { id: 'cozy_ghibli', label: '🍃 Cozy & Ghibli' },
                    { id: 'cyber_dark', label: '⚡ Cyber & Gelap' },
                    { id: 'retro_classic', label: '📻 Retro & Klasik' },
                  ] as const
                ).map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => setAnimeSubgenre(sub.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                      animeSubgenre === sub.id
                        ? 'bg-[var(--accent-secondary)] text-white'
                        : 'bg-[var(--surface-interactive)]/70 hover:bg-[var(--surface-interactive)]'
                    }`}
                  >
                    {sub.label}
                  </button>
                ))}
              </div>
            ) : (
              <div className="text-xs font-semibold flex items-center gap-1.5">
                <Music className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                <span>Audio Tema Aktif: {activeThemeDef.animeVibe ?? activeThemeDef.name}</span>
              </div>
            )}

            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => void commands.playAnimeCue(activeThemeDef.id, 'pomo_start')}
                className="px-2.5 py-1 rounded-xl bg-[var(--accent-primary)]/15 text-[var(--accent-primary)] text-[11px] font-bold flex items-center gap-1 cursor-pointer hover:bg-[var(--accent-primary)] hover:text-white transition-colors"
              >
                <Volume2 className="w-3 h-3" /> Test Chime
              </button>
              <button
                type="button"
                onClick={() => void pickCustomBgmForActive()}
                className="px-2.5 py-1 rounded-xl bg-[var(--surface-interactive)] text-[11px] font-bold flex items-center gap-1 cursor-pointer hover:border-[var(--accent-primary)] border border-[var(--border-subtle)]"
              >
                <Upload className="w-3 h-3" />{' '}
                {activeOverride?.custom_bgm_path ? 'Ganti OST Lokal' : 'Pakai OST Lokal (MP3/OGG)'}
              </button>
              {activeOverride && (
                <button
                  type="button"
                  onClick={async () => {
                    await commands.clearThemeCustomAudioFile(activeThemeDef.id);
                    await refreshBootstrap();
                  }}
                  className="px-2 py-1 rounded-xl bg-rose-500/12 text-rose-500 text-[11px] font-bold cursor-pointer"
                >
                  Reset Audio
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Categorized Built-In Themes Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {LAUNCH_THEMES.filter((t) => {
          const q = themeSearch.trim().toLowerCase();
          if (q) {
            const matched =
              t.name.toLowerCase().includes(q) ||
              (t.animeVibe ?? '').toLowerCase().includes(q) ||
              t.styleLabel.toLowerCase().includes(q) ||
              t.tagline.toLowerCase().includes(q);
            if (!matched) return false;
          }
          const cat = t.category ?? 'living';
          if (themeCategory === 'all') return true;
          if (themeCategory === 'favorites') return favoriteThemeIds.includes(t.id);
          if (themeCategory === 'minimal_dark') return cat === 'minimal_dark' || t.dayPalette.isDark;
          if (themeCategory === 'anime') {
            if (cat !== 'anime') return false;
            return animeSubgenre === 'all' || t.animeSubgenre === animeSubgenre;
          }
          return cat === themeCategory;
        }).map((t) => {
          const active = settings.wallpaper.theme_id === t.id;
          const isFav = favoriteThemeIds.includes(t.id);
          return (
            <div
              key={t.id}
              onClick={() => void setTheme(t.id)}
              className={`group mochi-widget-surface overflow-hidden text-left transition-all cursor-pointer hover:scale-[1.01] ${
                active ? 'ring-2 ring-[var(--accent-primary)]' : ''
              }`}
            >
              <div className="aspect-[16/9] w-full relative overflow-hidden">
                <ThemeDesktopMiniPreview theme={t} />
                <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-full text-[10px] font-bold bg-black/60 text-white backdrop-blur-sm">
                  {t.animeVibe ?? t.styleLabel}
                </span>

                <div className="absolute top-2 right-2 flex items-center gap-1">
                  {t.category === 'anime' && (
                    <button
                      type="button"
                      title={`Preview suara Pomodoro ${t.name}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        void commands.playAnimeCue(t.id, 'pomo_start');
                      }}
                      className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-black/60 hover:bg-[var(--accent-primary)] text-white flex items-center gap-1 cursor-pointer backdrop-blur-sm transition-colors"
                    >
                      <Play className="w-2.5 h-2.5 fill-current" /> Chime
                    </button>
                  )}
                  <button
                    type="button"
                    title={isFav ? 'Hapus dari favorit' : 'Tandai tema favorit'}
                    onClick={async (e) => {
                      e.stopPropagation();
                      await commands.toggleFavoriteTheme(t.id);
                      await refreshBootstrap();
                    }}
                    className={`p-1 rounded-full backdrop-blur-sm cursor-pointer transition-colors ${
                      isFav ? 'bg-amber-400 text-slate-950' : 'bg-black/45 text-white/85 hover:bg-black/70'
                    }`}
                  >
                    <Star className={`w-3 h-3 ${isFav ? 'fill-current' : ''}`} />
                  </button>
                  {active && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--accent-primary)] text-white flex items-center gap-1">
                      <Check className="w-3 h-3" /> Aktif
                    </span>
                  )}
                </div>
              </div>
              <div className="p-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-sm font-bold truncate">{t.name}</div>
                  {t.animeUiFamily && (
                    <span className="text-[9.5px] font-bold px-1.5 py-0.5 rounded bg-[var(--surface-interactive)] text-[var(--text-secondary)] shrink-0">
                      {t.animeUiFamily}
                    </span>
                  )}
                </div>
                <div className="text-xs text-[var(--text-secondary)] mt-0.5">{t.tagline}</div>
                {(t.hasPegboardSnap || t.has3dDeskPlane || t.dragPhysicsProfile) && (
                  <div className="flex items-center gap-1 flex-wrap mt-2">
                    {t.hasPegboardSnap && (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-500/12 text-amber-700 dark:text-amber-300 text-[9.5px] font-bold">
                        <FeatureBadgeSvg kind="peg_snap" className="w-3 h-3" /> Peg-Snap
                      </span>
                    )}
                    {t.has3dDeskPlane && (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-sky-500/12 text-sky-700 dark:text-sky-300 text-[9.5px] font-bold">
                        <FeatureBadgeSvg kind="desk_3d" className="w-3 h-3" /> 3D Desk
                      </span>
                    )}
                    {t.dragPhysicsProfile && (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 text-[9.5px] font-bold">
                        <FeatureBadgeSvg kind="drag_fx" className="w-3 h-3" /> Drag FX
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {customThemes.map((ct) => (
          <button
            key={ct.id}
            type="button"
            onClick={() => setTheme(ct.id)}
            className="mochi-widget-surface p-3 text-left border border-dashed border-[var(--accent-primary)] cursor-pointer"
          >
            <div className="text-xs font-bold text-[var(--accent-primary)]">Custom Theme</div>
            <div className="text-sm font-bold mt-1">{ct.name}</div>
            <div className="text-xs text-[var(--text-secondary)]">{ct.description}</div>
          </button>
        ))}
      </div>
    </div>
  );
};

// ============================================================================
// 9. COMPANIONS, ROAMING ANIMALS, COZY SHOP & ACHIEVEMENTS
// ============================================================================
export const CompanionsAndShopSection: React.FC = () => {
  const { profile, inventory, shopCatalog, achievements, settings } = useMochiStore();
  const [shopMsg, setShopMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!shopMsg) return;
    const t = window.setTimeout(() => setShopMsg(null), 3500);
    return () => window.clearTimeout(t);
  }, [shopMsg]);

  if (!settings) return null;

  const buyOrEquip = async (itemKey: string, owned: boolean) => {
    setShopMsg(null);
    if (owned) {
      await commands.toggleEquipItem(itemKey);
    } else {
      const res = await commands.purchaseShopItem(itemKey);
      if (res.status === 'error') {
        setShopMsg(res.error.message);
      } else {
        setShopMsg('Berhasil dibuka! Klik Equip untuk memasangnya.');
      }
    }
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Upgraded Studio Vector & 32-Bit Pixel Pet Customization Engine */}
      <div className="mochi-widget-surface p-4">
        <PetCustomizationStudio />
      </div>

      {/* Cozy Local Shop */}
      <div className="mochi-widget-surface p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div className="text-sm font-bold flex items-center gap-1.5">
            <ShoppingBag className="w-4 h-4 text-[var(--accent-warm)]" /> Cozy Local Shop (100% Earned Offline)
          </div>
          <div className="px-3 py-1 rounded-full bg-[var(--surface-interactive)] text-xs font-bold tabular-nums flex items-center gap-1.5">
            <Coins className="w-3.5 h-3.5 text-[var(--accent-warm)]" /> {profile?.focus_coins ?? 0} Focus Coins
          </div>
        </div>

        {shopMsg && <div className="text-xs font-semibold text-[var(--accent-primary)]">{shopMsg}</div>}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {shopCatalog.map((item) => {
            const invItem = inventory.find((i) => i.item_key === item.item_key);
            const owned = Boolean(invItem);
            const equipped = Boolean(invItem?.is_equipped);
            return (
              <div
                key={item.item_key}
                className="p-3 rounded-xl bg-[var(--surface-widget-elevated)] border border-[var(--border-subtle)] flex flex-col justify-between gap-2"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold">{item.name}</span>
                    <span
                      className="text-[10px] px-2 py-0.5 rounded-full text-white font-semibold"
                      style={{ background: item.accent_hex }}
                    >
                      {item.category}
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--text-secondary)] mt-1">{item.description}</p>
                </div>

                <button
                  type="button"
                  onClick={() => buyOrEquip(item.item_key, owned)}
                  className={`py-1.5 px-3 rounded-xl text-xs font-semibold cursor-pointer ${
                    equipped
                      ? 'bg-[var(--status-success)] text-white'
                      : owned
                      ? 'bg-[var(--surface-interactive)]'
                      : 'bg-[var(--accent-primary)] text-white'
                  }`}
                >
                  {equipped ? 'Equipped ✓' : owned ? 'Equip' : `Unlock · 🪙 ${item.price_coins}`}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Achievements */}
      <div className="mochi-widget-surface p-4 flex flex-col gap-2">
        <div className="text-sm font-bold flex items-center gap-1.5">
          <Award className="w-4 h-4 text-[var(--accent-warm)]" /> Milestones &amp; Achievements
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
          {achievements.map((a) => (
            <div
              key={a.id}
              className={`p-2.5 rounded-xl border text-xs ${
                a.unlocked_at
                  ? 'border-[var(--accent-warm)] bg-[var(--accent-warm)]/10'
                  : 'border-[var(--border-subtle)] opacity-75'
              }`}
            >
              <div className="font-bold">{a.code.replace(/_/g, ' ')}</div>
              <div className="text-[11px] tabular-nums text-[var(--text-secondary)] mt-0.5">
                Progress: {a.progress_current} / {a.progress_target} {a.unlocked_at ? '🏆' : ''}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 11. COMPLETE SETTINGS CENTER (LAYER VISIBILITY MATRIX, OVERLAY, SHIELD, VAULT)
// ============================================================================
const VISIBILITY_MODULES: { key: keyof LayerVisibility; label: string; desc: string }[] = [
  { key: 'companion', label: 'Primary Mascot Companion', desc: 'Your interactive pet buddy' },
  { key: 'pomodoro', label: 'Pomodoro Timer', desc: 'Countdown ring & quick play/pause' },
  { key: 'todo', label: 'Daily Quests / To-Do', desc: 'Actionable tasks & quick capture' },
  { key: 'sticky_notes', label: 'Pinned Sticky Notes', desc: 'Washi-tape Markdown notes' },
  { key: 'habits', label: 'Habit Tracker', desc: 'Streaks & check-ins' },
  { key: 'habit_plants', label: 'Living Habit Garden Plants', desc: 'Potted plants growing with streaks' },
  { key: 'sound_mixer', label: 'Ambience Sound Mixer', desc: 'Rain/cafe/noise sliders' },
  { key: 'wellness', label: 'Wellness & Hydration', desc: 'Water tracker & breathing button' },
  { key: 'clock', label: 'Clock & Coin Counter', desc: 'Current time & Focus Coins' },
  { key: 'system_monitor', label: 'Cute CPU / RAM / Battery', desc: 'Live system health' },
  { key: 'countdown', label: 'Milestone Countdown', desc: 'Days left to deadline' },
  { key: 'daily_intention', label: 'Morning Intention Banner', desc: 'Your #1 goal for today' },
  { key: 'media_controls', label: 'Local Music Vinyl Player', desc: 'Play local MP3/FLAC/OGG/WAV' },
  { key: 'quote', label: 'Cozy Quote / Affirmation', desc: 'Gentle daily encouragement' },
  { key: 'fokus_fm', label: 'Retro Fokus FM Pomodoro', desc: 'Tactile radio timer card' },
  { key: 'daily_progress', label: 'Daily Progress + Journal', desc: 'Tasks, focus & quick jurnal ✎' },
  { key: 'calendar_agenda', label: 'Tear-Off Monthly Calendar', desc: 'Local + iCal/Google agenda' },
  { key: 'poster_quote', label: 'Personal Poster Quote Card', desc: 'Custom quote & local photo' },
  { key: 'sticky_spawner', label: 'One-Tap + Sticky Button', desc: 'Quick pastel sticky spawner' },
  { key: 'photo_wall', label: 'Multi-Frame Photo Wall', desc: 'Polaroids, Twine Clothespins & Strip' },
  { key: 'stickers', label: 'Craft Decorative Stickers', desc: 'Plush bear, cupcake, wax seal' },
  { key: 'greeting_pill', label: 'Dynamic Time Greeting Pill', desc: 'selamat pagi / siang / sore' },
  { key: 'app_folders', label: 'App Genre Folders Launcher', desc: 'Games, Dev, Multimedia, Tools compact' },
];

const WIDGET_BACKED_KEYS = new Set<keyof LayerVisibility>([
  'pomodoro',
  'fokus_fm',
  'todo',
  'habits',
  'sound_mixer',
  'wellness',
  'clock',
  'system_monitor',
  'countdown',
  'daily_intention',
  'media_controls',
  'quote',
  'daily_progress',
  'calendar_agenda',
  'poster_quote',
  'app_folders',
]);

const MAIN_CARD_KEYS: (keyof LayerVisibility)[] = [
  'calendar_agenda',
  'todo',
  'fokus_fm',
  'daily_progress',
  'sticky_notes',
  'photo_wall',
];

const CARD_GROUPS: {
  title: string;
  items: { key: keyof LayerVisibility; label: string; desc: string }[];
}[] = [
  {
    title: 'Kartu Utama Desktop',
    items: [
      { key: 'calendar_agenda', label: 'Kalender & Agenda', desc: 'Kalender bulanan + agenda lokal/iCal' },
      { key: 'todo', label: 'To-Do List', desc: 'Tambah & ceklis tugas langsung di desktop' },
      { key: 'fokus_fm', label: 'Pomodoro Timer', desc: 'Timer fokus & rehat dengan skin tema' },
      { key: 'daily_progress', label: 'Jurnal & Progres', desc: 'Ringkasan harian + tombol Jurnal' },
      { key: 'sticky_notes', label: 'Sticky Notes', desc: 'Catatan tempel (Quick Scratchpad)' },
      { key: 'photo_wall', label: 'Bingkai Foto', desc: 'Polaroid foto yang bisa dipindah & diperbesar' },
      { key: 'poster_quote', label: 'Poster Kutipan', desc: 'Kutipan pribadi & foto' },
      { key: 'greeting_pill', label: 'Pil Sapaan', desc: 'Selamat pagi / siang / sore' },
      { key: 'sticky_spawner', label: 'Tombol + Sticky', desc: 'Tambah catatan cepat' },
    ],
  },
  {
    title: 'Widget Tambahan & Produktivitas',
    items: [
      { key: 'habits', label: 'Habit Tracker', desc: 'Streak & check-in harian' },
      { key: 'habit_plants', label: 'Tanaman Kebun Habit', desc: 'Tanaman tumbuh sesuai streak' },
      { key: 'sound_mixer', label: 'Sound Mixer', desc: 'Hujan, kafe & white noise' },
      { key: 'wellness', label: 'Wellness & Hidrasi', desc: 'Catat minum & napas' },
      { key: 'clock', label: 'Jam & Koin', desc: 'Waktu & Focus Coins' },
      { key: 'system_monitor', label: 'Monitor CPU / RAM', desc: 'Kesehatan sistem' },
      { key: 'countdown', label: 'Countdown Target', desc: 'Hitung mundur deadline' },
      { key: 'daily_intention', label: 'Niat Pagi', desc: 'Target utama hari ini' },
      { key: 'media_controls', label: 'Pemutar Musik Lokal', desc: 'MP3/FLAC/OGG/WAV' },
      { key: 'quote', label: 'Kutipan Harian', desc: 'Semangat ringan' },
      { key: 'app_folders', label: 'Folder Aplikasi (Kartu)', desc: 'Launcher per genre' },
      { key: 'stickers', label: 'Stiker Dekoratif', desc: 'Dekorasi bertema' },
      { key: 'pomodoro', label: 'Pomodoro Ring Klasik', desc: 'Timer lingkaran sederhana' },
    ],
  },
];

const ProToggleSwitch: React.FC<{ checked: boolean; disabled?: boolean }> = ({
  checked,
  disabled = false,
}) => (
  <span
    aria-hidden="true"
    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border-2 transition-colors duration-150 ${
      checked
        ? 'bg-[var(--accent-primary)] border-[var(--accent-primary)]'
        : 'bg-[var(--surface-widget)] border-[var(--text-muted)]/45'
    } ${disabled ? 'opacity-60' : ''}`}
  >
    <span
      className={`inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-150 ${
        checked ? 'translate-x-5' : 'translate-x-0.5 border border-black/15'
      }`}
    />
  </span>
);

const ModuleToggleCard: React.FC<{
  label: string;
  desc: string;
  on: boolean;
  busy?: boolean;
  onToggle: () => void;
}> = ({ label, desc, on, busy = false, onToggle }) => (
  <div
    onClick={() => {
      if (!busy) onToggle();
    }}
    role="button"
    tabIndex={0}
    onKeyDown={(e) => {
      if ((e.key === 'Enter' || e.key === ' ') && !busy) {
        e.preventDefault();
        onToggle();
      }
    }}
    className={`flex flex-col justify-between gap-3 p-3.5 rounded-2xl border transition-all cursor-pointer select-none ${
      on
        ? 'border-[var(--accent-primary)]/70 bg-[var(--accent-primary)]/10 shadow-xs'
        : 'border-[var(--border-subtle)] bg-[var(--surface-interactive)]/65 hover:border-[var(--text-muted)]/50'
    } ${busy ? 'opacity-70 pointer-events-none' : ''}`}
  >
    <div className="flex items-start justify-between gap-2">
      <div className="min-w-0">
        <div className="flex items-center gap-1.5">
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${
              on ? 'bg-emerald-500' : 'bg-[var(--text-muted)]/55'
            }`}
          />
          <span className="text-xs font-extrabold truncate">{label}</span>
        </div>
        <div className="text-[11px] text-[var(--text-secondary)] mt-1 leading-snug">{desc}</div>
      </div>
      <ProToggleSwitch checked={on} disabled={busy} />
    </div>

    <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border-subtle)]/60">
      <span
        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
          on
            ? 'bg-emerald-500/15 text-emerald-500 border-emerald-500/35'
            : 'bg-[var(--surface-widget)] text-[var(--text-secondary)] border-[var(--text-muted)]/35'
        }`}
      >
        {on ? 'Aktif' : 'Nonaktif'}
      </span>

      <button
        type="button"
        disabled={busy}
        onClick={(e) => {
          e.stopPropagation();
          onToggle();
        }}
        className={`px-3 py-1 rounded-xl text-[11px] font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
          on
            ? 'border border-[var(--border-subtle)] bg-[var(--surface-widget)] text-[var(--text-primary)] hover:border-rose-500 hover:bg-rose-500 hover:text-white shadow-xs'
            : 'bg-[var(--accent-primary)] text-white shadow-xs hover:brightness-110'
        }`}
      >
        {on ? (
          <>
            <EyeOff className="w-3 h-3" /> Sembunyikan
          </>
        ) : (
          <>
            <Eye className="w-3 h-3" /> Tampilkan
          </>
        )}
      </button>
    </div>
  </div>
);

export const CompleteSettingsSection: React.FC = () => {
  const {
    settings,
    distractionRules,
    monitors,
    profile,
    widgets,
    notes,
    workArea,
    updateSettings,
    refreshBootstrap,
    triggerWellnessPreview,
  } = useMochiStore();
  const popupPrefs = usePopupPrefs();
  const [tab, setTab] = useState<'kartu' | 'overlay' | 'fokus' | 'backup'>('kartu');
  const [cardFilter, setCardFilter] = useState<'all' | 'active' | 'hidden'>('all');
  const [cardSearch, setCardSearch] = useState('');
  const [togglingKey, setTogglingKey] = useState<string | null>(null);
  const [osIconsHidden, setOsIconsHidden] = useState<boolean>(false);
  const [toast, setToast] = useState<string | null>(null);
  const [newRulePattern, setNewRulePattern] = useState('');
  const [newRuleType, setNewRuleType] = useState('window_title_contains');
  const [newRuleMode, setNewRuleMode] = useState('gentle');
  const [vaultPass, setVaultPass] = useState('');
  const [backupMsg, setBackupMsg] = useState<string | null>(null);

  useEffect(() => {
    void commands.getWindowsDesktopIconsVisible().then((res) => {
      if (res.status === 'ok') setOsIconsHidden(!res.data);
    });
  }, [settings?.wallpaper.desktop_vault_hide_os_icons]);

  if (!settings) return null;

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2400);
  };

  const toggleVis = (layer: 'wallpaper' | 'overlay', mod: keyof LayerVisibility) => {
    updateSettings({
      ...settings,
      visibility: {
        ...settings.visibility,
        [layer]: {
          ...settings.visibility[layer],
          [mod]: !settings.visibility[layer][mod],
        },
      },
    });
  };

  const isModuleOnDesktop = (mod: keyof LayerVisibility): boolean => {
    const flag = Boolean(settings.visibility.wallpaper[mod]);
    if (WIDGET_BACKED_KEYS.has(mod)) {
      return flag && widgets.some((w) => w.widget_type === mod && w.is_visible);
    }
    return flag;
  };

  const handleToggleWallpaperModule = async (mod: keyof LayerVisibility) => {
    if (togglingKey) return;
    setTogglingKey(mod);
    try {
      const nextVal = !isModuleOnDesktop(mod);
      // Fetch freshest live widgets & notes so rapid toggles never place cards over one another
      const bootRes = await commands.getBootstrapState();
      const liveWidgets = bootRes.status === 'ok' ? bootRes.data.widgets : widgets;
      const liveNotes = bootRes.status === 'ok' ? bootRes.data.notes : notes;
      const liveWorkArea = bootRes.status === 'ok' ? bootRes.data.work_area : workArea;

      await updateSettings({
        ...settings,
        visibility: {
          ...settings.visibility,
          wallpaper: { ...settings.visibility.wallpaper, [mod]: nextVal },
        },
      });

      const nowSec = Math.floor(Date.now() / 1000);
      const vp = getWallpaperLogicalViewport(liveWorkArea);
      const photoSoftZone: GridRect = {
        x: vp.width * 0.3,
        y: vp.height * 0.5,
        w: vp.width * 0.4,
        h: vp.height * 0.36,
      };

      if (WIDGET_BACKED_KEYS.has(mod)) {
        const existing = liveWidgets.find((w) => w.widget_type === mod);
        if (nextVal) {
          const size = DEFAULT_WIDGET_SIZES[mod] ?? { w: 256, h: 180 };
          const others: GridRect[] = [
            ...liveWidgets
              .filter((w) => w.is_visible && w.widget_type !== mod)
              .map((w) => ({ x: w.pos_x, y: w.pos_y, w: w.width, h: w.height })),
            ...liveNotes
              .filter((n) => n.is_pinned_to_wallpaper)
              .map((n) => ({ x: n.pos_x, y: n.pos_y, w: n.width, h: n.height })),
          ];
          const spot = findSmartFreeSlot(size, others, vp, 14, [photoSoftZone]);
          const profileId = existing?.profile_id || liveWidgets[0]?.profile_id || '';
          if (profileId) {
            await commands.upsertWidgetInstance({
              id: existing?.id ?? crypto.randomUUID(),
              profile_id: profileId,
              monitor_id: existing?.monitor_id ?? 'primary',
              widget_type: mod,
              pos_x: spot.x,
              pos_y: spot.y,
              width: spot.w,
              height: spot.h,
              z_index: existing?.z_index ?? 20,
              opacity: existing?.opacity ?? 0.95,
              is_locked: existing?.is_locked ?? false,
              is_visible: true,
              config_json: existing?.config_json ?? '{}',
              updated_at: nowSec,
            });
          }
        } else if (existing) {
          await commands.upsertWidgetInstance({ ...existing, is_visible: false, updated_at: nowSec });
        }
      }

      if (mod === 'sticky_notes' && nextVal && !liveNotes.some((n) => n.is_pinned_to_wallpaper)) {
        const first = liveNotes[0];
        const noteObstacles = liveWidgets
          .filter((w) => w.is_visible)
          .map((w) => ({ x: w.pos_x, y: w.pos_y, w: w.width, h: w.height }));
        const spot = findSmartFreeSlot({ w: 236, h: 138 }, noteObstacles, vp, 14, [photoSoftZone]);
        await commands.upsertNote({
          id: first?.id ?? null,
          title: first?.title ?? 'Catatan Cepat',
          content_md: first?.content_md ?? 'Tulis ide atau pengingat di sini...',
          note_type: first?.note_type ?? 'sticky',
          paper_style: first?.paper_style ?? 'pastel_yellow',
          is_pinned: true,
          pos_x: spot.x,
          pos_y: spot.y,
          width: spot.w,
          height: spot.h,
          rotation_deg: -1,
        });
      }

      await refreshBootstrap();
      showToast(nextVal ? 'Ditampilkan di desktop wallpaper' : 'Disembunyikan dari desktop wallpaper');
    } finally {
      setTogglingKey(null);
    }
  };

  const requestRelayout = () => {
    localStorage.removeItem('novadesk_fit_v42_applied');
    localStorage.setItem('novadesk_relayout_request', String(Date.now()));
    showToast('Meminta wallpaper merapikan layout default...');
  };

  const enableAllMain = async () => {
    if (togglingKey) return;
    setTogglingKey('__batch__');
    try {
      const bootRes = await commands.getBootstrapState();
      const liveWidgets = bootRes.status === 'ok' ? bootRes.data.widgets : widgets;
      const liveNotes = bootRes.status === 'ok' ? bootRes.data.notes : notes;
      const liveWorkArea = bootRes.status === 'ok' ? bootRes.data.work_area : workArea;
      const vp = getWallpaperLogicalViewport(liveWorkArea);
      const photoSoftZone: GridRect = {
        x: vp.width * 0.3,
        y: vp.height * 0.5,
        w: vp.width * 0.4,
        h: vp.height * 0.36,
      };
      const occupied: GridRect[] = [
        ...liveWidgets
          .filter((w) => w.is_visible)
          .map((w) => ({ x: w.pos_x, y: w.pos_y, w: w.width, h: w.height })),
        ...liveNotes
          .filter((n) => n.is_pinned_to_wallpaper)
          .map((n) => ({ x: n.pos_x, y: n.pos_y, w: n.width, h: n.height })),
      ];
      const nextWp = { ...settings.visibility.wallpaper };
      const nowSec = Math.floor(Date.now() / 1000);
      const profileId = liveWidgets[0]?.profile_id || '';

      for (const mod of MAIN_CARD_KEYS) {
        nextWp[mod] = true;
        if (WIDGET_BACKED_KEYS.has(mod)) {
          const existing = liveWidgets.find((w) => w.widget_type === mod);
          if (!existing?.is_visible && profileId) {
            const size = DEFAULT_WIDGET_SIZES[mod] ?? { w: 256, h: 180 };
            const spot = findSmartFreeSlot(size, occupied, vp, 14, [photoSoftZone]);
            occupied.push(spot);
            await commands.upsertWidgetInstance({
              id: existing?.id ?? crypto.randomUUID(),
              profile_id: profileId,
              monitor_id: existing?.monitor_id ?? 'primary',
              widget_type: mod,
              pos_x: spot.x,
              pos_y: spot.y,
              width: spot.w,
              height: spot.h,
              z_index: existing?.z_index ?? 15,
              opacity: existing?.opacity ?? 0.95,
              is_locked: existing?.is_locked ?? false,
              is_visible: true,
              config_json: existing?.config_json ?? '{}',
              updated_at: nowSec,
            });
          }
        }
      }
      await updateSettings({
        ...settings,
        visibility: { ...settings.visibility, wallpaper: nextWp },
      });
      await refreshBootstrap();
      showToast('Semua kartu utama diaktifkan tanpa tumpang tindih');
    } finally {
      setTogglingKey(null);
    }
  };

  const handleToggleOsIcons = async () => {
    const nextVisible = osIconsHidden;
    const res = await commands.setWindowsDesktopIconsVisible(nextVisible);
    if (res.status === 'ok') {
      setOsIconsHidden(!res.data);
      await refreshBootstrap();
      showToast(res.data ? 'Ikon desktop Windows ditampilkan' : 'Mode desktop bersih aktif (ikon Windows disembunyikan)');
    }
  };

  const applyMinimalistPreset = () => {
    updateSettings({
      ...settings,
      visibility: {
        ...settings.visibility,
        overlay: {
          ...settings.visibility.overlay,
          companion: true,
          pomodoro: true,
          wellness: false,
          todo: false,
          clock: false,
          habits: false,
          system_monitor: false,
          countdown: false,
          daily_intention: false,
          sticky_notes: false,
          sound_mixer: false,
          media_controls: false,
          habit_plants: false,
          quote: false,
          fokus_fm: false,
          daily_progress: false,
          calendar_agenda: false,
          poster_quote: false,
          sticky_spawner: false,
          photo_wall: false,
          stickers: false,
          greeting_pill: false,
          app_folders: false,
        },
      },
    });
  };

  const handleExportVault = async () => {
    if (vaultPass.length < 4) {
      setBackupMsg('Please enter a passphrase of at least 4 characters.');
      return;
    }
    const path = await saveDialog({
      defaultPath: 'mochidesk-backup.mochi-vault',
      filters: [{ name: 'MochiDesk Encrypted Vault', extensions: ['mochi-vault'] }],
    });
    if (path) {
      const res = await commands.exportVaultFile(path, vaultPass);
      setBackupMsg(res.status === 'ok' ? `Encrypted vault saved: ${res.data}` : res.error.message);
    }
  };

  const handleImportVault = async () => {
    if (vaultPass.length < 4) {
      setBackupMsg('Enter the vault passphrase before restoring.');
      return;
    }
    const path = await openDialog({
      multiple: false,
      filters: [{ name: 'MochiDesk Encrypted Vault', extensions: ['mochi-vault'] }],
    });
    if (typeof path === 'string') {
      const res = await commands.importVaultFile(path, vaultPass);
      setBackupMsg(
        res.status === 'ok'
          ? `Decrypted verified SQLite snapshot to ${res.data}`
          : res.error.message,
      );
    }
  };

  const handleExportJson = async () => {
    const path = await saveDialog({
      defaultPath: 'mochidesk-export.json',
      filters: [{ name: 'JSON', extensions: ['json'] }],
    });
    if (path) {
      await commands.exportJsonBundle(path);
      setBackupMsg(`Exported JSON bundle to ${path}`);
    }
  };

  const allCardItems = CARD_GROUPS.flatMap((g) => g.items);
  const activeCount = allCardItems.filter((i) => isModuleOnDesktop(i.key)).length;
  const hiddenCount = allCardItems.length - activeCount;

  return (
    <div className="flex flex-col gap-5">
      {/* Tab bar: alur pengaturan yang jelas & kontras */}
      <div className="flex items-center gap-1.5 flex-wrap p-1.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-interactive)]/80 w-fit">
        {([
          { id: 'kartu', label: '1. Kartu Desktop' },
          { id: 'overlay', label: '2. Overlay & Tampilan' },
          { id: 'fokus', label: '3. Fokus & Performa' },
          { id: 'backup', label: '4. Backup & Pintasan' },
        ] as const).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-all ${
              tab === t.id
                ? 'bg-[var(--accent-primary)] text-white shadow-sm'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-widget)]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      {toast && (
        <div className="px-3 py-2 rounded-xl border border-[var(--accent-primary)]/40 bg-[var(--accent-primary)]/12 text-xs font-bold text-[var(--accent-primary)]">
          {toast}
        </div>
      )}

      {tab === 'kartu' && (
        <div className="flex flex-col gap-4">
          <div className="mochi-widget-surface p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div>
                <div className="text-sm font-bold">Pilih kartu yang tampil di desktop wallpaper</div>
                <div className="text-xs text-[var(--text-secondary)]">
                  Klik tombol <strong>Tampilkan</strong> atau <strong>Sembunyikan</strong> — kartu baru otomatis ditempatkan di ruang kosong tanpa tumpang tindih.
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={Boolean(togglingKey)}
                  onClick={() => void enableAllMain()}
                  className="px-3.5 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-widget)] hover:border-[var(--accent-primary)] text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs transition-all"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[var(--accent-primary)]" /> Aktifkan Semua Utama
                </button>
                <button
                  type="button"
                  onClick={requestRelayout}
                  className="px-3.5 py-1.5 rounded-xl bg-[var(--accent-primary)] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs hover:brightness-110 transition-all"
                >
                  <Wand2 className="w-3.5 h-3.5" /> Rapikan Layout Default
                </button>
              </div>
            </div>

            {/* Filter pills + search */}
            <div className="flex items-center justify-between flex-wrap gap-2 pt-2 border-t border-[var(--border-subtle)]/70">
              <div className="flex items-center gap-1.5 flex-wrap">
                {([
                  { id: 'all', label: `Semua (${allCardItems.length})` },
                  { id: 'active', label: `Aktif (${activeCount})` },
                  { id: 'hidden', label: `Tersembunyi (${hiddenCount})` },
                ] as const).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setCardFilter(f.id)}
                    className={`px-3 py-1 rounded-full text-[11px] font-bold border cursor-pointer transition-all ${
                      cardFilter === f.id
                        ? 'bg-[var(--accent-primary)] text-white border-[var(--accent-primary)]'
                        : 'border-[var(--border-subtle)] bg-[var(--surface-widget)] text-[var(--text-secondary)] hover:border-[var(--text-muted)]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <div className="relative min-w-[210px]">
                <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  value={cardSearch}
                  onChange={(e) => setCardSearch(e.target.value)}
                  placeholder="Cari kartu atau widget..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-interactive)] text-xs outline-none focus:border-[var(--accent-primary)]"
                />
              </div>
            </div>
          </div>

          {CARD_GROUPS.map((group) => {
            const q = cardSearch.trim().toLowerCase();
            const filteredItems = group.items.filter((item) => {
              const on = isModuleOnDesktop(item.key);
              if (cardFilter === 'active' && !on) return false;
              if (cardFilter === 'hidden' && on) return false;
              if (q && !item.label.toLowerCase().includes(q) && !item.desc.toLowerCase().includes(q)) {
                return false;
              }
              return true;
            });
            if (filteredItems.length === 0) return null;
            return (
              <div key={group.title} className="mochi-widget-surface p-4 flex flex-col gap-3">
                <div className="text-sm font-bold flex items-center gap-2">
                  <LayoutGrid className="w-4 h-4 text-[var(--accent-primary)]" />
                  {group.title}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {filteredItems.map((item) => (
                    <ModuleToggleCard
                      key={item.key}
                      label={item.label}
                      desc={item.desc}
                      on={isModuleOnDesktop(item.key)}
                      busy={togglingKey === item.key || togglingKey === '__batch__'}
                      onToggle={() => void handleToggleWallpaperModule(item.key)}
                    />
                  ))}
                </div>
              </div>
            );
          })}

          <details className="mochi-widget-surface p-4">
            <summary className="text-xs font-bold cursor-pointer">
              Lanjutan: matriks lengkap Desktop vs Always-On-Top Overlay
            </summary>
            <div className="pt-3">
              <button
                type="button"
                onClick={applyMinimalistPreset}
                className="mb-2 px-3 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-widget)] hover:border-[var(--accent-primary)] text-xs font-bold cursor-pointer"
              >
                Preset Overlay Minimal (Pet + Timer saja)
              </button>
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] text-left text-[var(--text-secondary)]">
                    <th className="py-2 pr-3">Modul</th>
                    <th className="py-2 px-4 text-center">Desktop Wallpaper</th>
                    <th className="py-2 px-4 text-center">Overlay</th>
                  </tr>
                </thead>
                <tbody>
                  {VISIBILITY_MODULES.map((m) => (
                    <tr key={m.key} className="border-b border-[var(--border-subtle)]/40">
                      <td className="py-2 pr-3">
                        <div className="font-semibold">{m.label}</div>
                      </td>
                      <td className="py-2 px-4 text-center">
                        <input
                          type="checkbox"
                          checked={isModuleOnDesktop(m.key)}
                          onChange={() => void handleToggleWallpaperModule(m.key)}
                          className="w-4 h-4 accent-[var(--accent-primary)] cursor-pointer"
                        />
                      </td>
                      <td className="py-2 px-4 text-center">
                        <input
                          type="checkbox"
                          checked={settings.visibility.overlay[m.key]}
                          onChange={() => toggleVis('overlay', m.key)}
                          className="w-4 h-4 accent-[var(--accent-secondary)] cursor-pointer"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </div>
      )}

      {tab === 'overlay' && (
      <div className="flex flex-col gap-4">
      {/* 0. Clean Windows Desktop Icons Toggle Card */}
      <div className="mochi-widget-surface p-4 flex items-center justify-between flex-wrap gap-3">
        <div>
          <div className="text-sm font-bold flex items-center gap-1.5">
            <Monitor className="w-4 h-4 text-[var(--accent-secondary)]" /> Ikon Bawaan Desktop Windows
          </div>
          <div className="text-xs text-[var(--text-secondary)]">
            Sembunyikan ikon asli Windows secara non-destruktif agar wallpaper NovaWalldesk tetap bersih (pulih otomatis saat aplikasi ditutup).
          </div>
        </div>
        <button
          type="button"
          onClick={() => void handleToggleOsIcons()}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
            osIconsHidden
              ? 'border border-[var(--border-subtle)] bg-[var(--surface-widget)] text-[var(--text-primary)] hover:border-[var(--accent-primary)] shadow-xs'
              : 'bg-[var(--accent-primary)] text-white shadow-xs hover:brightness-110'
          }`}
        >
          {osIconsHidden ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
          {osIconsHidden ? 'Tampilkan Ikon Windows' : 'Sembunyikan Ikon Windows'}
        </button>
      </div>
      {/* 1. Always-On-Top Non-Blocking Overlay Controls */}
      <div className="mochi-widget-surface p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <div className="text-sm font-bold flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[var(--accent-primary)]" /> Always-On-Top Non-Blocking Overlay
            </div>
            <div className="text-xs text-[var(--text-secondary)]">
              Animals &amp; mini HUD float above active apps without stealing focus or blocking mouse clicks.
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
            <input
              type="checkbox"
              checked={settings.overlay.enabled}
              onChange={(e) =>
                updateSettings({
                  ...settings,
                  overlay: { ...settings.overlay, enabled: e.target.checked },
                })
              }
            />
            Overlay Enabled (Ctrl+Shift+O)
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="text-[11px] font-bold text-[var(--text-secondary)]">Click-Through Behavior</label>
            <select
              value={settings.overlay.click_mode}
              onChange={(e) =>
                updateSettings({
                  ...settings,
                  overlay: { ...settings.overlay, click_mode: e.target.value },
                })
              }
              className="w-full mt-1 px-2.5 py-1.5 rounded-xl bg-[var(--surface-interactive)] text-xs outline-none"
            >
              <option value="smart_hover">Smart Hover (Click pets/pills, pass-through elsewhere)</option>
              <option value="full_ghost">Full Ghost (100% click-through; hold Alt to interact)</option>
              <option value="auto_dodge">Auto-Dodge &amp; Fade (HUD fades on hover, clicks pass through)</option>
            </select>
          </div>

          <div>
            <label className="text-[11px] font-bold text-[var(--text-secondary)]">Companion Placement Zone</label>
            <select
              value={settings.overlay.placement}
              onChange={(e) =>
                updateSettings({
                  ...settings,
                  overlay: { ...settings.overlay, placement: e.target.value },
                })
              }
              className="w-full mt-1 px-2.5 py-1.5 rounded-xl bg-[var(--surface-interactive)] text-xs outline-none"
            >
              <option value="taskbar_ledge">Bottom Taskbar Ledge (Recommended)</option>
              <option value="corners">Bottom-Right Corner</option>
              <option value="edges">Right Screen Edge</option>
              <option value="free_roam">Bottom-Left Ledge</option>
            </select>
          </div>

          <div>
            <label className="text-[11px] font-bold text-[var(--text-secondary)]">
              Overlay Opacity ({Math.round(settings.overlay.opacity * 100)}%) &amp; Scale ({settings.overlay.scale.toFixed(2)}x)
            </label>
            <div className="flex gap-2 mt-2">
              <input
                type="range"
                min={0.25}
                max={1.0}
                step={0.05}
                value={settings.overlay.opacity}
                onChange={(e) =>
                  updateSettings({
                    ...settings,
                    overlay: { ...settings.overlay, opacity: parseFloat(e.target.value) },
                  })
                }
                className="flex-1 accent-[var(--accent-primary)]"
              />
              <input
                type="range"
                min={0.7}
                max={1.4}
                step={0.05}
                value={settings.overlay.scale}
                onChange={(e) =>
                  updateSettings({
                    ...settings,
                    overlay: { ...settings.overlay, scale: parseFloat(e.target.value) },
                  })
                }
                className="flex-1 accent-[var(--accent-secondary)]"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-4 text-xs pt-1">
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.overlay.hide_on_fullscreen}
              onChange={(e) =>
                updateSettings({
                  ...settings,
                  overlay: { ...settings.overlay, hide_on_fullscreen: e.target.checked },
                })
              }
            />
            Auto-hide during fullscreen games &amp; videos
          </label>
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.overlay.auto_fade_on_hover}
              onChange={(e) =>
                updateSettings({
                  ...settings,
                  overlay: { ...settings.overlay, auto_fade_on_hover: e.target.checked },
                })
              }
            />
            Auto-fade HUD pills in Auto-Dodge mode
          </label>
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.overlay.show_speech_bubbles}
              onChange={(e) =>
                updateSettings({
                  ...settings,
                  overlay: { ...settings.overlay, show_speech_bubbles: e.target.checked },
                })
              }
            />
            Show companion speech bubbles
          </label>
        </div>
      </div>

      {/* 3. Wallpaper Layer, Multi-Monitor & Display */}
      <div className="mochi-widget-surface p-4 flex flex-col gap-3">
          <div className="text-sm font-bold flex items-center gap-1.5">
            <Palette className="w-4 h-4 text-[var(--accent-primary)]" /> Desktop Wallpaper Layer &amp; Display
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div>
              <label className="text-[11px] text-[var(--text-secondary)]">Attachment Mode</label>
              <select
                value={settings.wallpaper.layer_mode}
                onChange={(e) =>
                  updateSettings({
                    ...settings,
                    wallpaper: { ...settings.wallpaper, layer_mode: e.target.value },
                  })
                }
                className="w-full mt-1 px-2 py-1.5 rounded-xl bg-[var(--surface-interactive)] outline-none"
              >
                <option value="desktop_layer">Behind Desktop Icons (WorkerW)</option>
                <option value="bottom_window">Bottom-Most Window Fallback</option>
                <option value="paused">Paused / Hidden</option>
              </select>
            </div>

            <div>
              <label className="text-[11px] text-[var(--text-secondary)]">Target Monitor ({monitors.length})</label>
              <select
                value={settings.wallpaper.selected_monitor_id}
                onChange={(e) =>
                  updateSettings({
                    ...settings,
                    wallpaper: { ...settings.wallpaper, selected_monitor_id: e.target.value },
                  })
                }
                className="w-full mt-1 px-2 py-1.5 rounded-xl bg-[var(--surface-interactive)] outline-none"
              >
                {monitors.map((mon) => (
                  <option key={mon.id} value={mon.id}>
                    {mon.id} ({mon.width}x{mon.height})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 text-xs">
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.wallpaper.parallax_enabled}
                onChange={(e) =>
                  updateSettings({
                    ...settings,
                    wallpaper: { ...settings.wallpaper, parallax_enabled: e.target.checked },
                  })
                }
              />
              Cursor Parallax
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.wallpaper.widget_blur}
                onChange={(e) =>
                  updateSettings({
                    ...settings,
                    wallpaper: { ...settings.wallpaper, widget_blur: e.target.checked },
                  })
                }
              />
              Frosted Blur
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.wallpaper.dim_during_focus}
                onChange={(e) =>
                  updateSettings({
                    ...settings,
                    wallpaper: { ...settings.wallpaper, dim_during_focus: e.target.checked },
                  })
                }
              />
              Dim Secondary Widgets During Focus
            </label>
          </div>

          <div className="pt-2 border-t border-[var(--border-subtle)] grid grid-cols-2 gap-2 text-xs">
            <div>
              <label className="text-[11px] text-[var(--text-secondary)]">UI Skin Pack</label>
              <select
                value={settings.wallpaper.ui_skin_pack}
                onChange={(e) =>
                  updateSettings({
                    ...settings,
                    wallpaper: { ...settings.wallpaper, ui_skin_pack: e.target.value },
                  })
                }
                className="w-full mt-1 px-2 py-1.5 rounded-xl bg-[var(--surface-interactive)] outline-none"
              >
                <option value="auto">Auto by Theme</option>
                <option value="corkboard-denim-craft">Corkboard &amp; Denim Craft</option>
                <option value="festive-christmas-cork">Festive Christmas Cork</option>
                <option value="minimal-hitam-crt">Minimal Hitam CRT Dark</option>
                <option value="retro-pop-stationery">Retro Pop Stationery</option>
                <option value="coquette-scrapbook">Coquette Scrapbook</option>
                <option value="bauhaus-grid">Bauhaus Bold Grid</option>
                <option value="dark-forest-study">Dark Forest Study</option>
                <option value="mochi-glass">Mochi Glass Classic</option>
              </select>
            </div>
            <div>
              <label className="text-[11px] text-[var(--text-secondary)]">
                Desktop Icon Safe-Zone ({profile?.icon_safe_margin_px ?? 116}px)
              </label>
              <select
                value={profile?.icon_safe_zone ?? 'left'}
                onChange={async (e) => {
                  await commands.updateV2Personalization({
                    display_name: null,
                    poster_quote: null,
                    poster_quote_line_2: null,
                    poster_image_path: null,
                    icon_safe_zone: e.target.value,
                    icon_safe_margin_px: null,
                    animations_enabled: null,
                    onboarding_completed: null,
                    show_greeting_pill: null,
                  });
                  await refreshBootstrap();
                }}
                className="w-full mt-1 px-2 py-1.5 rounded-xl bg-[var(--surface-interactive)] outline-none"
              >
                <option value="left">Rata Kiri (Icons on Left)</option>
                <option value="right">Rata Kanan (Icons on Right)</option>
                <option value="none">Bebas (Full Screen)</option>
              </select>
            </div>
          </div>
        </div>
      </div>
      )}

      {tab === 'fokus' && (
      <div className="flex flex-col gap-4">
        {/* Pop-up & Pengingat Otomatis (Auto-Dismiss) */}
        <div className="mochi-widget-surface p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <div className="text-sm font-bold">Pop-up &amp; Pengingat Otomatis (Auto-Dismiss)</div>
              <div className="text-[11px] text-[var(--text-secondary)]">
                Hidrasi, Postur Stretch, Mata 20-20-20, Agenda &amp; Perisai Fokus hilang otomatis sesuai durasi.
              </div>
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => triggerWellnessPreview('water')}
                className="px-2.5 py-1 rounded-xl bg-sky-500/15 border border-sky-500/35 text-sky-600 dark:text-sky-300 text-[11px] font-bold flex items-center gap-1 cursor-pointer hover:bg-sky-500 hover:text-white transition-colors"
              >
                <Droplets className="w-3 h-3" /> Tes Hidrasi
              </button>
              <button
                type="button"
                onClick={() => triggerWellnessPreview('stretch')}
                className="px-2.5 py-1 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-600 dark:text-emerald-300 text-[11px] font-bold flex items-center gap-1 cursor-pointer hover:bg-emerald-500 hover:text-white transition-colors"
              >
                <Activity className="w-3 h-3" /> Tes Postur
              </button>
              <button
                type="button"
                onClick={() => triggerWellnessPreview('eye_care')}
                className="px-2.5 py-1 rounded-xl bg-cyan-500/15 border border-cyan-500/35 text-cyan-600 dark:text-cyan-300 text-[11px] font-bold flex items-center gap-1 cursor-pointer hover:bg-cyan-500 hover:text-white transition-colors"
              >
                <Eye className="w-3 h-3" /> Tes Mata
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="flex flex-col gap-1.5">
              <span className="font-bold text-[11px] text-[var(--text-secondary)]">
                Durasi Tutup Otomatis
              </span>
              <div className="flex items-center gap-1.5">
                {[5, 9, 15, 25].map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => savePopupPrefs({ autoDismissSec: sec })}
                    className={`px-3 py-1.5 rounded-xl font-bold tabular-nums cursor-pointer border transition-colors ${
                      popupPrefs.autoDismissSec === sec
                        ? 'bg-[var(--accent-primary)] border-[var(--accent-primary)] text-white'
                        : 'bg-[var(--surface-interactive)] border-[var(--border-subtle)] text-[var(--text-primary)]'
                    }`}
                  >
                    {sec}d
                  </button>
                ))}
              </div>
            </div>

            <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-[var(--surface-interactive)]/65 border border-[var(--border-subtle)] cursor-pointer self-end">
              <input
                type="checkbox"
                checked={popupPrefs.pauseOnHover}
                onChange={(e) => savePopupPrefs({ pauseOnHover: e.target.checked })}
              />
              <div>
                <div className="text-xs font-bold">Jeda saat kursor diarahkan ke pop-up</div>
                <div className="text-[10.5px] text-[var(--text-secondary)]">
                  Lanjut menutup otomatis begitu kursor menjauh
                </div>
              </div>
            </label>
          </div>

          <div className="flex flex-col gap-1.5 text-xs">
            <span className="font-bold text-[11px] text-[var(--text-secondary)]">
              Mode Tampilan Pop-up
            </span>
            <div className="inline-flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'pet_bubble', label: 'Lewat Kucing Saja' },
                  { id: 'card', label: 'Kartu Sudut' },
                  { id: 'both', label: 'Keduanya' },
                ] as { id: PopupDeliveryMode; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => savePopupPrefs({ deliveryMode: opt.id })}
                  className={`px-3 py-1.5 rounded-xl font-bold cursor-pointer border transition-colors ${
                    popupPrefs.deliveryMode === opt.id
                      ? 'bg-[var(--accent-primary)] border-[var(--accent-primary)] text-white'
                      : 'bg-[var(--surface-interactive)] border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--accent-primary)]/45'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <span className="text-[10.5px] text-[var(--text-secondary)]">
              Jika hewan desktop dinonaktifkan, pengingat otomatis memakai kartu sudut agar tidak terlewat.
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-[var(--border-subtle)] text-xs">
            <label className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[var(--surface-interactive)]/50 cursor-pointer">
              <span className="font-bold flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={settings.wellness.water_reminder_enabled}
                  onChange={(e) =>
                    void updateSettings({
                      ...settings,
                      wellness: { ...settings.wellness, water_reminder_enabled: e.target.checked },
                    })
                  }
                />
                Hidrasi
              </span>
              <span className="text-[10.5px] text-[var(--text-muted)] tabular-nums">
                {settings.wellness.water_interval_minutes}m
              </span>
            </label>

            <label className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[var(--surface-interactive)]/50 cursor-pointer">
              <span className="font-bold flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={settings.wellness.stretch_reminder_enabled}
                  onChange={(e) =>
                    void updateSettings({
                      ...settings,
                      wellness: { ...settings.wellness, stretch_reminder_enabled: e.target.checked },
                    })
                  }
                />
                Postur Stretch
              </span>
              <span className="text-[10.5px] text-[var(--text-muted)] tabular-nums">
                {settings.wellness.stretch_interval_minutes}m
              </span>
            </label>

            <label className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[var(--surface-interactive)]/50 cursor-pointer">
              <span className="font-bold flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={settings.wellness.eye_care_20_20_20}
                  onChange={(e) =>
                    void updateSettings({
                      ...settings,
                      wellness: { ...settings.wellness, eye_care_20_20_20: e.target.checked },
                    })
                  }
                />
                Mata 20-20-20
              </span>
              <span className="text-[10.5px] text-[var(--text-muted)] tabular-nums">20m</span>
            </label>
          </div>
        </div>

        <div className="mochi-widget-surface p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="text-sm font-bold">Mode Hemat Baterai (Windows EcoQoS)</div>
            <span className="text-[11px] font-semibold text-emerald-500">
              {useMochiStore.getState().powerEcoSettings?.eco_profile === 'ultra_battery'
                ? '🔋 Statis 0 FPS'
                : useMochiStore.getState().powerEcoSettings?.eco_profile === 'performance'
                ? '⚡ Performa Penuh'
                : '🌿 Otomatis Cerdas (E-Core)'}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
            {(
              [
                {
                  id: 'performance',
                  title: '⚡ Performa (30–60 FPS)',
                  desc: 'Animasi mulus penuh saat tersambung listrik',
                },
                {
                  id: 'smart_auto',
                  title: '🌿 Otomatis (EcoQoS)',
                  desc: 'Pin ke E-Core saat baterai & matikan blur berat',
                },
                {
                  id: 'ultra_battery',
                  title: '🔋 Ultra Hemat (0 FPS)',
                  desc: 'Wallpaper statis tanpa loop partikel (daya terendah)',
                },
              ] as const
            ).map((opt) => {
              const cur = useMochiStore.getState().powerEcoSettings?.eco_profile ?? 'smart_auto';
              const active = cur === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={async () => {
                    await commands.updatePowerEcoSettings({
                      eco_profile: opt.id,
                      enable_windows_eco_qos: opt.id !== 'performance',
                      ac_max_fps: opt.id === 'performance' ? 60 : 30,
                      battery_max_fps: opt.id === 'ultra_battery' ? 0 : 20,
                      battery_static_threshold_pct: null,
                      disable_blur_on_battery: opt.id !== 'performance',
                      pause_on_window_occluded: true,
                      pause_on_fullscreen_app: true,
                      suspend_idle_audio_sec: null,
                    });
                    await refreshBootstrap();
                  }}
                  className={`p-2.5 rounded-xl border text-left cursor-pointer transition-all ${
                    active
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/12 ring-1 ring-[var(--accent-primary)]'
                      : 'border-[var(--border-subtle)] bg-[var(--surface-interactive)]/60 hover:bg-[var(--surface-interactive)]'
                  }`}
                >
                  <div className="font-bold">{opt.title}</div>
                  <div className="text-[10.5px] text-[var(--text-secondary)] mt-0.5">{opt.desc}</div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mochi-widget-surface p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="text-sm font-bold">Fisika Drag &amp; Efek Suara Taktil (NovaDragPhysics v7.0)</div>
            <button
              type="button"
              onClick={() => void commands.playDragSfx('peg_lock_metal')}
              className="px-2.5 py-1 rounded-xl bg-[var(--accent-primary)]/15 text-[var(--accent-primary)] text-[11px] font-bold cursor-pointer hover:bg-[var(--accent-primary)] hover:text-white transition-colors"
            >
              ▶ Tes Suara Tema Aktif
            </button>
          </div>

          <div className="grid grid-cols-4 gap-2 text-xs">
            {(
              [
                { id: 'off', label: 'Mati' },
                { id: 'subtle', label: 'Halus' },
                { id: 'normal', label: 'Normal' },
                { id: 'expressive', label: 'Ekspresif' },
              ] as const
            ).map((lvl) => {
              const cur = useMochiStore.getState().dragPhysicsPrefs?.drag_physics_intensity ?? 'normal';
              const active = cur === lvl.id;
              return (
                <button
                  key={lvl.id}
                  type="button"
                  onClick={async () => {
                    await commands.updateDragPhysicsPrefs({
                      drag_physics_sfx_enabled: null,
                      drag_physics_intensity: lvl.id,
                      desk_lamp_ambient_sync: null,
                    });
                    await refreshBootstrap();
                  }}
                  className={`py-2 px-2.5 rounded-xl font-bold border cursor-pointer transition-all ${
                    active
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                      : 'border-[var(--border-subtle)] bg-[var(--surface-interactive)]'
                  }`}
                >
                  {lvl.label}
                </button>
              );
            })}
          </div>

          <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={useMochiStore.getState().dragPhysicsPrefs?.drag_physics_sfx_enabled !== false}
              onChange={async (e) => {
                await commands.updateDragPhysicsPrefs({
                  drag_physics_sfx_enabled: e.target.checked,
                  drag_physics_intensity: null,
                  desk_lamp_ambient_sync: null,
                });
                await refreshBootstrap();
              }}
            />
            Aktifkan efek suara fisika drag (Peg Snap, Meja Kayu, Gelembung, Flanel)
          </label>
        </div>

        <div className="mochi-widget-surface p-4 flex flex-col gap-3">
          <div className="text-sm font-bold">Performance Guardian, Timer &amp; Accessibility</div>
          <div className="grid grid-cols-3 gap-2 text-xs">
            <div>
              <label className="text-[11px] text-[var(--text-secondary)]">FPS Cap</label>
              <select
                value={settings.performance.fps_cap}
                onChange={(e) =>
                  updateSettings({
                    ...settings,
                    performance: { ...settings.performance, fps_cap: Number(e.target.value) },
                  })
                }
                className="w-full mt-1 px-2 py-1.5 rounded-xl bg-[var(--surface-interactive)] outline-none"
              >
                <option value={60}>60 FPS (High)</option>
                <option value={30}>30 FPS (Balanced)</option>
                <option value={15}>15 FPS (Eco)</option>
              </select>
            </div>
            <div>
              <label className="text-[11px] text-[var(--text-secondary)]">Focus (min)</label>
              <input
                type="number"
                min={1}
                max={120}
                value={settings.pomodoro.work_minutes}
                onChange={(e) =>
                  updateSettings({
                    ...settings,
                    pomodoro: { ...settings.pomodoro, work_minutes: Number(e.target.value) },
                  })
                }
                className="w-full mt-1 px-2 py-1.5 rounded-xl bg-[var(--surface-interactive)] tabular-nums outline-none"
              />
            </div>
            <div>
              <label className="text-[11px] text-[var(--text-secondary)]">Break (min)</label>
              <input
                type="number"
                min={1}
                max={60}
                value={settings.pomodoro.short_break_minutes}
                onChange={(e) =>
                  updateSettings({
                    ...settings,
                    pomodoro: { ...settings.pomodoro, short_break_minutes: Number(e.target.value) },
                  })
                }
                className="w-full mt-1 px-2 py-1.5 rounded-xl bg-[var(--surface-interactive)] tabular-nums outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-3 text-xs">
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.performance.pause_on_fullscreen}
                onChange={(e) =>
                  updateSettings({
                    ...settings,
                    performance: { ...settings.performance, pause_on_fullscreen: e.target.checked },
                  })
                }
              />
              Auto-Pause on Fullscreen
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.accessibility.calm_mode}
                onChange={(e) =>
                  updateSettings({
                    ...settings,
                    accessibility: { ...settings.accessibility, calm_mode: e.target.checked },
                  })
                }
              />
              Calm Mode (Reduced Motion)
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.accessibility.high_contrast_scrim}
                onChange={(e) =>
                  updateSettings({
                    ...settings,
                    accessibility: { ...settings.accessibility, high_contrast_scrim: e.target.checked },
                  })
                }
              />
              High-Contrast Scrim
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.accessibility.autostart_with_os}
                onChange={(e) =>
                  updateSettings({
                    ...settings,
                    accessibility: { ...settings.accessibility, autostart_with_os: e.target.checked },
                  })
                }
              />
              Launch at Login
            </label>
          </div>
        </div>
      {/* 4. Gentle Distraction Shield & Watchlist */}
      <div className="mochi-widget-surface p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="text-sm font-bold flex items-center gap-1.5">
            <Shield className="w-4 h-4 text-[var(--accent-primary)]" /> Gentle Distraction Shield &amp; Local Watchlist
          </div>
          <div className="flex gap-4 text-xs">
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.focus_guard.distraction_shield_enabled}
                onChange={(e) =>
                  updateSettings({
                    ...settings,
                    focus_guard: { ...settings.focus_guard, distraction_shield_enabled: e.target.checked },
                  })
                }
              />
              Enable Shield During Pomodoro
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.focus_guard.activity_tracker_opt_in}
                onChange={(e) =>
                  updateSettings({
                    ...settings,
                    focus_guard: { ...settings.focus_guard, activity_tracker_opt_in: e.target.checked },
                  })
                }
              />
              Opt-In Local Activity Tracker
            </label>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            value={newRuleType}
            onChange={(e) => setNewRuleType(e.target.value)}
            className="px-2.5 py-1.5 rounded-xl bg-[var(--surface-interactive)] text-xs outline-none"
          >
            <option value="window_title_contains">Window Title Contains</option>
            <option value="process_name">Process Name</option>
          </select>
          <input
            value={newRulePattern}
            onChange={(e) => setNewRulePattern(e.target.value)}
            placeholder="e.g. YouTube, discord.exe, steam.exe"
            className="flex-1 min-w-[180px] px-3 py-1.5 rounded-xl bg-[var(--surface-interactive)] text-xs outline-none"
          />
          <select
            value={newRuleMode}
            onChange={(e) => setNewRuleMode(e.target.value)}
            className="px-2.5 py-1.5 rounded-xl bg-[var(--surface-interactive)] text-xs outline-none"
          >
            <option value="gentle">Gentle Mascot Nudge</option>
            <option value="strict">Strict Hold-to-Bypass</option>
          </select>
          <button
            type="button"
            onClick={async () => {
              if (!newRulePattern.trim()) return;
              await commands.saveDistractionRule({
                id: '',
                match_type: newRuleType,
                pattern: newRulePattern.trim(),
                category: 'distracting',
                nudge_mode: newRuleMode,
                grace_period_sec: 15,
                is_enabled: true,
              });
              setNewRulePattern('');
            }}
            className="px-3.5 py-1.5 rounded-xl bg-[var(--accent-primary)] text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add Rule
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {distractionRules.map((r) => (
            <div
              key={r.id}
              className="px-3 py-1 rounded-full bg-[var(--surface-interactive)] text-xs flex items-center gap-2"
            >
              <span className="font-semibold">{r.pattern}</span>
              <span className="text-[10px] text-[var(--text-muted)]">({r.nudge_mode})</span>
              <button
                type="button"
                onClick={() => commands.deleteDistractionRule(r.id)}
                className="text-[var(--status-danger)] cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      </div>

      </div>
      )}

      {tab === 'backup' && (
      <>
      {/* 5. Encrypted .mochi-vault Backup & Global Shortcuts */}
      <div className="mochi-widget-surface p-4 flex flex-col gap-3">
        <div className="text-sm font-bold flex items-center gap-1.5">
          <Lock className="w-4 h-4 text-[var(--accent-secondary)]" /> Offline Data Ownership &amp; Encrypted .mochi-vault
        </div>
        <div className="flex flex-wrap gap-2 items-center">
          <input
            type="password"
            value={vaultPass}
            onChange={(e) => setVaultPass(e.target.value)}
            placeholder="Vault encryption passphrase (min 4 chars)..."
            className="flex-1 min-w-[220px] px-3 py-1.5 rounded-xl bg-[var(--surface-interactive)] text-xs outline-none"
          />
          <button type="button" onClick={handleExportVault} className="px-3.5 py-1.5 rounded-xl bg-[var(--accent-secondary)] text-white text-xs font-semibold flex items-center gap-1 cursor-pointer">
            <Download className="w-3.5 h-3.5" /> Export .mochi-vault
          </button>
          <button type="button" onClick={handleImportVault} className="px-3.5 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-widget)] hover:border-[var(--accent-primary)] text-xs font-bold flex items-center gap-1 cursor-pointer shadow-xs">
            <Upload className="w-3.5 h-3.5" /> Decrypt / Restore Vault
          </button>
          <button type="button" onClick={handleExportJson} className="px-3.5 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-widget)] hover:border-[var(--accent-primary)] text-xs font-bold cursor-pointer shadow-xs">
            Export JSON
          </button>
        </div>
        {backupMsg && <div className="text-xs font-semibold text-[var(--accent-primary)]">{backupMsg}</div>}
        <div className="text-[11px] text-[var(--text-secondary)] pt-1">
          <strong>Global Shortcuts:</strong> <code>Ctrl+Shift+K</code> Command Palette · <code>Ctrl+Shift+O</code> Toggle Always-On-Top Overlay · <code>Ctrl+Shift+W</code> Interactive Wallpaper Mode · <code>Ctrl+Shift+P</code> Pause/Resume Pomodoro
        </div>
      </div>
      </>
      )}
    </div>
  );
};

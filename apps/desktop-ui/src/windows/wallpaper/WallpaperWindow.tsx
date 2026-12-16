import React, { useEffect, useMemo, useRef } from 'react';
import { AppWindow, BookOpen, Check, EyeOff, LayoutGrid, Plus, Settings, Sparkles, StickyNote, Wand2 } from 'lucide-react';
import { commands, type HitboxRect, type Note, type WidgetInstance } from '../../bindings';
import { CompanionAvatar, type CompanionMoodState } from '../../companions/CompanionAvatar';
import { RoamingAnimalsLayer } from '../../companions/RoamingAnimalsLayer';
import { RoamingTaskbarPet } from '../../companions/RoamingTaskbarPet';
import { GreetingBubblePill, SeasonalNudgeBadge } from '../../components/craft/CraftHardware';
import { DecorativeStickerLayer } from '../../components/craft/DecorativeStickerLayer';
import {
  applyCleanBentoLayout,
  applyGenreFencesLayout,
  applySkinToDocument,
  computeSafeBoundsJs,
  detectOverlappingWidgets,
} from '../../design-system/applySkin';
import { useMochiStore } from '../../store/useMochiStore';
import { CraftMaterialOverlays } from '../../themes/materials/CraftMaterialOverlays';
import { getThemeDef } from '../../themes/themeCatalog';
import { resolveThemeDesignKit } from '../../themes/themeDesignKits';
import { WallpaperCanvas } from '../../themes/WallpaperCanvas';
import { MochiWidgetContainer } from '../../widgets/MochiWidgetContainer';
import { PhotoWallBoardLayer } from '../../widgets/photo-wall/PhotoWallBoardLayer';
import { renderWidgetContent, StickyNoteCard } from '../../widgets/WallpaperWidgets';

const ALL_WIDGET_TYPES = [
  'app_folders',
  'pomodoro',
  'fokus_fm',
  'daily_progress',
  'calendar_agenda',
  'poster_quote',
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
];

export const WallpaperWindow: React.FC = () => {
  const {
    ready,
    profile,
    inventory,
    settings,
    habits,
    notes,
    widgets,
    pomodoro,
    performanceMode,
    pointerNorm,
    companionMood,
    companionSpeech,
    editLayoutMode,
    interactiveWallpaperMode,
    roamingPet,
    workArea,
    appFolders,
    lastCompletedTaskStamp,
    setEditLayoutMode,
    toggleInteractiveWallpaper,
    setCompanionBubble,
    updateSettings,
    refreshBootstrap,
  } = useMochiStore();

  const overlayRootRef = useRef<HTMLDivElement>(null);
  const autoTidiedRef = useRef(false);

  const equippedItems = useMemo(
    () => inventory.filter((i) => i.is_equipped).map((i) => i.item_key),
    [inventory],
  );

  // Determine effective UI theme palette + skin pack + full design kit
  const themeDef = getThemeDef(settings?.wallpaper.theme_id ?? 'mochi_cat_cafe');
  const designKit = useMemo(() => resolveThemeDesignKit(themeDef), [themeDef]);
  useEffect(() => {
    applySkinToDocument(themeDef, settings, profile?.animations_enabled !== false);
  }, [themeDef, settings, profile?.animations_enabled]);

  // Auto-heal overlapping cards from legacy presets once on startup (zero overlap!)
  useEffect(() => {
    if (!ready || !settings || autoTidiedRef.current || widgets.length === 0) return;
    const visWidgets = widgets.filter((w) => w.is_visible);
    if (detectOverlappingWidgets(visWidgets)) {
      autoTidiedRef.current = true;
      void applyCleanBentoLayout(themeDef, widgets, workArea, false, true).then(() =>
        refreshBootstrap(),
      );
    } else {
      autoTidiedRef.current = true;
    }
  }, [ready, settings, widgets, themeDef, workArea, refreshBootstrap]);

  // Keyboard shortcuts: Ctrl+J opens Journal in foreground Dashboard, Esc exits Edit Layout / Interactive Mode
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'j') {
        e.preventDefault();
        void commands.openDashboardWithView('journal');
      } else if (e.key === 'Escape' && (editLayoutMode || interactiveWallpaperMode)) {
        void setEditLayoutMode(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [editLayoutMode, interactiveWallpaperMode, setEditLayoutMode]);

  // Sync wallpaper hitboxes whenever layout, notes, or visibility changes
  useEffect(() => {
    const syncBoxes = () => {
      const root = overlayRootRef.current;
      if (!root) return;
      const els = root.querySelectorAll<HTMLElement>('[data-hitbox-id]');
      const boxes: HitboxRect[] = [];
      els.forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) {
          boxes.push({
            widget_id: el.dataset.hitboxId || 'widget',
            monitor_id: 'primary',
            x: r.left,
            y: r.top,
            width: r.width,
            height: r.height,
          });
        }
      });
      commands.syncWallpaperHitboxes('primary', boxes);
    };

    const t = setTimeout(syncBoxes, 120);
    const ro = new ResizeObserver(syncBoxes);
    if (overlayRootRef.current) ro.observe(overlayRootRef.current);
    const handleSpawnSticky = async () => {
    await commands.playUiSfx('sticky_peel');
    const offsetCount = pinnedNotes.length % 5;
    const paletteCycle = ['pastel_yellow', 'sakura', 'mint', 'sky', 'lavender'];
    const posX = Math.round(safeBounds.x + 24 + offsetCount * 28);
    const posY = Math.round(safeBounds.y + 44 + offsetCount * 22);
    await commands.upsertNote({
      id: null,
      title: 'Catatan Cepat',
      content_md: 'Tulis ide atau pengingat di sini...',
      note_type: 'sticky',
      paper_style: paletteCycle[pinnedNotes.length % paletteCycle.length],
      is_pinned: true,
      pos_x: posX,
      pos_y: posY,
      width: null,
      height: null,
      rotation_deg: ((offsetCount % 3) - 1) * 1.5,
    });
    await refreshBootstrap();
  };

  return () => {
      clearTimeout(t);
      ro.disconnect();
    };
  }, [widgets, notes, settings?.visibility.wallpaper, editLayoutMode]);

  if (!ready || !settings) {
    return <div className="w-full h-full" />;
  }

  const vis = settings.visibility.wallpaper;
  const isWidgetVisibleByMatrix = (wtype: string) => {
    if (wtype.startsWith('app_fence:')) {
      return vis.app_folders;
    }
    switch (wtype) {
      case 'pomodoro':
        return vis.pomodoro;
      case 'fokus_fm':
        return vis.fokus_fm;
      case 'daily_progress':
        return vis.daily_progress;
      case 'calendar_agenda':
        return vis.calendar_agenda;
      case 'poster_quote':
        return vis.poster_quote;
      case 'app_folders':
        return vis.app_folders;
      case 'todo':
        return vis.todo;
      case 'habits':
        return vis.habits;
      case 'sound_mixer':
        return vis.sound_mixer;
      case 'wellness':
        return vis.wellness;
      case 'clock':
        return vis.clock;
      case 'system_monitor':
        return vis.system_monitor;
      case 'countdown':
        return vis.countdown;
      case 'daily_intention':
        return vis.daily_intention;
      case 'media_controls':
        return vis.media_controls;
      case 'quote':
        return vis.quote;
      default:
        return true;
    }
  };

  const safeBounds = computeSafeBoundsJs(
    workArea,
    profile?.icon_safe_zone ?? 'left',
    profile?.icon_safe_margin_px ?? 116,
  );
  const vpW = Math.max(640, window.innerWidth || workArea?.width || 1280);
  const vpH = Math.max(480, window.innerHeight || workArea?.height || 720);
  const activeWidgets = widgets
    .filter((w) => w.is_visible && isWidgetVisibleByMatrix(w.widget_type))
    .map((w) => ({
      ...w,
      pos_x: Math.max(8, Math.min(w.pos_x, Math.max(8, vpW - 64))),
      pos_y: Math.max(8, Math.min(w.pos_y, Math.max(8, vpH - 48))),
    }));
  const pinnedNotes = vis.sticky_notes ? notes.filter((n) => n.is_pinned_to_wallpaper) : [];
  const dimmedForFocus = settings.wallpaper.dim_during_focus && Boolean(pomodoro?.is_running && !pomodoro.is_paused);

  const effectiveCompanionMood: CompanionMoodState =
    companionSpeech || companionMood === 'petted' || companionMood === 'celebrate' || companionMood === 'nudging'
      ? companionMood
      : pomodoro?.is_running
      ? pomodoro.mode === 'short_break' || pomodoro.mode === 'long_break'
        ? 'break'
        : 'focusing'
      : 'idle';

  const handleUpdateWidget = (updated: WidgetInstance) => {
    void commands.upsertWidgetInstance(updated);
  };

  const handleBringToFront = (id: string) => {
    const target = widgets.find((w) => w.id === id);
    if (!target) return;
    const maxZ = widgets.reduce((m, w) => Math.max(m, w.z_index), 10);
    if (target.z_index <= maxZ) {
      void commands.upsertWidgetInstance({
        ...target,
        z_index: Math.min(45, maxZ + 1),
        updated_at: Math.floor(Date.now() / 1000),
      });
    }
  };

  const handleSaveNote = (updated: Note) => {
    void commands.upsertNote({
      id: updated.id,
      title: updated.title,
      content_md: updated.content_md,
      note_type: updated.note_type,
      paper_style: updated.paper_style,
      is_pinned: updated.is_pinned_to_wallpaper,
      pos_x: updated.pos_x,
      pos_y: updated.pos_y,
      width: updated.width,
      height: updated.height,
      rotation_deg: updated.rotation_deg,
    });
  };

  const addMissingWidget = async (wtype: string) => {
    const existing = widgets.find((w) => w.widget_type === wtype);
    if (existing) {
      await commands.upsertWidgetInstance({ ...existing, is_visible: true });
      return;
    }
    const profileId = widgets[0]?.profile_id || '';
    if (!profileId) return;
    await commands.upsertWidgetInstance({
      id: crypto.randomUUID(),
      profile_id: profileId,
      monitor_id: 'primary',
      widget_type: wtype,
      pos_x: 360,
      pos_y: 260,
      width: 260,
      height: 180,
      z_index: 20,
      opacity: 0.92,
      is_locked: false,
      is_visible: true,
      config_json: '{}',
      updated_at: Date.now(),
    });
  };

  const handleSpawnSticky = async () => {
    await commands.playUiSfx('sticky_peel');
    const offsetCount = pinnedNotes.length % 5;
    const paletteCycle = ['pastel_yellow', 'sakura', 'mint', 'sky', 'lavender'];
    const posX = Math.round(safeBounds.x + 24 + offsetCount * 28);
    const posY = Math.round(safeBounds.y + 44 + offsetCount * 22);
    await commands.upsertNote({
      id: null,
      title: 'Catatan Cepat',
      content_md: 'Tulis ide atau pengingat di sini...',
      note_type: 'sticky',
      paper_style: paletteCycle[pinnedNotes.length % paletteCycle.length],
      is_pinned: true,
      pos_x: posX,
      pos_y: posY,
      width: null,
      height: null,
      rotation_deg: ((offsetCount % 3) - 1) * 1.5,
    });
    await refreshBootstrap();
  };

  return (
    <div
      ref={overlayRootRef}
      className={`relative w-full h-full overflow-hidden ${!settings.wallpaper.widget_blur ? 'mochi-no-blur' : ''}`}
    >
      {/* PixiJS Multi-Layer Interactive Scene */}
      <WallpaperCanvas
        themeId={settings.wallpaper.theme_id}
        timeOverride={settings.wallpaper.time_override}
        weatherOverride={settings.wallpaper.weather_override}
        particleDensity={settings.wallpaper.particle_density}
        parallaxEnabled={settings.wallpaper.parallax_enabled}
        parallaxIntensity={settings.wallpaper.parallax_intensity}
        performanceMode={performanceMode}
        animationsEnabled={profile?.animations_enabled !== false}
        pointerNorm={pointerNorm}
        habits={vis.habit_plants ? habits : []}
        onHotspotClick={(_label, sfx, reaction) => {
          commands.playUiSfx(sfx);
          setCompanionBubble('celebrate', reaction, 3200);
        }}
      />

      {/* Safe Area Guides during Edit Layout Mode */}
      {editLayoutMode && (
        <div
          className="pointer-events-none absolute border-2 border-dashed border-[var(--accent-primary)]/40 rounded-2xl z-30"
          style={{
            left: '16px',
            top: '52px',
            right: '16px',
            bottom: '54px',
          }}
        />
      )}

      {/* Roaming Animated Animals Layer (Wallpaper Surface) */}
      <RoamingAnimalsLayer
        animals={settings.animals}
        surface="wallpaper"
        paused={performanceMode === 'paused_0'}
        calmMode={settings.accessibility.calm_mode}
        onAnimalClick={(kind) => {
          commands.playUiSfx('mascot_purr');
          setCompanionBubble('petted', `The ${kind.replace('_', ' ')} waves back happily!`, 2800);
        }}
      />

      {/* Tactile Craft Material Props (Denim Pocket, Festive Christmas Tree, CRT Frame) */}
      <CraftMaterialOverlays
        themeId={themeDef.id}
        animationsEnabled={profile?.animations_enabled !== false}
        paused={performanceMode === 'paused_0'}
      />

      {/* Multi-Frame Personal Photo Wall Engine (Polaroids, Twine Clothespins, Photobooth Strip) */}
      <PhotoWallBoardLayer theme={themeDef} safeBounds={safeBounds} />

      {/* Decorative Craft Stickers Layer (Draggable/Rotatable in Edit Layout Mode) */}
      <DecorativeStickerLayer themeId={themeDef.id} editing={editLayoutMode} />

      {/* Dynamic Time-of-Day Greeting Pill */}
      <div className="absolute top-3 left-3 z-30">
        <GreetingBubblePill />
      </div>

      {/* Primary Companion Perched on Desk */}
      {vis.companion && settings.animals.show_on_wallpaper && (
        <div
          data-hitbox-id="wallpaper_companion"
          className="absolute bottom-[10%] left-1/2 -translate-x-1/2 z-20"
        >
          <CompanionAvatar
            species={settings.animals.primary_companion || profile?.active_companion_id || 'mochi_cat'}
            moodState={effectiveCompanionMood}
            equippedItems={equippedItems}
            pointerNorm={pointerNorm}
            speechBubble={companionSpeech}
            calmMode={settings.accessibility.calm_mode}
            onPet={() => commands.petCompanion()}
          />
        </div>
      )}

      {/* Modular Wallpaper Widgets */}
      {activeWidgets.map((w) => {
        const { title, body } = renderWidgetContent(w);
        const keepFull =
          w.widget_type === 'pomodoro' || w.widget_type === 'fokus_fm' || w.widget_type === 'todo';
        return (
          <MochiWidgetContainer
            key={w.id}
            widget={w}
            title={title}
            designKit={designKit}
            editing={editLayoutMode}
            dimmed={dimmedForFocus && !keepFull}
            globalOpacity={settings.wallpaper.widget_opacity}
            onUpdateWidget={handleUpdateWidget}
            onBringToFront={handleBringToFront}
          >
            {body}
          </MochiWidgetContainer>
        );
      })}

      {/* Pinned Sticky Notes */}
      {pinnedNotes.map((note) => (
        <StickyNoteCard
          key={note.id}
          note={note}
          editing={editLayoutMode || interactiveWallpaperMode}
          onSave={handleSaveNote}
        />
      ))}

      {/* Subtle Bottom-Left Interactive / Edit Controls */}
      <div className="absolute bottom-3 left-3 z-40 flex items-center gap-2">
        <button
          type="button"
          data-hitbox-id="wallpaper_edit_layout_btn"
          onClick={() => setEditLayoutMode(!editLayoutMode)}
          className="px-3 py-1.5 rounded-full mochi-widget-surface text-xs font-semibold flex items-center gap-1.5 hover:scale-105 transition-transform cursor-pointer"
          title="Edit Wallpaper Widget Layout"
        >
          {editLayoutMode ? <Check className="w-3.5 h-3.5 text-[var(--status-success)]" /> : <LayoutGrid className="w-3.5 h-3.5" />}
          {editLayoutMode ? 'Done Editing' : 'Edit Layout'}
        </button>

        <button
          type="button"
          data-hitbox-id="wallpaper_studio_btn"
          onClick={() => void commands.openDashboardWithView('overview')}
          className="px-3 py-1.5 rounded-full mochi-widget-surface text-xs font-semibold flex items-center gap-1.5 hover:scale-105 transition-transform cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5 text-[var(--accent-primary)]" /> Studio
        </button>

        {interactiveWallpaperMode && (
          <button
            type="button"
            onClick={() => toggleInteractiveWallpaper()}
            className="px-3 py-1.5 rounded-full bg-[var(--accent-primary)] text-white text-xs font-semibold shadow-md cursor-pointer"
          >
            Selesai Edit Desktop (Esc / Ctrl+Shift+W)
          </button>
        )}
      </div>

      {/* Subtle Top-Right Quick Gear, Apps, Seasonal Nudge & Journal Trigger (opens in foreground Dashboard) */}
      <div className="absolute top-3 right-3 z-40 flex items-center gap-2">
        <SeasonalNudgeBadge
          onSelectTheme={async (tid) => {
            await updateSettings({
              ...settings,
              wallpaper: { ...settings.wallpaper, theme_id: tid },
            });
          }}
        />
        <button
          type="button"
          data-hitbox-id="wallpaper_apps_btn"
          onClick={() => void commands.openDashboardWithView('apps')}
          className="px-3 py-1.5 rounded-full mochi-widget-surface text-xs font-semibold flex items-center gap-1.5 hover:scale-105 transition-transform cursor-pointer"
          title="Kelola Folder Genre & Aplikasi Desktop"
        >
          <AppWindow className="w-3.5 h-3.5 text-[var(--accent-secondary)]" /> Apps
        </button>
        <button
          type="button"
          data-hitbox-id="wallpaper_journal_btn"
          onClick={() => {
            void commands.playUiSfx('page_flip');
            void commands.openDashboardWithView('journal');
          }}
          className="px-3 py-1.5 rounded-full mochi-widget-surface text-xs font-semibold flex items-center gap-1.5 hover:scale-105 transition-transform cursor-pointer"
          title="Buka Jurnal 2 Halaman (Ctrl+J)"
        >
          <BookOpen className="w-3.5 h-3.5 text-[var(--accent-primary)]" /> Jurnal ✎
        </button>
        <button
          type="button"
          data-hitbox-id="wallpaper_settings_gear"
          onClick={() => void commands.openDashboardWithView('settings_studio')}
          className="p-2 rounded-full mochi-widget-surface hover:scale-105 transition-transform cursor-pointer"
          title="Pengaturan NovaWalldesk Studio"
        >
          <Settings className="w-4 h-4 text-[var(--text-primary)]" />
        </button>
      </div>

      {/* Bottom-Right One-Tap Sticky Spawner */}
      {vis.sticky_spawner && (
        <div className="absolute bottom-3 right-3 z-40">
          <button
            type="button"
            data-hitbox-id="wallpaper_sticky_spawner"
            onClick={() => void handleSpawnSticky()}
            className="mochi-tactile-btn px-3.5 py-1.5 rounded-full bg-[var(--accent-primary)] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            title="Tambah Sticky Note Baru ke Papan"
          >
            <StickyNote className="w-3.5 h-3.5" /> + sticky
          </button>
        </div>
      )}

      {/* Roaming Taskbar Pet (Wallpaper Fallback / Preview Layer) */}
      {roamingPet?.is_enabled && (
        <RoamingTaskbarPet
          config={roamingPet}
          isFocusing={Boolean(pomodoro?.is_running && !pomodoro.is_paused)}
          performanceMode={performanceMode}
          animationsEnabled={profile?.animations_enabled !== false}
          celebrateStamp={lastCompletedTaskStamp}
          language={settings.accessibility.language}
        />
      )}

      {/* Floating Canvas Studio Toolbar when Editing Layout / Resizing */}
      {editLayoutMode && (
        <div className="fixed top-3 left-1/2 -translate-x-1/2 z-50 px-3.5 py-2 rounded-2xl mochi-widget-surface border border-[var(--accent-primary)]/40 shadow-2xl flex items-center gap-2 flex-wrap max-w-[92vw]">
          <button
            type="button"
            onClick={async () => {
              await applyCleanBentoLayout(themeDef, widgets, workArea, false, true);
              await refreshBootstrap();
            }}
            className="px-2.5 py-1 rounded-xl bg-[var(--accent-secondary)] text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
            title="Susun otomatis semua kartu menjadi grid Bento rapi tanpa tumpang tindih"
          >
            <Wand2 className="w-3 h-3" /> Rapikan Bento
          </button>

          <button
            type="button"
            onClick={async () => {
              await applyGenreFencesLayout(appFolders, widgets, workArea);
              await refreshBootstrap();
            }}
            className="px-2.5 py-1 rounded-xl bg-[var(--surface-interactive)] border border-[var(--border-subtle)] text-[11px] font-bold flex items-center gap-1 cursor-pointer hover:bg-[var(--accent-primary)] hover:text-white"
            title="Kemas aplikasi desktop menjadi kartu Genre Fence (Games, Developer, Multimedia, Tools)"
          >
            <LayoutGrid className="w-3 h-3" /> Kemasan Genre
          </button>

          <button
            type="button"
            onClick={() => void commands.toggleWindowsDesktopIcons()}
            className="px-2.5 py-1 rounded-xl bg-[var(--surface-interactive)] border border-[var(--border-subtle)] text-[11px] font-bold flex items-center gap-1 cursor-pointer"
            title="Sembunyikan/Tampilkan ikon Desktop Windows (aman & non-destruktif)"
          >
            <EyeOff className="w-3 h-3" /> Ikon OS
          </button>

          <div className="flex items-center gap-1 flex-wrap max-w-[42vw]">
            {ALL_WIDGET_TYPES.map((wt) => (
              <button
                key={wt}
                type="button"
                onClick={() => void addMissingWidget(wt)}
                className="px-2 py-0.5 rounded-full bg-[var(--surface-interactive)] hover:bg-[var(--accent-primary)] hover:text-white text-[10px] font-semibold flex items-center gap-0.5 cursor-pointer"
              >
                <Plus className="w-2.5 h-2.5" /> {wt.replace('_', ' ')}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setEditLayoutMode(false)}
            className="px-3 py-1 rounded-xl bg-[var(--accent-primary)] text-white text-[11px] font-bold cursor-pointer shadow-sm"
          >
            Selesai &amp; Simpan (Esc)
          </button>
        </div>
      )}
    </div>
  );
};

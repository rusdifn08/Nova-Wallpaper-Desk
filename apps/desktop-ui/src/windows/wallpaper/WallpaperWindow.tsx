import React, { useEffect, useMemo, useRef, useState } from 'react';
import { open as openDialog } from '@tauri-apps/plugin-dialog';
import {
  BookOpen,
  Camera,
  Check,
  EyeOff,
  LayoutGrid,
  Palette,
  Plus,
  Sparkles,
  StickyNote,
  Wand2,
  X,
} from 'lucide-react';
import { commands, type HitboxRect, type Note, type WidgetInstance } from '../../bindings';
import { RoamingAnimalsLayer } from '../../companions/RoamingAnimalsLayer';
import { GreetingBubblePill } from '../../components/craft/CraftHardware';
import { DecorativeStickerLayer } from '../../components/craft/DecorativeStickerLayer';
import {
  applyGenreFencesLayout,
  applySkinToDocument,
  computeSafeBoundsJs,
} from '../../design-system/applySkin';
import {
  WALLPAPER_VP_STORAGE_KEY,
  autoHealLayoutV4,
  autoHealNotesV4,
  buildCuratedV4Slots,
  detectLegacyOverlaps,
  findSmartFreeSlot,
  intersectsWithGutter,
  resolveNonOverlappingRect,
  type GridRect,
} from '../../layout/NovaBentoLayoutEngine';
import { useMochiStore } from '../../store/useMochiStore';
import { CraftMaterialOverlays } from '../../themes/materials/CraftMaterialOverlays';
import { RoomBackdropLayer } from '../../themes/RoomBackdropLayer';
import { resolveEffectiveThemeId } from '../../themes/seasonalResolver';
import { getThemeDef, LAUNCH_THEMES } from '../../themes/themeCatalog';
import { resolveThemeDesignKit } from '../../themes/themeDesignKits';
import { ThemeDesktopMiniPreview } from '../../themes/ThemeDesktopMiniPreview';
import { WallpaperCanvas } from '../../themes/WallpaperCanvas';
import { DesktopFolderDock } from '../../widgets/app-vault/DesktopFolderDock';
import { MochiWidgetContainer } from '../../widgets/MochiWidgetContainer';
import {
  getThemePhotoSlotSpecs,
  PhotoWallBoardLayer,
} from '../../widgets/photo-wall/PhotoWallBoardLayer';
import { renderWidgetContent, StickyNoteCard } from '../../widgets/WallpaperWidgets';
import { OpenBookJournalModal } from '../journal/OpenBookJournalModal';

const ALL_WIDGET_TYPES = [
  'calendar_agenda',
  'daily_progress',
  'fokus_fm',
  'todo',
  'poster_quote',
  'app_folders',
  'habits',
  'wellness',
  'sound_mixer',
  'system_monitor',
  'countdown',
];

export const WallpaperWindow: React.FC = () => {
  const {
    ready,
    profile,
    settings,
    habits,
    notes,
    widgets,
    pomodoro,
    performanceMode,
    pointerNorm,
    editLayoutMode,
    interactiveWallpaperMode,
    workArea,
    appFolders,
    photoSlots,
    setEditLayoutMode,
    setJournalOpen,
    setCompanionBubble,
    updateSettings,
    refreshBootstrap,
  } = useMochiStore();

  const overlayRootRef = useRef<HTMLDivElement>(null);
  const autoTidiedRef = useRef(false);
  const overlapFixingRef = useRef(false);
  const [themePickerOpen, setThemePickerOpen] = useState(false);

  // Sync wallpaper logical viewport dimensions so Settings window places newly enabled cards accurately
  useEffect(() => {
    const syncVp = () => {
      try {
        localStorage.setItem(
          WALLPAPER_VP_STORAGE_KEY,
          JSON.stringify({
            width: Math.max(640, window.innerWidth || 1280),
            height: Math.max(480, window.innerHeight || 720),
          }),
        );
      } catch {
        // ignore
      }
    };
    syncVp();
    window.addEventListener('resize', syncVp);
    return () => window.removeEventListener('resize', syncVp);
  }, []);

  // Overlap guard: if any visible cards overlap (e.g. after toggling modules rapidly), move only the newer overlapping card to a smart free slot
  useEffect(() => {
    if (!ready || !settings || widgets.length === 0 || overlapFixingRef.current) return;
    const visMap = settings.visibility.wallpaper as unknown as Record<string, boolean | undefined>;
    const visible = widgets.filter(
      (w) =>
        w.is_visible &&
        (w.widget_type.startsWith('app_fence:')
          ? visMap.app_folders !== false
          : visMap[w.widget_type] !== false),
    );
    let mover: WidgetInstance | null = null;
    for (let i = 0; i < visible.length && !mover; i++) {
      for (let j = i + 1; j < visible.length; j++) {
        const a = visible[i];
        const b = visible[j];
        if (
          intersectsWithGutter(
            { x: a.pos_x, y: a.pos_y, w: a.width, h: a.height },
            { x: b.pos_x, y: b.pos_y, w: b.width, h: b.height },
            8,
          )
        ) {
          mover = b.updated_at >= a.updated_at ? b : a;
          break;
        }
      }
    }
    if (!mover) return;
    overlapFixingRef.current = true;
    const target = mover;
    const others: GridRect[] = [
      ...visible
        .filter((w) => w.id !== target.id)
        .map((w) => ({ x: w.pos_x, y: w.pos_y, w: w.width, h: w.height })),
      ...notes
        .filter((n) => n.is_pinned_to_wallpaper)
        .map((n) => ({ x: n.pos_x, y: n.pos_y, w: n.width, h: n.height })),
    ];
    const vp = {
      width: Math.max(640, window.innerWidth || 1280),
      height: Math.max(480, window.innerHeight || 720),
    };
    const spot = findSmartFreeSlot(
      { w: target.width, h: target.height },
      others,
      vp,
      14,
      [{ x: vp.width * 0.3, y: vp.height * 0.5, w: vp.width * 0.4, h: vp.height * 0.36 }],
    );
    void commands
      .upsertWidgetInstance({
        ...target,
        pos_x: spot.x,
        pos_y: spot.y,
        width: spot.w,
        height: spot.h,
        updated_at: Math.floor(Date.now() / 1000),
      })
      .then(() => refreshBootstrap())
      .finally(() => {
        setTimeout(() => {
          overlapFixingRef.current = false;
        }, 350);
      });
  }, [ready, settings, widgets, notes, refreshBootstrap]);

  // Determine effective UI theme palette + skin pack + full design kit (honoring Mode Ikut Musim!)
  const { effectiveThemeId } = resolveEffectiveThemeId(settings);
  const themeDef = getThemeDef(effectiveThemeId);
  const designKit = useMemo(() => resolveThemeDesignKit(themeDef), [themeDef]);
  useEffect(() => {
    applySkinToDocument(themeDef, settings, profile?.animations_enabled !== false);
  }, [themeDef, settings, profile?.animations_enabled]);

  // Auto-heal overlapping cards, out-of-bounds DPI widgets & legacy overlapping notes cleanly
  useEffect(() => {
    if (!ready || !settings || autoTidiedRef.current || widgets.length === 0) return;
    autoTidiedRef.current = true;
    void (async () => {
      let changed = false;
      let healedSlots: GridRect[] | null = null;
      const fitApplied = localStorage.getItem('novadesk_fit_v42_applied') === 'true';
      if (!fitApplied || detectLegacyOverlaps(widgets)) {
        await autoHealLayoutV4(themeDef, widgets, workArea);
        healedSlots = buildCuratedV4Slots(themeDef, workArea).map((s) => s.rect);
        localStorage.setItem('novadesk_fit_v42_applied', 'true');
        // Keep Settings checkboxes truthful: uncheck modules that were tucked away
        const keep = new Set(['calendar_agenda', 'daily_progress', 'todo', 'fokus_fm', 'poster_quote']);
        const wp = { ...settings.visibility.wallpaper } as Record<string, boolean>;
        for (const w of widgets) {
          if (!w.widget_type.startsWith('app_fence:') && !keep.has(w.widget_type)) {
            wp[w.widget_type] = false;
          }
        }
        await updateSettings({
          ...settings,
          visibility: {
            ...settings.visibility,
            wallpaper: wp as typeof settings.visibility.wallpaper,
          },
        });
        changed = true;
      }
      const widgetRects: GridRect[] =
        healedSlots ??
        widgets
          .filter((w) => w.is_visible)
          .map((w) => ({ x: w.pos_x, y: w.pos_y, w: w.width, h: w.height }));
      if (await autoHealNotesV4(notes, widgetRects)) {
        changed = true;
      }
      if (changed) {
        await refreshBootstrap();
      }
    })();
  }, [ready, settings, widgets, notes, themeDef, workArea, refreshBootstrap]);

  // Settings dashboard can request a one-click default relayout via localStorage storage event
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== 'novadesk_relayout_request' || !settings) return;
      void (async () => {
        await autoHealLayoutV4(themeDef, widgets, workArea);
        const slots = buildCuratedV4Slots(themeDef, workArea).map((s) => s.rect);
        await autoHealNotesV4(notes, slots);
        localStorage.setItem('novadesk_fit_v42_applied', 'true');
        await refreshBootstrap();
      })();
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [settings, themeDef, widgets, workArea, notes, refreshBootstrap]);

  // Keep layout cleanly fitted if OS DPI or window size updates
  useEffect(() => {
    const onResize = () => {
      if (!ready || !settings || widgets.length === 0) return;
      if (detectLegacyOverlaps(widgets)) {
        void autoHealLayoutV4(themeDef, widgets, workArea).then(() => refreshBootstrap());
      }
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [ready, settings, widgets, themeDef, workArea, refreshBootstrap]);

  // Keyboard shortcuts: Ctrl+J opens Journal directly inline over wallpaper, Esc exits Edit Layout / Interactive Mode
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'j') {
        e.preventDefault();
        void commands.playUiSfx('page_flip');
        setJournalOpen(true);
      } else if (e.key === 'Escape' && (editLayoutMode || interactiveWallpaperMode)) {
        void setEditLayoutMode(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [editLayoutMode, interactiveWallpaperMode, setEditLayoutMode, setJournalOpen]);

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
  const vpW = Math.max(640, window.innerWidth || 1280);
  const vpH = Math.max(480, window.innerHeight || 720);
  const activeWidgets = widgets
    .filter((w) => w.is_visible && isWidgetVisibleByMatrix(w.widget_type))
    .map((w) => ({
      ...w,
      pos_x: Math.max(8, Math.min(w.pos_x, Math.max(8, vpW - w.width - 8))),
      pos_y: Math.max(8, Math.min(w.pos_y, Math.max(8, vpH - w.height - 54))),
    }));
  const pinnedNotes = vis.sticky_notes ? notes.filter((n) => n.is_pinned_to_wallpaper).slice(0, 1) : [];
  const dimmedForFocus = settings.wallpaper.dim_during_focus && Boolean(pomodoro?.is_running && !pomodoro.is_paused);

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
    const spawnObstacles: GridRect[] = [
      ...activeWidgets.map((w) => ({ x: w.pos_x, y: w.pos_y, w: w.width, h: w.height })),
      ...pinnedNotes.map((n) => ({ x: n.pos_x, y: n.pos_y, w: n.width, h: n.height })),
    ];
    const spot = resolveNonOverlappingRect(
      { x: Math.round(vpW * 0.4), y: safeBounds.y + 44, w: 236, h: 138 },
      spawnObstacles,
      { width: vpW, height: vpH },
      14,
    );
    const posX = spot.x;
    const posY = spot.y;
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

  const handleQuickAddPhoto = async () => {
    const selected = await openDialog({
      multiple: false,
      title: 'Tambah Foto Kenangan ke Wallpaper',
      filters: [{ name: 'Foto', extensions: ['png', 'jpg', 'jpeg', 'webp', 'gif'] }],
    });
    if (typeof selected !== 'string') return;
    const res = await commands.ingestUserPhotos([selected]);
    if (res.status === 'ok' && res.data.length > 0) {
      const specs = getThemePhotoSlotSpecs(themeDef);
      const usedKeys = new Set(
        photoSlots
          .filter((s) => s.theme_id === themeDef.id && s.photo_id)
          .map((s) => s.slot_key),
      );
      const targetSpec = specs.find((sp) => !usedKeys.has(sp.slotKey)) ?? specs[0];
      if (targetSpec) {
        await commands.assignPhotoToSlot(
          themeDef.id,
          targetSpec.slotKey,
          targetSpec.frameStyle,
          targetSpec.rotationDeg,
          res.data[0].id,
        );
      }
      await commands.playUiSfx('camera_shutter');
      await refreshBootstrap();
    }
  };

  const handleSelectThemeInline = async (themeId: string) => {
    const t = getThemeDef(themeId);
    await commands.playUiSfx('radio_click');
    await updateSettings({
      ...settings,
      wallpaper: {
        ...settings.wallpaper,
        theme_id: t.id,
        base_theme_id: t.id,
        ui_palette: t.uiPalette,
        ui_skin_pack: t.skinPack ?? settings.wallpaper.ui_skin_pack,
        weather_override: t.defaultWeather,
      },
    });
    setThemePickerOpen(false);
    await refreshBootstrap();
  };

  return (
    <div
      ref={overlayRootRef}
      className={`relative w-full h-full overflow-hidden ${!settings.wallpaper.widget_blur ? 'mochi-no-blur' : ''}`}
    >
      {/* PixiJS Multi-Layer Interactive Scene */}
      <WallpaperCanvas
        themeId={effectiveThemeId}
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

      {/* v4.0 3-Plane Architectural Room Backdrop + 48px Grounding Desk Ledge */}
      <RoomBackdropLayer
        theme={themeDef}
        animationsEnabled={profile?.animations_enabled !== false}
        paused={performanceMode === 'paused_0'}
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

      {/* Optional Ambient Animals Layer (strictly off by default for Pro Studio cleanliness) */}
      {settings.animals.show_extra_ambient_animals && (
        <RoamingAnimalsLayer
          animals={settings.animals}
          surface="wallpaper"
          paused={performanceMode === 'paused_0'}
          calmMode={settings.accessibility.calm_mode}
          onAnimalClick={(kind) => {
            commands.playUiSfx('mascot_purr');
            setCompanionBubble('petted', `${kind.replace('_', ' ')} melambai ramah!`, 2800);
          }}
        />
      )}

      {/* Tactile Craft Material Props */}
      <CraftMaterialOverlays
        themeId={themeDef.id}
        animationsEnabled={profile?.animations_enabled !== false}
        paused={performanceMode === 'paused_0'}
      />

      {/* Multi-Frame Personal Photo Wall Engine (strictly only on photo themes) */}
      <PhotoWallBoardLayer theme={themeDef} safeBounds={safeBounds} />

      {/* Decorative Craft Stickers Layer (Draggable/Rotatable in Edit Layout Mode) */}
      <DecorativeStickerLayer themeId={themeDef.id} editing={editLayoutMode} />

      {/* Dynamic Time-of-Day Greeting Pill */}
      <div className="absolute top-3 left-3 z-30">
        <GreetingBubblePill />
      </div>

      {/* Modular Zero-Overlap Wallpaper Widgets */}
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
            siblingWidgets={activeWidgets}
            extraObstacles={pinnedNotes.map((n) => ({
              x: n.pos_x,
              y: n.pos_y,
              w: n.width,
              h: n.height,
            }))}
            onUpdateWidget={handleUpdateWidget}
            onBringToFront={handleBringToFront}
          >
            {body}
          </MochiWidgetContainer>
        );
      })}

      {/* Pinned Sticky Notes (capped at 2 clean notes on canvas) */}
      {pinnedNotes.map((note) => (
        <StickyNoteCard
          key={note.id}
          note={note}
          editing={editLayoutMode || interactiveWallpaperMode}
          onSave={handleSaveNote}
          obstacles={[
            ...activeWidgets.map((w) => ({ x: w.pos_x, y: w.pos_y, w: w.width, h: w.height })),
            ...pinnedNotes
              .filter((other) => other.id !== note.id)
              .map((n) => ({ x: n.pos_x, y: n.pos_y, w: n.width, h: n.height })),
          ]}
        />
      ))}

      {/* Collapsible & Draggable In-Wallpaper App Folder Portal Dock (stays on wallpaper only) */}
      <DesktopFolderDock />

      {/* Inline Theme Switcher Popover (no jump to Settings/Studio) */}
      {themePickerOpen && (
        <div
          data-hitbox-id="wallpaper_theme_popover"
          className="fixed bottom-14 right-4 z-40 w-[340px] max-w-[92vw] p-3 rounded-2xl mochi-widget-surface backdrop-blur-xl border border-[var(--border-subtle)] shadow-2xl"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--text-secondary)] flex items-center gap-1.5">
              <Palette className="w-3.5 h-3.5 text-[var(--accent-primary)]" /> Pilih Tema Wallpaper
            </span>
            <button
              type="button"
              onClick={() => setThemePickerOpen(false)}
              className="p-1 rounded-lg hover:bg-[var(--surface-interactive)] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-1.5 max-h-60 overflow-y-auto mochi-scroll pr-0.5">
            {LAUNCH_THEMES.map((t) => {
              const active = t.id === effectiveThemeId;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => void handleSelectThemeInline(t.id)}
                  className={`flex items-center gap-2 p-1.5 rounded-xl text-left border transition-all cursor-pointer ${
                    active
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/12 ring-1 ring-[var(--accent-primary)]'
                      : 'border-[var(--border-subtle)] bg-[var(--surface-interactive)]/60 hover:bg-[var(--surface-interactive)]'
                  }`}
                >
                  <span className="w-14 h-9 rounded-lg shrink-0 border border-black/10 overflow-hidden">
                    <ThemeDesktopMiniPreview theme={t} compact />
                  </span>
                  <span className="text-[11px] font-bold truncate leading-tight flex-1">{t.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Unified Studio Pro Floating Glass Action Dock */}
      <div className="fixed bottom-1.5 right-4 z-30 flex items-center gap-1 p-1 rounded-2xl mochi-widget-surface backdrop-blur-xl border border-[var(--border-subtle)] shadow-xl">
        <button
          type="button"
          data-hitbox-id="wallpaper_journal_btn"
          onClick={() => {
            void commands.playUiSfx('page_flip');
            setJournalOpen(true);
          }}
          className="px-2.5 py-1 rounded-xl hover:bg-[var(--surface-interactive)] text-[11px] font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
          title="Buka Jurnal 2 Halaman langsung di desktop (Ctrl+J)"
        >
          <BookOpen className="w-3.5 h-3.5 text-[var(--accent-primary)]" /> Jurnal
        </button>

        <button
          type="button"
          data-hitbox-id="wallpaper_photo_btn"
          onClick={() => void handleQuickAddPhoto()}
          className="px-2.5 py-1 rounded-xl hover:bg-[var(--surface-interactive)] text-[11px] font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
          title="Tambah Foto langsung ke bingkai Polaroid desktop"
        >
          <Camera className="w-3.5 h-3.5 text-[var(--accent-secondary)]" /> + Foto
        </button>

        <button
          type="button"
          data-hitbox-id="wallpaper_theme_btn"
          onClick={() => setThemePickerOpen((v) => !v)}
          className={`px-2.5 py-1 rounded-xl text-[11px] font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
            themePickerOpen
              ? 'bg-[var(--accent-primary)]/18 text-[var(--accent-primary)] ring-1 ring-[var(--accent-primary)]/40'
              : 'hover:bg-[var(--surface-interactive)]'
          }`}
          title="Ganti tema langsung di wallpaper tanpa membuka Settings"
        >
          <Palette className="w-3.5 h-3.5 text-[var(--accent-primary)]" /> Tema
        </button>

        {vis.sticky_spawner && (
          <button
            type="button"
            data-hitbox-id="wallpaper_sticky_spawner"
            onClick={() => void handleSpawnSticky()}
            className="mochi-tactile-btn px-2.5 py-1 rounded-xl bg-[var(--accent-primary)] text-white text-[11px] font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
            title="Tambah Sticky Note Baru"
          >
            <StickyNote className="w-3.5 h-3.5" /> + Sticky
          </button>
        )}

        <span className="h-4 w-px bg-[var(--border-subtle)] mx-0.5" />

        <button
          type="button"
          data-hitbox-id="wallpaper_edit_layout_btn"
          onClick={() => setEditLayoutMode(!editLayoutMode)}
          className={`px-2.5 py-1 rounded-xl text-[11px] font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
            editLayoutMode
              ? 'bg-[var(--status-success)]/15 text-[var(--status-success)]'
              : 'hover:bg-[var(--surface-interactive)]'
          }`}
          title="Edit Tata Letak & Ukuran Kartu"
        >
          {editLayoutMode ? <Check className="w-3.5 h-3.5" /> : <LayoutGrid className="w-3.5 h-3.5" />}
          {editLayoutMode ? 'Selesai' : 'Edit'}
        </button>

        <button
          type="button"
          data-hitbox-id="wallpaper_studio_btn"
          onClick={() => void commands.openDashboardWithView('overview')}
          className="px-2.5 py-1 rounded-xl hover:bg-[var(--surface-interactive)] text-[11px] font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5 text-[var(--accent-primary)]" /> Studio
        </button>
      </div>

      {/* Inline 2-Page Open Book Journal Modal directly over Wallpaper (no jump to Studio!) */}
      <OpenBookJournalModal />

      {/* Floating Canvas Studio Toolbar when Editing Layout / Resizing */}
      {editLayoutMode && (
        <div className="fixed top-3 left-1/2 -translate-x-1/2 z-50 px-3.5 py-2 rounded-2xl mochi-widget-surface border border-[var(--accent-primary)]/40 shadow-2xl flex items-center gap-2 flex-wrap max-w-[92vw]">
          <button
            type="button"
            onClick={async () => {
              await autoHealLayoutV4(themeDef, widgets, workArea);
              await refreshBootstrap();
            }}
            className="px-2.5 py-1 rounded-xl bg-[var(--accent-secondary)] text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
            title="Susun otomatis 4-5 slot Bento rapi tanpa tumpang tindih dengan ruang tengah lega"
          >
            <Wand2 className="w-3 h-3" /> Rapikan Bento v4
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

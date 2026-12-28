import React, { useEffect, useMemo, useRef, useState } from 'react';
import { open as openDialog } from '@tauri-apps/plugin-dialog';
import {
  BookOpen,
  Camera,
  Check,
  ChevronUp,
  Droplets,
  EyeOff,
  LayoutGrid,
  Palette,
  PawPrint,
  Play,
  Plus,
  Search,
  SlidersHorizontal,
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
  AutoDismissToastCard,
  WellnessAndReminderStack,
} from '../../components/ui/AutoDismissToastCard';
import {
  CategorySvgIcon,
  THEME_CATEGORIES,
  type ThemeCategoryId,
} from '../../components/icons/StudioIcons';
import {
  applyGenreFencesLayout,
  applySkinToDocument,
  computeSafeBoundsJs,
} from '../../design-system/applySkin';
import {
  DEFAULT_WIDGET_SIZES,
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
import { ZeroGcParticleCanvas } from '../../engine/ZeroGcParticleCanvas';
import { useMochiStore } from '../../store/useMochiStore';
import { CraftMaterialOverlays } from '../../themes/materials/CraftMaterialOverlays';
import { Animated3DSceneModels } from '../../themes/models-3d/Animated3DSceneModels';
import { AnimeInteractivePropsLayer } from '../../themes/anime/AnimeInteractivePropsLayer';
import { RoomBackdropLayer } from '../../themes/RoomBackdropLayer';
import { resolveEffectiveThemeId } from '../../themes/seasonalResolver';
import { getThemeDef, LAUNCH_THEMES } from '../../themes/themeCatalog';
import { resolveThemeDesignKit } from '../../themes/themeDesignKits';
import { ThemeDesktopMiniPreview } from '../../themes/ThemeDesktopMiniPreview';
import { WallpaperCanvas } from '../../themes/WallpaperCanvas';
import { DesktopFolderDock } from '../../widgets/app-vault/DesktopFolderDock';
import { Desk3DSurface } from '../../widgets/desk-3d/Desk3DSurface';
import { MochiWidgetContainer } from '../../widgets/MochiWidgetContainer';
import { DesktopPetQuickPopover } from '../../widgets/roaming-pet/PetCustomizationStudio';
import {
  getThemePhotoSlotSpecs,
  PhotoWallBoardLayer,
} from '../../widgets/photo-wall/PhotoWallBoardLayer';
import { UtilityDrawer } from '../../widgets/utility/UtilityDrawer';
import {
  GuidedBreathingModal,
  renderWidgetContent,
  StickyNoteCard,
} from '../../widgets/WallpaperWidgets';
import { OpenBookJournalModal } from '../journal/OpenBookJournalModal';
import { DESKTOP_CARD_CATALOG, DesktopContextMenu } from './DesktopContextMenu';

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
    powerEcoSettings,
    setEditLayoutMode,
    setJournalOpen,
    setCompanionBubble,
    updateSettings,
    refreshBootstrap,
  } = useMochiStore();

  const overlayRootRef = useRef<HTMLDivElement>(null);
  const bottomBarRef = useRef<HTMLDivElement>(null);
  const autoTidiedRef = useRef(false);
  const overlapFixingRef = useRef(false);
  const spawnStickyRef = useRef<() => Promise<void>>(async () => {});
  const [themePickerOpen, setThemePickerOpen] = useState(false);
  const [petPopoverOpen, setPetPopoverOpen] = useState(false);
  const [utilityOpen, setUtilityOpen] = useState(false);
  const [breathingOpen, setBreathingOpen] = useState(false);
  const [inlineThemeCat, setInlineThemeCat] = useState<ThemeCategoryId>('all');
  const [inlineThemeSearch, setInlineThemeSearch] = useState('');
  const [addPopoverOpen, setAddPopoverOpen] = useState(false);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null);
  const [desktopToast, setDesktopToast] = useState<{ title: string; message: string } | null>(null);

  const showDesktopToast = (title: string, message: string) => {
    setDesktopToast({ title, message });
  };

  // Auto-close desktop popovers on outside click or Escape key
  useEffect(() => {
    if (!themePickerOpen && !addPopoverOpen && !petPopoverOpen && !utilityOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.closest('[data-wallpaper-popover="true"]') ||
          target.closest('[data-wallpaper-dock-btn="true"]'))
      ) {
        return;
      }
      setThemePickerOpen(false);
      setAddPopoverOpen(false);
      setPetPopoverOpen(false);
      setUtilityOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setThemePickerOpen(false);
        setAddPopoverOpen(false);
        setPetPopoverOpen(false);
        setUtilityOpen(false);
      }
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [themePickerOpen, addPopoverOpen, petPopoverOpen, utilityOpen]);

  // Publish bottom-right dock bounds so ProPetCanvas Dynamic Safe Pet Corridor avoids it
  useEffect(() => {
    const el = bottomBarRef.current;
    if (!el) return;
    const publish = () => {
      try {
        const rect = el.getBoundingClientRect();
        const raw = localStorage.getItem('novadesk_bottom_obstacles');
        const prev = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
        localStorage.setItem(
          'novadesk_bottom_obstacles',
          JSON.stringify({
            ...prev,
            bottomBar: {
              left: Math.round(rect.left),
              right: Math.round(rect.right),
            },
          }),
        );
      } catch {
        // ignore storage errors
      }
    };
    publish();
    const ro = new ResizeObserver(publish);
    ro.observe(el);
    window.addEventListener('resize', publish);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', publish);
    };
  }, [editLayoutMode, addPopoverOpen, themePickerOpen]);

  // Global Ctrl+N shortcut on wallpaper to spawn a quick sticky note
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'n') return;
      const target = e.target as HTMLElement | null;
      if (target && target.closest('input, textarea, select, [contenteditable="true"]')) {
        return;
      }
      e.preventDefault();
      void spawnStickyRef.current();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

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

  // Strip expensive backdrop-filter blur automatically when running on battery EcoQoS / Ultra Battery
  useEffect(() => {
    const stripBlur =
      powerEcoSettings?.eco_profile === 'ultra_battery' ||
      (Boolean(powerEcoSettings?.disable_blur_on_battery) && performanceMode === 'eco_15') ||
      performanceMode === 'paused_0';
    if (stripBlur) {
      document.documentElement.setAttribute('data-eco-no-blur', 'true');
    } else {
      document.documentElement.removeAttribute('data-eco-no-blur');
    }
  }, [powerEcoSettings?.eco_profile, powerEcoSettings?.disable_blur_on_battery, performanceMode]);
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
      const hasAnyVisibleCard = widgets.some(
        (w) => w.is_visible && (settings.visibility.wallpaper as unknown as Record<string, boolean | undefined>)[w.widget_type] !== false,
      );
      if (!fitApplied || !hasAnyVisibleCard || detectLegacyOverlaps(widgets)) {
        await autoHealLayoutV4(themeDef, widgets, workArea);
        healedSlots = buildCuratedV4Slots(themeDef, workArea).map((s) => s.rect);
        localStorage.setItem('novadesk_fit_v42_applied', 'true');
        const keep = new Set(['calendar_agenda', 'daily_progress', 'todo', 'fokus_fm', 'poster_quote']);
        const wp = { ...settings.visibility.wallpaper } as Record<string, boolean>;
        for (const k of keep) {
          wp[k] = k === 'poster_quote' ? Boolean(themeDef.hasPoster) : true;
        }
        wp.pomodoro = false;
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
    return <div className="w-full h-full bg-[var(--surface-canvas,#151921)]" />;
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
  const wallBottomY = themeDef.has3dDeskPlane
    ? Math.round(vpH * (1 - (themeDef.deskPlaneHeightPct ?? 28) / 100))
    : vpH - 44;
  const fokusFmActive = widgets.some(
    (w) => w.widget_type === 'fokus_fm' && w.is_visible && isWidgetVisibleByMatrix('fokus_fm'),
  );
  const activeWidgets = widgets
    .filter((w) => {
      if (!w.is_visible || !isWidgetVisibleByMatrix(w.widget_type)) return false;
      // Enforce Single Unified Pomodoro invariant on desktop
      if (w.widget_type === 'pomodoro' && fokusFmActive) return false;
      return true;
    })
    .map((w) => {
      const clampedH = Math.min(w.height, Math.max(112, wallBottomY - 56));
      return {
        ...w,
        height: clampedH,
        pos_x: Math.max(8, Math.min(w.pos_x, Math.max(8, vpW - w.width - 8))),
        pos_y: Math.max(12, Math.min(w.pos_y, Math.max(12, wallBottomY - clampedH - 8))),
      };
    });
  const pinnedNotes = vis.sticky_notes ? notes.filter((n) => n.is_pinned_to_wallpaper).slice(0, 8) : [];
  const dimmedForFocus = settings.wallpaper.dim_during_focus && Boolean(pomodoro?.is_running && !pomodoro.is_paused);

  const handleUpdateWidget = (updated: WidgetInstance) => {
    void commands.upsertWidgetInstance(updated);
  };

  const handleBringToFront = (id: string) => {
    const target = widgets.find((w) => w.id === id);
    if (!target) return;
    const maxZ = widgets.reduce((m, w) => Math.max(m, w.z_index), 10);
    const nextZ = Math.min(38, maxZ + 1);
    if (target.z_index < nextZ) {
      void commands.upsertWidgetInstance({
        ...target,
        z_index: nextZ,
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
  spawnStickyRef.current = handleSpawnSticky;

  const handleSpawnStickyAt = async (clickX: number, clickY: number) => {
    const paletteCycle = ['pastel_yellow', 'sakura', 'mint', 'sky', 'lavender'];
    const palette = paletteCycle[pinnedNotes.length % paletteCycle.length];
    const clampedX = Math.max(16, Math.min(clickX - 110, vpW - 252));
    const clampedY = Math.max(52, Math.min(clickY - 24, vpH - 204));
    await commands.playUiSfx('sticky_peel');
    await commands.spawnStickyNoteAt(clampedX, clampedY, palette);
    await refreshBootstrap();
  };

  const handleQuickWater = async () => {
    await commands.logWellness('water', 250);
    await commands.playUiSfx('water_drop');
    await refreshBootstrap();
    showDesktopToast('Hidrasi Tercatat', '+250ml air putih berhasil ditambahkan ke target harian.');
  };

  const handleToggleWidgetCard = async (widgetType: string) => {
    const visMap = settings.visibility.wallpaper as unknown as Record<string, boolean | undefined>;
    const existing = widgets.find((w) => w.widget_type === widgetType);
    const isCurrentlyShown = Boolean(existing?.is_visible) && visMap[widgetType] !== false;
    const nextVisible = !isCurrentlyShown;

    const nextWallpaperVis = {
      ...settings.visibility.wallpaper,
      [widgetType]: nextVisible,
      ...(widgetType === 'fokus_fm' && nextVisible ? { pomodoro: false } : {}),
    };

    await updateSettings({
      ...settings,
      visibility: {
        ...settings.visibility,
        wallpaper: nextWallpaperVis,
      },
    });

    if (nextVisible) {
      const targetSize = DEFAULT_WIDGET_SIZES[widgetType] ?? { w: 280, h: 204 };
      const maxSpotH = Math.min(targetSize.h, Math.max(120, wallBottomY - 64));
      const obstacles: GridRect[] = [
        ...activeWidgets
          .filter((w) => w.widget_type !== widgetType)
          .map((w) => ({ x: w.pos_x, y: w.pos_y, w: w.width, h: w.height })),
        ...pinnedNotes.map((n) => ({ x: n.pos_x, y: n.pos_y, w: n.width, h: n.height })),
      ];
      const spot = findSmartFreeSlot(
        { w: targetSize.w, h: maxSpotH },
        obstacles,
        { width: vpW, height: Math.max(360, wallBottomY + 40) },
        14,
        [{ x: vpW * 0.3, y: vpH * 0.4, w: vpW * 0.4, h: vpH * 0.34 }],
      );
      if (existing) {
        await commands.upsertWidgetInstance({
          ...existing,
          pos_x: spot.x,
          pos_y: spot.y,
          width: Math.max(existing.width, spot.w),
          height: Math.max(existing.height, spot.h),
          is_visible: true,
          updated_at: Math.floor(Date.now() / 1000),
        });
      } else {
        const profileId =
          widgets[0]?.profile_id || useMochiStore.getState().profiles?.[0]?.id || 'default';
        await commands.upsertWidgetInstance({
          id: crypto.randomUUID(),
          profile_id: profileId,
          monitor_id: 'primary',
          widget_type: widgetType,
          pos_x: spot.x,
          pos_y: spot.y,
          width: spot.w,
          height: spot.h,
          z_index: 22,
          opacity: 0.95,
          is_locked: false,
          is_visible: true,
          config_json: '{}',
          updated_at: Math.floor(Date.now() / 1000),
        });
      }
      if (widgetType === 'fokus_fm') {
        const legacyPomo = widgets.find((w) => w.widget_type === 'pomodoro' && w.is_visible);
        if (legacyPomo) {
          await commands.upsertWidgetInstance({
            ...legacyPomo,
            is_visible: false,
            updated_at: Math.floor(Date.now() / 1000),
          });
        }
      }
    } else if (existing && existing.is_visible) {
      await commands.upsertWidgetInstance({
        ...existing,
        is_visible: false,
        updated_at: Math.floor(Date.now() / 1000),
      });
    }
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
    const keepVis = {
      ...settings.visibility.wallpaper,
      calendar_agenda: true,
      daily_progress: true,
      todo: true,
      fokus_fm: true,
      poster_quote: Boolean(t.hasPoster),
      pomodoro: false,
    };
    await updateSettings({
      ...settings,
      animals: {
        ...settings.animals,
        primary_companion: t.defaultCompanion,
      },
      visibility: {
        ...settings.visibility,
        wallpaper: keepVis,
      },
      wallpaper: {
        ...settings.wallpaper,
        theme_id: t.id,
        base_theme_id: t.id,
        ui_palette: t.uiPalette,
        ui_skin_pack: t.skinPack ?? settings.wallpaper.ui_skin_pack,
        weather_override: t.defaultWeather,
      },
    });
    if (!settings.wallpaper.preserve_layout_on_switch) {
      await autoHealLayoutV4(t, widgets, workArea);
    }
    if (t.category === 'anime') {
      void commands.activateAnimeThemeAudio(t.id);
    }
      setThemePickerOpen(false);
      showDesktopToast('Tema Diterapkan', `Desktop sekarang memakai "${t.name}".`);
      await refreshBootstrap();
  };

  return (
    <div
      ref={overlayRootRef}
      onContextMenu={(e) => {
        const target = e.target as HTMLElement | null;
        if (target && target.closest('input, textarea, select, [contenteditable="true"]')) {
          return;
        }
        e.preventDefault();
        setAddPopoverOpen(false);
        setThemePickerOpen(false);
        setPetPopoverOpen(false);
        setContextMenu({ x: e.clientX, y: e.clientY });
      }}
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
        pointerNorm={pointerNorm}
        parallaxEnabled={settings.wallpaper.parallax_enabled}
      />

      {/* Lightweight GPU-Accelerated 3D Animated Showcase Models */}
      <Animated3DSceneModels
        theme={themeDef}
        animationsEnabled={profile?.animations_enabled !== false}
        calmMode={settings.accessibility.calm_mode}
        performanceMode={performanceMode}
        onModelInteract={(msg) => setCompanionBubble('celebrate', msg, 3200)}
      />

      {/* v6.0 Zero-GC SoA Anime Particle Engine */}
      <ZeroGcParticleCanvas
        preset={themeDef.particlePreset}
        density={settings.wallpaper.particle_density}
        animationsEnabled={profile?.animations_enabled !== false}
        performanceMode={performanceMode}
        powerEco={powerEcoSettings}
      />

      {/* v6.0 Clickable Anime Interactive Center Props */}
      <AnimeInteractivePropsLayer
        theme={themeDef}
        onPropFeedback={(msg) => setCompanionBubble('celebrate', msg, 3200)}
      />

      {/* v7.0 Interactive 3D Desk Surface & Props (Flip Clock, Pomodoro Cube 3D, Lamp, Speaker, Mug) */}
      <Desk3DSurface theme={themeDef} />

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
            extraObstacles={
              vis.sticky_notes !== false
                ? pinnedNotes
                    .filter((n) => n.width > 0 && n.height > 0)
                    .map((n) => ({
                      x: Math.max(10, Math.min(n.pos_x, Math.max(10, vpW - n.width - 10))),
                      y: Math.max(12, Math.min(n.pos_y, Math.max(12, vpH - n.height - 52))),
                      w: n.width,
                      h: n.height,
                    }))
                : []
            }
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

      {/* Inline Categorized Theme Switcher Popover (no jump to Settings/Studio) */}
      {themePickerOpen && (
        <div
          data-hitbox-id="wallpaper_theme_popover"
          data-wallpaper-popover="true"
          className="fixed bottom-14 right-4 z-[65] w-[430px] max-w-[94vw] p-3 rounded-2xl mochi-widget-surface bg-[var(--surface-widget-elevated)] text-[var(--text-primary)] backdrop-blur-xl border border-[var(--border-subtle)] shadow-2xl flex flex-col gap-2"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--text-secondary)] flex items-center gap-1.5">
              <Palette className="w-3.5 h-3.5 text-[var(--accent-primary)]" /> Koleksi Tema ({LAUNCH_THEMES.length})
            </span>
            <button
              type="button"
              onClick={() => setThemePickerOpen(false)}
              className="p-1 rounded-lg hover:bg-[var(--surface-interactive)] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Search Bar */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              value={inlineThemeSearch}
              onChange={(e) => setInlineThemeSearch(e.target.value)}
              placeholder="Cari tema atau anime (misal: Naruto, Frieren, Cyber)..."
              className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-[var(--surface-interactive)] border border-[var(--border-subtle)] text-[11px] text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
            />
          </div>

          {/* Compact Category Filter Strip */}
          <div className="flex items-center gap-1 overflow-x-auto mochi-scroll pb-0.5">
            {THEME_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setInlineThemeCat(cat.id)}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold whitespace-nowrap cursor-pointer transition-colors ${
                  inlineThemeCat === cat.id
                    ? 'bg-[var(--accent-primary)] text-white'
                    : 'bg-[var(--surface-interactive)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <CategorySvgIcon category={cat.id} className="w-3 h-3 shrink-0" />
                <span>{cat.label}</span>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-1.5 max-h-64 overflow-y-auto mochi-scroll pr-0.5">
            {LAUNCH_THEMES.filter((t) => {
              const q = inlineThemeSearch.trim().toLowerCase();
              if (q) {
                const match =
                  t.name.toLowerCase().includes(q) ||
                  (t.animeVibe ?? '').toLowerCase().includes(q) ||
                  t.tagline.toLowerCase().includes(q);
                if (!match) return false;
              }
              const cat = t.category ?? 'living';
              if (inlineThemeCat === 'all') return true;
              if (inlineThemeCat === 'favorites') {
                return useMochiStore.getState().favoriteThemeIds.includes(t.id);
              }
              if (inlineThemeCat === 'minimal_dark') {
                return cat === 'minimal_dark' || t.dayPalette.isDark;
              }
              return cat === inlineThemeCat;
            }).map((t) => {
              const active = t.id === effectiveThemeId;
              return (
                <div
                  key={t.id}
                  onClick={() => void handleSelectThemeInline(t.id)}
                  className={`group flex items-center gap-2 p-1.5 rounded-xl text-left border transition-all cursor-pointer ${
                    active
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/12 ring-1 ring-[var(--accent-primary)]'
                      : 'border-[var(--border-subtle)] bg-[var(--surface-interactive)]/60 hover:bg-[var(--surface-interactive)]'
                  }`}
                >
                  <span className="w-14 h-9 rounded-lg shrink-0 border border-black/10 overflow-hidden relative">
                    <ThemeDesktopMiniPreview theme={t} compact />
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="text-[10.5px] font-bold truncate leading-tight">{t.name}</div>
                    <div className="text-[9.5px] text-[var(--text-muted)] truncate">
                      {t.animeVibe ?? t.styleLabel}
                    </div>
                  </div>
                  {t.category === 'anime' && (
                    <button
                      type="button"
                      title="Dengar preview suara tema anime"
                      onClick={(e) => {
                        e.stopPropagation();
                        void commands.playAnimeCue(t.id, 'pomo_start');
                      }}
                      className="opacity-0 group-hover:opacity-100 p-1 rounded-full bg-[var(--accent-primary)]/15 text-[var(--accent-primary)] hover:bg-[var(--accent-primary)] hover:text-white shrink-0 cursor-pointer"
                    >
                      <Play className="w-2.5 h-2.5 fill-current" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Quick Add Cards & Items Popover from + Tambah ▾ */}
      {addPopoverOpen && (
        <div
          data-hitbox-id="wallpaper_add_popover"
          data-wallpaper-popover="true"
          className="fixed bottom-14 right-4 z-[65] w-[300px] max-w-[92vw] p-3 rounded-2xl mochi-widget-surface bg-[var(--surface-widget-elevated)] text-[var(--text-primary)] backdrop-blur-xl border border-[var(--border-subtle)] shadow-2xl flex flex-col gap-2"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--text-secondary)]">
              Tambah Kartu & Catatan
            </span>
            <button
              type="button"
              onClick={() => setAddPopoverOpen(false)}
              className="p-1 rounded-lg hover:bg-[var(--surface-interactive)] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-3 gap-1">
            <button
              type="button"
              onClick={() => {
                setAddPopoverOpen(false);
                void handleSpawnSticky();
              }}
              className="px-2 py-1.5 rounded-xl bg-amber-500/14 hover:bg-amber-500/24 text-[10.5px] font-bold flex items-center justify-center gap-1 cursor-pointer"
            >
              <StickyNote className="w-3 h-3 text-amber-500" /> Sticky
            </button>
            <button
              type="button"
              onClick={() => {
                setAddPopoverOpen(false);
                void handleQuickAddPhoto();
              }}
              className="px-2 py-1.5 rounded-xl bg-[var(--accent-secondary)]/14 hover:bg-[var(--accent-secondary)]/24 text-[10.5px] font-bold flex items-center justify-center gap-1 cursor-pointer"
            >
              <Camera className="w-3 h-3 text-[var(--accent-secondary)]" /> Foto
            </button>
            <button
              type="button"
              onClick={() => void handleQuickWater()}
              className="px-2 py-1.5 rounded-xl bg-sky-500/14 hover:bg-sky-500/24 text-[10.5px] font-bold flex items-center justify-center gap-1 cursor-pointer"
            >
              <Droplets className="w-3 h-3 text-sky-500" /> +250ml
            </button>
          </div>
          <div className="h-px bg-[var(--border-subtle)]" />
          <div className="grid grid-cols-2 gap-1 max-h-52 overflow-y-auto mochi-scroll pr-0.5">
            {DESKTOP_CARD_CATALOG.map((item) => {
              const visMap = settings.visibility.wallpaper as unknown as Record<string, boolean | undefined>;
              const inst = widgets.find((w) => w.widget_type === item.widgetType);
              const active = Boolean(inst?.is_visible) && visMap[item.widgetType] !== false;
              return (
                <button
                  key={item.widgetType}
                  type="button"
                  onClick={() => void handleToggleWidgetCard(item.widgetType)}
                  className={`flex items-center justify-between gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border cursor-pointer transition-colors ${
                    active
                      ? 'bg-[var(--accent-primary)]/14 border-[var(--accent-primary)]/45 text-[var(--accent-primary)]'
                      : 'bg-[var(--surface-interactive)]/60 border-[var(--border-subtle)] hover:bg-[var(--surface-interactive)]'
                  }`}
                >
                  <span className="truncate">{item.label}</span>
                  {active ? <Check className="w-3 h-3 shrink-0" /> : <Plus className="w-3 h-3 shrink-0 opacity-60" />}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Inline Quick Pet Customization Popover directly on desktop */}
      {petPopoverOpen && (
        <DesktopPetQuickPopover
          onClose={() => setPetPopoverOpen(false)}
          onOpenFullStudio={() => void commands.openDashboardWithView('companions')}
        />
      )}

      {/* Utility Drawer anchored directly inside WallpaperWindow (never floats over other apps) */}
      {utilityOpen && (
        <div
          data-wallpaper-popover="true"
          className="fixed bottom-14 right-4 z-[66]"
        >
          <UtilityDrawer
            open={utilityOpen}
            onClose={() => setUtilityOpen(false)}
            onOpenBreathing={() => {
              setUtilityOpen(false);
              setBreathingOpen(true);
            }}
          />
        </div>
      )}

      {breathingOpen && (
        <GuidedBreathingModal onClose={() => setBreathingOpen(false)} />
      )}

      {/* Auto-Dismissing Feedback Toast for quick desktop actions */}
      {desktopToast && (
        <div className="fixed top-14 right-4 z-[62] pointer-events-none">
          <AutoDismissToastCard
            variant="success"
            title={desktopToast.title}
            message={desktopToast.message}
            durationSec={3.2}
            onDismiss={() => setDesktopToast(null)}
          />
        </div>
      )}

      {/* Fallback Auto-Dismiss Reminder Stack when Always-On-Top Overlay is disabled */}
      {!settings.overlay.enabled && (
        <WellnessAndReminderStack className="fixed bottom-16 right-5 z-[60]" />
      )}

      {/* Unified Studio Pro Floating Glass Action Dock */}
      <div
        ref={bottomBarRef}
        className="fixed bottom-1.5 right-4 z-[50] flex items-center gap-1 p-1 rounded-2xl mochi-widget-surface bg-[var(--surface-widget-elevated)] text-[var(--text-primary)] backdrop-blur-xl border border-[var(--border-subtle)] shadow-xl"
      >
        <button
          type="button"
          data-hitbox-id="wallpaper_add_menu_btn"
          data-wallpaper-dock-btn="true"
          onClick={() => {
            setThemePickerOpen(false);
            setPetPopoverOpen(false);
            setUtilityOpen(false);
            setAddPopoverOpen((v) => !v);
          }}
          className={`px-2.5 py-1 rounded-xl text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer ${
            addPopoverOpen
              ? 'bg-[var(--accent-primary)] text-white'
              : 'bg-[var(--accent-primary)]/15 text-[var(--accent-primary)] hover:bg-[var(--accent-primary)]/25'
          }`}
          title="Tambah atau sembunyikan kartu di layar desktop"
        >
          <Plus className="w-3.5 h-3.5" /> Tambah <ChevronUp className="w-3 h-3 opacity-80" />
        </button>

        {vis.sticky_spawner && (
          <button
            type="button"
            data-hitbox-id="wallpaper_sticky_spawner"
            onClick={() => void handleSpawnSticky()}
            className="mochi-tactile-btn px-2.5 py-1 rounded-xl bg-[var(--accent-primary)] text-white text-[11px] font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
            title="Tambah Sticky Note Baru (Ctrl+N)"
          >
            <StickyNote className="w-3.5 h-3.5" /> + Sticky
          </button>
        )}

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
          data-hitbox-id="wallpaper_theme_btn"
          data-wallpaper-dock-btn="true"
          onClick={() => {
            setAddPopoverOpen(false);
            setPetPopoverOpen(false);
            setUtilityOpen(false);
            setThemePickerOpen((v) => !v);
          }}
          className={`px-2.5 py-1 rounded-xl text-[11px] font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
            themePickerOpen
              ? 'bg-[var(--accent-primary)]/18 text-[var(--accent-primary)] ring-1 ring-[var(--accent-primary)]/40'
              : 'hover:bg-[var(--surface-interactive)]'
          }`}
          title="Ganti tema langsung di wallpaper tanpa membuka Settings"
        >
          <Palette className="w-3.5 h-3.5 text-[var(--accent-primary)]" /> Tema
        </button>

        <button
          type="button"
          data-hitbox-id="wallpaper_pet_btn"
          data-wallpaper-dock-btn="true"
          onClick={() => {
            setAddPopoverOpen(false);
            setThemePickerOpen(false);
            setUtilityOpen(false);
            setPetPopoverOpen((v) => !v);
          }}
          className={`px-2.5 py-1 rounded-xl text-[11px] font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
            petPopoverOpen
              ? 'bg-[var(--accent-primary)]/18 text-[var(--accent-primary)] ring-1 ring-[var(--accent-primary)]/40'
              : 'hover:bg-[var(--surface-interactive)]'
          }`}
          title="Kustomisasi kucing, warna bulu, aksesori & hewan lain"
        >
          <PawPrint className="w-3.5 h-3.5 text-[var(--accent-primary)]" /> Pet
        </button>

        <button
          type="button"
          data-hitbox-id="wallpaper_utility_btn"
          data-wallpaper-dock-btn="true"
          onClick={() => {
            setAddPopoverOpen(false);
            setThemePickerOpen(false);
            setPetPopoverOpen(false);
            setUtilityOpen((v) => !v);
          }}
          className={`px-2.5 py-1 rounded-xl text-[11px] font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
            utilityOpen
              ? 'bg-[var(--accent-primary)]/18 text-[var(--accent-primary)] ring-1 ring-[var(--accent-primary)]/40'
              : 'hover:bg-[var(--surface-interactive)]'
          }`}
          title="Buka panel Utilitas (Mixer, Hidrasi, Habit, Countdown, Sistem)"
        >
          <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--accent-primary)]" /> Utilitas
        </button>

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

      {/* Right-click Desktop Context Menu */}
      {contextMenu && (
        <DesktopContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          onClose={() => setContextMenu(null)}
          widgets={widgets}
          visibleMatrix={settings.visibility.wallpaper as unknown as Record<string, boolean | undefined>}
          onToggleWidget={handleToggleWidgetCard}
          onSpawnStickyAt={handleSpawnStickyAt}
          onQuickAddPhoto={handleQuickAddPhoto}
          onQuickWater={handleQuickWater}
          onOpenThemePicker={() => {
            setAddPopoverOpen(false);
            setPetPopoverOpen(false);
            setThemePickerOpen(true);
          }}
          onOpenPetCustomizer={() => {
            setAddPopoverOpen(false);
            setThemePickerOpen(false);
            setPetPopoverOpen(true);
          }}
          onTidyLayout={async () => {
            await autoHealLayoutV4(themeDef, widgets, workArea);
            await refreshBootstrap();
            showDesktopToast('Tata Letak Rapi', 'Semua kartu Bento disusun ulang tanpa tumpang tindih.');
          }}
          onToggleEditMode={() => setEditLayoutMode(!editLayoutMode)}
          editLayoutMode={editLayoutMode}
          onOpenStudio={() => void commands.openDashboardWithView('overview')}
        />
      )}

      {/* Inline 2-Page Open Book Journal Modal directly over Wallpaper (no jump to Studio!) */}
      <OpenBookJournalModal />

      {/* Floating Canvas Studio Toolbar when Editing Layout / Resizing */}
      {editLayoutMode && (
        <div className="fixed top-3 left-1/2 -translate-x-1/2 z-[68] px-3.5 py-2 rounded-2xl mochi-widget-surface border border-[var(--accent-primary)]/40 shadow-2xl flex items-center gap-2 flex-wrap max-w-[92vw]">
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

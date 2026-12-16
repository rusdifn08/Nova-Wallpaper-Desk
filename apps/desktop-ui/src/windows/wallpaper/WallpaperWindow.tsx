import React, { useEffect, useMemo, useRef } from 'react';
import { BookOpen, Check, LayoutGrid, Plus, Settings, Sparkles, StickyNote } from 'lucide-react';
import { commands, type HitboxRect, type Note, type WidgetInstance } from '../../bindings';
import { CompanionAvatar, type CompanionMoodState } from '../../companions/CompanionAvatar';
import { RoamingAnimalsLayer } from '../../companions/RoamingAnimalsLayer';
import { RoamingTaskbarPet } from '../../companions/RoamingTaskbarPet';
import { GreetingBubblePill, SeasonalNudgeBadge } from '../../components/craft/CraftHardware';
import { DecorativeStickerLayer } from '../../components/craft/DecorativeStickerLayer';
import { applySkinToDocument, computeSafeBoundsJs } from '../../design-system/applySkin';
import { useMochiStore } from '../../store/useMochiStore';
import { CraftMaterialOverlays } from '../../themes/materials/CraftMaterialOverlays';
import { getThemeDef } from '../../themes/themeCatalog';
import { WallpaperCanvas } from '../../themes/WallpaperCanvas';
import { MochiWidgetContainer } from '../../widgets/MochiWidgetContainer';
import { PhotoWallBoardLayer } from '../../widgets/photo-wall/PhotoWallBoardLayer';
import { renderWidgetContent, StickyNoteCard } from '../../widgets/WallpaperWidgets';
import { OpenBookJournalModal } from '../journal/OpenBookJournalModal';
import { OnboardingWizard } from '../onboarding/OnboardingWizard';
import { CozySettingsStudioModal } from '../settings-studio/CozySettingsStudioModal';

const ALL_WIDGET_TYPES = [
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
    lastCompletedTaskStamp,
    journalOpen,
    setEditLayoutMode,
    setJournalOpen,
    setSettingsStudioOpen,
    setOnboardingOpen,
    toggleInteractiveWallpaper,
    setCompanionBubble,
    updateSettings,
    refreshBootstrap,
  } = useMochiStore();

  const overlayRootRef = useRef<HTMLDivElement>(null);
  const onboardPromptedRef = useRef(false);

  const equippedItems = useMemo(
    () => inventory.filter((i) => i.is_equipped).map((i) => i.item_key),
    [inventory],
  );

  // Determine effective UI theme palette + skin pack tokens
  const themeDef = getThemeDef(settings?.wallpaper.theme_id ?? 'mochi_cat_cafe');
  useEffect(() => {
    applySkinToDocument(themeDef, settings, profile?.animations_enabled !== false);
  }, [themeDef, settings, profile?.animations_enabled]);

  // Trigger onboarding wizard once for brand-new users
  useEffect(() => {
    if (ready && profile && profile.onboarding_completed === false && !onboardPromptedRef.current) {
      onboardPromptedRef.current = true;
      setOnboardingOpen(true);
    }
  }, [ready, profile, setOnboardingOpen]);

  // Ctrl+J shortcut for Open-Book Journal
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'j') {
        e.preventDefault();
        setJournalOpen(!journalOpen);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [journalOpen, setJournalOpen]);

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
  const activeWidgets = widgets
    .filter((w) => w.is_visible && isWidgetVisibleByMatrix(w.widget_type))
    .map((w) => ({
      ...w,
      pos_x: Math.max(safeBounds.x, Math.min(w.pos_x, safeBounds.x + Math.max(0, safeBounds.width - w.width))),
      pos_y: Math.max(safeBounds.y, Math.min(w.pos_y, safeBounds.y + Math.max(0, safeBounds.height - w.height))),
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
    commands.upsertWidgetInstance(updated);
  };

  const handleSaveNote = (updated: Note) => {
    commands.upsertNote({
      id: updated.id,
      title: updated.title,
      content_md: updated.content_md,
      note_type: updated.note_type,
      paper_style: updated.paper_style,
      is_pinned: updated.is_pinned_to_wallpaper,
      pos_x: updated.pos_x,
      pos_y: updated.pos_y,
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
          className="pointer-events-none absolute border-2 border-dashed border-[var(--accent-primary)]/55 rounded-2xl z-30"
          style={{
            left: `${safeBounds.x}px`,
            top: `${safeBounds.y}px`,
            width: `${safeBounds.width}px`,
            height: `${safeBounds.height}px`,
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
            editing={editLayoutMode}
            dimmed={dimmedForFocus && !keepFull}
            globalOpacity={settings.wallpaper.widget_opacity}
            onUpdateWidget={handleUpdateWidget}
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
          onClick={() => setEditLayoutMode(!editLayoutMode)}
          className="px-3 py-1.5 rounded-full mochi-widget-surface text-xs font-semibold flex items-center gap-1.5 hover:scale-105 transition-transform cursor-pointer"
          title="Edit Wallpaper Widget Layout"
        >
          {editLayoutMode ? <Check className="w-3.5 h-3.5 text-[var(--status-success)]" /> : <LayoutGrid className="w-3.5 h-3.5" />}
          {editLayoutMode ? 'Done Editing' : 'Edit Layout'}
        </button>

        <button
          type="button"
          onClick={() => commands.openDashboardWindow()}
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
            Exit Focus Layer (Ctrl+Shift+W)
          </button>
        )}
      </div>

      {/* Subtle Top-Right Quick Gear, Seasonal Nudge & Journal Trigger */}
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
          data-hitbox-id="wallpaper_journal_btn"
          onClick={() => {
            commands.playUiSfx('page_flip');
            setJournalOpen(true);
          }}
          className="px-3 py-1.5 rounded-full mochi-widget-surface text-xs font-semibold flex items-center gap-1.5 hover:scale-105 transition-transform cursor-pointer"
          title="Buka Jurnal 2 Halaman (Ctrl+J)"
        >
          <BookOpen className="w-3.5 h-3.5 text-[var(--accent-primary)]" /> Jurnal ✎
        </button>
        <button
          type="button"
          data-hitbox-id="wallpaper_settings_gear"
          onClick={() => setSettingsStudioOpen(true)}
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

      <OpenBookJournalModal />
      <CozySettingsStudioModal />
      <OnboardingWizard />

      {/* Add Widget Bar when Editing */}
      {editLayoutMode && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-40 px-4 py-2 rounded-full mochi-widget-surface flex items-center gap-2 flex-wrap max-w-[90vw]">
          <span className="text-xs font-bold text-[var(--accent-primary)]">Add Widget:</span>
          {ALL_WIDGET_TYPES.map((wt) => (
            <button
              key={wt}
              type="button"
              onClick={() => addMissingWidget(wt)}
              className="px-2.5 py-1 rounded-full bg-[var(--surface-interactive)] hover:bg-[var(--accent-primary)] hover:text-white text-[11px] font-medium flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3 h-3" /> {wt.replace('_', ' ')}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

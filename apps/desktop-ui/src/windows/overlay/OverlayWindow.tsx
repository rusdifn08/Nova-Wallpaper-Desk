import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AppWindow, BookOpen, CalendarDays, Droplets, Eye, Flame, LayoutGrid, Pause, Play, Radio, Settings, Sparkles, Wind, X } from 'lucide-react';
import { commands, type HitboxRect } from '../../bindings';
import { CompanionAvatar, type CompanionMoodState } from '../../companions/CompanionAvatar';
import { RoamingAnimalsLayer } from '../../companions/RoamingAnimalsLayer';
import { RoamingTaskbarPet } from '../../companions/RoamingTaskbarPet';
import { applySkinToDocument } from '../../design-system/applySkin';
import { useMochiStore } from '../../store/useMochiStore';
import { getThemeDef } from '../../themes/themeCatalog';
import { AppGenreFoldersWidget } from '../../widgets/apps/AppGenreFoldersWidget';
import { GuidedBreathingModal } from '../../widgets/WallpaperWidgets';

function fmtMinSec(sec: number): string {
  const s = Math.max(0, sec);
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export const OverlayWindow: React.FC = () => {
  const {
    ready,
    profile,
    inventory,
    settings,
    pomodoro,
    tasks,
    habits,
    wellness,
    countdowns,
    checkin,
    systemMetrics,
    performanceMode,
    pointerNorm,
    companionMood,
    companionSpeech,
    activeDistraction,
    activeWellnessReminder,
    activeCalendarReminder,
    roamingPet,
    dailyProgress,
    calendarEvents,
    lastCompletedTaskStamp,
    editLayoutMode,
    setEditLayoutMode,
    clearDistraction,
    clearWellnessReminder,
    clearCalendarReminder,
    setCompanionBubble,
  } = useMochiStore();

  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [appsDrawerOpen, setAppsDrawerOpen] = useState(false);
  const [showBreathing, setShowBreathing] = useState(false);
  const [clockText, setClockText] = useState('');
  const rootRef = useRef<HTMLDivElement>(null);
  const animalBoxesRef = useRef<{ id: string; x: number; y: number; w: number; h: number }[]>([]);
  const roamingPetBoxRef = useRef<{ id: string; x: number; y: number; w: number; h: number } | null>(null);

  const equippedItems = useMemo(
    () => inventory.filter((i) => i.is_equipped).map((i) => i.item_key),
    [inventory],
  );

  const themeDef = getThemeDef(settings?.wallpaper.theme_id ?? 'mochi_cat_cafe');

  useEffect(() => {
    applySkinToDocument(themeDef, settings);
  }, [themeDef, settings]);

  useEffect(() => {
    const upd = () => {
      const d = new Date();
      setClockText(
        `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`,
      );
    };
    upd();
    const id = setInterval(upd, 1000);
    return () => clearInterval(id);
  }, []);

  // Push exact bounding boxes of compact overlay elements to Rust so everything else stays click-through!
  useEffect(() => {
    const pushHitboxes = () => {
      const root = rootRef.current;
      if (!root) return;
      const boxes: HitboxRect[] = [];
      root.querySelectorAll<HTMLElement>('[data-overlay-hitbox]').forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) {
          boxes.push({
            widget_id: el.dataset.overlayHitbox || 'overlay_item',
            monitor_id: 'primary',
            x: r.left,
            y: r.top,
            width: r.width,
            height: r.height,
          });
        }
      });
      for (const ab of animalBoxesRef.current) {
        boxes.push({
          widget_id: ab.id,
          monitor_id: 'primary',
          x: ab.x,
          y: ab.y,
          width: ab.w,
          height: ab.h,
        });
      }
      if (roamingPetBoxRef.current) {
        const pb = roamingPetBoxRef.current;
        boxes.push({
          widget_id: pb.id,
          monitor_id: 'primary',
          x: pb.x,
          y: pb.y,
          width: pb.w,
          height: pb.h,
        });
      }
      commands.syncOverlayHitboxes('primary', boxes);
    };

    const timer = setInterval(pushHitboxes, 120);
    const ro = new ResizeObserver(pushHitboxes);
    if (rootRef.current) ro.observe(rootRef.current);
    pushHitboxes();
    return () => {
      clearInterval(timer);
      ro.disconnect();
    };
  }, [settings, pomodoro, activeDistraction, activeWellnessReminder, activeCalendarReminder, roamingPet, appsDrawerOpen, showBreathing]);

  if (!ready || !settings || !settings.overlay.enabled) {
    return <div className="w-full h-full bg-transparent" />;
  }

  if (settings.overlay.hide_on_fullscreen && performanceMode === 'paused_0') {
    return <div className="w-full h-full bg-transparent" />;
  }

  const vis = settings.visibility.overlay;
  const ov = settings.overlay;
  const isGhostFade = ov.click_mode === 'auto_dodge' && ov.auto_fade_on_hover;

  const companionAnchorClass = (() => {
    switch (ov.placement) {
      case 'corners':
        return 'bottom-2 right-5';
      case 'edges':
        return 'top-1/2 -translate-y-1/2 right-4';
      case 'free_roam':
        return 'bottom-2 left-12';
      default: // taskbar_ledge
        return 'bottom-1 right-6';
    }
  })();

  const effectiveMood: CompanionMoodState =
    companionSpeech || companionMood === 'petted' || companionMood === 'celebrate' || companionMood === 'nudging'
      ? companionMood
      : pomodoro?.is_running
      ? pomodoro.mode === 'short_break' || pomodoro.mode === 'long_break'
        ? 'break'
        : 'focusing'
      : 'idle';

  const topTask = tasks.find((t) => t.status !== 'done');
  const nextHabit = habits.find((h) => !h.today_completed);
  const nextCountdown = countdowns[0];
  const todayKey = new Date().toISOString().slice(0, 10);
  const nextTodayEvent = calendarEvents.find((ev) => ev.local_date_key === todayKey);
  const waterPct = Math.min(
    100,
    Math.round(((wellness?.water_today_ml ?? 0) / Math.max(1, wellness?.water_goal_ml ?? 2000)) * 100),
  );

  const hudBaseOpacity = ov.opacity;
  const cardOpacity = (id: string) =>
    isGhostFade && hoveredId === id ? 0.18 : hudBaseOpacity;

  return (
    <div ref={rootRef} className="relative w-full h-full bg-transparent overflow-hidden pointer-events-none">
      {/* Roaming Animated Animals perched along the Taskbar / Work Area */}
      <RoamingAnimalsLayer
        animals={settings.animals}
        surface="overlay"
        paused={performanceMode === 'paused_0'}
        calmMode={settings.accessibility.calm_mode}
        onRegisterHitboxes={(rects) => {
          animalBoxesRef.current = rects;
        }}
        onAnimalClick={(kind) => {
          commands.playUiSfx('mascot_purr');
          setCompanionBubble('petted', `Cute ${kind.replace('_', ' ')} says hi!`, 2500);
        }}
      />

      {/* Roaming Taskbar Pet (v3.0 Interactive Drag-and-Drop, FSM & Emote Bubbles) */}
      {roamingPet?.is_enabled && (
        <RoamingTaskbarPet
          config={roamingPet}
          isFocusing={Boolean(pomodoro?.is_running && !pomodoro.is_paused)}
          performanceMode={performanceMode}
          animationsEnabled={profile?.animations_enabled !== false}
          celebrateStamp={lastCompletedTaskStamp}
          language={settings.accessibility.language}
          onReportHitbox={(rect) => {
            roamingPetBoxRef.current = rect;
          }}
        />
      )}

      {/* Primary Floating Companion (Perched cleanly on the taskbar ledge or corner) */}
      {vis.companion && settings.animals.show_on_overlay && (
        <div
          data-overlay-hitbox="pet_primary_companion"
          className={`pointer-events-auto absolute ${companionAnchorClass} z-30 transition-opacity duration-200`}
          style={{ opacity: ov.opacity }}
        >
          <CompanionAvatar
            species={settings.animals.primary_companion || profile?.active_companion_id || 'mochi_cat'}
            moodState={effectiveMood}
            equippedItems={equippedItems}
            pointerNorm={pointerNorm}
            speechBubble={ov.show_speech_bubbles ? companionSpeech : null}
            scale={ov.scale * 0.86}
            calmMode={settings.accessibility.calm_mode}
            onPet={() => commands.petCompanion()}
          />
        </div>
      )}

      {/* Sleek Professional Top-Right Floating Command Bar + Quick App Dock */}
      <div
        className="absolute top-3 right-4 z-30 flex flex-col items-end gap-2"
        style={{ transform: `scale(${ov.scale})`, transformOrigin: 'top right' }}
      >
        <div
          data-overlay-hitbox="hud_command_dock"
          onMouseEnter={() => setHoveredId('dock')}
          onMouseLeave={() => setHoveredId(null)}
          style={{ opacity: cardOpacity('dock') }}
          className="pointer-events-auto flex items-center gap-1.5 px-2.5 py-1.5 rounded-2xl mochi-widget-surface backdrop-blur-md border border-[var(--border-subtle)] shadow-lg transition-opacity duration-200"
        >
          {/* Compact Pomodoro Pill */}
          {vis.pomodoro && (
            <div className="flex items-center gap-1.5 pr-1.5 border-r border-[var(--border-subtle)] text-xs font-bold">
              <span
                className={`w-2 h-2 rounded-full ${
                  pomodoro?.is_running && !pomodoro.is_paused
                    ? 'bg-[var(--accent-primary)] animate-pulse'
                    : 'bg-[var(--text-muted)]/45'
                }`}
              />
              <span className="tabular-nums">
                {fmtMinSec(
                  pomodoro?.mode === 'flowtime'
                    ? pomodoro.elapsed_sec
                    : pomodoro?.remaining_sec ?? 25 * 60,
                )}
              </span>
              <button
                type="button"
                onClick={() =>
                  pomodoro?.is_running
                    ? commands.pauseResumePomodoro()
                    : commands.startPomodoro('pomodoro', null, null, null)
                }
                className="p-1 rounded-lg bg-[var(--accent-primary)] text-white cursor-pointer hover:brightness-110"
                title="Mulai / Jeda Fokus"
              >
                {pomodoro?.is_running && !pomodoro.is_paused ? (
                  <Pause className="w-3 h-3" />
                ) : (
                  <Play className="w-3 h-3 fill-current" />
                )}
              </button>
            </div>
          )}

          {/* Quick Genre App Folders Drawer Trigger */}
          {vis.app_folders && (
            <button
              type="button"
              onClick={() => setAppsDrawerOpen((v) => !v)}
              className={`px-2 py-1 rounded-xl text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors ${
                appsDrawerOpen
                  ? 'bg-[var(--accent-primary)] text-white'
                  : 'hover:bg-[var(--surface-interactive)]'
              }`}
              title="Buka Folder Aplikasi & Game (Always-On-Top)"
            >
              <AppWindow className="w-3.5 h-3.5" />
              <span>Apps</span>
            </button>
          )}

          {/* Quick Edit Canvas / Layout Toggle */}
          <button
            type="button"
            onClick={() => setEditLayoutMode(!editLayoutMode)}
            className={`px-2 py-1 rounded-xl text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors ${
              editLayoutMode
                ? 'bg-[var(--accent-primary)] text-white shadow-xs'
                : 'hover:bg-[var(--surface-interactive)]'
            }`}
            title="Atur Ukuran & Posisi Semua Kartu Desktop"
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>{editLayoutMode ? 'Selesai' : 'Layout'}</span>
          </button>

          {/* Quick Journal & Studio Triggers (Opens Foreground Dashboard) */}
          <button
            type="button"
            onClick={() => void commands.openDashboardWithView('journal')}
            className="p-1.5 rounded-xl hover:bg-[var(--surface-interactive)] cursor-pointer"
            title="Buka Jurnal 2 Halaman"
          >
            <BookOpen className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
          </button>
          <button
            type="button"
            onClick={() => void commands.openDashboardWithView('settings_studio')}
            className="p-1.5 rounded-xl hover:bg-[var(--surface-interactive)] cursor-pointer"
            title="Buka Pengaturan NovaWalldesk"
          >
            <Settings className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Sleek Floating App Genre Folders Popover */}
        {vis.app_folders && appsDrawerOpen && (
          <div
            data-overlay-hitbox="hud_apps_drawer"
            className="pointer-events-auto w-[410px] max-w-[92vw] p-3.5 rounded-2xl mochi-widget-surface backdrop-blur-md border border-[var(--border-subtle)] shadow-2xl"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--text-secondary)]">
                Folder Aplikasi Cepat
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setAppsDrawerOpen(false);
                    void commands.openDashboardWithView('apps');
                  }}
                  className="text-[10px] font-bold text-[var(--accent-primary)] hover:underline cursor-pointer"
                >
                  Kelola Semua
                </button>
                <button
                  type="button"
                  onClick={() => setAppsDrawerOpen(false)}
                  className="p-0.5 rounded hover:bg-black/10 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <AppGenreFoldersWidget
              compact
              onLaunched={() => setAppsDrawerOpen(false)}
            />
          </div>
        )}

        {vis.clock && (
          <div
            data-overlay-hitbox="hud_clock"
            onMouseEnter={() => setHoveredId('clock')}
            onMouseLeave={() => setHoveredId(null)}
            style={{ opacity: cardOpacity('clock') }}
            className="pointer-events-auto px-3 py-1 rounded-full mochi-widget-surface backdrop-blur-md border border-[var(--border-subtle)] text-[11px] font-bold tabular-nums flex items-center gap-2 transition-opacity duration-200"
          >
            <span>{clockText}</span>
            <span className="text-[var(--accent-warm)]">🪙 {profile?.focus_coins ?? 0}</span>
          </div>
        )}

        {vis.todo && topTask && (
          <button
            type="button"
            data-overlay-hitbox="hud_todo"
            onMouseEnter={() => setHoveredId('todo')}
            onMouseLeave={() => setHoveredId(null)}
            onClick={() => commands.completeTask(topTask.id)}
            style={{ opacity: cardOpacity('todo') }}
            className="pointer-events-auto px-3 py-1.5 rounded-2xl mochi-widget-surface text-xs max-w-[230px] flex items-center gap-2 transition-opacity duration-200 cursor-pointer"
            title="Click to complete top quest"
          >
            <Sparkles className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
            <span className="truncate">{topTask.title}</span>
          </button>
        )}

        {vis.wellness && (
          <div
            data-overlay-hitbox="hud_wellness"
            onMouseEnter={() => setHoveredId('wellness')}
            onMouseLeave={() => setHoveredId(null)}
            style={{ opacity: cardOpacity('wellness') }}
            className="pointer-events-auto px-3 py-1.5 rounded-full mochi-widget-surface text-xs flex items-center gap-2 transition-opacity duration-200"
          >
            <button
              type="button"
              onClick={() => commands.logWellness('water', 250)}
              className="flex items-center gap-1 hover:text-[var(--status-info)] cursor-pointer tabular-nums"
              title="Click to log +250ml water"
            >
              <Droplets className="w-3.5 h-3.5 text-[var(--status-info)]" />
              {waterPct}%
            </button>
            <span className="opacity-30">|</span>
            <button
              type="button"
              onClick={() => setShowBreathing(true)}
              className="flex items-center gap-1 hover:text-[var(--accent-secondary)] cursor-pointer"
              title="Guided Breathing"
            >
              <Wind className="w-3.5 h-3.5 text-[var(--accent-secondary)]" /> Breathe
            </button>
          </div>
        )}

        {vis.habits && nextHabit && (
          <button
            type="button"
            data-overlay-hitbox="hud_habit"
            onClick={() => commands.logHabitToday(nextHabit.id, 1, false)}
            style={{ opacity: hudBaseOpacity }}
            className="pointer-events-auto px-3 py-1.5 rounded-full mochi-widget-surface text-xs flex items-center gap-1.5 cursor-pointer"
          >
            <Flame className="w-3.5 h-3.5 text-[var(--accent-warm)]" />
            <span className="truncate max-w-[160px]">{nextHabit.title}</span>
          </button>
        )}

        {vis.system_monitor && systemMetrics && (
          <div
            data-overlay-hitbox="hud_sys"
            style={{ opacity: hudBaseOpacity }}
            className="pointer-events-auto px-3 py-1 rounded-full mochi-widget-surface text-[11px] tabular-nums"
          >
            CPU {systemMetrics.cpu_percent.toFixed(0)}% · RAM{' '}
            {Math.round((systemMetrics.ram_used_mb / Math.max(1, systemMetrics.ram_total_mb)) * 100)}%
          </div>
        )}

        {vis.countdown && nextCountdown && (
          <div
            data-overlay-hitbox="hud_countdown"
            style={{ opacity: hudBaseOpacity }}
            className="pointer-events-auto px-3 py-1 rounded-full mochi-widget-surface text-[11px] tabular-nums"
          >
            ⏳ {nextCountdown.title}:{' '}
            {Math.max(0, Math.ceil((nextCountdown.target_at - Date.now()) / 86_400_000))}d
          </div>
        )}

        {vis.daily_intention && checkin?.morning_intention && (
          <div
            data-overlay-hitbox="hud_intention"
            style={{ opacity: hudBaseOpacity }}
            className="pointer-events-auto px-3 py-1.5 rounded-2xl mochi-widget-surface text-[11px] max-w-[230px] truncate"
          >
            🎯 {checkin.morning_intention}
          </div>
        )}

        {vis.fokus_fm && (
          <div
            data-overlay-hitbox="hud_fokus_fm"
            style={{ opacity: hudBaseOpacity }}
            className="pointer-events-auto px-3 py-1 rounded-full mochi-widget-surface text-[11px] font-semibold flex items-center gap-1.5 tabular-nums"
          >
            <Radio className="w-3 h-3 text-[var(--accent-primary)]" />
            <span>fokus fm</span>
            <span className="opacity-75">
              {fmtMinSec(
                pomodoro?.mode === 'flowtime'
                  ? pomodoro.elapsed_sec
                  : pomodoro?.remaining_sec ?? 25 * 60,
              )}
            </span>
          </div>
        )}

        {vis.daily_progress && dailyProgress && (
          <div
            data-overlay-hitbox="hud_daily_progress"
            style={{ opacity: hudBaseOpacity }}
            className="pointer-events-auto px-3 py-1 rounded-full mochi-widget-surface text-[11px] font-semibold flex items-center gap-1.5 tabular-nums"
          >
            <BookOpen className="w-3 h-3 text-[var(--accent-secondary)]" />
            <span>
              {dailyProgress.tasks_completed_today} selesai ·{' '}
              {dailyProgress.focus_minutes_today}m
            </span>
          </div>
        )}

        {vis.calendar_agenda && nextTodayEvent && (
          <div
            data-overlay-hitbox="hud_calendar_agenda"
            style={{ opacity: hudBaseOpacity }}
            className="pointer-events-auto px-3 py-1 rounded-full mochi-widget-surface text-[11px] font-semibold flex items-center gap-1.5 max-w-[240px]"
          >
            <CalendarDays className="w-3 h-3 text-[var(--accent-primary)] shrink-0" />
            <span className="truncate">{nextTodayEvent.title}</span>
          </div>
        )}

        {vis.poster_quote && profile?.poster_quote && (
          <div
            data-overlay-hitbox="hud_poster_quote"
            style={{ opacity: hudBaseOpacity }}
            className="pointer-events-auto px-3 py-1 rounded-2xl mochi-widget-surface text-[11px] italic max-w-[230px] truncate"
          >
            “{profile.poster_quote}”
          </div>
        )}
      </div>

      {/* Gentle Distraction Shield Peek Nudge */}
      {activeDistraction && (
        <div
          data-overlay-hitbox="distraction_nudge"
          className="pointer-events-auto absolute bottom-20 right-6 z-40 w-72 p-3.5 rounded-2xl mochi-widget-surface border-2 border-[var(--accent-primary)] shadow-xl"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="text-xs font-bold text-[var(--accent-primary)]">
              Psst! Stay Cozy &amp; Focused
            </div>
            <button type="button" onClick={clearDistraction} className="opacity-60 hover:opacity-100 cursor-pointer">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="text-xs text-[var(--text-secondary)] mt-1">
            Detected <strong>{activeDistraction.app_name}</strong> while{' '}
            {Math.ceil(activeDistraction.remaining_pomo_sec / 60)}m remain in your focus session.
          </p>
          <div className="flex gap-2 mt-2.5">
            <button
              type="button"
              onClick={clearDistraction}
              className="flex-1 py-1.5 rounded-xl bg-[var(--accent-primary)] text-white text-xs font-semibold cursor-pointer"
            >
              Back to Focus
            </button>
            <button
              type="button"
              onClick={async () => {
                await commands.snoozeDistractionShield(5);
                clearDistraction();
              }}
              className="px-3 py-1.5 rounded-xl bg-[var(--surface-interactive)] text-xs font-medium cursor-pointer"
            >
              Snooze 5m
            </button>
          </div>
        </div>
      )}

      {/* Gentle Wellness Corner Reminder (Water / 20-20-20 Eye Care / Stretch) */}
      {activeWellnessReminder && (
        <div
          data-overlay-hitbox="wellness_nudge"
          className="pointer-events-auto absolute bottom-5 left-5 z-40 w-72 p-3 rounded-2xl mochi-widget-surface border border-[var(--accent-secondary)] shadow-lg"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold flex items-center gap-1.5 text-[var(--accent-secondary)]">
              <Eye className="w-3.5 h-3.5" /> {activeWellnessReminder.title}
            </span>
            <button type="button" onClick={clearWellnessReminder} className="opacity-60 hover:opacity-100 cursor-pointer">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="text-xs text-[var(--text-secondary)] mt-1">{activeWellnessReminder.message}</p>
          <button
            type="button"
            onClick={async () => {
              if (activeWellnessReminder.reminder_type === 'water') {
                await commands.logWellness('water', 250);
              } else if (activeWellnessReminder.reminder_type === 'eye_care') {
                await commands.logWellness('eye_care', 20);
              } else if (activeWellnessReminder.reminder_type === 'stretch') {
                await commands.logWellness('stretch', 30);
              }
              clearWellnessReminder();
            }}
            className="mt-2 px-3 py-1 rounded-xl bg-[var(--accent-secondary)] text-white text-xs font-semibold cursor-pointer"
          >
            Done!
          </button>
        </div>
      )}

      {/* Gentle Calendar Event Reminder Nudge */}
      {activeCalendarReminder && (
        <div
          data-overlay-hitbox="calendar_reminder_nudge"
          className="pointer-events-auto absolute bottom-20 left-5 z-40 w-72 p-3 rounded-2xl mochi-widget-surface border border-[var(--accent-primary)] shadow-lg"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold flex items-center gap-1.5 text-[var(--accent-primary)]">
              <CalendarDays className="w-3.5 h-3.5" /> Pengingat Agenda
            </span>
            <button type="button" onClick={clearCalendarReminder} className="opacity-60 hover:opacity-100 cursor-pointer">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="text-xs font-semibold mt-1">{activeCalendarReminder.title}</p>
          <p className="text-[11px] text-[var(--text-secondary)]">
            Mulai dalam {Math.max(0, activeCalendarReminder.minutes_until)} menit
          </p>
        </div>
      )}

      {showBreathing && (
        <div data-overlay-hitbox="breathing_modal" className="pointer-events-auto">
          <GuidedBreathingModal onClose={() => setShowBreathing(false)} />
        </div>
      )}
    </div>
  );
};

import React, { useEffect, useRef, useState } from 'react';
import {
  AppWindow,
  CalendarDays,
  Eye,
  LayoutGrid,
  Pause,
  Play,
  Settings,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { commands, type HitboxRect } from '../../bindings';
import { RoamingAnimalsLayer } from '../../companions/RoamingAnimalsLayer';
import { applySkinToDocument } from '../../design-system/applySkin';
import { useMochiStore } from '../../store/useMochiStore';
import { resolveEffectiveThemeId } from '../../themes/seasonalResolver';
import { getThemeDef } from '../../themes/themeCatalog';
import { DesktopFolderDock } from '../../widgets/app-vault/DesktopFolderDock';
import { AppGenreFoldersWidget } from '../../widgets/apps/AppGenreFoldersWidget';
import { ProPetCanvas } from '../../widgets/roaming-pet/ProPetCanvas';
import { UtilityDrawer } from '../../widgets/utility/UtilityDrawer';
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
    settings,
    pomodoro,
    performanceMode,
    activeDistraction,
    activeWellnessReminder,
    activeCalendarReminder,
    roamingPet,
    lastCompletedTaskStamp,
    editLayoutMode,
    setEditLayoutMode,
    clearDistraction,
    clearWellnessReminder,
    clearCalendarReminder,
    setCompanionBubble,
  } = useMochiStore();

  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [activeDrawer, setActiveDrawer] = useState<'none' | 'apps' | 'utility'>('none');
  const [showBreathing, setShowBreathing] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const animalBoxesRef = useRef<{ id: string; x: number; y: number; w: number; h: number }[]>([]);
  const roamingPetBoxRef = useRef<{ id: string; x: number; y: number; w: number; h: number } | null>(null);

  const { effectiveThemeId } = resolveEffectiveThemeId(settings);
  const themeDef = getThemeDef(effectiveThemeId);

  useEffect(() => {
    applySkinToDocument(themeDef, settings, profile?.animations_enabled !== false);
  }, [themeDef, settings, profile?.animations_enabled]);

  // Sync exact bounding boxes of compact overlay interactive elements to Rust so empty space stays 100% click-through!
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
  }, [
    settings,
    pomodoro,
    activeDistraction,
    activeWellnessReminder,
    activeCalendarReminder,
    roamingPet,
    activeDrawer,
    showBreathing,
    editLayoutMode,
  ]);

  if (!ready || !settings || !settings.overlay.enabled) {
    return <div className="w-full h-full bg-transparent" />;
  }

  if (settings.overlay.hide_on_fullscreen && performanceMode === 'paused_0') {
    return <div className="w-full h-full bg-transparent" />;
  }

  const vis = settings.visibility.overlay;
  const ov = settings.overlay;
  const isGhostFade = ov.click_mode === 'auto_dodge' && ov.auto_fade_on_hover;
  const dockOpacity = isGhostFade && hoveredId === 'dock' ? 0.2 : ov.opacity;

  return (
    <div ref={rootRef} className="relative w-full h-full bg-transparent overflow-hidden pointer-events-none">
      {/* Extra ambient animals rendered ONLY if user explicitly enabled optional critters */}
      {settings.animals.extra_companions.length > 0 && (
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
            setCompanionBubble('petted', `${kind.replace('_', ' ')} menyapa!`, 2400);
          }}
        />
      )}

      {/* Single Pro Pixel-Art Sprite Pet grounded cleanly on the Desk Ledge */}
      {roamingPet?.is_enabled && (
        <ProPetCanvas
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

      {/* v4.0 In-Wallpaper App Folder Portal Dock (macOS/iOS Squircle Shelf + Clean Desktop Toggle) */}
      <DesktopFolderDock />

      {/* Single Sleek Top-Right Control Pill: [25:00 ▶ | 📁 | 🎛 Utilitas | Layout | ⚙] */}
      <div
        className="absolute top-3 right-4 z-30 flex flex-col items-end gap-2"
        style={{ transform: `scale(${ov.scale})`, transformOrigin: 'top right' }}
      >
        <div
          data-overlay-hitbox="hud_command_dock"
          onMouseEnter={() => setHoveredId('dock')}
          onMouseLeave={() => setHoveredId(null)}
          style={{ opacity: dockOpacity }}
          className="pointer-events-auto flex items-center gap-1 px-2.5 py-1.5 rounded-2xl mochi-widget-surface backdrop-blur-xl border border-[var(--border-subtle)] shadow-lg transition-opacity duration-200"
        >
          {vis.pomodoro && (
            <div className="flex items-center gap-1.5 pr-1.5 mr-0.5 border-r border-[var(--border-subtle)] text-xs font-bold">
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

          <button
            type="button"
            onClick={() => setActiveDrawer((d) => (d === 'apps' ? 'none' : 'apps'))}
            className={`px-2 py-1 rounded-xl text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors ${
              activeDrawer === 'apps'
                ? 'bg-[var(--accent-primary)] text-white'
                : 'hover:bg-[var(--surface-interactive)]'
            }`}
            title="Folder Aplikasi & Launcher Cepat"
          >
            <AppWindow className="w-3.5 h-3.5" />
            <span>Folder</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveDrawer((d) => (d === 'utility' ? 'none' : 'utility'))}
            className={`px-2 py-1 rounded-xl text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors ${
              activeDrawer === 'utility'
                ? 'bg-[var(--accent-secondary)] text-white'
                : 'hover:bg-[var(--surface-interactive)]'
            }`}
            title="Laci Utilitas (Sound Mixer, Hydration, Habits, Breathe, CPU)"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Utilitas</span>
          </button>

          <button
            type="button"
            onClick={() => setEditLayoutMode(!editLayoutMode)}
            className={`px-2 py-1 rounded-xl text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors ${
              editLayoutMode
                ? 'bg-[var(--accent-primary)] text-white shadow-xs'
                : 'hover:bg-[var(--surface-interactive)]'
            }`}
            title="Atur Ukuran & Posisi Kartu Desktop"
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>{editLayoutMode ? 'Selesai' : 'Layout'}</span>
          </button>

          <button
            type="button"
            onClick={() => void commands.openDashboardWithView('settings_studio')}
            className="p-1.5 rounded-xl hover:bg-[var(--surface-interactive)] cursor-pointer"
            title="Buka NovaWalldesk Studio v4.0"
          >
            <Settings className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Collapsible App Vault Quick Popover */}
        {activeDrawer === 'apps' && (
          <div
            data-overlay-hitbox="hud_apps_drawer"
            className="pointer-events-auto w-[410px] max-w-[92vw] p-3.5 rounded-2xl mochi-widget-surface backdrop-blur-xl border border-[var(--border-subtle)] shadow-2xl"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--text-secondary)]">
                App Folder Vault Cepat
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setActiveDrawer('none');
                    void commands.openDashboardWithView('apps');
                  }}
                  className="text-[10px] font-bold text-[var(--accent-primary)] hover:underline cursor-pointer"
                >
                  Kelola Semua
                </button>
                <button
                  type="button"
                  onClick={() => setActiveDrawer('none')}
                  className="p-0.5 rounded hover:bg-black/10 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <AppGenreFoldersWidget
              compact
              onLaunched={() => setActiveDrawer('none')}
            />
          </div>
        )}

        {/* Collapsible v4.0 Utility Drawer (Tier 2 Modules) */}
        <UtilityDrawer
          open={activeDrawer === 'utility'}
          onClose={() => setActiveDrawer('none')}
          onOpenBreathing={() => {
            setActiveDrawer('none');
            setShowBreathing(true);
          }}
        />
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

      {/* Gentle Wellness Corner Reminder */}
      {activeWellnessReminder && (
        <div
          data-overlay-hitbox="wellness_nudge"
          className="pointer-events-auto absolute bottom-20 left-5 z-40 w-72 p-3 rounded-2xl mochi-widget-surface border border-[var(--accent-secondary)] shadow-lg"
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
          className="pointer-events-auto absolute bottom-24 left-5 z-40 w-72 p-3 rounded-2xl mochi-widget-surface border border-[var(--accent-primary)] shadow-lg"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold flex items-center gap-1.5 text-[var(--accent-primary)]">
              <CalendarDays className="w-3.5 h-3.5" /> Pengingat Agenda
            </span>
            <button type="button" onClick={clearCalendarReminder} className="opacity-60 hover:opacity-100 cursor-pointer">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="text-xs font-extrabold mt-1">{activeCalendarReminder.title}</div>
          <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">
            {activeCalendarReminder.minutes_until <= 1
              ? 'Dimulai sekarang!'
              : `Dimulai dalam ${activeCalendarReminder.minutes_until} menit`}
          </div>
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

import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  AppWindow,
  BarChart3,
  BookOpen,
  CalendarClock,
  CheckSquare,
  Coins,
  Droplets,
  Eye,
  Flame,
  Heart,
  Home,
  Layers,
  Music,
  Palette,
  PawPrint,
  Settings,
  Sparkles,
  StickyNote,
} from 'lucide-react';
import { commands } from '../../bindings';
import { applySkinToDocument } from '../../design-system/applySkin';
import { useMochiStore } from '../../store/useMochiStore';
import { getThemeDef, LAUNCH_THEMES } from '../../themes/themeCatalog';
import { OpenBookJournalModal } from '../journal/OpenBookJournalModal';
import { OnboardingWizard } from '../onboarding/OnboardingWizard';
import { CozySettingsStudioModal } from '../settings-studio/CozySettingsStudioModal';
import { SupernovaLogoMark } from '../../components/icons/StudioIcons';
import { AppManagerDashboardSection } from '../../widgets/apps/AppGenreFoldersWidget';
import { PomodoroWidgetBody, QuickTodoWidgetBody, WellnessWidgetBody } from '../../widgets/WallpaperWidgets';
import {
  AnalyticsSection,
  AudioStudioSection,
  HabitsSection,
  NotesScratchpadSection,
  TasksKanbanSection,
  TimeBlockingSection,
  WellnessJournalSection,
} from './ProductivitySections';
import {
  CompanionsAndShopSection,
  CompleteSettingsSection,
  ProfilesAndAtmosphereSection,
  ThemesAndProfilesSection,
} from './SettingsAndStudioSections';

type NavTab =
  | 'overview'
  | 'apps'
  | 'tasks'
  | 'planner'
  | 'habits'
  | 'notes'
  | 'wellness'
  | 'audio'
  | 'themes'
  | 'profiles_atmosphere'
  | 'companions'
  | 'analytics'
  | 'settings';

export const DashboardWindow: React.FC = () => {
  const {
    ready,
    profile,
    settings,
    tasks,
    habits,
    wellness,
    pomodoro,
    roamingPet,
    performanceMode,
    updateSettings,
    setJournalOpen,
    setSettingsStudioOpen,
    setOnboardingOpen,
    triggerWellnessPreview,
    dashboardTargetView,
    clearDashboardTargetView,
  } = useMochiStore();
  const [tab, setTab] = useState<NavTab>('overview');
  const onboardPromptedRef = useRef(false);

  const themeDef = getThemeDef(settings?.wallpaper.theme_id ?? 'mochi_cat_cafe');

  useEffect(() => {
    applySkinToDocument(themeDef, settings, profile?.animations_enabled !== false);
  }, [themeDef, settings, profile?.animations_enabled]);

  // Safe Foreground Onboarding: runs ONLY inside clickable DashboardWindow
  useEffect(() => {
    if (ready && profile && profile.onboarding_completed === false && !onboardPromptedRef.current) {
      onboardPromptedRef.current = true;
      setOnboardingOpen(true);
    }
  }, [ready, profile, setOnboardingOpen]);

  // Deep-link navigation triggered from Wallpaper / Overlay buttons
  useEffect(() => {
    if (!dashboardTargetView) return;
    if (dashboardTargetView === 'settings_studio') {
      setSettingsStudioOpen(true);
    } else if (dashboardTargetView === 'journal') {
      setJournalOpen(true);
    } else if (dashboardTargetView === 'apps') {
      setTab('apps');
    } else if (dashboardTargetView === 'themes') {
      setTab('themes');
    } else if (dashboardTargetView === 'companions') {
      setTab('companions');
    } else if (dashboardTargetView === 'wellness') {
      setTab('wellness');
    } else {
      setTab('overview');
    }
    clearDashboardTargetView();
  }, [
    dashboardTargetView,
    clearDashboardTargetView,
    setJournalOpen,
    setSettingsStudioOpen,
  ]);

  if (!ready || !settings) {
    return (
      <div className="w-full h-full flex items-center justify-center text-sm text-[var(--text-secondary)]">
        Waking up MochiDesk Studio...
      </div>
    );
  }

  const openTasks = tasks.filter((t) => t.status !== 'done').length;
  const completedHabits = habits.filter((h) => h.today_completed).length;
  const waterMl = wellness?.water_today_ml ?? 0;
  const waterGoal = Math.max(500, wellness?.water_goal_ml ?? 2000);
  const waterPct = Math.min(100, Math.round((waterMl / waterGoal) * 100));

  const navGroups: {
    groupLabel: string;
    items: { id: NavTab; label: string; icon: React.ReactNode; badge?: string }[];
  }[] = [
    {
      groupLabel: 'Ruang Kerja & Visual',
      items: [
        { id: 'overview', label: 'Overview', icon: <Home className="w-4 h-4" /> },
        { id: 'themes', label: `Koleksi Tema (${LAUNCH_THEMES.length})`, icon: <Palette className="w-4 h-4" /> },
        { id: 'profiles_atmosphere', label: 'Profil & Atmosfer', icon: <Layers className="w-4 h-4" /> },
        { id: 'companions', label: 'Pet & Animasi', icon: <PawPrint className="w-4 h-4" /> },
        { id: 'apps', label: 'App Folders', icon: <AppWindow className="w-4 h-4" /> },
      ],
    },
    {
      groupLabel: 'Produktivitas Harian',
      items: [
        { id: 'tasks', label: 'Tasks & Kanban', icon: <CheckSquare className="w-4 h-4" />, badge: openTasks > 0 ? String(openTasks) : undefined },
        { id: 'planner', label: 'Time-Blocking', icon: <CalendarClock className="w-4 h-4" /> },
        { id: 'habits', label: 'Habits & Garden', icon: <Flame className="w-4 h-4" />, badge: habits.length > 0 ? `${completedHabits}/${habits.length}` : undefined },
        { id: 'notes', label: 'Sticky Notes & FTS5', icon: <StickyNote className="w-4 h-4" /> },
      ],
    },
    {
      groupLabel: 'Wellness, Suara & Sistem',
      items: [
        { id: 'wellness', label: 'Wellness & Jurnal', icon: <Droplets className="w-4 h-4" /> },
        { id: 'audio', label: 'Audio Studio', icon: <Music className="w-4 h-4" /> },
        { id: 'analytics', label: 'Deep Analytics', icon: <BarChart3 className="w-4 h-4" /> },
        { id: 'settings', label: 'Display & Settings', icon: <Settings className="w-4 h-4" /> },
      ],
    },
  ];
  const navItems = navGroups.flatMap((g) => g.items);

  return (
    <div className="w-full h-full flex bg-[var(--surface-canvas)] text-[var(--text-primary)] overflow-hidden">
      {/* Sidebar */}
      <aside className="w-60 shrink-0 border-r border-[var(--border-subtle)] p-4 flex flex-col gap-3 bg-[var(--surface-widget)]">
        <div className="flex items-center gap-3 px-2 py-1.5 rounded-2xl bg-gradient-to-r from-[var(--accent-primary)]/12 to-transparent border border-[var(--border-subtle)]/60">
          <SupernovaLogoMark size={40} className="shadow-md rounded-[10px]" />
          <div className="min-w-0">
            <div className="text-sm font-extrabold truncate" style={{ fontFamily: 'var(--font-display)' }}>
              NovaDesk
            </div>
            <div className="text-[10px] font-semibold text-[var(--text-secondary)] truncate">
              Supernova Labs Desktop
            </div>
          </div>
        </div>

        {/* Profile & Coins Pill */}
        <div className="p-3 rounded-2xl bg-[var(--surface-interactive)] border border-[var(--border-subtle)]/70 flex flex-col gap-1.5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold">
            <span>{profile?.display_name ?? 'Mochi Friend'}</span>
            <span className="text-[var(--accent-primary)] tabular-nums">Lv.{profile?.level ?? 1}</span>
          </div>
          <div className="w-full h-2 rounded-full bg-[var(--surface-canvas)] overflow-hidden p-0.5">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[var(--accent-primary)] to-[var(--accent-secondary)] transition-all"
              style={{ width: `${((profile?.total_xp ?? 0) % 100)}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] text-[var(--text-secondary)] tabular-nums">
            <span className="flex items-center gap-1 font-semibold text-[var(--accent-warm)]">
              <Coins className="w-3.5 h-3.5" /> {profile?.focus_coins ?? 0}
            </span>
            <span>{profile?.total_xp ?? 0} XP</span>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto mochi-scroll flex flex-col gap-3 pr-1">
          {navGroups.map((group) => (
            <div key={group.groupLabel} className="flex flex-col gap-0.5">
              <div className="px-2.5 pb-1 text-[9.5px] font-extrabold uppercase tracking-wider text-[var(--text-muted)]">
                {group.groupLabel}
              </div>
              {group.items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold text-left transition-all cursor-pointer ${
                    tab === item.id
                      ? 'bg-[var(--accent-primary)] text-white shadow-sm'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--surface-interactive)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    {item.icon}
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge && (
                    <span
                      className={`text-[9.5px] font-extrabold px-1.5 py-0.5 rounded-full tabular-nums shrink-0 ${
                        tab === item.id
                          ? 'bg-white/25 text-white'
                          : 'bg-[var(--surface-interactive)] text-[var(--text-secondary)]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              ))}
            </div>
          ))}
        </nav>

        <div className="text-[10px] text-[var(--text-muted)] px-2 pt-2 border-t border-[var(--border-subtle)] flex justify-between">
          <span>100% Offline-First</span>
          <span>{performanceMode}</span>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Quick Layer Control Bar */}
        <header className="px-6 py-3.5 border-b border-[var(--border-subtle)] flex items-center justify-between gap-3 flex-wrap bg-[var(--surface-widget)]/60">
          <div>
            <h1 className="text-lg font-bold" style={{ fontFamily: 'var(--font-display)' }}>
              {navItems.find((n) => n.id === tab)?.label}
            </h1>
            <div className="text-xs text-[var(--text-secondary)]">
              Active Theme: <strong>{themeDef.name}</strong> · {openTasks} open quests · {completedHabits}/{habits.length} habits today
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() =>
                updateSettings({
                  ...settings,
                  overlay: { ...settings.overlay, enabled: !settings.overlay.enabled },
                })
              }
              className={`px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 cursor-pointer border transition-all shadow-xs ${
                settings.overlay.enabled
                  ? 'bg-[var(--accent-secondary)] text-white border-[var(--accent-secondary)]'
                  : 'bg-[var(--surface-widget)] border-[var(--border-subtle)] hover:border-[var(--accent-primary)]'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              Always-On-Top Overlay: {settings.overlay.enabled ? 'ON' : 'OFF'}
            </button>

            <button
              type="button"
              onClick={() =>
                updateSettings({
                  ...settings,
                  wallpaper: {
                    ...settings.wallpaper,
                    layer_mode: settings.wallpaper.layer_mode === 'paused' ? 'desktop_layer' : 'paused',
                  },
                })
              }
              className="px-3 py-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-widget)] hover:border-[var(--accent-primary)] text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs transition-all"
            >
              <Layers className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
              Wallpaper: {settings.wallpaper.layer_mode === 'paused' ? 'Paused' : 'Active'}
            </button>

            <button
              type="button"
              onClick={() => setJournalOpen(true)}
              className="px-3 py-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-widget)] hover:border-[var(--accent-primary)] text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs transition-all"
            >
              <BookOpen className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
              Jurnal ✎
            </button>

            <button
              type="button"
              onClick={() => setSettingsStudioOpen(true)}
              className="px-3 py-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-widget)] hover:border-[var(--accent-primary)] text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs transition-all"
            >
              <Settings className="w-3.5 h-3.5" />
              Pengaturan Cepat
            </button>

            <button
              type="button"
              onClick={() => setOnboardingOpen(true)}
              className="px-3 py-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-widget)] hover:border-[var(--accent-primary)] text-xs font-bold cursor-pointer shadow-xs transition-all"
            >
              Wizard
            </button>

            <button
              type="button"
              onClick={() => setTab('settings')}
              className="px-3.5 py-1.5 rounded-full bg-[var(--accent-primary)] text-white text-xs font-bold cursor-pointer shadow-sm hover:brightness-110 transition-all"
            >
              Configure Display Matrix
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto mochi-scroll p-6">
          {tab === 'overview' && (
            <div className="flex flex-col gap-5">
              {/* Live 4-Card KPI Strip */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="mochi-widget-surface p-3.5 flex flex-col gap-1">
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--text-muted)]">
                    Status Fokus
                  </div>
                  <div className="text-lg font-black tabular-nums text-[var(--accent-primary)]">
                    {pomodoro?.is_running && !pomodoro.is_paused ? 'Sedang Fokus' : 'Siap Mulai'}
                  </div>
                  <div className="text-[11px] text-[var(--text-secondary)]">
                    {pomodoro?.phase_label ?? 'Pomodoro 25m'}
                  </div>
                </div>

                <div className="mochi-widget-surface p-3.5 flex flex-col gap-1">
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--text-muted)]">
                    Tugas Aktif
                  </div>
                  <div className="text-lg font-black tabular-nums text-[var(--text-primary)]">
                    {openTasks} <span className="text-xs font-semibold text-[var(--text-muted)]">/ {tasks.length}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTab('tasks')}
                    className="text-left text-[11px] font-bold text-[var(--accent-primary)] hover:underline cursor-pointer"
                  >
                    Buka Kanban →
                  </button>
                </div>

                <div className="mochi-widget-surface p-3.5 flex flex-col gap-1">
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--text-muted)]">
                    Target Hidrasi
                  </div>
                  <div className="text-lg font-black tabular-nums text-sky-500">
                    {waterPct}% <span className="text-xs font-semibold text-[var(--text-muted)]">({waterMl}ml)</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[var(--surface-interactive)] overflow-hidden mt-0.5">
                    <div
                      className="h-full rounded-full bg-sky-500 transition-all"
                      style={{ width: `${waterPct}%` }}
                    />
                  </div>
                </div>

                <div className="mochi-widget-surface p-3.5 flex flex-col gap-1">
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--text-muted)]">
                    Pet Pendamping
                  </div>
                  <div className="text-lg font-black truncate text-[var(--text-primary)]">
                    {roamingPet?.pet_name || 'Mochi'}
                  </div>
                  <button
                    type="button"
                    onClick={() => setTab('companions')}
                    className="text-left text-[11px] font-bold text-[var(--accent-secondary)] hover:underline cursor-pointer"
                  >
                    Kustomisasi Pet →
                  </button>
                </div>
              </div>

              {/* Quick 1-Click Test Bar for Auto-Dismissing Wellness Pop-ups */}
              <div className="mochi-widget-surface p-4 flex items-center justify-between gap-3 flex-wrap">
                <div>
                  <div className="text-xs font-extrabold text-[var(--text-primary)]">
                    Tes Pop-up Pengingat Otomatis (Auto-Dismiss)
                  </div>
                  <div className="text-[11px] text-[var(--text-secondary)]">
                    Semua pop-up Hidrasi, Postur Stretch, dan Mata 20-20-20 kini menutup otomatis dengan progress bar &amp; jeda saat disentuh kursor.
                  </div>
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    onClick={() => triggerWellnessPreview('water')}
                    className="px-2.5 py-1.5 rounded-xl bg-sky-500/15 border border-sky-500/35 text-sky-600 dark:text-sky-300 text-[11px] font-bold flex items-center gap-1 cursor-pointer hover:bg-sky-500 hover:text-white transition-colors"
                  >
                    <Droplets className="w-3.5 h-3.5" /> Tes Hidrasi
                  </button>
                  <button
                    type="button"
                    onClick={() => triggerWellnessPreview('stretch')}
                    className="px-2.5 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-600 dark:text-emerald-300 text-[11px] font-bold flex items-center gap-1 cursor-pointer hover:bg-emerald-500 hover:text-white transition-colors"
                  >
                    <Activity className="w-3.5 h-3.5" /> Tes Postur
                  </button>
                  <button
                    type="button"
                    onClick={() => triggerWellnessPreview('eye_care')}
                    className="px-2.5 py-1.5 rounded-xl bg-cyan-500/15 border border-cyan-500/35 text-cyan-600 dark:text-cyan-300 text-[11px] font-bold flex items-center gap-1 cursor-pointer hover:bg-cyan-500 hover:text-white transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5" /> Tes Mata
                  </button>
                </div>
              </div>

              {/* Quick Highlights */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="mochi-widget-surface p-4">
                  <div className="text-xs font-bold text-[var(--text-secondary)] mb-2 uppercase tracking-wider">
                    Pomodoro Focus
                  </div>
                  <PomodoroWidgetBody />
                </div>
                <div className="mochi-widget-surface p-4">
                  <div className="text-xs font-bold text-[var(--text-secondary)] mb-2 uppercase tracking-wider">
                    Quick Quests
                  </div>
                  <QuickTodoWidgetBody />
                </div>
                <div className="mochi-widget-surface p-4">
                  <div className="text-xs font-bold text-[var(--text-secondary)] mb-2 uppercase tracking-wider">
                    Wellness Check
                  </div>
                  <WellnessWidgetBody />
                </div>
              </div>

              {/* Dual-Layer Guide & Quick Actions */}
              <div className="mochi-widget-surface p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <div className="text-sm font-bold flex items-center gap-1.5 text-[var(--accent-primary)]">
                    <AppWindow className="w-4 h-4" /> Desktop Wallpaper Layer
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
                    Runs directly behind your desktop icons with interactive room scenes, time-of-day lighting, weather particles, living habit plants, and customizable drag-and-drop widgets.
                  </p>
                  <div className="flex gap-2 mt-3">
                    <button
                      type="button"
                      onClick={() => setTab('themes')}
                      className="px-3 py-1.5 rounded-xl bg-[var(--accent-primary)] text-white text-xs font-semibold cursor-pointer"
                    >
                      Browse {LAUNCH_THEMES.length} Themes
                    </button>
                    <button
                      type="button"
                      onClick={() => commands.setWallpaperInteractiveMode(true)}
                      className="px-3 py-1.5 rounded-xl bg-[var(--surface-interactive)] text-xs font-semibold cursor-pointer"
                    >
                      Bring Wallpaper Forward to Edit
                    </button>
                  </div>
                </div>

                <div>
                  <div className="text-sm font-bold flex items-center gap-1.5 text-[var(--accent-secondary)]">
                    <Heart className="w-4 h-4" /> Non-Blocking Always-On-Top Overlay
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
                    Roaming cats, ducklings, shiba pups, butterflies, and optional mini timer/wellness pills float gently above your active apps without covering your workspace or blocking mouse clicks!
                  </p>
                  <div className="flex gap-2 mt-3">
                    <button
                      type="button"
                      onClick={() => setTab('companions')}
                      className="px-3 py-1.5 rounded-xl bg-[var(--accent-secondary)] text-white text-xs font-semibold cursor-pointer"
                    >
                      Customize Moving Animals
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab('settings')}
                      className="px-3 py-1.5 rounded-xl bg-[var(--surface-interactive)] text-xs font-semibold cursor-pointer"
                    >
                      Overlay &amp; Visibility Matrix
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'apps' && <AppManagerDashboardSection />}
          {tab === 'tasks' && <TasksKanbanSection />}
          {tab === 'planner' && <TimeBlockingSection />}
          {tab === 'habits' && <HabitsSection />}
          {tab === 'notes' && <NotesScratchpadSection />}
          {tab === 'wellness' && <WellnessJournalSection />}
          {tab === 'audio' && <AudioStudioSection />}
          {tab === 'themes' && <ThemesAndProfilesSection />}
          {tab === 'profiles_atmosphere' && <ProfilesAndAtmosphereSection />}
          {tab === 'companions' && <CompanionsAndShopSection />}
          {tab === 'analytics' && <AnalyticsSection />}
          {tab === 'settings' && <CompleteSettingsSection />}
        </div>
      </main>
      <OpenBookJournalModal />
      <CozySettingsStudioModal />
      <OnboardingWizard />
    </div>
  );
};

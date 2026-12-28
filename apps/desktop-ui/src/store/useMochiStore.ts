import { create } from 'zustand';
import {
  commands,
  events,
  type Achievement,
  type AppFolder,
  type AppSettings,
  type AppShortcut,
  type AudioEngineSnapshot,
  type AutoBackupStatus,
  type BootstrapPayload,
  type CalendarEvent,
  type CalendarReminderEvent,
  type CalendarSource,
  type CalendarSubcalendar,
  type CardVisualPref,
  type CompanionInventoryItem,
  type Countdown,
  type DailyCheckin,
  type DailyProgressStats,
  type DecorativeSticker,
  type Desk3DProp,
  type DistractionDetectedEvent,
  type DistractionRule,
  type DragPhysicsPrefs,
  type Habit,
  type JournalMonthlyNote,
  type JournalPage,
  type MonitorInfo,
  type Note,
  type PerformanceMode,
  type PhotoFrameSlot,
  type PomodoroPreset,
  type PomodoroState,
  type PosterQuote,
  type PowerEcoSettings,
  type Project,
  type RoamingPetConfig,
  type ShopCatalogItem,
  type SoundscapePreset,
  type SystemMetrics,
  type Task,
  type ThemeAudioOverride,
  type ThemeManifest,
  type TodayIntentionState,
  type UserPhoto,
  type UserProfile,
  type WellnessReminderEvent,
  type WellnessRitualToday,
  type WellnessSummary,
  type WidgetInstance,
  type WorkAreaBounds,
  type WorkspaceProfile,
} from '../bindings';
import type { CompanionMoodState } from '../companions/CompanionAvatar';

interface MochiStoreState {
  ready: boolean;
  loading: boolean;
  error: string | null;

  profile: UserProfile | null;
  inventory: CompanionInventoryItem[];
  shopCatalog: ShopCatalogItem[];
  achievements: Achievement[];
  settings: AppSettings | null;
  projects: Project[];
  tasks: Task[];
  habits: Habit[];
  notes: Note[];
  checkin: DailyCheckin | null;
  wellness: WellnessSummary | null;
  countdowns: Countdown[];
  profiles: WorkspaceProfile[];
  widgets: WidgetInstance[];
  soundPresets: SoundscapePreset[];
  distractionRules: DistractionRule[];
  pomodoro: PomodoroState | null;
  performanceMode: PerformanceMode;
  audio: AudioEngineSnapshot | null;
  monitors: MonitorInfo[];
  customThemes: ThemeManifest[];

  // v2.0 Stationery Expansion state
  roamingPet: RoamingPetConfig | null;
  todayJournal: JournalPage | null;
  monthlyNote: JournalMonthlyNote | null;
  calendarSources: CalendarSource[];
  calendarEvents: CalendarEvent[];
  posterQuotes: PosterQuote[];
  dailyProgress: DailyProgressStats | null;
  workArea: WorkAreaBounds | null;

  // v3.0 NovaWalldesk Photo Wall, Stickers, Multi-Calendar & Auto-Backup Health
  userPhotos: UserPhoto[];
  photoSlots: PhotoFrameSlot[];
  decorativeStickers: DecorativeSticker[];
  calendarSubcalendars: CalendarSubcalendar[];
  favoriteThemeIds: string[];
  dismissedSeasons: string[];
  autoBackupStatus: AutoBackupStatus | null;

  // v4.0 App Manager & Genre Folders
  appFolders: AppFolder[];
  appShortcuts: AppShortcut[];
  dashboardTargetView: string | null;

  // v5.0 Direct-On-Desktop Presets, Custom Rituals, Visual Prefs & Intention
  pomodoroPresets: PomodoroPreset[];
  wellnessRituals: WellnessRitualToday[];
  cardVisualPrefs: CardVisualPref[];
  todayIntention: TodayIntentionState | null;

  // v6.0 Anime Theme Audio Overrides & EcoQoS Power Governor
  themeAudioOverrides: ThemeAudioOverride[];
  powerEcoSettings: PowerEcoSettings | null;

  // v7.0 Pegboard, 3D Desk Props & Category Drag Physics
  desk3dProps: Desk3DProp[];
  dragPhysicsPrefs: DragPhysicsPrefs | null;

  // Live ephemeral UI & companion states
  systemMetrics: SystemMetrics | null;
  pointerNorm: { x: number; y: number };
  overDesktop: boolean;
  companionMood: CompanionMoodState;
  companionSpeech: string | null;
  activeDistraction: DistractionDetectedEvent | null;
  activeWellnessReminder: WellnessReminderEvent | null;
  activeCalendarReminder: CalendarReminderEvent | null;
  editLayoutMode: boolean;
  interactiveWallpaperMode: boolean;
  journalOpen: boolean;
  settingsStudioOpen: boolean;
  onboardingOpen: boolean;
  lastCompletedTaskStamp: number;

  init: () => Promise<void>;
  refreshBootstrap: () => Promise<void>;
  updateSettings: (next: AppSettings) => Promise<void>;
  setEditLayoutMode: (v: boolean) => void;
  setJournalOpen: (v: boolean) => void;
  setSettingsStudioOpen: (v: boolean) => void;
  setOnboardingOpen: (v: boolean) => void;
  clearDashboardTargetView: () => void;
  toggleInteractiveWallpaper: () => Promise<void>;
  clearDistraction: () => void;
  clearWellnessReminder: () => void;
  clearCalendarReminder: () => void;
  triggerWellnessPreview: (kind: 'water' | 'stretch' | 'eye_care') => void;
  setCompanionBubble: (mood: CompanionMoodState, speech: string | null, durationMs?: number) => void;
}

let listenersBound = false;
let speechTimeout: ReturnType<typeof setTimeout> | null = null;

export const useMochiStore = create<MochiStoreState>((set, get) => ({
  ready: false,
  loading: false,
  error: null,

  profile: null,
  inventory: [],
  shopCatalog: [],
  achievements: [],
  settings: null,
  projects: [],
  tasks: [],
  habits: [],
  notes: [],
  checkin: null,
  wellness: null,
  countdowns: [],
  profiles: [],
  widgets: [],
  soundPresets: [],
  distractionRules: [],
  pomodoro: null,
  performanceMode: 'high_60',
  audio: null,
  monitors: [],
  customThemes: [],

  roamingPet: null,
  todayJournal: null,
  monthlyNote: null,
  calendarSources: [],
  calendarEvents: [],
  posterQuotes: [],
  dailyProgress: null,
  workArea: null,

  userPhotos: [],
  photoSlots: [],
  decorativeStickers: [],
  calendarSubcalendars: [],
  favoriteThemeIds: [],
  dismissedSeasons: [],
  autoBackupStatus: null,
  appFolders: [],
  appShortcuts: [],
  dashboardTargetView: null,
  pomodoroPresets: [],
  wellnessRituals: [],
  cardVisualPrefs: [],
  todayIntention: null,
  themeAudioOverrides: [],
  powerEcoSettings: null,
  desk3dProps: [],
  dragPhysicsPrefs: null,

  systemMetrics: null,
  pointerNorm: { x: 0.5, y: 0.5 },
  overDesktop: true,
  companionMood: 'idle',
  companionSpeech: null,
  activeDistraction: null,
  activeWellnessReminder: null,
  activeCalendarReminder: null,
  editLayoutMode: false,
  interactiveWallpaperMode: false,
  journalOpen: false,
  settingsStudioOpen: false,
  onboardingOpen: false,
  lastCompletedTaskStamp: 0,

  refreshBootstrap: async () => {
    try {
      const res = await commands.getBootstrapState();
      if (res.status === 'ok') {
        const d: BootstrapPayload = res.data;
        set({
          ready: true,
          loading: false,
          error: null,
          profile: d.profile,
          inventory: d.inventory,
          shopCatalog: d.shop_catalog,
          achievements: d.achievements,
          settings: d.settings,
          projects: d.projects,
          tasks: d.tasks,
          habits: d.habits,
          notes: d.notes,
          checkin: d.checkin,
          wellness: d.wellness,
          countdowns: d.countdowns,
          profiles: d.profiles,
          widgets: d.widgets,
          soundPresets: d.sound_presets,
          distractionRules: d.distraction_rules,
          pomodoro: d.pomodoro,
          performanceMode: d.performance_mode,
          audio: d.audio,
          monitors: d.monitors,
          customThemes: d.custom_themes,
          roamingPet: d.roaming_pet,
          todayJournal: d.today_journal,
          monthlyNote: d.monthly_note,
          calendarSources: d.calendar_sources,
          calendarEvents: d.calendar_events,
          posterQuotes: d.poster_quotes,
          dailyProgress: d.daily_progress,
          workArea: d.work_area,
          userPhotos: d.user_photos ?? [],
          photoSlots: d.photo_slots ?? [],
          decorativeStickers: d.decorative_stickers ?? [],
          calendarSubcalendars: d.calendar_subcalendars ?? [],
          favoriteThemeIds: d.favorite_theme_ids ?? [],
          dismissedSeasons: d.dismissed_seasons ?? [],
          autoBackupStatus: d.auto_backup_status ?? null,
          appFolders: d.app_folders ?? [],
          appShortcuts: d.app_shortcuts ?? [],
          pomodoroPresets: d.pomodoro_presets ?? [],
          wellnessRituals: d.wellness_rituals ?? [],
          cardVisualPrefs: d.card_visual_prefs ?? [],
          todayIntention: d.today_intention ?? null,
          themeAudioOverrides: d.theme_audio_overrides ?? [],
          powerEcoSettings: d.power_eco_settings ?? null,
          desk3dProps: d.desk_3d_props ?? [],
          dragPhysicsPrefs: d.drag_physics_prefs ?? null,
        });
      } else {
        set({ loading: false, error: res.error.message });
      }
    } catch (err) {
      set({ loading: false, error: String(err) });
    }
  },

  init: async () => {
    if (get().loading) return;
    set({ loading: true });
    try {
      await get().refreshBootstrap();
      for (let attempt = 0; attempt < 6 && !get().ready; attempt++) {
        await new Promise((r) => setTimeout(r, 500));
        await get().refreshBootstrap();
      }
    } finally {
      if (!get().ready) {
        set({ loading: false });
      }
    }

    if (!listenersBound) {
      listenersBound = true;

      events.pomodoroTickEvent.listen((ev) => {
        set({ pomodoro: ev.payload.state });
      });

      events.pomodoroCompletedEvent.listen((ev) => {
        get().refreshBootstrap();
        get().setCompanionBubble(
          ev.payload.next_mode.includes('break') ? 'break' : 'celebrate',
          `Awesome! +${ev.payload.coins_earned} coins earned!`,
          5000,
        );
      });

      events.tasksUpdatedEvent.listen((ev) => {
        if (ev.payload.reason === 'completed') {
          set({ lastCompletedTaskStamp: Date.now() });
        }
        get().refreshBootstrap();
      });

      events.profileUpdatedEvent.listen((ev) => {
        set({ profile: ev.payload.profile });
      });

      events.settingsUpdatedEvent.listen((ev) => {
        set({ settings: ev.payload.settings });
      });

      events.companionReactionEvent.listen((ev) => {
        const mood = (ev.payload.reaction || 'idle') as CompanionMoodState;
        get().setCompanionBubble(mood, ev.payload.message ?? null, 4500);
      });

      events.performanceModeChangedEvent.listen((ev) => {
        set({ performanceMode: ev.payload.mode });
      });

      events.systemMetricsEvent.listen((ev) => {
        set({ systemMetrics: ev.payload.metrics });
      });

      events.distractionDetectedEvent.listen((ev) => {
        set({ activeDistraction: ev.payload });
        get().setCompanionBubble(
          'nudging',
          `Psst! ${Math.ceil(ev.payload.remaining_pomo_sec / 60)}m left in focus!`,
          6000,
        );
      });

      events.wellnessReminderEvent.listen((ev) => {
        set({ activeWellnessReminder: ev.payload });
      });

      events.calendarReminderEvent.listen((ev) => {
        set({ activeCalendarReminder: ev.payload });
      });

      events.workAreaChangedEvent.listen((ev) => {
        set({ workArea: ev.payload.work_area });
      });

      events.desktopPointerEvent.listen((ev) => {
        set({
          pointerNorm: { x: ev.payload.norm_x, y: ev.payload.norm_y },
          overDesktop: ev.payload.over_desktop,
        });
        const cid = ev.payload.clicked_widget_id;
        if (cid === 'wallpaper_journal_btn') {
          void commands.openDashboardWithView('journal');
        } else if (cid === 'wallpaper_settings_gear') {
          void commands.openDashboardWithView('settings_studio');
        } else if (cid === 'wallpaper_studio_btn') {
          void commands.openDashboardWithView('overview');
        } else if (cid === 'wallpaper_apps_btn') {
          void commands.openDashboardWithView('apps');
        } else if (cid === 'wallpaper_edit_layout_btn') {
          void get().setEditLayoutMode(!get().editLayoutMode);
        } else if (cid && cid.startsWith('app_launch_')) {
          void commands.launchAppShortcut(cid.slice('app_launch_'.length));
        }
      });

      events.dashboardNavigateEvent.listen((ev) => {
        set({ dashboardTargetView: ev.payload.view });
      });

      events.workspaceDataChangedEvent.listen(() => {
        get().refreshBootstrap();
      });

      window.addEventListener('storage', (e: StorageEvent) => {
        if (e.key !== 'novadesk_preview_reminder_v1' || !e.newValue) return;
        try {
          const parsed = JSON.parse(e.newValue) as { payload?: WellnessReminderEvent };
          if (parsed?.payload) {
            set({ activeWellnessReminder: parsed.payload });
          }
        } catch {
          // ignore corrupt preview payload
        }
      });
    }
  },

  updateSettings: async (next: AppSettings) => {
    set({ settings: next });
    const res = await commands.updateAppSettings(next);
    if (res.status === 'ok') {
      set({ settings: res.data });
    }
  },

  setEditLayoutMode: (v: boolean) => {
    set({ editLayoutMode: v, interactiveWallpaperMode: v });
    void commands.setWallpaperInteractiveMode(v).then((res) => {
      if (res.status === 'ok') {
        set({ interactiveWallpaperMode: res.data, editLayoutMode: res.data });
      }
    });
  },
  setJournalOpen: (v: boolean) => set({ journalOpen: v }),
  setSettingsStudioOpen: (v: boolean) => set({ settingsStudioOpen: v }),
  setOnboardingOpen: (v: boolean) => set({ onboardingOpen: v }),
  clearDashboardTargetView: () => set({ dashboardTargetView: null }),

  toggleInteractiveWallpaper: async () => {
    const next = !get().interactiveWallpaperMode;
    const res = await commands.setWallpaperInteractiveMode(next);
    if (res.status === 'ok') {
      set({ interactiveWallpaperMode: res.data, editLayoutMode: res.data });
    }
  },

  clearDistraction: () => set({ activeDistraction: null }),
  clearWellnessReminder: () => set({ activeWellnessReminder: null }),
  clearCalendarReminder: () => set({ activeCalendarReminder: null }),
  triggerWellnessPreview: (kind) => {
    const payload: WellnessReminderEvent =
      kind === 'water'
        ? {
            reminder_type: 'water',
            title: 'Waktunya Hidrasi Segar',
            message: 'Minum seteguk air putih agar fokus tetap tajam (+250ml).',
          }
        : kind === 'stretch'
        ? {
            reminder_type: 'stretch',
            title: 'Postur & Peregangan Bahu',
            message: 'Tegakkan punggung & putar bahu perlahan selama 20 detik.',
          }
        : {
            reminder_type: 'eye_care',
            title: 'Istirahat Mata 20-20-20',
            message: 'Alihkan pandangan ke objek jauh selama 20 detik agar mata rileks.',
          };
    set({ activeWellnessReminder: payload });
    try {
      localStorage.setItem(
        'novadesk_preview_reminder_v1',
        JSON.stringify({ kind, ts: Date.now(), payload }),
      );
    } catch {
      // ignore storage errors
    }
  },

  setCompanionBubble: (mood, speech, durationMs = 4500) => {
    if (speechTimeout) clearTimeout(speechTimeout);
    set({ companionMood: mood, companionSpeech: speech });
    if (speech) {
      speechTimeout = setTimeout(() => {
        const pomo = get().pomodoro;
        const baseMood: CompanionMoodState = pomo?.is_running
          ? pomo.mode === 'short_break' || pomo.mode === 'long_break'
            ? 'break'
            : 'focusing'
          : new Date().getHours() >= 23
          ? 'sleepy'
          : 'idle';
        set({ companionMood: baseMood, companionSpeech: null });
      }, durationMs);
    }
  },
}));

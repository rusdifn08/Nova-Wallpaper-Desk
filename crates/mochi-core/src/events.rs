use serde::{Deserialize, Serialize};
use specta::Type;
use tauri_specta::Event;

use crate::domain::{
    AppSettings, PerformanceMode, PomodoroState, SystemMetrics, Task, UserProfile, WorkAreaBounds,
};

#[derive(Debug, Clone, Serialize, Deserialize, Type, Event)]
pub struct PomodoroTickEvent {
    pub state: PomodoroState,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type, Event)]
pub struct PomodoroCompletedEvent {
    pub mode: String,
    pub actual_duration_sec: i64,
    pub coins_earned: i64,
    pub xp_earned: i64,
    pub next_mode: String,
    pub next_sec: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type, Event)]
pub struct TasksUpdatedEvent {
    pub reason: String,
    pub completed_task: Option<Task>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type, Event)]
pub struct ProfileUpdatedEvent {
    pub profile: UserProfile,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type, Event)]
pub struct SettingsUpdatedEvent {
    pub settings: AppSettings,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type, Event)]
pub struct CompanionReactionEvent {
    pub reaction: String, // 'idle' | 'focusing' | 'break' | 'celebrate' | 'petted' | 'sleepy' | 'nudging'
    pub message: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type, Event)]
pub struct PerformanceModeChangedEvent {
    pub mode: PerformanceMode,
    pub reason: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type, Event)]
pub struct SystemMetricsEvent {
    pub metrics: SystemMetrics,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type, Event)]
pub struct DistractionDetectedEvent {
    pub app_name: String,
    pub window_title: String,
    pub remaining_pomo_sec: i64,
    pub nudge_mode: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type, Event)]
pub struct WellnessReminderEvent {
    pub reminder_type: String, // 'water' | 'eye_care' | 'stretch' | 'bedtime'
    pub title: String,
    pub message: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type, Event)]
pub struct DesktopPointerEvent {
    pub monitor_id: String,
    pub norm_x: f64,
    pub norm_y: f64,
    pub logical_x: f64,
    pub logical_y: f64,
    pub over_desktop: bool,
    pub clicked_widget_id: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type, Event)]
pub struct WorkspaceDataChangedEvent {
    pub scope: String, // 'habits' | 'notes' | 'widgets' | 'profiles' | 'audio' | 'countdowns' | 'checkin' | 'shop' | 'journal' | 'calendar' | 'roaming_pet'
}

#[derive(Debug, Clone, Serialize, Deserialize, Type, Event)]
pub struct CalendarReminderEvent {
    pub event_id: String,
    pub title: String,
    pub start_at: i64,
    pub minutes_until: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type, Event)]
pub struct WorkAreaChangedEvent {
    pub work_area: WorkAreaBounds,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type, Event)]
pub struct DashboardNavigateEvent {
    pub view: String, // 'overview' | 'apps' | 'settings_studio' | 'journal' | 'themes'
}

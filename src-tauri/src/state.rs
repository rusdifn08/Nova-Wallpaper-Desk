use std::sync::Arc;

use mochi_audio::AudioEngine;
use mochi_core::pomodoro::PomodoroEngine;
use mochi_core::{AppSettings, DistractionRule, PerformanceMode, PowerEcoSettings};
use mochi_db::MochiDb;
use mochi_guardian::FocusGuardState;
use mochi_wallpaper::{HitboxRegistry, WallpaperHost};
use parking_lot::RwLock;

pub struct AppState {
    pub db: MochiDb,
    pub audio: Arc<AudioEngine>,
    pub wallpaper_host: Arc<dyn WallpaperHost>,
    pub hitboxes: Arc<HitboxRegistry>,
    pub pomodoro: Arc<PomodoroEngine>,
    pub settings: Arc<RwLock<AppSettings>>,
    pub rules: Arc<RwLock<Vec<DistractionRule>>>,
    pub perf_mode: Arc<RwLock<PerformanceMode>>,
    pub power_eco: Arc<RwLock<PowerEcoSettings>>,
    pub guard_state: Arc<FocusGuardState>,
}

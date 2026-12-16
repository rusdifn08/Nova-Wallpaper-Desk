use std::sync::Arc;
use std::time::{Duration, Instant};

use chrono::{Datelike, Local, Timelike};
use mochi_core::{AppSettings, WellnessReminderEvent};
use parking_lot::RwLock;
use tauri_specta::Event;
use tokio_util::sync::CancellationToken;

pub fn spawn_wellness_daemon(
    app_handle: tauri::AppHandle,
    settings_lock: Arc<RwLock<AppSettings>>,
    cancel: CancellationToken,
) {
    tokio::spawn(async move {
        let mut interval = tokio::time::interval(Duration::from_secs(30));
        let mut last_water = Instant::now();
        let mut last_eye = Instant::now();
        let mut last_stretch = Instant::now();
        let mut bedtime_notified_today: Option<u32> = None;

        loop {
            tokio::select! {
                _ = cancel.cancelled() => break,
                _ = interval.tick() => {
                    let cfg = settings_lock.read().clone();

                    if cfg.wellness.water_reminder_enabled {
                        let mins = cfg.wellness.water_interval_minutes.max(10) as u64;
                        if last_water.elapsed() >= Duration::from_secs(mins * 60) {
                            last_water = Instant::now();
                            let _ = WellnessReminderEvent {
                                reminder_type: "water".into(),
                                title: "Hydration Check".into(),
                                message: "Time for a refreshing sip of water! Click to log +250ml.".into(),
                            }.emit(&app_handle);
                        }
                    }

                    if cfg.wellness.eye_care_20_20_20 && last_eye.elapsed() >= Duration::from_secs(20 * 60) {
                        last_eye = Instant::now();
                        let _ = WellnessReminderEvent {
                            reminder_type: "eye_care".into(),
                            title: "20-20-20 Eye Care".into(),
                            message: "Look at something 20 feet away for 20 seconds and blink gently.".into(),
                        }.emit(&app_handle);
                    }

                    if cfg.wellness.stretch_reminder_enabled {
                        let mins = cfg.wellness.stretch_interval_minutes.max(15) as u64;
                        if last_stretch.elapsed() >= Duration::from_secs(mins * 60) {
                            last_stretch = Instant::now();
                            let _ = WellnessReminderEvent {
                                reminder_type: "stretch".into(),
                                title: "Posture & Stretch".into(),
                                message: "Roll your shoulders back and stretch your wrists for 30 seconds!".into(),
                            }.emit(&app_handle);
                        }
                    }

                    let now = Local::now();
                    let ord_day = now.ordinal();
                    if now.hour() as i64 >= cfg.wellness.bedtime_reminder_hour && bedtime_notified_today != Some(ord_day) {
                        bedtime_notified_today = Some(ord_day);
                        let _ = WellnessReminderEvent {
                            reminder_type: "bedtime".into(),
                            title: "Cozy Wind-Down".into(),
                            message: "It's getting late—wrap up your last note and rest well tonight!".into(),
                        }.emit(&app_handle);
                    }
                }
            }
        }
    });
}

use std::collections::HashMap;
use std::sync::Arc;
use std::time::{Duration, Instant};

use chrono::Utc;
use mochi_core::pomodoro::PomodoroEngine;
use mochi_core::{AppSettings, DistractionDetectedEvent, DistractionRule};
use mochi_db::repos;
use mochi_db::MochiDb;
use parking_lot::RwLock;
use tauri_specta::Event;
use tokio_util::sync::CancellationToken;

use crate::perf::get_active_window_info;

pub struct FocusGuardState {
    snoozed_until: RwLock<Option<Instant>>,
}

impl FocusGuardState {
    pub fn new() -> Self {
        Self {
            snoozed_until: RwLock::new(None),
        }
    }

    pub fn snooze_minutes(&self, minutes: u64) {
        *self.snoozed_until.write() = Some(Instant::now() + Duration::from_secs(minutes * 60));
    }

    pub fn is_snoozed(&self) -> bool {
        self.snoozed_until
            .read()
            .map(|t| Instant::now() < t)
            .unwrap_or(false)
    }
}

impl Default for FocusGuardState {
    fn default() -> Self {
        Self::new()
    }
}

pub fn match_rule<'a>(
    rules: &'a [DistractionRule],
    proc_name: &str,
    win_title: &str,
) -> Option<&'a DistractionRule> {
    let p_low = proc_name.to_lowercase();
    let t_low = win_title.to_lowercase();
    rules.iter().find(|r| {
        if !r.is_enabled {
            return false;
        }
        let pat = r.pattern.to_lowercase();
        if pat.is_empty() {
            return false;
        }
        match r.match_type.as_str() {
            "process_name" => p_low.contains(&pat),
            "window_title_contains" => t_low.contains(&pat),
            _ => false,
        }
    })
}

pub fn spawn_focus_guard(
    app_handle: tauri::AppHandle,
    db: MochiDb,
    settings_lock: Arc<RwLock<AppSettings>>,
    rules_lock: Arc<RwLock<Vec<DistractionRule>>>,
    pomodoro: Arc<PomodoroEngine>,
    guard_state: Arc<FocusGuardState>,
    cancel: CancellationToken,
) {
    tokio::spawn(async move {
        let mut interval = tokio::time::interval(Duration::from_secs(2));
        let mut distraction_since: Option<(String, Instant)> = None;
        let mut last_nudge_at: Option<Instant> = None;
        let mut activity_buf: HashMap<(String, String), i64> = HashMap::new();
        let mut flush_ticks = 0_u32;

        loop {
            tokio::select! {
                _ = cancel.cancelled() => break,
                _ = interval.tick() => {
                    let cfg = settings_lock.read().clone();
                    let rules = rules_lock.read().clone();
                    let (proc_name, win_title, _) = get_active_window_info();

                    let matched = if !proc_name.is_empty() || !win_title.is_empty() {
                        match_rule(&rules, &proc_name, &win_title)
                    } else {
                        None
                    };

                    // Opt-in local-only activity aggregator
                    if cfg.focus_guard.activity_tracker_opt_in && !proc_name.is_empty() {
                        let cat = matched
                            .map(|r| r.category.clone())
                            .unwrap_or_else(|| "neutral".into());
                        *activity_buf.entry((proc_name.clone(), cat)).or_default() += 2;
                    }

                    flush_ticks += 1;
                    if flush_ticks >= 30 {
                        flush_ticks = 0;
                        if !activity_buf.is_empty() {
                            let now_ms = Utc::now().timestamp_millis();
                            let hour_bucket = (now_ms / 3_600_000) * 3_600_000;
                            let entries: Vec<(String, String, i64)> = activity_buf
                                .drain()
                                .map(|((a, c), s)| (a, c, s))
                                .collect();
                            let _ = repos::record_activity_batch(&db.pool, hour_bucket, &entries).await;
                        }
                    }

                    // Gentle Distraction Shield only triggers during active focus Pomodoro
                    let pomo = pomodoro.snapshot();
                    let in_focus = pomo.is_running && !pomo.is_paused && !pomo.mode.is_break();
                    if !in_focus || !cfg.focus_guard.distraction_shield_enabled || guard_state.is_snoozed() {
                        distraction_since = None;
                        continue;
                    }

                    let is_distracting = matched
                        .map(|r| r.category == "distracting" && r.nudge_mode != "log_only")
                        .unwrap_or(false);

                    if !is_distracting {
                        distraction_since = None;
                        continue;
                    }

                    let rule = matched.expect("checked");
                    let grace = rule.grace_period_sec.max(cfg.focus_guard.grace_period_sec).max(3) as u64;
                    let key = format!("{}:{}", proc_name, rule.pattern);

                    match &distraction_since {
                        Some((prev_key, since)) if prev_key == &key => {
                            let cooldown_ok = last_nudge_at
                                .map(|t| t.elapsed() >= Duration::from_secs(90))
                                .unwrap_or(true);
                            if since.elapsed() >= Duration::from_secs(grace) && cooldown_ok {
                                last_nudge_at = Some(Instant::now());
                                let _ = DistractionDetectedEvent {
                                    app_name: if proc_name.is_empty() { rule.pattern.clone() } else { proc_name },
                                    window_title: win_title,
                                    remaining_pomo_sec: pomo.remaining_sec,
                                    nudge_mode: rule.nudge_mode.clone(),
                                }.emit(&app_handle);
                            }
                        }
                        _ => {
                            distraction_since = Some((key, Instant::now()));
                        }
                    }
                }
            }
        }
    });
}

use chrono::Utc;
use parking_lot::Mutex;

use crate::domain::{PomodoroMode, PomodoroSettings, PomodoroState};

pub struct PomodoroCompletion {
    pub mode: PomodoroMode,
    pub planned_sec: i64,
    pub actual_sec: i64,
    pub task_id: Option<String>,
    pub coins_earned: i64,
    pub xp_earned: i64,
    pub started_at: i64,
    pub ended_at: i64,
    pub next_recommended_mode: PomodoroMode,
    pub next_recommended_sec: i64,
}

pub struct PomodoroEngine {
    inner: Mutex<PomodoroState>,
}

impl PomodoroEngine {
    pub fn new(settings: &PomodoroSettings) -> Self {
        let planned = settings.work_minutes * 60;
        Self {
            inner: Mutex::new(PomodoroState {
                is_running: false,
                is_paused: false,
                mode: PomodoroMode::Pomodoro,
                phase_label: "Focus Ready".into(),
                remaining_sec: planned,
                elapsed_sec: 0,
                planned_sec: planned,
                linked_task_id: None,
                linked_task_title: None,
                cycle_count: 0,
                started_at: None,
            }),
        }
    }

    pub fn snapshot(&self) -> PomodoroState {
        self.inner.lock().clone()
    }

    pub fn start(
        &self,
        mode: PomodoroMode,
        custom_minutes: Option<i64>,
        task_id: Option<String>,
        task_title: Option<String>,
        settings: &PomodoroSettings,
    ) -> PomodoroState {
        let mut s = self.inner.lock();
        let planned_sec = match mode {
            PomodoroMode::Pomodoro => custom_minutes.unwrap_or(settings.work_minutes).max(1) * 60,
            PomodoroMode::DeepWork => custom_minutes.unwrap_or(50).max(1) * 60,
            PomodoroMode::Ultradian => custom_minutes.unwrap_or(90).max(1) * 60,
            PomodoroMode::ShortBreak => custom_minutes.unwrap_or(settings.short_break_minutes).max(1) * 60,
            PomodoroMode::LongBreak => custom_minutes.unwrap_or(settings.long_break_minutes).max(1) * 60,
            PomodoroMode::Custom => custom_minutes.unwrap_or(25).max(1) * 60,
            PomodoroMode::Flowtime => 0,
        };

        s.is_running = true;
        s.is_paused = false;
        s.mode = mode;
        s.phase_label = match mode {
            PomodoroMode::Pomodoro => "Focus Session".into(),
            PomodoroMode::DeepWork => "Deep Work".into(),
            PomodoroMode::Ultradian => "Ultradian Cycle".into(),
            PomodoroMode::Flowtime => "Flowtime Stopwatch".into(),
            PomodoroMode::ShortBreak => "Short Tea Break".into(),
            PomodoroMode::LongBreak => "Long Cozy Break".into(),
            PomodoroMode::Custom => "Custom Focus".into(),
        };
        s.planned_sec = planned_sec;
        s.remaining_sec = planned_sec;
        s.elapsed_sec = 0;
        if task_id.is_some() {
            s.linked_task_id = task_id;
            s.linked_task_title = task_title;
        }
        s.started_at = Some(Utc::now().timestamp_millis());
        s.clone()
    }

    pub fn pause_or_resume(&self) -> PomodoroState {
        let mut s = self.inner.lock();
        if s.is_running {
            s.is_paused = !s.is_paused;
        }
        s.clone()
    }

    pub fn extend_minutes(&self, extra_minutes: i64) -> PomodoroState {
        let mut s = self.inner.lock();
        let extra = extra_minutes.max(1) * 60;
        if s.mode != PomodoroMode::Flowtime {
            s.planned_sec += extra;
            s.remaining_sec += extra;
        }
        s.clone()
    }

    pub fn link_task(&self, task_id: Option<String>, task_title: Option<String>) -> PomodoroState {
        let mut s = self.inner.lock();
        s.linked_task_id = task_id;
        s.linked_task_title = task_title;
        s.clone()
    }

    /// Updates remaining/planned seconds while the timer is idle (not actively ticking).
    pub fn apply_idle_duration(&self, settings: &PomodoroSettings) -> PomodoroState {
        let mut s = self.inner.lock();
        if !s.is_running {
            let sec = match s.mode {
                PomodoroMode::ShortBreak => settings.short_break_minutes.max(1) * 60,
                PomodoroMode::LongBreak => settings.long_break_minutes.max(1) * 60,
                PomodoroMode::Flowtime => 0,
                _ => settings.work_minutes.max(1) * 60,
            };
            s.planned_sec = sec;
            s.remaining_sec = sec;
            s.elapsed_sec = 0;
        }
        s.clone()
    }

    /// Advances the timer by 1 second. Returns Some(PomodoroCompletion) if a countdown phase finished.
    pub fn tick_one_second(&self, settings: &PomodoroSettings) -> (PomodoroState, Option<PomodoroCompletion>) {
        let mut s = self.inner.lock();
        if !s.is_running || s.is_paused {
            return (s.clone(), None);
        }

        s.elapsed_sec += 1;

        if s.mode == PomodoroMode::Flowtime {
            return (s.clone(), None);
        }

        if s.remaining_sec > 0 {
            s.remaining_sec -= 1;
        }

        if s.remaining_sec <= 0 {
            let now = Utc::now().timestamp_millis();
            let started = s.started_at.unwrap_or(now - s.elapsed_sec * 1000);
            let completed_mode = s.mode;
            let actual_sec = s.elapsed_sec.max(1);
            let planned_sec = s.planned_sec;
            let task_id = s.linked_task_id.clone();

            let (coins, xp) = if completed_mode.is_break() {
                (2, 5)
            } else {
                let mins = (actual_sec / 60).max(1);
                (mins, mins * 2)
            };

            if !completed_mode.is_break() {
                s.cycle_count += 1;
            }

            let next_mode = if completed_mode.is_break() {
                PomodoroMode::Pomodoro
            } else if s.cycle_count % settings.cycles_before_long_break.max(1) == 0 {
                PomodoroMode::LongBreak
            } else {
                PomodoroMode::ShortBreak
            };

            let next_sec = match next_mode {
                PomodoroMode::LongBreak => settings.long_break_minutes * 60,
                PomodoroMode::ShortBreak => settings.short_break_minutes * 60,
                _ => settings.work_minutes * 60,
            };

            s.is_running = false;
            s.is_paused = false;
            s.mode = next_mode;
            s.planned_sec = next_sec;
            s.remaining_sec = next_sec;
            s.elapsed_sec = 0;
            s.started_at = None;
            s.phase_label = if next_mode.is_break() {
                "Break Ready".into()
            } else {
                "Focus Ready".into()
            };

            let completion = PomodoroCompletion {
                mode: completed_mode,
                planned_sec,
                actual_sec,
                task_id,
                coins_earned: coins,
                xp_earned: xp,
                started_at: started,
                ended_at: now,
                next_recommended_mode: next_mode,
                next_recommended_sec: next_sec,
            };
            return (s.clone(), Some(completion));
        }

        (s.clone(), None)
    }

    pub fn stop_or_finish(&self, settings: &PomodoroSettings) -> (PomodoroState, Option<PomodoroCompletion>) {
        let mut s = self.inner.lock();
        if !s.is_running && s.elapsed_sec == 0 {
            return (s.clone(), None);
        }

        let now = Utc::now().timestamp_millis();
        let started = s.started_at.unwrap_or(now - s.elapsed_sec * 1000);
        let actual_sec = s.elapsed_sec;
        let completed_mode = s.mode;
        let task_id = s.linked_task_id.clone();

        let completion = if actual_sec >= 60 && !completed_mode.is_break() {
            let mins = (actual_sec / 60).max(1);
            let break_sec = if completed_mode == PomodoroMode::Flowtime {
                ((actual_sec / 5).max(180)).min(1800)
            } else {
                settings.short_break_minutes * 60
            };
            Some(PomodoroCompletion {
                mode: completed_mode,
                planned_sec: s.planned_sec.max(actual_sec),
                actual_sec,
                task_id,
                coins_earned: mins,
                xp_earned: mins * 2,
                started_at: started,
                ended_at: now,
                next_recommended_mode: PomodoroMode::ShortBreak,
                next_recommended_sec: break_sec,
            })
        } else {
            None
        };

        let reset_sec = settings.work_minutes * 60;
        s.is_running = false;
        s.is_paused = false;
        s.mode = PomodoroMode::Pomodoro;
        s.phase_label = "Focus Ready".into();
        s.planned_sec = reset_sec;
        s.remaining_sec = reset_sec;
        s.elapsed_sec = 0;
        s.started_at = None;

        (s.clone(), completion)
    }
}

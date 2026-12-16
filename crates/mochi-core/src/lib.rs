pub mod apps;
pub mod domain;
pub mod error;
pub mod events;
pub mod ics;
pub mod layout;
pub mod parser;
pub mod pomodoro;
pub mod seasonal;

pub use domain::*;
pub use error::DomainError;
pub use events::*;

/// XP threshold helper: 100 XP per level, smooth progression.
pub fn level_for_xp(total_xp: i64) -> i64 {
    ((total_xp.max(0) / 100) + 1).max(1)
}

#[cfg(test)]
mod tests {
    use crate::domain::{PomodoroMode, PomodoroSettings, Task};
    use crate::ics::{export_tasks_to_ics, parse_ics_to_tasks};
    use crate::parser::{eval_math, parse_command_input, parse_quick_task, CommandAction};
    use crate::pomodoro::PomodoroEngine;

    #[test]
    fn test_nlp_quick_capture_parser() {
        let parsed = parse_quick_task("Selesaikan API auth #backend @rust !high tomorrow 14:30 ~3pomo");
        assert_eq!(parsed.title, "Selesaikan API auth");
        assert_eq!(parsed.project_hint.as_deref(), Some("backend"));
        assert_eq!(parsed.tags, vec!["rust"]);
        assert_eq!(parsed.priority, 2);
        assert_eq!(parsed.estimated_pomodoros, 3);
        assert!(parsed.due_at.is_some());
    }

    #[test]
    fn test_command_palette_math_and_commands() {
        assert_eq!(eval_math("25 * 4 + 10"), Some(110.0));
        assert_eq!(eval_math("(100 - 20) / 4"), Some(20.0));
        assert!(eval_math("10 / 0").is_none());

        match parse_command_input("> pomo 45") {
            CommandAction::StartPomodoro { minutes } => assert_eq!(minutes, 45),
            other => panic!("Unexpected command: {:?}", other),
        }
        match parse_command_input("> sound rain_glass 80") {
            CommandAction::SetSoundVolume { track_hint, volume } => {
                assert_eq!(track_hint, "rain_glass");
                assert!((volume - 0.8).abs() < 0.001);
            }
            other => panic!("Unexpected command: {:?}", other),
        }
    }

    #[test]
    fn test_pomodoro_engine_completion() {
        let mut settings = PomodoroSettings::default();
        settings.work_minutes = 1;
        let engine = PomodoroEngine::new(&settings);
        engine.start(PomodoroMode::Pomodoro, Some(1), Some("t1".into()), Some("Test".into()), &settings);

        let mut completed = None;
        for _ in 0..60 {
            let (_state, comp) = engine.tick_one_second(&settings);
            if comp.is_some() {
                completed = comp;
                break;
            }
        }
        let comp = completed.expect("should finish after 60 ticks");
        assert_eq!(comp.actual_sec, 60);
        assert_eq!(comp.next_recommended_mode, PomodoroMode::ShortBreak);
        assert!(comp.coins_earned >= 1);
    }

    #[test]
    fn test_ics_round_trip() {
        let task = Task {
            id: "01940000-0000-7000-8000-000000000001".into(),
            project_id: None,
            parent_task_id: None,
            title: "Design Mochi Theme".into(),
            description_md: "Warm pastel icons".into(),
            status: "todo".into(),
            priority: 2,
            quest_type: "main".into(),
            estimated_pomodoros: 2,
            completed_pomodoros: 0,
            due_at: Some(1_760_000_000_000),
            scheduled_start_at: Some(1_760_000_000_000),
            scheduled_end_at: Some(1_760_003_600_000),
            recurrence_rule: None,
            sort_order: 1.0,
            completed_at: None,
            created_at: 1_760_000_000_000,
            updated_at: 1_760_000_000_000,
            tags: vec![],
        };
        let ics = export_tasks_to_ics(&[task]);
        assert!(ics.contains("BEGIN:VEVENT"));
        let imported = parse_ics_to_tasks(&ics);
        assert_eq!(imported.len(), 1);
        assert_eq!(imported[0].title, "Design Mochi Theme");

        let events = crate::ics::parse_ics_to_calendar_events(&ics);
        assert_eq!(events.len(), 1);
        assert_eq!(events[0].title, "Design Mochi Theme");
    }

    #[test]
    fn test_safe_zone_layout_solver() {
        use crate::domain::WorkAreaBounds;
        use crate::layout::{compute_safe_canvas, resolve_board_rect};

        let wa = WorkAreaBounds {
            monitor_id: "primary".into(),
            x: 0,
            y: 0,
            width: 1920,
            height: 1032,
        };
        let left_safe = compute_safe_canvas(&wa, "left", 160);
        assert!(left_safe.x >= 170.0);
        assert!(left_safe.width < 1920.0);

        let right_safe = compute_safe_canvas(&wa, "right", 160);
        assert_eq!(right_safe.x, 16.0);
        assert_eq!(right_safe.width, left_safe.width);

        let (rx, ry, rw, rh) = resolve_board_rect(&left_safe, 0.0, 0.0, 0.25, 0.25);
        assert!(rx >= left_safe.x);
        assert!(ry >= left_safe.y);
        assert!(rw > 200.0 && rh > 150.0);
    }
}

pub mod focus_guard;
pub mod perf;
pub mod wellness;

pub use focus_guard::FocusGuardState;

#[cfg(test)]
mod tests {
    use super::focus_guard::match_rule;
    use mochi_core::DistractionRule;

    #[test]
    fn test_distraction_rule_matching() {
        let rules = vec![
            DistractionRule {
                id: "1".into(),
                match_type: "window_title_contains".into(),
                pattern: "YouTube".into(),
                category: "distracting".into(),
                nudge_mode: "gentle".into(),
                grace_period_sec: 15,
                is_enabled: true,
            },
            DistractionRule {
                id: "2".into(),
                match_type: "process_name".into(),
                pattern: "code.exe".into(),
                category: "productive".into(),
                nudge_mode: "log_only".into(),
                grace_period_sec: 0,
                is_enabled: true,
            },
        ];

        let m1 = match_rule(&rules, "chrome.exe", "Lo-Fi Radio - YouTube");
        assert_eq!(m1.map(|r| r.pattern.as_str()), Some("YouTube"));

        let m2 = match_rule(&rules, "Code.exe", "main.rs - NovaDesk");
        assert_eq!(m2.map(|r| r.category.as_str()), Some("productive"));
    }
}

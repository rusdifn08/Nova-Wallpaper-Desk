/// Pure offline calendar-based seasonal theme resolver ("Mode Ikut Musim").
/// Automatically switches themes for key festive/seasonal windows and returns
/// the user's chosen `base_theme_id` at all other times of the year.
pub fn resolve_seasonal_theme(month: u32, day: u32, base_theme_id: &str) -> String {
    match (month, day) {
        // Dec 1..=28 -> Natal Jendela Salju
        (12, 1..=28) => "natal_jendela_salju".to_string(),
        // Dec 29..=31 or Jan 1..=5 -> Tahun Baru
        (12, 29..=31) | (1, 1..=5) => "tahun_baru".to_string(),
        // Mar 20..=Apr 20 -> Jendela Bulat Sakura (Spring)
        (3, 20..=31) | (4, 1..=20) => "sakura_round_window".to_string(),
        // Jun 15..=Jul 31 -> Jendela Pantai Cerah (Summer)
        (6, 15..=30) | (7, 1..=31) => "jendela_pantai_cerah".to_string(),
        // Oct 15..=Nov 20 -> Kabin Gunung (Autumn)
        (10, 15..=31) | (11, 1..=20) => "kabin_gunung".to_string(),
        _ => {
            if base_theme_id.trim().is_empty() {
                "dark_study_lamp".to_string()
            } else {
                base_theme_id.to_string()
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_resolve_seasonal_theme_windows() {
        assert_eq!(resolve_seasonal_theme(12, 15, "dark_study_lamp"), "natal_jendela_salju");
        assert_eq!(resolve_seasonal_theme(12, 30, "dark_study_lamp"), "tahun_baru");
        assert_eq!(resolve_seasonal_theme(1, 1, "dark_study_lamp"), "tahun_baru");
        assert_eq!(resolve_seasonal_theme(4, 5, "dark_study_lamp"), "sakura_round_window");
        assert_eq!(resolve_seasonal_theme(7, 10, "dark_study_lamp"), "jendela_pantai_cerah");
        assert_eq!(resolve_seasonal_theme(10, 28, "dark_study_lamp"), "kabin_gunung");
        assert_eq!(resolve_seasonal_theme(8, 10, "dark_study_lamp"), "dark_study_lamp");
    }
}

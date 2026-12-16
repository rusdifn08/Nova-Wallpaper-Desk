pub mod google_oauth;
pub mod ical_sync;
pub mod reminder;

#[cfg(test)]
mod tests {
    use super::*;
    use mochi_db::{repos_v2, MochiDb};
    use std::io::Write;

    #[test]
    fn test_pkce_challenge_generation() {
        let (v, c) = google_oauth::generate_pkce_pair();
        assert!(v.len() >= 40);
        assert!(c.len() >= 40);
        assert_ne!(v, c);
    }

    #[tokio::test]
    async fn test_ical_file_sync_into_sqlite() {
        let db = MochiDb::connect_in_memory().await.expect("db");
        let src = repos_v2::create_calendar_source(
            &db.pool,
            "ical_file",
            "Study Schedule",
            None,
            "#FF5C77",
        )
        .await
        .expect("source");

        let mut tmp = std::env::temp_dir();
        tmp.push("mochi_test_cal.ics");
        let mut f = std::fs::File::create(&tmp).expect("create temp ics");
        write!(
            f,
            "BEGIN:VCALENDAR\r\nVERSION:2.0\r\nBEGIN:VEVENT\r\nUID:evt-1\r\nDTSTART:20261218T090000Z\r\nDTEND:20261218T103000Z\r\nSUMMARY:Rust Study Session\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n"
        )
        .expect("write ics");

        let count = ical_sync::sync_ical_file(&db.pool, &src.id, &tmp)
            .await
            .expect("sync ics");
        let _ = std::fs::remove_file(&tmp);
        assert_eq!(count, 1);

        let events = repos_v2::list_calendar_events(&db.pool).await.expect("events");
        assert!(events.iter().any(|e| e.title == "Rust Study Session"));
    }
}

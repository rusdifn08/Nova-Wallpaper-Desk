use std::collections::HashSet;
use std::time::Duration;

use chrono::Utc;
use mochi_core::CalendarReminderEvent;
use mochi_db::repos_v2;
use mochi_db::MochiDb;
use tauri_specta::Event;
use tokio_util::sync::CancellationToken;

/// Checks cached SQLite calendar events every 60 seconds and emits local
/// `CalendarReminderEvent` notifications when an event enters its reminder window.
pub fn spawn_calendar_reminder_daemon(
    app_handle: tauri::AppHandle,
    db: MochiDb,
    cancel: CancellationToken,
) {
    tokio::spawn(async move {
        let mut interval = tokio::time::interval(Duration::from_secs(60));
        let mut fired: HashSet<String> = HashSet::new();

        loop {
            tokio::select! {
                _ = cancel.cancelled() => break,
                _ = interval.tick() => {
                    let Ok(events) = repos_v2::list_calendar_events(&db.pool).await else {
                        continue;
                    };
                    let now = Utc::now().timestamp_millis();
                    for ev in events {
                        let Some(mins_before) = ev.reminder_minutes_before else { continue };
                        let diff_ms = ev.start_at - now;
                        let window_ms = mins_before.max(1) * 60_000;
                        if diff_ms > 0 && diff_ms <= window_ms && !fired.contains(&ev.id) {
                            fired.insert(ev.id.clone());
                            let _ = CalendarReminderEvent {
                                event_id: ev.id,
                                title: ev.title,
                                start_at: ev.start_at,
                                minutes_until: (diff_ms / 60_000).max(1),
                            }
                            .emit(&app_handle);
                        }
                    }
                }
            }
        }
    });
}

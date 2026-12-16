use std::path::Path;

use mochi_core::ics::parse_ics_to_calendar_events;
use mochi_core::DomainError;
use mochi_db::repos_v2;
use sqlx::SqlitePool;
use tracing::{debug, warn};

/// Sync a remote `.ics` / private iCal URL directly into local SQLite `calendar_events_cache`.
/// Graceful offline behavior: network failures log at debug/warn without deleting existing cached events.
pub async fn sync_ical_url(
    pool: &SqlitePool,
    source_id: &str,
    url: &str,
) -> Result<i64, DomainError> {
    let client = reqwest::Client::builder()
        .timeout(std::time::Duration::from_secs(12))
        .build()
        .map_err(|e| DomainError::Io(e.to_string()))?;

    let resp = match client.get(url).send().await {
        Ok(r) => r,
        Err(err) => {
            debug!(source_id, "Offline or unreachable iCal URL ({err}); keeping cached events");
            return Err(DomainError::Io(format!("Offline / iCal fetch error: {err}")));
        }
    };

    if !resp.status().is_success() {
        let code = resp.status();
        warn!(source_id, %code, "iCal endpoint returned non-success status");
        return Err(DomainError::Io(format!("HTTP {code}")));
    }

    let body = resp.text().await.map_err(|e| DomainError::Io(e.to_string()))?;
    let events = parse_ics_to_calendar_events(&body);
    let count = repos_v2::upsert_calendar_events_atomic(pool, source_id, &events).await?;
    Ok(count)
}

/// Sync a local `.ics` file into `calendar_events_cache`.
pub async fn sync_ical_file(
    pool: &SqlitePool,
    source_id: &str,
    file_path: &Path,
) -> Result<i64, DomainError> {
    let body = tokio::fs::read_to_string(file_path)
        .await
        .map_err(|e| DomainError::Io(e.to_string()))?;
    let events = parse_ics_to_calendar_events(&body);
    let count = repos_v2::upsert_calendar_events_atomic(pool, source_id, &events).await?;
    Ok(count)
}

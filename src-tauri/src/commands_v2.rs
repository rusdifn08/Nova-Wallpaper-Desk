use std::path::PathBuf;

use base64::engine::general_purpose::STANDARD;
use base64::Engine;
use mochi_calendar_sync::{google_oauth, ical_sync};
use mochi_core::{
    CalendarEvent, CalendarSource, CreateLocalEventInput, DailyProgressStats, DomainError,
    JournalMonthlyNote, JournalPage, PosterQuote, ProfileUpdatedEvent, RoamingPetConfig,
    UpdatePersonalizationInput, UpsertJournalPageInput, UserProfile, WorkAreaBounds,
    WorkspaceDataChangedEvent,
};
use mochi_db::{repos_v2, MochiDb};
use tauri::{AppHandle, State};
use tauri_specta::Event;

use crate::state::AppState;

// ============================================================================
// PERSONALIZATION, POSTER PHOTO, PROGRESS & SAFE-ZONE
// ============================================================================

#[tauri::command]
#[specta::specta]
pub async fn update_v2_personalization(
    app: AppHandle,
    state: State<'_, AppState>,
    input: UpdatePersonalizationInput,
) -> Result<UserProfile, DomainError> {
    let profile = repos_v2::update_v2_personalization(&state.db.pool, input).await?;
    let _ = ProfileUpdatedEvent {
        profile: profile.clone(),
    }
    .emit(&app);
    Ok(profile)
}

#[tauri::command]
#[specta::specta]
pub async fn import_poster_photo(
    app: AppHandle,
    state: State<'_, AppState>,
    source_path: String,
) -> Result<UserProfile, DomainError> {
    let src = PathBuf::from(&source_path);
    let bytes = tokio::fs::read(&src)
        .await
        .map_err(|e| DomainError::Io(e.to_string()))?;
    if bytes.len() > 6 * 1024 * 1024 {
        return Err(DomainError::Validation(
            "Poster image must be smaller than 6 MB".into(),
        ));
    }

    let ext = src
        .extension()
        .and_then(|s| s.to_str())
        .unwrap_or("png")
        .to_lowercase();
    let mime = match ext.as_str() {
        "jpg" | "jpeg" => "image/jpeg",
        "webp" => "image/webp",
        "gif" => "image/gif",
        _ => "image/png",
    };

    let data_dir = MochiDb::default_data_dir().join("posters");
    tokio::fs::create_dir_all(&data_dir)
        .await
        .map_err(|e| DomainError::Io(e.to_string()))?;
    let dest = data_dir.join(format!("poster_frame.{ext}"));
    tokio::fs::write(&dest, &bytes)
        .await
        .map_err(|e| DomainError::Io(e.to_string()))?;

    let data_url = format!("data:{mime};base64,{}", STANDARD.encode(&bytes));
    let profile = repos_v2::update_v2_personalization(
        &state.db.pool,
        UpdatePersonalizationInput {
            display_name: None,
            poster_quote: None,
            poster_quote_line_2: None,
            poster_image_path: Some(data_url),
            icon_safe_zone: None,
            icon_safe_margin_px: None,
            animations_enabled: None,
            onboarding_completed: None,
            show_greeting_pill: None,
        },
    )
    .await?;

    let _ = ProfileUpdatedEvent {
        profile: profile.clone(),
    }
    .emit(&app);
    Ok(profile)
}

#[tauri::command]
#[specta::specta]
pub async fn get_daily_progress_stats(
    state: State<'_, AppState>,
) -> Result<DailyProgressStats, DomainError> {
    repos_v2::get_daily_progress_stats(&state.db.pool).await
}

#[tauri::command]
#[specta::specta]
pub fn get_monitor_work_area(
    state: State<'_, AppState>,
    monitor_id: String,
) -> Result<WorkAreaBounds, DomainError> {
    Ok(state.wallpaper_host.get_monitor_work_area(&monitor_id))
}

#[tauri::command]
#[specta::specta]
pub async fn factory_reset_with_backup(
    app: AppHandle,
    state: State<'_, AppState>,
) -> Result<String, DomainError> {
    let backup_path = state.db.factory_reset_with_emergency_backup().await?;
    let _ = WorkspaceDataChangedEvent {
        scope: "reset".into(),
    }
    .emit(&app);
    Ok(backup_path)
}

// ============================================================================
// ROAMING TASKBAR PET
// ============================================================================

#[tauri::command]
#[specta::specta]
pub async fn get_roaming_pet_config(
    state: State<'_, AppState>,
) -> Result<RoamingPetConfig, DomainError> {
    repos_v2::get_roaming_pet_config(&state.db.pool).await
}

#[tauri::command]
#[specta::specta]
pub async fn update_roaming_pet_config(
    app: AppHandle,
    state: State<'_, AppState>,
    config: RoamingPetConfig,
) -> Result<RoamingPetConfig, DomainError> {
    let saved = repos_v2::update_roaming_pet_config(&state.db.pool, config).await?;
    let _ = WorkspaceDataChangedEvent {
        scope: "roaming_pet".into(),
    }
    .emit(&app);
    Ok(saved)
}

// ============================================================================
// OPEN-BOOK 2-PAGE JOURNAL & MONTHLY NOTES
// ============================================================================

#[tauri::command]
#[specta::specta]
pub async fn get_journal_page(
    state: State<'_, AppState>,
    entry_date: String,
) -> Result<JournalPage, DomainError> {
    repos_v2::get_journal_page(&state.db.pool, &entry_date).await
}

#[tauri::command]
#[specta::specta]
pub async fn upsert_journal_page(
    app: AppHandle,
    state: State<'_, AppState>,
    input: UpsertJournalPageInput,
) -> Result<JournalPage, DomainError> {
    let page = repos_v2::upsert_journal_page(&state.db.pool, input).await?;
    let _ = WorkspaceDataChangedEvent {
        scope: "journal".into(),
    }
    .emit(&app);
    Ok(page)
}

#[tauri::command]
#[specta::specta]
pub async fn get_monthly_note(
    state: State<'_, AppState>,
    year_month: String,
) -> Result<JournalMonthlyNote, DomainError> {
    repos_v2::get_monthly_note(&state.db.pool, &year_month).await
}

#[tauri::command]
#[specta::specta]
pub async fn upsert_monthly_note(
    app: AppHandle,
    state: State<'_, AppState>,
    year_month: String,
    content: String,
) -> Result<JournalMonthlyNote, DomainError> {
    let note = repos_v2::upsert_monthly_note(&state.db.pool, &year_month, &content).await?;
    let _ = WorkspaceDataChangedEvent {
        scope: "journal".into(),
    }
    .emit(&app);
    Ok(note)
}

#[tauri::command]
#[specta::specta]
pub async fn export_monthly_journal_markdown(
    state: State<'_, AppState>,
    year_month: String,
    output_path: String,
) -> Result<String, DomainError> {
    let monthly = repos_v2::get_monthly_note(&state.db.pool, &year_month).await?;
    let pages = repos_v2::list_journal_pages_for_month(&state.db.pool, &year_month).await?;

    let mut md = format!("# MochiDesk Journal — {year_month}\n\n");
    if !monthly.content.trim().is_empty() {
        md.push_str("## Catatan Bulanan\n");
        md.push_str(&monthly.content);
        md.push_str("\n\n---\n\n");
    }

    for p in pages {
        md.push_str(&format!("## {}\n", p.entry_date));
        if let Some(m) = p.mood_sticker {
            md.push_str(&format!("- **Mood:** {m}\n"));
        }
        let grats: Vec<&str> = [&p.gratitude_1, &p.gratitude_2, &p.gratitude_3]
            .into_iter()
            .filter(|s| !s.trim().is_empty())
            .map(|s| s.as_str())
            .collect();
        if !grats.is_empty() {
            md.push_str("- **Bersyukur untuk:**\n");
            for g in grats {
                md.push_str(&format!("  - {g}\n"));
            }
        }
        if !p.story_content.trim().is_empty() {
            md.push_str("\n");
            md.push_str(&p.story_content);
            md.push_str("\n");
        }
        md.push_str("\n---\n\n");
    }

    tokio::fs::write(&output_path, md)
        .await
        .map_err(|e| DomainError::Io(e.to_string()))?;
    Ok(output_path)
}

// ============================================================================
// HYBRID OFFLINE-FIRST CALENDAR & SYNC
// ============================================================================

#[tauri::command]
#[specta::specta]
pub async fn list_calendar_sources(
    state: State<'_, AppState>,
) -> Result<Vec<CalendarSource>, DomainError> {
    repos_v2::list_calendar_sources(&state.db.pool).await
}

#[tauri::command]
#[specta::specta]
pub async fn list_calendar_events(
    state: State<'_, AppState>,
) -> Result<Vec<CalendarEvent>, DomainError> {
    repos_v2::list_calendar_events(&state.db.pool).await
}

#[tauri::command]
#[specta::specta]
pub async fn create_local_calendar_event(
    app: AppHandle,
    state: State<'_, AppState>,
    input: CreateLocalEventInput,
) -> Result<CalendarEvent, DomainError> {
    let ev = repos_v2::create_local_calendar_event(&state.db.pool, input).await?;
    let _ = WorkspaceDataChangedEvent {
        scope: "calendar".into(),
    }
    .emit(&app);
    Ok(ev)
}

#[tauri::command]
#[specta::specta]
pub async fn delete_calendar_event(
    app: AppHandle,
    state: State<'_, AppState>,
    event_id: String,
) -> Result<(), DomainError> {
    repos_v2::delete_calendar_event(&state.db.pool, &event_id).await?;
    let _ = WorkspaceDataChangedEvent {
        scope: "calendar".into(),
    }
    .emit(&app);
    Ok(())
}

#[tauri::command]
#[specta::specta]
pub async fn add_ical_url_source(
    app: AppHandle,
    state: State<'_, AppState>,
    display_name: String,
    ical_url: String,
) -> Result<CalendarSource, DomainError> {
    let src = repos_v2::create_calendar_source(
        &state.db.pool,
        "ical_url",
        display_name.trim(),
        Some(ical_url.trim().to_string()),
        "#38BDF8",
    )
    .await?;
    let _ = ical_sync::sync_ical_url(&state.db.pool, &src.id, ical_url.trim()).await;
    let _ = WorkspaceDataChangedEvent {
        scope: "calendar".into(),
    }
    .emit(&app);
    Ok(src)
}

#[tauri::command]
#[specta::specta]
pub async fn add_ical_file_source(
    app: AppHandle,
    state: State<'_, AppState>,
    display_name: String,
    file_path: String,
) -> Result<CalendarSource, DomainError> {
    let src = repos_v2::create_calendar_source(
        &state.db.pool,
        "ical_file",
        display_name.trim(),
        Some(file_path.clone()),
        "#74C69D",
    )
    .await?;
    let _ = ical_sync::sync_ical_file(&state.db.pool, &src.id, &PathBuf::from(&file_path)).await;
    let _ = WorkspaceDataChangedEvent {
        scope: "calendar".into(),
    }
    .emit(&app);
    Ok(src)
}

#[tauri::command]
#[specta::specta]
pub async fn sync_calendar_source_now(
    app: AppHandle,
    state: State<'_, AppState>,
    source_id: String,
) -> Result<i64, DomainError> {
    let sources = repos_v2::list_calendar_sources(&state.db.pool).await?;
    let src = sources
        .into_iter()
        .find(|s| s.id == source_id)
        .ok_or_else(|| DomainError::NotFound("CalendarSource".into()))?;

    let count = match src.provider.as_str() {
        "ical_url" => {
            let url = src.source_uri.ok_or_else(|| DomainError::Validation("Missing URL".into()))?;
            ical_sync::sync_ical_url(&state.db.pool, &src.id, &url).await?
        }
        "ical_file" => {
            let p = src.source_uri.ok_or_else(|| DomainError::Validation("Missing file path".into()))?;
            ical_sync::sync_ical_file(&state.db.pool, &src.id, &PathBuf::from(p)).await?
        }
        "google_oauth" => {
            let client_id = src.source_uri.unwrap_or_default();
            google_oauth::sync_google_calendar(&state.db.pool, &src.id, &client_id, src.sync_token).await?
        }
        _ => 0,
    };

    let _ = WorkspaceDataChangedEvent {
        scope: "calendar".into(),
    }
    .emit(&app);
    Ok(count)
}

#[tauri::command]
#[specta::specta]
pub async fn connect_google_calendar(
    app: AppHandle,
    state: State<'_, AppState>,
    client_id: String,
) -> Result<String, DomainError> {
    let id = google_oauth::connect_google_calendar_pkce(&state.db.pool, &client_id).await?;
    let _ = WorkspaceDataChangedEvent {
        scope: "calendar".into(),
    }
    .emit(&app);
    Ok(id)
}

#[tauri::command]
#[specta::specta]
pub async fn disconnect_calendar_source(
    app: AppHandle,
    state: State<'_, AppState>,
    source_id: String,
) -> Result<(), DomainError> {
    let sources = repos_v2::list_calendar_sources(&state.db.pool).await?;
    if let Some(src) = sources.into_iter().find(|s| s.id == source_id) {
        if src.provider == "google_oauth" {
            let _ = google_oauth::delete_refresh_token_from_keychain();
        }
    }
    repos_v2::delete_calendar_source(&state.db.pool, &source_id).await?;
    let _ = WorkspaceDataChangedEvent {
        scope: "calendar".into(),
    }
    .emit(&app);
    Ok(())
}

// ============================================================================
// POSTER QUOTES LIBRARY
// ============================================================================

#[tauri::command]
#[specta::specta]
pub async fn add_poster_quote(
    app: AppHandle,
    state: State<'_, AppState>,
    quote_text: String,
    author_label: String,
) -> Result<PosterQuote, DomainError> {
    let q = repos_v2::add_poster_quote(&state.db.pool, quote_text, author_label).await?;
    let _ = WorkspaceDataChangedEvent {
        scope: "quotes".into(),
    }
    .emit(&app);
    Ok(q)
}

#[tauri::command]
#[specta::specta]
pub async fn delete_poster_quote(
    app: AppHandle,
    state: State<'_, AppState>,
    id: String,
) -> Result<(), DomainError> {
    repos_v2::delete_poster_quote(&state.db.pool, &id).await?;
    let _ = WorkspaceDataChangedEvent {
        scope: "quotes".into(),
    }
    .emit(&app);
    Ok(())
}

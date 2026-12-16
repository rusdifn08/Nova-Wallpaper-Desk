use std::path::PathBuf;
use std::process::Command;

use mochi_core::{
    AutoBackupStatus, CalendarSubcalendar, DecorativeSticker, DomainError, PhotoFrameSlot,
    UpdatePhotoSlotCropInput, UpsertStickerInput, UserPhoto, WorkspaceDataChangedEvent,
};
use mochi_db::{repos_v2, repos_v3, MochiDb};
use tauri::{AppHandle, State};
use tauri_specta::Event;

use crate::state::AppState;

#[tauri::command]
#[specta::specta]
pub async fn ingest_user_photos(
    app: AppHandle,
    state: State<'_, AppState>,
    paths: Vec<String>,
) -> Result<Vec<UserPhoto>, DomainError> {
    let app_dir = MochiDb::default_data_dir();
    let path_bufs: Vec<PathBuf> = paths.into_iter().map(PathBuf::from).collect();
    let results = nova_media::batch_ingest_photos(path_bufs, app_dir, state.db.pool.clone()).await;

    let mut ok_photos = Vec::new();
    for res in results {
        match res {
            Ok(p) => ok_photos.push(p),
            Err(e) => return Err(e),
        }
    }
    let _ = WorkspaceDataChangedEvent {
        scope: "photos".into(),
    }
    .emit(&app);
    Ok(ok_photos)
}

#[tauri::command]
#[specta::specta]
pub async fn delete_user_photo(
    app: AppHandle,
    state: State<'_, AppState>,
    photo_id: String,
) -> Result<(), DomainError> {
    repos_v3::soft_delete_user_photo(&state.db.pool, &photo_id).await?;
    let _ = WorkspaceDataChangedEvent {
        scope: "photos".into(),
    }
    .emit(&app);
    Ok(())
}

#[tauri::command]
#[specta::specta]
pub async fn list_photo_slots(
    state: State<'_, AppState>,
    theme_id: Option<String>,
) -> Result<Vec<PhotoFrameSlot>, DomainError> {
    repos_v3::list_photo_slots(&state.db.pool, theme_id.as_deref()).await
}

#[tauri::command]
#[specta::specta]
pub async fn assign_photo_to_slot(
    app: AppHandle,
    state: State<'_, AppState>,
    theme_id: String,
    slot_key: String,
    frame_style: String,
    rotation_deg: f64,
    photo_id: Option<String>,
) -> Result<PhotoFrameSlot, DomainError> {
    let slot = repos_v3::assign_photo_to_slot(
        &state.db.pool,
        &theme_id,
        &slot_key,
        &frame_style,
        rotation_deg,
        photo_id,
    )
    .await?;
    let _ = WorkspaceDataChangedEvent {
        scope: "photo_slots".into(),
    }
    .emit(&app);
    Ok(slot)
}

#[tauri::command]
#[specta::specta]
pub async fn update_photo_slot_crop(
    app: AppHandle,
    state: State<'_, AppState>,
    input: UpdatePhotoSlotCropInput,
) -> Result<PhotoFrameSlot, DomainError> {
    let slot = repos_v3::update_photo_slot_crop(&state.db.pool, input).await?;
    let _ = WorkspaceDataChangedEvent {
        scope: "photo_slots".into(),
    }
    .emit(&app);
    Ok(slot)
}

#[tauri::command]
#[specta::specta]
pub async fn shuffle_theme_photo_slots(
    app: AppHandle,
    state: State<'_, AppState>,
    theme_id: String,
    slot_specs: Vec<(String, String, f64)>,
) -> Result<Vec<PhotoFrameSlot>, DomainError> {
    let slots = repos_v3::shuffle_theme_photo_slots(&state.db.pool, &theme_id, slot_specs).await?;
    let _ = WorkspaceDataChangedEvent {
        scope: "photo_slots".into(),
    }
    .emit(&app);
    Ok(slots)
}

#[tauri::command]
#[specta::specta]
pub async fn list_decorative_stickers(
    state: State<'_, AppState>,
) -> Result<Vec<DecorativeSticker>, DomainError> {
    repos_v3::list_decorative_stickers(&state.db.pool).await
}

#[tauri::command]
#[specta::specta]
pub async fn upsert_decorative_sticker(
    app: AppHandle,
    state: State<'_, AppState>,
    input: UpsertStickerInput,
) -> Result<DecorativeSticker, DomainError> {
    let st = repos_v3::upsert_decorative_sticker(&state.db.pool, input).await?;
    let _ = WorkspaceDataChangedEvent {
        scope: "stickers".into(),
    }
    .emit(&app);
    Ok(st)
}

#[tauri::command]
#[specta::specta]
pub async fn delete_decorative_sticker(
    app: AppHandle,
    state: State<'_, AppState>,
    sticker_id: String,
) -> Result<(), DomainError> {
    repos_v3::delete_decorative_sticker(&state.db.pool, &sticker_id).await?;
    let _ = WorkspaceDataChangedEvent {
        scope: "stickers".into(),
    }
    .emit(&app);
    Ok(())
}

#[tauri::command]
#[specta::specta]
pub async fn toggle_favorite_theme(
    app: AppHandle,
    state: State<'_, AppState>,
    theme_id: String,
) -> Result<Vec<String>, DomainError> {
    let favs = repos_v3::toggle_favorite_theme(&state.db.pool, &theme_id).await?;
    let _ = WorkspaceDataChangedEvent {
        scope: "favorite_themes".into(),
    }
    .emit(&app);
    Ok(favs)
}

#[tauri::command]
#[specta::specta]
pub async fn dismiss_seasonal_nudge(
    app: AppHandle,
    state: State<'_, AppState>,
    season_key: String,
) -> Result<(), DomainError> {
    repos_v3::dismiss_seasonal_nudge(&state.db.pool, &season_key).await?;
    let _ = WorkspaceDataChangedEvent {
        scope: "seasons".into(),
    }
    .emit(&app);
    Ok(())
}

#[tauri::command]
#[specta::specta]
pub async fn list_calendar_subcalendars(
    state: State<'_, AppState>,
) -> Result<Vec<CalendarSubcalendar>, DomainError> {
    repos_v3::list_calendar_subcalendars(&state.db.pool).await
}

#[tauri::command]
#[specta::specta]
pub async fn toggle_calendar_subcalendar(
    app: AppHandle,
    state: State<'_, AppState>,
    subcalendar_id: String,
    is_selected: bool,
) -> Result<CalendarSubcalendar, DomainError> {
    let updated =
        repos_v3::toggle_calendar_subcalendar(&state.db.pool, &subcalendar_id, is_selected).await?;
    let _ = WorkspaceDataChangedEvent {
        scope: "calendar".into(),
    }
    .emit(&app);
    Ok(updated)
}

#[tauri::command]
#[specta::specta]
pub async fn sync_google_subcalendars(
    app: AppHandle,
    state: State<'_, AppState>,
    source_id: String,
) -> Result<Vec<CalendarSubcalendar>, DomainError> {
    // Ensure primary and local companion sub-calendar entries exist for granular picking
    let sources = repos_v2::list_calendar_sources(&state.db.pool).await?;
    if let Some(src) = sources.into_iter().find(|s| s.id == source_id) {
        repos_v3::upsert_calendar_subcalendar(
            &state.db.pool,
            &src.id,
            "primary",
            &format!("{} (Utama)", src.display_name),
            &src.color_hex,
            true,
        )
        .await?;
    }
    let list = repos_v3::list_calendar_subcalendars(&state.db.pool).await?;
    let _ = WorkspaceDataChangedEvent {
        scope: "calendar".into(),
    }
    .emit(&app);
    Ok(list)
}

#[tauri::command]
#[specta::specta]
pub async fn get_auto_backup_status(
    state: State<'_, AppState>,
) -> Result<AutoBackupStatus, DomainError> {
    repos_v3::get_auto_backup_status(&MochiDb::default_data_dir(), &state.db.pool).await
}

#[tauri::command]
#[specta::specta]
pub async fn open_backups_folder() -> Result<(), DomainError> {
    let backups_dir = MochiDb::default_data_dir().join("backups");
    std::fs::create_dir_all(&backups_dir).map_err(|e| DomainError::Io(e.to_string()))?;

    #[cfg(target_os = "windows")]
    {
        Command::new("explorer")
            .arg(&backups_dir)
            .spawn()
            .map_err(|e| DomainError::Io(e.to_string()))?;
    }
    #[cfg(target_os = "macos")]
    {
        Command::new("open")
            .arg(&backups_dir)
            .spawn()
            .map_err(|e| DomainError::Io(e.to_string()))?;
    }
    #[cfg(target_os = "linux")]
    {
        Command::new("xdg-open")
            .arg(&backups_dir)
            .spawn()
            .map_err(|e| DomainError::Io(e.to_string()))?;
    }
    Ok(())
}

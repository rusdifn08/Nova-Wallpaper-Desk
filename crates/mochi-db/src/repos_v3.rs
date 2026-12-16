use std::path::Path;

use chrono::Utc;
use mochi_core::{
    AutoBackupStatus, CalendarSubcalendar, DecorativeSticker, DomainError, PhotoFrameSlot,
    UpdatePhotoSlotCropInput, UpsertStickerInput, UserPhoto,
};
use nova_media::build_user_photo_urls;
use sqlx::{Row, SqlitePool};
use uuid::Uuid;

fn db_err(e: sqlx::Error) -> DomainError {
    DomainError::Database(e.to_string())
}

async fn active_profile_id(pool: &SqlitePool) -> Result<String, DomainError> {
    if let Some(pid) =
        sqlx::query_scalar::<_, String>("SELECT id FROM workspace_profiles WHERE is_active = 1 LIMIT 1")
            .fetch_optional(pool)
            .await
            .map_err(db_err)?
    {
        return Ok(pid);
    }
    sqlx::query_scalar::<_, String>("SELECT id FROM workspace_profiles LIMIT 1")
        .fetch_optional(pool)
        .await
        .map_err(db_err)?
        .ok_or_else(|| DomainError::NotFound("WorkspaceProfile".into()))
}

// ============================================================================
// USER PHOTO POOL
// ============================================================================

pub async fn list_user_photos(pool: &SqlitePool) -> Result<Vec<UserPhoto>, DomainError> {
    let rows = sqlx::query(
        "SELECT id, content_sha256, original_filename, display_rel_path, thumb_rel_path, width_px, height_px, file_size_bytes, caption, created_at
         FROM user_photos WHERE deleted_at IS NULL ORDER BY created_at DESC",
    )
    .fetch_all(pool)
    .await
    .map_err(db_err)?;

    Ok(rows
        .into_iter()
        .map(|r| {
            let display_rel: String = r.get("display_rel_path");
            let thumb_rel: String = r.get("thumb_rel_path");
            let (display_url, thumb_url) = build_user_photo_urls(&display_rel, &thumb_rel);
            UserPhoto {
                id: r.get("id"),
                content_sha256: r.get("content_sha256"),
                original_filename: r.get("original_filename"),
                display_rel_path: display_rel,
                thumb_rel_path: thumb_rel,
                display_url,
                thumb_url,
                width_px: r.get("width_px"),
                height_px: r.get("height_px"),
                file_size_bytes: r.get("file_size_bytes"),
                caption: r.get::<Option<String>, _>("caption").unwrap_or_default(),
                created_at: r.get("created_at"),
            }
        })
        .collect())
}

pub async fn soft_delete_user_photo(pool: &SqlitePool, photo_id: &str) -> Result<(), DomainError> {
    let now = Utc::now().timestamp_millis();
    sqlx::query("UPDATE user_photos SET deleted_at = ?1 WHERE id = ?2")
        .bind(now)
        .bind(photo_id)
        .execute(pool)
        .await
        .map_err(db_err)?;
    sqlx::query("UPDATE photo_frame_slots SET photo_id = NULL, updated_at = ?1 WHERE photo_id = ?2")
        .bind(now)
        .bind(photo_id)
        .execute(pool)
        .await
        .map_err(db_err)?;
    Ok(())
}

// ============================================================================
// MULTI-FRAME PHOTO WALL SLOTS (IN-FRAME PAN & ZOOM)
// ============================================================================

pub async fn list_photo_slots(
    pool: &SqlitePool,
    theme_id: Option<&str>,
) -> Result<Vec<PhotoFrameSlot>, DomainError> {
    let pid = active_profile_id(pool).await?;
    let rows = match theme_id {
        Some(tid) => {
            sqlx::query(
                "SELECT id, profile_id, theme_id, slot_key, frame_style, photo_id, crop_offset_x, crop_offset_y, zoom_scale, pos_x_norm, pos_y_norm, rotation_deg, caption_override, updated_at
                 FROM photo_frame_slots WHERE profile_id = ?1 AND theme_id = ?2 ORDER BY slot_key ASC",
            )
            .bind(&pid)
            .bind(tid)
            .fetch_all(pool)
            .await
            .map_err(db_err)?
        }
        None => {
            sqlx::query(
                "SELECT id, profile_id, theme_id, slot_key, frame_style, photo_id, crop_offset_x, crop_offset_y, zoom_scale, pos_x_norm, pos_y_norm, rotation_deg, caption_override, updated_at
                 FROM photo_frame_slots WHERE profile_id = ?1 ORDER BY theme_id ASC, slot_key ASC",
            )
            .bind(&pid)
            .fetch_all(pool)
            .await
            .map_err(db_err)?
        }
    };

    Ok(rows
        .into_iter()
        .map(|r| PhotoFrameSlot {
            id: r.get("id"),
            profile_id: r.get("profile_id"),
            theme_id: r.get("theme_id"),
            slot_key: r.get("slot_key"),
            frame_style: r.get("frame_style"),
            photo_id: r.get("photo_id"),
            crop_offset_x: r.get("crop_offset_x"),
            crop_offset_y: r.get("crop_offset_y"),
            zoom_scale: r.get("zoom_scale"),
            pos_x_norm: r.get("pos_x_norm"),
            pos_y_norm: r.get("pos_y_norm"),
            rotation_deg: r.get("rotation_deg"),
            caption_override: r.get::<Option<String>, _>("caption_override").unwrap_or_default(),
            updated_at: r.get("updated_at"),
        })
        .collect())
}

pub async fn assign_photo_to_slot(
    pool: &SqlitePool,
    theme_id: &str,
    slot_key: &str,
    frame_style: &str,
    rotation_deg: f64,
    photo_id: Option<String>,
) -> Result<PhotoFrameSlot, DomainError> {
    let pid = active_profile_id(pool).await?;
    let id = Uuid::now_v7().to_string();
    let now = Utc::now().timestamp_millis();

    sqlx::query(
        "INSERT INTO photo_frame_slots (id, profile_id, theme_id, slot_key, frame_style, photo_id, crop_offset_x, crop_offset_y, zoom_scale, rotation_deg, caption_override, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, 0.0, 0.0, 1.0, ?7, '', ?8)
         ON CONFLICT(profile_id, theme_id, slot_key) DO UPDATE SET
           frame_style = excluded.frame_style,
           photo_id = excluded.photo_id,
           crop_offset_x = 0.0,
           crop_offset_y = 0.0,
           zoom_scale = 1.0,
           updated_at = excluded.updated_at",
    )
    .bind(&id)
    .bind(&pid)
    .bind(theme_id)
    .bind(slot_key)
    .bind(frame_style)
    .bind(&photo_id)
    .bind(rotation_deg)
    .bind(now)
    .execute(pool)
    .await
    .map_err(db_err)?;

    let row = sqlx::query(
        "SELECT id, profile_id, theme_id, slot_key, frame_style, photo_id, crop_offset_x, crop_offset_y, zoom_scale, pos_x_norm, pos_y_norm, rotation_deg, caption_override, updated_at
         FROM photo_frame_slots WHERE profile_id = ?1 AND theme_id = ?2 AND slot_key = ?3",
    )
    .bind(&pid)
    .bind(theme_id)
    .bind(slot_key)
    .fetch_one(pool)
    .await
    .map_err(db_err)?;

    Ok(PhotoFrameSlot {
        id: row.get("id"),
        profile_id: row.get("profile_id"),
        theme_id: row.get("theme_id"),
        slot_key: row.get("slot_key"),
        frame_style: row.get("frame_style"),
        photo_id: row.get("photo_id"),
        crop_offset_x: row.get("crop_offset_x"),
        crop_offset_y: row.get("crop_offset_y"),
        zoom_scale: row.get("zoom_scale"),
        pos_x_norm: row.get("pos_x_norm"),
        pos_y_norm: row.get("pos_y_norm"),
        rotation_deg: row.get("rotation_deg"),
        caption_override: row.get::<Option<String>, _>("caption_override").unwrap_or_default(),
        updated_at: row.get("updated_at"),
    })
}

pub async fn update_photo_slot_crop(
    pool: &SqlitePool,
    input: UpdatePhotoSlotCropInput,
) -> Result<PhotoFrameSlot, DomainError> {
    let now = Utc::now().timestamp_millis();
    let clamped_zoom = input.zoom_scale.clamp(1.0, 3.5);
    let clamped_x = input.crop_offset_x.clamp(-120.0, 120.0);
    let clamped_y = input.crop_offset_y.clamp(-120.0, 120.0);

    sqlx::query(
        "UPDATE photo_frame_slots
         SET crop_offset_x = ?1, crop_offset_y = ?2, zoom_scale = ?3,
             caption_override = COALESCE(?4, caption_override), updated_at = ?5
         WHERE id = ?6",
    )
    .bind(clamped_x)
    .bind(clamped_y)
    .bind(clamped_zoom)
    .bind(input.caption_override)
    .bind(now)
    .bind(&input.slot_id)
    .execute(pool)
    .await
    .map_err(db_err)?;

    let row = sqlx::query(
        "SELECT id, profile_id, theme_id, slot_key, frame_style, photo_id, crop_offset_x, crop_offset_y, zoom_scale, pos_x_norm, pos_y_norm, rotation_deg, caption_override, updated_at
         FROM photo_frame_slots WHERE id = ?1",
    )
    .bind(&input.slot_id)
    .fetch_optional(pool)
    .await
    .map_err(db_err)?
    .ok_or_else(|| DomainError::NotFound("PhotoFrameSlot".into()))?;

    Ok(PhotoFrameSlot {
        id: row.get("id"),
        profile_id: row.get("profile_id"),
        theme_id: row.get("theme_id"),
        slot_key: row.get("slot_key"),
        frame_style: row.get("frame_style"),
        photo_id: row.get("photo_id"),
        crop_offset_x: row.get("crop_offset_x"),
        crop_offset_y: row.get("crop_offset_y"),
        zoom_scale: row.get("zoom_scale"),
        pos_x_norm: row.get("pos_x_norm"),
        pos_y_norm: row.get("pos_y_norm"),
        rotation_deg: row.get("rotation_deg"),
        caption_override: row.get::<Option<String>, _>("caption_override").unwrap_or_default(),
        updated_at: row.get("updated_at"),
    })
}

pub async fn shuffle_theme_photo_slots(
    pool: &SqlitePool,
    theme_id: &str,
    slot_specs: Vec<(String, String, f64)>,
) -> Result<Vec<PhotoFrameSlot>, DomainError> {
    let photos = list_user_photos(pool).await?;
    let pid = active_profile_id(pool).await?;
    let now = Utc::now().timestamp_millis();

    // Rotate photo assignments cleanly using current timestamp seed
    let offset = if photos.is_empty() {
        0
    } else {
        (now as usize) % photos.len()
    };

    for (idx, (slot_key, frame_style, rot)) in slot_specs.iter().enumerate() {
        let chosen_photo = if photos.is_empty() {
            None
        } else {
            Some(photos[(idx + offset) % photos.len()].id.clone())
        };
        let slot_id = Uuid::now_v7().to_string();
        sqlx::query(
            "INSERT INTO photo_frame_slots (id, profile_id, theme_id, slot_key, frame_style, photo_id, crop_offset_x, crop_offset_y, zoom_scale, pos_x_norm, pos_y_norm, rotation_deg, caption_override, updated_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, 0.0, 0.0, 1.0, NULL, NULL, ?7, '', ?8)
             ON CONFLICT(profile_id, theme_id, slot_key) DO UPDATE SET
               photo_id = excluded.photo_id,
               crop_offset_x = 0.0,
               crop_offset_y = 0.0,
               zoom_scale = 1.0,
               pos_x_norm = NULL,
               pos_y_norm = NULL,
               updated_at = excluded.updated_at",
        )
        .bind(&slot_id)
        .bind(&pid)
        .bind(theme_id)
        .bind(slot_key)
        .bind(frame_style)
        .bind(chosen_photo)
        .bind(rot)
        .bind(now)
        .execute(pool)
        .await
        .map_err(db_err)?;
    }

    list_photo_slots(pool, Some(theme_id)).await
}

// ============================================================================
// DECORATIVE CRAFT STICKERS LAYER
// ============================================================================

pub async fn list_decorative_stickers(pool: &SqlitePool) -> Result<Vec<DecorativeSticker>, DomainError> {
    let pid = active_profile_id(pool).await?;
    let rows = sqlx::query(
        "SELECT id, profile_id, theme_id, sticker_asset_key, pos_x_norm, pos_y_norm, scale, rotation_deg, z_index, is_visible, updated_at
         FROM decorative_stickers WHERE profile_id = ?1 ORDER BY z_index ASC, updated_at ASC",
    )
    .bind(&pid)
    .fetch_all(pool)
    .await
    .map_err(db_err)?;

    Ok(rows
        .into_iter()
        .map(|r| DecorativeSticker {
            id: r.get("id"),
            profile_id: r.get("profile_id"),
            theme_id: r.get("theme_id"),
            sticker_asset_key: r.get("sticker_asset_key"),
            pos_x_norm: r.get("pos_x_norm"),
            pos_y_norm: r.get("pos_y_norm"),
            scale: r.get("scale"),
            rotation_deg: r.get("rotation_deg"),
            z_index: r.get("z_index"),
            is_visible: r.get::<i64, _>("is_visible") != 0,
            updated_at: r.get("updated_at"),
        })
        .collect())
}

pub async fn upsert_decorative_sticker(
    pool: &SqlitePool,
    input: UpsertStickerInput,
) -> Result<DecorativeSticker, DomainError> {
    let pid = active_profile_id(pool).await?;
    let id = input.id.unwrap_or_else(|| Uuid::now_v7().to_string());
    let now = Utc::now().timestamp_millis();

    sqlx::query(
        "INSERT INTO decorative_stickers (id, profile_id, theme_id, sticker_asset_key, pos_x_norm, pos_y_norm, scale, rotation_deg, z_index, is_visible, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11)
         ON CONFLICT(id) DO UPDATE SET
           pos_x_norm = excluded.pos_x_norm,
           pos_y_norm = excluded.pos_y_norm,
           scale = excluded.scale,
           rotation_deg = excluded.rotation_deg,
           z_index = excluded.z_index,
           is_visible = excluded.is_visible,
           updated_at = excluded.updated_at",
    )
    .bind(&id)
    .bind(&pid)
    .bind(&input.theme_id)
    .bind(&input.sticker_asset_key)
    .bind(input.pos_x_norm.clamp(0.02, 0.96))
    .bind(input.pos_y_norm.clamp(0.02, 0.94))
    .bind(input.scale.clamp(0.5, 2.5))
    .bind(input.rotation_deg.clamp(-45.0, 45.0))
    .bind(input.z_index)
    .bind(if input.is_visible { 1 } else { 0 })
    .bind(now)
    .execute(pool)
    .await
    .map_err(db_err)?;

    Ok(DecorativeSticker {
        id,
        profile_id: pid,
        theme_id: input.theme_id,
        sticker_asset_key: input.sticker_asset_key,
        pos_x_norm: input.pos_x_norm.clamp(0.02, 0.96),
        pos_y_norm: input.pos_y_norm.clamp(0.02, 0.94),
        scale: input.scale.clamp(0.5, 2.5),
        rotation_deg: input.rotation_deg.clamp(-45.0, 45.0),
        z_index: input.z_index,
        is_visible: input.is_visible,
        updated_at: now,
    })
}

pub async fn delete_decorative_sticker(pool: &SqlitePool, sticker_id: &str) -> Result<(), DomainError> {
    sqlx::query("DELETE FROM decorative_stickers WHERE id = ?1")
        .bind(sticker_id)
        .execute(pool)
        .await
        .map_err(db_err)?;
    Ok(())
}

// ============================================================================
// FAVORITE THEMES & SEASONAL NUDGE DISMISSALS
// ============================================================================

pub async fn list_favorite_theme_ids(pool: &SqlitePool) -> Result<Vec<String>, DomainError> {
    let rows = sqlx::query_scalar::<_, String>(
        "SELECT theme_id FROM favorite_themes ORDER BY created_at DESC",
    )
    .fetch_all(pool)
    .await
    .map_err(db_err)?;
    Ok(rows)
}

pub async fn toggle_favorite_theme(pool: &SqlitePool, theme_id: &str) -> Result<Vec<String>, DomainError> {
    let exists: Option<String> =
        sqlx::query_scalar("SELECT theme_id FROM favorite_themes WHERE theme_id = ?1")
            .bind(theme_id)
            .fetch_optional(pool)
            .await
            .map_err(db_err)?;
    if exists.is_some() {
        sqlx::query("DELETE FROM favorite_themes WHERE theme_id = ?1")
            .bind(theme_id)
            .execute(pool)
            .await
            .map_err(db_err)?;
    } else {
        sqlx::query("INSERT INTO favorite_themes (theme_id, created_at) VALUES (?1, ?2)")
            .bind(theme_id)
            .bind(Utc::now().timestamp_millis())
            .execute(pool)
            .await
            .map_err(db_err)?;
    }
    list_favorite_theme_ids(pool).await
}

pub async fn list_dismissed_seasons(pool: &SqlitePool) -> Result<Vec<String>, DomainError> {
    sqlx::query_scalar::<_, String>("SELECT season_key FROM seasonal_nudge_log")
        .fetch_all(pool)
        .await
        .map_err(db_err)
}

pub async fn dismiss_seasonal_nudge(pool: &SqlitePool, season_key: &str) -> Result<(), DomainError> {
    sqlx::query(
        "INSERT INTO seasonal_nudge_log (season_key, dismissed_at) VALUES (?1, ?2)
         ON CONFLICT(season_key) DO UPDATE SET dismissed_at = excluded.dismissed_at",
    )
    .bind(season_key)
    .bind(Utc::now().timestamp_millis())
    .execute(pool)
    .await
    .map_err(db_err)?;
    Ok(())
}

// ============================================================================
// GRANULAR SUB-CALENDAR SELECTION (MULTI-CALENDAR PICKER)
// ============================================================================

pub async fn list_calendar_subcalendars(
    pool: &SqlitePool,
) -> Result<Vec<CalendarSubcalendar>, DomainError> {
    let rows = sqlx::query(
        "SELECT id, source_id, remote_calendar_id, summary, color_hex, is_selected, updated_at
         FROM calendar_subcalendars ORDER BY summary ASC",
    )
    .fetch_all(pool)
    .await
    .map_err(db_err)?;

    Ok(rows
        .into_iter()
        .map(|r| CalendarSubcalendar {
            id: r.get("id"),
            source_id: r.get("source_id"),
            remote_calendar_id: r.get("remote_calendar_id"),
            summary: r.get("summary"),
            color_hex: r.get("color_hex"),
            is_selected: r.get::<i64, _>("is_selected") != 0,
            updated_at: r.get("updated_at"),
        })
        .collect())
}

pub async fn upsert_calendar_subcalendar(
    pool: &SqlitePool,
    source_id: &str,
    remote_calendar_id: &str,
    summary: &str,
    color_hex: &str,
    is_selected: bool,
) -> Result<CalendarSubcalendar, DomainError> {
    let id = Uuid::now_v7().to_string();
    let now = Utc::now().timestamp_millis();
    sqlx::query(
        "INSERT INTO calendar_subcalendars (id, source_id, remote_calendar_id, summary, color_hex, is_selected, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)
         ON CONFLICT(source_id, remote_calendar_id) DO UPDATE SET
           summary = excluded.summary,
           color_hex = excluded.color_hex,
           updated_at = excluded.updated_at",
    )
    .bind(&id)
    .bind(source_id)
    .bind(remote_calendar_id)
    .bind(summary)
    .bind(color_hex)
    .bind(if is_selected { 1 } else { 0 })
    .bind(now)
    .execute(pool)
    .await
    .map_err(db_err)?;

    let r = sqlx::query(
        "SELECT id, source_id, remote_calendar_id, summary, color_hex, is_selected, updated_at
         FROM calendar_subcalendars WHERE source_id = ?1 AND remote_calendar_id = ?2",
    )
    .bind(source_id)
    .bind(remote_calendar_id)
    .fetch_one(pool)
    .await
    .map_err(db_err)?;

    Ok(CalendarSubcalendar {
        id: r.get("id"),
        source_id: r.get("source_id"),
        remote_calendar_id: r.get("remote_calendar_id"),
        summary: r.get("summary"),
        color_hex: r.get("color_hex"),
        is_selected: r.get::<i64, _>("is_selected") != 0,
        updated_at: r.get("updated_at"),
    })
}

pub async fn toggle_calendar_subcalendar(
    pool: &SqlitePool,
    subcalendar_id: &str,
    is_selected: bool,
) -> Result<CalendarSubcalendar, DomainError> {
    let now = Utc::now().timestamp_millis();
    sqlx::query("UPDATE calendar_subcalendars SET is_selected = ?1, updated_at = ?2 WHERE id = ?3")
        .bind(if is_selected { 1 } else { 0 })
        .bind(now)
        .bind(subcalendar_id)
        .execute(pool)
        .await
        .map_err(db_err)?;

    let r = sqlx::query(
        "SELECT id, source_id, remote_calendar_id, summary, color_hex, is_selected, updated_at
         FROM calendar_subcalendars WHERE id = ?1",
    )
    .bind(subcalendar_id)
    .fetch_optional(pool)
    .await
    .map_err(db_err)?
    .ok_or_else(|| DomainError::NotFound("CalendarSubcalendar".into()))?;

    Ok(CalendarSubcalendar {
        id: r.get("id"),
        source_id: r.get("source_id"),
        remote_calendar_id: r.get("remote_calendar_id"),
        summary: r.get("summary"),
        color_hex: r.get("color_hex"),
        is_selected: r.get::<i64, _>("is_selected") != 0,
        updated_at: r.get("updated_at"),
    })
}

// ============================================================================
// TRANSPARENT AUTO-BACKUP STATUS INSPECTOR
// ============================================================================

pub async fn get_auto_backup_status(
    data_dir: &Path,
    pool: &SqlitePool,
) -> Result<AutoBackupStatus, DomainError> {
    let backups_dir = data_dir.join("backups");
    let mut latest_at: Option<i64> = None;
    let mut latest_size: i64 = 0;
    let mut count: i64 = 0;

    if let Ok(entries) = std::fs::read_dir(&backups_dir) {
        for entry in entries.flatten() {
            let p = entry.path();
            if p.extension().and_then(|s| s.to_str()) == Some("db") {
                count += 1;
                if let Ok(meta) = entry.metadata() {
                    let mod_ms = meta
                        .modified()
                        .ok()
                        .and_then(|st| st.duration_since(std::time::UNIX_EPOCH).ok())
                        .map(|d| d.as_millis() as i64);
                    if mod_ms.unwrap_or(0) >= latest_at.unwrap_or(0) {
                        latest_at = mod_ms;
                        latest_size = meta.len() as i64;
                    }
                }
            }
        }
    }

    if latest_at.is_none() {
        let row = sqlx::query(
            "SELECT last_auto_backup_at, last_auto_backup_size_bytes FROM user_profile LIMIT 1",
        )
        .fetch_optional(pool)
        .await
        .map_err(db_err)?;
        if let Some(r) = row {
            latest_at = r.get("last_auto_backup_at");
            latest_size = r
                .get::<Option<i64>, _>("last_auto_backup_size_bytes")
                .unwrap_or(0);
        }
    }

    Ok(AutoBackupStatus {
        is_active: true,
        backups_dir: backups_dir.to_string_lossy().to_string(),
        last_backup_at: latest_at,
        last_backup_size_bytes: latest_size,
        backup_count: count,
    })
}

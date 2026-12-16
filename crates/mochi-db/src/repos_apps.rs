use chrono::Utc;
use mochi_core::apps::classify_app_genre;
use mochi_core::{AddAppShortcutInput, AppFolder, AppShortcut, CreateAppFolderInput, DomainError};
use sqlx::{Row, SqlitePool};
use uuid::Uuid;

fn db_err(e: sqlx::Error) -> DomainError {
    DomainError::Database(e.to_string())
}

pub async fn list_app_folders(pool: &SqlitePool) -> Result<Vec<AppFolder>, DomainError> {
    let rows = sqlx::query(
        "SELECT id, name, genre_key, icon_emoji, accent_hex, sort_order, is_collapsed, show_on_wallpaper, created_at, updated_at
         FROM app_folders ORDER BY sort_order ASC, created_at ASC",
    )
    .fetch_all(pool)
    .await
    .map_err(db_err)?;

    Ok(rows
        .into_iter()
        .map(|r| AppFolder {
            id: r.get("id"),
            name: r.get("name"),
            genre_key: r.get("genre_key"),
            icon_emoji: r.get("icon_emoji"),
            accent_hex: r.get("accent_hex"),
            sort_order: r.get("sort_order"),
            is_collapsed: r.get::<i64, _>("is_collapsed") != 0,
            show_on_wallpaper: r.get::<i64, _>("show_on_wallpaper") != 0,
            created_at: r.get("created_at"),
            updated_at: r.get("updated_at"),
        })
        .collect())
}

pub async fn list_app_shortcuts(pool: &SqlitePool) -> Result<Vec<AppShortcut>, DomainError> {
    let rows = sqlx::query(
        "SELECT id, folder_id, name, target_path, genre_key, is_pinned, launch_count, last_launched_at, created_at, updated_at
         FROM app_shortcuts ORDER BY is_pinned DESC, launch_count DESC, name COLLATE NOCASE ASC",
    )
    .fetch_all(pool)
    .await
    .map_err(db_err)?;

    Ok(rows
        .into_iter()
        .map(|r| AppShortcut {
            id: r.get("id"),
            folder_id: r.get("folder_id"),
            name: r.get("name"),
            target_path: r.get("target_path"),
            genre_key: r.get("genre_key"),
            is_pinned: r.get::<i64, _>("is_pinned") != 0,
            launch_count: r.get("launch_count"),
            last_launched_at: r.get("last_launched_at"),
            created_at: r.get("created_at"),
            updated_at: r.get("updated_at"),
            icon_url: None,
        })
        .collect())
}

pub async fn create_app_folder(
    pool: &SqlitePool,
    input: CreateAppFolderInput,
) -> Result<AppFolder, DomainError> {
    if input.name.trim().is_empty() {
        return Err(DomainError::Validation("Nama folder tidak boleh kosong".into()));
    }
    let id = Uuid::now_v7().to_string();
    let now = Utc::now().timestamp_millis();
    let max_order: i64 = sqlx::query_scalar("SELECT COALESCE(MAX(sort_order), 0) FROM app_folders")
        .fetch_one(pool)
        .await
        .map_err(db_err)?;

    let icon = if input.icon_emoji.trim().is_empty() {
        "📁".to_string()
    } else {
        input.icon_emoji.trim().to_string()
    };
    let accent = if input.accent_hex.trim().is_empty() {
        "#FF5B37".to_string()
    } else {
        input.accent_hex.trim().to_string()
    };

    sqlx::query(
        "INSERT INTO app_folders (id, name, genre_key, icon_emoji, accent_hex, sort_order, is_collapsed, show_on_wallpaper, created_at, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, 0, 1, ?7, ?7)",
    )
    .bind(&id)
    .bind(input.name.trim())
    .bind(input.genre_key.trim())
    .bind(&icon)
    .bind(&accent)
    .bind(max_order + 1)
    .bind(now)
    .execute(pool)
    .await
    .map_err(db_err)?;

    Ok(AppFolder {
        id,
        name: input.name.trim().to_string(),
        genre_key: input.genre_key.trim().to_string(),
        icon_emoji: icon,
        accent_hex: accent,
        sort_order: max_order + 1,
        is_collapsed: false,
        show_on_wallpaper: true,
        created_at: now,
        updated_at: now,
    })
}

pub async fn delete_app_folder(pool: &SqlitePool, folder_id: &str) -> Result<(), DomainError> {
    // Reassign shortcuts cleanly into remaining folder if another folder exists before deleting
    let fallback: Option<(String, String)> = sqlx::query_as(
        "SELECT id, genre_key FROM app_folders WHERE id != ?1 ORDER BY CASE WHEN genre_key = 'tools' THEN 0 ELSE 1 END, sort_order ASC LIMIT 1",
    )
    .bind(folder_id)
    .fetch_optional(pool)
    .await
    .map_err(db_err)?;

    if let Some((fb_id, fb_genre)) = fallback {
        sqlx::query("UPDATE app_shortcuts SET folder_id = ?1, genre_key = ?2 WHERE folder_id = ?3")
            .bind(&fb_id)
            .bind(&fb_genre)
            .bind(folder_id)
            .execute(pool)
            .await
            .map_err(db_err)?;
    }

    sqlx::query("DELETE FROM app_folders WHERE id = ?1")
        .bind(folder_id)
        .execute(pool)
        .await
        .map_err(db_err)?;
    Ok(())
}

pub async fn resolve_folder_for_genre(
    pool: &SqlitePool,
    genre_key: &str,
) -> Result<(String, String), DomainError> {
    if let Some(row) = sqlx::query_as::<_, (String, String)>(
        "SELECT id, genre_key FROM app_folders WHERE genre_key = ?1 ORDER BY sort_order ASC LIMIT 1",
    )
    .bind(genre_key)
    .fetch_optional(pool)
    .await
    .map_err(db_err)?
    {
        return Ok(row);
    }
    sqlx::query_as::<_, (String, String)>(
        "SELECT id, genre_key FROM app_folders ORDER BY sort_order ASC LIMIT 1",
    )
    .fetch_optional(pool)
    .await
    .map_err(db_err)?
    .ok_or_else(|| DomainError::NotFound("AppFolder".into()))
}

pub async fn upsert_scanned_shortcut(
    pool: &SqlitePool,
    name: &str,
    target_path: &str,
) -> Result<(), DomainError> {
    let genre = classify_app_genre(name);
    let (folder_id, _) = resolve_folder_for_genre(pool, genre).await?;
    let id = Uuid::now_v7().to_string();
    let now = Utc::now().timestamp_millis();

    sqlx::query(
        "INSERT INTO app_shortcuts (id, folder_id, name, target_path, genre_key, is_pinned, launch_count, last_launched_at, created_at, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, 0, 0, NULL, ?6, ?6)
         ON CONFLICT(target_path) DO NOTHING",
    )
    .bind(id)
    .bind(folder_id)
    .bind(name.trim())
    .bind(target_path)
    .bind(genre)
    .bind(now)
    .execute(pool)
    .await
    .map_err(db_err)?;
    Ok(())
}

pub async fn add_custom_shortcut(
    pool: &SqlitePool,
    input: AddAppShortcutInput,
) -> Result<AppShortcut, DomainError> {
    if input.name.trim().is_empty() || input.target_path.trim().is_empty() {
        return Err(DomainError::Validation("Nama & path aplikasi harus diisi".into()));
    }
    let genre: String = sqlx::query_scalar("SELECT genre_key FROM app_folders WHERE id = ?1")
        .bind(&input.folder_id)
        .fetch_optional(pool)
        .await
        .map_err(db_err)?
        .unwrap_or_else(|| classify_app_genre(&input.name).to_string());

    let id = Uuid::now_v7().to_string();
    let now = Utc::now().timestamp_millis();
    sqlx::query(
        "INSERT INTO app_shortcuts (id, folder_id, name, target_path, genre_key, is_pinned, launch_count, last_launched_at, created_at, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, 0, 0, NULL, ?6, ?6)
         ON CONFLICT(target_path) DO UPDATE SET
           folder_id = excluded.folder_id,
           name = excluded.name,
           genre_key = excluded.genre_key,
           updated_at = excluded.updated_at",
    )
    .bind(&id)
    .bind(&input.folder_id)
    .bind(input.name.trim())
    .bind(input.target_path.trim())
    .bind(&genre)
    .bind(now)
    .execute(pool)
    .await
    .map_err(db_err)?;

    let list = list_app_shortcuts(pool).await?;
    list.into_iter()
        .find(|s| s.target_path == input.target_path.trim())
        .ok_or_else(|| DomainError::NotFound("AppShortcut".into()))
}

pub async fn move_app_to_folder(
    pool: &SqlitePool,
    shortcut_id: &str,
    folder_id: &str,
) -> Result<(), DomainError> {
    let genre: String = sqlx::query_scalar("SELECT genre_key FROM app_folders WHERE id = ?1")
        .bind(folder_id)
        .fetch_optional(pool)
        .await
        .map_err(db_err)?
        .ok_or_else(|| DomainError::NotFound("AppFolder".into()))?;
    let now = Utc::now().timestamp_millis();
    sqlx::query("UPDATE app_shortcuts SET folder_id = ?1, genre_key = ?2, updated_at = ?3 WHERE id = ?4")
        .bind(folder_id)
        .bind(genre)
        .bind(now)
        .bind(shortcut_id)
        .execute(pool)
        .await
        .map_err(db_err)?;
    Ok(())
}

pub async fn toggle_pin_app(pool: &SqlitePool, shortcut_id: &str) -> Result<bool, DomainError> {
    let cur: i64 = sqlx::query_scalar("SELECT is_pinned FROM app_shortcuts WHERE id = ?1")
        .bind(shortcut_id)
        .fetch_optional(pool)
        .await
        .map_err(db_err)?
        .ok_or_else(|| DomainError::NotFound("AppShortcut".into()))?;
    let next = if cur == 0 { 1 } else { 0 };
    let now = Utc::now().timestamp_millis();
    sqlx::query("UPDATE app_shortcuts SET is_pinned = ?1, updated_at = ?2 WHERE id = ?3")
        .bind(next)
        .bind(now)
        .bind(shortcut_id)
        .execute(pool)
        .await
        .map_err(db_err)?;
    Ok(next != 0)
}

pub async fn get_app_shortcut(
    pool: &SqlitePool,
    shortcut_id: &str,
) -> Result<AppShortcut, DomainError> {
    let r = sqlx::query(
        "SELECT id, folder_id, name, target_path, genre_key, is_pinned, launch_count, last_launched_at, created_at, updated_at
         FROM app_shortcuts WHERE id = ?1",
    )
    .bind(shortcut_id)
    .fetch_optional(pool)
    .await
    .map_err(db_err)?
    .ok_or_else(|| DomainError::NotFound("AppShortcut".into()))?;

    Ok(AppShortcut {
        id: r.get("id"),
        folder_id: r.get("folder_id"),
        name: r.get("name"),
        target_path: r.get("target_path"),
        genre_key: r.get("genre_key"),
        is_pinned: r.get::<i64, _>("is_pinned") != 0,
        launch_count: r.get("launch_count"),
        last_launched_at: r.get("last_launched_at"),
        created_at: r.get("created_at"),
        updated_at: r.get("updated_at"),
        icon_url: None,
    })
}

pub async fn record_app_launch(pool: &SqlitePool, shortcut_id: &str) -> Result<(), DomainError> {
    let now = Utc::now().timestamp_millis();
    sqlx::query(
        "UPDATE app_shortcuts SET launch_count = launch_count + 1, last_launched_at = ?1, updated_at = ?1 WHERE id = ?2",
    )
    .bind(now)
    .bind(shortcut_id)
    .execute(pool)
    .await
    .map_err(db_err)?;
    Ok(())
}

pub async fn delete_app_shortcut(pool: &SqlitePool, shortcut_id: &str) -> Result<(), DomainError> {
    sqlx::query("DELETE FROM app_shortcuts WHERE id = ?1")
        .bind(shortcut_id)
        .execute(pool)
        .await
        .map_err(db_err)?;
    Ok(())
}

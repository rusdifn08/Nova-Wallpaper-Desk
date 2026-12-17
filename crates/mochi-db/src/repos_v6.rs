use chrono::Utc;
use mochi_core::{
    DomainError, PowerEcoSettings, SetThemeCustomAudioInput, ThemeAudioOverride,
    UpdatePowerEcoSettingsInput,
};
use sqlx::{Row, SqlitePool};

pub async fn list_theme_audio_overrides(
    pool: &SqlitePool,
) -> Result<Vec<ThemeAudioOverride>, DomainError> {
    let rows = sqlx::query(
        "SELECT theme_id, custom_bgm_path, custom_pomo_start_path, custom_pomo_finish_path,
                custom_break_start_path, custom_task_done_path, bgm_volume, sfx_volume,
                auto_play_bgm_on_focus, duck_bgm_on_break, updated_at
         FROM theme_audio_overrides
         ORDER BY updated_at DESC",
    )
    .fetch_all(pool)
    .await
    .map_err(|e| DomainError::Database(e.to_string()))?;

    Ok(rows
        .into_iter()
        .map(|r| ThemeAudioOverride {
            theme_id: r.get("theme_id"),
            custom_bgm_path: r.get("custom_bgm_path"),
            custom_pomo_start_path: r.get("custom_pomo_start_path"),
            custom_pomo_finish_path: r.get("custom_pomo_finish_path"),
            custom_break_start_path: r.get("custom_break_start_path"),
            custom_task_done_path: r.get("custom_task_done_path"),
            bgm_volume: r.get("bgm_volume"),
            sfx_volume: r.get("sfx_volume"),
            auto_play_bgm_on_focus: r.get::<i64, _>("auto_play_bgm_on_focus") != 0,
            duck_bgm_on_break: r.get::<i64, _>("duck_bgm_on_break") != 0,
            updated_at: r.get("updated_at"),
        })
        .collect())
}

pub async fn get_theme_audio_override(
    pool: &SqlitePool,
    theme_id: &str,
) -> Result<Option<ThemeAudioOverride>, DomainError> {
    let row = sqlx::query(
        "SELECT theme_id, custom_bgm_path, custom_pomo_start_path, custom_pomo_finish_path,
                custom_break_start_path, custom_task_done_path, bgm_volume, sfx_volume,
                auto_play_bgm_on_focus, duck_bgm_on_break, updated_at
         FROM theme_audio_overrides
         WHERE theme_id = ?1",
    )
    .bind(theme_id)
    .fetch_optional(pool)
    .await
    .map_err(|e| DomainError::Database(e.to_string()))?;

    Ok(row.map(|r| ThemeAudioOverride {
        theme_id: r.get("theme_id"),
        custom_bgm_path: r.get("custom_bgm_path"),
        custom_pomo_start_path: r.get("custom_pomo_start_path"),
        custom_pomo_finish_path: r.get("custom_pomo_finish_path"),
        custom_break_start_path: r.get("custom_break_start_path"),
        custom_task_done_path: r.get("custom_task_done_path"),
        bgm_volume: r.get("bgm_volume"),
        sfx_volume: r.get("sfx_volume"),
        auto_play_bgm_on_focus: r.get::<i64, _>("auto_play_bgm_on_focus") != 0,
        duck_bgm_on_break: r.get::<i64, _>("duck_bgm_on_break") != 0,
        updated_at: r.get("updated_at"),
    }))
}

pub async fn upsert_theme_audio_override(
    pool: &SqlitePool,
    input: SetThemeCustomAudioInput,
) -> Result<ThemeAudioOverride, DomainError> {
    let now = Utc::now().timestamp();
    let existing = get_theme_audio_override(pool, &input.theme_id).await?;
    let merged = ThemeAudioOverride {
        theme_id: input.theme_id,
        custom_bgm_path: input
            .custom_bgm_path
            .or_else(|| existing.as_ref().and_then(|e| e.custom_bgm_path.clone())),
        custom_pomo_start_path: input
            .custom_pomo_start_path
            .or_else(|| existing.as_ref().and_then(|e| e.custom_pomo_start_path.clone())),
        custom_pomo_finish_path: input
            .custom_pomo_finish_path
            .or_else(|| existing.as_ref().and_then(|e| e.custom_pomo_finish_path.clone())),
        custom_break_start_path: input
            .custom_break_start_path
            .or_else(|| existing.as_ref().and_then(|e| e.custom_break_start_path.clone())),
        custom_task_done_path: input
            .custom_task_done_path
            .or_else(|| existing.as_ref().and_then(|e| e.custom_task_done_path.clone())),
        bgm_volume: input
            .bgm_volume
            .unwrap_or_else(|| existing.as_ref().map(|e| e.bgm_volume).unwrap_or(0.45))
            .clamp(0.0, 1.0),
        sfx_volume: input
            .sfx_volume
            .unwrap_or_else(|| existing.as_ref().map(|e| e.sfx_volume).unwrap_or(0.75))
            .clamp(0.0, 1.0),
        auto_play_bgm_on_focus: input
            .auto_play_bgm_on_focus
            .unwrap_or_else(|| existing.as_ref().map(|e| e.auto_play_bgm_on_focus).unwrap_or(true)),
        duck_bgm_on_break: input
            .duck_bgm_on_break
            .unwrap_or_else(|| existing.as_ref().map(|e| e.duck_bgm_on_break).unwrap_or(true)),
        updated_at: now,
    };

    sqlx::query(
        "INSERT INTO theme_audio_overrides (
            theme_id, custom_bgm_path, custom_pomo_start_path, custom_pomo_finish_path,
            custom_break_start_path, custom_task_done_path, bgm_volume, sfx_volume,
            auto_play_bgm_on_focus, duck_bgm_on_break, updated_at
         ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11)
         ON CONFLICT(theme_id) DO UPDATE SET
            custom_bgm_path = excluded.custom_bgm_path,
            custom_pomo_start_path = excluded.custom_pomo_start_path,
            custom_pomo_finish_path = excluded.custom_pomo_finish_path,
            custom_break_start_path = excluded.custom_break_start_path,
            custom_task_done_path = excluded.custom_task_done_path,
            bgm_volume = excluded.bgm_volume,
            sfx_volume = excluded.sfx_volume,
            auto_play_bgm_on_focus = excluded.auto_play_bgm_on_focus,
            duck_bgm_on_break = excluded.duck_bgm_on_break,
            updated_at = excluded.updated_at",
    )
    .bind(&merged.theme_id)
    .bind(&merged.custom_bgm_path)
    .bind(&merged.custom_pomo_start_path)
    .bind(&merged.custom_pomo_finish_path)
    .bind(&merged.custom_break_start_path)
    .bind(&merged.custom_task_done_path)
    .bind(merged.bgm_volume)
    .bind(merged.sfx_volume)
    .bind(if merged.auto_play_bgm_on_focus { 1_i64 } else { 0_i64 })
    .bind(if merged.duck_bgm_on_break { 1_i64 } else { 0_i64 })
    .bind(merged.updated_at)
    .execute(pool)
    .await
    .map_err(|e| DomainError::Database(e.to_string()))?;

    Ok(merged)
}

pub async fn clear_theme_audio_override(
    pool: &SqlitePool,
    theme_id: &str,
) -> Result<(), DomainError> {
    sqlx::query("DELETE FROM theme_audio_overrides WHERE theme_id = ?1")
        .bind(theme_id)
        .execute(pool)
        .await
        .map_err(|e| DomainError::Database(e.to_string()))?;
    Ok(())
}

pub async fn get_power_eco_settings(pool: &SqlitePool) -> Result<PowerEcoSettings, DomainError> {
    let row = sqlx::query(
        "SELECT eco_profile, enable_windows_eco_qos, ac_max_fps, battery_max_fps,
                battery_static_threshold_pct, disable_blur_on_battery, pause_on_window_occluded,
                pause_on_fullscreen_app, suspend_idle_audio_sec, updated_at
         FROM power_eco_settings WHERE id = 1",
    )
    .fetch_optional(pool)
    .await
    .map_err(|e| DomainError::Database(e.to_string()))?;

    Ok(match row {
        Some(r) => PowerEcoSettings {
            eco_profile: r.get("eco_profile"),
            enable_windows_eco_qos: r.get::<i64, _>("enable_windows_eco_qos") != 0,
            ac_max_fps: r.get("ac_max_fps"),
            battery_max_fps: r.get("battery_max_fps"),
            battery_static_threshold_pct: r.get("battery_static_threshold_pct"),
            disable_blur_on_battery: r.get::<i64, _>("disable_blur_on_battery") != 0,
            pause_on_window_occluded: r.get::<i64, _>("pause_on_window_occluded") != 0,
            pause_on_fullscreen_app: r.get::<i64, _>("pause_on_fullscreen_app") != 0,
            suspend_idle_audio_sec: r.get("suspend_idle_audio_sec"),
            updated_at: r.get("updated_at"),
        },
        None => PowerEcoSettings::default(),
    })
}

pub async fn update_power_eco_settings(
    pool: &SqlitePool,
    input: UpdatePowerEcoSettingsInput,
) -> Result<PowerEcoSettings, DomainError> {
    let cur = get_power_eco_settings(pool).await.unwrap_or_default();
    let next = PowerEcoSettings {
        eco_profile: input.eco_profile.unwrap_or(cur.eco_profile),
        enable_windows_eco_qos: input
            .enable_windows_eco_qos
            .unwrap_or(cur.enable_windows_eco_qos),
        ac_max_fps: input.ac_max_fps.unwrap_or(cur.ac_max_fps).clamp(10, 60),
        battery_max_fps: input.battery_max_fps.unwrap_or(cur.battery_max_fps).clamp(0, 30),
        battery_static_threshold_pct: input
            .battery_static_threshold_pct
            .unwrap_or(cur.battery_static_threshold_pct)
            .clamp(5, 80),
        disable_blur_on_battery: input
            .disable_blur_on_battery
            .unwrap_or(cur.disable_blur_on_battery),
        pause_on_window_occluded: input
            .pause_on_window_occluded
            .unwrap_or(cur.pause_on_window_occluded),
        pause_on_fullscreen_app: input
            .pause_on_fullscreen_app
            .unwrap_or(cur.pause_on_fullscreen_app),
        suspend_idle_audio_sec: input
            .suspend_idle_audio_sec
            .unwrap_or(cur.suspend_idle_audio_sec)
            .clamp(5, 300),
        updated_at: Utc::now().timestamp(),
    };

    sqlx::query(
        "INSERT INTO power_eco_settings (
            id, eco_profile, enable_windows_eco_qos, ac_max_fps, battery_max_fps,
            battery_static_threshold_pct, disable_blur_on_battery, pause_on_window_occluded,
            pause_on_fullscreen_app, suspend_idle_audio_sec, updated_at
         ) VALUES (1, ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)
         ON CONFLICT(id) DO UPDATE SET
            eco_profile = excluded.eco_profile,
            enable_windows_eco_qos = excluded.enable_windows_eco_qos,
            ac_max_fps = excluded.ac_max_fps,
            battery_max_fps = excluded.battery_max_fps,
            battery_static_threshold_pct = excluded.battery_static_threshold_pct,
            disable_blur_on_battery = excluded.disable_blur_on_battery,
            pause_on_window_occluded = excluded.pause_on_window_occluded,
            pause_on_fullscreen_app = excluded.pause_on_fullscreen_app,
            suspend_idle_audio_sec = excluded.suspend_idle_audio_sec,
            updated_at = excluded.updated_at",
    )
    .bind(&next.eco_profile)
    .bind(if next.enable_windows_eco_qos { 1_i64 } else { 0_i64 })
    .bind(next.ac_max_fps)
    .bind(next.battery_max_fps)
    .bind(next.battery_static_threshold_pct)
    .bind(if next.disable_blur_on_battery { 1_i64 } else { 0_i64 })
    .bind(if next.pause_on_window_occluded { 1_i64 } else { 0_i64 })
    .bind(if next.pause_on_fullscreen_app { 1_i64 } else { 0_i64 })
    .bind(next.suspend_idle_audio_sec)
    .bind(next.updated_at)
    .execute(pool)
    .await
    .map_err(|e| DomainError::Database(e.to_string()))?;

    Ok(next)
}

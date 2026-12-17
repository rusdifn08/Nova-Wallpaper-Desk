use chrono::{Local, Utc};
use mochi_core::{
    CardVisualPref, DomainError, Habit, PomodoroPreset, TodayIntentionState, UpdateHabitInput,
    UpsertPomodoroPresetInput, UpsertWellnessRitualInput, WellnessRitualToday,
};
use sqlx::{Row, SqlitePool};
use uuid::Uuid;

fn db_err(e: sqlx::Error) -> DomainError {
    DomainError::Database(e.to_string())
}

pub fn today_date_key() -> String {
    Local::now().format("%Y-%m-%d").to_string()
}

// ============================================================================
// POMODORO PRESETS (v5.0 DIRECT-EDITABLE)
// ============================================================================

pub async fn list_pomodoro_presets(pool: &SqlitePool) -> Result<Vec<PomodoroPreset>, DomainError> {
    let rows = sqlx::query(
        "SELECT id, name, focus_minutes, short_break_minutes, long_break_minutes,
                cycles_before_long_break, auto_start_break, auto_start_focus,
                sound_chime_key, is_active, is_builtin, sort_order, created_at, updated_at
         FROM pomodoro_presets
         ORDER BY sort_order ASC, created_at ASC",
    )
    .fetch_all(pool)
    .await
    .map_err(db_err)?;

    Ok(rows
        .into_iter()
        .map(|r| PomodoroPreset {
            id: r.get("id"),
            name: r.get("name"),
            focus_minutes: r.get("focus_minutes"),
            short_break_minutes: r.get("short_break_minutes"),
            long_break_minutes: r.get("long_break_minutes"),
            cycles_before_long_break: r.get("cycles_before_long_break"),
            auto_start_break: r.get::<i64, _>("auto_start_break") != 0,
            auto_start_focus: r.get::<i64, _>("auto_start_focus") != 0,
            sound_chime_key: r.get("sound_chime_key"),
            is_active: r.get::<i64, _>("is_active") != 0,
            is_builtin: r.get::<i64, _>("is_builtin") != 0,
            sort_order: r.get("sort_order"),
            created_at: r.get("created_at"),
            updated_at: r.get("updated_at"),
        })
        .collect())
}

pub async fn upsert_pomodoro_preset(
    pool: &SqlitePool,
    input: UpsertPomodoroPresetInput,
) -> Result<PomodoroPreset, DomainError> {
    let now = Utc::now().timestamp_millis();
    let id = input
        .id
        .filter(|s| !s.trim().is_empty())
        .unwrap_or_else(|| Uuid::now_v7().to_string());

    if input.set_active {
        sqlx::query("UPDATE pomodoro_presets SET is_active = 0")
            .execute(pool)
            .await
            .map_err(db_err)?;
    }

    let focus = input.focus_minutes.clamp(1, 180);
    let short_b = input.short_break_minutes.clamp(1, 60);
    let long_b = input.long_break_minutes.clamp(1, 90);
    let cycles = input.cycles_before_long_break.clamp(1, 12);

    sqlx::query(
        "INSERT INTO pomodoro_presets (
            id, name, focus_minutes, short_break_minutes, long_break_minutes,
            cycles_before_long_break, auto_start_break, auto_start_focus,
            sound_chime_key, is_active, is_builtin, sort_order, created_at, updated_at
        ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, 0, 50, ?11, ?11)
        ON CONFLICT(id) DO UPDATE SET
            name = excluded.name,
            focus_minutes = excluded.focus_minutes,
            short_break_minutes = excluded.short_break_minutes,
            long_break_minutes = excluded.long_break_minutes,
            cycles_before_long_break = excluded.cycles_before_long_break,
            auto_start_break = excluded.auto_start_break,
            auto_start_focus = excluded.auto_start_focus,
            sound_chime_key = excluded.sound_chime_key,
            is_active = CASE WHEN ?10 = 1 THEN 1 ELSE pomodoro_presets.is_active END,
            updated_at = excluded.updated_at",
    )
    .bind(&id)
    .bind(input.name.trim())
    .bind(focus)
    .bind(short_b)
    .bind(long_b)
    .bind(cycles)
    .bind(if input.auto_start_break { 1_i64 } else { 0_i64 })
    .bind(if input.auto_start_focus { 1_i64 } else { 0_i64 })
    .bind(&input.sound_chime_key)
    .bind(if input.set_active { 1_i64 } else { 0_i64 })
    .bind(now)
    .execute(pool)
    .await
    .map_err(db_err)?;

    let list = list_pomodoro_presets(pool).await?;
    list.into_iter()
        .find(|p| p.id == id)
        .ok_or_else(|| DomainError::NotFound("Pomodoro preset not found".into()))
}

pub async fn delete_pomodoro_preset(pool: &SqlitePool, id: &str) -> Result<(), DomainError> {
    sqlx::query("DELETE FROM pomodoro_presets WHERE id = ?1 AND is_builtin = 0")
        .bind(id)
        .execute(pool)
        .await
        .map_err(db_err)?;
    Ok(())
}

// ============================================================================
// HABIT INLINE UPDATE (v5.0 DIRECT ON CARD)
// ============================================================================

pub async fn update_habit_inline(
    pool: &SqlitePool,
    input: UpdateHabitInput,
) -> Result<Habit, DomainError> {
    let now = Utc::now().timestamp_millis();
    sqlx::query(
        "UPDATE habits SET
            title = COALESCE(?2, title),
            icon_name = COALESCE(?3, icon_name),
            color_hex = COALESCE(?4, color_hex),
            habit_type = COALESCE(?5, habit_type),
            target_value = COALESCE(?6, target_value),
            unit_label = COALESCE(?7, unit_label),
            updated_at = ?8
         WHERE id = ?1 AND deleted_at IS NULL",
    )
    .bind(&input.id)
    .bind(input.title.map(|s| s.trim().to_string()))
    .bind(input.icon_name)
    .bind(input.color_hex)
    .bind(input.habit_type)
    .bind(input.target_value)
    .bind(input.unit_label)
    .bind(now)
    .execute(pool)
    .await
    .map_err(db_err)?;

    let all = crate::repos::list_habits(pool).await?;
    all.into_iter()
        .find(|h| h.id == input.id)
        .ok_or_else(|| DomainError::NotFound("Habit not found".into()))
}

// ============================================================================
// WELLNESS CUSTOM RITUALS (v5.0 ORGANIC SPA CARD)
// ============================================================================

pub async fn list_wellness_rituals_today(
    pool: &SqlitePool,
    date_key: &str,
) -> Result<Vec<WellnessRitualToday>, DomainError> {
    let rows = sqlx::query(
        "SELECT r.id, r.title, r.ritual_kind, r.icon_key, r.color_hex,
                r.daily_target, r.step_increment, r.unit_label,
                r.reminder_interval_min, r.is_enabled, r.is_builtin, r.sort_order,
                COALESCE(l.recorded_value, 0.0) AS recorded_value
         FROM wellness_rituals r
         LEFT JOIN wellness_ritual_logs l
           ON l.ritual_id = r.id AND l.log_date = ?1
         WHERE r.deleted_at IS NULL
         ORDER BY r.sort_order ASC, r.created_at ASC",
    )
    .bind(date_key)
    .fetch_all(pool)
    .await
    .map_err(db_err)?;

    Ok(rows
        .into_iter()
        .map(|r| WellnessRitualToday {
            id: r.get("id"),
            title: r.get("title"),
            ritual_kind: r.get("ritual_kind"),
            icon_key: r.get("icon_key"),
            color_hex: r.get("color_hex"),
            daily_target: r.get("daily_target"),
            step_increment: r.get("step_increment"),
            unit_label: r.get("unit_label"),
            reminder_interval_min: r.get("reminder_interval_min"),
            is_enabled: r.get::<i64, _>("is_enabled") != 0,
            is_builtin: r.get::<i64, _>("is_builtin") != 0,
            sort_order: r.get("sort_order"),
            recorded_value: r.get("recorded_value"),
        })
        .collect())
}

pub async fn upsert_wellness_ritual(
    pool: &SqlitePool,
    input: UpsertWellnessRitualInput,
) -> Result<Vec<WellnessRitualToday>, DomainError> {
    let now = Utc::now().timestamp_millis();
    let id = input
        .id
        .filter(|s| !s.trim().is_empty())
        .unwrap_or_else(|| Uuid::now_v7().to_string());

    sqlx::query(
        "INSERT INTO wellness_rituals (
            id, title, ritual_kind, icon_key, color_hex,
            daily_target, step_increment, unit_label, reminder_interval_min,
            is_enabled, is_builtin, sort_order, created_at, updated_at
        ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, 0, 40, ?11, ?11)
        ON CONFLICT(id) DO UPDATE SET
            title = excluded.title,
            ritual_kind = excluded.ritual_kind,
            icon_key = excluded.icon_key,
            color_hex = excluded.color_hex,
            daily_target = excluded.daily_target,
            step_increment = excluded.step_increment,
            unit_label = excluded.unit_label,
            reminder_interval_min = excluded.reminder_interval_min,
            is_enabled = excluded.is_enabled,
            deleted_at = NULL,
            updated_at = excluded.updated_at",
    )
    .bind(&id)
    .bind(input.title.trim())
    .bind(&input.ritual_kind)
    .bind(&input.icon_key)
    .bind(&input.color_hex)
    .bind(input.daily_target.max(1.0))
    .bind(input.step_increment.max(0.5))
    .bind(&input.unit_label)
    .bind(input.reminder_interval_min)
    .bind(if input.is_enabled { 1_i64 } else { 0_i64 })
    .bind(now)
    .execute(pool)
    .await
    .map_err(db_err)?;

    list_wellness_rituals_today(pool, &today_date_key()).await
}

pub async fn delete_wellness_ritual(
    pool: &SqlitePool,
    id: &str,
) -> Result<Vec<WellnessRitualToday>, DomainError> {
    let now = Utc::now().timestamp_millis();
    // Builtin rituals disable cleanly rather than breaking seeded defaults
    sqlx::query(
        "UPDATE wellness_rituals
         SET is_enabled = 0,
             deleted_at = CASE WHEN is_builtin = 0 THEN ?2 ELSE NULL END,
             updated_at = ?2
         WHERE id = ?1",
    )
    .bind(id)
    .bind(now)
    .execute(pool)
    .await
    .map_err(db_err)?;

    list_wellness_rituals_today(pool, &today_date_key()).await
}

pub async fn log_wellness_ritual_step(
    pool: &SqlitePool,
    ritual_id: &str,
    date_key: &str,
    delta: f64,
) -> Result<Vec<WellnessRitualToday>, DomainError> {
    let now = Utc::now().timestamp_millis();
    let cur: f64 = sqlx::query_scalar(
        "SELECT recorded_value FROM wellness_ritual_logs WHERE ritual_id = ?1 AND log_date = ?2",
    )
    .bind(ritual_id)
    .bind(date_key)
    .fetch_optional(pool)
    .await
    .map_err(db_err)?
    .unwrap_or(0.0);

    let next_val = (cur + delta).max(0.0);
    let log_id = Uuid::now_v7().to_string();
    sqlx::query(
        "INSERT INTO wellness_ritual_logs (id, ritual_id, log_date, recorded_value, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5)
         ON CONFLICT(ritual_id, log_date) DO UPDATE SET
            recorded_value = ?4,
            updated_at = ?5",
    )
    .bind(&log_id)
    .bind(ritual_id)
    .bind(date_key)
    .bind(next_val)
    .bind(now)
    .execute(pool)
    .await
    .map_err(db_err)?;

    // Mirror hydration logs back to legacy wellness_logs when logging ritual_water
    if ritual_id == "ritual_water" && delta > 0.0 {
        let _ = crate::repos::log_wellness(pool, "water", delta).await;
    }

    list_wellness_rituals_today(pool, date_key).await
}

// ============================================================================
// PER-CARD BESPOKE VISUAL PREFS & DAILY INTENTION RIBBON (v5.0)
// ============================================================================

pub async fn list_card_visual_prefs(pool: &SqlitePool) -> Result<Vec<CardVisualPref>, DomainError> {
    let rows = sqlx::query(
        "SELECT widget_type, style_variant, custom_config_json, updated_at FROM card_visual_prefs",
    )
    .fetch_all(pool)
    .await
    .map_err(db_err)?;

    Ok(rows
        .into_iter()
        .map(|r| CardVisualPref {
            widget_type: r.get("widget_type"),
            style_variant: r.get("style_variant"),
            custom_config_json: r.get("custom_config_json"),
            updated_at: r.get("updated_at"),
        })
        .collect())
}

pub async fn set_card_visual_pref(
    pool: &SqlitePool,
    widget_type: &str,
    style_variant: &str,
    custom_config_json: &str,
) -> Result<CardVisualPref, DomainError> {
    let now = Utc::now().timestamp_millis();
    sqlx::query(
        "INSERT INTO card_visual_prefs (widget_type, style_variant, custom_config_json, updated_at)
         VALUES (?1, ?2, ?3, ?4)
         ON CONFLICT(widget_type) DO UPDATE SET
            style_variant = excluded.style_variant,
            custom_config_json = excluded.custom_config_json,
            updated_at = excluded.updated_at",
    )
    .bind(widget_type)
    .bind(style_variant)
    .bind(custom_config_json)
    .bind(now)
    .execute(pool)
    .await
    .map_err(db_err)?;

    Ok(CardVisualPref {
        widget_type: widget_type.to_string(),
        style_variant: style_variant.to_string(),
        custom_config_json: custom_config_json.to_string(),
        updated_at: now,
    })
}

pub async fn get_today_intention(
    pool: &SqlitePool,
    date_key: &str,
) -> Result<TodayIntentionState, DomainError> {
    let row = sqlx::query(
        "SELECT checkin_date, COALESCE(morning_intention, '') AS morning_intention,
                COALESCE(intention_completed, 0) AS intention_completed
         FROM daily_checkins
         WHERE checkin_date = ?1",
    )
    .bind(date_key)
    .fetch_optional(pool)
    .await
    .map_err(db_err)?;

    match row {
        Some(r) => Ok(TodayIntentionState {
            checkin_date: r.get("checkin_date"),
            morning_intention: r.get("morning_intention"),
            intention_completed: r.get::<i64, _>("intention_completed") != 0,
        }),
        None => Ok(TodayIntentionState {
            checkin_date: date_key.to_string(),
            morning_intention: String::new(),
            intention_completed: false,
        }),
    }
}

pub async fn upsert_today_intention(
    pool: &SqlitePool,
    date_key: &str,
    morning_intention: &str,
    intention_completed: bool,
) -> Result<(TodayIntentionState, i64), DomainError> {
    let now = Utc::now().timestamp_millis();
    let prev_completed: i64 = sqlx::query_scalar(
        "SELECT COALESCE(intention_completed, 0) FROM daily_checkins WHERE checkin_date = ?1",
    )
    .bind(date_key)
    .fetch_optional(pool)
    .await
    .map_err(db_err)?
    .unwrap_or(0);

    let id = Uuid::now_v7().to_string();
    let comp_int = if intention_completed { 1_i64 } else { 0_i64 };
    sqlx::query(
        "INSERT INTO daily_checkins (
            id, checkin_date, morning_intention, evening_reflection, mood_code, energy_level,
            gratitude_json, created_at, updated_at, intention_completed
        ) VALUES (?1, ?2, ?3, '', 'calm', 3, '[]', ?4, ?4, ?5)
        ON CONFLICT(checkin_date) DO UPDATE SET
            morning_intention = excluded.morning_intention,
            intention_completed = excluded.intention_completed,
            updated_at = excluded.updated_at",
    )
    .bind(&id)
    .bind(date_key)
    .bind(morning_intention.trim())
    .bind(now)
    .bind(comp_int)
    .execute(pool)
    .await
    .map_err(db_err)?;

    let mut coins_awarded = 0_i64;
    if prev_completed == 0 && intention_completed && !morning_intention.trim().is_empty() {
        coins_awarded = 20;
        let _ = sqlx::query(
            "UPDATE user_profile SET focus_coins = focus_coins + 20, total_xp = total_xp + 25, updated_at = ?1 WHERE id = 'default_user'",
        )
        .bind(now)
        .execute(pool)
        .await;
    }

    Ok((
        TodayIntentionState {
            checkin_date: date_key.to_string(),
            morning_intention: morning_intention.trim().to_string(),
            intention_completed,
        },
        coins_awarded,
    ))
}

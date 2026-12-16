use chrono::{Local, TimeZone, Utc};
use mochi_core::ics::ParsedCalendarEvent;
use mochi_core::{
    CalendarEvent, CalendarSource, CreateLocalEventInput, DailyProgressStats, DomainError,
    JournalMonthlyNote, JournalPage, PosterQuote, RoamingPetConfig, UpdatePersonalizationInput,
    UpsertJournalPageInput, UserProfile,
};
use sqlx::{Row, SqlitePool};
use uuid::Uuid;

use crate::repos::get_profile;

fn db_err(e: sqlx::Error) -> DomainError {
    DomainError::Database(e.to_string())
}

// ============================================================================
// PERSONALIZATION & DAILY PROGRESS
// ============================================================================

pub async fn update_v2_personalization(
    pool: &SqlitePool,
    input: UpdatePersonalizationInput,
) -> Result<UserProfile, DomainError> {
    let cur = get_profile(pool).await?;
    let now = Utc::now().timestamp_millis();

    let next_poster_image = match input.poster_image_path {
        Some(ref s) if s.is_empty() => None,
        Some(s) => Some(s),
        None => cur.poster_image_path,
    };

    sqlx::query(
        "UPDATE user_profile
         SET display_name = ?1,
             poster_quote = ?2,
             poster_quote_line_2 = ?3,
             poster_image_path = ?4,
             icon_safe_zone = ?5,
             icon_safe_margin_px = ?6,
             animations_enabled = ?7,
             onboarding_completed = ?8,
             show_greeting_pill = ?9,
             updated_at = ?10
         WHERE id = ?11",
    )
    .bind(input.display_name.unwrap_or(cur.display_name))
    .bind(input.poster_quote.unwrap_or(cur.poster_quote))
    .bind(input.poster_quote_line_2.unwrap_or(cur.poster_quote_line_2))
    .bind(next_poster_image)
    .bind(input.icon_safe_zone.unwrap_or(cur.icon_safe_zone))
    .bind(input.icon_safe_margin_px.unwrap_or(cur.icon_safe_margin_px).clamp(0, 420))
    .bind(if input.animations_enabled.unwrap_or(cur.animations_enabled) { 1 } else { 0 })
    .bind(if input.onboarding_completed.unwrap_or(cur.onboarding_completed) { 1 } else { 0 })
    .bind(if input.show_greeting_pill.unwrap_or(cur.show_greeting_pill) { 1 } else { 0 })
    .bind(now)
    .bind(&cur.id)
    .execute(pool)
    .await
    .map_err(db_err)?;

    get_profile(pool).await
}

pub async fn get_daily_progress_stats(pool: &SqlitePool) -> Result<DailyProgressStats, DomainError> {
    let start_of_day = Local::now()
        .date_naive()
        .and_hms_opt(0, 0, 0)
        .and_then(|ndt| Local.from_local_datetime(&ndt).single())
        .map(|dt| dt.timestamp_millis())
        .unwrap_or(0);

    let sessions_today: i64 = sqlx::query_scalar(
        "SELECT COUNT(*) FROM focus_sessions WHERE status = 'completed' AND started_at >= ?1 AND mode NOT IN ('short_break', 'long_break')",
    )
    .bind(start_of_day)
    .fetch_one(pool)
    .await
    .map_err(db_err)?;

    let mins_today: i64 = sqlx::query_scalar(
        "SELECT COALESCE(SUM(actual_duration_sec) / 60, 0) FROM focus_sessions WHERE status = 'completed' AND started_at >= ?1 AND mode NOT IN ('short_break', 'long_break')",
    )
    .bind(start_of_day)
    .fetch_one(pool)
    .await
    .map_err(db_err)?;

    let tasks_today: i64 = sqlx::query_scalar(
        "SELECT COUNT(*) FROM tasks WHERE status = 'done' AND completed_at >= ?1 AND deleted_at IS NULL",
    )
    .bind(start_of_day)
    .fetch_one(pool)
    .await
    .map_err(db_err)?;

    Ok(DailyProgressStats {
        focus_sessions_today: sessions_today,
        focus_minutes_today: mins_today,
        tasks_completed_today: tasks_today,
    })
}

// ============================================================================
// ROAMING TASKBAR PET CONFIG
// ============================================================================

pub async fn get_roaming_pet_config(pool: &SqlitePool) -> Result<RoamingPetConfig, DomainError> {
    let row = sqlx::query(
        "SELECT id, is_enabled, pet_species, pet_name, scale, roam_speed, interact_with_cursor, sleep_during_focus, show_emote_bubbles, emote_frequency, updated_at
         FROM roaming_pet_config LIMIT 1",
    )
    .fetch_optional(pool)
    .await
    .map_err(db_err)?;

    if let Some(r) = row {
        return Ok(RoamingPetConfig {
            id: r.get("id"),
            is_enabled: r.get::<i64, _>("is_enabled") != 0,
            pet_species: r.get("pet_species"),
            pet_name: r.get("pet_name"),
            scale: r.get("scale"),
            roam_speed: r.get("roam_speed"),
            interact_with_cursor: r.get::<i64, _>("interact_with_cursor") != 0,
            sleep_during_focus: r.get::<i64, _>("sleep_during_focus") != 0,
            show_emote_bubbles: r.get::<Option<i64>, _>("show_emote_bubbles").unwrap_or(1) != 0,
            emote_frequency: r.get::<Option<String>, _>("emote_frequency").unwrap_or_else(|| "normal".into()),
            updated_at: r.get("updated_at"),
        });
    }

    let id = Uuid::now_v7().to_string();
    let now = Utc::now().timestamp_millis();
    sqlx::query(
        "INSERT INTO roaming_pet_config (id, is_enabled, pet_species, pet_name, scale, roam_speed, interact_with_cursor, sleep_during_focus, show_emote_bubbles, emote_frequency, updated_at)
         VALUES (?1, 1, 'cat_calico', 'Mochi', 1.0, 1.0, 1, 0, 1, 'normal', ?2)",
    )
    .bind(&id)
    .bind(now)
    .execute(pool)
    .await
    .map_err(db_err)?;

    Ok(RoamingPetConfig {
        id,
        is_enabled: true,
        pet_species: "cat_calico".into(),
        pet_name: "Mochi".into(),
        scale: 1.0,
        roam_speed: 1.0,
        interact_with_cursor: true,
        sleep_during_focus: false,
        show_emote_bubbles: true,
        emote_frequency: "normal".into(),
        updated_at: now,
    })
}

pub async fn update_roaming_pet_config(
    pool: &SqlitePool,
    cfg: RoamingPetConfig,
) -> Result<RoamingPetConfig, DomainError> {
    let cur = get_roaming_pet_config(pool).await?;
    let now = Utc::now().timestamp_millis();
    sqlx::query(
        "UPDATE roaming_pet_config
         SET is_enabled = ?1, pet_species = ?2, pet_name = ?3, scale = ?4, roam_speed = ?5, interact_with_cursor = ?6, sleep_during_focus = ?7, show_emote_bubbles = ?8, emote_frequency = ?9, updated_at = ?10
         WHERE id = ?11",
    )
    .bind(if cfg.is_enabled { 1 } else { 0 })
    .bind(&cfg.pet_species)
    .bind(if cfg.pet_name.trim().is_empty() { "Mochi" } else { cfg.pet_name.trim() })
    .bind(cfg.scale.clamp(0.6, 1.8))
    .bind(cfg.roam_speed.clamp(0.2, 2.5))
    .bind(if cfg.interact_with_cursor { 1 } else { 0 })
    .bind(if cfg.sleep_during_focus { 1 } else { 0 })
    .bind(if cfg.show_emote_bubbles { 1 } else { 0 })
    .bind(&cfg.emote_frequency)
    .bind(now)
    .bind(&cur.id)
    .execute(pool)
    .await
    .map_err(db_err)?;

    get_roaming_pet_config(pool).await
}

// ============================================================================
// OPEN-BOOK 2-PAGE JOURNAL & MONTHLY NOTES
// ============================================================================

pub async fn get_journal_page(pool: &SqlitePool, entry_date: &str) -> Result<JournalPage, DomainError> {
    let row = sqlx::query(
        "SELECT id, entry_date, mood_score, mood_sticker, gratitude_1, gratitude_2, gratitude_3, story_content, ribbon_color_hex, word_count, created_at, updated_at
         FROM journal_pages WHERE entry_date = ?1 AND deleted_at IS NULL",
    )
    .bind(entry_date)
    .fetch_optional(pool)
    .await
    .map_err(db_err)?;

    if let Some(r) = row {
        return Ok(JournalPage {
            id: r.get("id"),
            entry_date: r.get("entry_date"),
            mood_score: r.get("mood_score"),
            mood_sticker: r.get("mood_sticker"),
            gratitude_1: r.get("gratitude_1"),
            gratitude_2: r.get("gratitude_2"),
            gratitude_3: r.get("gratitude_3"),
            story_content: r.get("story_content"),
            ribbon_color_hex: r.get::<Option<String>, _>("ribbon_color_hex").unwrap_or_else(|| "#FF5C77".into()),
            word_count: r.get("word_count"),
            created_at: r.get("created_at"),
            updated_at: r.get("updated_at"),
        });
    }

    let now = Utc::now().timestamp_millis();
    Ok(JournalPage {
        id: String::new(),
        entry_date: entry_date.to_string(),
        mood_score: None,
        mood_sticker: None,
        gratitude_1: String::new(),
        gratitude_2: String::new(),
        gratitude_3: String::new(),
        story_content: String::new(),
        ribbon_color_hex: "#FF5C77".into(),
        word_count: 0,
        created_at: now,
        updated_at: now,
    })
}

pub async fn upsert_journal_page(
    pool: &SqlitePool,
    input: UpsertJournalPageInput,
) -> Result<JournalPage, DomainError> {
    let now = Utc::now().timestamp_millis();
    let words = input.story_content.split_whitespace().count() as i64;
    let ribbon = input.ribbon_color_hex.unwrap_or_else(|| "#FF5C77".into());

    let existing_id: Option<String> = sqlx::query_scalar(
        "SELECT id FROM journal_pages WHERE entry_date = ?1",
    )
    .bind(&input.entry_date)
    .fetch_optional(pool)
    .await
    .map_err(db_err)?;

    if let Some(id) = existing_id {
        sqlx::query(
            "UPDATE journal_pages
             SET mood_score = ?1, mood_sticker = ?2, gratitude_1 = ?3, gratitude_2 = ?4, gratitude_3 = ?5,
                 story_content = ?6, ribbon_color_hex = ?7, word_count = ?8, deleted_at = NULL, updated_at = ?9
             WHERE id = ?10",
        )
        .bind(input.mood_score)
        .bind(&input.mood_sticker)
        .bind(&input.gratitude_1)
        .bind(&input.gratitude_2)
        .bind(&input.gratitude_3)
        .bind(&input.story_content)
        .bind(&ribbon)
        .bind(words)
        .bind(now)
        .bind(&id)
        .execute(pool)
        .await
        .map_err(db_err)?;
    } else {
        let id = Uuid::now_v7().to_string();
        sqlx::query(
            "INSERT INTO journal_pages (id, entry_date, mood_score, mood_sticker, gratitude_1, gratitude_2, gratitude_3, story_content, ribbon_color_hex, word_count, created_at, updated_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?11)",
        )
        .bind(&id)
        .bind(&input.entry_date)
        .bind(input.mood_score)
        .bind(&input.mood_sticker)
        .bind(&input.gratitude_1)
        .bind(&input.gratitude_2)
        .bind(&input.gratitude_3)
        .bind(&input.story_content)
        .bind(&ribbon)
        .bind(words)
        .bind(now)
        .execute(pool)
        .await
        .map_err(db_err)?;
    }

    get_journal_page(pool, &input.entry_date).await
}

pub async fn get_monthly_note(pool: &SqlitePool, year_month: &str) -> Result<JournalMonthlyNote, DomainError> {
    let row = sqlx::query(
        "SELECT id, year_month, content, updated_at FROM journal_monthly_notes WHERE year_month = ?1",
    )
    .bind(year_month)
    .fetch_optional(pool)
    .await
    .map_err(db_err)?;

    if let Some(r) = row {
        return Ok(JournalMonthlyNote {
            id: r.get("id"),
            year_month: r.get("year_month"),
            content: r.get("content"),
            updated_at: r.get("updated_at"),
        });
    }

    let now = Utc::now().timestamp_millis();
    Ok(JournalMonthlyNote {
        id: String::new(),
        year_month: year_month.to_string(),
        content: String::new(),
        updated_at: now,
    })
}

pub async fn upsert_monthly_note(
    pool: &SqlitePool,
    year_month: &str,
    content: &str,
) -> Result<JournalMonthlyNote, DomainError> {
    let now = Utc::now().timestamp_millis();
    let existing_id: Option<String> = sqlx::query_scalar(
        "SELECT id FROM journal_monthly_notes WHERE year_month = ?1",
    )
    .bind(year_month)
    .fetch_optional(pool)
    .await
    .map_err(db_err)?;

    if let Some(id) = existing_id {
        sqlx::query("UPDATE journal_monthly_notes SET content = ?1, updated_at = ?2 WHERE id = ?3")
            .bind(content)
            .bind(now)
            .bind(id)
            .execute(pool)
            .await
            .map_err(db_err)?;
    } else {
        sqlx::query(
            "INSERT INTO journal_monthly_notes (id, year_month, content, updated_at) VALUES (?1, ?2, ?3, ?4)",
        )
        .bind(Uuid::now_v7().to_string())
        .bind(year_month)
        .bind(content)
        .bind(now)
        .execute(pool)
        .await
        .map_err(db_err)?;
    }

    get_monthly_note(pool, year_month).await
}

pub async fn list_journal_pages_for_month(
    pool: &SqlitePool,
    year_month: &str,
) -> Result<Vec<JournalPage>, DomainError> {
    let prefix = format!("{year_month}%");
    let rows = sqlx::query(
        "SELECT id, entry_date, mood_score, mood_sticker, gratitude_1, gratitude_2, gratitude_3, story_content, ribbon_color_hex, word_count, created_at, updated_at
         FROM journal_pages WHERE entry_date LIKE ?1 AND deleted_at IS NULL ORDER BY entry_date ASC",
    )
    .bind(prefix)
    .fetch_all(pool)
    .await
    .map_err(db_err)?;

    Ok(rows
        .into_iter()
        .map(|r| JournalPage {
            id: r.get("id"),
            entry_date: r.get("entry_date"),
            mood_score: r.get("mood_score"),
            mood_sticker: r.get("mood_sticker"),
            gratitude_1: r.get("gratitude_1"),
            gratitude_2: r.get("gratitude_2"),
            gratitude_3: r.get("gratitude_3"),
            story_content: r.get("story_content"),
            ribbon_color_hex: r.get::<Option<String>, _>("ribbon_color_hex").unwrap_or_else(|| "#FF5C77".into()),
            word_count: r.get("word_count"),
            created_at: r.get("created_at"),
            updated_at: r.get("updated_at"),
        })
        .collect())
}

// ============================================================================
// CALENDAR SOURCES & EVENTS CACHE
// ============================================================================

pub async fn list_calendar_sources(pool: &SqlitePool) -> Result<Vec<CalendarSource>, DomainError> {
    let rows = sqlx::query(
        "SELECT id, provider, display_name, source_uri, color_hex, sync_token, last_synced_at, is_enabled, created_at, updated_at
         FROM calendar_sources ORDER BY created_at ASC",
    )
    .fetch_all(pool)
    .await
    .map_err(db_err)?;

    Ok(rows
        .into_iter()
        .map(|r| CalendarSource {
            id: r.get("id"),
            provider: r.get("provider"),
            display_name: r.get("display_name"),
            source_uri: r.get("source_uri"),
            color_hex: r.get("color_hex"),
            sync_token: r.get("sync_token"),
            last_synced_at: r.get("last_synced_at"),
            is_enabled: r.get::<i64, _>("is_enabled") != 0,
            created_at: r.get("created_at"),
            updated_at: r.get("updated_at"),
        })
        .collect())
}

pub async fn ensure_local_calendar_source(pool: &SqlitePool) -> Result<String, DomainError> {
    let existing: Option<String> = sqlx::query_scalar(
        "SELECT id FROM calendar_sources WHERE provider = 'local' LIMIT 1",
    )
    .fetch_optional(pool)
    .await
    .map_err(db_err)?;
    if let Some(id) = existing {
        return Ok(id);
    }
    let id = Uuid::now_v7().to_string();
    let now = Utc::now().timestamp_millis();
    sqlx::query(
        "INSERT INTO calendar_sources (id, provider, display_name, source_uri, color_hex, is_enabled, created_at, updated_at)
         VALUES (?1, 'local', 'Kalender Lokal', NULL, '#FF5C77', 1, ?2, ?2)",
    )
    .bind(&id)
    .bind(now)
    .execute(pool)
    .await
    .map_err(db_err)?;
    Ok(id)
}

pub async fn create_calendar_source(
    pool: &SqlitePool,
    provider: &str,
    display_name: &str,
    source_uri: Option<String>,
    color_hex: &str,
) -> Result<CalendarSource, DomainError> {
    let id = Uuid::now_v7().to_string();
    let now = Utc::now().timestamp_millis();
    sqlx::query(
        "INSERT INTO calendar_sources (id, provider, display_name, source_uri, color_hex, is_enabled, created_at, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, 1, ?6, ?6)",
    )
    .bind(&id)
    .bind(provider)
    .bind(display_name)
    .bind(&source_uri)
    .bind(color_hex)
    .bind(now)
    .execute(pool)
    .await
    .map_err(db_err)?;

    Ok(CalendarSource {
        id,
        provider: provider.into(),
        display_name: display_name.into(),
        source_uri,
        color_hex: color_hex.into(),
        sync_token: None,
        last_synced_at: None,
        is_enabled: true,
        created_at: now,
        updated_at: now,
    })
}

pub async fn update_source_sync_meta(
    pool: &SqlitePool,
    source_id: &str,
    sync_token: Option<String>,
) -> Result<(), DomainError> {
    let now = Utc::now().timestamp_millis();
    sqlx::query(
        "UPDATE calendar_sources SET sync_token = COALESCE(?1, sync_token), last_synced_at = ?2, updated_at = ?2 WHERE id = ?3",
    )
    .bind(sync_token)
    .bind(now)
    .bind(source_id)
    .execute(pool)
    .await
    .map_err(db_err)?;
    Ok(())
}

pub async fn delete_calendar_source(pool: &SqlitePool, source_id: &str) -> Result<(), DomainError> {
    sqlx::query("DELETE FROM calendar_sources WHERE id = ?1 AND provider != 'local'")
        .bind(source_id)
        .execute(pool)
        .await
        .map_err(db_err)?;
    Ok(())
}

pub async fn list_calendar_events(pool: &SqlitePool) -> Result<Vec<CalendarEvent>, DomainError> {
    let rows = sqlx::query(
        "SELECT e.id, e.source_id, e.external_uid, e.title, e.description, e.location, e.start_at, e.end_at, e.is_all_day, e.local_date_key, e.reminder_minutes_before, e.status, e.updated_at
         FROM calendar_events_cache e
         JOIN calendar_sources s ON e.source_id = s.id
         WHERE s.is_enabled = 1 AND e.status != 'cancelled'
           AND NOT EXISTS (
             SELECT 1 FROM calendar_subcalendars cs
             WHERE cs.source_id = e.source_id
               AND cs.is_selected = 0
               AND e.external_uid LIKE cs.remote_calendar_id || ':%'
           )
         ORDER BY e.start_at ASC",
    )
    .fetch_all(pool)
    .await
    .map_err(db_err)?;

    Ok(rows
        .into_iter()
        .map(|r| CalendarEvent {
            id: r.get("id"),
            source_id: r.get("source_id"),
            external_uid: r.get("external_uid"),
            title: r.get("title"),
            description: r.get::<Option<String>, _>("description").unwrap_or_default(),
            location: r.get::<Option<String>, _>("location").unwrap_or_default(),
            start_at: r.get("start_at"),
            end_at: r.get("end_at"),
            is_all_day: r.get::<i64, _>("is_all_day") != 0,
            local_date_key: r.get("local_date_key"),
            reminder_minutes_before: r.get("reminder_minutes_before"),
            status: r.get("status"),
            updated_at: r.get("updated_at"),
        })
        .collect())
}

pub async fn create_local_calendar_event(
    pool: &SqlitePool,
    input: CreateLocalEventInput,
) -> Result<CalendarEvent, DomainError> {
    if input.title.trim().is_empty() {
        return Err(DomainError::Validation("Event title cannot be empty".into()));
    }
    let source_id = ensure_local_calendar_source(pool).await?;
    let id = Uuid::now_v7().to_string();
    let now = Utc::now().timestamp_millis();
    let desc = input.description.unwrap_or_default();
    let loc = input.location.unwrap_or_default();

    sqlx::query(
        "INSERT INTO calendar_events_cache (id, source_id, external_uid, title, description, location, start_at, end_at, is_all_day, local_date_key, reminder_minutes_before, status, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, 'confirmed', ?12)",
    )
    .bind(&id)
    .bind(&source_id)
    .bind(&id)
    .bind(input.title.trim())
    .bind(&desc)
    .bind(&loc)
    .bind(input.start_at)
    .bind(input.end_at)
    .bind(if input.is_all_day { 1 } else { 0 })
    .bind(&input.local_date_key)
    .bind(input.reminder_minutes_before)
    .bind(now)
    .execute(pool)
    .await
    .map_err(db_err)?;

    Ok(CalendarEvent {
        id: id.clone(),
        source_id,
        external_uid: Some(id),
        title: input.title.trim().to_string(),
        description: desc,
        location: loc,
        start_at: input.start_at,
        end_at: input.end_at,
        is_all_day: input.is_all_day,
        local_date_key: input.local_date_key,
        reminder_minutes_before: input.reminder_minutes_before,
        status: "confirmed".into(),
        updated_at: now,
    })
}

pub async fn delete_calendar_event(pool: &SqlitePool, event_id: &str) -> Result<(), DomainError> {
    sqlx::query("DELETE FROM calendar_events_cache WHERE id = ?1")
        .bind(event_id)
        .execute(pool)
        .await
        .map_err(db_err)?;
    Ok(())
}

pub async fn upsert_calendar_events_atomic(
    pool: &SqlitePool,
    source_id: &str,
    events: &[ParsedCalendarEvent],
) -> Result<i64, DomainError> {
    let now = Utc::now().timestamp_millis();
    let mut tx = pool.begin().await.map_err(db_err)?;
    let mut count = 0_i64;

    for ev in events {
        sqlx::query(
            "INSERT INTO calendar_events_cache (id, source_id, external_uid, title, description, location, start_at, end_at, is_all_day, local_date_key, reminder_minutes_before, status, updated_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, 15, 'confirmed', ?11)
             ON CONFLICT(source_id, external_uid) DO UPDATE SET
               title = excluded.title,
               description = excluded.description,
               location = excluded.location,
               start_at = excluded.start_at,
               end_at = excluded.end_at,
               is_all_day = excluded.is_all_day,
               local_date_key = excluded.local_date_key,
               status = 'confirmed',
               updated_at = excluded.updated_at",
        )
        .bind(Uuid::now_v7().to_string())
        .bind(source_id)
        .bind(&ev.uid)
        .bind(&ev.title)
        .bind(&ev.description)
        .bind(&ev.location)
        .bind(ev.start_at)
        .bind(ev.end_at)
        .bind(if ev.is_all_day { 1 } else { 0 })
        .bind(&ev.local_date_key)
        .bind(now)
        .execute(&mut *tx)
        .await
        .map_err(db_err)?;
        count += 1;
    }

    sqlx::query("UPDATE calendar_sources SET last_synced_at = ?1, updated_at = ?1 WHERE id = ?2")
        .bind(now)
        .bind(source_id)
        .execute(&mut *tx)
        .await
        .map_err(db_err)?;

    tx.commit().await.map_err(db_err)?;
    Ok(count)
}

// ============================================================================
// POSTER QUOTES LIBRARY
// ============================================================================

pub async fn list_poster_quotes(pool: &SqlitePool) -> Result<Vec<PosterQuote>, DomainError> {
    let rows = sqlx::query(
        "SELECT id, quote_text, author_label, is_pinned, created_at FROM poster_quotes ORDER BY is_pinned DESC, created_at DESC",
    )
    .fetch_all(pool)
    .await
    .map_err(db_err)?;

    Ok(rows
        .into_iter()
        .map(|r| PosterQuote {
            id: r.get("id"),
            quote_text: r.get("quote_text"),
            author_label: r.get::<Option<String>, _>("author_label").unwrap_or_default(),
            is_pinned: r.get::<i64, _>("is_pinned") != 0,
            created_at: r.get("created_at"),
        })
        .collect())
}

pub async fn add_poster_quote(
    pool: &SqlitePool,
    quote_text: String,
    author_label: String,
) -> Result<PosterQuote, DomainError> {
    let id = Uuid::now_v7().to_string();
    let now = Utc::now().timestamp_millis();
    sqlx::query(
        "INSERT INTO poster_quotes (id, quote_text, author_label, is_pinned, created_at) VALUES (?1, ?2, ?3, 0, ?4)",
    )
    .bind(&id)
    .bind(quote_text.trim())
    .bind(author_label.trim())
    .bind(now)
    .execute(pool)
    .await
    .map_err(db_err)?;

    Ok(PosterQuote {
        id,
        quote_text: quote_text.trim().to_string(),
        author_label: author_label.trim().to_string(),
        is_pinned: false,
        created_at: now,
    })
}

pub async fn delete_poster_quote(pool: &SqlitePool, id: &str) -> Result<(), DomainError> {
    sqlx::query("DELETE FROM poster_quotes WHERE id = ?1")
        .bind(id)
        .execute(pool)
        .await
        .map_err(db_err)?;
    Ok(())
}

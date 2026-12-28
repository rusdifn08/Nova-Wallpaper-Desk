use std::collections::HashMap;

use chrono::{Duration, Local, TimeZone, Utc};
use mochi_core::{
    level_for_xp, shop_catalog, Achievement, AnalyticsSummary, AppActivityHourly, AppSettings,
    CompanionInventoryItem, Countdown, CreateTaskInput, DailyCheckin, DistractionRule, DomainError,
    FocusSession, Habit, HeatmapDay, HourSlice, Note, Project, ProjectTimeSlice, SearchResult,
    SoundTrackConfig, SoundscapePreset, Task, ThemeManifest, UpdateTaskInput, UserProfile,
    WellnessSummary, WidgetInstance, WorkspaceProfile,
};
use sqlx::{Row, SqlitePool};
use uuid::Uuid;

fn db_err(e: sqlx::Error) -> DomainError {
    DomainError::Database(e.to_string())
}

fn today_local_str() -> String {
    Local::now().format("%Y-%m-%d").to_string()
}

// ============================================================================
// PROFILE, COMPANION, SHOP & ACHIEVEMENTS
// ============================================================================

pub async fn get_profile(pool: &SqlitePool) -> Result<UserProfile, DomainError> {
    let row = sqlx::query(
        "SELECT id, display_name, active_companion_id, focus_coins, total_xp, level, daily_focus_goal_minutes, daily_water_goal_ml, workday_start_hour, workday_end_hour,
                poster_quote, poster_quote_line_2, poster_image_path, icon_safe_zone, icon_safe_margin_px, animations_enabled, onboarding_completed,
                show_greeting_pill, last_auto_backup_at, last_auto_backup_size_bytes, created_at, updated_at
         FROM user_profile LIMIT 1"
    )
    .fetch_one(pool)
    .await
    .map_err(db_err)?;

    Ok(UserProfile {
        id: row.get("id"),
        display_name: row.get("display_name"),
        active_companion_id: row.get("active_companion_id"),
        focus_coins: row.get("focus_coins"),
        total_xp: row.get("total_xp"),
        level: row.get("level"),
        daily_focus_goal_minutes: row.get("daily_focus_goal_minutes"),
        daily_water_goal_ml: row.get("daily_water_goal_ml"),
        workday_start_hour: row.get("workday_start_hour"),
        workday_end_hour: row.get("workday_end_hour"),
        poster_quote: row.get::<Option<String>, _>("poster_quote").unwrap_or_else(|| "Cintai diri sendiri,".into()),
        poster_quote_line_2: row.get::<Option<String>, _>("poster_quote_line_2").unwrap_or_else(|| "setiap hari".into()),
        poster_image_path: row.get("poster_image_path"),
        icon_safe_zone: row.get::<Option<String>, _>("icon_safe_zone").unwrap_or_else(|| "left".into()),
        icon_safe_margin_px: row.get::<Option<i64>, _>("icon_safe_margin_px").unwrap_or(150),
        animations_enabled: row.get::<Option<i64>, _>("animations_enabled").unwrap_or(1) != 0,
        onboarding_completed: row.get::<Option<i64>, _>("onboarding_completed").unwrap_or(0) != 0,
        show_greeting_pill: row.get::<Option<i64>, _>("show_greeting_pill").unwrap_or(1) != 0,
        last_auto_backup_at: row.get("last_auto_backup_at"),
        last_auto_backup_size_bytes: row.get::<Option<i64>, _>("last_auto_backup_size_bytes").unwrap_or(0),
        created_at: row.get("created_at"),
        updated_at: row.get("updated_at"),
    })
}

pub async fn update_profile(
    pool: &SqlitePool,
    display_name: Option<String>,
    active_companion_id: Option<String>,
    daily_focus_goal_minutes: Option<i64>,
    daily_water_goal_ml: Option<i64>,
) -> Result<UserProfile, DomainError> {
    let current = get_profile(pool).await?;
    let now = Utc::now().timestamp_millis();
    sqlx::query(
        "UPDATE user_profile SET display_name = ?1, active_companion_id = ?2, daily_focus_goal_minutes = ?3, daily_water_goal_ml = ?4, updated_at = ?5 WHERE id = ?6"
    )
    .bind(display_name.unwrap_or(current.display_name))
    .bind(active_companion_id.unwrap_or(current.active_companion_id))
    .bind(daily_focus_goal_minutes.unwrap_or(current.daily_focus_goal_minutes))
    .bind(daily_water_goal_ml.unwrap_or(current.daily_water_goal_ml))
    .bind(now)
    .bind(&current.id)
    .execute(pool)
    .await
    .map_err(db_err)?;

    get_profile(pool).await
}

pub async fn list_inventory(pool: &SqlitePool) -> Result<Vec<CompanionInventoryItem>, DomainError> {
    let rows = sqlx::query(
        "SELECT id, item_key, item_category, is_equipped, equipped_slot, unlocked_at FROM companion_inventory ORDER BY unlocked_at ASC"
    )
    .fetch_all(pool)
    .await
    .map_err(db_err)?;

    Ok(rows
        .into_iter()
        .map(|r| CompanionInventoryItem {
            id: r.get("id"),
            item_key: r.get("item_key"),
            item_category: r.get("item_category"),
            is_equipped: r.get::<i64, _>("is_equipped") != 0,
            equipped_slot: r.get("equipped_slot"),
            unlocked_at: r.get("unlocked_at"),
        })
        .collect())
}

pub async fn list_achievements(pool: &SqlitePool) -> Result<Vec<Achievement>, DomainError> {
    let rows = sqlx::query(
        "SELECT id, code, progress_current, progress_target, unlocked_at FROM achievements ORDER BY code ASC"
    )
    .fetch_all(pool)
    .await
    .map_err(db_err)?;

    Ok(rows
        .into_iter()
        .map(|r| Achievement {
            id: r.get("id"),
            code: r.get("code"),
            progress_current: r.get("progress_current"),
            progress_target: r.get("progress_target"),
            unlocked_at: r.get("unlocked_at"),
        })
        .collect())
}

pub async fn purchase_shop_item(
    pool: &SqlitePool,
    item_key: &str,
) -> Result<(UserProfile, Vec<CompanionInventoryItem>), DomainError> {
    let catalog = shop_catalog();
    let item = catalog
        .into_iter()
        .find(|i| i.item_key == item_key)
        .ok_or_else(|| DomainError::NotFound(format!("Shop item {item_key}")))?;

    let now = Utc::now().timestamp_millis();
    let mut tx = pool.begin().await.map_err(db_err)?;

    let profile_row = sqlx::query("SELECT id, focus_coins FROM user_profile LIMIT 1")
        .fetch_one(&mut *tx)
        .await
        .map_err(db_err)?;
    let profile_id: String = profile_row.get("id");
    let coins: i64 = profile_row.get("focus_coins");

    if coins < item.price_coins {
        return Err(DomainError::InsufficientCoins(format!(
            "{} coins (you have {})",
            item.price_coins, coins
        )));
    }

    if item.category == "utility" && item.item_key == "utility_streak_freeze" {
        sqlx::query("UPDATE habits SET freeze_tokens = freeze_tokens + 1, updated_at = ?1 WHERE deleted_at IS NULL")
            .bind(now)
            .execute(&mut *tx)
            .await
            .map_err(db_err)?;
    } else {
        let already: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM companion_inventory WHERE item_key = ?1")
            .bind(&item.item_key)
            .fetch_one(&mut *tx)
            .await
            .map_err(db_err)?;
        if already > 0 {
            return Err(DomainError::Validation("Item already unlocked".into()));
        }
        sqlx::query(
            "INSERT INTO companion_inventory (id, item_key, item_category, is_equipped, equipped_slot, unlocked_at)
             VALUES (?1, ?2, ?3, 0, ?4, ?5)"
        )
        .bind(Uuid::now_v7().to_string())
        .bind(&item.item_key)
        .bind(&item.category)
        .bind(&item.slot)
        .bind(now)
        .execute(&mut *tx)
        .await
        .map_err(db_err)?;
    }

    sqlx::query("UPDATE user_profile SET focus_coins = focus_coins - ?1, updated_at = ?2 WHERE id = ?3")
        .bind(item.price_coins)
        .bind(now)
        .bind(&profile_id)
        .execute(&mut *tx)
        .await
        .map_err(db_err)?;

    // Update COZY_COLLECTOR achievement
    let inv_count: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM companion_inventory")
        .fetch_one(&mut *tx)
        .await
        .map_err(db_err)?;
    sqlx::query(
        "UPDATE achievements SET progress_current = ?1, unlocked_at = CASE WHEN ?1 >= progress_target AND unlocked_at IS NULL THEN ?2 ELSE unlocked_at END WHERE code = 'COZY_COLLECTOR'"
    )
    .bind(inv_count)
    .bind(now)
    .execute(&mut *tx)
    .await
    .map_err(db_err)?;

    tx.commit().await.map_err(db_err)?;
    Ok((get_profile(pool).await?, list_inventory(pool).await?))
}

pub async fn toggle_equip_item(
    pool: &SqlitePool,
    item_key: &str,
) -> Result<(UserProfile, Vec<CompanionInventoryItem>), DomainError> {
    let now = Utc::now().timestamp_millis();
    let mut tx = pool.begin().await.map_err(db_err)?;

    let row = sqlx::query(
        "SELECT id, item_category, is_equipped, equipped_slot FROM companion_inventory WHERE item_key = ?1"
    )
    .bind(item_key)
    .fetch_optional(&mut *tx)
    .await
    .map_err(db_err)?
    .ok_or_else(|| DomainError::NotFound(format!("Inventory item {item_key}")))?;

    let id: String = row.get("id");
    let cat: String = row.get("item_category");
    let currently_equipped = row.get::<i64, _>("is_equipped") != 0;
    let slot: Option<String> = row.get("equipped_slot");

    if cat == "companion" {
        let comp_id = item_key.strip_prefix("companion_").unwrap_or(item_key);
        sqlx::query("UPDATE companion_inventory SET is_equipped = 0 WHERE item_category = 'companion'")
            .execute(&mut *tx)
            .await
            .map_err(db_err)?;
        sqlx::query("UPDATE companion_inventory SET is_equipped = 1 WHERE id = ?1")
            .bind(&id)
            .execute(&mut *tx)
            .await
            .map_err(db_err)?;
        sqlx::query("UPDATE user_profile SET active_companion_id = ?1, updated_at = ?2")
            .bind(comp_id)
            .bind(now)
            .execute(&mut *tx)
            .await
            .map_err(db_err)?;
    } else if currently_equipped {
        sqlx::query("UPDATE companion_inventory SET is_equipped = 0 WHERE id = ?1")
            .bind(&id)
            .execute(&mut *tx)
            .await
            .map_err(db_err)?;
    } else {
        if let Some(ref s) = slot {
            sqlx::query("UPDATE companion_inventory SET is_equipped = 0 WHERE equipped_slot = ?1 AND item_category != 'companion'")
                .bind(s)
                .execute(&mut *tx)
                .await
                .map_err(db_err)?;
        }
        sqlx::query("UPDATE companion_inventory SET is_equipped = 1 WHERE id = ?1")
            .bind(&id)
            .execute(&mut *tx)
            .await
            .map_err(db_err)?;
    }

    tx.commit().await.map_err(db_err)?;
    Ok((get_profile(pool).await?, list_inventory(pool).await?))
}

// ============================================================================
// PROJECTS & TASKS
// ============================================================================

pub async fn list_projects(pool: &SqlitePool) -> Result<Vec<Project>, DomainError> {
    let rows = sqlx::query(
        "SELECT id, name, description, color_hex, icon_name, sort_order, is_archived, created_at, updated_at
         FROM projects WHERE deleted_at IS NULL ORDER BY sort_order ASC, created_at ASC"
    )
    .fetch_all(pool)
    .await
    .map_err(db_err)?;

    Ok(rows
        .into_iter()
        .map(|r| Project {
            id: r.get("id"),
            name: r.get("name"),
            description: r.get("description"),
            color_hex: r.get("color_hex"),
            icon_name: r.get("icon_name"),
            sort_order: r.get("sort_order"),
            is_archived: r.get::<i64, _>("is_archived") != 0,
            created_at: r.get("created_at"),
            updated_at: r.get("updated_at"),
        })
        .collect())
}

pub async fn create_project(
    pool: &SqlitePool,
    name: String,
    color_hex: String,
    icon_name: String,
) -> Result<Project, DomainError> {
    let id = Uuid::now_v7().to_string();
    let now = Utc::now().timestamp_millis();
    sqlx::query(
        "INSERT INTO projects (id, name, description, color_hex, icon_name, sort_order, is_archived, created_at, updated_at)
         VALUES (?1, ?2, '', ?3, ?4, 10.0, 0, ?5, ?5)"
    )
    .bind(&id)
    .bind(&name)
    .bind(&color_hex)
    .bind(&icon_name)
    .bind(now)
    .execute(pool)
    .await
    .map_err(db_err)?;

    Ok(Project {
        id,
        name,
        description: Some(String::new()),
        color_hex,
        icon_name,
        sort_order: 10.0,
        is_archived: false,
        created_at: now,
        updated_at: now,
    })
}

pub async fn list_tasks(pool: &SqlitePool) -> Result<Vec<Task>, DomainError> {
    let rows = sqlx::query(
        "SELECT id, project_id, parent_task_id, title, description_md, status, priority, quest_type, estimated_pomodoros, completed_pomodoros, due_at, scheduled_start_at, scheduled_end_at, recurrence_rule, sort_order, completed_at, created_at, updated_at
         FROM tasks WHERE deleted_at IS NULL ORDER BY status ASC, priority ASC, sort_order ASC, created_at DESC"
    )
    .fetch_all(pool)
    .await
    .map_err(db_err)?;

    let tag_rows = sqlx::query(
        "SELECT tt.task_id, tg.name FROM task_tags tt JOIN tags tg ON tt.tag_id = tg.id"
    )
    .fetch_all(pool)
    .await
    .map_err(db_err)?;

    let mut tag_map: HashMap<String, Vec<String>> = HashMap::new();
    for tr in tag_rows {
        let tid: String = tr.get("task_id");
        let name: String = tr.get("name");
        tag_map.entry(tid).or_default().push(name);
    }

    Ok(rows
        .into_iter()
        .map(|r| {
            let id: String = r.get("id");
            let tags = tag_map.remove(&id).unwrap_or_default();
            Task {
                id,
                project_id: r.get("project_id"),
                parent_task_id: r.get("parent_task_id"),
                title: r.get("title"),
                description_md: r.get::<Option<String>, _>("description_md").unwrap_or_default(),
                status: r.get("status"),
                priority: r.get("priority"),
                quest_type: r.get("quest_type"),
                estimated_pomodoros: r.get("estimated_pomodoros"),
                completed_pomodoros: r.get("completed_pomodoros"),
                due_at: r.get("due_at"),
                scheduled_start_at: r.get("scheduled_start_at"),
                scheduled_end_at: r.get("scheduled_end_at"),
                recurrence_rule: r.get("recurrence_rule"),
                sort_order: r.get("sort_order"),
                completed_at: r.get("completed_at"),
                created_at: r.get("created_at"),
                updated_at: r.get("updated_at"),
                tags,
            }
        })
        .collect())
}

pub async fn create_task(pool: &SqlitePool, input: CreateTaskInput) -> Result<Task, DomainError> {
    if input.title.trim().is_empty() {
        return Err(DomainError::Validation("Task title cannot be empty".into()));
    }
    let id = Uuid::now_v7().to_string();
    let now = Utc::now().timestamp_millis();
    let status = input.status.unwrap_or_else(|| "todo".into());
    let priority = input.priority.unwrap_or(3).clamp(1, 4);
    let quest_type = input.quest_type.unwrap_or_else(|| "side".into());
    let est = input.estimated_pomodoros.unwrap_or(1).max(1);
    let desc = input.description_md.unwrap_or_default();

    let mut tx = pool.begin().await.map_err(db_err)?;

    sqlx::query(
        "INSERT INTO tasks (id, project_id, parent_task_id, title, description_md, status, priority, quest_type, estimated_pomodoros, completed_pomodoros, due_at, scheduled_start_at, scheduled_end_at, recurrence_rule, sort_order, created_at, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, 0, ?10, ?11, ?12, ?13, 0.0, ?14, ?14)"
    )
    .bind(&id)
    .bind(&input.project_id)
    .bind(&input.parent_task_id)
    .bind(input.title.trim())
    .bind(&desc)
    .bind(&status)
    .bind(priority)
    .bind(&quest_type)
    .bind(est)
    .bind(input.due_at)
    .bind(input.scheduled_start_at)
    .bind(input.scheduled_end_at)
    .bind(&input.recurrence_rule)
    .bind(now)
    .execute(&mut *tx)
    .await
    .map_err(db_err)?;

    for tag_name in &input.tags {
        let clean = tag_name.trim().to_lowercase();
        if clean.is_empty() {
            continue;
        }
        let existing_tag: Option<String> = sqlx::query_scalar("SELECT id FROM tags WHERE name = ?1")
            .bind(&clean)
            .fetch_optional(&mut *tx)
            .await
            .map_err(db_err)?;
        let tag_id = match existing_tag {
            Some(tid) => tid,
            None => {
                let tid = Uuid::now_v7().to_string();
                sqlx::query("INSERT INTO tags (id, name, color_hex, created_at) VALUES (?1, ?2, '#A5D8FF', ?3)")
                    .bind(&tid)
                    .bind(&clean)
                    .bind(now)
                    .execute(&mut *tx)
                    .await
                    .map_err(db_err)?;
                tid
            }
        };
        sqlx::query("INSERT OR IGNORE INTO task_tags (task_id, tag_id) VALUES (?1, ?2)")
            .bind(&id)
            .bind(&tag_id)
            .execute(&mut *tx)
            .await
            .map_err(db_err)?;
    }

    sqlx::query("INSERT INTO local_changelog (entity_type, entity_id, operation, payload_json, recorded_at) VALUES ('task', ?1, 'INSERT', ?2, ?3)")
        .bind(&id)
        .bind(serde_json::json!({"title": input.title.trim()}).to_string())
        .bind(now)
        .execute(&mut *tx)
        .await
        .map_err(db_err)?;

    tx.commit().await.map_err(db_err)?;
    get_task_by_id(pool, &id).await
}

pub async fn get_task_by_id(pool: &SqlitePool, task_id: &str) -> Result<Task, DomainError> {
    let tasks = list_tasks(pool).await?;
    tasks
        .into_iter()
        .find(|t| t.id == task_id)
        .ok_or_else(|| DomainError::NotFound(format!("Task {task_id}")))
}

pub async fn update_task(pool: &SqlitePool, input: UpdateTaskInput) -> Result<Task, DomainError> {
    let current = get_task_by_id(pool, &input.id).await?;
    let now = Utc::now().timestamp_millis();
    let new_status = input.status.unwrap_or(current.status);
    let completed_at = if new_status == "done" && current.completed_at.is_none() {
        Some(now)
    } else if new_status != "done" {
        None
    } else {
        current.completed_at
    };

    sqlx::query(
        "UPDATE tasks SET title = ?1, project_id = ?2, description_md = ?3, status = ?4, priority = ?5, quest_type = ?6, estimated_pomodoros = ?7, due_at = ?8, scheduled_start_at = ?9, scheduled_end_at = ?10, recurrence_rule = ?11, sort_order = ?12, completed_at = ?13, updated_at = ?14 WHERE id = ?15"
    )
    .bind(input.title.unwrap_or(current.title))
    .bind(input.project_id.or(current.project_id))
    .bind(input.description_md.unwrap_or(current.description_md))
    .bind(&new_status)
    .bind(input.priority.unwrap_or(current.priority))
    .bind(input.quest_type.unwrap_or(current.quest_type))
    .bind(input.estimated_pomodoros.unwrap_or(current.estimated_pomodoros))
    .bind(input.due_at.or(current.due_at))
    .bind(input.scheduled_start_at.or(current.scheduled_start_at))
    .bind(input.scheduled_end_at.or(current.scheduled_end_at))
    .bind(input.recurrence_rule.or(current.recurrence_rule))
    .bind(input.sort_order.unwrap_or(current.sort_order))
    .bind(completed_at)
    .bind(now)
    .bind(&input.id)
    .execute(pool)
    .await
    .map_err(db_err)?;

    get_task_by_id(pool, &input.id).await
}

/// Atomic task completion transaction: updates task, awards Focus Coins + XP + level, logs changelog & achievement.
pub async fn complete_task_atomic(
    pool: &SqlitePool,
    task_id: &str,
) -> Result<(Task, UserProfile, i64), DomainError> {
    let now = Utc::now().timestamp_millis();
    let mut tx = pool.begin().await.map_err(db_err)?;

    let row = sqlx::query("SELECT status, priority, title, recurrence_rule, project_id, quest_type, estimated_pomodoros FROM tasks WHERE id = ?1 AND deleted_at IS NULL")
        .bind(task_id)
        .fetch_optional(&mut *tx)
        .await
        .map_err(db_err)?
        .ok_or_else(|| DomainError::NotFound(format!("Task {task_id}")))?;

    let prev_status: String = row.get("status");
    let priority: i64 = row.get("priority");
    let title: String = row.get("title");
    let recurrence: Option<String> = row.get("recurrence_rule");
    let project_id: Option<String> = row.get("project_id");
    let quest_type: String = row.get("quest_type");
    let est_pomos: i64 = row.get("estimated_pomodoros");

    let (coins_awarded, xp_awarded) = if prev_status == "done" {
        (0_i64, 0_i64)
    } else {
        match priority {
            1 => (30, 60),
            2 => (20, 40),
            3 => (15, 30),
            _ => (10, 20),
        }
    };

    sqlx::query("UPDATE tasks SET status = 'done', completed_at = ?1, updated_at = ?1 WHERE id = ?2")
        .bind(now)
        .bind(task_id)
        .execute(&mut *tx)
        .await
        .map_err(db_err)?;

    if coins_awarded > 0 {
        let prof_row = sqlx::query("SELECT id, total_xp FROM user_profile LIMIT 1")
            .fetch_one(&mut *tx)
            .await
            .map_err(db_err)?;
        let pid: String = prof_row.get("id");
        let new_xp = prof_row.get::<i64, _>("total_xp") + xp_awarded;
        let new_level = level_for_xp(new_xp);

        sqlx::query("UPDATE user_profile SET focus_coins = focus_coins + ?1, total_xp = ?2, level = ?3, updated_at = ?4 WHERE id = ?5")
            .bind(coins_awarded)
            .bind(new_xp)
            .bind(new_level)
            .bind(now)
            .bind(&pid)
            .execute(&mut *tx)
            .await
            .map_err(db_err)?;

        let done_count: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM tasks WHERE status = 'done' AND deleted_at IS NULL")
            .fetch_one(&mut *tx)
            .await
            .map_err(db_err)?;
        sqlx::query(
            "UPDATE achievements SET progress_current = ?1, unlocked_at = CASE WHEN ?1 >= progress_target AND unlocked_at IS NULL THEN ?2 ELSE unlocked_at END WHERE code = 'TASK_MASTER_10'"
        )
        .bind(done_count)
        .bind(now)
        .execute(&mut *tx)
        .await
        .map_err(db_err)?;

        // Spawn next recurrence if configured
        if let Some(rule) = recurrence {
            let days_ahead = if rule.contains("WEEKLY") { 7 } else if rule.contains("MONTHLY") { 30 } else { 1 };
            let next_due = now + Duration::days(days_ahead).num_milliseconds();
            sqlx::query(
                "INSERT INTO tasks (id, project_id, title, description_md, status, priority, quest_type, estimated_pomodoros, completed_pomodoros, due_at, recurrence_rule, sort_order, created_at, updated_at)
                 VALUES (?1, ?2, ?3, '', 'todo', ?4, ?5, ?6, 0, ?7, ?8, 0.0, ?9, ?9)"
            )
            .bind(Uuid::now_v7().to_string())
            .bind(project_id)
            .bind(&title)
            .bind(priority)
            .bind(&quest_type)
            .bind(est_pomos)
            .bind(next_due)
            .bind(&rule)
            .bind(now)
            .execute(&mut *tx)
            .await
            .map_err(db_err)?;
        }
    }

    sqlx::query("INSERT INTO local_changelog (entity_type, entity_id, operation, payload_json, recorded_at) VALUES ('task', ?1, 'UPDATE', ?2, ?3)")
        .bind(task_id)
        .bind(serde_json::json!({"status": "done", "coins": coins_awarded}).to_string())
        .bind(now)
        .execute(&mut *tx)
        .await
        .map_err(db_err)?;

    tx.commit().await.map_err(db_err)?;

    Ok((
        get_task_by_id(pool, task_id).await?,
        get_profile(pool).await?,
        coins_awarded,
    ))
}

pub async fn delete_task(pool: &SqlitePool, task_id: &str) -> Result<(), DomainError> {
    let now = Utc::now().timestamp_millis();
    sqlx::query("UPDATE tasks SET deleted_at = ?1, updated_at = ?1 WHERE id = ?2")
        .bind(now)
        .bind(task_id)
        .execute(pool)
        .await
        .map_err(db_err)?;
    Ok(())
}

// ============================================================================
// FOCUS SESSIONS (POMODORO)
// ============================================================================

pub async fn record_focus_session(
    pool: &SqlitePool,
    task_id: Option<String>,
    mode: &str,
    planned_sec: i64,
    actual_sec: i64,
    coins_earned: i64,
    xp_earned: i64,
    started_at: i64,
    ended_at: i64,
) -> Result<(FocusSession, UserProfile), DomainError> {
    let id = Uuid::now_v7().to_string();
    let mut tx = pool.begin().await.map_err(db_err)?;

    let project_id: Option<String> = if let Some(ref tid) = task_id {
        sqlx::query_scalar("SELECT project_id FROM tasks WHERE id = ?1")
            .bind(tid)
            .fetch_optional(&mut *tx)
            .await
            .map_err(db_err)?
            .flatten()
    } else {
        None
    };

    sqlx::query(
        "INSERT INTO focus_sessions (id, task_id, project_id, mode, planned_duration_sec, actual_duration_sec, status, interruption_count, coins_earned, xp_earned, started_at, ended_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, 'completed', 0, ?7, ?8, ?9, ?10)"
    )
    .bind(&id)
    .bind(&task_id)
    .bind(&project_id)
    .bind(mode)
    .bind(planned_sec)
    .bind(actual_sec)
    .bind(coins_earned)
    .bind(xp_earned)
    .bind(started_at)
    .bind(ended_at)
    .execute(&mut *tx)
    .await
    .map_err(db_err)?;

    if let Some(ref tid) = task_id {
        sqlx::query("UPDATE tasks SET completed_pomodoros = completed_pomodoros + 1, updated_at = ?1 WHERE id = ?2")
            .bind(ended_at)
            .bind(tid)
            .execute(&mut *tx)
            .await
            .map_err(db_err)?;
    }

    let prof_row = sqlx::query("SELECT id, total_xp FROM user_profile LIMIT 1")
        .fetch_one(&mut *tx)
        .await
        .map_err(db_err)?;
    let pid: String = prof_row.get("id");
    let new_xp = prof_row.get::<i64, _>("total_xp") + xp_earned;
    let new_level = level_for_xp(new_xp);

    sqlx::query("UPDATE user_profile SET focus_coins = focus_coins + ?1, total_xp = ?2, level = ?3, updated_at = ?4 WHERE id = ?5")
        .bind(coins_earned)
        .bind(new_xp)
        .bind(new_level)
        .bind(ended_at)
        .bind(&pid)
        .execute(&mut *tx)
        .await
        .map_err(db_err)?;

    // Update Pomodoro achievements
    let total_sessions: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM focus_sessions WHERE status = 'completed'")
        .fetch_one(&mut *tx)
        .await
        .map_err(db_err)?;
    let total_mins: i64 = sqlx::query_scalar("SELECT COALESCE(SUM(actual_duration_sec) / 60, 0) FROM focus_sessions WHERE status = 'completed'")
        .fetch_one(&mut *tx)
        .await
        .map_err(db_err)?;

    sqlx::query(
        "UPDATE achievements SET progress_current = ?1, unlocked_at = CASE WHEN ?1 >= progress_target AND unlocked_at IS NULL THEN ?2 ELSE unlocked_at END WHERE code = 'FIRST_POMO'"
    )
    .bind(total_sessions)
    .bind(ended_at)
    .execute(&mut *tx)
    .await
    .map_err(db_err)?;

    sqlx::query(
        "UPDATE achievements SET progress_current = ?1, unlocked_at = CASE WHEN ?1 >= progress_target AND unlocked_at IS NULL THEN ?2 ELSE unlocked_at END WHERE code = 'FOCUS_10_HOURS'"
    )
    .bind(total_mins)
    .bind(ended_at)
    .execute(&mut *tx)
    .await
    .map_err(db_err)?;

    tx.commit().await.map_err(db_err)?;

    let session = FocusSession {
        id,
        task_id,
        project_id,
        mode: mode.to_string(),
        planned_duration_sec: planned_sec,
        actual_duration_sec: actual_sec,
        status: "completed".into(),
        interruption_count: 0,
        focus_rating: None,
        coins_earned,
        xp_earned,
        started_at,
        ended_at,
    };
    Ok((session, get_profile(pool).await?))
}

// ============================================================================
// HABITS & LIVING GARDEN
// ============================================================================

pub async fn list_habits(pool: &SqlitePool) -> Result<Vec<Habit>, DomainError> {
    let today = today_local_str();
    let rows = sqlx::query(
        "SELECT h.id, h.title, h.icon_name, h.color_hex, h.habit_type, h.target_value, h.unit_label, h.frequency_days, h.linked_plant_slot, h.current_streak, h.best_streak, h.freeze_tokens, h.is_archived, h.created_at, h.updated_at,
                COALESCE(hl.recorded_value, 0.0) as today_value,
                COALESCE(hl.is_completed, 0) as today_completed
         FROM habits h
         LEFT JOIN habit_logs hl ON hl.habit_id = h.id AND hl.log_date = ?1
         WHERE h.deleted_at IS NULL AND h.is_archived = 0
         ORDER BY h.created_at ASC"
    )
    .bind(&today)
    .fetch_all(pool)
    .await
    .map_err(db_err)?;

    Ok(rows
        .into_iter()
        .map(|r| Habit {
            id: r.get("id"),
            title: r.get("title"),
            icon_name: r.get("icon_name"),
            color_hex: r.get("color_hex"),
            habit_type: r.get("habit_type"),
            target_value: r.get("target_value"),
            unit_label: r.get::<Option<String>, _>("unit_label").unwrap_or_default(),
            frequency_days: r.get("frequency_days"),
            linked_plant_slot: r.get("linked_plant_slot"),
            current_streak: r.get("current_streak"),
            best_streak: r.get("best_streak"),
            freeze_tokens: r.get("freeze_tokens"),
            is_archived: r.get::<i64, _>("is_archived") != 0,
            today_value: r.get("today_value"),
            today_completed: r.get::<i64, _>("today_completed") != 0,
            created_at: r.get("created_at"),
            updated_at: r.get("updated_at"),
        })
        .collect())
}

pub async fn create_habit(
    pool: &SqlitePool,
    title: String,
    habit_type: String,
    target_value: f64,
    unit_label: String,
    color_hex: String,
    linked_plant_slot: Option<String>,
) -> Result<Habit, DomainError> {
    let id = Uuid::now_v7().to_string();
    let now = Utc::now().timestamp_millis();
    sqlx::query(
        "INSERT INTO habits (id, title, icon_name, color_hex, habit_type, target_value, unit_label, frequency_days, linked_plant_slot, current_streak, best_streak, freeze_tokens, is_archived, created_at, updated_at)
         VALUES (?1, ?2, 'sprout', ?3, ?4, ?5, ?6, '1,2,3,4,5,6,7', ?7, 0, 0, 2, 0, ?8, ?8)"
    )
    .bind(&id)
    .bind(title.trim())
    .bind(&color_hex)
    .bind(&habit_type)
    .bind(target_value.max(1.0))
    .bind(&unit_label)
    .bind(&linked_plant_slot)
    .bind(now)
    .execute(pool)
    .await
    .map_err(db_err)?;

    let habits = list_habits(pool).await?;
    habits
        .into_iter()
        .find(|h| h.id == id)
        .ok_or_else(|| DomainError::Internal("Created habit missing".into()))
}

pub async fn log_habit_today(
    pool: &SqlitePool,
    habit_id: &str,
    delta_or_value: f64,
    use_freeze: bool,
) -> Result<(Habit, UserProfile), DomainError> {
    let today = today_local_str();
    let now = Utc::now().timestamp_millis();
    let mut tx = pool.begin().await.map_err(db_err)?;

    let row = sqlx::query(
        "SELECT habit_type, target_value, current_streak, best_streak, freeze_tokens FROM habits WHERE id = ?1 AND deleted_at IS NULL"
    )
    .bind(habit_id)
    .fetch_optional(&mut *tx)
    .await
    .map_err(db_err)?
    .ok_or_else(|| DomainError::NotFound(format!("Habit {habit_id}")))?;

    let htype: String = row.get("habit_type");
    let target: f64 = row.get("target_value");
    let mut streak: i64 = row.get("current_streak");
    let mut best: i64 = row.get("best_streak");
    let mut freezes: i64 = row.get("freeze_tokens");

    let prev_log = sqlx::query("SELECT id, recorded_value, is_completed FROM habit_logs WHERE habit_id = ?1 AND log_date = ?2")
        .bind(habit_id)
        .bind(&today)
        .fetch_optional(&mut *tx)
        .await
        .map_err(db_err)?;

    let was_completed = prev_log.as_ref().map(|r| r.get::<i64, _>("is_completed") != 0).unwrap_or(false);
    let prev_val = prev_log.as_ref().map(|r| r.get::<f64, _>("recorded_value")).unwrap_or(0.0);

    let (new_val, new_completed, is_frozen) = if use_freeze {
        if freezes <= 0 {
            return Err(DomainError::Validation("No streak freeze tokens left".into()));
        }
        freezes -= 1;
        (target, true, 1_i64)
    } else if htype == "boolean" {
        let toggle = if was_completed { 0.0 } else { 1.0 };
        (toggle, toggle >= 1.0, 0_i64)
    } else {
        let next = (prev_val + delta_or_value).max(0.0);
        (next, next >= target, 0_i64)
    };

    if let Some(existing) = prev_log {
        let lid: String = existing.get("id");
        sqlx::query("UPDATE habit_logs SET recorded_value = ?1, is_completed = ?2, is_frozen = ?3 WHERE id = ?4")
            .bind(new_val)
            .bind(if new_completed { 1 } else { 0 })
            .bind(is_frozen)
            .bind(lid)
            .execute(&mut *tx)
            .await
            .map_err(db_err)?;
    } else {
        sqlx::query(
            "INSERT INTO habit_logs (id, habit_id, log_date, recorded_value, is_completed, is_frozen, note, created_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, '', ?7)"
        )
        .bind(Uuid::now_v7().to_string())
        .bind(habit_id)
        .bind(&today)
        .bind(new_val)
        .bind(if new_completed { 1 } else { 0 })
        .bind(is_frozen)
        .bind(now)
        .execute(&mut *tx)
        .await
        .map_err(db_err)?;
    }

    let mut coins_bonus = 0_i64;
    if !was_completed && new_completed {
        streak += 1;
        if streak > best {
            best = streak;
        }
        coins_bonus = 10;
    } else if was_completed && !new_completed && streak > 0 {
        streak -= 1;
    }

    sqlx::query("UPDATE habits SET current_streak = ?1, best_streak = ?2, freeze_tokens = ?3, updated_at = ?4 WHERE id = ?5")
        .bind(streak)
        .bind(best)
        .bind(freezes)
        .bind(now)
        .bind(habit_id)
        .execute(&mut *tx)
        .await
        .map_err(db_err)?;

    if coins_bonus > 0 {
        sqlx::query("UPDATE user_profile SET focus_coins = focus_coins + ?1, total_xp = total_xp + 20, updated_at = ?2")
            .bind(coins_bonus)
            .bind(now)
            .execute(&mut *tx)
            .await
            .map_err(db_err)?;
        sqlx::query(
            "UPDATE achievements SET progress_current = MAX(progress_current, ?1), unlocked_at = CASE WHEN ?1 >= progress_target AND unlocked_at IS NULL THEN ?2 ELSE unlocked_at END WHERE code = 'HABIT_STREAK_7'"
        )
        .bind(streak)
        .bind(now)
        .execute(&mut *tx)
        .await
        .map_err(db_err)?;
    }

    tx.commit().await.map_err(db_err)?;

    let habits = list_habits(pool).await?;
    let habit = habits
        .into_iter()
        .find(|h| h.id == habit_id)
        .ok_or_else(|| DomainError::NotFound("Habit".into()))?;
    Ok((habit, get_profile(pool).await?))
}

pub async fn delete_habit(pool: &SqlitePool, habit_id: &str) -> Result<(), DomainError> {
    let now = Utc::now().timestamp_millis();
    sqlx::query("UPDATE habits SET deleted_at = ?1, updated_at = ?1 WHERE id = ?2")
        .bind(now)
        .bind(habit_id)
        .execute(pool)
        .await
        .map_err(db_err)?;
    Ok(())
}

// ============================================================================
// STICKY NOTES & MARKDOWN SCRATCHPAD
// ============================================================================

pub async fn list_notes(pool: &SqlitePool) -> Result<Vec<Note>, DomainError> {
    let rows = sqlx::query(
        "SELECT id, title, content_md, note_type, paper_style, tape_style, is_pinned_to_wallpaper, pos_x, pos_y, width, height, rotation_deg, monitor_id, created_at, updated_at
         FROM notes WHERE deleted_at IS NULL ORDER BY updated_at DESC"
    )
    .fetch_all(pool)
    .await
    .map_err(db_err)?;

    Ok(rows
        .into_iter()
        .map(|r| Note {
            id: r.get("id"),
            title: r.get("title"),
            content_md: r.get("content_md"),
            note_type: r.get("note_type"),
            paper_style: r.get("paper_style"),
            tape_style: r.get("tape_style"),
            is_pinned_to_wallpaper: r.get::<i64, _>("is_pinned_to_wallpaper") != 0,
            pos_x: r.get("pos_x"),
            pos_y: r.get("pos_y"),
            width: r.get("width"),
            height: r.get("height"),
            rotation_deg: r.get("rotation_deg"),
            monitor_id: r.get("monitor_id"),
            created_at: r.get("created_at"),
            updated_at: r.get("updated_at"),
        })
        .collect())
}

pub async fn upsert_note(
    pool: &SqlitePool,
    id: Option<String>,
    title: String,
    content_md: String,
    note_type: String,
    paper_style: String,
    is_pinned: bool,
    pos_x: Option<f64>,
    pos_y: Option<f64>,
    width: Option<f64>,
    height: Option<f64>,
    rotation_deg: Option<f64>,
) -> Result<Note, DomainError> {
    let now = Utc::now().timestamp_millis();
    let note_id = id.unwrap_or_else(|| Uuid::now_v7().to_string());
    let existing = sqlx::query("SELECT pos_x, pos_y, width, height, rotation_deg FROM notes WHERE id = ?1")
        .bind(&note_id)
        .fetch_optional(pool)
        .await
        .map_err(db_err)?;

    if let Some(row) = existing {
        let px = pos_x.unwrap_or_else(|| row.get("pos_x"));
        let py = pos_y.unwrap_or_else(|| row.get("pos_y"));
        let w = width.unwrap_or_else(|| row.get("width")).clamp(160.0, 720.0);
        let h = height.unwrap_or_else(|| row.get("height")).clamp(120.0, 640.0);
        let rot = rotation_deg.unwrap_or_else(|| row.get("rotation_deg"));
        sqlx::query(
            "UPDATE notes SET title = ?1, content_md = ?2, note_type = ?3, paper_style = ?4, is_pinned_to_wallpaper = ?5, pos_x = ?6, pos_y = ?7, width = ?8, height = ?9, rotation_deg = ?10, updated_at = ?11 WHERE id = ?12"
        )
        .bind(&title)
        .bind(&content_md)
        .bind(&note_type)
        .bind(&paper_style)
        .bind(if is_pinned { 1 } else { 0 })
        .bind(px)
        .bind(py)
        .bind(w)
        .bind(h)
        .bind(rot)
        .bind(now)
        .bind(&note_id)
        .execute(pool)
        .await
        .map_err(db_err)?;
    } else {
        let w = width.unwrap_or(250.0).clamp(160.0, 720.0);
        let h = height.unwrap_or(195.0).clamp(120.0, 640.0);
        sqlx::query(
            "INSERT INTO notes (id, title, content_md, note_type, paper_style, tape_style, is_pinned_to_wallpaper, pos_x, pos_y, width, height, rotation_deg, monitor_id, created_at, updated_at)
             VALUES (?1, ?2, ?3, ?4, ?5, 'washi_dots', ?6, ?7, ?8, ?9, ?10, ?11, 'primary', ?12, ?12)"
        )
        .bind(&note_id)
        .bind(&title)
        .bind(&content_md)
        .bind(&note_type)
        .bind(&paper_style)
        .bind(if is_pinned { 1 } else { 0 })
        .bind(pos_x.unwrap_or(140.0))
        .bind(pos_y.unwrap_or(160.0))
        .bind(w)
        .bind(h)
        .bind(rotation_deg.unwrap_or(-1.0))
        .bind(now)
        .execute(pool)
        .await
        .map_err(db_err)?;
    }

    let notes = list_notes(pool).await?;
    notes
        .into_iter()
        .find(|n| n.id == note_id)
        .ok_or_else(|| DomainError::NotFound("Note".into()))
}

pub async fn delete_note(pool: &SqlitePool, note_id: &str) -> Result<(), DomainError> {
    let now = Utc::now().timestamp_millis();
    sqlx::query("UPDATE notes SET deleted_at = ?1, updated_at = ?1 WHERE id = ?2")
        .bind(now)
        .bind(note_id)
        .execute(pool)
        .await
        .map_err(db_err)?;
    Ok(())
}

// ============================================================================
// WELLNESS, DAILY CHECK-IN & COUNTDOWNS
// ============================================================================

pub async fn get_today_checkin(pool: &SqlitePool) -> Result<DailyCheckin, DomainError> {
    let today = today_local_str();
    let row = sqlx::query(
        "SELECT id, checkin_date, morning_intention, evening_reflection, mood_code, energy_level, gratitude_json, created_at, updated_at
         FROM daily_checkins WHERE checkin_date = ?1"
    )
    .bind(&today)
    .fetch_optional(pool)
    .await
    .map_err(db_err)?;

    if let Some(r) = row {
        return Ok(DailyCheckin {
            id: r.get("id"),
            checkin_date: r.get("checkin_date"),
            morning_intention: r.get::<Option<String>, _>("morning_intention").unwrap_or_default(),
            evening_reflection: r.get::<Option<String>, _>("evening_reflection").unwrap_or_default(),
            mood_code: r.get("mood_code"),
            energy_level: r.get("energy_level"),
            gratitude_json: r.get::<Option<String>, _>("gratitude_json").unwrap_or_else(|| "[]".into()),
            created_at: r.get("created_at"),
            updated_at: r.get("updated_at"),
        });
    }

    let id = Uuid::now_v7().to_string();
    let now = Utc::now().timestamp_millis();
    sqlx::query(
        "INSERT INTO daily_checkins (id, checkin_date, morning_intention, evening_reflection, gratitude_json, created_at, updated_at)
         VALUES (?1, ?2, '', '', '[]', ?3, ?3)"
    )
    .bind(&id)
    .bind(&today)
    .bind(now)
    .execute(pool)
    .await
    .map_err(db_err)?;

    Ok(DailyCheckin {
        id,
        checkin_date: today,
        morning_intention: String::new(),
        evening_reflection: String::new(),
        mood_code: None,
        energy_level: None,
        gratitude_json: "[]".into(),
        created_at: now,
        updated_at: now,
    })
}

pub async fn save_today_checkin(
    pool: &SqlitePool,
    morning_intention: String,
    evening_reflection: String,
    mood_code: Option<String>,
    energy_level: Option<i64>,
    gratitude_json: String,
) -> Result<DailyCheckin, DomainError> {
    let cur = get_today_checkin(pool).await?;
    let now = Utc::now().timestamp_millis();
    sqlx::query(
        "UPDATE daily_checkins SET morning_intention = ?1, evening_reflection = ?2, mood_code = ?3, energy_level = ?4, gratitude_json = ?5, updated_at = ?6 WHERE id = ?7"
    )
    .bind(&morning_intention)
    .bind(&evening_reflection)
    .bind(&mood_code)
    .bind(energy_level)
    .bind(&gratitude_json)
    .bind(now)
    .bind(&cur.id)
    .execute(pool)
    .await
    .map_err(db_err)?;
    get_today_checkin(pool).await
}

pub async fn log_wellness(
    pool: &SqlitePool,
    log_type: &str,
    value_numeric: f64,
) -> Result<WellnessSummary, DomainError> {
    let now = Utc::now().timestamp_millis();
    sqlx::query(
        "INSERT INTO wellness_logs (id, log_type, value_numeric, recorded_at) VALUES (?1, ?2, ?3, ?4)"
    )
    .bind(Uuid::now_v7().to_string())
    .bind(log_type)
    .bind(value_numeric)
    .bind(now)
    .execute(pool)
    .await
    .map_err(db_err)?;

    let summary = get_wellness_summary(pool).await?;
    if log_type == "water" {
        sqlx::query(
            "UPDATE achievements SET progress_current = MAX(progress_current, ?1), unlocked_at = CASE WHEN ?1 >= progress_target AND unlocked_at IS NULL THEN ?2 ELSE unlocked_at END WHERE code = 'HYDRATED_HERO'"
        )
        .bind(summary.water_today_ml)
        .bind(now)
        .execute(pool)
        .await
        .map_err(db_err)?;
    }
    Ok(summary)
}

pub async fn get_wellness_summary(pool: &SqlitePool) -> Result<WellnessSummary, DomainError> {
    let start_of_day = Local::now()
        .date_naive()
        .and_hms_opt(0, 0, 0)
        .and_then(|ndt| Local.from_local_datetime(&ndt).single())
        .map(|dt| dt.timestamp_millis())
        .unwrap_or(0);

    let profile = get_profile(pool).await?;
    let water_today: f64 = sqlx::query_scalar(
        "SELECT COALESCE(SUM(value_numeric), 0.0) FROM wellness_logs WHERE log_type IN ('water', 'water_ml') AND recorded_at >= ?1"
    )
    .bind(start_of_day)
    .fetch_one(pool)
    .await
    .map_err(db_err)?;

    let eye_today: i64 = sqlx::query_scalar(
        "SELECT COUNT(*) FROM wellness_logs WHERE log_type = 'eye_care' AND recorded_at >= ?1"
    )
    .bind(start_of_day)
    .fetch_one(pool)
    .await
    .map_err(db_err)?;

    let stretch_today: i64 = sqlx::query_scalar(
        "SELECT COUNT(*) FROM wellness_logs WHERE log_type = 'stretch' AND recorded_at >= ?1"
    )
    .bind(start_of_day)
    .fetch_one(pool)
    .await
    .map_err(db_err)?;

    let breathing_sec: f64 = sqlx::query_scalar(
        "SELECT COALESCE(SUM(value_numeric), 0.0) FROM wellness_logs WHERE log_type = 'breathing' AND recorded_at >= ?1"
    )
    .bind(start_of_day)
    .fetch_one(pool)
    .await
    .map_err(db_err)?;

    Ok(WellnessSummary {
        water_today_ml: water_today.round() as i64,
        water_goal_ml: profile.daily_water_goal_ml,
        eye_care_today: eye_today,
        stretch_today,
        breathing_today_sec: breathing_sec.round() as i64,
    })
}

pub async fn list_countdowns(pool: &SqlitePool) -> Result<Vec<Countdown>, DomainError> {
    let rows = sqlx::query(
        "SELECT id, title, target_at, start_at, color_hex, icon_name, show_on_wallpaper, created_at, updated_at
         FROM countdowns WHERE deleted_at IS NULL ORDER BY target_at ASC"
    )
    .fetch_all(pool)
    .await
    .map_err(db_err)?;

    Ok(rows
        .into_iter()
        .map(|r| Countdown {
            id: r.get("id"),
            title: r.get("title"),
            target_at: r.get("target_at"),
            start_at: r.get("start_at"),
            color_hex: r.get("color_hex"),
            icon_name: r.get("icon_name"),
            show_on_wallpaper: r.get::<i64, _>("show_on_wallpaper") != 0,
            created_at: r.get("created_at"),
            updated_at: r.get("updated_at"),
        })
        .collect())
}

pub async fn create_countdown(
    pool: &SqlitePool,
    title: String,
    target_at: i64,
    color_hex: String,
    icon_name: String,
) -> Result<Countdown, DomainError> {
    let id = Uuid::now_v7().to_string();
    let now = Utc::now().timestamp_millis();
    sqlx::query(
        "INSERT INTO countdowns (id, title, target_at, start_at, color_hex, icon_name, show_on_wallpaper, created_at, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, 1, ?4, ?4)"
    )
    .bind(&id)
    .bind(title.trim())
    .bind(target_at)
    .bind(now)
    .bind(&color_hex)
    .bind(&icon_name)
    .execute(pool)
    .await
    .map_err(db_err)?;

    Ok(Countdown {
        id,
        title,
        target_at,
        start_at: now,
        color_hex,
        icon_name,
        show_on_wallpaper: true,
        created_at: now,
        updated_at: now,
    })
}

pub async fn delete_countdown(pool: &SqlitePool, id: &str) -> Result<(), DomainError> {
    let now = Utc::now().timestamp_millis();
    sqlx::query("UPDATE countdowns SET deleted_at = ?1, updated_at = ?1 WHERE id = ?2")
        .bind(now)
        .bind(id)
        .execute(pool)
        .await
        .map_err(db_err)?;
    Ok(())
}

// ============================================================================
// WORKSPACE PROFILES, WIDGETS, SOUND PRESETS & SETTINGS
// ============================================================================

pub async fn get_settings(pool: &SqlitePool) -> Result<AppSettings, DomainError> {
    let json_str: Option<String> =
        sqlx::query_scalar("SELECT value_json FROM app_settings WHERE key = 'app_settings'")
            .fetch_optional(pool)
            .await
            .map_err(db_err)?;

    match json_str {
        Some(s) => serde_json::from_str(&s).map_err(|e| DomainError::Internal(e.to_string())),
        None => Ok(AppSettings::default()),
    }
}

pub async fn save_settings(pool: &SqlitePool, settings: &AppSettings) -> Result<AppSettings, DomainError> {
    let now = Utc::now().timestamp_millis();
    let json_str = serde_json::to_string(settings).map_err(|e| DomainError::Internal(e.to_string()))?;
    sqlx::query(
        "INSERT INTO app_settings (key, value_json, updated_at) VALUES ('app_settings', ?1, ?2)
         ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at"
    )
    .bind(json_str)
    .bind(now)
    .execute(pool)
    .await
    .map_err(db_err)?;
    Ok(settings.clone())
}

pub async fn list_workspace_profiles(pool: &SqlitePool) -> Result<Vec<WorkspaceProfile>, DomainError> {
    let rows = sqlx::query(
        "SELECT id, name, icon_name, theme_id, weather_override, time_override, sound_preset_id, is_active,
                ui_skin_pack, accent_override_hex, preserve_layout_on_switch, pomodoro_gadget_skin, is_favorite, created_at, updated_at
         FROM workspace_profiles ORDER BY created_at ASC"
    )
    .fetch_all(pool)
    .await
    .map_err(db_err)?;

    Ok(rows
        .into_iter()
        .map(|r| WorkspaceProfile {
            id: r.get("id"),
            name: r.get("name"),
            icon_name: r.get("icon_name"),
            theme_id: r.get("theme_id"),
            weather_override: r.get::<Option<String>, _>("weather_override").unwrap_or_else(|| "theme_default".into()),
            time_override: r.get::<Option<String>, _>("time_override").unwrap_or_else(|| "auto".into()),
            sound_preset_id: r.get("sound_preset_id"),
            is_active: r.get::<i64, _>("is_active") != 0,
            ui_skin_pack: r.get::<Option<String>, _>("ui_skin_pack").unwrap_or_else(|| "retro-pop-stationery".into()),
            accent_override_hex: r.get("accent_override_hex"),
            preserve_layout_on_switch: r.get::<Option<i64>, _>("preserve_layout_on_switch").unwrap_or(0) != 0,
            pomodoro_gadget_skin: r.get::<Option<String>, _>("pomodoro_gadget_skin").unwrap_or_else(|| "fokus_fm".into()),
            is_favorite: r.get::<Option<i64>, _>("is_favorite").unwrap_or(0) != 0,
            created_at: r.get("created_at"),
            updated_at: r.get("updated_at"),
        })
        .collect())
}

pub async fn save_workspace_profile(
    pool: &SqlitePool,
    name: String,
    icon_name: String,
    theme_id: String,
    weather_override: String,
    time_override: String,
) -> Result<WorkspaceProfile, DomainError> {
    let id = Uuid::now_v7().to_string();
    let now = Utc::now().timestamp_millis();
    sqlx::query(
        "INSERT INTO workspace_profiles (id, name, icon_name, theme_id, weather_override, time_override, is_active, created_at, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, 0, ?7, ?7)"
    )
    .bind(&id)
    .bind(&name)
    .bind(&icon_name)
    .bind(&theme_id)
    .bind(&weather_override)
    .bind(&time_override)
    .bind(now)
    .execute(pool)
    .await
    .map_err(db_err)?;

    Ok(WorkspaceProfile {
        id,
        name,
        icon_name,
        theme_id,
        weather_override,
        time_override,
        sound_preset_id: None,
        is_active: false,
        ui_skin_pack: "retro-pop-stationery".into(),
        accent_override_hex: None,
        preserve_layout_on_switch: false,
        pomodoro_gadget_skin: "fokus_fm".into(),
        is_favorite: false,
        created_at: now,
        updated_at: now,
    })
}

pub async fn activate_workspace_profile(
    pool: &SqlitePool,
    profile_id: &str,
) -> Result<(WorkspaceProfile, AppSettings), DomainError> {
    let now = Utc::now().timestamp_millis();
    sqlx::query("UPDATE workspace_profiles SET is_active = 0")
        .execute(pool)
        .await
        .map_err(db_err)?;
    sqlx::query("UPDATE workspace_profiles SET is_active = 1, updated_at = ?1 WHERE id = ?2")
        .bind(now)
        .bind(profile_id)
        .execute(pool)
        .await
        .map_err(db_err)?;

    let profiles = list_workspace_profiles(pool).await?;
    let active = profiles
        .into_iter()
        .find(|p| p.id == profile_id)
        .ok_or_else(|| DomainError::NotFound("WorkspaceProfile".into()))?;

    let mut settings = get_settings(pool).await?;
    settings.wallpaper.theme_id = active.theme_id.clone();
    settings.wallpaper.weather_override = active.weather_override.clone();
    settings.wallpaper.time_override = active.time_override.clone();
    save_settings(pool, &settings).await?;

    Ok((active, settings))
}

pub async fn list_widgets(pool: &SqlitePool) -> Result<Vec<WidgetInstance>, DomainError> {
    let active_pid: Option<String> =
        sqlx::query_scalar("SELECT id FROM workspace_profiles WHERE is_active = 1 LIMIT 1")
            .fetch_optional(pool)
            .await
            .map_err(db_err)?;

    let rows = if let Some(pid) = active_pid {
        let count_for_pid: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM widget_instances WHERE profile_id = ?1")
            .bind(&pid)
            .fetch_one(pool)
            .await
            .map_err(db_err)?;
        if count_for_pid > 0 {
            sqlx::query(
                "SELECT id, profile_id, monitor_id, widget_type, pos_x, pos_y, width, height, z_index, opacity, is_locked, is_visible, config_json, updated_at
                 FROM widget_instances WHERE profile_id = ?1 ORDER BY z_index ASC"
            )
            .bind(pid)
            .fetch_all(pool)
            .await
            .map_err(db_err)?
        } else {
            sqlx::query(
                "SELECT id, profile_id, monitor_id, widget_type, pos_x, pos_y, width, height, z_index, opacity, is_locked, is_visible, config_json, updated_at
                 FROM widget_instances ORDER BY z_index ASC"
            )
            .fetch_all(pool)
            .await
            .map_err(db_err)?
        }
    } else {
        sqlx::query(
            "SELECT id, profile_id, monitor_id, widget_type, pos_x, pos_y, width, height, z_index, opacity, is_locked, is_visible, config_json, updated_at
             FROM widget_instances ORDER BY z_index ASC"
        )
        .fetch_all(pool)
        .await
        .map_err(db_err)?
    };

    Ok(rows
        .into_iter()
        .map(|r| WidgetInstance {
            id: r.get("id"),
            profile_id: r.get("profile_id"),
            monitor_id: r.get("monitor_id"),
            widget_type: r.get("widget_type"),
            pos_x: r.get("pos_x"),
            pos_y: r.get("pos_y"),
            width: r.get("width"),
            height: r.get("height"),
            z_index: r.get("z_index"),
            opacity: r.get("opacity"),
            is_locked: r.get::<i64, _>("is_locked") != 0,
            is_visible: r.get::<i64, _>("is_visible") != 0,
            config_json: r.get("config_json"),
            updated_at: r.get("updated_at"),
        })
        .collect())
}

pub async fn upsert_widget(pool: &SqlitePool, widget: WidgetInstance) -> Result<WidgetInstance, DomainError> {
    let now = Utc::now().timestamp_millis();
    sqlx::query(
        "INSERT INTO widget_instances (id, profile_id, monitor_id, widget_type, pos_x, pos_y, width, height, z_index, opacity, is_locked, is_visible, config_json, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14)
         ON CONFLICT(id) DO UPDATE SET pos_x = excluded.pos_x, pos_y = excluded.pos_y, width = excluded.width, height = excluded.height, z_index = excluded.z_index, opacity = excluded.opacity, is_locked = excluded.is_locked, is_visible = excluded.is_visible, config_json = excluded.config_json, updated_at = excluded.updated_at"
    )
    .bind(&widget.id)
    .bind(&widget.profile_id)
    .bind(&widget.monitor_id)
    .bind(&widget.widget_type)
    .bind(widget.pos_x)
    .bind(widget.pos_y)
    .bind(widget.width)
    .bind(widget.height)
    .bind(widget.z_index)
    .bind(widget.opacity)
    .bind(if widget.is_locked { 1 } else { 0 })
    .bind(if widget.is_visible { 1 } else { 0 })
    .bind(&widget.config_json)
    .bind(now)
    .execute(pool)
    .await
    .map_err(db_err)?;

    Ok(WidgetInstance {
        updated_at: now,
        ..widget
    })
}

pub async fn list_sound_presets(pool: &SqlitePool) -> Result<Vec<SoundscapePreset>, DomainError> {
    let rows = sqlx::query(
        "SELECT id, name, is_builtin, master_volume, tracks_json, created_at, updated_at FROM soundscape_presets ORDER BY is_builtin DESC, created_at ASC"
    )
    .fetch_all(pool)
    .await
    .map_err(db_err)?;

    Ok(rows
        .into_iter()
        .map(|r| {
            let tjson: String = r.get("tracks_json");
            let tracks: Vec<SoundTrackConfig> = serde_json::from_str(&tjson).unwrap_or_default();
            SoundscapePreset {
                id: r.get("id"),
                name: r.get("name"),
                is_builtin: r.get::<i64, _>("is_builtin") != 0,
                master_volume: r.get("master_volume"),
                tracks,
                created_at: r.get("created_at"),
                updated_at: r.get("updated_at"),
            }
        })
        .collect())
}

pub async fn save_sound_preset(
    pool: &SqlitePool,
    name: String,
    master_volume: f64,
    tracks: Vec<SoundTrackConfig>,
) -> Result<SoundscapePreset, DomainError> {
    let id = Uuid::now_v7().to_string();
    let now = Utc::now().timestamp_millis();
    let tracks_json = serde_json::to_string(&tracks).map_err(|e| DomainError::Internal(e.to_string()))?;
    sqlx::query(
        "INSERT INTO soundscape_presets (id, name, is_builtin, master_volume, tracks_json, created_at, updated_at)
         VALUES (?1, ?2, 0, ?3, ?4, ?5, ?5)"
    )
    .bind(&id)
    .bind(&name)
    .bind(master_volume)
    .bind(tracks_json)
    .bind(now)
    .execute(pool)
    .await
    .map_err(db_err)?;

    Ok(SoundscapePreset {
        id,
        name,
        is_builtin: false,
        master_volume,
        tracks,
        created_at: now,
        updated_at: now,
    })
}

// ============================================================================
// DISTRACTION RULES, ACTIVITY TRACKER, CUSTOM THEMES & FTS5 SEARCH
// ============================================================================

pub async fn list_distraction_rules(pool: &SqlitePool) -> Result<Vec<DistractionRule>, DomainError> {
    let rows = sqlx::query(
        "SELECT id, match_type, pattern, category, nudge_mode, grace_period_sec, is_enabled FROM distraction_rules ORDER BY pattern ASC"
    )
    .fetch_all(pool)
    .await
    .map_err(db_err)?;

    Ok(rows
        .into_iter()
        .map(|r| DistractionRule {
            id: r.get("id"),
            match_type: r.get("match_type"),
            pattern: r.get("pattern"),
            category: r.get("category"),
            nudge_mode: r.get("nudge_mode"),
            grace_period_sec: r.get("grace_period_sec"),
            is_enabled: r.get::<i64, _>("is_enabled") != 0,
        })
        .collect())
}

pub async fn save_distraction_rule(pool: &SqlitePool, rule: DistractionRule) -> Result<DistractionRule, DomainError> {
    let id = if rule.id.is_empty() {
        Uuid::now_v7().to_string()
    } else {
        rule.id.clone()
    };
    sqlx::query(
        "INSERT INTO distraction_rules (id, match_type, pattern, category, nudge_mode, grace_period_sec, is_enabled)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)
         ON CONFLICT(id) DO UPDATE SET match_type = excluded.match_type, pattern = excluded.pattern, category = excluded.category, nudge_mode = excluded.nudge_mode, grace_period_sec = excluded.grace_period_sec, is_enabled = excluded.is_enabled"
    )
    .bind(&id)
    .bind(&rule.match_type)
    .bind(&rule.pattern)
    .bind(&rule.category)
    .bind(&rule.nudge_mode)
    .bind(rule.grace_period_sec)
    .bind(if rule.is_enabled { 1 } else { 0 })
    .execute(pool)
    .await
    .map_err(db_err)?;

    Ok(DistractionRule { id, ..rule })
}

pub async fn delete_distraction_rule(pool: &SqlitePool, id: &str) -> Result<(), DomainError> {
    sqlx::query("DELETE FROM distraction_rules WHERE id = ?1")
        .bind(id)
        .execute(pool)
        .await
        .map_err(db_err)?;
    Ok(())
}

pub async fn record_activity_batch(
    pool: &SqlitePool,
    hour_bucket_utc: i64,
    entries: &[(String, String, i64)],
) -> Result<(), DomainError> {
    for (app_name, category, secs) in entries {
        if *secs <= 0 {
            continue;
        }
        sqlx::query(
            "INSERT INTO app_activity_hourly (id, hour_bucket_utc, app_name, category, active_seconds)
             VALUES (?1, ?2, ?3, ?4, ?5)
             ON CONFLICT(hour_bucket_utc, app_name) DO UPDATE SET active_seconds = active_seconds + excluded.active_seconds"
        )
        .bind(Uuid::now_v7().to_string())
        .bind(hour_bucket_utc)
        .bind(app_name)
        .bind(category)
        .bind(*secs)
        .execute(pool)
        .await
        .map_err(db_err)?;
    }
    Ok(())
}

pub async fn list_recent_activity(pool: &SqlitePool) -> Result<Vec<AppActivityHourly>, DomainError> {
    let rows = sqlx::query(
        "SELECT id, hour_bucket_utc, app_name, category, active_seconds FROM app_activity_hourly ORDER BY hour_bucket_utc DESC, active_seconds DESC LIMIT 100"
    )
    .fetch_all(pool)
    .await
    .map_err(db_err)?;

    Ok(rows
        .into_iter()
        .map(|r| AppActivityHourly {
            id: r.get("id"),
            hour_bucket_utc: r.get("hour_bucket_utc"),
            app_name: r.get("app_name"),
            category: r.get("category"),
            active_seconds: r.get("active_seconds"),
        })
        .collect())
}

pub async fn purge_activity_history(pool: &SqlitePool) -> Result<(), DomainError> {
    sqlx::query("DELETE FROM app_activity_hourly")
        .execute(pool)
        .await
        .map_err(db_err)?;
    Ok(())
}

pub async fn list_custom_themes(pool: &SqlitePool) -> Result<Vec<ThemeManifest>, DomainError> {
    let rows = sqlx::query("SELECT manifest_json FROM custom_themes ORDER BY installed_at DESC")
        .fetch_all(pool)
        .await
        .map_err(db_err)?;

    Ok(rows
        .into_iter()
        .filter_map(|r| serde_json::from_str::<ThemeManifest>(r.get::<&str, _>("manifest_json")).ok())
        .collect())
}

pub async fn save_custom_theme(pool: &SqlitePool, manifest: &ThemeManifest) -> Result<(), DomainError> {
    let now = Utc::now().timestamp_millis();
    let json = serde_json::to_string(manifest).map_err(|e| DomainError::Internal(e.to_string()))?;
    sqlx::query(
        "INSERT INTO custom_themes (id, manifest_json, installed_at) VALUES (?1, ?2, ?3)
         ON CONFLICT(id) DO UPDATE SET manifest_json = excluded.manifest_json, installed_at = excluded.installed_at"
    )
    .bind(&manifest.id)
    .bind(json)
    .bind(now)
    .execute(pool)
    .await
    .map_err(db_err)?;
    Ok(())
}

/// FTS5 Global Search across Tasks and Notes using bm25() and snippet().
pub async fn global_search(pool: &SqlitePool, query: &str, limit: i64) -> Result<Vec<SearchResult>, DomainError> {
    let tokens: Vec<String> = query
        .split_whitespace()
        .map(|t| {
            let clean: String = t.chars().filter(|c| c.is_alphanumeric() || *c == '_' || *c == '-').collect();
            clean
        })
        .filter(|s| !s.is_empty())
        .collect();

    if tokens.is_empty() {
        return Ok(vec![]);
    }

    let fts_query = tokens
        .into_iter()
        .map(|t| format!("\"{}\"*", t))
        .collect::<Vec<_>>()
        .join(" AND ");

    let rows = sqlx::query(
        "SELECT entity_type, entity_id, title, snippet(global_search_fts, 3, '[', ']', '...', 12) as snippet, bm25(global_search_fts) as rank
         FROM global_search_fts
         WHERE global_search_fts MATCH ?1
         ORDER BY rank ASC
         LIMIT ?2"
    )
    .bind(&fts_query)
    .bind(limit.clamp(1, 50))
    .fetch_all(pool)
    .await
    .map_err(db_err)?;

    Ok(rows
        .into_iter()
        .map(|r| SearchResult {
            entity_type: r.get("entity_type"),
            entity_id: r.get("entity_id"),
            title: r.get("title"),
            snippet: r.get::<Option<String>, _>("snippet").unwrap_or_default(),
            rank: r.get("rank"),
        })
        .collect())
}

// ============================================================================
// DEEP WORK ANALYTICS & CONTRIBUTION HEATMAP
// ============================================================================

pub async fn get_analytics_summary(pool: &SqlitePool) -> Result<AnalyticsSummary, DomainError> {
    let now = Utc::now();
    let cutoff_7d = (now - Duration::days(7)).timestamp_millis();
    let cutoff_30d = (now - Duration::days(30)).timestamp_millis();
    let cutoff_heatmap = (now - Duration::days(180)).timestamp_millis();

    let mins_7d: i64 = sqlx::query_scalar(
        "SELECT COALESCE(SUM(actual_duration_sec) / 60, 0) FROM focus_sessions WHERE status = 'completed' AND started_at >= ?1"
    )
    .bind(cutoff_7d)
    .fetch_one(pool)
    .await
    .map_err(db_err)?;

    let mins_30d: i64 = sqlx::query_scalar(
        "SELECT COALESCE(SUM(actual_duration_sec) / 60, 0) FROM focus_sessions WHERE status = 'completed' AND started_at >= ?1"
    )
    .bind(cutoff_30d)
    .fetch_one(pool)
    .await
    .map_err(db_err)?;

    let total_sessions: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM focus_sessions WHERE status = 'completed'")
        .fetch_one(pool)
        .await
        .map_err(db_err)?;

    let avg_mins: i64 = sqlx::query_scalar(
        "SELECT COALESCE(AVG(actual_duration_sec) / 60, 0) FROM focus_sessions WHERE status = 'completed'"
    )
    .fetch_one(pool)
    .await
    .map_err(db_err)?;

    let tasks_7d: i64 = sqlx::query_scalar(
        "SELECT COUNT(*) FROM tasks WHERE status = 'done' AND completed_at >= ?1 AND deleted_at IS NULL"
    )
    .bind(cutoff_7d)
    .fetch_one(pool)
    .await
    .map_err(db_err)?;

    let session_rows = sqlx::query(
        "SELECT started_at, actual_duration_sec, project_id FROM focus_sessions WHERE status = 'completed' AND started_at >= ?1"
    )
    .bind(cutoff_heatmap)
    .fetch_all(pool)
    .await
    .map_err(db_err)?;

    let task_rows = sqlx::query(
        "SELECT completed_at FROM tasks WHERE status = 'done' AND completed_at >= ?1 AND deleted_at IS NULL"
    )
    .bind(cutoff_heatmap)
    .fetch_all(pool)
    .await
    .map_err(db_err)?;

    let mut day_mins: HashMap<String, i64> = HashMap::new();
    let mut day_tasks: HashMap<String, i64> = HashMap::new();
    let mut hour_mins: HashMap<i64, i64> = HashMap::new();
    let mut proj_mins: HashMap<Option<String>, i64> = HashMap::new();

    for sr in session_rows {
        let started: i64 = sr.get("started_at");
        let dur_m = sr.get::<i64, _>("actual_duration_sec") / 60;
        let pid: Option<String> = sr.get("project_id");
        if let Some(dt) = chrono::DateTime::from_timestamp_millis(started) {
            let local = dt.with_timezone(&Local);
            let date_key = local.format("%Y-%m-%d").to_string();
            *day_mins.entry(date_key).or_default() += dur_m.max(1);
            let h = local.format("%H").to_string().parse::<i64>().unwrap_or(0);
            *hour_mins.entry(h).or_default() += dur_m.max(1);
        }
        *proj_mins.entry(pid).or_default() += dur_m.max(1);
    }

    for tr in task_rows {
        if let Some(comp) = tr.get::<Option<i64>, _>("completed_at") {
            if let Some(dt) = chrono::DateTime::from_timestamp_millis(comp) {
                let date_key = dt.with_timezone(&Local).format("%Y-%m-%d").to_string();
                *day_tasks.entry(date_key).or_default() += 1;
            }
        }
    }

    let today = Local::now().date_naive();
    let mut heatmap = Vec::with_capacity(140);
    for offset in (0..140).rev() {
        let d = today - Duration::days(offset);
        let key = d.format("%Y-%m-%d").to_string();
        let m = *day_mins.get(&key).unwrap_or(&0);
        let t = *day_tasks.get(&key).unwrap_or(&0);
        let lvl = if m == 0 && t == 0 {
            0
        } else if m < 25 {
            1
        } else if m < 60 {
            2
        } else if m < 120 {
            3
        } else {
            4
        };
        heatmap.push(HeatmapDay {
            date: key,
            focus_minutes: m,
            tasks_completed: t,
            level: lvl,
        });
    }

    // Focus streak days ending today or yesterday
    let mut streak = 0_i64;
    for offset in 0..140 {
        let d = today - Duration::days(offset);
        let key = d.format("%Y-%m-%d").to_string();
        if *day_mins.get(&key).unwrap_or(&0) > 0 || *day_tasks.get(&key).unwrap_or(&0) > 0 {
            streak += 1;
        } else if offset > 0 {
            break;
        }
    }

    let projects = list_projects(pool).await?;
    let mut by_project: Vec<ProjectTimeSlice> = proj_mins
        .into_iter()
        .map(|(pid, minutes)| {
            if let Some(ref p_id) = pid {
                if let Some(p) = projects.iter().find(|pr| &pr.id == p_id) {
                    return ProjectTimeSlice {
                        project_id: pid,
                        project_name: p.name.clone(),
                        color_hex: p.color_hex.clone(),
                        minutes,
                    };
                }
            }
            ProjectTimeSlice {
                project_id: None,
                project_name: "General Focus".into(),
                color_hex: "#A5D8FF".into(),
                minutes,
            }
        })
        .collect();
    by_project.sort_by(|a, b| b.minutes.cmp(&a.minutes));

    let by_hour: Vec<HourSlice> = (0..24)
        .map(|h| HourSlice {
            hour: h,
            minutes: *hour_mins.get(&h).unwrap_or(&0),
        })
        .collect();

    Ok(AnalyticsSummary {
        total_focus_minutes_7d: mins_7d,
        total_focus_minutes_30d: mins_30d,
        total_sessions_completed: total_sessions,
        tasks_completed_7d: tasks_7d,
        avg_session_minutes: avg_mins,
        current_focus_streak_days: streak,
        heatmap,
        by_project,
        by_hour,
    })
}

use std::path::{Path, PathBuf};
use std::str::FromStr;

use chrono::{Duration, Utc};
use mochi_core::{AppSettings, DomainError, SoundTrackConfig};
use sqlx::sqlite::{SqliteConnectOptions, SqliteJournalMode, SqlitePoolOptions, SqliteSynchronous};
use sqlx::{Row, SqlitePool};
use tracing::{info, warn};
use uuid::Uuid;

#[derive(Clone)]
pub struct MochiDb {
    pub pool: SqlitePool,
    pub db_path: Option<PathBuf>,
}

impl MochiDb {
    pub fn default_data_dir() -> PathBuf {
        let base = dirs::data_local_dir()
            .or_else(dirs::data_dir)
            .unwrap_or_else(|| PathBuf::from("."));
        base.join("SupernovaLabs").join("NovaWalldesk")
    }

    pub async fn connect_default() -> Result<Self, DomainError> {
        let dir = Self::default_data_dir();
        std::fs::create_dir_all(&dir).map_err(|e| DomainError::Io(e.to_string()))?;
        std::fs::create_dir_all(dir.join("user_photos")).map_err(|e| DomainError::Io(e.to_string()))?;
        std::fs::create_dir_all(dir.join("app_icons")).map_err(|e| DomainError::Io(e.to_string()))?;
        std::fs::create_dir_all(dir.join("pets")).map_err(|e| DomainError::Io(e.to_string()))?;
        std::fs::create_dir_all(dir.join("backups")).map_err(|e| DomainError::Io(e.to_string()))?;

        let db_path = dir.join("novawalldesk.db");
        if !db_path.exists() {
            if let Some(roaming) = dirs::data_dir() {
                let legacy_db = roaming.join("MochiDesk").join("mochidesk.db");
                if legacy_db.exists() {
                    let _ = std::fs::copy(&legacy_db, &db_path);
                    info!(from = %legacy_db.display(), to = %db_path.display(), "Migrated legacy MochiDesk database to NovaWalldesk");
                }
            }
        }
        Self::connect_file(&db_path).await
    }

    pub async fn connect_file(path: &Path) -> Result<Self, DomainError> {
        if let Some(parent) = path.parent() {
            std::fs::create_dir_all(parent).map_err(|e| DomainError::Io(e.to_string()))?;
        }
        let opts = SqliteConnectOptions::new()
            .filename(path)
            .create_if_missing(true)
            .journal_mode(SqliteJournalMode::Wal)
            .synchronous(SqliteSynchronous::Normal)
            .foreign_keys(true)
            .busy_timeout(std::time::Duration::from_millis(5000));

        let pool = SqlitePoolOptions::new()
            .max_connections(8)
            .connect_with(opts)
            .await
            .map_err(|e| DomainError::Database(e.to_string()))?;

        Self::apply_pragmas(&pool).await?;
        Self::run_migrations(&pool).await?;
        Self::run_integrity_check(&pool).await?;
        Self::seed_if_empty(&pool).await?;
        Self::seed_v2_if_needed(&pool).await?;
        Self::seed_v3_if_needed(&pool).await?;
        Self::seed_v4_if_needed(&pool).await?;

        info!(path = %path.display(), "MochiDb connected and migrated (WAL mode)");
        Ok(Self {
            pool,
            db_path: Some(path.to_path_buf()),
        })
    }

    pub async fn connect_in_memory() -> Result<Self, DomainError> {
        let opts = SqliteConnectOptions::from_str("sqlite::memory:")
            .map_err(|e| DomainError::Database(e.to_string()))?
            .foreign_keys(true);

        let pool = SqlitePoolOptions::new()
            .max_connections(1)
            .connect_with(opts)
            .await
            .map_err(|e| DomainError::Database(e.to_string()))?;

        Self::run_migrations(&pool).await?;
        Self::seed_if_empty(&pool).await?;
        Self::seed_v2_if_needed(&pool).await?;
        Self::seed_v3_if_needed(&pool).await?;
        Self::seed_v4_if_needed(&pool).await?;

        Ok(Self {
            pool,
            db_path: None,
        })
    }

    async fn apply_pragmas(pool: &SqlitePool) -> Result<(), DomainError> {
        for stmt in [
            "PRAGMA temp_store = MEMORY;",
            "PRAGMA cache_size = -16000;",
            "PRAGMA mmap_size = 134217728;",
            "PRAGMA auto_vacuum = INCREMENTAL;",
        ] {
            sqlx::query(stmt)
                .execute(pool)
                .await
                .map_err(|e| DomainError::Database(e.to_string()))?;
        }
        Ok(())
    }

    async fn run_migrations(pool: &SqlitePool) -> Result<(), DomainError> {
        // Includes 0001..0007 (v7.0 pegboard catalog, 3D desk props & drag physics prefs)
        let migrator = sqlx::migrate!("./migrations");
        match migrator.run(pool).await {
            Ok(()) => Ok(()),
            Err(sqlx::migrate::MigrateError::VersionMismatch(ver)) => {
                warn!(
                    version = ver,
                    "SQLx migration checksum mismatch detected (likely CRLF/LF line-ending difference); reconciling _sqlx_migrations checksums safely"
                );
                for m in migrator.iter() {
                    sqlx::query("UPDATE _sqlx_migrations SET checksum = ?1 WHERE version = ?2")
                        .bind(m.checksum.as_ref())
                        .bind(m.version)
                        .execute(pool)
                        .await
                        .map_err(|e| {
                            DomainError::Database(format!(
                                "Failed to reconcile migration checksum for version {}: {e}",
                                m.version
                            ))
                        })?;
                }
                migrator.run(pool).await.map_err(|e| {
                    DomainError::Database(format!(
                        "Migration failed after checksum reconciliation: {e}"
                    ))
                })
            }
            Err(e) => Err(DomainError::Database(format!("Migration failed: {e}"))),
        }
    }

    pub async fn run_integrity_check(pool: &SqlitePool) -> Result<(), DomainError> {
        let row = sqlx::query("PRAGMA quick_check;")
            .fetch_one(pool)
            .await
            .map_err(|e| DomainError::Database(e.to_string()))?;
        let status: String = row.try_get(0).unwrap_or_else(|_| "unknown".into());
        if status != "ok" {
            return Err(DomainError::Database(format!("SQLite integrity check failed: {status}")));
        }
        Ok(())
    }

    pub async fn create_online_snapshot(&self, dest: &Path) -> Result<(), DomainError> {
        if let Some(parent) = dest.parent() {
            std::fs::create_dir_all(parent).map_err(|e| DomainError::Io(e.to_string()))?;
        }
        if dest.exists() {
            std::fs::remove_file(dest).map_err(|e| DomainError::Io(e.to_string()))?;
        }
        let escaped = dest.to_string_lossy().replace('\'', "''");
        let sql = format!("VACUUM INTO '{}';", escaped);
        sqlx::query(&sql)
            .execute(&self.pool)
            .await
            .map_err(|e| DomainError::Database(e.to_string()))?;
        Ok(())
    }

    pub async fn create_rolling_backup_if_needed(&self) -> Result<(), DomainError> {
        let Some(db_path) = &self.db_path else { return Ok(()) };
        let Some(parent) = db_path.parent() else { return Ok(()) };
        let backup_dir = parent.join("backups");
        std::fs::create_dir_all(&backup_dir).map_err(|e| DomainError::Io(e.to_string()))?;
        let today = chrono::Local::now().format("%Y-%m-%d").to_string();
        let target = backup_dir.join(format!("novawalldesk-{today}.db"));
        if !target.exists() {
            self.create_online_snapshot(&target).await?;
            // Keep at most 7 daily backups
            if let Ok(entries) = std::fs::read_dir(&backup_dir) {
                let mut files: Vec<PathBuf> = entries
                    .filter_map(|e| e.ok().map(|x| x.path()))
                    .filter(|p| p.extension().and_then(|s| s.to_str()) == Some("db"))
                    .collect();
                files.sort();
                while files.len() > 7 {
                    let oldest = files.remove(0);
                    let _ = std::fs::remove_file(oldest);
                }
            }
        }
        if let Ok(meta) = std::fs::metadata(&target) {
            let now = Utc::now().timestamp_millis();
            let _ = sqlx::query(
                "UPDATE user_profile SET last_auto_backup_at = ?1, last_auto_backup_size_bytes = ?2",
            )
            .bind(now)
            .bind(meta.len() as i64)
            .execute(&self.pool)
            .await;
        }
        Ok(())
    }

    async fn seed_if_empty(pool: &SqlitePool) -> Result<(), DomainError> {
        let count: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM user_profile")
            .fetch_one(pool)
            .await
            .map_err(|e| DomainError::Database(e.to_string()))?;

        if count > 0 {
            return Ok(());
        }

        let now = Utc::now().timestamp_millis();
        let mut tx = pool.begin().await.map_err(|e| DomainError::Database(e.to_string()))?;

        // 1. User profile
        let profile_id = Uuid::now_v7().to_string();
        sqlx::query(
            "INSERT INTO user_profile (id, display_name, active_companion_id, focus_coins, total_xp, level, daily_focus_goal_minutes, daily_water_goal_ml, workday_start_hour, workday_end_hour, created_at, updated_at)
             VALUES (?1, 'Mochi Friend', 'mochi_cat', 250, 40, 1, 120, 2000, 9, 18, ?2, ?2)"
        )
        .bind(&profile_id)
        .bind(now)
        .execute(&mut *tx)
        .await
        .map_err(|e| DomainError::Database(e.to_string()))?;

        // 2. Starter inventory
        for (key, cat, equipped, slot) in [
            ("companion_mochi_cat", "companion", 1, Some("companion")),
            ("companion_shiba_inu", "companion", 0, None),
            ("acc_round_glasses", "accessory", 1, Some("face")),
            ("plant_monstera", "plant", 1, Some("desk_left")),
        ] {
            sqlx::query(
                "INSERT INTO companion_inventory (id, item_key, item_category, is_equipped, equipped_slot, unlocked_at)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6)"
            )
            .bind(Uuid::now_v7().to_string())
            .bind(key)
            .bind(cat)
            .bind(equipped)
            .bind(slot)
            .bind(now)
            .execute(&mut *tx)
            .await
            .map_err(|e| DomainError::Database(e.to_string()))?;
        }

        // 3. Achievements
        for (code, target) in [
            ("FIRST_POMO", 1_i64),
            ("FOCUS_10_HOURS", 600_i64),
            ("TASK_MASTER_10", 10_i64),
            ("HABIT_STREAK_7", 7_i64),
            ("HYDRATED_HERO", 2000_i64),
            ("COZY_COLLECTOR", 5_i64),
        ] {
            sqlx::query(
                "INSERT INTO achievements (id, code, progress_current, progress_target, unlocked_at)
                 VALUES (?1, ?2, 0, ?3, NULL)"
            )
            .bind(Uuid::now_v7().to_string())
            .bind(code)
            .bind(target)
            .execute(&mut *tx)
            .await
            .map_err(|e| DomainError::Database(e.to_string()))?;
        }

        // 4. Projects
        let proj_work = Uuid::now_v7().to_string();
        let proj_study = Uuid::now_v7().to_string();
        let proj_life = Uuid::now_v7().to_string();
        for (pid, name, desc, color, icon, order) in [
            (&proj_work, "Deep Work", "Core engineering & creative deliverables", "#FF7B9C", "laptop", 1.0),
            (&proj_study, "Learning & Research", "Reading, notes, and skill craft", "#74C69D", "book-open", 2.0),
            (&proj_life, "Cozy Life", "Personal errands & wellness", "#FFB703", "sparkles", 3.0),
        ] {
            sqlx::query(
                "INSERT INTO projects (id, name, description, color_hex, icon_name, sort_order, is_archived, created_at, updated_at)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6, 0, ?7, ?7)"
            )
            .bind(pid)
            .bind(name)
            .bind(desc)
            .bind(color)
            .bind(icon)
            .bind(order)
            .bind(now)
            .execute(&mut *tx)
            .await
            .map_err(|e| DomainError::Database(e.to_string()))?;
        }

        // 5. Starter Tasks / Quests
        let starter_tasks = [
            (&proj_work, "Review daily priorities & start a 25m Pomodoro", "todo", 1, "main", 1, 1.0),
            (&proj_work, "Finish feature spec & push clean commits", "in_progress", 2, "main", 2, 2.0),
            (&proj_study, "Read 20 pages of technical book", "todo", 3, "daily", 1, 3.0),
            (&proj_life, "Drink 2L water & stretch shoulders", "todo", 3, "daily", 1, 4.0),
        ];
        for (pid, title, status, prio, qtype, est, order) in starter_tasks {
            sqlx::query(
                "INSERT INTO tasks (id, project_id, title, description_md, status, priority, quest_type, estimated_pomodoros, completed_pomodoros, due_at, sort_order, created_at, updated_at)
                 VALUES (?1, ?2, ?3, '', ?4, ?5, ?6, ?7, 0, ?8, ?9, ?10, ?10)"
            )
            .bind(Uuid::now_v7().to_string())
            .bind(pid)
            .bind(title)
            .bind(status)
            .bind(prio)
            .bind(qtype)
            .bind(est)
            .bind(now + Duration::hours(6).num_milliseconds())
            .bind(order)
            .bind(now)
            .execute(&mut *tx)
            .await
            .map_err(|e| DomainError::Database(e.to_string()))?;
        }

        // 6. Starter Habits linked to Living Garden plant slots
        for (title, icon, color, htype, target, unit, slot) in [
            ("Morning Deep Focus", "sparkles", "#FF9EBB", "boolean", 1.0, "session", Some("slot_left")),
            ("Drink Water", "droplets", "#74C0FC", "numeric", 8.0, "glasses", Some("slot_center")),
            ("Read & Reflect", "book", "#8CE99A", "numeric", 20.0, "mins", Some("slot_right")),
        ] {
            sqlx::query(
                "INSERT INTO habits (id, title, icon_name, color_hex, habit_type, target_value, unit_label, frequency_days, linked_plant_slot, current_streak, best_streak, freeze_tokens, is_archived, created_at, updated_at)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, '1,2,3,4,5,6,7', ?8, 1, 1, 2, 0, ?9, ?9)"
            )
            .bind(Uuid::now_v7().to_string())
            .bind(title)
            .bind(icon)
            .bind(color)
            .bind(htype)
            .bind(target)
            .bind(unit)
            .bind(slot)
            .bind(now)
            .execute(&mut *tx)
            .await
            .map_err(|e| DomainError::Database(e.to_string()))?;
        }

        // 7. Starter Sticky Note (clean single note below App Hub)
        for (title, content, paper, tape, x, y, rot) in [
            ("Selamat Datang di NovaWalldesk", "- Klik **Edit Layout** untuk geser & perbesar/perkecil semua kartu\n- Gunakan **Folder Aplikasi** untuk kemas game, multimedia & tools desktop\n- Klik companion hewan untuk penyemangat!", "pastel_yellow", "washi_dots", 320.0, 436.0, -1.0),
        ] {
            sqlx::query(
                "INSERT INTO notes (id, title, content_md, note_type, paper_style, tape_style, is_pinned_to_wallpaper, pos_x, pos_y, width, height, rotation_deg, monitor_id, created_at, updated_at)
                 VALUES (?1, ?2, ?3, 'sticky', ?4, ?5, 1, ?6, ?7, 268.0, 172.0, ?8, 'primary', ?9, ?9)"
            )
            .bind(Uuid::now_v7().to_string())
            .bind(title)
            .bind(content)
            .bind(paper)
            .bind(tape)
            .bind(x)
            .bind(y)
            .bind(rot)
            .bind(now)
            .execute(&mut *tx)
            .await
            .map_err(|e| DomainError::Database(e.to_string()))?;
        }

        // 8. Starter Countdown
        sqlx::query(
            "INSERT INTO countdowns (id, title, target_at, start_at, color_hex, icon_name, show_on_wallpaper, created_at, updated_at)
             VALUES (?1, 'Project Milestone Launch', ?2, ?3, '#FFB703', 'rocket', 1, ?3, ?3)"
        )
        .bind(Uuid::now_v7().to_string())
        .bind(now + Duration::days(14).num_milliseconds())
        .bind(now)
        .execute(&mut *tx)
        .await
        .map_err(|e| DomainError::Database(e.to_string()))?;

        // 9. Soundscape Presets
        let preset_cafe = Uuid::now_v7().to_string();
        let preset_coding = Uuid::now_v7().to_string();
        let preset_zen = Uuid::now_v7().to_string();
        let preset_onsen = Uuid::now_v7().to_string();

        let presets = [
            (&preset_cafe, "Cozy Rainy Cafe", 0.72, vec![
                SoundTrackConfig { track_id: "rain_glass".into(), vol: 0.55, pan: -0.2, lowpass: false },
                SoundTrackConfig { track_id: "cafe_murmur".into(), vol: 0.35, pan: 0.2, lowpass: true },
                SoundTrackConfig { track_id: "cat_purr".into(), vol: 0.28, pan: 0.0, lowpass: false },
            ]),
            (&preset_coding, "Deep Coding Focus", 0.70, vec![
                SoundTrackConfig { track_id: "brown_noise".into(), vol: 0.45, pan: 0.0, lowpass: true },
                SoundTrackConfig { track_id: "rain_roof".into(), vol: 0.40, pan: -0.15, lowpass: false },
                SoundTrackConfig { track_id: "binaural_beta".into(), vol: 0.22, pan: 0.0, lowpass: false },
            ]),
            (&preset_zen, "Matcha Forest Zen", 0.68, vec![
                SoundTrackConfig { track_id: "forest_wind".into(), vol: 0.45, pan: -0.25, lowpass: false },
                SoundTrackConfig { track_id: "flowing_river".into(), vol: 0.48, pan: 0.25, lowpass: false },
                SoundTrackConfig { track_id: "binaural_alpha".into(), vol: 0.20, pan: 0.0, lowpass: false },
            ]),
            (&preset_onsen, "Midnight Hearth", 0.65, vec![
                SoundTrackConfig { track_id: "fireplace".into(), vol: 0.55, pan: -0.1, lowpass: false },
                SoundTrackConfig { track_id: "night_crickets".into(), vol: 0.30, pan: 0.3, lowpass: true },
            ]),
        ];

        for (id, name, master, tracks) in presets {
            let tracks_json = serde_json::to_string(&tracks).unwrap_or_else(|_| "[]".into());
            sqlx::query(
                "INSERT INTO soundscape_presets (id, name, is_builtin, master_volume, tracks_json, created_at, updated_at)
                 VALUES (?1, ?2, 1, ?3, ?4, ?5, ?5)"
            )
            .bind(id)
            .bind(name)
            .bind(master)
            .bind(tracks_json)
            .bind(now)
            .execute(&mut *tx)
            .await
            .map_err(|e| DomainError::Database(e.to_string()))?;
        }

        // 10. Workspace Profiles & Default Wallpaper Widgets
        let prof_cozy = Uuid::now_v7().to_string();
        let prof_coding = Uuid::now_v7().to_string();
        let prof_chill = Uuid::now_v7().to_string();

        for (pid, name, icon, theme, weather, time_ov, snd, active) in [
            (&prof_cozy, "Cozy Cafe Desk", "coffee", "mochi_cat_cafe", "theme_default", "auto", Some(preset_cafe.as_str()), 1),
            (&prof_coding, "Deep Coding Lo-Fi", "code", "rainy_pixel_lofi", "rain", "night", Some(preset_coding.as_str()), 0),
            (&prof_chill, "Weekend Onsen Chill", "sparkles", "capybara_winter_onsen", "snow", "dusk", Some(preset_onsen.as_str()), 0),
        ] {
            sqlx::query(
                "INSERT INTO workspace_profiles (id, name, icon_name, theme_id, weather_override, time_override, sound_preset_id, is_active, created_at, updated_at)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?9)"
            )
            .bind(pid)
            .bind(name)
            .bind(icon)
            .bind(theme)
            .bind(weather)
            .bind(time_ov)
            .bind(snd)
            .bind(active)
            .bind(now)
            .execute(&mut *tx)
            .await
            .map_err(|e| DomainError::Database(e.to_string()))?;
        }

        let default_widgets = [
            ("clock", 32.0, 56.0, 268.0, 132.0, 1, 1),
            ("pomodoro", 32.0, 204.0, 268.0, 228.0, 2, 1),
            ("todo", 32.0, 448.0, 268.0, 236.0, 3, 1),
            ("habits", 604.0, 436.0, 268.0, 176.0, 4, 0),
            ("wellness", 888.0, 56.0, 260.0, 180.0, 5, 0),
            ("sound_mixer", 888.0, 252.0, 260.0, 210.0, 6, 0),
            ("system_monitor", 888.0, 478.0, 260.0, 150.0, 7, 0),
            ("countdown", 604.0, 436.0, 268.0, 130.0, 8, 0),
        ];
        for (wtype, x, y, w, h, z, vis) in default_widgets {
            sqlx::query(
                "INSERT INTO widget_instances (id, profile_id, monitor_id, widget_type, pos_x, pos_y, width, height, z_index, opacity, is_locked, is_visible, config_json, updated_at)
                 VALUES (?1, ?2, 'primary', ?3, ?4, ?5, ?6, ?7, ?8, 0.94, 0, ?9, '{}', ?10)"
            )
            .bind(Uuid::now_v7().to_string())
            .bind(&prof_cozy)
            .bind(wtype)
            .bind(x)
            .bind(y)
            .bind(w)
            .bind(h)
            .bind(z)
            .bind(vis)
            .bind(now)
            .execute(&mut *tx)
            .await
            .map_err(|e| DomainError::Database(e.to_string()))?;
        }

        // 11. Default Distraction Rules
        for (mtype, pat, cat, nudge, grace) in [
            ("window_title_contains", "YouTube", "distracting", "gentle", 15),
            ("window_title_contains", "Twitter", "distracting", "gentle", 15),
            ("process_name", "discord.exe", "distracting", "gentle", 20),
            ("process_name", "steam.exe", "distracting", "strict", 10),
            ("process_name", "code.exe", "productive", "log_only", 0),
        ] {
            sqlx::query(
                "INSERT INTO distraction_rules (id, match_type, pattern, category, nudge_mode, grace_period_sec, is_enabled)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6, 1)"
            )
            .bind(Uuid::now_v7().to_string())
            .bind(mtype)
            .bind(pat)
            .bind(cat)
            .bind(nudge)
            .bind(grace)
            .execute(&mut *tx)
            .await
            .map_err(|e| DomainError::Database(e.to_string()))?;
        }

        // 12. Default AppSettings
        let settings_json = serde_json::to_string(&AppSettings::default())
            .map_err(|e| DomainError::Internal(e.to_string()))?;
        sqlx::query(
            "INSERT INTO app_settings (key, value_json, updated_at) VALUES ('app_settings', ?1, ?2)"
        )
        .bind(settings_json)
        .bind(now)
        .execute(&mut *tx)
        .await
        .map_err(|e| DomainError::Database(e.to_string()))?;

        tx.commit().await.map_err(|e| DomainError::Database(e.to_string()))?;
        Ok(())
    }

    /// Additive v2.0 seeding for both fresh installs and upgraded v1.0 databases.
    async fn seed_v2_if_needed(pool: &SqlitePool) -> Result<(), DomainError> {
        let now = Utc::now().timestamp_millis();

        let pet_count: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM roaming_pet_config")
            .fetch_one(pool)
            .await
            .map_err(|e| DomainError::Database(e.to_string()))?;
        if pet_count == 0 {
            sqlx::query(
                "INSERT INTO roaming_pet_config (id, is_enabled, pet_species, pet_name, scale, roam_speed, interact_with_cursor, sleep_during_focus, updated_at)
                 VALUES (?1, 1, 'cat_calico', 'Mochi', 1.0, 1.0, 1, 0, ?2)",
            )
            .bind(Uuid::now_v7().to_string())
            .bind(now)
            .execute(pool)
            .await
            .map_err(|e| DomainError::Database(e.to_string()))?;
        }

        let cal_count: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM calendar_sources")
            .fetch_one(pool)
            .await
            .map_err(|e| DomainError::Database(e.to_string()))?;
        if cal_count == 0 {
            let src_id = Uuid::now_v7().to_string();
            sqlx::query(
                "INSERT INTO calendar_sources (id, provider, display_name, source_uri, color_hex, is_enabled, created_at, updated_at)
                 VALUES (?1, 'local', 'Kalender Lokal', NULL, '#FF5C77', 1, ?2, ?2)",
            )
            .bind(&src_id)
            .bind(now)
            .execute(pool)
            .await
            .map_err(|e| DomainError::Database(e.to_string()))?;

            let today_key = chrono::Local::now().format("%Y-%m-%d").to_string();
            let in_2d = chrono::Local::now() + Duration::days(2);
            let in_2d_key = in_2d.format("%Y-%m-%d").to_string();
            let start_today = now + Duration::hours(2).num_milliseconds();
            let start_2d = in_2d.timestamp_millis();

            for (uid, title, s, e, all_day, dkey) in [
                ("seed_focus_review", "Sesi Review Target Mingguan", start_today, start_today + 3_600_000, 0, today_key),
                ("seed_weekend_recharge", "Hari Santai & Recharge", start_2d, start_2d + 86_400_000, 1, in_2d_key),
            ] {
                sqlx::query(
                    "INSERT INTO calendar_events_cache (id, source_id, external_uid, title, description, location, start_at, end_at, is_all_day, local_date_key, reminder_minutes_before, status, updated_at)
                     VALUES (?1, ?2, ?3, ?4, '', '', ?5, ?6, ?7, ?8, 15, 'confirmed', ?9)",
                )
                .bind(Uuid::now_v7().to_string())
                .bind(&src_id)
                .bind(uid)
                .bind(title)
                .bind(s)
                .bind(e)
                .bind(all_day)
                .bind(dkey)
                .bind(now)
                .execute(pool)
                .await
                .map_err(|e| DomainError::Database(e.to_string()))?;
            }
        }

        let quote_count: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM poster_quotes")
            .fetch_one(pool)
            .await
            .map_err(|e| DomainError::Database(e.to_string()))?;
        if quote_count == 0 {
            for (q, a, pinned) in [
                ("Cintai diri sendiri!", "MochiDesk", 1),
                ("Pelan-pelan yang penting jalan terus.", "Daily Cozy", 0),
                ("Jangan lupa bersyukur hari ini!", "Scrapbook", 0),
            ] {
                sqlx::query(
                    "INSERT INTO poster_quotes (id, quote_text, author_label, is_pinned, created_at) VALUES (?1, ?2, ?3, ?4, ?5)",
                )
                .bind(Uuid::now_v7().to_string())
                .bind(q)
                .bind(a)
                .bind(pinned)
                .bind(now)
                .execute(pool)
                .await
                .map_err(|e| DomainError::Database(e.to_string()))?;
            }
        }

        // Seed v2.0 curated widgets onto active profile if missing
        let active_pid: Option<String> =
            sqlx::query_scalar("SELECT id FROM workspace_profiles WHERE is_active = 1 LIMIT 1")
                .fetch_optional(pool)
                .await
                .map_err(|e| DomainError::Database(e.to_string()))?;
        if let Some(pid) = active_pid {
            let v2_widgets = [
                ("calendar_agenda", 930.0, 336.0, 265.0, 260.0, 9),
                ("daily_progress", 664.0, 444.0, 250.0, 150.0, 10),
                ("poster_quote", 336.0, 486.0, 310.0, 118.0, 11),
                ("fokus_fm", 40.0, 408.0, 280.0, 196.0, 12),
            ];
            for (wtype, x, y, w, h, z) in v2_widgets {
                let exists: i64 = sqlx::query_scalar(
                    "SELECT COUNT(*) FROM widget_instances WHERE profile_id = ?1 AND widget_type = ?2",
                )
                .bind(&pid)
                .bind(wtype)
                .fetch_one(pool)
                .await
                .map_err(|e| DomainError::Database(e.to_string()))?;
                if exists == 0 {
                    sqlx::query(
                        "INSERT INTO widget_instances (id, profile_id, monitor_id, widget_type, pos_x, pos_y, width, height, z_index, opacity, is_locked, is_visible, config_json, updated_at)
                         VALUES (?1, ?2, 'primary', ?3, ?4, ?5, ?6, ?7, ?8, 0.96, 0, 0, '{}', ?9)",
                    )
                    .bind(Uuid::now_v7().to_string())
                    .bind(&pid)
                    .bind(wtype)
                    .bind(x)
                    .bind(y)
                    .bind(w)
                    .bind(h)
                    .bind(z)
                    .bind(now)
                    .execute(pool)
                    .await
                    .map_err(|e| DomainError::Database(e.to_string()))?;
                }
            }
        }

        Ok(())
    }

    pub async fn seed_v3_if_needed(pool: &SqlitePool) -> Result<(), DomainError> {
        let sticker_count: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM decorative_stickers")
            .fetch_one(pool)
            .await
            .map_err(|e| DomainError::Database(e.to_string()))?;
        if sticker_count == 0 {
            if let Some(pid) = sqlx::query_scalar::<_, String>(
                "SELECT id FROM workspace_profiles WHERE is_active = 1 LIMIT 1",
            )
            .fetch_optional(pool)
            .await
            .map_err(|e| DomainError::Database(e.to_string()))?
            {
                let now = Utc::now().timestamp_millis();
                for (theme_id, key, x, y, rot) in [
                    ("papan_gabus_polaroid", "cupcake_cherry", 0.90_f64, 0.72_f64, -8.0_f64),
                    ("papan_gabus_polaroid", "strawberry", 0.31, 0.34, 10.0),
                    ("gabus_denim", "denim_star", 0.84, 0.62, -6.0),
                    ("gabus_denim", "clover_4", 0.24, 0.78, 7.0),
                    ("natal_gabus", "wax_seal_red", 0.87, 0.78, -5.0),
                    ("walkman_garis_hijau", "plush_bear", 0.56, 0.74, -4.0),
                ] {
                    sqlx::query(
                        "INSERT INTO decorative_stickers (id, profile_id, theme_id, sticker_asset_key, pos_x_norm, pos_y_norm, scale, rotation_deg, z_index, is_visible, updated_at)
                         VALUES (?1, ?2, ?3, ?4, ?5, ?6, 1.0, ?7, 15, 1, ?8)",
                    )
                    .bind(Uuid::now_v7().to_string())
                    .bind(&pid)
                    .bind(theme_id)
                    .bind(key)
                    .bind(x)
                    .bind(y)
                    .bind(rot)
                    .bind(now)
                    .execute(pool)
                    .await
                    .map_err(|e| DomainError::Database(e.to_string()))?;
                }
            }
        }
        Ok(())
    }

    pub async fn seed_v4_if_needed(pool: &SqlitePool) -> Result<(), DomainError> {
        let folder_count: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM app_folders")
            .fetch_one(pool)
            .await
            .map_err(|e| DomainError::Database(e.to_string()))?;

        let now = Utc::now().timestamp_millis();
        if folder_count == 0 {
            for (order, (name, genre, emoji, accent)) in [
                ("Games", "games", "🎮", "#EF4444"),
                ("Developer", "dev", "💻", "#38BDF8"),
                ("Multimedia & Design", "multimedia", "🎬", "#A855F7"),
                ("Tools & Utilities", "tools", "🛠️", "#F59E0B"),
                ("Browsers & Social", "browsers", "🌐", "#10B981"),
            ]
            .into_iter()
            .enumerate()
            {
                sqlx::query(
                    "INSERT INTO app_folders (id, name, genre_key, icon_emoji, accent_hex, sort_order, is_collapsed, show_on_wallpaper, created_at, updated_at)
                     VALUES (?1, ?2, ?3, ?4, ?5, ?6, 0, 1, ?7, ?7)",
                )
                .bind(Uuid::now_v7().to_string())
                .bind(name)
                .bind(genre)
                .bind(emoji)
                .bind(accent)
                .bind((order + 1) as i64)
                .bind(now)
                .execute(pool)
                .await
                .map_err(|e| DomainError::Database(e.to_string()))?;
            }
        }

        // Seed compact App Genre Folders launcher widget onto active profile if missing
        if let Some(pid) =
            sqlx::query_scalar::<_, String>("SELECT id FROM workspace_profiles WHERE is_active = 1 LIMIT 1")
                .fetch_optional(pool)
                .await
                .map_err(|e| DomainError::Database(e.to_string()))?
        {
            let exists: i64 = sqlx::query_scalar(
                "SELECT COUNT(*) FROM widget_instances WHERE profile_id = ?1 AND widget_type = 'app_folders'",
            )
            .bind(&pid)
            .fetch_one(pool)
            .await
            .map_err(|e| DomainError::Database(e.to_string()))?;
            if exists == 0 {
                sqlx::query(
                    "INSERT INTO widget_instances (id, profile_id, monitor_id, widget_type, pos_x, pos_y, width, height, z_index, opacity, is_locked, is_visible, config_json, updated_at)
                     VALUES (?1, ?2, 'primary', 'app_folders', 320.0, 56.0, 540.0, 360.0, 14, 0.96, 0, 1, '{}', ?3)",
                )
                .bind(Uuid::now_v7().to_string())
                .bind(&pid)
                .bind(now)
                .execute(pool)
                .await
                .map_err(|e| DomainError::Database(e.to_string()))?;
            }
        }

        Ok(())
    }

    /// Creates an automatic emergency snapshot before resetting all user data ("Mulai dari nol").
    pub async fn factory_reset_with_emergency_backup(&self) -> Result<String, DomainError> {
        let backup_path_str = if let Some(ref db_path) = self.db_path {
            let parent = db_path.parent().unwrap_or_else(|| Path::new("."));
            let backup_dir = parent.join("backups");
            let stamp = chrono::Local::now().format("%Y%m%d-%H%M%S").to_string();
            let dest = backup_dir.join(format!("emergency-before-reset-{stamp}.db"));
            self.create_online_snapshot(&dest).await?;
            dest.to_string_lossy().to_string()
        } else {
            "in-memory".into()
        };

        for table in [
            "app_shortcuts",
            "app_folders",
            "calendar_subcalendars",
            "calendar_events_cache",
            "calendar_sources",
            "decorative_stickers",
            "photo_frame_slots",
            "user_photos",
            "favorite_themes",
            "seasonal_nudge_log",
            "journal_pages",
            "journal_monthly_notes",
            "poster_quotes",
            "roaming_pet_config",
            "widget_instances",
            "workspace_profiles",
            "soundscape_presets",
            "distraction_rules",
            "app_activity_hourly",
            "app_settings",
            "custom_themes",
            "countdowns",
            "wellness_logs",
            "daily_checkins",
            "notes",
            "habit_logs",
            "habits",
            "focus_sessions",
            "task_tags",
            "tags",
            "tasks",
            "projects",
            "achievements",
            "companion_inventory",
            "user_profile",
            "local_changelog",
        ] {
            let sql = format!("DELETE FROM {table};");
            sqlx::query(&sql)
                .execute(&self.pool)
                .await
                .map_err(|e| DomainError::Database(e.to_string()))?;
        }
        sqlx::query("DELETE FROM global_search_fts;")
            .execute(&self.pool)
            .await
            .map_err(|e| DomainError::Database(e.to_string()))?;

        Self::seed_if_empty(&self.pool).await?;
        Self::seed_v2_if_needed(&self.pool).await?;
        Self::seed_v3_if_needed(&self.pool).await?;
        Self::seed_v4_if_needed(&self.pool).await?;
        Ok(backup_path_str)
    }
}

pub mod pool;
pub mod repos;
pub mod repos_apps;
pub mod repos_v2;
pub mod repos_v3;
pub mod repos_v5;
pub mod repos_v6;
pub mod repos_v7;
pub mod vault;

pub use pool::MochiDb;

#[cfg(test)]
mod tests {
    use super::*;
    use mochi_core::{
        CreateAppFolderInput, CreateLocalEventInput, CreateTaskInput, SetThemeCustomAudioInput,
        UpdateDragPhysicsPrefsInput, UpdateHabitInput, UpdatePhotoSlotCropInput,
        UpdatePowerEcoSettingsInput, UpsertDesk3DPropInput, UpsertJournalPageInput,
        UpsertPomodoroPresetInput, UpsertStickerInput, UpsertWellnessRitualInput,
    };

    #[tokio::test]
    async fn test_migrations_and_atomic_task_completion() {
        let db = MochiDb::connect_in_memory().await.expect("in-memory db");
        let before = repos::get_profile(&db.pool).await.expect("profile");
        let task = repos::create_task(
            &db.pool,
            CreateTaskInput {
                title: "Build MochiDesk SQLite test".into(),
                project_id: None,
                parent_task_id: None,
                description_md: Some("Testing FTS5 indexing".into()),
                status: Some("todo".into()),
                priority: Some(1),
                quest_type: Some("main".into()),
                estimated_pomodoros: Some(2),
                due_at: None,
                scheduled_start_at: None,
                scheduled_end_at: None,
                recurrence_rule: None,
                tags: vec!["rust".into()],
            },
        )
        .await
        .expect("create task");

        let (done_task, after_profile, coins) =
            repos::complete_task_atomic(&db.pool, &task.id).await.expect("complete atomic");
        assert_eq!(done_task.status, "done");
        assert_eq!(coins, 30);
        assert_eq!(after_profile.focus_coins, before.focus_coins + 30);
        assert_eq!(after_profile.total_xp, before.total_xp + 60);

        let hits = repos::global_search(&db.pool, "SQLite", 10).await.expect("fts5 search");
        assert!(hits.iter().any(|h| h.entity_id == task.id));
    }

    #[test]
    fn test_vault_encrypt_decrypt_roundtrip() {
        let secret = b"SQLite format 3\0mock_sqlite_payload_data";
        let encrypted = vault::encrypt_bytes(secret, "cozy-passphrase").expect("encrypt");
        let decrypted = vault::decrypt_bytes(&encrypted, "cozy-passphrase").expect("decrypt");
        assert_eq!(decrypted, secret);
        assert!(vault::decrypt_bytes(&encrypted, "wrong-pass").is_err());
    }

    #[tokio::test]
    async fn test_v2_journal_fts5_monthly_notes_and_calendar() {
        let db = MochiDb::connect_in_memory().await.expect("in-memory db");

        let page = repos_v2::upsert_journal_page(
            &db.pool,
            UpsertJournalPageInput {
                entry_date: "2026-12-16".into(),
                mood_score: Some(5),
                mood_sticker: Some("joy".into()),
                gratitude_1: "Warm matcha tea".into(),
                gratitude_2: "Productive Rust session".into(),
                gratitude_3: "Cozy rain outside".into(),
                story_content: "Hari ini menulis di buku jurnal terbuka terasa sangat menenangkan.".into(),
                ribbon_color_hex: Some("#FF5C77".into()),
            },
        )
        .await
        .expect("upsert journal");
        assert_eq!(page.word_count, 10);

        let hits = repos::global_search(&db.pool, "menenangkan", 10)
            .await
            .expect("fts5 journal");
        assert!(hits.iter().any(|h| h.entity_type == "journal"));

        let monthly = repos_v2::upsert_monthly_note(&db.pool, "2026-12", "Target bulan Desember: selesaikan v2.0")
            .await
            .expect("monthly note");
        assert!(monthly.content.contains("Desember"));

        let ev = repos_v2::create_local_calendar_event(
            &db.pool,
            CreateLocalEventInput {
                title: "Demo MochiDesk v2.0".into(),
                description: None,
                location: Some("Home Desk".into()),
                start_at: 1_765_880_000_000,
                end_at: 1_765_883_600_000,
                is_all_day: false,
                local_date_key: "2026-12-16".into(),
                reminder_minutes_before: Some(15),
            },
        )
        .await
        .expect("create event");
        let all_events = repos_v2::list_calendar_events(&db.pool).await.expect("list events");
        assert!(all_events.iter().any(|e| e.id == ev.id));
    }

    #[tokio::test]
    async fn test_v3_photo_slots_stickers_favorites_and_subcalendars() {
        let db = MochiDb::connect_in_memory().await.expect("in-memory db");

        // Favorite themes toggle
        let favs = repos_v3::toggle_favorite_theme(&db.pool, "gabus_denim")
            .await
            .expect("add fav");
        assert!(favs.contains(&"gabus_denim".to_string()));
        let favs2 = repos_v3::toggle_favorite_theme(&db.pool, "gabus_denim")
            .await
            .expect("remove fav");
        assert!(!favs2.contains(&"gabus_denim".to_string()));

        // Photo slot crop persistence
        let slot = repos_v3::assign_photo_to_slot(
            &db.pool,
            "gabus_denim",
            "polaroid_1",
            "polaroid_single",
            -3.5,
            None,
        )
        .await
        .expect("assign slot");
        let cropped = repos_v3::update_photo_slot_crop(
            &db.pool,
            UpdatePhotoSlotCropInput {
                slot_id: slot.id.clone(),
                crop_offset_x: 18.5,
                crop_offset_y: -12.0,
                zoom_scale: 1.75,
                caption_override: Some("liburan bandung ✨".into()),
            },
        )
        .await
        .expect("update crop");
        assert_eq!(cropped.zoom_scale, 1.75);
        assert_eq!(cropped.caption_override, "liburan bandung ✨");

        // Decorative sticker persistence
        let sticker = repos_v3::upsert_decorative_sticker(
            &db.pool,
            UpsertStickerInput {
                id: None,
                theme_id: "gabus_denim".into(),
                sticker_asset_key: "plush_bear".into(),
                pos_x_norm: 0.42,
                pos_y_norm: 0.35,
                scale: 1.15,
                rotation_deg: -6.0,
                z_index: 12,
                is_visible: true,
            },
        )
        .await
        .expect("upsert sticker");
        let stickers = repos_v3::list_decorative_stickers(&db.pool)
            .await
            .expect("list stickers");
        assert!(stickers.iter().any(|s| s.id == sticker.id));

        // Sub-calendar toggle
        let src_id = repos_v2::ensure_local_calendar_source(&db.pool)
            .await
            .expect("local source");
        let sub = repos_v3::upsert_calendar_subcalendar(
            &db.pool,
            &src_id,
            "primary",
            "Jadwal Kuliah",
            "#3B5578",
            true,
        )
        .await
        .expect("upsert subcalendar");
        let toggled = repos_v3::toggle_calendar_subcalendar(&db.pool, &sub.id, false)
            .await
            .expect("toggle subcalendar");
        assert!(!toggled.is_selected);
    }

    #[tokio::test]
    async fn test_v4_app_folders_and_shortcut_moves() {
        let db = MochiDb::connect_in_memory().await.expect("in-memory db");

        let folders = repos_apps::list_app_folders(&db.pool)
            .await
            .expect("seeded folders");
        assert!(folders.len() >= 5);
        assert!(folders.iter().any(|f| f.genre_key == "games"));

        // Auto-classified scan inserts cleanly & ignores duplicate paths on re-scan
        repos_apps::upsert_scanned_shortcut(&db.pool, "VALORANT", "C:\\Desktop\\VALORANT.lnk")
            .await
            .expect("scan valorant");
        repos_apps::upsert_scanned_shortcut(
            &db.pool,
            "Visual Studio Code",
            "C:\\Desktop\\Visual Studio Code.lnk",
        )
        .await
        .expect("scan vscode");
        // Re-scan duplicate should not error or create duplicate rows
        repos_apps::upsert_scanned_shortcut(&db.pool, "VALORANT", "C:\\Desktop\\VALORANT.lnk")
            .await
            .expect("rescan valorant");

        let apps = repos_apps::list_app_shortcuts(&db.pool)
            .await
            .expect("list apps");
        assert_eq!(apps.len(), 2);
        let vscode = apps.iter().find(|a| a.name == "Visual Studio Code").unwrap();
        assert_eq!(vscode.genre_key, "dev");

        // Create custom folder & move app into it
        let custom = repos_apps::create_app_folder(
            &db.pool,
            CreateAppFolderInput {
                name: "Kerja Harian".into(),
                genre_key: "custom".into(),
                icon_emoji: "💼".into(),
                accent_hex: "#2563EB".into(),
            },
        )
        .await
        .expect("create folder");
        repos_apps::move_app_to_folder(&db.pool, &vscode.id, &custom.id)
            .await
            .expect("move app");
        let pinned = repos_apps::toggle_pin_app(&db.pool, &vscode.id)
            .await
            .expect("toggle pin");
        assert!(pinned);

        let moved = repos_apps::get_app_shortcut(&db.pool, &vscode.id)
            .await
            .expect("get moved");
        assert_eq!(moved.folder_id, custom.id);
        assert!(moved.is_pinned);
    }

    #[tokio::test]
    async fn test_v5_pomodoro_presets_wellness_rituals_and_visual_prefs() {
        let db = MochiDb::connect_in_memory().await.expect("in-memory db");

        let presets = repos_v5::list_pomodoro_presets(&db.pool)
            .await
            .expect("seeded presets");
        assert!(presets.len() >= 3);

        let custom = repos_v5::upsert_pomodoro_preset(
            &db.pool,
            UpsertPomodoroPresetInput {
                id: None,
                name: "Skripsi 40/10".into(),
                focus_minutes: 40,
                short_break_minutes: 10,
                long_break_minutes: 20,
                cycles_before_long_break: 4,
                auto_start_break: true,
                auto_start_focus: false,
                sound_chime_key: "wind_chime".into(),
                set_active: true,
            },
        )
        .await
        .expect("upsert preset");
        assert_eq!(custom.focus_minutes, 40);
        assert!(custom.is_active);

        let today = repos_v5::today_date_key();
        let rituals = repos_v5::list_wellness_rituals_today(&db.pool, &today)
            .await
            .expect("seeded rituals");
        assert!(rituals.len() >= 5);

        let after_add = repos_v5::upsert_wellness_ritual(
            &db.pool,
            UpsertWellnessRitualInput {
                id: None,
                title: "Jalan 5 Menit".into(),
                ritual_kind: "counter".into(),
                icon_key: "footprints".into(),
                color_hex: "#34D399".into(),
                daily_target: 3.0,
                step_increment: 1.0,
                unit_label: "x".into(),
                reminder_interval_min: Some(120),
                is_enabled: true,
            },
        )
        .await
        .expect("add ritual");
        let added = after_add.iter().find(|r| r.title == "Jalan 5 Menit").unwrap();
        let logged = repos_v5::log_wellness_ritual_step(&db.pool, &added.id, &today, 1.0)
            .await
            .expect("log step");
        assert_eq!(
            logged.iter().find(|r| r.id == added.id).unwrap().recorded_value,
            1.0
        );

        let pref = repos_v5::set_card_visual_pref(
            &db.pool,
            "pomodoro",
            "flip_clock",
            "{\"showLinkedTask\":true}",
        )
        .await
        .expect("set pref");
        assert_eq!(pref.style_variant, "flip_clock");

        // Update habit inline
        let habits = repos::list_habits(&db.pool).await.expect("list habits");
        if let Some(h) = habits.first() {
            let upd = repos_v5::update_habit_inline(
                &db.pool,
                UpdateHabitInput {
                    id: h.id.clone(),
                    title: Some("Membaca 25 Hal".into()),
                    icon_name: None,
                    color_hex: None,
                    habit_type: None,
                    target_value: Some(25.0),
                    unit_label: Some("hal".into()),
                },
            )
            .await
            .expect("update habit");
            assert_eq!(upd.title, "Membaca 25 Hal");
        }

        let (intent, coins) = repos_v5::upsert_today_intention(&db.pool, &today, "Ship v5.0", true)
            .await
            .expect("intention");
        assert!(intent.intention_completed);
        assert_eq!(coins, 20);
    }

    #[tokio::test]
    async fn test_v6_anime_audio_overrides_and_eco_settings() {
        use sqlx::Row;
        let db = MochiDb::connect_in_memory().await.expect("in-memory db");

        let count_row = sqlx::query("SELECT COUNT(*) as cnt FROM anime_theme_packs")
            .fetch_one(&db.pool)
            .await
            .expect("count anime packs");
        assert_eq!(count_row.get::<i64, _>("cnt"), 25);

        let ov = repos_v6::upsert_theme_audio_override(
            &db.pool,
            SetThemeCustomAudioInput {
                theme_id: "anime_konoha_sunset".into(),
                custom_bgm_path: Some("C:\\Music\\naruto_lofi.ogg".into()),
                custom_pomo_start_path: None,
                custom_pomo_finish_path: None,
                custom_break_start_path: None,
                custom_task_done_path: None,
                bgm_volume: Some(0.55),
                sfx_volume: Some(0.8),
                auto_play_bgm_on_focus: Some(true),
                duck_bgm_on_break: Some(true),
            },
        )
        .await
        .expect("upsert theme audio override");
        assert_eq!(ov.theme_id, "anime_konoha_sunset");
        assert_eq!(ov.custom_bgm_path.as_deref(), Some("C:\\Music\\naruto_lofi.ogg"));

        let list = repos_v6::list_theme_audio_overrides(&db.pool)
            .await
            .expect("list overrides");
        assert_eq!(list.len(), 1);

        repos_v6::clear_theme_audio_override(&db.pool, "anime_konoha_sunset")
            .await
            .expect("clear override");
        assert!(repos_v6::list_theme_audio_overrides(&db.pool)
            .await
            .expect("list after clear")
            .is_empty());

        let eco = repos_v6::update_power_eco_settings(
            &db.pool,
            UpdatePowerEcoSettingsInput {
                eco_profile: Some("ultra_battery".into()),
                enable_windows_eco_qos: Some(true),
                ac_max_fps: Some(30),
                battery_max_fps: Some(15),
                battery_static_threshold_pct: Some(30),
                disable_blur_on_battery: Some(true),
                pause_on_window_occluded: None,
                pause_on_fullscreen_app: None,
                suspend_idle_audio_sec: Some(20),
            },
        )
        .await
        .expect("update eco");
        assert_eq!(eco.eco_profile, "ultra_battery");
        assert_eq!(eco.battery_static_threshold_pct, 30);
        assert_eq!(eco.suspend_idle_audio_sec, 20);
    }

    #[tokio::test]
    async fn test_v7_desk_3d_props_and_drag_physics_prefs() {
        use sqlx::Row;
        let db = MochiDb::connect_in_memory().await.expect("in-memory db");

        let count_row = sqlx::query("SELECT COUNT(*) as cnt FROM v7_theme_catalog")
            .fetch_one(&db.pool)
            .await
            .expect("count v7 themes");
        assert_eq!(count_row.get::<i64, _>("cnt"), 25);

        let prop = repos_v7::upsert_desk_3d_prop(
            &db.pool,
            UpsertDesk3DPropInput {
                id: None,
                theme_id: "pegdesk_black_walnut_3d".into(),
                prop_type: "pomodoro_cube_3d".into(),
                mount_zone: "desk_surface".into(),
                pos_x_norm: 0.62,
                depth_z_norm: 0.45,
                scale: 1.0,
                state_json: "{\"cubeFace\":\"focus\"}".into(),
                is_visible: true,
            },
        )
        .await
        .expect("upsert 3d prop");
        assert_eq!(prop.prop_type, "pomodoro_cube_3d");

        let list = repos_v7::list_desk_3d_props(&db.pool)
            .await
            .expect("list 3d props");
        assert_eq!(list.len(), 1);

        let prefs = repos_v7::update_drag_physics_prefs(
            &db.pool,
            UpdateDragPhysicsPrefsInput {
                drag_physics_sfx_enabled: Some(true),
                drag_physics_intensity: Some("expressive".into()),
                desk_lamp_ambient_sync: Some(false),
            },
        )
        .await
        .expect("update drag physics prefs");
        assert_eq!(prefs.drag_physics_intensity, "expressive");
        assert!(!prefs.desk_lamp_ambient_sync);

        repos_v7::delete_desk_3d_prop(&db.pool, &prop.id)
            .await
            .expect("delete 3d prop");
        assert!(repos_v7::list_desk_3d_props(&db.pool)
            .await
            .expect("list after delete")
            .is_empty());
    }

    #[tokio::test]
    async fn test_migration_checksum_mismatch_self_heals() {
        let tmp_path = std::env::temp_dir().join(format!(
            "novawalldesk_checksum_test_{}.db",
            uuid::Uuid::now_v7()
        ));

        let db = MochiDb::connect_file(&tmp_path)
            .await
            .expect("initial connect");
        let task = repos::create_task(
            &db.pool,
            CreateTaskInput {
                title: "Preserve me across checksum heal".into(),
                project_id: None,
                parent_task_id: None,
                description_md: None,
                status: Some("todo".into()),
                priority: Some(2),
                quest_type: None,
                estimated_pomodoros: None,
                due_at: None,
                scheduled_start_at: None,
                scheduled_end_at: None,
                recurrence_rule: None,
                tags: vec![],
            },
        )
        .await
        .expect("create marker task");

        // Simulate CRLF vs LF checksum mismatch on migrations 1 and 2
        let bogus_checksum = vec![0xAA_u8; 48];
        for ver in [1_i64, 2_i64] {
            sqlx::query("UPDATE _sqlx_migrations SET checksum = ?1 WHERE version = ?2")
                .bind(&bogus_checksum)
                .bind(ver)
                .execute(&db.pool)
                .await
                .expect("corrupt migration checksum");
        }
        db.pool.close().await;

        // Reconnecting must self-heal checksums and preserve all existing user data
        let db2 = MochiDb::connect_file(&tmp_path)
            .await
            .expect("reconnect after checksum mismatch");
        let tasks = repos::list_tasks(&db2.pool).await.expect("list tasks");
        assert!(tasks.iter().any(|t| t.id == task.id));
        db2.pool.close().await;

        let _ = std::fs::remove_file(&tmp_path);
        let _ = std::fs::remove_file(tmp_path.with_extension("db-wal"));
        let _ = std::fs::remove_file(tmp_path.with_extension("db-shm"));
    }
}

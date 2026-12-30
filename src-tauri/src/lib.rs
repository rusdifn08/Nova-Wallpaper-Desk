pub mod commands;
pub mod commands_apps;
pub mod commands_v2;
pub mod commands_v3;
pub mod commands_v5;
pub mod commands_v6;
pub mod commands_v7;
pub mod protocol;
pub mod state;
pub mod tray;

use std::sync::Arc;
use std::time::Duration;

use mochi_audio::AudioEngine;
use mochi_core::pomodoro::PomodoroEngine;
use mochi_core::{
    CompanionReactionEvent, PerformanceMode, PomodoroCompletedEvent, PomodoroTickEvent,
    ProfileUpdatedEvent,
};
use mochi_db::{repos, MochiDb};
use mochi_guardian::{focus_guard, perf, wellness, FocusGuardState};
use mochi_wallpaper::{
    create_wallpaper_host, HitboxRegistry, OverlayClickMode, WallpaperAttachMode,
};
use parking_lot::RwLock;
#[cfg(any(debug_assertions, test))]
use specta_typescript::{BigIntExportBehavior, Typescript};
use tauri::{Manager, WindowEvent};
use tauri_plugin_global_shortcut::{Code, GlobalShortcutExt, Modifiers, Shortcut, ShortcutState};
use tauri_specta::{collect_commands, collect_events, Builder, Event};
use tokio_util::sync::CancellationToken;
use tracing::{info, warn};

use crate::state::AppState;
use crate::tray::{setup_tray, toggle_command_palette};

pub fn build_specta_builder() -> Builder<tauri::Wry> {
    Builder::<tauri::Wry>::new()
        .commands(collect_commands![
            commands::get_bootstrap_state,
            commands::open_dashboard_window,
            commands::hide_command_palette,
            commands::update_app_settings,
            commands::sync_wallpaper_hitboxes,
            commands::sync_overlay_hitboxes,
            commands::set_wallpaper_interactive_mode,
            commands::list_monitors,
            commands::save_workspace_profile,
            commands::activate_workspace_profile,
            commands::upsert_widget_instance,
            commands::start_pomodoro,
            commands::pause_resume_pomodoro,
            commands::extend_pomodoro,
            commands::stop_pomodoro,
            commands::create_project,
            commands::create_task,
            commands::quick_capture_task,
            commands::update_task,
            commands::complete_task,
            commands::delete_task,
            commands::create_habit,
            commands::log_habit_today,
            commands::delete_habit,
            commands::upsert_note,
            commands::delete_note,
            commands::log_wellness,
            commands::save_daily_checkin,
            commands::create_countdown,
            commands::delete_countdown,
            commands::set_audio_master_volume,
            commands::set_audio_track,
            commands::apply_sound_preset,
            commands::save_sound_preset,
            commands::play_ui_sfx,
            commands::scan_local_music,
            commands::play_local_music_index,
            commands::toggle_local_music,
            commands::update_user_profile,
            commands::purchase_shop_item,
            commands::toggle_equip_item,
            commands::pet_companion,
            commands::save_distraction_rule,
            commands::delete_distraction_rule,
            commands::snooze_distraction_shield,
            commands::get_analytics_summary,
            commands::get_recent_activity,
            commands::purge_activity_history,
            commands::global_search,
            commands::execute_command_palette,
            commands::export_vault_file,
            commands::import_vault_file,
            commands::export_json_bundle,
            commands::export_ics_file,
            commands::import_ics_file,
            commands::import_mochi_theme,
            // v2.0 Stationery, Journal, Calendar Sync & Safe-Zone commands
            commands_v2::update_v2_personalization,
            commands_v2::import_poster_photo,
            commands_v2::get_daily_progress_stats,
            commands_v2::get_monitor_work_area,
            commands_v2::factory_reset_with_backup,
            commands_v2::get_roaming_pet_config,
            commands_v2::update_roaming_pet_config,
            commands_v2::get_journal_page,
            commands_v2::upsert_journal_page,
            commands_v2::get_monthly_note,
            commands_v2::upsert_monthly_note,
            commands_v2::export_monthly_journal_markdown,
            commands_v2::list_calendar_sources,
            commands_v2::list_calendar_events,
            commands_v2::create_local_calendar_event,
            commands_v2::delete_calendar_event,
            commands_v2::add_ical_url_source,
            commands_v2::add_ical_file_source,
            commands_v2::sync_calendar_source_now,
            commands_v2::connect_google_calendar,
            commands_v2::disconnect_calendar_source,
            commands_v2::add_poster_quote,
            commands_v2::delete_poster_quote,
            // v3.0 NovaWalldesk Photo Wall, Craft Stickers, Sub-Calendars & Backups
            commands_v3::ingest_user_photos,
            commands_v3::delete_user_photo,
            commands_v3::list_photo_slots,
            commands_v3::assign_photo_to_slot,
            commands_v3::update_photo_slot_crop,
            commands_v3::shuffle_theme_photo_slots,
            commands_v3::list_decorative_stickers,
            commands_v3::upsert_decorative_sticker,
            commands_v3::delete_decorative_sticker,
            commands_v3::toggle_favorite_theme,
            commands_v3::dismiss_seasonal_nudge,
            commands_v3::list_calendar_subcalendars,
            commands_v3::toggle_calendar_subcalendar,
            commands_v3::sync_google_subcalendars,
            commands_v3::get_auto_backup_status,
            commands_v3::open_backups_folder,
            // v4.0 Compact App Manager, Genre Folders & Deep-Link Navigation
            commands_apps::scan_desktop_apps,
            commands_apps::create_app_folder,
            commands_apps::delete_app_folder,
            commands_apps::add_custom_app_shortcut,
            commands_apps::move_app_to_folder,
            commands_apps::toggle_pin_app,
            commands_apps::delete_app_shortcut,
            commands_apps::launch_app_shortcut,
            commands_apps::launch_app_shortcut_with_mode,
            commands_apps::open_app_shortcut_location,
            commands_apps::toggle_windows_desktop_icons,
            commands_apps::get_windows_desktop_icons_visible,
            commands_apps::set_windows_desktop_icons_visible,
            commands_apps::resolve_today_seasonal_theme,
            commands_apps::open_dashboard_with_view,
            // v5.0 Bespoke Cards & Direct-On-Desktop Editing
            commands_v5::list_pomodoro_presets,
            commands_v5::upsert_pomodoro_preset,
            commands_v5::delete_pomodoro_preset,
            commands_v5::set_active_pomodoro_duration,
            commands_v5::update_habit_inline,
            commands_v5::list_wellness_rituals_today,
            commands_v5::upsert_wellness_ritual,
            commands_v5::delete_wellness_ritual,
            commands_v5::log_wellness_ritual_step,
            commands_v5::list_card_visual_prefs,
            commands_v5::set_card_visual_pref,
            commands_v5::get_today_intention,
            commands_v5::upsert_today_intention,
            commands_v5::spawn_sticky_note_at,
            // v6.0 Anime Universe Audio Director & Windows EcoQoS
            commands_v6::play_anime_cue,
            commands_v6::activate_anime_theme_audio,
            commands_v6::set_theme_custom_audio_file,
            commands_v6::clear_theme_custom_audio_file,
            commands_v6::get_power_eco_settings,
            commands_v6::update_power_eco_settings,
            // v7.0 Pegboard Magnetic Snap, 3D Desk Props & Drag Physics SFX
            commands_v7::play_drag_sfx,
            commands_v7::list_desk_3d_props,
            commands_v7::upsert_desk_3d_prop,
            commands_v7::delete_desk_3d_prop,
            commands_v7::get_drag_physics_prefs,
            commands_v7::update_drag_physics_prefs,
        ])
        .events(collect_events![
            mochi_core::PomodoroTickEvent,
            mochi_core::PomodoroCompletedEvent,
            mochi_core::TasksUpdatedEvent,
            mochi_core::ProfileUpdatedEvent,
            mochi_core::SettingsUpdatedEvent,
            mochi_core::CompanionReactionEvent,
            mochi_core::PerformanceModeChangedEvent,
            mochi_core::SystemMetricsEvent,
            mochi_core::DistractionDetectedEvent,
            mochi_core::WellnessReminderEvent,
            mochi_core::DesktopPointerEvent,
            mochi_core::WorkspaceDataChangedEvent,
            mochi_core::CalendarReminderEvent,
            mochi_core::WorkAreaChangedEvent,
            mochi_core::DashboardNavigateEvent,
        ])
}

fn append_crash_log(context: &str, detail: &str) {
    let dir = MochiDb::default_data_dir();
    let _ = std::fs::create_dir_all(&dir);
    let log_path = dir.join("novawalldesk_crash.log");
    let ts = chrono::Local::now().format("%Y-%m-%d %H:%M:%S");
    let line = format!("[{ts}] [{context}] {detail}\n");
    if let Ok(mut f) = std::fs::OpenOptions::new()
        .create(true)
        .append(true)
        .open(log_path)
    {
        use std::io::Write;
        let _ = f.write_all(line.as_bytes());
    }
}

pub fn run() {
    let _ = tracing_subscriber::fmt()
        .with_env_filter("info,mochidesk=debug")
        .try_init();

    // Prevent dual-process / WorkerW races (e.g., clicking shortcut twice or setup restarts)
    if !mochi_wallpaper::acquire_single_instance_or_focus() {
        info!("Another NovaWalldesk instance is already active; focused existing window.");
        return;
    }

    // Install Windows Console Ctrl+C handler & panic hook so desktop icons ALWAYS return on any exit
    mochi_wallpaper::install_console_ctrl_handler();
    let prev_hook = std::panic::take_hook();
    std::panic::set_hook(Box::new(move |info| {
        append_crash_log("panic", &info.to_string());
        mochi_wallpaper::restore_desktop_icons_emergency();
        prev_hook(info);
    }));

    let specta_builder = build_specta_builder();

    #[cfg(debug_assertions)]
    {
        let tmp_path = std::env::temp_dir().join("novawalldesk_bindings_export.ts");
        match specta_builder.export(
            Typescript::default().bigint(BigIntExportBehavior::Number),
            &tmp_path,
        ) {
            Ok(()) => {
                if let Ok(generated) = std::fs::read_to_string(&tmp_path) {
                    let target_path = std::path::Path::new("../apps/desktop-ui/src/bindings.ts");
                    let existing = std::fs::read_to_string(target_path).unwrap_or_default();
                    if existing.replace("\r\n", "\n") != generated.replace("\r\n", "\n") {
                        if let Err(err) = std::fs::write(target_path, generated) {
                            warn!("Failed to update TypeScript bindings on startup: {err}");
                        }
                    }
                }
                let _ = std::fs::remove_file(&tmp_path);
            }
            Err(err) => {
                warn!("Failed to export TypeScript bindings on startup: {err}");
            }
        }
    }

    let db = tauri::async_runtime::block_on(async {
        let db = match MochiDb::connect_default().await {
            Ok(db) => db,
            Err(first_err) => {
                warn!("Primary DB connect failed ({first_err}); attempting safe backup & recovery");
                append_crash_log("db_connect", &first_err.to_string());
                let dir = MochiDb::default_data_dir();
                let db_path = dir.join("novawalldesk.db");
                let ts = chrono::Utc::now().timestamp();
                let corrupt_bak = dir.join(format!("novawalldesk.db.corrupt.{ts}"));
                if db_path.exists() {
                    let _ = std::fs::rename(&db_path, &corrupt_bak);
                }
                let _ = std::fs::remove_file(dir.join("novawalldesk.db-wal"));
                let _ = std::fs::remove_file(dir.join("novawalldesk.db-shm"));
                MochiDb::connect_default()
                    .await
                    .expect("connect MochiDb after recovery")
            }
        };
        let _ = db.create_rolling_backup_if_needed().await;
        db
    });
    let initial_settings = tauri::async_runtime::block_on(repos::get_settings(&db.pool))
        .unwrap_or_default();
    let initial_rules = tauri::async_runtime::block_on(repos::list_distraction_rules(&db.pool))
        .unwrap_or_default();
    let initial_power_eco = tauri::async_runtime::block_on(mochi_db::repos_v6::get_power_eco_settings(&db.pool))
        .unwrap_or_default();

    let audio = Arc::new(AudioEngine::start());
    audio.set_master_volume(initial_settings.audio.master_volume);
    audio.set_sfx_volume(initial_settings.audio.sfx_volume);

    let wallpaper_host = create_wallpaper_host();
    let hitboxes = Arc::new(HitboxRegistry::new());
    hitboxes.set_overlay_mode(OverlayClickMode::from_str(&initial_settings.overlay.click_mode));
    hitboxes.set_wallpaper_mode(WallpaperAttachMode::from_str(&initial_settings.wallpaper.layer_mode));

    let pomodoro = Arc::new(PomodoroEngine::new(&initial_settings.pomodoro));
    let settings_lock = Arc::new(RwLock::new(initial_settings));
    let rules_lock = Arc::new(RwLock::new(initial_rules));
    let perf_mode = Arc::new(RwLock::new(PerformanceMode::High60));
    let power_eco_lock = Arc::new(RwLock::new(initial_power_eco));
    let guard_state = Arc::new(FocusGuardState::new());
    let cancel_token = CancellationToken::new();

    let app_state = AppState {
        db: db.clone(),
        audio: Arc::clone(&audio),
        wallpaper_host: Arc::clone(&wallpaper_host),
        hitboxes: Arc::clone(&hitboxes),
        pomodoro: Arc::clone(&pomodoro),
        settings: Arc::clone(&settings_lock),
        rules: Arc::clone(&rules_lock),
        perf_mode: Arc::clone(&perf_mode),
        power_eco: Arc::clone(&power_eco_lock),
        guard_state: Arc::clone(&guard_state),
    };

    let invoke_handler = specta_builder.invoke_handler();
    let mount_events = specta_builder;

    let builder = protocol::register_nova_asset_protocol(tauri::Builder::default());
    builder
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_autostart::init(
            tauri_plugin_autostart::MacosLauncher::LaunchAgent,
            None,
        ))
        .plugin(
            tauri_plugin_global_shortcut::Builder::new()
                .with_handler(|app, shortcut, event| {
                    if event.state != ShortcutState::Pressed {
                        return;
                    }
                    let ctrl_shift_k = Shortcut::new(Some(Modifiers::CONTROL | Modifiers::SHIFT), Code::KeyK);
                    let ctrl_shift_o = Shortcut::new(Some(Modifiers::CONTROL | Modifiers::SHIFT), Code::KeyO);
                    let ctrl_shift_w = Shortcut::new(Some(Modifiers::CONTROL | Modifiers::SHIFT), Code::KeyW);
                    let ctrl_shift_p = Shortcut::new(Some(Modifiers::CONTROL | Modifiers::SHIFT), Code::KeyP);

                    let state = app.state::<AppState>();
                    if shortcut == &ctrl_shift_k {
                        toggle_command_palette(app);
                    } else if shortcut == &ctrl_shift_o {
                        let mut cfg = state.settings.read().clone();
                        cfg.overlay.enabled = !cfg.overlay.enabled;
                        *state.settings.write() = cfg.clone();
                        if let Some(ov) = app.get_webview_window("pet-overlay") {
                            if cfg.overlay.enabled {
                                let _ = ov.show();
                            } else {
                                let _ = ov.hide();
                            }
                        }
                    } else if shortcut == &ctrl_shift_w {
                        let next = !state.hitboxes.is_wallpaper_interactive();
                        let _ = commands::set_wallpaper_interactive_mode(app.clone(), state, next);
                    } else if shortcut == &ctrl_shift_p {
                        let pomo = state.pomodoro.pause_or_resume();
                        let _ = PomodoroTickEvent { state: pomo }.emit(app);
                    }
                })
                .build(),
        )
        .manage(app_state)
        .invoke_handler(invoke_handler)
        .on_window_event(|window, event| {
            let label = window.label();
            if let WindowEvent::CloseRequested { api, .. } = event {
                if label == "dashboard" || label == "command-palette" {
                    api.prevent_close();
                    let _ = window.hide();
                }
            } else if let WindowEvent::Focused(true) = event {
                if label == "wallpaper-primary" {
                    let state = window.app_handle().state::<AppState>();
                    if !state.hitboxes.is_wallpaper_interactive() {
                        if let Some(wp) = window.app_handle().get_webview_window("wallpaper-primary") {
                            state.wallpaper_host.pin_wallpaper_to_bottom(&wp);
                        }
                    }
                }
            }
        })
        .setup(move |app| {
            mount_events.mount_events(app);
            let handle = app.handle().clone();

            if let Err(e) = setup_tray(&handle) {
                warn!("Tray icon setup failed: {e}");
            }

            // Register global shortcuts softly (never fail app startup if another app holds a key)
            for sc in [
                Shortcut::new(Some(Modifiers::CONTROL | Modifiers::SHIFT), Code::KeyK),
                Shortcut::new(Some(Modifiers::CONTROL | Modifiers::SHIFT), Code::KeyO),
                Shortcut::new(Some(Modifiers::CONTROL | Modifiers::SHIFT), Code::KeyW),
                Shortcut::new(Some(Modifiers::CONTROL | Modifiers::SHIFT), Code::KeyP),
            ] {
                if let Err(e) = handle.global_shortcut().register(sc) {
                    warn!("Could not register global shortcut {:?}: {e}", sc);
                }
            }

            // Attach wallpaper & configure non-blocking Always-On-Top overlay
            let monitors = wallpaper_host.enumerate_monitors();
            if let Some(mon) = monitors.first() {
                if let Some(wp) = handle.get_webview_window("wallpaper-primary") {
                    let mode = hitboxes.wallpaper_mode();
                    match wallpaper_host.attach_wallpaper(&wp, mon, mode) {
                        Ok(how) => info!(how = %how, "Wallpaper attached"),
                        Err(e) => warn!("Wallpaper attach error: {e}"),
                    }
                }
                if let Some(ov) = handle.get_webview_window("pet-overlay") {
                    if let Err(e) = wallpaper_host.configure_overlay(&ov, mon) {
                        warn!("Overlay configure error: {e}");
                    }
                    if !settings_lock.read().overlay.enabled {
                        let _ = ov.hide();
                    }
                }
            }

            if let Err(e) = wallpaper_host.start_input_router(handle.clone(), Arc::clone(&hitboxes)) {
                warn!("Input router error: {e}");
            }

            // Apply Clean Desktop Mode automatically (safely restored on Exit/Panic/Tray)
            let should_hide_os_icons = {
                let mut cfg = settings_lock.write();
                if !cfg.wallpaper.desktop_icons_preference_set {
                    cfg.wallpaper.desktop_vault_hide_os_icons = true;
                }
                cfg.wallpaper.desktop_vault_hide_os_icons
            };
            if should_hide_os_icons && std::env::var("NOVADESK_SMOKE_KEEP_OS_ICONS").is_err() {
                let _ = wallpaper_host.set_desktop_icons_visible(false);
            }

            // Start desktop app shortcut scan & native icon extraction immediately at process startup
            let bg_db = db.clone();
            let bg_handle = handle.clone();
            tauri::async_runtime::spawn(async move {
                let mut list = mochi_db::repos_apps::list_app_shortcuts(&bg_db.pool)
                    .await
                    .unwrap_or_default();
                if list.is_empty() {
                    if let Ok(scanned) = commands_apps::scan_desktop_into_pool(&bg_db).await {
                        list = scanned;
                    }
                } else {
                    let data_dir = MochiDb::default_data_dir();
                    if commands_apps::extract_missing_windows_icons(&data_dir, &list).await {
                        let _ = mochi_core::WorkspaceDataChangedEvent {
                            scope: "apps".into(),
                        }
                        .emit(&bg_handle);
                    }
                }
                let _ = list.len();
            });

            // Start Rust background daemons using Tauri's async runtime
            tauri::async_runtime::spawn({
                let handle = handle.clone();
                let db = db.clone();
                let settings_lock = Arc::clone(&settings_lock);
                let rules_lock = Arc::clone(&rules_lock);
                let pomodoro = Arc::clone(&pomodoro);
                let perf_mode = Arc::clone(&perf_mode);
                let power_eco_lock = Arc::clone(&power_eco_lock);
                let guard_state = Arc::clone(&guard_state);
                let audio = Arc::clone(&audio);
                let cancel = cancel_token.clone();

                async move {
                    perf::spawn_performance_guardian(
                        handle.clone(),
                        Arc::clone(&settings_lock),
                        power_eco_lock,
                        perf_mode,
                        cancel.clone(),
                    );
                    focus_guard::spawn_focus_guard(
                        handle.clone(),
                        db.clone(),
                        Arc::clone(&settings_lock),
                        rules_lock,
                        Arc::clone(&pomodoro),
                        guard_state,
                        cancel.clone(),
                    );
                    wellness::spawn_wellness_daemon(
                        handle.clone(),
                        Arc::clone(&settings_lock),
                        cancel.clone(),
                    );
                    mochi_calendar_sync::reminder::spawn_calendar_reminder_daemon(
                        handle.clone(),
                        db.clone(),
                        cancel.clone(),
                    );

                    // 1-second Pomodoro ticker loop
                    let mut ticker = tokio::time::interval(Duration::from_secs(1));
                    loop {
                        tokio::select! {
                            _ = cancel.cancelled() => break,
                            _ = ticker.tick() => {
                                let cfg = settings_lock.read().clone();
                                let (pomo_state, completed) = pomodoro.tick_one_second(&cfg.pomodoro);
                                if pomo_state.is_running {
                                    let _ = PomodoroTickEvent { state: pomo_state.clone() }.emit(&handle);
                                }
                                if let Some(comp) = completed {
                                    if cfg.audio.sfx_enabled {
                                        audio.play_sfx("pomo_finish");
                                    }
                                    if cfg.audio.auto_duck_on_break {
                                        if comp.next_recommended_mode.is_break() {
                                            audio.duck_for_break();
                                        } else {
                                            audio.restore_for_focus();
                                        }
                                    }
                                    if let Ok((_session, profile)) = repos::record_focus_session(
                                        &db.pool,
                                        comp.task_id,
                                        comp.mode.as_str(),
                                        comp.planned_sec,
                                        comp.actual_sec,
                                        comp.coins_earned,
                                        comp.xp_earned,
                                        comp.started_at,
                                        comp.ended_at,
                                    ).await {
                                        let _ = ProfileUpdatedEvent { profile }.emit(&handle);
                                    }
                                    let _ = PomodoroCompletedEvent {
                                        mode: comp.mode.as_str().into(),
                                        actual_duration_sec: comp.actual_sec,
                                        coins_earned: comp.coins_earned,
                                        xp_earned: comp.xp_earned,
                                        next_mode: comp.next_recommended_mode.as_str().into(),
                                        next_sec: comp.next_recommended_sec,
                                    }.emit(&handle);
                                    let _ = CompanionReactionEvent {
                                        reaction: if comp.next_recommended_mode.is_break() { "break".into() } else { "celebrate".into() },
                                        message: Some(format!("Session complete! +{} Focus Coins!", comp.coins_earned)),
                                    }.emit(&handle);
                                }
                            }
                        }
                    }
                }
            });

            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("error while building NovaWalldesk")
        .run(|_app_handle, event| {
            if matches!(
                event,
                tauri::RunEvent::ExitRequested { .. } | tauri::RunEvent::Exit
            ) {
                mochi_wallpaper::restore_desktop_icons_emergency();
            }
        });
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn export_bindings() {
        build_specta_builder()
            .export(
                Typescript::default().bigint(BigIntExportBehavior::Number),
                "../apps/desktop-ui/src/bindings.ts",
            )
            .expect("Failed to export TypeScript bindings");
    }
}

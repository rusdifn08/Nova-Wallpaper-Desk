use std::io::Read;
use std::path::PathBuf;

use mochi_core::ics::{export_tasks_to_ics, parse_ics_to_tasks};
use mochi_core::parser::{parse_command_input, parse_quick_task, CommandAction};
use mochi_core::{
    shop_catalog, AnalyticsSummary, AppActivityHourly, AppSettings, AudioEngineSnapshot,
    BootstrapPayload, CompanionInventoryItem, CompanionReactionEvent, Countdown, CreateTaskInput,
    DailyCheckin, DistractionRule, DomainError, Habit, HitboxRect, MonitorInfo, Note,
    PomodoroMode, PomodoroState, PomodoroTickEvent, ProfileUpdatedEvent, Project, SearchResult,
    SettingsUpdatedEvent, SoundTrackConfig, SoundscapePreset, Task, TasksUpdatedEvent,
    ThemeManifest, UpdateTaskInput, UserProfile, WellnessSummary, WidgetInstance,
    WorkspaceDataChangedEvent, WorkspaceProfile,
};
use mochi_db::{repos, repos_apps, repos_v2, repos_v3, repos_v5, repos_v6, repos_v7, vault, MochiDb};
use mochi_wallpaper::{OverlayClickMode, WallpaperAttachMode};
use tauri::{AppHandle, Manager, State};
use tauri_plugin_autostart::ManagerExt;
use tauri_specta::Event;

use crate::state::AppState;
use crate::tray::{show_dashboard, toggle_command_palette};

// ============================================================================
// BOOTSTRAP & WINDOWS
// ============================================================================

#[tauri::command]
#[specta::specta]
pub async fn get_bootstrap_state(
    app: AppHandle,
    state: State<'_, AppState>,
) -> Result<BootstrapPayload, DomainError> {
    let profile = repos::get_profile(&state.db.pool).await?;
    let inventory = repos::list_inventory(&state.db.pool).await?;
    let achievements = repos::list_achievements(&state.db.pool).await?;
    let settings = state.settings.read().clone();
    let projects = repos::list_projects(&state.db.pool).await?;
    let tasks = repos::list_tasks(&state.db.pool).await?;
    let habits = repos::list_habits(&state.db.pool).await?;
    let notes = repos::list_notes(&state.db.pool).await?;
    let checkin = repos::get_today_checkin(&state.db.pool).await?;
    let wellness = repos::get_wellness_summary(&state.db.pool).await?;
    let countdowns = repos::list_countdowns(&state.db.pool).await?;
    let profiles = repos::list_workspace_profiles(&state.db.pool).await?;
    let widgets = repos::list_widgets(&state.db.pool).await?;
    let sound_presets = repos::list_sound_presets(&state.db.pool).await?;
    let distraction_rules = repos::list_distraction_rules(&state.db.pool).await?;
    let custom_themes = repos::list_custom_themes(&state.db.pool).await?;

    let today_key = chrono::Local::now().format("%Y-%m-%d").to_string();
    let month_key = chrono::Local::now().format("%Y-%m").to_string();
    let roaming_pet = repos_v2::get_roaming_pet_config(&state.db.pool).await?;
    let today_journal = repos_v2::get_journal_page(&state.db.pool, &today_key).await?;
    let monthly_note = repos_v2::get_monthly_note(&state.db.pool, &month_key).await?;
    let calendar_sources = repos_v2::list_calendar_sources(&state.db.pool).await?;
    let calendar_events = repos_v2::list_calendar_events(&state.db.pool).await?;
    let poster_quotes = repos_v2::list_poster_quotes(&state.db.pool).await?;
    let daily_progress = repos_v2::get_daily_progress_stats(&state.db.pool).await?;
    let work_area = state.wallpaper_host.get_monitor_work_area(&settings.wallpaper.selected_monitor_id);

    // v3.0 NovaWalldesk payload hydration
    let user_photos = repos_v3::list_user_photos(&state.db.pool).await?;
    let photo_slots = repos_v3::list_photo_slots(&state.db.pool, None).await?;
    let decorative_stickers = repos_v3::list_decorative_stickers(&state.db.pool).await?;
    let calendar_subcalendars = repos_v3::list_calendar_subcalendars(&state.db.pool).await?;
    let favorite_theme_ids = repos_v3::list_favorite_theme_ids(&state.db.pool).await?;
    let dismissed_seasons = repos_v3::list_dismissed_seasons(&state.db.pool).await?;
    let auto_backup_status =
        repos_v3::get_auto_backup_status(&MochiDb::default_data_dir(), &state.db.pool).await?;

    // v4.0 App Manager & Genre Folders (populate cached icon URLs + extract missing icons non-blocking)
    let data_dir = MochiDb::default_data_dir();
    let app_folders = repos_apps::list_app_folders(&state.db.pool).await?;
    let mut app_shortcuts = repos_apps::list_app_shortcuts(&state.db.pool).await?;
    if app_shortcuts.is_empty() {
        app_shortcuts = crate::commands_apps::scan_desktop_into_pool(&state.db)
            .await
            .unwrap_or_default();
    } else {
        crate::commands_apps::populate_shortcut_icon_urls(&data_dir, &mut app_shortcuts);
        if app_shortcuts.iter().any(|s| s.icon_url.is_none() && !s.target_path.to_ascii_lowercase().ends_with(".url")) {
            crate::commands_apps::spawn_background_icon_extraction(app.clone(), app_shortcuts.clone());
        }
    }

    // v5.0 Editable Pomodoro Presets, Wellness Rituals, Visual Prefs & Today Intention
    let pomodoro_presets = repos_v5::list_pomodoro_presets(&state.db.pool).await?;
    let wellness_rituals = repos_v5::list_wellness_rituals_today(&state.db.pool, &today_key).await?;
    let card_visual_prefs = repos_v5::list_card_visual_prefs(&state.db.pool).await?;
    let today_intention = repos_v5::get_today_intention(&state.db.pool, &today_key).await?;

    // v6.0 Anime Theme Audio Overrides & Power EcoQoS Settings
    let theme_audio_overrides = repos_v6::list_theme_audio_overrides(&state.db.pool).await?;
    let power_eco_settings = state.power_eco.read().clone();

    // v7.0 Pegboard 3D Desk Props & Drag Physics Preferences
    let desk_3d_props = repos_v7::list_desk_3d_props(&state.db.pool).await?;
    let drag_physics_prefs = repos_v7::get_drag_physics_prefs(&state.db.pool).await?;

    Ok(BootstrapPayload {
        profile,
        inventory,
        shop_catalog: shop_catalog(),
        achievements,
        settings,
        projects,
        tasks,
        habits,
        notes,
        checkin,
        wellness,
        countdowns,
        profiles,
        widgets,
        sound_presets,
        distraction_rules,
        pomodoro: state.pomodoro.snapshot(),
        performance_mode: *state.perf_mode.read(),
        audio: state.audio.snapshot(),
        monitors: state.wallpaper_host.enumerate_monitors(),
        custom_themes,
        roaming_pet,
        today_journal,
        monthly_note,
        calendar_sources,
        calendar_events,
        poster_quotes,
        daily_progress,
        work_area,
        user_photos,
        photo_slots,
        decorative_stickers,
        calendar_subcalendars,
        favorite_theme_ids,
        dismissed_seasons,
        auto_backup_status,
        app_folders,
        app_shortcuts,
        pomodoro_presets,
        wellness_rituals,
        card_visual_prefs,
        today_intention,
        theme_audio_overrides,
        power_eco_settings,
        desk_3d_props,
        drag_physics_prefs,
    })
}

#[tauri::command]
#[specta::specta]
pub fn open_dashboard_window(app: AppHandle) -> Result<(), DomainError> {
    show_dashboard(&app);
    Ok(())
}

#[tauri::command]
#[specta::specta]
pub fn hide_command_palette(app: AppHandle) -> Result<(), DomainError> {
    if let Some(win) = app.get_webview_window("command-palette") {
        let _ = win.hide();
    }
    Ok(())
}

// ============================================================================
// SETTINGS, WALLPAPER & ALWAYS-ON-TOP OVERLAY CONTROLS
// ============================================================================

#[tauri::command]
#[specta::specta]
pub async fn update_app_settings(
    app: AppHandle,
    state: State<'_, AppState>,
    settings: AppSettings,
) -> Result<AppSettings, DomainError> {
    let saved = repos::save_settings(&state.db.pool, &settings).await?;
    let prev = state.settings.read().clone();
    *state.settings.write() = saved.clone();

    state
        .hitboxes
        .set_overlay_mode(OverlayClickMode::from_str(&saved.overlay.click_mode));
    let wp_mode = WallpaperAttachMode::from_str(&saved.wallpaper.layer_mode);
    state.hitboxes.set_wallpaper_mode(wp_mode);

    // Apply wallpaper attachment changes if layer mode or monitor changed
    if prev.wallpaper.layer_mode != saved.wallpaper.layer_mode
        || prev.wallpaper.selected_monitor_id != saved.wallpaper.selected_monitor_id
    {
        if let Some(wp) = app.get_webview_window("wallpaper-primary") {
            let monitors = state.wallpaper_host.enumerate_monitors();
            let mon = monitors
                .iter()
                .find(|m| m.id == saved.wallpaper.selected_monitor_id)
                .or_else(|| monitors.first());
            if let Some(m) = mon {
                let _ = state.wallpaper_host.attach_wallpaper(&wp, m, wp_mode);
            }
        }
    }

    // Apply overlay visibility immediately
    if let Some(ov) = app.get_webview_window("pet-overlay") {
        if saved.overlay.enabled {
            let _ = ov.show();
        } else {
            let _ = ov.hide();
        }
    }

    // Apply audio volume changes
    state.audio.set_master_volume(saved.audio.master_volume);
    state.audio.set_sfx_volume(saved.audio.sfx_volume);

    // Apply autostart preference
    if prev.accessibility.autostart_with_os != saved.accessibility.autostart_with_os {
        let mgr = app.autolaunch();
        if saved.accessibility.autostart_with_os {
            let _ = mgr.enable();
        } else {
            let _ = mgr.disable();
        }
    }

    let _ = SettingsUpdatedEvent {
        settings: saved.clone(),
    }
    .emit(&app);
    Ok(saved)
}

#[tauri::command]
#[specta::specta]
pub fn sync_wallpaper_hitboxes(
    state: State<'_, AppState>,
    monitor_id: String,
    boxes: Vec<HitboxRect>,
) -> Result<(), DomainError> {
    state.hitboxes.update_wallpaper_hitboxes(&monitor_id, boxes);
    Ok(())
}

#[tauri::command]
#[specta::specta]
pub fn sync_overlay_hitboxes(
    state: State<'_, AppState>,
    monitor_id: String,
    boxes: Vec<HitboxRect>,
) -> Result<(), DomainError> {
    state.hitboxes.update_overlay_hitboxes(&monitor_id, boxes);
    Ok(())
}

#[tauri::command]
#[specta::specta]
pub fn set_wallpaper_interactive_mode(
    app: AppHandle,
    state: State<'_, AppState>,
    enabled: bool,
) -> Result<bool, DomainError> {
    state.hitboxes.set_wallpaper_interactive(enabled);
    if let Some(wp) = app.get_webview_window("wallpaper-primary") {
        let monitors = state.wallpaper_host.enumerate_monitors();
        if let Some(mon) = monitors.first() {
            if enabled {
                state.wallpaper_host.detach_wallpaper(&wp)?;
                let _ = wp.set_always_on_top(true);
                let _ = wp.set_focus();
            } else {
                let _ = wp.set_always_on_top(false);
                let mode = state.hitboxes.wallpaper_mode();
                let _ = state.wallpaper_host.attach_wallpaper(&wp, mon, mode);
            }
        }
    }
    Ok(enabled)
}

#[tauri::command]
#[specta::specta]
pub fn list_monitors(state: State<'_, AppState>) -> Result<Vec<MonitorInfo>, DomainError> {
    Ok(state.wallpaper_host.enumerate_monitors())
}

// ============================================================================
// WORKSPACE PROFILES & WIDGET LAYOUT
// ============================================================================

#[tauri::command]
#[specta::specta]
pub async fn save_workspace_profile(
    app: AppHandle,
    state: State<'_, AppState>,
    name: String,
    icon_name: String,
    theme_id: String,
    weather_override: String,
    time_override: String,
) -> Result<WorkspaceProfile, DomainError> {
    let prof = repos::save_workspace_profile(
        &state.db.pool,
        name,
        icon_name,
        theme_id,
        weather_override,
        time_override,
    )
    .await?;
    let _ = WorkspaceDataChangedEvent { scope: "profiles".into() }.emit(&app);
    Ok(prof)
}

#[tauri::command]
#[specta::specta]
pub async fn activate_workspace_profile(
    app: AppHandle,
    state: State<'_, AppState>,
    profile_id: String,
) -> Result<AppSettings, DomainError> {
    let (prof, new_settings) = repos::activate_workspace_profile(&state.db.pool, &profile_id).await?;
    *state.settings.write() = new_settings.clone();

    if let Some(preset_id) = prof.sound_preset_id {
        let presets = repos::list_sound_presets(&state.db.pool).await?;
        if let Some(pr) = presets.into_iter().find(|p| p.id == preset_id) {
            state.audio.apply_preset(pr.master_volume, pr.tracks);
        }
    }

    let _ = SettingsUpdatedEvent { settings: new_settings.clone() }.emit(&app);
    let _ = WorkspaceDataChangedEvent { scope: "profiles".into() }.emit(&app);
    let _ = WorkspaceDataChangedEvent { scope: "widgets".into() }.emit(&app);
    Ok(new_settings)
}

#[tauri::command]
#[specta::specta]
pub async fn upsert_widget_instance(
    app: AppHandle,
    state: State<'_, AppState>,
    widget: WidgetInstance,
) -> Result<WidgetInstance, DomainError> {
    let saved = repos::upsert_widget(&state.db.pool, widget).await?;
    let _ = WorkspaceDataChangedEvent { scope: "widgets".into() }.emit(&app);
    Ok(saved)
}

// ============================================================================
// POMODORO ENGINE
// ============================================================================

#[tauri::command]
#[specta::specta]
pub fn start_pomodoro(
    app: AppHandle,
    state: State<'_, AppState>,
    mode: PomodoroMode,
    custom_minutes: Option<i64>,
    task_id: Option<String>,
    task_title: Option<String>,
) -> Result<PomodoroState, DomainError> {
    let cfg = state.settings.read().clone();
    let pomo = state
        .pomodoro
        .start(mode, custom_minutes, task_id, task_title, &cfg.pomodoro);
    if cfg.audio.sfx_enabled {
        state.audio.play_sfx("pomo_start");
    }
    if cfg.audio.auto_play_with_pomodoro && !mode.is_break() {
        state.audio.restore_for_focus();
    }
    let _ = PomodoroTickEvent { state: pomo.clone() }.emit(&app);
    let _ = CompanionReactionEvent {
        reaction: if mode.is_break() { "break".into() } else { "focusing".into() },
        message: Some(if mode.is_break() {
            "Time for a cozy tea break!".into()
        } else {
            "Let's focus together!".into()
        }),
    }
    .emit(&app);
    Ok(pomo)
}

#[tauri::command]
#[specta::specta]
pub fn pause_resume_pomodoro(app: AppHandle, state: State<'_, AppState>) -> Result<PomodoroState, DomainError> {
    let pomo = state.pomodoro.pause_or_resume();
    let _ = PomodoroTickEvent { state: pomo.clone() }.emit(&app);
    Ok(pomo)
}

#[tauri::command]
#[specta::specta]
pub fn extend_pomodoro(
    app: AppHandle,
    state: State<'_, AppState>,
    extra_minutes: i64,
) -> Result<PomodoroState, DomainError> {
    let pomo = state.pomodoro.extend_minutes(extra_minutes);
    let _ = PomodoroTickEvent { state: pomo.clone() }.emit(&app);
    Ok(pomo)
}

#[tauri::command]
#[specta::specta]
pub async fn stop_pomodoro(app: AppHandle, state: State<'_, AppState>) -> Result<PomodoroState, DomainError> {
    let cfg = state.settings.read().pomodoro.clone();
    let (pomo, completion) = state.pomodoro.stop_or_finish(&cfg);
    if let Some(comp) = completion {
        let (_session, profile) = repos::record_focus_session(
            &state.db.pool,
            comp.task_id,
            comp.mode.as_str(),
            comp.planned_sec,
            comp.actual_sec,
            comp.coins_earned,
            comp.xp_earned,
            comp.started_at,
            comp.ended_at,
        )
        .await?;
        let _ = ProfileUpdatedEvent { profile }.emit(&app);
        let _ = TasksUpdatedEvent {
            reason: "session_recorded".into(),
            completed_task: None,
        }
        .emit(&app);
    }
    let _ = PomodoroTickEvent { state: pomo.clone() }.emit(&app);
    let _ = CompanionReactionEvent {
        reaction: "idle".into(),
        message: None,
    }
    .emit(&app);
    Ok(pomo)
}

// ============================================================================
// PROJECTS, TASKS & NLP QUICK-CAPTURE
// ============================================================================

#[tauri::command]
#[specta::specta]
pub async fn create_project(
    app: AppHandle,
    state: State<'_, AppState>,
    name: String,
    color_hex: String,
    icon_name: String,
) -> Result<Project, DomainError> {
    let proj = repos::create_project(&state.db.pool, name, color_hex, icon_name).await?;
    let _ = TasksUpdatedEvent {
        reason: "project_created".into(),
        completed_task: None,
    }
    .emit(&app);
    Ok(proj)
}

#[tauri::command]
#[specta::specta]
pub async fn create_task(
    app: AppHandle,
    state: State<'_, AppState>,
    input: CreateTaskInput,
) -> Result<Task, DomainError> {
    let task = repos::create_task(&state.db.pool, input).await?;
    let _ = TasksUpdatedEvent {
        reason: "created".into(),
        completed_task: None,
    }
    .emit(&app);
    Ok(task)
}

#[tauri::command]
#[specta::specta]
pub async fn quick_capture_task(
    app: AppHandle,
    state: State<'_, AppState>,
    raw_input: String,
) -> Result<Task, DomainError> {
    let parsed = parse_quick_task(&raw_input);
    let projects = repos::list_projects(&state.db.pool).await?;
    let matched_project = parsed.project_hint.as_ref().and_then(|hint| {
        projects
            .iter()
            .find(|p| p.name.to_lowercase().contains(hint))
            .map(|p| p.id.clone())
    });

    let task = repos::create_task(
        &state.db.pool,
        CreateTaskInput {
            title: parsed.title,
            project_id: matched_project,
            parent_task_id: None,
            description_md: None,
            status: Some("todo".into()),
            priority: Some(parsed.priority),
            quest_type: Some(if parsed.priority <= 2 { "main".into() } else { "side".into() }),
            estimated_pomodoros: Some(parsed.estimated_pomodoros),
            due_at: parsed.due_at,
            scheduled_start_at: None,
            scheduled_end_at: None,
            recurrence_rule: None,
            tags: parsed.tags,
        },
    )
    .await?;

    let _ = TasksUpdatedEvent {
        reason: "quick_captured".into(),
        completed_task: None,
    }
    .emit(&app);
    Ok(task)
}

#[tauri::command]
#[specta::specta]
pub async fn update_task(
    app: AppHandle,
    state: State<'_, AppState>,
    input: UpdateTaskInput,
) -> Result<Task, DomainError> {
    let task = repos::update_task(&state.db.pool, input).await?;
    let _ = TasksUpdatedEvent {
        reason: "updated".into(),
        completed_task: None,
    }
    .emit(&app);
    Ok(task)
}

#[tauri::command]
#[specta::specta]
pub async fn complete_task(
    app: AppHandle,
    state: State<'_, AppState>,
    task_id: String,
) -> Result<Task, DomainError> {
    let (task, profile, coins) = repos::complete_task_atomic(&state.db.pool, &task_id).await?;
    if state.settings.read().audio.sfx_enabled {
        state.audio.play_sfx("task_complete");
    }
    let _ = ProfileUpdatedEvent { profile }.emit(&app);
    let _ = TasksUpdatedEvent {
        reason: "completed".into(),
        completed_task: Some(task.clone()),
    }
    .emit(&app);
    let _ = CompanionReactionEvent {
        reaction: "celebrate".into(),
        message: Some(format!("Yay! +{coins} Focus Coins earned!")),
    }
    .emit(&app);
    Ok(task)
}

#[tauri::command]
#[specta::specta]
pub async fn delete_task(
    app: AppHandle,
    state: State<'_, AppState>,
    task_id: String,
) -> Result<(), DomainError> {
    repos::delete_task(&state.db.pool, &task_id).await?;
    let _ = TasksUpdatedEvent {
        reason: "deleted".into(),
        completed_task: None,
    }
    .emit(&app);
    Ok(())
}

// ============================================================================
// HABITS & LIVING GARDEN
// ============================================================================

#[tauri::command]
#[specta::specta]
pub async fn create_habit(
    app: AppHandle,
    state: State<'_, AppState>,
    title: String,
    habit_type: String,
    target_value: f64,
    unit_label: String,
    color_hex: String,
    linked_plant_slot: Option<String>,
) -> Result<Habit, DomainError> {
    let h = repos::create_habit(
        &state.db.pool,
        title,
        habit_type,
        target_value,
        unit_label,
        color_hex,
        linked_plant_slot,
    )
    .await?;
    let _ = WorkspaceDataChangedEvent { scope: "habits".into() }.emit(&app);
    Ok(h)
}

#[tauri::command]
#[specta::specta]
pub async fn log_habit_today(
    app: AppHandle,
    state: State<'_, AppState>,
    habit_id: String,
    delta_or_value: f64,
    use_freeze: bool,
) -> Result<Habit, DomainError> {
    let (habit, profile) =
        repos::log_habit_today(&state.db.pool, &habit_id, delta_or_value, use_freeze).await?;
    if habit.today_completed && state.settings.read().audio.sfx_enabled {
        state.audio.play_sfx("task_complete");
    }
    let _ = ProfileUpdatedEvent { profile }.emit(&app);
    let _ = WorkspaceDataChangedEvent { scope: "habits".into() }.emit(&app);
    Ok(habit)
}

#[tauri::command]
#[specta::specta]
pub async fn delete_habit(
    app: AppHandle,
    state: State<'_, AppState>,
    habit_id: String,
) -> Result<(), DomainError> {
    repos::delete_habit(&state.db.pool, &habit_id).await?;
    let _ = WorkspaceDataChangedEvent { scope: "habits".into() }.emit(&app);
    Ok(())
}

// ============================================================================
// NOTES, WELLNESS, CHECK-IN & COUNTDOWNS
// ============================================================================

#[derive(serde::Deserialize, specta::Type)]
pub struct UpsertNoteInput {
    pub id: Option<String>,
    pub title: String,
    pub content_md: String,
    pub note_type: String,
    pub paper_style: String,
    pub is_pinned: bool,
    pub pos_x: Option<f64>,
    pub pos_y: Option<f64>,
    pub width: Option<f64>,
    pub height: Option<f64>,
    pub rotation_deg: Option<f64>,
}

#[tauri::command]
#[specta::specta]
pub async fn upsert_note(
    app: AppHandle,
    state: State<'_, AppState>,
    input: UpsertNoteInput,
) -> Result<Note, DomainError> {
    let note = repos::upsert_note(
        &state.db.pool,
        input.id,
        input.title,
        input.content_md,
        input.note_type,
        input.paper_style,
        input.is_pinned,
        input.pos_x,
        input.pos_y,
        input.width,
        input.height,
        input.rotation_deg,
    )
    .await?;
    let _ = WorkspaceDataChangedEvent { scope: "notes".into() }.emit(&app);
    Ok(note)
}

#[tauri::command]
#[specta::specta]
pub async fn delete_note(
    app: AppHandle,
    state: State<'_, AppState>,
    note_id: String,
) -> Result<(), DomainError> {
    repos::delete_note(&state.db.pool, &note_id).await?;
    let _ = WorkspaceDataChangedEvent { scope: "notes".into() }.emit(&app);
    Ok(())
}

#[tauri::command]
#[specta::specta]
pub async fn log_wellness(
    app: AppHandle,
    state: State<'_, AppState>,
    log_type: String,
    value_numeric: f64,
) -> Result<WellnessSummary, DomainError> {
    let summary = repos::log_wellness(&state.db.pool, &log_type, value_numeric).await?;
    if log_type == "water" && state.settings.read().audio.sfx_enabled {
        state.audio.play_sfx("water_drop");
    }
    let _ = WorkspaceDataChangedEvent { scope: "wellness".into() }.emit(&app);
    Ok(summary)
}

#[tauri::command]
#[specta::specta]
pub async fn save_daily_checkin(
    app: AppHandle,
    state: State<'_, AppState>,
    morning_intention: String,
    evening_reflection: String,
    mood_code: Option<String>,
    energy_level: Option<i64>,
    gratitude_json: String,
) -> Result<DailyCheckin, DomainError> {
    let ci = repos::save_today_checkin(
        &state.db.pool,
        morning_intention,
        evening_reflection,
        mood_code,
        energy_level,
        gratitude_json,
    )
    .await?;
    let _ = WorkspaceDataChangedEvent { scope: "checkin".into() }.emit(&app);
    Ok(ci)
}

#[tauri::command]
#[specta::specta]
pub async fn create_countdown(
    app: AppHandle,
    state: State<'_, AppState>,
    title: String,
    target_at: i64,
    color_hex: String,
    icon_name: String,
) -> Result<Countdown, DomainError> {
    let cd = repos::create_countdown(&state.db.pool, title, target_at, color_hex, icon_name).await?;
    let _ = WorkspaceDataChangedEvent { scope: "countdowns".into() }.emit(&app);
    Ok(cd)
}

#[tauri::command]
#[specta::specta]
pub async fn delete_countdown(
    app: AppHandle,
    state: State<'_, AppState>,
    id: String,
) -> Result<(), DomainError> {
    repos::delete_countdown(&state.db.pool, &id).await?;
    let _ = WorkspaceDataChangedEvent { scope: "countdowns".into() }.emit(&app);
    Ok(())
}

// ============================================================================
// AUDIO MIXER, SOUNDSCAPES & LOCAL MUSIC
// ============================================================================

#[tauri::command]
#[specta::specta]
pub fn set_audio_master_volume(
    app: AppHandle,
    state: State<'_, AppState>,
    volume: f64,
) -> Result<AudioEngineSnapshot, DomainError> {
    state.audio.set_master_volume(volume);
    let snap = state.audio.snapshot();
    let _ = WorkspaceDataChangedEvent { scope: "audio".into() }.emit(&app);
    Ok(snap)
}

#[tauri::command]
#[specta::specta]
pub fn set_audio_track(
    app: AppHandle,
    state: State<'_, AppState>,
    config: SoundTrackConfig,
) -> Result<AudioEngineSnapshot, DomainError> {
    state.audio.set_track(config);
    let snap = state.audio.snapshot();
    let _ = WorkspaceDataChangedEvent { scope: "audio".into() }.emit(&app);
    Ok(snap)
}

#[tauri::command]
#[specta::specta]
pub fn apply_sound_preset(
    app: AppHandle,
    state: State<'_, AppState>,
    master_volume: f64,
    tracks: Vec<SoundTrackConfig>,
) -> Result<AudioEngineSnapshot, DomainError> {
    state.audio.apply_preset(master_volume, tracks);
    let snap = state.audio.snapshot();
    let _ = WorkspaceDataChangedEvent { scope: "audio".into() }.emit(&app);
    Ok(snap)
}

#[tauri::command]
#[specta::specta]
pub async fn save_sound_preset(
    app: AppHandle,
    state: State<'_, AppState>,
    name: String,
    master_volume: f64,
    tracks: Vec<SoundTrackConfig>,
) -> Result<SoundscapePreset, DomainError> {
    let preset = repos::save_sound_preset(&state.db.pool, name, master_volume, tracks).await?;
    let _ = WorkspaceDataChangedEvent { scope: "audio".into() }.emit(&app);
    Ok(preset)
}

#[tauri::command]
#[specta::specta]
pub fn play_ui_sfx(state: State<'_, AppState>, cue: String) -> Result<(), DomainError> {
    if state.settings.read().audio.sfx_enabled {
        state.audio.play_sfx(&cue);
    }
    Ok(())
}

#[tauri::command]
#[specta::specta]
pub fn scan_local_music(
    app: AppHandle,
    state: State<'_, AppState>,
    folder_path: String,
) -> Result<AudioEngineSnapshot, DomainError> {
    let _ = state.audio.scan_music_folder(&folder_path);
    let snap = state.audio.snapshot();
    let _ = WorkspaceDataChangedEvent { scope: "audio".into() }.emit(&app);
    Ok(snap)
}

#[tauri::command]
#[specta::specta]
pub fn play_local_music_index(
    app: AppHandle,
    state: State<'_, AppState>,
    index: usize,
) -> Result<AudioEngineSnapshot, DomainError> {
    let snap = state.audio.play_local_track(index)?;
    let _ = WorkspaceDataChangedEvent { scope: "audio".into() }.emit(&app);
    Ok(snap)
}

#[tauri::command]
#[specta::specta]
pub fn toggle_local_music(
    app: AppHandle,
    state: State<'_, AppState>,
) -> Result<AudioEngineSnapshot, DomainError> {
    let snap = state.audio.toggle_local_playback();
    let _ = WorkspaceDataChangedEvent { scope: "audio".into() }.emit(&app);
    Ok(snap)
}

// ============================================================================
// COZY SHOP, COMPANION PETTING & PROFILE
// ============================================================================

#[tauri::command]
#[specta::specta]
pub async fn update_user_profile(
    app: AppHandle,
    state: State<'_, AppState>,
    display_name: Option<String>,
    active_companion_id: Option<String>,
    daily_focus_goal_minutes: Option<i64>,
    daily_water_goal_ml: Option<i64>,
) -> Result<UserProfile, DomainError> {
    let profile = repos::update_profile(
        &state.db.pool,
        display_name,
        active_companion_id,
        daily_focus_goal_minutes,
        daily_water_goal_ml,
    )
    .await?;
    let _ = ProfileUpdatedEvent { profile: profile.clone() }.emit(&app);
    Ok(profile)
}

#[tauri::command]
#[specta::specta]
pub async fn purchase_shop_item(
    app: AppHandle,
    state: State<'_, AppState>,
    item_key: String,
) -> Result<(UserProfile, Vec<CompanionInventoryItem>), DomainError> {
    let (profile, inv) = repos::purchase_shop_item(&state.db.pool, &item_key).await?;
    if state.settings.read().audio.sfx_enabled {
        state.audio.play_sfx("task_complete");
    }
    let _ = ProfileUpdatedEvent { profile: profile.clone() }.emit(&app);
    let _ = WorkspaceDataChangedEvent { scope: "shop".into() }.emit(&app);
    Ok((profile, inv))
}

#[tauri::command]
#[specta::specta]
pub async fn toggle_equip_item(
    app: AppHandle,
    state: State<'_, AppState>,
    item_key: String,
) -> Result<(UserProfile, Vec<CompanionInventoryItem>), DomainError> {
    let (profile, inv) = repos::toggle_equip_item(&state.db.pool, &item_key).await?;
    let _ = ProfileUpdatedEvent { profile: profile.clone() }.emit(&app);
    let _ = WorkspaceDataChangedEvent { scope: "shop".into() }.emit(&app);
    Ok((profile, inv))
}

#[tauri::command]
#[specta::specta]
pub fn pet_companion(app: AppHandle, state: State<'_, AppState>) -> Result<(), DomainError> {
    if state.settings.read().audio.sfx_enabled {
        state.audio.play_sfx("mascot_purr");
    }
    let _ = CompanionReactionEvent {
        reaction: "petted".into(),
        message: Some("Purr~ Keep going, you're doing great!".into()),
    }
    .emit(&app);
    Ok(())
}

// ============================================================================
// DISTRACTION SHIELD, ANALYTICS & FTS5 SEARCH & COMMAND PALETTE
// ============================================================================

#[tauri::command]
#[specta::specta]
pub async fn save_distraction_rule(
    app: AppHandle,
    state: State<'_, AppState>,
    rule: DistractionRule,
) -> Result<DistractionRule, DomainError> {
    let saved = repos::save_distraction_rule(&state.db.pool, rule).await?;
    let all = repos::list_distraction_rules(&state.db.pool).await?;
    *state.rules.write() = all;
    let _ = WorkspaceDataChangedEvent { scope: "rules".into() }.emit(&app);
    Ok(saved)
}

#[tauri::command]
#[specta::specta]
pub async fn delete_distraction_rule(
    app: AppHandle,
    state: State<'_, AppState>,
    id: String,
) -> Result<(), DomainError> {
    repos::delete_distraction_rule(&state.db.pool, &id).await?;
    let all = repos::list_distraction_rules(&state.db.pool).await?;
    *state.rules.write() = all;
    let _ = WorkspaceDataChangedEvent { scope: "rules".into() }.emit(&app);
    Ok(())
}

#[tauri::command]
#[specta::specta]
pub fn snooze_distraction_shield(state: State<'_, AppState>, minutes: u64) -> Result<(), DomainError> {
    state.guard_state.snooze_minutes(minutes.max(1));
    Ok(())
}

#[tauri::command]
#[specta::specta]
pub async fn get_analytics_summary(state: State<'_, AppState>) -> Result<AnalyticsSummary, DomainError> {
    repos::get_analytics_summary(&state.db.pool).await
}

#[tauri::command]
#[specta::specta]
pub async fn get_recent_activity(state: State<'_, AppState>) -> Result<Vec<AppActivityHourly>, DomainError> {
    repos::list_recent_activity(&state.db.pool).await
}

#[tauri::command]
#[specta::specta]
pub async fn purge_activity_history(state: State<'_, AppState>) -> Result<(), DomainError> {
    repos::purge_activity_history(&state.db.pool).await
}

#[tauri::command]
#[specta::specta]
pub async fn global_search(
    state: State<'_, AppState>,
    query: String,
) -> Result<Vec<SearchResult>, DomainError> {
    repos::global_search(&state.db.pool, &query, 20).await
}

#[tauri::command]
#[specta::specta]
pub async fn execute_command_palette(
    app: AppHandle,
    state: State<'_, AppState>,
    raw: String,
) -> Result<String, DomainError> {
    match parse_command_input(&raw) {
        CommandAction::StartPomodoro { minutes } => {
            let cfg = state.settings.read().clone();
            let pomo = state
                .pomodoro
                .start(PomodoroMode::Custom, Some(minutes), None, None, &cfg.pomodoro);
            let _ = PomodoroTickEvent { state: pomo }.emit(&app);
            Ok(format!("Started {minutes}m focus session"))
        }
        CommandAction::CreateTask(parsed) => {
            repos::create_task(
                &state.db.pool,
                CreateTaskInput {
                    title: parsed.title.clone(),
                    project_id: None,
                    parent_task_id: None,
                    description_md: None,
                    status: Some("todo".into()),
                    priority: Some(parsed.priority),
                    quest_type: Some("side".into()),
                    estimated_pomodoros: Some(parsed.estimated_pomodoros),
                    due_at: parsed.due_at,
                    scheduled_start_at: None,
                    scheduled_end_at: None,
                    recurrence_rule: None,
                    tags: parsed.tags,
                },
            )
            .await?;
            let _ = TasksUpdatedEvent {
                reason: "quick_captured".into(),
                completed_task: None,
            }
            .emit(&app);
            Ok(format!("Added task: {}", parsed.title))
        }
        CommandAction::CreateNote { content } => {
            repos::upsert_note(
                &state.db.pool,
                None,
                "Quick Note".into(),
                content.clone(),
                "sticky".into(),
                "pastel_yellow".into(),
                true,
                Some(120.0),
                Some(140.0),
                None,
                None,
                Some(-1.0),
            )
            .await?;
            let _ = WorkspaceDataChangedEvent { scope: "notes".into() }.emit(&app);
            Ok("Pinned sticky note to desktop".into())
        }
        CommandAction::SwitchTheme { query } => {
            let themes = [
                "mochi_cat_cafe",
                "rainy_pixel_lofi",
                "skyward_greenhouse",
                "cyber_kawaii_ramen",
                "capybara_winter_onsen",
                "astronaut_shiba_station",
                "matcha_zen_garden",
                "witch_potion_library",
                "axolotl_reef_sanctuary",
                "retro_tamagotchi_desk",
                "cottagecore_bakery",
                "bento_minimalist_studio",
            ];
            let q = query.to_lowercase();
            if let Some(found) = themes.iter().find(|t| t.contains(&q)) {
                let mut cfg = state.settings.read().clone();
                cfg.wallpaper.theme_id = (*found).to_string();
                let saved = repos::save_settings(&state.db.pool, &cfg).await?;
                *state.settings.write() = saved.clone();
                let _ = SettingsUpdatedEvent { settings: saved }.emit(&app);
                Ok(format!("Switched theme to {found}"))
            } else {
                Ok("No matching theme found".into())
            }
        }
        CommandAction::SetSoundVolume { track_hint, volume } => {
            state.audio.set_track(SoundTrackConfig {
                track_id: track_hint.clone(),
                vol: volume,
                pan: 0.0,
                lowpass: false,
            });
            let _ = WorkspaceDataChangedEvent { scope: "audio".into() }.emit(&app);
            Ok(format!("Set {track_hint} volume to {}%", (volume * 100.0).round()))
        }
        CommandAction::ToggleOverlay => {
            let mut cfg = state.settings.read().clone();
            cfg.overlay.enabled = !cfg.overlay.enabled;
            let saved = repos::save_settings(&state.db.pool, &cfg).await?;
            *state.settings.write() = saved.clone();
            if let Some(ov) = app.get_webview_window("pet-overlay") {
                if saved.overlay.enabled {
                    let _ = ov.show();
                } else {
                    let _ = ov.hide();
                }
            }
            let _ = SettingsUpdatedEvent { settings: saved }.emit(&app);
            Ok("Toggled floating overlay".into())
        }
        CommandAction::ToggleInteractiveWallpaper => {
            toggle_command_palette(&app);
            Ok("Toggled".into())
        }
        CommandAction::SleepAll => {
            state.audio.mute_all();
            let _ = WorkspaceDataChangedEvent { scope: "audio".into() }.emit(&app);
            Ok("Muted all ambient sounds".into())
        }
        CommandAction::Calculate { expression, result } => Ok(format!("{expression} = {result}")),
        CommandAction::Search { query } => Ok(format!("Search: {query}")),
    }
}

// ============================================================================
// BACKUP VAULT (.mochi-vault), EXPORT/IMPORT & THEME SDK
// ============================================================================

#[tauri::command]
#[specta::specta]
pub async fn export_vault_file(
    state: State<'_, AppState>,
    output_path: String,
    passphrase: String,
) -> Result<String, DomainError> {
    let path = PathBuf::from(&output_path);
    vault::export_encrypted_vault(&state.db, &path, &passphrase).await?;
    Ok(output_path)
}

#[tauri::command]
#[specta::specta]
pub async fn import_vault_file(
    state: State<'_, AppState>,
    vault_path: String,
    passphrase: String,
) -> Result<String, DomainError> {
    let db_path = state
        .db
        .db_path
        .clone()
        .ok_or_else(|| DomainError::Validation("Cannot restore into in-memory database".into()))?;
    let restore_stage = db_path.with_extension("restore.db");
    vault::import_encrypted_vault(&PathBuf::from(&vault_path), &passphrase, &restore_stage).await?;
    Ok(restore_stage.to_string_lossy().to_string())
}

#[tauri::command]
#[specta::specta]
pub async fn export_json_bundle(state: State<'_, AppState>, output_path: String) -> Result<String, DomainError> {
    let tasks = repos::list_tasks(&state.db.pool).await?;
    let habits = repos::list_habits(&state.db.pool).await?;
    let notes = repos::list_notes(&state.db.pool).await?;
    let profile = repos::get_profile(&state.db.pool).await?;
    let settings = state.settings.read().clone();
    let bundle = serde_json::json!({
        "exported_at": chrono::Utc::now().to_rfc3339(),
        "profile": profile,
        "settings": settings,
        "tasks": tasks,
        "habits": habits,
        "notes": notes,
    });
    tokio::fs::write(&output_path, serde_json::to_string_pretty(&bundle).unwrap_or_default())
        .await
        .map_err(|e| DomainError::Io(e.to_string()))?;
    Ok(output_path)
}

#[tauri::command]
#[specta::specta]
pub async fn export_ics_file(state: State<'_, AppState>, output_path: String) -> Result<String, DomainError> {
    let tasks = repos::list_tasks(&state.db.pool).await?;
    let ics = export_tasks_to_ics(&tasks);
    tokio::fs::write(&output_path, ics)
        .await
        .map_err(|e| DomainError::Io(e.to_string()))?;
    Ok(output_path)
}

#[tauri::command]
#[specta::specta]
pub async fn import_ics_file(
    app: AppHandle,
    state: State<'_, AppState>,
    file_path: String,
) -> Result<i64, DomainError> {
    let content = tokio::fs::read_to_string(&file_path)
        .await
        .map_err(|e| DomainError::Io(e.to_string()))?;
    let inputs = parse_ics_to_tasks(&content);
    let count = inputs.len() as i64;
    for inp in inputs {
        repos::create_task(&state.db.pool, inp).await?;
    }
    let _ = TasksUpdatedEvent {
        reason: "ics_imported".into(),
        completed_task: None,
    }
    .emit(&app);
    Ok(count)
}

#[tauri::command]
#[specta::specta]
pub async fn import_mochi_theme(
    app: AppHandle,
    state: State<'_, AppState>,
    file_path: String,
) -> Result<ThemeManifest, DomainError> {
    let p = PathBuf::from(&file_path);
    let manifest: ThemeManifest = if p.extension().and_then(|s| s.to_str()) == Some("json") {
        let txt = tokio::fs::read_to_string(&p)
            .await
            .map_err(|e| DomainError::Io(e.to_string()))?;
        serde_json::from_str(&txt).map_err(|e| DomainError::Validation(e.to_string()))?
    } else {
        let bytes = tokio::fs::read(&p)
            .await
            .map_err(|e| DomainError::Io(e.to_string()))?;
        tokio::task::spawn_blocking(move || {
            let cursor = std::io::Cursor::new(bytes);
            let mut archive = zip::ZipArchive::new(cursor).map_err(|e| DomainError::Validation(e.to_string()))?;
            let mut manifest_file = archive
                .by_name("manifest.json")
                .map_err(|_| DomainError::Validation("Theme archive missing manifest.json".into()))?;
            let mut buf = String::new();
            manifest_file
                .read_to_string(&mut buf)
                .map_err(|e| DomainError::Io(e.to_string()))?;
            serde_json::from_str::<ThemeManifest>(&buf).map_err(|e| DomainError::Validation(e.to_string()))
        })
        .await
        .map_err(|e| DomainError::Internal(e.to_string()))??
    };

    repos::save_custom_theme(&state.db.pool, &manifest).await?;
    let _ = WorkspaceDataChangedEvent { scope: "themes".into() }.emit(&app);
    Ok(manifest)
}

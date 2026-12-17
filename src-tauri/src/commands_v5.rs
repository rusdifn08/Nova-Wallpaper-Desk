use mochi_core::{
    CardVisualPref, DomainError, Habit, Note, PomodoroPreset, PomodoroState, ProfileUpdatedEvent,
    SettingsUpdatedEvent, TodayIntentionState, UpdateHabitInput, UpsertPomodoroPresetInput,
    UpsertWellnessRitualInput, WellnessRitualToday, WorkspaceDataChangedEvent,
};
use mochi_db::{repos, repos_v5};
use tauri::{AppHandle, State};
use tauri_specta::Event;

use crate::state::AppState;

fn emit_workspace_change(app: &AppHandle, scope: &str) {
    let _ = WorkspaceDataChangedEvent {
        scope: scope.to_string(),
    }
    .emit(app);
}

#[tauri::command]
#[specta::specta]
pub async fn list_pomodoro_presets(
    state: State<'_, AppState>,
) -> Result<Vec<PomodoroPreset>, DomainError> {
    repos_v5::list_pomodoro_presets(&state.db.pool).await
}

#[tauri::command]
#[specta::specta]
pub async fn upsert_pomodoro_preset(
    app: AppHandle,
    state: State<'_, AppState>,
    input: UpsertPomodoroPresetInput,
) -> Result<PomodoroPreset, DomainError> {
    let set_active = input.set_active;
    let preset = repos_v5::upsert_pomodoro_preset(&state.db.pool, input).await?;
    if set_active {
        let updated_settings = {
            let mut guard = state.settings.write();
            guard.pomodoro.work_minutes = preset.focus_minutes;
            guard.pomodoro.short_break_minutes = preset.short_break_minutes;
            guard.pomodoro.long_break_minutes = preset.long_break_minutes;
            guard.pomodoro.cycles_before_long_break = preset.cycles_before_long_break;
            guard.pomodoro.auto_start_breaks = preset.auto_start_break;
            guard.pomodoro.auto_start_next_focus = preset.auto_start_focus;
            guard.clone()
        };
        let _ = repos::save_settings(&state.db.pool, &updated_settings).await;
        let _ = state.pomodoro.apply_idle_duration(&updated_settings.pomodoro);
        let _ = SettingsUpdatedEvent {
            settings: updated_settings,
        }
        .emit(&app);
    }
    emit_workspace_change(&app, "pomodoro_presets");
    Ok(preset)
}

#[tauri::command]
#[specta::specta]
pub async fn delete_pomodoro_preset(
    app: AppHandle,
    state: State<'_, AppState>,
    id: String,
) -> Result<(), DomainError> {
    repos_v5::delete_pomodoro_preset(&state.db.pool, &id).await?;
    emit_workspace_change(&app, "pomodoro_presets");
    Ok(())
}

#[tauri::command]
#[specta::specta]
pub async fn set_active_pomodoro_duration(
    app: AppHandle,
    state: State<'_, AppState>,
    focus_min: i64,
    short_min: i64,
    long_min: i64,
) -> Result<PomodoroState, DomainError> {
    let updated_settings = {
        let mut guard = state.settings.write();
        guard.pomodoro.work_minutes = focus_min.clamp(1, 180);
        guard.pomodoro.short_break_minutes = short_min.clamp(1, 60);
        guard.pomodoro.long_break_minutes = long_min.clamp(1, 90);
        guard.clone()
    };
    repos::save_settings(&state.db.pool, &updated_settings).await?;
    let pomo_state = state.pomodoro.apply_idle_duration(&updated_settings.pomodoro);
    let _ = SettingsUpdatedEvent {
        settings: updated_settings,
    }
    .emit(&app);
    emit_workspace_change(&app, "pomodoro_presets");
    Ok(pomo_state)
}

#[tauri::command]
#[specta::specta]
pub async fn update_habit_inline(
    app: AppHandle,
    state: State<'_, AppState>,
    input: UpdateHabitInput,
) -> Result<Habit, DomainError> {
    let habit = repos_v5::update_habit_inline(&state.db.pool, input).await?;
    emit_workspace_change(&app, "habits");
    Ok(habit)
}

#[tauri::command]
#[specta::specta]
pub async fn list_wellness_rituals_today(
    state: State<'_, AppState>,
) -> Result<Vec<WellnessRitualToday>, DomainError> {
    let date_key = repos_v5::today_date_key();
    repos_v5::list_wellness_rituals_today(&state.db.pool, &date_key).await
}

#[tauri::command]
#[specta::specta]
pub async fn upsert_wellness_ritual(
    app: AppHandle,
    state: State<'_, AppState>,
    input: UpsertWellnessRitualInput,
) -> Result<Vec<WellnessRitualToday>, DomainError> {
    let list = repos_v5::upsert_wellness_ritual(&state.db.pool, input).await?;
    emit_workspace_change(&app, "wellness_rituals");
    Ok(list)
}

#[tauri::command]
#[specta::specta]
pub async fn delete_wellness_ritual(
    app: AppHandle,
    state: State<'_, AppState>,
    id: String,
) -> Result<Vec<WellnessRitualToday>, DomainError> {
    let list = repos_v5::delete_wellness_ritual(&state.db.pool, &id).await?;
    emit_workspace_change(&app, "wellness_rituals");
    Ok(list)
}

#[tauri::command]
#[specta::specta]
pub async fn log_wellness_ritual_step(
    app: AppHandle,
    state: State<'_, AppState>,
    ritual_id: String,
    delta: f64,
) -> Result<Vec<WellnessRitualToday>, DomainError> {
    let date_key = repos_v5::today_date_key();
    let list = repos_v5::log_wellness_ritual_step(&state.db.pool, &ritual_id, &date_key, delta).await?;
    emit_workspace_change(&app, "wellness_rituals");
    Ok(list)
}

#[tauri::command]
#[specta::specta]
pub async fn list_card_visual_prefs(
    state: State<'_, AppState>,
) -> Result<Vec<CardVisualPref>, DomainError> {
    repos_v5::list_card_visual_prefs(&state.db.pool).await
}

#[tauri::command]
#[specta::specta]
pub async fn set_card_visual_pref(
    app: AppHandle,
    state: State<'_, AppState>,
    widget_type: String,
    style_variant: String,
    custom_config_json: String,
) -> Result<CardVisualPref, DomainError> {
    let pref = repos_v5::set_card_visual_pref(
        &state.db.pool,
        &widget_type,
        &style_variant,
        &custom_config_json,
    )
    .await?;
    emit_workspace_change(&app, "card_visual_prefs");
    Ok(pref)
}

#[tauri::command]
#[specta::specta]
pub async fn get_today_intention(
    state: State<'_, AppState>,
) -> Result<TodayIntentionState, DomainError> {
    let date_key = repos_v5::today_date_key();
    repos_v5::get_today_intention(&state.db.pool, &date_key).await
}

#[tauri::command]
#[specta::specta]
pub async fn upsert_today_intention(
    app: AppHandle,
    state: State<'_, AppState>,
    morning_intention: String,
    intention_completed: bool,
) -> Result<TodayIntentionState, DomainError> {
    let date_key = repos_v5::today_date_key();
    let (res, coins_awarded) = repos_v5::upsert_today_intention(
        &state.db.pool,
        &date_key,
        &morning_intention,
        intention_completed,
    )
    .await?;
    if coins_awarded > 0 {
        if let Ok(profile) = repos::get_profile(&state.db.pool).await {
            let _ = ProfileUpdatedEvent { profile }.emit(&app);
        }
    }
    emit_workspace_change(&app, "today_intention");
    Ok(res)
}

#[tauri::command]
#[specta::specta]
pub async fn spawn_sticky_note_at(
    app: AppHandle,
    state: State<'_, AppState>,
    x: f64,
    y: f64,
    paper_style: String,
) -> Result<Note, DomainError> {
    let note = repos::upsert_note(
        &state.db.pool,
        None,
        "Catatan Cepat".into(),
        "".into(),
        "sticky".into(),
        paper_style,
        true,
        Some(x),
        Some(y),
        Some(236.0),
        Some(148.0),
        Some(-0.8),
    )
    .await?;
    emit_workspace_change(&app, "notes");
    Ok(note)
}

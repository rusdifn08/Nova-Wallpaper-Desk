use mochi_core::{
    AudioEngineSnapshot, DomainError, PowerEcoSettings, SetThemeCustomAudioInput,
    ThemeAudioOverride, UpdatePowerEcoSettingsInput, WorkspaceDataChangedEvent,
};
use mochi_db::repos_v6;
use mochi_guardian::perf;
use tauri::{AppHandle, State};
use tauri_specta::Event;

use crate::state::AppState;

#[tauri::command]
#[specta::specta]
pub async fn play_anime_cue(
    state: State<'_, AppState>,
    theme_id: String,
    cue_kind: String,
) -> Result<(), DomainError> {
    if !state.settings.read().audio.sfx_enabled {
        return Ok(());
    }
    state.audio.play_anime_cue(&theme_id, &cue_kind);
    Ok(())
}

#[tauri::command]
#[specta::specta]
pub async fn activate_anime_theme_audio(
    app: AppHandle,
    state: State<'_, AppState>,
    theme_id: String,
) -> Result<AudioEngineSnapshot, DomainError> {
    let ov = repos_v6::get_theme_audio_override(&state.db.pool, &theme_id).await?;
    if let Some(ref cfg) = ov {
        state.audio.set_sfx_volume(cfg.sfx_volume);
        if cfg.auto_play_bgm_on_focus {
            if let Some(ref path) = cfg.custom_bgm_path {
                if std::path::Path::new(path).exists() {
                    let snap = state.audio.play_custom_bgm_file(path)?;
                    let _ = WorkspaceDataChangedEvent {
                        scope: "anime_audio".into(),
                    }
                    .emit(&app);
                    return Ok(snap);
                }
            }
        }
    }
    if state.settings.read().audio.sfx_enabled {
        state.audio.play_anime_cue(&theme_id, "pomo_start");
    }
    Ok(state.audio.snapshot())
}

#[tauri::command]
#[specta::specta]
pub async fn set_theme_custom_audio_file(
    app: AppHandle,
    state: State<'_, AppState>,
    input: SetThemeCustomAudioInput,
) -> Result<ThemeAudioOverride, DomainError> {
    let play_now = input.custom_bgm_path.clone();
    let saved = repos_v6::upsert_theme_audio_override(&state.db.pool, input).await?;
    if let Some(path) = play_now {
        if saved.auto_play_bgm_on_focus && std::path::Path::new(&path).exists() {
            let _ = state.audio.play_custom_bgm_file(&path);
        }
    }
    let _ = WorkspaceDataChangedEvent {
        scope: "anime_audio".into(),
    }
    .emit(&app);
    Ok(saved)
}

#[tauri::command]
#[specta::specta]
pub async fn clear_theme_custom_audio_file(
    app: AppHandle,
    state: State<'_, AppState>,
    theme_id: String,
) -> Result<(), DomainError> {
    repos_v6::clear_theme_audio_override(&state.db.pool, &theme_id).await?;
    let _ = state.audio.stop_custom_bgm();
    let _ = WorkspaceDataChangedEvent {
        scope: "anime_audio".into(),
    }
    .emit(&app);
    Ok(())
}

#[tauri::command]
#[specta::specta]
pub async fn get_power_eco_settings(
    state: State<'_, AppState>,
) -> Result<PowerEcoSettings, DomainError> {
    repos_v6::get_power_eco_settings(&state.db.pool).await
}

#[tauri::command]
#[specta::specta]
pub async fn update_power_eco_settings(
    app: AppHandle,
    state: State<'_, AppState>,
    input: UpdatePowerEcoSettingsInput,
) -> Result<PowerEcoSettings, DomainError> {
    let saved = repos_v6::update_power_eco_settings(&state.db.pool, input).await?;
    *state.power_eco.write() = saved.clone();
    let wants_eco = saved.enable_windows_eco_qos && saved.eco_profile != "performance";
    let _ = perf::set_process_eco_qos(wants_eco);
    let _ = WorkspaceDataChangedEvent {
        scope: "power_eco".into(),
    }
    .emit(&app);
    Ok(saved)
}

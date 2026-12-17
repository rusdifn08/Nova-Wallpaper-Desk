use mochi_core::{
    Desk3DProp, DomainError, DragPhysicsPrefs, UpdateDragPhysicsPrefsInput,
    UpsertDesk3DPropInput, WorkspaceDataChangedEvent,
};
use mochi_db::repos_v7;
use tauri::{AppHandle, State};
use tauri_specta::Event;

use crate::state::AppState;

#[tauri::command]
#[specta::specta]
pub async fn play_drag_sfx(state: State<'_, AppState>, sfx_key: String) -> Result<(), DomainError> {
    if !state.settings.read().audio.sfx_enabled {
        return Ok(());
    }
    let prefs = repos_v7::get_drag_physics_prefs(&state.db.pool)
        .await
        .unwrap_or_default();
    if prefs.drag_physics_sfx_enabled {
        state.audio.play_drag_sfx(&sfx_key);
    }
    Ok(())
}

#[tauri::command]
#[specta::specta]
pub async fn list_desk_3d_props(state: State<'_, AppState>) -> Result<Vec<Desk3DProp>, DomainError> {
    repos_v7::list_desk_3d_props(&state.db.pool).await
}

#[tauri::command]
#[specta::specta]
pub async fn upsert_desk_3d_prop(
    app: AppHandle,
    state: State<'_, AppState>,
    input: UpsertDesk3DPropInput,
) -> Result<Desk3DProp, DomainError> {
    let saved = repos_v7::upsert_desk_3d_prop(&state.db.pool, input).await?;
    let _ = WorkspaceDataChangedEvent {
        scope: "desk_3d_props".into(),
    }
    .emit(&app);
    Ok(saved)
}

#[tauri::command]
#[specta::specta]
pub async fn delete_desk_3d_prop(
    app: AppHandle,
    state: State<'_, AppState>,
    id: String,
) -> Result<(), DomainError> {
    repos_v7::delete_desk_3d_prop(&state.db.pool, &id).await?;
    let _ = WorkspaceDataChangedEvent {
        scope: "desk_3d_props".into(),
    }
    .emit(&app);
    Ok(())
}

#[tauri::command]
#[specta::specta]
pub async fn get_drag_physics_prefs(
    state: State<'_, AppState>,
) -> Result<DragPhysicsPrefs, DomainError> {
    repos_v7::get_drag_physics_prefs(&state.db.pool).await
}

#[tauri::command]
#[specta::specta]
pub async fn update_drag_physics_prefs(
    app: AppHandle,
    state: State<'_, AppState>,
    input: UpdateDragPhysicsPrefsInput,
) -> Result<DragPhysicsPrefs, DomainError> {
    let saved = repos_v7::update_drag_physics_prefs(&state.db.pool, input).await?;
    let _ = WorkspaceDataChangedEvent {
        scope: "drag_physics".into(),
    }
    .emit(&app);
    Ok(saved)
}

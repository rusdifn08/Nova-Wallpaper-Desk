use chrono::Utc;
use mochi_core::{
    Desk3DProp, DomainError, DragPhysicsPrefs, UpdateDragPhysicsPrefsInput,
    UpsertDesk3DPropInput,
};
use sqlx::{Row, SqlitePool};
use uuid::Uuid;

pub async fn list_desk_3d_props(pool: &SqlitePool) -> Result<Vec<Desk3DProp>, DomainError> {
    let rows = sqlx::query(
        "SELECT id, profile_id, theme_id, prop_type, mount_zone, pos_x_norm,
                depth_z_norm, scale, state_json, is_visible, updated_at
         FROM desk_3d_props
         ORDER BY updated_at ASC",
    )
    .fetch_all(pool)
    .await
    .map_err(|e| DomainError::Database(e.to_string()))?;

    Ok(rows
        .into_iter()
        .map(|r| Desk3DProp {
            id: r.get("id"),
            profile_id: r.get("profile_id"),
            theme_id: r.get("theme_id"),
            prop_type: r.get("prop_type"),
            mount_zone: r.get("mount_zone"),
            pos_x_norm: r.get("pos_x_norm"),
            depth_z_norm: r.get("depth_z_norm"),
            scale: r.get("scale"),
            state_json: r.get("state_json"),
            is_visible: r.get::<i64, _>("is_visible") != 0,
            updated_at: r.get("updated_at"),
        })
        .collect())
}

pub async fn upsert_desk_3d_prop(
    pool: &SqlitePool,
    input: UpsertDesk3DPropInput,
) -> Result<Desk3DProp, DomainError> {
    let id = input
        .id
        .filter(|s| !s.trim().is_empty())
        .unwrap_or_else(|| Uuid::now_v7().to_string());
    let now = Utc::now().timestamp();
    let pos_x = input.pos_x_norm.clamp(0.05, 0.95);
    let depth_z = input.depth_z_norm.clamp(0.0, 1.0);
    let scale = input.scale.clamp(0.65, 1.5);

    sqlx::query(
        "INSERT INTO desk_3d_props (
            id, profile_id, theme_id, prop_type, mount_zone, pos_x_norm,
            depth_z_norm, scale, state_json, is_visible, updated_at
         ) VALUES (?1, 'default', ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)
         ON CONFLICT(id) DO UPDATE SET
            pos_x_norm = excluded.pos_x_norm,
            depth_z_norm = excluded.depth_z_norm,
            scale = excluded.scale,
            state_json = excluded.state_json,
            is_visible = excluded.is_visible,
            updated_at = excluded.updated_at",
    )
    .bind(&id)
    .bind(&input.theme_id)
    .bind(&input.prop_type)
    .bind(&input.mount_zone)
    .bind(pos_x)
    .bind(depth_z)
    .bind(scale)
    .bind(&input.state_json)
    .bind(if input.is_visible { 1_i64 } else { 0_i64 })
    .bind(now)
    .execute(pool)
    .await
    .map_err(|e| DomainError::Database(e.to_string()))?;

    Ok(Desk3DProp {
        id,
        profile_id: "default".into(),
        theme_id: input.theme_id,
        prop_type: input.prop_type,
        mount_zone: input.mount_zone,
        pos_x_norm: pos_x,
        depth_z_norm: depth_z,
        scale,
        state_json: input.state_json,
        is_visible: input.is_visible,
        updated_at: now,
    })
}

pub async fn delete_desk_3d_prop(pool: &SqlitePool, id: &str) -> Result<(), DomainError> {
    sqlx::query("DELETE FROM desk_3d_props WHERE id = ?1")
        .bind(id)
        .execute(pool)
        .await
        .map_err(|e| DomainError::Database(e.to_string()))?;
    Ok(())
}

pub async fn get_drag_physics_prefs(pool: &SqlitePool) -> Result<DragPhysicsPrefs, DomainError> {
    let row = sqlx::query(
        "SELECT drag_physics_sfx_enabled, drag_physics_intensity, desk_lamp_ambient_sync
         FROM user_profile
         LIMIT 1",
    )
    .fetch_optional(pool)
    .await
    .map_err(|e| DomainError::Database(e.to_string()))?;

    Ok(match row {
        Some(r) => DragPhysicsPrefs {
            drag_physics_sfx_enabled: r.get::<i64, _>("drag_physics_sfx_enabled") != 0,
            drag_physics_intensity: r.get("drag_physics_intensity"),
            desk_lamp_ambient_sync: r.get::<i64, _>("desk_lamp_ambient_sync") != 0,
        },
        None => DragPhysicsPrefs::default(),
    })
}

pub async fn update_drag_physics_prefs(
    pool: &SqlitePool,
    input: UpdateDragPhysicsPrefsInput,
) -> Result<DragPhysicsPrefs, DomainError> {
    let cur = get_drag_physics_prefs(pool).await.unwrap_or_default();
    let intensity = input
        .drag_physics_intensity
        .filter(|v| matches!(v.as_str(), "off" | "subtle" | "normal" | "expressive"))
        .unwrap_or(cur.drag_physics_intensity);
    let next = DragPhysicsPrefs {
        drag_physics_sfx_enabled: input
            .drag_physics_sfx_enabled
            .unwrap_or(cur.drag_physics_sfx_enabled),
        drag_physics_intensity: intensity,
        desk_lamp_ambient_sync: input
            .desk_lamp_ambient_sync
            .unwrap_or(cur.desk_lamp_ambient_sync),
    };

    sqlx::query(
        "UPDATE user_profile SET
            drag_physics_sfx_enabled = ?1,
            drag_physics_intensity = ?2,
            desk_lamp_ambient_sync = ?3,
            updated_at = ?4",
    )
    .bind(if next.drag_physics_sfx_enabled { 1_i64 } else { 0_i64 })
    .bind(&next.drag_physics_intensity)
    .bind(if next.desk_lamp_ambient_sync { 1_i64 } else { 0_i64 })
    .bind(Utc::now().timestamp_millis())
    .execute(pool)
    .await
    .map_err(|e| DomainError::Database(e.to_string()))?;

    Ok(next)
}

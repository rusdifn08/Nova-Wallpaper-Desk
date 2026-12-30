use std::path::{Path, PathBuf};
use std::process::Command;
#[cfg(target_os = "windows")]
use std::sync::atomic::{AtomicBool, Ordering};

use mochi_core::{
    AddAppShortcutInput, AppFolder, AppShortcut, CreateAppFolderInput, DashboardNavigateEvent,
    DomainError, WorkspaceDataChangedEvent,
};
use mochi_db::{repos_apps, MochiDb};
use tauri::{AppHandle, State};
use tauri_specta::Event;

use crate::state::AppState;
use crate::tray::show_dashboard;

#[cfg(target_os = "windows")]
static ICON_EXTRACT_RUNNING: AtomicBool = AtomicBool::new(false);

#[cfg(target_os = "windows")]
struct ExtractResetGuard;
#[cfg(target_os = "windows")]
impl Drop for ExtractResetGuard {
    fn drop(&mut self) {
        ICON_EXTRACT_RUNNING.store(false, Ordering::SeqCst);
    }
}

/// Deterministic 64-bit FNV-1a filename for cached app icon PNGs inside `app_icons/`.
pub fn app_icon_filename(target_path: &str) -> String {
    let mut hash: u64 = 0xcbf29ce484222325;
    for b in target_path.to_ascii_lowercase().as_bytes() {
        hash ^= *b as u64;
        hash = hash.wrapping_mul(0x100000001b3);
    }
    format!("{hash:016x}.png")
}

/// Populates `icon_url` with `http://nova-asset.localhost/app_icons/<hash>.png`
/// for every shortcut whose PNG badge exists on disk.
pub fn populate_shortcut_icon_urls(app_data_dir: &Path, shortcuts: &mut [AppShortcut]) {
    let icons_dir = app_data_dir.join("app_icons");
    for sc in shortcuts.iter_mut() {
        let fname = app_icon_filename(&sc.target_path);
        if icons_dir.join(&fname).is_file() {
            sc.icon_url = Some(nova_media::format_nova_asset_url(&format!("app_icons/{fname}")));
        }
    }
}

#[cfg(target_os = "windows")]
#[derive(serde::Serialize)]
struct IconExtractEntry {
    src: String,
    dest: String,
}

/// Extracts native Windows icons for `.lnk` / `.exe` shortcuts into `<app_data_dir>/app_icons/`
/// using a single silent headless PowerShell pass so cards display crisp real app icons.
/// Deduplicates concurrent calls via `ICON_EXTRACT_RUNNING`.
pub async fn extract_missing_windows_icons(app_data_dir: &Path, shortcuts: &[AppShortcut]) -> bool {
    #[cfg(target_os = "windows")]
    {
        if ICON_EXTRACT_RUNNING
            .compare_exchange(false, true, Ordering::SeqCst, Ordering::SeqCst)
            .is_err()
        {
            return false;
        }
        let _guard = ExtractResetGuard;

        let icons_dir = app_data_dir.join("app_icons");
        if std::fs::create_dir_all(&icons_dir).is_err() {
            return false;
        }
        let mut pending: Vec<IconExtractEntry> = Vec::new();
        for sc in shortcuts {
            let lower = sc.target_path.to_ascii_lowercase();
            if lower.ends_with(".url") {
                continue;
            }
            let fname = app_icon_filename(&sc.target_path);
            let dest = icons_dir.join(&fname);
            if !dest.exists() {
                pending.push(IconExtractEntry {
                    src: sc.target_path.clone(),
                    dest: dest.to_string_lossy().to_string(),
                });
                if pending.len() >= 96 {
                    break;
                }
            }
        }
        if pending.is_empty() {
            return false;
        }
        let manifest_path = icons_dir.join("_extract_manifest.json");
        let Ok(json_bytes) = serde_json::to_vec(&pending) else {
            return false;
        };
        if tokio::fs::write(&manifest_path, json_bytes).await.is_err() {
            return false;
        }
        let mpath = manifest_path.clone();
        let _ = tokio::task::spawn_blocking(move || {
            use std::os::windows::process::CommandExt;
            const CREATE_NO_WINDOW: u32 = 0x08000000;
            let script = format!(
                "$ErrorActionPreference='SilentlyContinue'; \
                Add-Type -AssemblyName System.Drawing; \
                $sh = New-Object -ComObject WScript.Shell; \
                $items = Get-Content -Raw -Encoding UTF8 -LiteralPath '{}' | ConvertFrom-Json; \
                foreach ($it in $items) {{ \
                  if (Test-Path -LiteralPath $it.dest) {{ continue }} \
                  $src = [string]$it.src; $ico = $null; \
                  try {{ \
                    if ($src.ToLower().EndsWith('.lnk')) {{ \
                      $sc = $sh.CreateShortcut($src); \
                      $loc = ([string]$sc.IconLocation).Split(',')[0].Trim(); \
                      if ($loc -and (Test-Path -LiteralPath $loc)) {{ $ico = [System.Drawing.Icon]::ExtractAssociatedIcon($loc) }} \
                      elseif ($sc.TargetPath -and (Test-Path -LiteralPath $sc.TargetPath)) {{ $ico = [System.Drawing.Icon]::ExtractAssociatedIcon($sc.TargetPath) }} \
                    }} \
                    if (-not $ico -and (Test-Path -LiteralPath $src)) {{ $ico = [System.Drawing.Icon]::ExtractAssociatedIcon($src) }} \
                    if ($ico) {{ \
                      $bmp = $ico.ToBitmap(); \
                      $bmp.Save($it.dest, [System.Drawing.Imaging.ImageFormat]::Png); \
                      $bmp.Dispose(); $ico.Dispose(); \
                    }} \
                  }} catch {{}} \
                }}",
                mpath.to_string_lossy().replace('\'', "''")
            );
            let _ = Command::new("powershell")
                .args(["-NoProfile", "-NonInteractive", "-WindowStyle", "Hidden", "-Command", &script])
                .creation_flags(CREATE_NO_WINDOW)
                .output();
            let _ = std::fs::remove_file(&mpath);
        })
        .await;
        true
    }
    #[cfg(not(target_os = "windows"))]
    {
        let _ = (app_data_dir, shortcuts);
        false
    }
}

pub fn spawn_background_icon_extraction(app: AppHandle, shortcuts: Vec<AppShortcut>) {
    tauri::async_runtime::spawn(async move {
        let data_dir = MochiDb::default_data_dir();
        if extract_missing_windows_icons(&data_dir, &shortcuts).await {
            let _ = WorkspaceDataChangedEvent {
                scope: "apps".into(),
            }
            .emit(&app);
        }
    });
}

/// Scans User Desktop & Public Desktop for `.lnk`, `.url`, and `.exe` shortcuts
/// without touching or removing any desktop files, classifying into genre folders.
pub async fn scan_desktop_into_pool(db: &MochiDb) -> Result<Vec<AppShortcut>, DomainError> {
    let pool = &db.pool;
    let mut dirs_to_scan: Vec<PathBuf> = Vec::new();
    if let Some(d) = dirs::desktop_dir() {
        dirs_to_scan.push(d);
    }
    #[cfg(target_os = "windows")]
    {
        dirs_to_scan.push(PathBuf::from("C:\\Users\\Public\\Desktop"));
    }

    for dir in dirs_to_scan {
        if let Ok(mut entries) = tokio::fs::read_dir(&dir).await {
            while let Ok(Some(entry)) = entries.next_entry().await {
                let path = entry.path();
                if !path.is_file() {
                    continue;
                }
                let ext = path
                    .extension()
                    .and_then(|s| s.to_str())
                    .map(|s| s.to_ascii_lowercase());
                if !matches!(ext.as_deref(), Some("lnk") | Some("url") | Some("exe")) {
                    continue;
                }
                let Some(stem) = path.file_stem().and_then(|s| s.to_str()) else {
                    continue;
                };
                let lower_stem = stem.to_lowercase();
                if lower_stem == "desktop"
                    || lower_stem.contains("novawalldesk")
                    || lower_stem.contains("mochidesk")
                {
                    continue;
                }
                let path_str = path.to_string_lossy().to_string();
                let _ = repos_apps::upsert_scanned_shortcut(pool, stem, &path_str).await;
            }
        }
    }

    let mut list = repos_apps::list_app_shortcuts(pool).await?;
    let data_dir = MochiDb::default_data_dir();
    extract_missing_windows_icons(&data_dir, &list).await;
    populate_shortcut_icon_urls(&data_dir, &mut list);
    Ok(list)
}

#[tauri::command]
#[specta::specta]
pub async fn scan_desktop_apps(
    app: AppHandle,
    state: State<'_, AppState>,
) -> Result<Vec<AppShortcut>, DomainError> {
    let list = scan_desktop_into_pool(&state.db).await?;
    let _ = WorkspaceDataChangedEvent {
        scope: "apps".into(),
    }
    .emit(&app);
    Ok(list)
}

#[tauri::command]
#[specta::specta]
pub async fn create_app_folder(
    app: AppHandle,
    state: State<'_, AppState>,
    input: CreateAppFolderInput,
) -> Result<AppFolder, DomainError> {
    let folder = repos_apps::create_app_folder(&state.db.pool, input).await?;
    let _ = WorkspaceDataChangedEvent {
        scope: "apps".into(),
    }
    .emit(&app);
    Ok(folder)
}

#[tauri::command]
#[specta::specta]
pub async fn delete_app_folder(
    app: AppHandle,
    state: State<'_, AppState>,
    folder_id: String,
) -> Result<(), DomainError> {
    repos_apps::delete_app_folder(&state.db.pool, &folder_id).await?;
    let _ = WorkspaceDataChangedEvent {
        scope: "apps".into(),
    }
    .emit(&app);
    Ok(())
}

#[tauri::command]
#[specta::specta]
pub async fn add_custom_app_shortcut(
    app: AppHandle,
    state: State<'_, AppState>,
    input: AddAppShortcutInput,
) -> Result<AppShortcut, DomainError> {
    let mut sc = repos_apps::add_custom_shortcut(&state.db.pool, input).await?;
    let data_dir = MochiDb::default_data_dir();
    extract_missing_windows_icons(&data_dir, std::slice::from_ref(&sc)).await;
    populate_shortcut_icon_urls(&data_dir, std::slice::from_mut(&mut sc));
    let _ = WorkspaceDataChangedEvent {
        scope: "apps".into(),
    }
    .emit(&app);
    Ok(sc)
}

#[tauri::command]
#[specta::specta]
pub async fn move_app_to_folder(
    app: AppHandle,
    state: State<'_, AppState>,
    shortcut_id: String,
    folder_id: String,
) -> Result<(), DomainError> {
    repos_apps::move_app_to_folder(&state.db.pool, &shortcut_id, &folder_id).await?;
    let _ = WorkspaceDataChangedEvent {
        scope: "apps".into(),
    }
    .emit(&app);
    Ok(())
}

#[tauri::command]
#[specta::specta]
pub async fn toggle_pin_app(
    app: AppHandle,
    state: State<'_, AppState>,
    shortcut_id: String,
) -> Result<bool, DomainError> {
    let next = repos_apps::toggle_pin_app(&state.db.pool, &shortcut_id).await?;
    let _ = WorkspaceDataChangedEvent {
        scope: "apps".into(),
    }
    .emit(&app);
    Ok(next)
}

#[tauri::command]
#[specta::specta]
pub async fn delete_app_shortcut(
    app: AppHandle,
    state: State<'_, AppState>,
    shortcut_id: String,
) -> Result<(), DomainError> {
    repos_apps::delete_app_shortcut(&state.db.pool, &shortcut_id).await?;
    let _ = WorkspaceDataChangedEvent {
        scope: "apps".into(),
    }
    .emit(&app);
    Ok(())
}

#[tauri::command]
#[specta::specta]
pub async fn launch_app_shortcut(
    app: AppHandle,
    state: State<'_, AppState>,
    shortcut_id: String,
) -> Result<(), DomainError> {
    let shortcut = repos_apps::get_app_shortcut(&state.db.pool, &shortcut_id).await?;
    let target = shortcut.target_path.clone();

    #[cfg(target_os = "windows")]
    {
        use std::os::windows::process::CommandExt;
        const CREATE_NO_WINDOW: u32 = 0x08000000;
        Command::new("cmd")
            .args(["/C", "start", "", &target])
            .creation_flags(CREATE_NO_WINDOW)
            .spawn()
            .map_err(|e| DomainError::Io(e.to_string()))?;
    }
    #[cfg(target_os = "macos")]
    {
        Command::new("open")
            .arg(&target)
            .spawn()
            .map_err(|e| DomainError::Io(e.to_string()))?;
    }
    #[cfg(target_os = "linux")]
    {
        Command::new("xdg-open")
            .arg(&target)
            .spawn()
            .map_err(|e| DomainError::Io(e.to_string()))?;
    }

    if state.settings.read().audio.sfx_enabled {
        state.audio.play_sfx("key_click");
    }
    repos_apps::record_app_launch(&state.db.pool, &shortcut_id).await?;
    let _ = WorkspaceDataChangedEvent {
        scope: "apps".into(),
    }
    .emit(&app);
    Ok(())
}

#[tauri::command]
#[specta::specta]
pub async fn launch_app_shortcut_with_mode(
    app: AppHandle,
    state: State<'_, AppState>,
    shortcut_id: String,
    as_admin: bool,
) -> Result<(), DomainError> {
    let shortcut = repos_apps::get_app_shortcut(&state.db.pool, &shortcut_id).await?;
    let target = shortcut.target_path.clone();

    #[cfg(target_os = "windows")]
    {
        use std::os::windows::process::CommandExt;
        const CREATE_NO_WINDOW: u32 = 0x08000000;
        if as_admin {
            let escaped = target.replace('\'', "''");
            Command::new("powershell")
                .args([
                    "-NoProfile",
                    "-NonInteractive",
                    "-WindowStyle",
                    "Hidden",
                    "-Command",
                    &format!("Start-Process -FilePath '{escaped}' -Verb RunAs"),
                ])
                .creation_flags(CREATE_NO_WINDOW)
                .spawn()
                .map_err(|e| DomainError::Io(e.to_string()))?;
        } else {
            Command::new("cmd")
                .args(["/C", "start", "", &target])
                .creation_flags(CREATE_NO_WINDOW)
                .spawn()
                .map_err(|e| DomainError::Io(e.to_string()))?;
        }

        if state.settings.read().audio.sfx_enabled {
            state.audio.play_sfx("key_click");
        }
        repos_apps::record_app_launch(&state.db.pool, &shortcut_id).await?;
        let _ = WorkspaceDataChangedEvent {
            scope: "apps".into(),
        }
        .emit(&app);
        Ok(())
    }
    #[cfg(not(target_os = "windows"))]
    {
        let _ = (as_admin, &target);
        launch_app_shortcut(app, state, shortcut_id).await
    }
}

#[tauri::command]
#[specta::specta]
pub async fn open_app_shortcut_location(
    state: State<'_, AppState>,
    shortcut_id: String,
) -> Result<(), DomainError> {
    let shortcut = repos_apps::get_app_shortcut(&state.db.pool, &shortcut_id).await?;
    let target = shortcut.target_path;
    #[cfg(target_os = "windows")]
    {
        use std::os::windows::process::CommandExt;
        const CREATE_NO_WINDOW: u32 = 0x08000000;
        Command::new("explorer")
            .args([format!("/select,{target}")])
            .creation_flags(CREATE_NO_WINDOW)
            .spawn()
            .map_err(|e| DomainError::Io(e.to_string()))?;
    }
    #[cfg(target_os = "macos")]
    {
        Command::new("open").args(["-R", &target]).spawn().map_err(|e| DomainError::Io(e.to_string()))?;
    }
    #[cfg(target_os = "linux")]
    {
        if let Some(parent) = std::path::Path::new(&target).parent() {
            Command::new("xdg-open").arg(parent).spawn().map_err(|e| DomainError::Io(e.to_string()))?;
        }
    }
    Ok(())
}

#[tauri::command]
#[specta::specta]
pub fn toggle_windows_desktop_icons(state: State<'_, AppState>) -> Result<bool, DomainError> {
    state.wallpaper_host.toggle_desktop_icons()
}

#[tauri::command]
#[specta::specta]
pub fn get_windows_desktop_icons_visible(state: State<'_, AppState>) -> Result<bool, DomainError> {
    state.wallpaper_host.is_desktop_icons_visible()
}

#[tauri::command]
#[specta::specta]
pub async fn set_windows_desktop_icons_visible(
    app: AppHandle,
    state: State<'_, AppState>,
    visible: bool,
) -> Result<bool, DomainError> {
    let next = state.wallpaper_host.set_desktop_icons_visible(visible)?;
    let mut cfg = state.settings.read().clone();
    cfg.wallpaper.desktop_vault_hide_os_icons = !next;
    cfg.wallpaper.desktop_icons_preference_set = true;
    *state.settings.write() = cfg.clone();
    let _ = mochi_db::repos::save_settings(&state.db.pool, &cfg).await;
    let _ = mochi_core::SettingsUpdatedEvent { settings: cfg }.emit(&app);
    Ok(next)
}

#[tauri::command]
#[specta::specta]
pub fn resolve_today_seasonal_theme(base_theme_id: String) -> String {
    use chrono::Datelike;
    let now = chrono::Local::now();
    mochi_core::seasonal::resolve_seasonal_theme(now.month(), now.day(), &base_theme_id)
}

#[tauri::command]
#[specta::specta]
pub fn open_dashboard_with_view(app: AppHandle, view: String) -> Result<(), DomainError> {
    show_dashboard(&app);
    let _ = DashboardNavigateEvent { view }.emit(&app);
    Ok(())
}

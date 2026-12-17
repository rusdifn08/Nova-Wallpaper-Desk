use std::sync::Arc;

use dashmap::DashMap;
use mochi_core::{DomainError, HitboxRect, MonitorInfo, WorkAreaBounds};
use parking_lot::RwLock;

#[cfg(target_os = "windows")]
pub mod windows;
#[cfg(target_os = "macos")]
pub mod macos;
#[cfg(target_os = "linux")]
pub mod linux;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum OverlayClickMode {
    SmartHover,
    FullGhost,
    AutoDodge,
}

impl OverlayClickMode {
    pub fn from_str(s: &str) -> Self {
        match s {
            "full_ghost" => Self::FullGhost,
            "auto_dodge" => Self::AutoDodge,
            _ => Self::SmartHover,
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum WallpaperAttachMode {
    DesktopLayer,
    BottomWindow,
    Paused,
}

impl WallpaperAttachMode {
    pub fn from_str(s: &str) -> Self {
        match s {
            "bottom_window" => Self::BottomWindow,
            "paused" => Self::Paused,
            _ => Self::DesktopLayer,
        }
    }
}

/// Thread-safe registry of interactive hitboxes for both Wallpaper and Always-On-Top Overlay windows.
pub struct HitboxRegistry {
    wallpaper_boxes: DashMap<String, Vec<HitboxRect>>,
    overlay_boxes: DashMap<String, Vec<HitboxRect>>,
    overlay_mode: RwLock<OverlayClickMode>,
    wallpaper_interactive: RwLock<bool>,
    wallpaper_mode: RwLock<WallpaperAttachMode>,
}

impl HitboxRegistry {
    pub fn new() -> Self {
        Self {
            wallpaper_boxes: DashMap::new(),
            overlay_boxes: DashMap::new(),
            overlay_mode: RwLock::new(OverlayClickMode::SmartHover),
            wallpaper_interactive: RwLock::new(false),
            wallpaper_mode: RwLock::new(WallpaperAttachMode::DesktopLayer),
        }
    }

    pub fn update_wallpaper_hitboxes(&self, monitor_id: &str, boxes: Vec<HitboxRect>) {
        self.wallpaper_boxes.insert(monitor_id.to_string(), boxes);
    }

    pub fn update_overlay_hitboxes(&self, monitor_id: &str, boxes: Vec<HitboxRect>) {
        self.overlay_boxes.insert(monitor_id.to_string(), boxes);
    }

    pub fn set_overlay_mode(&self, mode: OverlayClickMode) {
        *self.overlay_mode.write() = mode;
    }

    pub fn overlay_mode(&self) -> OverlayClickMode {
        *self.overlay_mode.read()
    }

    pub fn set_wallpaper_interactive(&self, enabled: bool) {
        *self.wallpaper_interactive.write() = enabled;
    }

    pub fn is_wallpaper_interactive(&self) -> bool {
        *self.wallpaper_interactive.read()
    }

    pub fn set_wallpaper_mode(&self, mode: WallpaperAttachMode) {
        *self.wallpaper_mode.write() = mode;
    }

    pub fn wallpaper_mode(&self) -> WallpaperAttachMode {
        *self.wallpaper_mode.read()
    }

    pub fn hit_test_wallpaper(&self, monitor_id: &str, x: f64, y: f64) -> Option<String> {
        let list = self.wallpaper_boxes.get(monitor_id)?;
        list.iter()
            .rev()
            .find(|b| x >= b.x && x <= b.x + b.width && y >= b.y && y <= b.y + b.height)
            .map(|b| b.widget_id.clone())
    }

    pub fn hit_test_overlay(&self, monitor_id: &str, x: f64, y: f64) -> Option<String> {
        let list = self.overlay_boxes.get(monitor_id)?;
        list.iter()
            .rev()
            .find(|b| x >= b.x && x <= b.x + b.width && y >= b.y && y <= b.y + b.height)
            .map(|b| b.widget_id.clone())
    }
}

impl Default for HitboxRegistry {
    fn default() -> Self {
        Self::new()
    }
}

pub trait WallpaperHost: Send + Sync {
    fn enumerate_monitors(&self) -> Vec<MonitorInfo>;
    fn get_monitor_work_area(&self, monitor_id: &str) -> WorkAreaBounds;
    fn attach_wallpaper(
        &self,
        window: &tauri::WebviewWindow,
        monitor: &MonitorInfo,
        mode: WallpaperAttachMode,
    ) -> Result<String, DomainError>;
    fn detach_wallpaper(&self, window: &tauri::WebviewWindow) -> Result<(), DomainError>;
    fn configure_overlay(
        &self,
        window: &tauri::WebviewWindow,
        monitor: &MonitorInfo,
    ) -> Result<(), DomainError>;
    fn set_overlay_click_through(
        &self,
        window: &tauri::WebviewWindow,
        click_through: bool,
    ) -> Result<(), DomainError>;
    fn start_input_router(
        &self,
        app_handle: tauri::AppHandle,
        hitboxes: Arc<HitboxRegistry>,
    ) -> Result<(), DomainError>;
    fn toggle_desktop_icons(&self) -> Result<bool, DomainError>;
    fn is_desktop_icons_visible(&self) -> Result<bool, DomainError>;
    fn set_desktop_icons_visible(&self, visible: bool) -> Result<bool, DomainError>;
    fn pin_wallpaper_to_bottom(&self, window: &tauri::WebviewWindow);
}

pub fn restore_desktop_icons_emergency() {
    #[cfg(target_os = "windows")]
    windows::restore_desktop_icons_emergency();
}

pub fn restore_desktop_icons_force() {
    #[cfg(target_os = "windows")]
    windows::restore_desktop_icons_force();
}

pub fn install_console_ctrl_handler() {
    #[cfg(target_os = "windows")]
    windows::install_console_ctrl_handler();
}

pub fn watch_parent_and_restore_icons(parent_pid: u32) {
    #[cfg(target_os = "windows")]
    windows::watch_parent_and_restore_icons(parent_pid);
    #[cfg(not(target_os = "windows"))]
    let _ = parent_pid;
}

pub fn acquire_single_instance_or_focus() -> bool {
    #[cfg(target_os = "windows")]
    {
        windows::acquire_single_instance_or_focus()
    }
    #[cfg(not(target_os = "windows"))]
    {
        true
    }
}

pub fn create_wallpaper_host() -> Arc<dyn WallpaperHost> {
    #[cfg(target_os = "windows")]
    {
        Arc::new(windows::WindowsWallpaperHost::new())
    }
    #[cfg(target_os = "macos")]
    {
        Arc::new(macos::MacOsWallpaperHost::new())
    }
    #[cfg(target_os = "linux")]
    {
        Arc::new(linux::LinuxWallpaperHost::new())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_hitbox_registry_hit_testing() {
        let reg = HitboxRegistry::new();
        reg.update_overlay_hitboxes(
            "primary",
            vec![
                HitboxRect {
                    widget_id: "pet_mochi".into(),
                    monitor_id: "primary".into(),
                    x: 100.0,
                    y: 200.0,
                    width: 80.0,
                    height: 80.0,
                },
                HitboxRect {
                    widget_id: "mini_pomo".into(),
                    monitor_id: "primary".into(),
                    x: 500.0,
                    y: 40.0,
                    width: 140.0,
                    height: 44.0,
                },
            ],
        );

        assert_eq!(
            reg.hit_test_overlay("primary", 120.0, 230.0).as_deref(),
            Some("pet_mochi")
        );
        assert_eq!(
            reg.hit_test_overlay("primary", 550.0, 60.0).as_deref(),
            Some("mini_pomo")
        );
        assert_eq!(reg.hit_test_overlay("primary", 10.0, 10.0), None);
    }
}

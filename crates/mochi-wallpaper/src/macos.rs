use std::sync::Arc;

use mochi_core::{DomainError, MonitorInfo, WorkAreaBounds};

use crate::{HitboxRegistry, WallpaperAttachMode, WallpaperHost};

pub struct MacOsWallpaperHost;

impl MacOsWallpaperHost {
    pub fn new() -> Self {
        Self
    }
}

impl Default for MacOsWallpaperHost {
    fn default() -> Self {
        Self::new()
    }
}

impl WallpaperHost for MacOsWallpaperHost {
    fn enumerate_monitors(&self) -> Vec<MonitorInfo> {
        vec![MonitorInfo {
            id: "primary".into(),
            name: "Primary Display".into(),
            x: 0,
            y: 0,
            width: 1920,
            height: 1080,
            scale_factor: 1.0,
            is_primary: true,
        }]
    }

    fn get_monitor_work_area(&self, monitor_id: &str) -> WorkAreaBounds {
        WorkAreaBounds {
            monitor_id: monitor_id.into(),
            x: 0,
            y: 25,
            width: 1920,
            height: 1000,
        }
    }

    fn attach_wallpaper(
        &self,
        _window: &tauri::WebviewWindow,
        _monitor: &MonitorInfo,
        _mode: WallpaperAttachMode,
    ) -> Result<String, DomainError> {
        Ok("macos_desktop_stub".into())
    }

    fn detach_wallpaper(&self, _window: &tauri::WebviewWindow) -> Result<(), DomainError> {
        Ok(())
    }

    fn configure_overlay(
        &self,
        window: &tauri::WebviewWindow,
        _monitor: &MonitorInfo,
    ) -> Result<(), DomainError> {
        let _ = window.set_always_on_top(true);
        let _ = window.set_ignore_cursor_events(true);
        Ok(())
    }

    fn set_overlay_click_through(
        &self,
        window: &tauri::WebviewWindow,
        click_through: bool,
    ) -> Result<(), DomainError> {
        let _ = window.set_ignore_cursor_events(click_through);
        Ok(())
    }

    fn start_input_router(
        &self,
        _app_handle: tauri::AppHandle,
        _hitboxes: Arc<HitboxRegistry>,
    ) -> Result<(), DomainError> {
        Ok(())
    }

    fn toggle_desktop_icons(&self) -> Result<bool, DomainError> {
        Ok(true)
    }

    fn is_desktop_icons_visible(&self) -> Result<bool, DomainError> {
        Ok(true)
    }

    fn set_desktop_icons_visible(&self, visible: bool) -> Result<bool, DomainError> {
        Ok(visible)
    }

    fn pin_wallpaper_to_bottom(&self, _window: &tauri::WebviewWindow) {}
}

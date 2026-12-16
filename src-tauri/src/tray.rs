use mochi_wallpaper::{OverlayClickMode, WallpaperAttachMode};
use tauri::menu::{Menu, MenuItem, PredefinedMenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, Manager};

use crate::state::AppState;

pub fn setup_tray(app: &AppHandle) -> tauri::Result<()> {
    let open_dashboard = MenuItem::with_id(app, "open_dashboard", "Open Dashboard & Settings", true, None::<&str>)?;
    let toggle_overlay = MenuItem::with_id(app, "toggle_overlay", "Toggle Floating Pet Overlay", true, Some("Ctrl+Shift+O"))?;
    let toggle_interactive = MenuItem::with_id(app, "toggle_interactive", "Toggle Interactive Wallpaper Mode", true, Some("Ctrl+Shift+W"))?;
    let toggle_palette = MenuItem::with_id(app, "toggle_palette", "Command Palette", true, Some("Ctrl+Shift+K"))?;
    let pause_wallpaper = MenuItem::with_id(app, "pause_wallpaper", "Pause / Resume Wallpaper", true, None::<&str>)?;
    let restore_desktop_icons = MenuItem::with_id(app, "restore_desktop_icons", "Pulihkan Ikon Desktop Windows", true, None::<&str>)?;
    let sep = PredefinedMenuItem::separator(app)?;
    let quit = MenuItem::with_id(app, "quit", "Quit NovaWalldesk", true, None::<&str>)?;

    let menu = Menu::with_items(
        app,
        &[
            &open_dashboard,
            &toggle_palette,
            &toggle_overlay,
            &toggle_interactive,
            &pause_wallpaper,
            &restore_desktop_icons,
            &sep,
            &quit,
        ],
    )?;

    let icon = app.default_window_icon().cloned();

    let mut builder = TrayIconBuilder::with_id("mochidesk-tray")
        .menu(&menu)
        .tooltip("NovaWalldesk by Supernova Labs Studio")
        .on_menu_event(|app, event| {
            let state = app.state::<AppState>();
            match event.id.as_ref() {
                "open_dashboard" => show_dashboard(app),
                "toggle_palette" => toggle_command_palette(app),
                "toggle_overlay" => {
                    let mut cfg = state.settings.read().clone();
                    cfg.overlay.enabled = !cfg.overlay.enabled;
                    *state.settings.write() = cfg.clone();
                    if let Some(win) = app.get_webview_window("pet-overlay") {
                        if cfg.overlay.enabled {
                            let _ = win.show();
                        } else {
                            let _ = win.hide();
                        }
                    }
                    state.hitboxes.set_overlay_mode(OverlayClickMode::from_str(&cfg.overlay.click_mode));
                }
                "toggle_interactive" => {
                    let next = !state.hitboxes.is_wallpaper_interactive();
                    state.hitboxes.set_wallpaper_interactive(next);
                    if let Some(wp) = app.get_webview_window("wallpaper-primary") {
                        let monitors = state.wallpaper_host.enumerate_monitors();
                        if let Some(mon) = monitors.first() {
                            if next {
                                let _ = state.wallpaper_host.detach_wallpaper(&wp);
                                let _ = wp.set_always_on_top(true);
                                let _ = wp.set_focus();
                            } else {
                                let _ = wp.set_always_on_top(false);
                                let mode = state.hitboxes.wallpaper_mode();
                                let _ = state.wallpaper_host.attach_wallpaper(&wp, mon, mode);
                            }
                        }
                    }
                }
                "pause_wallpaper" => {
                    let mut cfg = state.settings.read().clone();
                    if cfg.wallpaper.layer_mode == "paused" {
                        cfg.wallpaper.layer_mode = "desktop_layer".into();
                    } else {
                        cfg.wallpaper.layer_mode = "paused".into();
                    }
                    *state.settings.write() = cfg.clone();
                    let mode = WallpaperAttachMode::from_str(&cfg.wallpaper.layer_mode);
                    state.hitboxes.set_wallpaper_mode(mode);
                    if let Some(wp) = app.get_webview_window("wallpaper-primary") {
                        let monitors = state.wallpaper_host.enumerate_monitors();
                        if let Some(mon) = monitors.first() {
                            let _ = state.wallpaper_host.attach_wallpaper(&wp, mon, mode);
                        }
                    }
                }
                "restore_desktop_icons" => {
                    let _ = state.wallpaper_host.set_desktop_icons_visible(true);
                }
                "quit" => {
                    let _ = state.wallpaper_host.set_desktop_icons_visible(true);
                    app.exit(0);
                }
                _ => {}
            }
        })
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                ..
            } = event
            {
                show_dashboard(tray.app_handle());
            }
        });

    if let Some(ic) = icon {
        builder = builder.icon(ic);
    }

    builder.build(app)?;
    Ok(())
}

pub fn show_dashboard(app: &AppHandle) {
    if let Some(win) = app.get_webview_window("dashboard") {
        let _ = win.show();
        let _ = win.unminimize();
        let _ = win.set_focus();
    }
}

pub fn toggle_command_palette(app: &AppHandle) {
    if let Some(win) = app.get_webview_window("command-palette") {
        if win.is_visible().unwrap_or(false) {
            let _ = win.hide();
        } else {
            let _ = win.center();
            let _ = win.show();
            let _ = win.set_focus();
        }
    }
}

use std::sync::Arc;
use std::time::Duration;

use mochi_core::{
    AppSettings, PerformanceMode, PerformanceModeChangedEvent, PowerEcoSettings, SystemMetrics,
    SystemMetricsEvent,
};
use parking_lot::RwLock;
use sysinfo::System;
use tauri_specta::Event;
use tokio_util::sync::CancellationToken;

#[cfg(target_os = "windows")]
pub fn get_active_window_info() -> (String, String, bool) {
    use windows::Win32::Foundation::{CloseHandle, HWND, MAX_PATH, RECT};
    use windows::Win32::Graphics::Gdi::{GetMonitorInfoW, MonitorFromWindow, MONITORINFO, MONITOR_DEFAULTTONEAREST};
    use windows::Win32::System::Threading::{OpenProcess, QueryFullProcessImageNameW, PROCESS_NAME_WIN32, PROCESS_QUERY_LIMITED_INFORMATION};
    use windows::Win32::UI::Shell::{SHQueryUserNotificationState, QUNS_BUSY, QUNS_RUNNING_D3D_FULL_SCREEN};
    use windows::Win32::UI::WindowsAndMessaging::{
        GetClassNameW, GetForegroundWindow, GetWindowRect, GetWindowTextW, GetWindowThreadProcessId,
    };

    unsafe {
        let mut is_fullscreen = false;
        if let Ok(quns) = SHQueryUserNotificationState() {
            if quns == QUNS_BUSY || quns == QUNS_RUNNING_D3D_FULL_SCREEN {
                is_fullscreen = true;
            }
        }

        let hwnd: HWND = GetForegroundWindow();
        if hwnd.0.is_null() {
            return (String::new(), String::new(), is_fullscreen);
        }

        let mut title_buf = [0u16; 512];
        let title_len = GetWindowTextW(hwnd, &mut title_buf);
        let title = String::from_utf16_lossy(&title_buf[..title_len as usize]);

        let mut cls_buf = [0u16; 128];
        let cls_len = GetClassNameW(hwnd, &mut cls_buf);
        let cls = String::from_utf16_lossy(&cls_buf[..cls_len as usize]);

        // Desktop shell itself should never count as fullscreen app
        let is_desktop_shell = matches!(
            cls.as_str(),
            "Progman" | "WorkerW" | "Shell_TrayWnd" | "SHELLDLL_DEF_VIEW"
        );

        let mut pid: u32 = 0;
        GetWindowThreadProcessId(hwnd, Some(&mut pid));
        let mut proc_name = String::new();
        if pid != 0 {
            if let Ok(handle) = OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, false, pid) {
                let mut path_buf = [0u16; MAX_PATH as usize];
                let mut size = path_buf.len() as u32;
                if QueryFullProcessImageNameW(handle, PROCESS_NAME_WIN32, windows::core::PWSTR(path_buf.as_mut_ptr()), &mut size).is_ok() {
                    let full = String::from_utf16_lossy(&path_buf[..size as usize]);
                    proc_name = std::path::Path::new(&full)
                        .file_name()
                        .and_then(|s| s.to_str())
                        .unwrap_or("")
                        .to_string();
                }
                let _ = CloseHandle(handle);
            }
        }

        if !is_fullscreen && !is_desktop_shell {
            let mut wr = RECT::default();
            if GetWindowRect(hwnd, &mut wr).is_ok() {
                let hmon = MonitorFromWindow(hwnd, MONITOR_DEFAULTTONEAREST);
                let mut mi = MONITORINFO {
                    cbSize: std::mem::size_of::<MONITORINFO>() as u32,
                    ..Default::default()
                };
                if GetMonitorInfoW(hmon, &mut mi).as_bool() {
                    let mr = mi.rcMonitor;
                    if wr.left <= mr.left && wr.top <= mr.top && wr.right >= mr.right && wr.bottom >= mr.bottom {
                        // Only treat non-explorer non-mochidesk full-screen rect as fullscreen
                        if !proc_name.eq_ignore_ascii_case("explorer.exe")
                            && !proc_name.to_lowercase().contains("mochidesk")
                        {
                            is_fullscreen = true;
                        }
                    }
                }
            }
        }

        (proc_name, title, is_fullscreen)
    }
}

#[cfg(not(target_os = "windows"))]
pub fn get_active_window_info() -> (String, String, bool) {
    (String::new(), String::new(), false)
}

#[cfg(target_os = "windows")]
pub fn get_battery_status() -> (Option<i64>, Option<bool>) {
    use windows::Win32::System::Power::{GetSystemPowerStatus, SYSTEM_POWER_STATUS};
    let mut sps = SYSTEM_POWER_STATUS::default();
    unsafe {
        if GetSystemPowerStatus(&mut sps).is_ok() {
            let pct = if sps.BatteryLifePercent <= 100 {
                Some(sps.BatteryLifePercent as i64)
            } else {
                None
            };
            let charging = match sps.ACLineStatus {
                1 => Some(true),
                0 => Some(false),
                _ => None,
            };
            return (pct, charging);
        }
    }
    (None, None)
}

#[cfg(not(target_os = "windows"))]
pub fn get_battery_status() -> (Option<i64>, Option<bool>) {
    (None, None)
}

#[cfg(target_os = "windows")]
pub fn set_process_eco_qos(enable_eco: bool) -> bool {
    use std::mem::size_of;
    use windows::Win32::System::Threading::{
        GetCurrentProcess, ProcessPowerThrottling, SetProcessInformation,
        PROCESS_POWER_THROTTLING_CURRENT_VERSION, PROCESS_POWER_THROTTLING_EXECUTION_SPEED,
        PROCESS_POWER_THROTTLING_STATE,
    };

    let state = PROCESS_POWER_THROTTLING_STATE {
        Version: PROCESS_POWER_THROTTLING_CURRENT_VERSION,
        ControlMask: PROCESS_POWER_THROTTLING_EXECUTION_SPEED,
        StateMask: if enable_eco {
            PROCESS_POWER_THROTTLING_EXECUTION_SPEED
        } else {
            0
        },
    };

    unsafe {
        SetProcessInformation(
            GetCurrentProcess(),
            ProcessPowerThrottling,
            &state as *const _ as *const core::ffi::c_void,
            size_of::<PROCESS_POWER_THROTTLING_STATE>() as u32,
        )
        .is_ok()
    }
}

#[cfg(not(target_os = "windows"))]
pub fn set_process_eco_qos(_enable_eco: bool) -> bool {
    false
}

pub fn spawn_performance_guardian(
    app_handle: tauri::AppHandle,
    settings_lock: Arc<RwLock<AppSettings>>,
    power_eco_lock: Arc<RwLock<PowerEcoSettings>>,
    current_mode: Arc<RwLock<PerformanceMode>>,
    cancel: CancellationToken,
) {
    tokio::spawn(async move {
        let mut sys = System::new();
        let mut interval = tokio::time::interval(Duration::from_millis(2500));
        let mut high_cpu_streak = 0_u32;
        let mut last_eco_qos: Option<bool> = None;

        loop {
            tokio::select! {
                _ = cancel.cancelled() => break,
                _ = interval.tick() => {
                    sys.refresh_cpu_usage();
                    sys.refresh_memory();
                    let cpu_pct = sys.global_cpu_usage() as f64;
                    let ram_used_mb = (sys.used_memory() / (1024 * 1024)) as i64;
                    let ram_total_mb = (sys.total_memory() / (1024 * 1024)) as i64;
                    let (battery_pct, is_charging) = get_battery_status();
                    let (proc_name, win_title, is_fullscreen) = get_active_window_info();

                    let cfg = settings_lock.read().clone();
                    let eco = power_eco_lock.read().clone();

                    if cpu_pct > cfg.performance.cpu_throttle_threshold as f64 {
                        high_cpu_streak = high_cpu_streak.saturating_add(1);
                    } else {
                        high_cpu_streak = 0;
                    }

                    let on_battery = matches!(is_charging, Some(false));
                    let wants_eco_qos = eco.enable_windows_eco_qos
                        && (eco.eco_profile == "ultra_battery" || (eco.eco_profile == "smart_auto" && on_battery));
                    if last_eco_qos != Some(wants_eco_qos) {
                        let _ = set_process_eco_qos(wants_eco_qos);
                        last_eco_qos = Some(wants_eco_qos);
                    }

                    let (next_mode, reason) = if cfg.wallpaper.layer_mode == "paused"
                        || eco.eco_profile == "ultra_battery"
                    {
                        (PerformanceMode::Paused0, "ultra_battery_or_paused".to_string())
                    } else if (cfg.performance.pause_on_fullscreen || eco.pause_on_fullscreen_app)
                        && is_fullscreen
                    {
                        (PerformanceMode::Paused0, format!("fullscreen_app:{proc_name}"))
                    } else if let (Some(bat), true) = (battery_pct, on_battery) {
                        if bat <= eco.battery_static_threshold_pct {
                            (PerformanceMode::Paused0, format!("low_battery_static:{bat}%"))
                        } else if eco.eco_profile == "smart_auto"
                            || bat < cfg.performance.eco_on_battery_below
                            || eco.battery_max_fps <= 15
                        {
                            (PerformanceMode::Eco15, format!("battery_eco:{bat}%"))
                        } else if eco.battery_max_fps <= 30 || cfg.performance.fps_cap <= 30 || high_cpu_streak >= 6 {
                            (PerformanceMode::Balanced30, "battery_balanced".into())
                        } else {
                            (PerformanceMode::High60, "battery_perf".into())
                        }
                    } else if eco.eco_profile == "smart_auto" {
                        if eco.ac_max_fps <= 15 {
                            (PerformanceMode::Eco15, "ac_eco_cap".into())
                        } else if eco.ac_max_fps <= 30 || high_cpu_streak >= 6 {
                            (PerformanceMode::Balanced30, "ac_smart_30fps".into())
                        } else {
                            (PerformanceMode::High60, "ac_smooth".into())
                        }
                    } else if cfg.performance.fps_cap <= 15 {
                        (PerformanceMode::Eco15, "user_fps_cap".into())
                    } else if cfg.performance.fps_cap <= 30 || high_cpu_streak >= 6 {
                        (PerformanceMode::Balanced30, "balanced_or_cpu".into())
                    } else {
                        (PerformanceMode::High60, "normal".into())
                    };

                    let prev = *current_mode.read();
                    if prev != next_mode {
                        *current_mode.write() = next_mode;
                        let _ = PerformanceModeChangedEvent {
                            mode: next_mode,
                            reason,
                        }.emit(&app_handle);
                    }

                    let _ = SystemMetricsEvent {
                        metrics: SystemMetrics {
                            cpu_percent: (cpu_pct * 10.0).round() / 10.0,
                            ram_used_mb,
                            ram_total_mb,
                            battery_percent: battery_pct,
                            is_charging,
                            active_window_title: win_title,
                            active_process_name: proc_name,
                        }
                    }.emit(&app_handle);
                }
            }
        }
    });
}

use std::os::windows::process::CommandExt;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;
use std::time::{Duration, Instant};

use mochi_core::{DesktopPointerEvent, DomainError, MonitorInfo, WorkAreaBounds, WorkAreaChangedEvent};
use parking_lot::Mutex;
use tauri::Manager;
use tauri_specta::Event;
use tracing::info;
use windows::core::{w, PCWSTR};
use windows::Win32::Foundation::{
    CloseHandle, GetLastError, BOOL, ERROR_ALREADY_EXISTS, HWND, LPARAM, POINT, RECT, WPARAM,
};
use windows::Win32::Graphics::Gdi::{
    EnumDisplayMonitors, GetMonitorInfoW, InvalidateRect, HDC, HMONITOR, MONITORINFOEXW,
};
use windows::Win32::System::Console::SetConsoleCtrlHandler;
use windows::Win32::System::Threading::{
    CreateMutexW, OpenProcess, WaitForSingleObject, INFINITE, PROCESS_SYNCHRONIZE,
};
use windows::Win32::UI::Input::KeyboardAndMouse::{GetAsyncKeyState, VK_LBUTTON, VK_MENU};
use windows::Win32::UI::WindowsAndMessaging::{
    EnumWindows, FindWindowExW, FindWindowW, GetClassNameW, GetCursorPos, GetForegroundWindow,
    GetParent, GetWindow, GetWindowLongW, GetWindowRect, IsIconic, IsWindowVisible, SendMessageW,
    SetForegroundWindow, SetParent, SetWindowLongPtrW, SetWindowLongW, SetWindowPos, ShowWindow,
    WindowFromPoint, GWL_EXSTYLE, GWL_STYLE, GWLP_HWNDPARENT, GW_HWNDNEXT, GW_HWNDPREV, GW_OWNER,
    HWND_BOTTOM, HWND_TOP, SET_WINDOW_POS_FLAGS, SWP_FRAMECHANGED, SWP_NOACTIVATE, SWP_NOMOVE,
    SWP_NOSIZE, SWP_NOZORDER, SW_RESTORE, SW_SHOW, SW_SHOWNOACTIVATE, WM_COMMAND, WS_BORDER,
    WS_CAPTION, WS_CHILD, WS_CLIPSIBLINGS, WS_DLGFRAME, WS_EX_NOACTIVATE, WS_EX_TOOLWINDOW,
    WS_EX_TOPMOST, WS_EX_TRANSPARENT, WS_MAXIMIZEBOX, WS_MINIMIZE, WS_MINIMIZEBOX, WS_POPUP,
    WS_SYSMENU, WS_THICKFRAME, WS_VISIBLE,
};

static OS_ICONS_HIDDEN_BY_APP: AtomicBool = AtomicBool::new(false);
static WATCHDOG_SPAWNED: AtomicBool = AtomicBool::new(false);

unsafe fn find_shell_view_and_listview() -> Option<(HWND, HWND, Option<HWND>)> {
    unsafe {
        let mut desktop_host_hwnd: Option<HWND> = None;
        let mut shell_view_hwnd: Option<HWND> = None;
        if let Ok(progman) = FindWindowW(w!("Progman"), PCWSTR::null()) {
            if !progman.0.is_null() {
                if let Ok(sv) = FindWindowExW(progman, None, w!("SHELLDLL_DefView"), PCWSTR::null()) {
                    if !sv.0.is_null() {
                        desktop_host_hwnd = Some(progman);
                        shell_view_hwnd = Some(sv);
                    }
                }
            }
        }
        if shell_view_hwnd.is_none() {
            let mut ctx = WorkerSearchCtx {
                shelldll_parent: None,
                sibling_workerw: None,
            };
            let _ = EnumWindows(
                Some(enum_windows_for_workerw),
                LPARAM(&mut ctx as *mut _ as isize),
            );
            if let Some(parent) = ctx.shelldll_parent {
                if let Ok(sv) = FindWindowExW(parent, None, w!("SHELLDLL_DefView"), PCWSTR::null()) {
                    if !sv.0.is_null() {
                        desktop_host_hwnd = Some(parent);
                        shell_view_hwnd = Some(sv);
                    }
                }
            }
        }
        let host = desktop_host_hwnd?;
        let sv = shell_view_hwnd?;
        let lv = FindWindowExW(sv, None, w!("SysListView32"), PCWSTR::null())
            .ok()
            .filter(|h| !h.0.is_null());
        Some((host, sv, lv))
    }
}

unsafe fn is_window_below_target(hwnd: HWND, target: HWND) -> bool {
    unsafe {
        let mut cur = GetWindow(target, GW_HWNDNEXT).unwrap_or_default();
        for _ in 0..48 {
            if cur.0.is_null() {
                return false;
            }
            if cur == hwnd {
                return true;
            }
            cur = GetWindow(cur, GW_HWNDNEXT).unwrap_or_default();
        }
        false
    }
}

unsafe fn ensure_frameless_and_above_desktop(
    wp_hwnd: HWND,
    desktop_host: HWND,
    bounds: Option<(i32, i32, i32, i32)>,
    force_frame: bool,
) {
    unsafe {
        if IsIconic(wp_hwnd).as_bool() {
            let _ = ShowWindow(wp_hwnd, SW_RESTORE);
        }

        let cur_style = GetWindowLongW(wp_hwnd, GWL_STYLE);
        let strip_chrome = (WS_CAPTION.0 as i32)
            | (WS_THICKFRAME.0 as i32)
            | (WS_BORDER.0 as i32)
            | (WS_DLGFRAME.0 as i32)
            | (WS_SYSMENU.0 as i32)
            | (WS_MINIMIZEBOX.0 as i32)
            | (WS_MAXIMIZEBOX.0 as i32)
            | (WS_CHILD.0 as i32)
            | (WS_MINIMIZE.0 as i32);
        let clean_style = (cur_style & !strip_chrome)
            | (WS_POPUP.0 as i32)
            | (WS_VISIBLE.0 as i32)
            | (WS_CLIPSIBLINGS.0 as i32);
        let style_changed = clean_style != cur_style;
        if style_changed {
            SetWindowLongW(wp_hwnd, GWL_STYLE, clean_style);
        }

        let cur_owner = GetWindow(wp_hwnd, GW_OWNER).unwrap_or_default();
        if cur_owner != desktop_host {
            let _ = SetWindowLongPtrW(wp_hwnd, GWLP_HWNDPARENT, desktop_host.0 as isize);
        }

        let prev = GetWindow(desktop_host, GW_HWNDPREV).unwrap_or_default();
        let insert_after: Option<HWND> = if prev == wp_hwnd {
            None
        } else if prev.0.is_null()
            || (GetWindowLongW(prev, GWL_EXSTYLE) & (WS_EX_TOPMOST.0 as i32)) != 0
        {
            Some(HWND_TOP)
        } else {
            Some(prev)
        };

        let mut flags = SWP_NOACTIVATE
            | if force_frame || style_changed {
                SWP_FRAMECHANGED
            } else {
                SET_WINDOW_POS_FLAGS(0)
            };

        if let Some((wx, wy, ww, wh)) = bounds {
            if insert_after.is_none() {
                flags |= SWP_NOZORDER;
            }
            let _ = SetWindowPos(
                wp_hwnd,
                insert_after.unwrap_or(HWND_TOP),
                wx,
                wy,
                ww.max(320),
                wh.max(240),
                flags,
            );
        } else if insert_after.is_some() || style_changed || force_frame {
            if insert_after.is_none() {
                flags |= SWP_NOZORDER;
            }
            let _ = SetWindowPos(
                wp_hwnd,
                insert_after.unwrap_or(HWND_TOP),
                0,
                0,
                0,
                0,
                flags | SWP_NOMOVE | SWP_NOSIZE,
            );
        }

        if !IsWindowVisible(wp_hwnd).as_bool() {
            let _ = ShowWindow(wp_hwnd, SW_SHOWNOACTIVATE);
        }
    }
}

pub fn restore_desktop_icons_force() {
    unsafe {
        if let Some((host, sv, lv)) = find_shell_view_and_listview() {
            let visible_now = lv.map(|h| IsWindowVisible(h).as_bool()).unwrap_or(true);
            if !visible_now {
                let _ = SendMessageW(sv, WM_COMMAND, WPARAM(0x7402), LPARAM(0));
            }
            if let Some(h) = lv {
                if !IsWindowVisible(h).as_bool() {
                    let _ = ShowWindow(h, SW_SHOW);
                }
            }
            let _ = InvalidateRect(sv, None, true);
            let _ = InvalidateRect(host, None, true);
        }
    }
}

pub fn restore_desktop_icons_emergency() {
    if !OS_ICONS_HIDDEN_BY_APP.swap(false, Ordering::SeqCst) {
        return;
    }
    restore_desktop_icons_force();
}

unsafe extern "system" fn console_ctrl_handler(_ctrl_type: u32) -> BOOL {
    restore_desktop_icons_emergency();
    BOOL(0)
}

pub fn install_console_ctrl_handler() {
    unsafe {
        let _ = SetConsoleCtrlHandler(Some(console_ctrl_handler), true);
    }
}

pub fn watch_parent_and_restore_icons(parent_pid: u32) {
    unsafe {
        if let Ok(handle) = OpenProcess(PROCESS_SYNCHRONIZE, false, parent_pid) {
            let _ = WaitForSingleObject(handle, INFINITE);
            let _ = CloseHandle(handle);
        }
    }
    std::thread::sleep(Duration::from_millis(150));
    restore_desktop_icons_force();
}

fn spawn_icon_restore_watchdog() {
    if WATCHDOG_SPAWNED.swap(true, Ordering::SeqCst) {
        return;
    }
    if let Ok(exe) = std::env::current_exe() {
        let pid = std::process::id().to_string();
        // DETACHED_PROCESS (0x8) | CREATE_NEW_PROCESS_GROUP (0x200) | CREATE_NO_WINDOW (0x08000000)
        const DETACHED_FLAGS: u32 = 0x0800_0208;
        let _ = std::process::Command::new(exe)
            .args(["--watch-restore-icons", &pid])
            .creation_flags(DETACHED_FLAGS)
            .spawn();
    }
}

pub fn acquire_single_instance_or_focus() -> bool {
    unsafe {
        let Ok(_handle) = CreateMutexW(None, false, w!("Local\\SupernovaLabs_NovaWalldesk_SingleInstance")) else {
            return true;
        };
        if GetLastError() == ERROR_ALREADY_EXISTS {
            if let Ok(existing) = FindWindowW(PCWSTR::null(), w!("NovaWalldesk Studio & Settings")) {
                if !existing.0.is_null() {
                    let _ = ShowWindow(existing, SW_SHOW);
                    let _ = ShowWindow(existing, SW_RESTORE);
                    let _ = SetForegroundWindow(existing);
                }
            }
            return false;
        }
        // Keep the mutex handle valid for the lifetime of the process
        let _ = _handle;
        true
    }
}

use crate::{HitboxRegistry, OverlayClickMode, WallpaperAttachMode, WallpaperHost};

pub struct WindowsWallpaperHost {
    router_started: AtomicBool,
    overlay_is_click_through: AtomicBool,
    last_attached_hwnd: Mutex<Option<isize>>,
    original_style: Mutex<Option<i32>>,
}

impl WindowsWallpaperHost {
    pub fn new() -> Self {
        Self {
            router_started: AtomicBool::new(false),
            overlay_is_click_through: AtomicBool::new(true),
            last_attached_hwnd: Mutex::new(None),
            original_style: Mutex::new(None),
        }
    }
}

impl Default for WindowsWallpaperHost {
    fn default() -> Self {
        Self::new()
    }
}

struct EnumMonitorCtx {
    monitors: Vec<MonitorInfo>,
}

unsafe extern "system" fn enum_monitor_proc(
    hmon: HMONITOR,
    _hdc: HDC,
    _rect: *mut RECT,
    lparam: LPARAM,
) -> BOOL {
    unsafe {
        let ctx = &mut *(lparam.0 as *mut EnumMonitorCtx);
        let mut info = MONITORINFOEXW::default();
        info.monitorInfo.cbSize = std::mem::size_of::<MONITORINFOEXW>() as u32;
        if GetMonitorInfoW(hmon, &mut info as *mut _ as *mut _).as_bool() {
            let rc = info.monitorInfo.rcMonitor;
            let is_primary = (info.monitorInfo.dwFlags & 1) != 0;
            let name_end = info
                .szDevice
                .iter()
                .position(|&c| c == 0)
                .unwrap_or(info.szDevice.len());
            let name = String::from_utf16_lossy(&info.szDevice[..name_end]);
            let idx = ctx.monitors.len();
            ctx.monitors.push(MonitorInfo {
                id: if is_primary {
                    "primary".into()
                } else {
                    format!("monitor_{idx}")
                },
                name,
                x: rc.left,
                y: rc.top,
                width: (rc.right - rc.left).max(1) as u32,
                height: (rc.bottom - rc.top).max(1) as u32,
                scale_factor: 1.0,
                is_primary,
            });
        }
        BOOL(1)
    }
}

struct WorkerSearchCtx {
    shelldll_parent: Option<HWND>,
    sibling_workerw: Option<HWND>,
}

unsafe extern "system" fn enum_windows_for_workerw(hwnd: HWND, lparam: LPARAM) -> BOOL {
    unsafe {
        let ctx = &mut *(lparam.0 as *mut WorkerSearchCtx);
        if let Ok(shell_view) = FindWindowExW(hwnd, None, w!("SHELLDLL_DefView"), PCWSTR::null()) {
            if !shell_view.0.is_null() {
                ctx.shelldll_parent = Some(hwnd);
                if let Ok(worker) = FindWindowExW(None, hwnd, w!("WorkerW"), PCWSTR::null()) {
                    if !worker.0.is_null() {
                        ctx.sibling_workerw = Some(worker);
                    }
                }
                return BOOL(0);
            }
        }
        BOOL(1)
    }
}

unsafe fn is_cursor_over_desktop(pt: POINT) -> bool {
    unsafe {
        let hwnd = WindowFromPoint(pt);
        if hwnd.0.is_null() {
            return false;
        }
        let mut buf = [0u16; 128];
        let len = GetClassNameW(hwnd, &mut buf);
        let cls = String::from_utf16_lossy(&buf[..len as usize]);
        if matches!(
            cls.as_str(),
            "Progman" | "WorkerW" | "SysListView32" | "SHELLDLL_DefView"
        ) {
            return true;
        }
        if let Ok(parent) = GetParent(hwnd) {
            if !parent.0.is_null() {
                let plen = GetClassNameW(parent, &mut buf);
                let pcls = String::from_utf16_lossy(&buf[..plen as usize]);
                if matches!(
                    pcls.as_str(),
                    "Progman" | "WorkerW" | "SHELLDLL_DefView"
                ) {
                    return true;
                }
            }
        }
        false
    }
}

unsafe fn get_work_area_for_monitor(monitor: &MonitorInfo) -> (i32, i32, i32, i32) {
    struct WorkCtx {
        target_x: i32,
        target_y: i32,
        result: Option<(i32, i32, i32, i32)>,
    }
    unsafe extern "system" fn find_work(
        hmon: HMONITOR,
        _hdc: HDC,
        _rc: *mut RECT,
        lp: LPARAM,
    ) -> BOOL {
        unsafe {
            let ctx = &mut *(lp.0 as *mut WorkCtx);
            let mut info = MONITORINFOEXW::default();
            info.monitorInfo.cbSize = std::mem::size_of::<MONITORINFOEXW>() as u32;
            if GetMonitorInfoW(hmon, &mut info as *mut _ as *mut _).as_bool() {
                let m = info.monitorInfo.rcMonitor;
                if m.left == ctx.target_x && m.top == ctx.target_y {
                    let w = info.monitorInfo.rcWork;
                    ctx.result = Some((w.left, w.top, w.right - w.left, w.bottom - w.top));
                    return BOOL(0);
                }
            }
            BOOL(1)
        }
    }
    unsafe {
        let mut ctx = WorkCtx {
            target_x: monitor.x,
            target_y: monitor.y,
            result: None,
        };
        let _ = EnumDisplayMonitors(None, None, Some(find_work), LPARAM(&mut ctx as *mut _ as isize));
        ctx.result
            .unwrap_or((monitor.x, monitor.y, monitor.width as i32, (monitor.height as i32 - 48).max(200)))
    }
}

impl WallpaperHost for WindowsWallpaperHost {
    fn enumerate_monitors(&self) -> Vec<MonitorInfo> {
        let mut ctx = EnumMonitorCtx {
            monitors: Vec::new(),
        };
        unsafe {
            let _ = EnumDisplayMonitors(
                None,
                None,
                Some(enum_monitor_proc),
                LPARAM(&mut ctx as *mut _ as isize),
            );
        }
        if ctx.monitors.is_empty() {
            ctx.monitors.push(MonitorInfo {
                id: "primary".into(),
                name: "Primary Display".into(),
                x: 0,
                y: 0,
                width: 1920,
                height: 1080,
                scale_factor: 1.0,
                is_primary: true,
            });
        }
        ctx.monitors
    }

    fn get_monitor_work_area(&self, monitor_id: &str) -> WorkAreaBounds {
        let monitors = self.enumerate_monitors();
        let target = monitors
            .iter()
            .find(|m| m.id == monitor_id)
            .or_else(|| monitors.first())
            .cloned()
            .unwrap_or(MonitorInfo {
                id: "primary".into(),
                name: "Primary".into(),
                x: 0,
                y: 0,
                width: 1920,
                height: 1080,
                scale_factor: 1.0,
                is_primary: true,
            });
        let (wx, wy, ww, wh) = unsafe { get_work_area_for_monitor(&target) };
        WorkAreaBounds {
            monitor_id: target.id,
            x: wx,
            y: wy,
            width: ww.max(320) as u32,
            height: wh.max(240) as u32,
        }
    }

    fn attach_wallpaper(
        &self,
        window: &tauri::WebviewWindow,
        monitor: &MonitorInfo,
        mode: WallpaperAttachMode,
    ) -> Result<String, DomainError> {
        let raw_hwnd = window
            .hwnd()
            .map_err(|e| DomainError::Wallpaper(e.to_string()))?;
        let hwnd = HWND(raw_hwnd.0);
        *self.last_attached_hwnd.lock() = Some(hwnd.0 as isize);

        unsafe {
            if mode == WallpaperAttachMode::Paused {
                let _ = window.hide();
                return Ok("paused".into());
            }

            let _ = window.set_decorations(false);
            let _ = window.set_shadow(false);
            let _ = window.unminimize();
            let _ = window.show();

            let current_style = GetWindowLongW(hwnd, GWL_STYLE);
            let mut orig = self.original_style.lock();
            if orig.is_none() {
                *orig = Some(current_style);
            }
            drop(orig);

            let (wx, wy, ww, wh) = get_work_area_for_monitor(monitor);
            let _ = SetParent(hwnd, None);

            let ex = GetWindowLongW(hwnd, GWL_EXSTYLE);
            SetWindowLongW(
                hwnd,
                GWL_EXSTYLE,
                (ex | (WS_EX_TOOLWINDOW.0 as i32))
                    & !(WS_EX_NOACTIVATE.0 as i32)
                    & !(WS_EX_TRANSPARENT.0 as i32),
            );
            let _ = window.set_skip_taskbar(true);
            let _ = window.set_ignore_cursor_events(false);

            // Bind Win32 owner (GWLP_HWNDPARENT) to desktop_host (Progman/WorkerW) and position
            // strictly above desktop_host (below all user windows) without ever clipping or
            // letting DWM minimize/frame-corrupt the frameless surface.
            if let Some((desktop_host, _, _)) = find_shell_view_and_listview() {
                ensure_frameless_and_above_desktop(hwnd, desktop_host, Some((wx, wy, ww, wh)), true);
            } else {
                let strip_chrome = (WS_CAPTION.0 as i32)
                    | (WS_THICKFRAME.0 as i32)
                    | (WS_BORDER.0 as i32)
                    | (WS_DLGFRAME.0 as i32)
                    | (WS_SYSMENU.0 as i32)
                    | (WS_MINIMIZEBOX.0 as i32)
                    | (WS_MAXIMIZEBOX.0 as i32)
                    | (WS_CHILD.0 as i32)
                    | (WS_MINIMIZE.0 as i32);
                let clean_style = (current_style & !strip_chrome)
                    | (WS_POPUP.0 as i32)
                    | (WS_VISIBLE.0 as i32)
                    | (WS_CLIPSIBLINGS.0 as i32);
                SetWindowLongW(hwnd, GWL_STYLE, clean_style);
                let _ = SetWindowPos(
                    hwnd,
                    HWND_BOTTOM,
                    wx,
                    wy,
                    ww.max(320),
                    wh.max(240),
                    SWP_NOACTIVATE | SWP_FRAMECHANGED,
                );
                let _ = ShowWindow(hwnd, SW_SHOWNOACTIVATE);
            }

            let label = if mode == WallpaperAttachMode::BottomWindow {
                "bottom_window"
            } else {
                "interactive_bottom_desktop"
            };
            info!(mode = label, x = wx, y = wy, w = ww, h = wh, "Wallpaper attached in interactive bottom-most desktop mode");
            return Ok(label.into());
        }
    }

    fn detach_wallpaper(&self, window: &tauri::WebviewWindow) -> Result<(), DomainError> {
        let raw_hwnd = window
            .hwnd()
            .map_err(|e| DomainError::Wallpaper(e.to_string()))?;
        let hwnd = HWND(raw_hwnd.0);
        unsafe {
            let _ = SetParent(hwnd, None);
            let _ = SetWindowLongPtrW(hwnd, GWLP_HWNDPARENT, 0);
            let _ = window.set_decorations(false);
            let _ = window.set_shadow(false);
            if let Some(orig) = *self.original_style.lock() {
                let clean = (orig
                    & !(WS_CAPTION.0 as i32)
                    & !(WS_THICKFRAME.0 as i32)
                    & !(WS_CHILD.0 as i32))
                    | (WS_POPUP.0 as i32)
                    | (WS_VISIBLE.0 as i32);
                SetWindowLongW(hwnd, GWL_STYLE, clean);
            } else {
                let st = GetWindowLongW(hwnd, GWL_STYLE);
                SetWindowLongW(
                    hwnd,
                    GWL_STYLE,
                    (st & !(WS_CHILD.0 as i32) & !(WS_CAPTION.0 as i32) & !(WS_THICKFRAME.0 as i32))
                        | (WS_POPUP.0 as i32)
                        | (WS_VISIBLE.0 as i32),
                );
            }
            let _ = SetWindowPos(
                hwnd,
                None,
                0,
                0,
                0,
                0,
                SWP_NOMOVE | SWP_NOSIZE | SWP_NOZORDER | SWP_FRAMECHANGED,
            );
        }
        Ok(())
    }

    fn configure_overlay(
        &self,
        window: &tauri::WebviewWindow,
        monitor: &MonitorInfo,
    ) -> Result<(), DomainError> {
        let raw_hwnd = window
            .hwnd()
            .map_err(|e| DomainError::Wallpaper(e.to_string()))?;
        let hwnd = HWND(raw_hwnd.0);
        unsafe {
            let (wx, wy, ww, wh) = get_work_area_for_monitor(monitor);
            // Keep Tauri/Tao's frameless transparent WebView2 composition intact:
            // DO NOT alter GWL_STYLE, add WS_EX_LAYERED, or send SWP_FRAMECHANGED.
            let _ = window.set_decorations(false);
            let _ = window.set_shadow(false);
            let _ = window.set_always_on_top(true);
            let _ = window.set_skip_taskbar(true);
            let _ = window.set_position(tauri::PhysicalPosition::new(wx, wy));
            let _ = window.set_size(tauri::PhysicalSize::new(
                ww.max(320) as u32,
                wh.max(240) as u32,
            ));
            let ex = GetWindowLongW(hwnd, GWL_EXSTYLE);
            SetWindowLongW(
                hwnd,
                GWL_EXSTYLE,
                ex | (WS_EX_TOOLWINDOW.0 as i32) | (WS_EX_NOACTIVATE.0 as i32),
            );
            let _ = window.set_ignore_cursor_events(true);
            self.overlay_is_click_through.store(true, Ordering::Relaxed);
        }
        Ok(())
    }

    fn set_overlay_click_through(
        &self,
        window: &tauri::WebviewWindow,
        click_through: bool,
    ) -> Result<(), DomainError> {
        let prev = self
            .overlay_is_click_through
            .swap(click_through, Ordering::Relaxed);
        if prev == click_through {
            return Ok(());
        }
        let _ = window.set_ignore_cursor_events(click_through);
        Ok(())
    }

    fn start_input_router(
        &self,
        app_handle: tauri::AppHandle,
        hitboxes: Arc<HitboxRegistry>,
    ) -> Result<(), DomainError> {
        if self.router_started.swap(true, Ordering::SeqCst) {
            return Ok(());
        }

        let host_monitors = self.enumerate_monitors();
        let primary_bounds = host_monitors.into_iter().next().unwrap_or(MonitorInfo {
            id: "primary".into(),
            name: "Primary".into(),
            x: 0,
            y: 0,
            width: 1920,
            height: 1080,
            scale_factor: 1.0,
            is_primary: true,
        });

        let overlay_ct_flag = Arc::new(AtomicBool::new(true));

        std::thread::Builder::new()
            .name("mochi-input-router".into())
            .spawn(move || {
                let mut prev_lbutton_down = false;
                let mut last_emit = Instant::now();
                let mut last_pt = POINT { x: -1, y: -1 };
                let mut last_explorer_check = Instant::now();
                let mut last_desktop_guard = Instant::now();
                let mut last_progman_hwnd: isize = 0;
                let mut last_work_area = unsafe { get_work_area_for_monitor(&primary_bounds) };

                loop {
                    std::thread::sleep(Duration::from_millis(16));

                    // Lightweight Show-Desktop, Un-Minimize & Owner/Z-Order Guard (~150ms):
                    // Keeps `wallpaper-primary` frameless, un-minimized, owned by desktop_host (Progman/WorkerW),
                    // and seated strictly above desktop_host (below normal app windows).
                    if last_desktop_guard.elapsed() >= Duration::from_millis(150) {
                        last_desktop_guard = Instant::now();
                        if hitboxes.wallpaper_mode() != WallpaperAttachMode::Paused
                            && !hitboxes.is_wallpaper_interactive()
                        {
                            if let Some(wp) = app_handle.get_webview_window("wallpaper-primary") {
                                if let Ok(raw_hwnd) = wp.hwnd() {
                                    let wp_hwnd = HWND(raw_hwnd.0);
                                    unsafe {
                                        if let Some((desktop_host, _, _)) = find_shell_view_and_listview() {
                                            let iconic = IsIconic(wp_hwnd).as_bool();
                                            let hidden = !IsWindowVisible(wp_hwnd).as_bool();
                                            let owner_mismatch = GetWindow(wp_hwnd, GW_OWNER).unwrap_or_default() != desktop_host;
                                            let below_desktop = is_window_below_target(wp_hwnd, desktop_host);
                                            let desktop_raised = GetForegroundWindow() == desktop_host
                                                && GetWindow(desktop_host, GW_HWNDPREV).unwrap_or_default() != wp_hwnd;
                                            let mut rc = RECT::default();
                                            let rect_mismatch = if GetWindowRect(wp_hwnd, &mut rc).is_ok() {
                                                let (wx, wy, ww, wh) = last_work_area;
                                                rc.left != wx
                                                    || rc.top != wy
                                                    || (rc.right - rc.left) != ww.max(320)
                                                    || (rc.bottom - rc.top) != wh.max(240)
                                            } else {
                                                false
                                            };
                                            let regressed_style = (GetWindowLongW(wp_hwnd, GWL_STYLE)
                                                & ((WS_CAPTION.0 as i32) | (WS_MINIMIZE.0 as i32)))
                                                != 0;

                                            if iconic
                                                || hidden
                                                || owner_mismatch
                                                || below_desktop
                                                || desktop_raised
                                                || rect_mismatch
                                                || regressed_style
                                            {
                                                ensure_frameless_and_above_desktop(
                                                    wp_hwnd,
                                                    desktop_host,
                                                    Some(last_work_area),
                                                    false,
                                                );
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }

                    // Explorer restart & taskbar work-area watchdog every 2 seconds
                    if last_explorer_check.elapsed() >= Duration::from_secs(2) {
                        last_explorer_check = Instant::now();
                        let cur_wa = unsafe { get_work_area_for_monitor(&primary_bounds) };
                        if cur_wa != last_work_area {
                            last_work_area = cur_wa;
                            let _ = WorkAreaChangedEvent {
                                work_area: WorkAreaBounds {
                                    monitor_id: primary_bounds.id.clone(),
                                    x: cur_wa.0,
                                    y: cur_wa.1,
                                    width: cur_wa.2.max(320) as u32,
                                    height: cur_wa.3.max(240) as u32,
                                },
                            }
                            .emit(&app_handle);
                        }
                        unsafe {
                            if let Ok(progman) = FindWindowW(w!("Progman"), PCWSTR::null()) {
                                let cur = progman.0 as isize;
                                if last_progman_hwnd != 0 && cur != 0 && cur != last_progman_hwnd {
                                    if let Some(wp) = app_handle.get_webview_window("wallpaper-primary") {
                                        if hitboxes.wallpaper_mode() == WallpaperAttachMode::DesktopLayer
                                            && !hitboxes.is_wallpaper_interactive()
                                        {
                                            let host = WindowsWallpaperHost::new();
                                            let _ = host.attach_wallpaper(
                                                &wp,
                                                &primary_bounds,
                                                WallpaperAttachMode::DesktopLayer,
                                            );
                                        }
                                    }
                                }
                                last_progman_hwnd = cur;
                            }
                        }
                    }

                    let mut pt = POINT { x: 0, y: 0 };
                    let got_pos = unsafe { GetCursorPos(&mut pt).is_ok() };
                    if !got_pos {
                        continue;
                    }

                    let lbutton_down = unsafe { (GetAsyncKeyState(VK_LBUTTON.0 as i32) as u16 & 0x8000) != 0 };
                    let alt_down = unsafe { (GetAsyncKeyState(VK_MENU.0 as i32) as u16 & 0x8000) != 0 };
                    let clicked = lbutton_down && !prev_lbutton_down;
                    prev_lbutton_down = lbutton_down;

                    // Convert screen coords to overlay window logical coords
                    let mut overlay_scale = 1.0_f64;
                    let mut overlay_origin_x = primary_bounds.x as f64;
                    let mut overlay_origin_y = primary_bounds.y as f64;
                    if let Some(overlay_win) = app_handle.get_webview_window("pet-overlay") {
                        overlay_scale = overlay_win.scale_factor().unwrap_or(1.0);
                        if let Ok(pos) = overlay_win.outer_position() {
                            overlay_origin_x = pos.x as f64;
                            overlay_origin_y = pos.y as f64;
                        }
                        let ox = (pt.x as f64 - overlay_origin_x) / overlay_scale;
                        let oy = (pt.y as f64 - overlay_origin_y) / overlay_scale;
                        let hit_overlay = hitboxes.hit_test_overlay("primary", ox, oy);

                        let mode = hitboxes.overlay_mode();
                        let should_be_click_through = match mode {
                            OverlayClickMode::FullGhost => !alt_down,
                            OverlayClickMode::AutoDodge => {
                                // Click-through unless hovering a pet hitbox (not a HUD card) or holding Alt
                                if alt_down {
                                    false
                                } else {
                                    match &hit_overlay {
                                        Some(id) if id.starts_with("pet_") => lbutton_down,
                                        _ => true,
                                    }
                                }
                            }
                            OverlayClickMode::SmartHover => {
                                // Click-through whenever outside registered compact hitboxes
                                hit_overlay.is_none()
                            }
                        };

                        let prev_ct = overlay_ct_flag.swap(should_be_click_through, Ordering::Relaxed);
                        if prev_ct != should_be_click_through {
                            let _ = overlay_win.set_ignore_cursor_events(should_be_click_through);
                        }
                    }

                    let over_desktop = unsafe { is_cursor_over_desktop(pt) };
                    let lx = (pt.x as f64 - primary_bounds.x as f64) / overlay_scale;
                    let ly = (pt.y as f64 - primary_bounds.y as f64) / overlay_scale;
                    let norm_x = (lx / (primary_bounds.width as f64 / overlay_scale)).clamp(0.0, 1.0);
                    let norm_y = (ly / (primary_bounds.height as f64 / overlay_scale)).clamp(0.0, 1.0);

                    let clicked_widget_id = if clicked && over_desktop && !hitboxes.is_wallpaper_interactive() {
                        hitboxes.hit_test_wallpaper("primary", lx, ly)
                    } else {
                        None
                    };

                    let moved = pt.x != last_pt.x || pt.y != last_pt.y;
                    if (moved && last_emit.elapsed() >= Duration::from_millis(24))
                        || clicked_widget_id.is_some()
                    {
                        last_pt = pt;
                        last_emit = Instant::now();
                        let _ = DesktopPointerEvent {
                            monitor_id: "primary".into(),
                            norm_x,
                            norm_y,
                            logical_x: lx,
                            logical_y: ly,
                            over_desktop,
                            clicked_widget_id,
                        }
                        .emit(&app_handle);
                    }
                }
            })
            .map_err(|e| DomainError::Wallpaper(format!("Failed to start input router: {e}")))?;

        Ok(())
    }

    fn toggle_desktop_icons(&self) -> Result<bool, DomainError> {
        let cur = self.is_desktop_icons_visible()?;
        self.set_desktop_icons_visible(!cur)
    }

    fn is_desktop_icons_visible(&self) -> Result<bool, DomainError> {
        unsafe {
            let (_host, _sv, lv) = find_shell_view_and_listview()
                .ok_or_else(|| DomainError::Wallpaper("Desktop icon host tidak ditemukan".into()))?;
            Ok(lv.map(|h| IsWindowVisible(h).as_bool()).unwrap_or(true))
        }
    }

    fn set_desktop_icons_visible(&self, visible: bool) -> Result<bool, DomainError> {
        unsafe {
            let (host, sv, lv) = find_shell_view_and_listview()
                .ok_or_else(|| DomainError::Wallpaper("Desktop icon host tidak ditemukan".into()))?;
            let current = lv.map(|h| IsWindowVisible(h).as_bool()).unwrap_or(true);
            if current != visible {
                let _ = SendMessageW(sv, WM_COMMAND, WPARAM(0x7402), LPARAM(0));
            }
            if visible {
                if let Some(h) = lv {
                    if !IsWindowVisible(h).as_bool() {
                        let _ = ShowWindow(h, SW_SHOW);
                    }
                }
                let _ = InvalidateRect(sv, None, true);
                let _ = InvalidateRect(host, None, true);
            } else {
                spawn_icon_restore_watchdog();
            }
            OS_ICONS_HIDDEN_BY_APP.store(!visible, Ordering::SeqCst);
            info!(
                visible,
                changed = (current != visible),
                "Updated Windows desktop icons visibility"
            );
            Ok(visible)
        }
    }

    fn pin_wallpaper_to_bottom(&self, window: &tauri::WebviewWindow) {
        if let Ok(raw_hwnd) = window.hwnd() {
            let hwnd = HWND(raw_hwnd.0);
            unsafe {
                if let Some((desktop_host, _, _)) = find_shell_view_and_listview() {
                    ensure_frameless_and_above_desktop(hwnd, desktop_host, None, false);
                } else {
                    let _ = SetWindowPos(
                        hwnd,
                        HWND_BOTTOM,
                        0,
                        0,
                        0,
                        0,
                        SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE,
                    );
                }
            }
        }
    }
}

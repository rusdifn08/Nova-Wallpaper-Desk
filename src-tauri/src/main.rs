#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    let args: Vec<String> = std::env::args().collect();
    if let Some(pos) = args.iter().position(|a| a == "--watch-restore-icons") {
        if let Some(pid_str) = args.get(pos + 1) {
            if let Ok(pid) = pid_str.parse::<u32>() {
                mochi_wallpaper::watch_parent_and_restore_icons(pid);
                return;
            }
        }
    }
    if args.iter().any(|a| a == "--restore-icons-now") {
        mochi_wallpaper::restore_desktop_icons_force();
        return;
    }
    mochidesk_lib::run();
}

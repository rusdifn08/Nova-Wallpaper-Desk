/// Automatically classifies an application shortcut name into a clean genre bucket:
/// `'games' | 'dev' | 'multimedia' | 'browsers' | 'tools'`.
pub fn classify_app_genre(name: &str) -> &'static str {
    let lower = name.to_lowercase();

    let game_keywords = [
        "valorant",
        "riot",
        "roblox",
        "playnite",
        "bluestacks",
        "pcsx2",
        "point blank",
        "naruto",
        "overcooked",
        "it takes two",
        "dmc",
        "devil may cry",
        "pes ",
        "pro evolution",
        "little nightmares",
        "solo leveling",
        "biped",
        "haven",
        "netmarble",
        "split fiction",
        "clair obscur",
        "expedition 33",
        "hunter",
        "brothers",
        "revenge of the savage",
        "nickelodeon",
        "z-launcher",
        "grok build",
        "steam",
        "epic games",
        "genshin",
        "minecraft",
        "game",
    ];
    if game_keywords.iter().any(|k| lower.contains(k)) {
        return "games";
    }

    let dev_keywords = [
        "visual studio",
        "vscode",
        "vs code",
        "cursor",
        "webstorm",
        "github",
        "git bash",
        "docker",
        "insomnia",
        "mqttx",
        "antigravity",
        "deepseek",
        "kimi",
        "hermes",
        "python",
        "node",
        "terminal",
        "powershell",
        "intellij",
        "android studio",
    ];
    if dev_keywords.iter().any(|k| lower.contains(k)) {
        return "dev";
    }

    let browser_keywords = [
        "chrome",
        "edge",
        "opera",
        "firefox",
        "brave",
        "vivaldi",
        "discord",
        "whatsapp",
        "telegram",
        "slack",
    ];
    if browser_keywords.iter().any(|k| lower.contains(k)) {
        return "browsers";
    }

    let multimedia_keywords = [
        "vlc",
        "obs",
        "spotify",
        "sketchup",
        "layout",
        "yt downloader",
        "youtube",
        "pdf-xchange",
        "pdf-tools",
        "photoshop",
        "blender",
        "figma",
        "canva",
        "premiere",
        "audacity",
        "media player",
        "artcraft",
        "crystal mark",
    ];
    if multimedia_keywords.iter().any(|k| lower.contains(k)) {
        return "multimedia";
    }

    "tools"
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_classify_app_genre() {
        assert_eq!(classify_app_genre("VALORANT"), "games");
        assert_eq!(classify_app_genre("BlueStacks 5"), "games");
        assert_eq!(classify_app_genre("Visual Studio Code"), "dev");
        assert_eq!(classify_app_genre("Docker Desktop"), "dev");
        assert_eq!(classify_app_genre("Google Chrome"), "browsers");
        assert_eq!(classify_app_genre("VLC media player"), "multimedia");
        assert_eq!(classify_app_genre("SketchUp 2025"), "multimedia");
        assert_eq!(classify_app_genre("AnyDesk"), "tools");
        assert_eq!(classify_app_genre("DS4Windows - Shortcut"), "tools");
    }
}

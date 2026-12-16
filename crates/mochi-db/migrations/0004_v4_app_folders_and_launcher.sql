-- ============================================================================
-- NOVAWALLDESK v4.0 ADDITIVE MIGRATION — APP GENRE FOLDERS & DESKTOP LAUNCHER
-- ============================================================================

CREATE TABLE IF NOT EXISTS app_folders (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    genre_key TEXT NOT NULL, -- 'games' | 'dev' | 'multimedia' | 'tools' | 'browsers' | 'custom'
    icon_emoji TEXT NOT NULL DEFAULT '📁',
    accent_hex TEXT NOT NULL DEFAULT '#FF5B37',
    sort_order INTEGER NOT NULL DEFAULT 0,
    is_collapsed INTEGER NOT NULL DEFAULT 0,
    show_on_wallpaper INTEGER NOT NULL DEFAULT 1,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS app_shortcuts (
    id TEXT PRIMARY KEY,
    folder_id TEXT NOT NULL REFERENCES app_folders(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    target_path TEXT NOT NULL UNIQUE,
    genre_key TEXT NOT NULL,
    is_pinned INTEGER NOT NULL DEFAULT 0,
    launch_count INTEGER NOT NULL DEFAULT 0,
    last_launched_at INTEGER,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_app_shortcuts_folder ON app_shortcuts(folder_id, is_pinned DESC, launch_count DESC, name ASC);

-- ============================================================================
-- MOCHIDESK OFFLINE-FIRST LOCAL DATABASE SCHEMA (SQLite 3.45+ / SQLx)
-- All timestamps are stored as INTEGER (Unix Epoch Milliseconds UTC)
-- All IDs are TEXT (UUIDv7)
-- ============================================================================

-- 1. USER PROFILE, COMPANION & COZY GAMIFICATION
CREATE TABLE IF NOT EXISTS user_profile (
    id TEXT PRIMARY KEY,
    display_name TEXT NOT NULL DEFAULT 'Friend',
    active_companion_id TEXT NOT NULL DEFAULT 'mochi_cat',
    focus_coins INTEGER NOT NULL DEFAULT 250,
    total_xp INTEGER NOT NULL DEFAULT 0,
    level INTEGER NOT NULL DEFAULT 1,
    daily_focus_goal_minutes INTEGER NOT NULL DEFAULT 120,
    daily_water_goal_ml INTEGER NOT NULL DEFAULT 2000,
    workday_start_hour INTEGER NOT NULL DEFAULT 9,
    workday_end_hour INTEGER NOT NULL DEFAULT 18,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS companion_inventory (
    id TEXT PRIMARY KEY,
    item_key TEXT NOT NULL UNIQUE,
    item_category TEXT NOT NULL,
    is_equipped INTEGER NOT NULL DEFAULT 0,
    equipped_slot TEXT,
    unlocked_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS achievements (
    id TEXT PRIMARY KEY,
    code TEXT NOT NULL UNIQUE,
    progress_current INTEGER NOT NULL DEFAULT 0,
    progress_target INTEGER NOT NULL,
    unlocked_at INTEGER
);

-- 2. PROJECTS, TAGS & HIERARCHICAL TASKS (TO-DO / KANBAN / QUESTS)
CREATE TABLE IF NOT EXISTS projects (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    color_hex TEXT NOT NULL DEFAULT '#FF9EBB',
    icon_name TEXT NOT NULL DEFAULT 'folder',
    sort_order REAL NOT NULL DEFAULT 0.0,
    is_archived INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    deleted_at INTEGER
);

CREATE TABLE IF NOT EXISTS tasks (
    id TEXT PRIMARY KEY,
    project_id TEXT REFERENCES projects(id) ON DELETE SET NULL,
    parent_task_id TEXT REFERENCES tasks(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description_md TEXT DEFAULT '',
    status TEXT NOT NULL DEFAULT 'todo',
    priority INTEGER NOT NULL DEFAULT 3,
    quest_type TEXT NOT NULL DEFAULT 'side',
    estimated_pomodoros INTEGER NOT NULL DEFAULT 1,
    completed_pomodoros INTEGER NOT NULL DEFAULT 0,
    due_at INTEGER,
    scheduled_start_at INTEGER,
    scheduled_end_at INTEGER,
    recurrence_rule TEXT,
    sort_order REAL NOT NULL DEFAULT 0.0,
    completed_at INTEGER,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    deleted_at INTEGER
);

CREATE INDEX IF NOT EXISTS idx_tasks_status_due ON tasks(status, due_at) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_tasks_project ON tasks(project_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_tasks_schedule ON tasks(scheduled_start_at, scheduled_end_at) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS tags (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    color_hex TEXT NOT NULL DEFAULT '#A5D8FF',
    created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS task_tags (
    task_id TEXT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
    tag_id TEXT NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
    PRIMARY KEY (task_id, tag_id)
);

-- 3. POMODORO & FLOWTIME SESSIONS
CREATE TABLE IF NOT EXISTS focus_sessions (
    id TEXT PRIMARY KEY,
    task_id TEXT REFERENCES tasks(id) ON DELETE SET NULL,
    project_id TEXT REFERENCES projects(id) ON DELETE SET NULL,
    mode TEXT NOT NULL,
    planned_duration_sec INTEGER NOT NULL,
    actual_duration_sec INTEGER NOT NULL,
    status TEXT NOT NULL,
    interruption_count INTEGER NOT NULL DEFAULT 0,
    focus_rating INTEGER,
    coins_earned INTEGER NOT NULL DEFAULT 0,
    xp_earned INTEGER NOT NULL DEFAULT 0,
    started_at INTEGER NOT NULL,
    ended_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_focus_sessions_time ON focus_sessions(started_at, ended_at);

-- 4. HABIT TRACKER & LIVING GARDEN
CREATE TABLE IF NOT EXISTS habits (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    icon_name TEXT NOT NULL DEFAULT 'sprout',
    color_hex TEXT NOT NULL DEFAULT '#8CE99A',
    habit_type TEXT NOT NULL DEFAULT 'boolean',
    target_value REAL NOT NULL DEFAULT 1.0,
    unit_label TEXT DEFAULT '',
    frequency_days TEXT NOT NULL DEFAULT '1,2,3,4,5,6,7',
    linked_plant_slot TEXT,
    current_streak INTEGER NOT NULL DEFAULT 0,
    best_streak INTEGER NOT NULL DEFAULT 0,
    freeze_tokens INTEGER NOT NULL DEFAULT 2,
    is_archived INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    deleted_at INTEGER
);

CREATE TABLE IF NOT EXISTS habit_logs (
    id TEXT PRIMARY KEY,
    habit_id TEXT NOT NULL REFERENCES habits(id) ON DELETE CASCADE,
    log_date TEXT NOT NULL,
    recorded_value REAL NOT NULL DEFAULT 1.0,
    is_completed INTEGER NOT NULL DEFAULT 1,
    is_frozen INTEGER NOT NULL DEFAULT 0,
    note TEXT DEFAULT '',
    created_at INTEGER NOT NULL,
    UNIQUE(habit_id, log_date)
);

-- 5. STICKY NOTES & MARKDOWN SCRATCHPAD
CREATE TABLE IF NOT EXISTS notes (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL DEFAULT '',
    content_md TEXT NOT NULL DEFAULT '',
    note_type TEXT NOT NULL DEFAULT 'sticky',
    paper_style TEXT NOT NULL DEFAULT 'pastel_yellow',
    tape_style TEXT DEFAULT 'washi_dots',
    is_pinned_to_wallpaper INTEGER NOT NULL DEFAULT 1,
    pos_x REAL DEFAULT 100.0,
    pos_y REAL DEFAULT 100.0,
    width REAL DEFAULT 260.0,
    height REAL DEFAULT 240.0,
    rotation_deg REAL DEFAULT 0.0,
    monitor_id TEXT DEFAULT 'primary',
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    deleted_at INTEGER
);

-- 6. DAILY MICRO-JOURNAL, MOOD & WELLNESS LOGS
CREATE TABLE IF NOT EXISTS daily_checkins (
    id TEXT PRIMARY KEY,
    checkin_date TEXT NOT NULL UNIQUE,
    morning_intention TEXT DEFAULT '',
    evening_reflection TEXT DEFAULT '',
    mood_code TEXT,
    energy_level INTEGER,
    gratitude_json TEXT DEFAULT '[]',
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS wellness_logs (
    id TEXT PRIMARY KEY,
    log_type TEXT NOT NULL,
    value_numeric REAL NOT NULL DEFAULT 1.0,
    recorded_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_wellness_type_time ON wellness_logs(log_type, recorded_at);

-- 7. COUNTDOWNS & MILESTONES
CREATE TABLE IF NOT EXISTS countdowns (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    target_at INTEGER NOT NULL,
    start_at INTEGER NOT NULL,
    color_hex TEXT NOT NULL DEFAULT '#FFD43B',
    icon_name TEXT NOT NULL DEFAULT 'sparkles',
    show_on_wallpaper INTEGER NOT NULL DEFAULT 1,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    deleted_at INTEGER
);

-- 8. WORKSPACE PROFILES, THEMES, WIDGET LAYOUTS & SOUNDSCAPES
CREATE TABLE IF NOT EXISTS workspace_profiles (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    icon_name TEXT NOT NULL DEFAULT 'sparkles',
    theme_id TEXT NOT NULL DEFAULT 'mochi_cat_cafe',
    weather_override TEXT DEFAULT 'theme_default',
    time_override TEXT DEFAULT 'auto',
    sound_preset_id TEXT,
    is_active INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS widget_instances (
    id TEXT PRIMARY KEY,
    profile_id TEXT NOT NULL REFERENCES workspace_profiles(id) ON DELETE CASCADE,
    monitor_id TEXT NOT NULL DEFAULT 'primary',
    widget_type TEXT NOT NULL,
    pos_x REAL NOT NULL,
    pos_y REAL NOT NULL,
    width REAL NOT NULL,
    height REAL NOT NULL,
    z_index INTEGER NOT NULL DEFAULT 1,
    opacity REAL NOT NULL DEFAULT 0.92,
    is_locked INTEGER NOT NULL DEFAULT 0,
    is_visible INTEGER NOT NULL DEFAULT 1,
    config_json TEXT NOT NULL DEFAULT '{}',
    updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS soundscape_presets (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    is_builtin INTEGER NOT NULL DEFAULT 0,
    master_volume REAL NOT NULL DEFAULT 0.7,
    tracks_json TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
);

-- 9. LOCAL ACTIVITY INSIGHTS & DISTRACTION SHIELD (100% OPT-IN & LOCAL ONLY)
CREATE TABLE IF NOT EXISTS distraction_rules (
    id TEXT PRIMARY KEY,
    match_type TEXT NOT NULL,
    pattern TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'distracting',
    nudge_mode TEXT NOT NULL DEFAULT 'gentle',
    grace_period_sec INTEGER NOT NULL DEFAULT 15,
    is_enabled INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS app_activity_hourly (
    id TEXT PRIMARY KEY,
    hour_bucket_utc INTEGER NOT NULL,
    app_name TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'neutral',
    active_seconds INTEGER NOT NULL DEFAULT 0,
    UNIQUE(hour_bucket_utc, app_name)
);

-- 10. KEY-VALUE APPLICATION SETTINGS & FUTURE CRDT SYNC OUTBOX
CREATE TABLE IF NOT EXISTS app_settings (
    key TEXT PRIMARY KEY,
    value_json TEXT NOT NULL,
    updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS custom_themes (
    id TEXT PRIMARY KEY,
    manifest_json TEXT NOT NULL,
    installed_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS local_changelog (
    seq INTEGER PRIMARY KEY AUTOINCREMENT,
    entity_type TEXT NOT NULL,
    entity_id TEXT NOT NULL,
    operation TEXT NOT NULL,
    payload_json TEXT NOT NULL,
    recorded_at INTEGER NOT NULL
);

-- 11. FTS5 FULL-TEXT SEARCH VIRTUAL TABLE & TRIGGERS
CREATE VIRTUAL TABLE IF NOT EXISTS global_search_fts USING fts5(
    entity_type UNINDEXED,
    entity_id UNINDEXED,
    title,
    body,
    tokenize = 'unicode61 remove_diacritics 2'
);

CREATE TRIGGER IF NOT EXISTS trg_tasks_fts_insert AFTER INSERT ON tasks BEGIN
    INSERT INTO global_search_fts(entity_type, entity_id, title, body)
    VALUES ('task', NEW.id, NEW.title, COALESCE(NEW.description_md, ''));
END;

CREATE TRIGGER IF NOT EXISTS trg_tasks_fts_update AFTER UPDATE ON tasks BEGIN
    DELETE FROM global_search_fts WHERE entity_type = 'task' AND entity_id = OLD.id;
    INSERT INTO global_search_fts(entity_type, entity_id, title, body)
    SELECT 'task', NEW.id, NEW.title, COALESCE(NEW.description_md, '')
    WHERE NEW.deleted_at IS NULL;
END;

CREATE TRIGGER IF NOT EXISTS trg_tasks_fts_delete AFTER DELETE ON tasks BEGIN
    DELETE FROM global_search_fts WHERE entity_type = 'task' AND entity_id = OLD.id;
END;

CREATE TRIGGER IF NOT EXISTS trg_notes_fts_insert AFTER INSERT ON notes BEGIN
    INSERT INTO global_search_fts(entity_type, entity_id, title, body)
    VALUES ('note', NEW.id, NEW.title, NEW.content_md);
END;

CREATE TRIGGER IF NOT EXISTS trg_notes_fts_update AFTER UPDATE ON notes BEGIN
    DELETE FROM global_search_fts WHERE entity_type = 'note' AND entity_id = OLD.id;
    INSERT INTO global_search_fts(entity_type, entity_id, title, body)
    SELECT 'note', NEW.id, NEW.title, NEW.content_md
    WHERE NEW.deleted_at IS NULL;
END;

CREATE TRIGGER IF NOT EXISTS trg_notes_fts_delete AFTER DELETE ON notes BEGIN
    DELETE FROM global_search_fts WHERE entity_type = 'note' AND entity_id = OLD.id;
END;

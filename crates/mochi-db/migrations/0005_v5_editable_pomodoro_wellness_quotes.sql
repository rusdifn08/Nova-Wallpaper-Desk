-- ============================================================================
-- NOVAWALLDESK v5.0 MIGRATION — BY SUPERNOVA LABS STUDIO
-- Editable Pomodoro Presets, Custom Wellness Rituals, Per-Card Visual Styles,
-- Inline Custom Quotes & Direct Desktop UX State
-- ============================================================================

-- 1. CUSTOMIZABLE POMODORO PRESETS (DURASI BEBAS & SKIN FISIK)
CREATE TABLE IF NOT EXISTS pomodoro_presets (
    id TEXT PRIMARY KEY,                      -- UUIDv7
    name TEXT NOT NULL,                       -- e.g., 'Classic 25/5', 'Deep Work 50/10', 'Skripsi 40/10'
    focus_minutes INTEGER NOT NULL DEFAULT 25,
    short_break_minutes INTEGER NOT NULL DEFAULT 5,
    long_break_minutes INTEGER NOT NULL DEFAULT 15,
    cycles_before_long_break INTEGER NOT NULL DEFAULT 4,
    auto_start_break INTEGER NOT NULL DEFAULT 0,
    auto_start_focus INTEGER NOT NULL DEFAULT 0,
    sound_chime_key TEXT NOT NULL DEFAULT 'wind_chime',
    is_active INTEGER NOT NULL DEFAULT 0,
    is_builtin INTEGER NOT NULL DEFAULT 0,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
);

INSERT OR IGNORE INTO pomodoro_presets
    (id, name, focus_minutes, short_break_minutes, long_break_minutes, cycles_before_long_break, is_active, is_builtin, sort_order, created_at, updated_at)
VALUES
    ('preset_classic_25_5', 'Classic 25/5', 25, 5, 15, 4, 1, 1, 1, 0, 0),
    ('preset_deep_50_10', 'Deep Work 50/10', 50, 10, 20, 3, 0, 1, 2, 0, 0),
    ('preset_sprint_15_3', 'Quick Sprint 15/3', 15, 3, 10, 4, 0, 1, 3, 0, 0);

-- 2. CUSTOMIZABLE WELLNESS RITUALS (BUKAN HANYA AIR / 20-20-20 / STRETCH!)
CREATE TABLE IF NOT EXISTS wellness_rituals (
    id TEXT PRIMARY KEY,                      -- UUIDv7
    title TEXT NOT NULL,                      -- e.g., 'Minum Air', 'Vitamin', 'Istirahat Mata', 'Jalan 5 Menit', 'Napas 4-7-8'
    ritual_kind TEXT NOT NULL DEFAULT 'counter', -- 'hydration' | 'counter' | 'boolean' | 'timer_prompt'
    icon_key TEXT NOT NULL DEFAULT 'droplet', -- 'droplet' | 'pill' | 'eye' | 'stretch' | 'wind' | 'footprints' | 'sun' | 'heart'
    color_hex TEXT NOT NULL DEFAULT '#2DD4BF',
    daily_target REAL NOT NULL DEFAULT 1.0,   -- e.g., 2000 (ml) atau 3 (kali)
    step_increment REAL NOT NULL DEFAULT 1.0, -- e.g., 250 (ml) atau 1 (kali)
    unit_label TEXT NOT NULL DEFAULT 'x',     -- 'ml' | 'x' | 'mnt'
    reminder_interval_min INTEGER,            -- NULL = tanpa pengingat otomatis; e.g., 20 untuk 20-20-20
    is_enabled INTEGER NOT NULL DEFAULT 1,
    is_builtin INTEGER NOT NULL DEFAULT 0,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    deleted_at INTEGER
);

CREATE TABLE IF NOT EXISTS wellness_ritual_logs (
    id TEXT PRIMARY KEY,
    ritual_id TEXT NOT NULL REFERENCES wellness_rituals(id) ON DELETE CASCADE,
    log_date TEXT NOT NULL,                   -- 'YYYY-MM-DD' local date
    recorded_value REAL NOT NULL DEFAULT 0.0,
    updated_at INTEGER NOT NULL,
    UNIQUE(ritual_id, log_date)
);

CREATE INDEX IF NOT EXISTS idx_wellness_ritual_logs_date ON wellness_ritual_logs(log_date);

INSERT OR IGNORE INTO wellness_rituals
    (id, title, ritual_kind, icon_key, color_hex, daily_target, step_increment, unit_label, reminder_interval_min, is_enabled, is_builtin, sort_order, created_at, updated_at)
VALUES
    ('ritual_water', 'Hidrasi Air', 'hydration', 'droplet', '#38BDF8', 2000.0, 250.0, 'ml', 60, 1, 1, 1, 0, 0),
    ('ritual_eye_20', 'Mata 20-20-20', 'counter', 'eye', '#818CF8', 6.0, 1.0, 'x', 20, 1, 1, 2, 0, 0),
    ('ritual_stretch', 'Peregangan', 'counter', 'stretch', '#F59E0B', 3.0, 1.0, 'x', 90, 1, 1, 3, 0, 0),
    ('ritual_breathe', 'Napas 4-7-8', 'counter', 'wind', '#34D399', 2.0, 1.0, 'x', NULL, 0, 1, 4, 0, 0),
    ('ritual_vitamin', 'Minum Vitamin', 'boolean', 'pill', '#FB7185', 1.0, 1.0, 'x', NULL, 0, 1, 5, 0, 0);

-- 3. PER-CARD BESPOKE VISUAL STYLE PREFERENCES
CREATE TABLE IF NOT EXISTS card_visual_prefs (
    widget_type TEXT PRIMARY KEY,             -- 'editorial_quote' | 'pomodoro' | 'habit' | 'wellness' | 'music' | 'clock' | 'todo' | 'calendar' | 'sound_mixer' | 'sys_monitor'
    style_variant TEXT NOT NULL,              -- e.g., 'editorial_serif' | 'braun_clock' | 'vinyl_turntable' | 'organic_fluid'
    custom_config_json TEXT NOT NULL DEFAULT '{}',
    updated_at INTEGER NOT NULL
);

INSERT OR IGNORE INTO card_visual_prefs (widget_type, style_variant, custom_config_json, updated_at) VALUES
    ('editorial_quote', 'editorial_serif', '{"align":"left","showAuthor":true,"autoRotate":"daily"}', 0),
    ('pomodoro', 'braun_clock', '{"showLinkedTask":true}', 0),
    ('habit', 'botanical_streak', '{"showStreakBadge":true}', 0),
    ('wellness', 'organic_fluid', '{"cupStepMl":250}', 0),
    ('music', 'vinyl_turntable', '{"spinWhenPlaying":true}', 0),
    ('clock', 'studio_sans', '{"format":"24h","showSeconds":true}', 0),
    ('sound_mixer', 'analog_console', '{}', 0),
    ('sys_monitor', 'telemetry_gauge', '{"showCpu":true,"showRam":true,"showBattery":true}', 0);

-- 4. PERLUASAN KUTIPAN PROFESIONAL & NIAT HARIAN
ALTER TABLE poster_quotes ADD COLUMN style_tag TEXT NOT NULL DEFAULT 'editorial';
ALTER TABLE daily_checkins ADD COLUMN intention_completed INTEGER NOT NULL DEFAULT 0;

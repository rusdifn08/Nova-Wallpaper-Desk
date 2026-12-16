-- ============================================================================
-- MOCHIDESK v2.0 MIGRATION — STATIONERY BOARDS, 2-PAGE JOURNAL,
-- HYBRID LOCAL CALENDAR CACHE, ROAMING PET & ICON SAFE-ZONE
-- ============================================================================

-- 1. PERLUASAN PROFIL PENGGUNA (PERSONALIZATION & SAFE-ZONE)
ALTER TABLE user_profile ADD COLUMN poster_quote TEXT NOT NULL DEFAULT 'Cintai diri sendiri!';
ALTER TABLE user_profile ADD COLUMN poster_image_path TEXT;
ALTER TABLE user_profile ADD COLUMN icon_safe_zone TEXT NOT NULL DEFAULT 'left';
ALTER TABLE user_profile ADD COLUMN icon_safe_margin_px INTEGER NOT NULL DEFAULT 150;
ALTER TABLE user_profile ADD COLUMN animations_enabled INTEGER NOT NULL DEFAULT 1;
ALTER TABLE user_profile ADD COLUMN onboarding_completed INTEGER NOT NULL DEFAULT 0;

-- 2. PERLUASAN WORKSPACE PROFILES UNTUK CURATED STATIONERY BOARDS
ALTER TABLE workspace_profiles ADD COLUMN ui_skin_pack TEXT NOT NULL DEFAULT 'retro-pop-stationery';
ALTER TABLE workspace_profiles ADD COLUMN accent_override_hex TEXT;
ALTER TABLE workspace_profiles ADD COLUMN preserve_layout_on_switch INTEGER NOT NULL DEFAULT 0;

-- 3. ROAMING TASKBAR PET CONFIGURATION & STATE
CREATE TABLE IF NOT EXISTS roaming_pet_config (
    id TEXT PRIMARY KEY,
    is_enabled INTEGER NOT NULL DEFAULT 1,
    pet_species TEXT NOT NULL DEFAULT 'cat_calico',
    pet_name TEXT NOT NULL DEFAULT 'Mochi',
    scale REAL NOT NULL DEFAULT 1.0,
    roam_speed REAL NOT NULL DEFAULT 1.0,
    interact_with_cursor INTEGER NOT NULL DEFAULT 1,
    sleep_during_focus INTEGER NOT NULL DEFAULT 0,
    updated_at INTEGER NOT NULL
);

-- 4. OPEN-BOOK 2-PAGE JOURNAL (DAILY PAGES & MONTHLY NOTES)
CREATE TABLE IF NOT EXISTS journal_pages (
    id TEXT PRIMARY KEY,
    entry_date TEXT NOT NULL UNIQUE,
    mood_score INTEGER,
    mood_sticker TEXT,
    gratitude_1 TEXT NOT NULL DEFAULT '',
    gratitude_2 TEXT NOT NULL DEFAULT '',
    gratitude_3 TEXT NOT NULL DEFAULT '',
    story_content TEXT NOT NULL DEFAULT '',
    ribbon_color_hex TEXT DEFAULT '#FF5C77',
    word_count INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    deleted_at INTEGER
);

CREATE INDEX IF NOT EXISTS idx_journal_entry_date ON journal_pages(entry_date DESC) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS journal_monthly_notes (
    id TEXT PRIMARY KEY,
    year_month TEXT NOT NULL UNIQUE,
    content TEXT NOT NULL DEFAULT '',
    updated_at INTEGER NOT NULL
);

-- 5. HYBRID OFFLINE-FIRST CALENDAR ACCOUNTS & LOCAL EVENTS CACHE
CREATE TABLE IF NOT EXISTS calendar_sources (
    id TEXT PRIMARY KEY,
    provider TEXT NOT NULL,
    display_name TEXT NOT NULL,
    source_uri TEXT,
    color_hex TEXT NOT NULL DEFAULT '#FF5C77',
    sync_token TEXT,
    last_synced_at INTEGER,
    is_enabled INTEGER NOT NULL DEFAULT 1,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS calendar_events_cache (
    id TEXT PRIMARY KEY,
    source_id TEXT NOT NULL REFERENCES calendar_sources(id) ON DELETE CASCADE,
    external_uid TEXT,
    title TEXT NOT NULL,
    description TEXT DEFAULT '',
    location TEXT DEFAULT '',
    start_at INTEGER NOT NULL,
    end_at INTEGER NOT NULL,
    is_all_day INTEGER NOT NULL DEFAULT 0,
    local_date_key TEXT NOT NULL,
    reminder_minutes_before INTEGER,
    status TEXT NOT NULL DEFAULT 'confirmed',
    updated_at INTEGER NOT NULL,
    UNIQUE(source_id, external_uid)
);

CREATE INDEX IF NOT EXISTS idx_cal_events_range ON calendar_events_cache(start_at, end_at) WHERE status != 'cancelled';
CREATE INDEX IF NOT EXISTS idx_cal_events_date_key ON calendar_events_cache(local_date_key) WHERE status != 'cancelled';

-- 6. CUSTOM POSTER QUOTES LIBRARY
CREATE TABLE IF NOT EXISTS poster_quotes (
    id TEXT PRIMARY KEY,
    quote_text TEXT NOT NULL,
    author_label TEXT DEFAULT '',
    is_pinned INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL
);

-- 7. PERLUASAN FTS5 FULL-TEXT SEARCH UNTUK JURNAL HARIAN
CREATE TRIGGER IF NOT EXISTS trg_journal_fts_insert AFTER INSERT ON journal_pages BEGIN
    INSERT INTO global_search_fts(entity_type, entity_id, title, body)
    VALUES (
        'journal',
        NEW.id,
        'Jurnal ' || NEW.entry_date,
        NEW.gratitude_1 || ' ' || NEW.gratitude_2 || ' ' || NEW.gratitude_3 || ' ' || NEW.story_content
    );
END;

CREATE TRIGGER IF NOT EXISTS trg_journal_fts_update AFTER UPDATE ON journal_pages BEGIN
    DELETE FROM global_search_fts WHERE entity_type = 'journal' AND entity_id = OLD.id;
    INSERT INTO global_search_fts(entity_type, entity_id, title, body)
    SELECT
        'journal',
        NEW.id,
        'Jurnal ' || NEW.entry_date,
        NEW.gratitude_1 || ' ' || NEW.gratitude_2 || ' ' || NEW.gratitude_3 || ' ' || NEW.story_content
    WHERE NEW.deleted_at IS NULL;
END;

CREATE TRIGGER IF NOT EXISTS trg_journal_fts_delete AFTER DELETE ON journal_pages BEGIN
    DELETE FROM global_search_fts WHERE entity_type = 'journal' AND entity_id = OLD.id;
END;

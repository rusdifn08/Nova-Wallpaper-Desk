-- ============================================================================
-- NOVAWALLDESK v3.0 MIGRATION — BY SUPERNOVA LABS STUDIO
-- Multi-Frame Photo Wall, In-Frame Pan/Zoom, Two-Line Poster, Gadget Skins,
-- Decorative Stickers, Pet Emotes, Favorites & Selective Multi-Calendar
-- ============================================================================

-- 1. PERLUASAN USER PROFILE: TWO-LINE POSTER, GREETING & AUTO-BACKUP TRACKING
ALTER TABLE user_profile ADD COLUMN poster_quote_line_2 TEXT NOT NULL DEFAULT 'setiap hari';
ALTER TABLE user_profile ADD COLUMN show_greeting_pill INTEGER NOT NULL DEFAULT 1;
ALTER TABLE user_profile ADD COLUMN last_auto_backup_at INTEGER;
ALTER TABLE user_profile ADD COLUMN last_auto_backup_size_bytes INTEGER DEFAULT 0;

-- 2. PERLUASAN WORKSPACE PROFILES: SKEUOMORPHIC GADGET SKIN & FAVORITE THEME
ALTER TABLE workspace_profiles ADD COLUMN pomodoro_gadget_skin TEXT NOT NULL DEFAULT 'fokus_fm';
ALTER TABLE workspace_profiles ADD COLUMN is_favorite INTEGER NOT NULL DEFAULT 0;

-- 3. PERLUASAN ROAMING PET: COMIC MICRO-EMOTES & FREQUENCY
ALTER TABLE roaming_pet_config ADD COLUMN show_emote_bubbles INTEGER NOT NULL DEFAULT 1;
ALTER TABLE roaming_pet_config ADD COLUMN emote_frequency TEXT NOT NULL DEFAULT 'normal';

-- 4. USER PHOTO POOL (FOTO LOKAL TEROPTIMASI OLEH crates/nova-media)
CREATE TABLE IF NOT EXISTS user_photos (
    id TEXT PRIMARY KEY,
    content_sha256 TEXT NOT NULL UNIQUE,
    original_filename TEXT NOT NULL,
    display_rel_path TEXT NOT NULL,
    thumb_rel_path TEXT NOT NULL,
    width_px INTEGER NOT NULL,
    height_px INTEGER NOT NULL,
    file_size_bytes INTEGER NOT NULL,
    caption TEXT DEFAULT '',
    created_at INTEGER NOT NULL,
    deleted_at INTEGER
);

CREATE INDEX IF NOT EXISTS idx_user_photos_created ON user_photos(created_at DESC) WHERE deleted_at IS NULL;

-- 5. MULTI-FRAME PHOTO SLOTS PER PROFILE & THEME (PAN & ZOOM NON-DESTRUKTIF)
CREATE TABLE IF NOT EXISTS photo_frame_slots (
    id TEXT PRIMARY KEY,
    profile_id TEXT NOT NULL REFERENCES workspace_profiles(id) ON DELETE CASCADE,
    theme_id TEXT NOT NULL,
    slot_key TEXT NOT NULL,
    frame_style TEXT NOT NULL DEFAULT 'polaroid_single',
    photo_id TEXT REFERENCES user_photos(id) ON DELETE SET NULL,
    crop_offset_x REAL NOT NULL DEFAULT 0.0,
    crop_offset_y REAL NOT NULL DEFAULT 0.0,
    zoom_scale REAL NOT NULL DEFAULT 1.0,
    pos_x_norm REAL,
    pos_y_norm REAL,
    rotation_deg REAL NOT NULL DEFAULT 0.0,
    caption_override TEXT DEFAULT '',
    updated_at INTEGER NOT NULL,
    UNIQUE(profile_id, theme_id, slot_key)
);

CREATE INDEX IF NOT EXISTS idx_photo_slots_lookup ON photo_frame_slots(profile_id, theme_id);

-- 6. DECORATIVE CRAFT STICKERS LAYER (PLUSH BEAR, CUPCAKE, CLOVER, WAX SEAL)
CREATE TABLE IF NOT EXISTS decorative_stickers (
    id TEXT PRIMARY KEY,
    profile_id TEXT NOT NULL REFERENCES workspace_profiles(id) ON DELETE CASCADE,
    theme_id TEXT NOT NULL,
    sticker_asset_key TEXT NOT NULL,
    pos_x_norm REAL NOT NULL,
    pos_y_norm REAL NOT NULL,
    scale REAL NOT NULL DEFAULT 1.0,
    rotation_deg REAL NOT NULL DEFAULT 0.0,
    z_index INTEGER NOT NULL DEFAULT 5,
    is_visible INTEGER NOT NULL DEFAULT 1,
    updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_stickers_profile_theme ON decorative_stickers(profile_id, theme_id);

-- 7. GRANULAR SUB-CALENDAR SELECTION (MULTI-CALENDAR SYNC CONTROL)
CREATE TABLE IF NOT EXISTS calendar_subcalendars (
    id TEXT PRIMARY KEY,
    source_id TEXT NOT NULL REFERENCES calendar_sources(id) ON DELETE CASCADE,
    remote_calendar_id TEXT NOT NULL,
    summary TEXT NOT NULL,
    color_hex TEXT NOT NULL DEFAULT '#FF5C77',
    is_selected INTEGER NOT NULL DEFAULT 1,
    sync_token TEXT,
    updated_at INTEGER NOT NULL,
    UNIQUE(source_id, remote_calendar_id)
);

-- 8. FAVORITE THEMES & SEASONAL DISMISSAL STATE
CREATE TABLE IF NOT EXISTS favorite_themes (
    theme_id TEXT PRIMARY KEY,
    created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS seasonal_nudge_log (
    season_key TEXT PRIMARY KEY,
    dismissed_at INTEGER NOT NULL
);

-- ============================================================================
-- NOVAWALLDESK v6.0 MIGRATION — BY SUPERNOVA LABS STUDIO
-- 25 Anime Themes Registry, Per-Theme Audio & Custom Local OST Overrides,
-- EcoQoS Battery Optimization Preferences & Asset Manifest
-- ============================================================================

CREATE TABLE IF NOT EXISTS anime_theme_packs (
    theme_id TEXT PRIMARY KEY,
    display_name TEXT NOT NULL,
    anime_vibe_label TEXT NOT NULL,
    ui_family TEXT NOT NULL,
    pomodoro_skin_id TEXT NOT NULL,
    particle_preset TEXT NOT NULL,
    accent_primary_hex TEXT NOT NULL,
    accent_secondary_hex TEXT NOT NULL,
    backdrop_rel_path TEXT NOT NULL DEFAULT '',
    bgm_rel_path TEXT NOT NULL DEFAULT '',
    sfx_start_rel_path TEXT NOT NULL DEFAULT '',
    sfx_finish_rel_path TEXT NOT NULL DEFAULT '',
    sfx_break_rel_path TEXT NOT NULL DEFAULT '',
    sfx_task_rel_path TEXT NOT NULL DEFAULT '',
    sfx_click_rel_path TEXT NOT NULL DEFAULT '',
    is_installed INTEGER NOT NULL DEFAULT 1,
    pack_size_bytes INTEGER NOT NULL DEFAULT 0,
    license_attribution TEXT NOT NULL DEFAULT 'Supernova Labs Built-In Tribute Synthesis',
    sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS theme_audio_overrides (
    theme_id TEXT PRIMARY KEY,
    custom_bgm_path TEXT,
    custom_pomo_start_path TEXT,
    custom_pomo_finish_path TEXT,
    custom_break_start_path TEXT,
    custom_task_done_path TEXT,
    bgm_volume REAL NOT NULL DEFAULT 0.45,
    sfx_volume REAL NOT NULL DEFAULT 0.75,
    auto_play_bgm_on_focus INTEGER NOT NULL DEFAULT 1,
    duck_bgm_on_break INTEGER NOT NULL DEFAULT 1,
    updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS power_eco_settings (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    eco_profile TEXT NOT NULL DEFAULT 'smart_auto',
    enable_windows_eco_qos INTEGER NOT NULL DEFAULT 1,
    ac_max_fps INTEGER NOT NULL DEFAULT 30,
    battery_max_fps INTEGER NOT NULL DEFAULT 20,
    battery_static_threshold_pct INTEGER NOT NULL DEFAULT 25,
    disable_blur_on_battery INTEGER NOT NULL DEFAULT 1,
    pause_on_window_occluded INTEGER NOT NULL DEFAULT 1,
    pause_on_fullscreen_app INTEGER NOT NULL DEFAULT 1,
    suspend_idle_audio_sec INTEGER NOT NULL DEFAULT 15,
    updated_at INTEGER NOT NULL
);

INSERT OR IGNORE INTO power_eco_settings (id, updated_at) VALUES (1, 0);

CREATE TABLE IF NOT EXISTS asset_download_manifest (
    asset_key TEXT PRIMARY KEY,
    source_provider TEXT NOT NULL,
    source_url TEXT NOT NULL,
    license_spdx TEXT NOT NULL,
    local_rel_path TEXT NOT NULL,
    sha256_hex TEXT NOT NULL,
    file_size_bytes INTEGER NOT NULL,
    installed_at INTEGER NOT NULL
);

INSERT OR IGNORE INTO anime_theme_packs (
    theme_id, display_name, anime_vibe_label, ui_family, pomodoro_skin_id,
    particle_preset, accent_primary_hex, accent_secondary_hex, sort_order
) VALUES
    ('anime_konoha_sunset', 'Senja Desa Shinobi & Ramen', 'Naruto Vibe', 'ukiyo-e-scroll', 'scroll_wood', 'konoha_leaves', '#EA580C', '#F59E0B', 1),
    ('anime_grand_line_cabin', 'Kabin Kapal Lautan Biru', 'One Piece Vibe', 'shonen-manga-pop', 'log_pose', 'ocean_glint', '#0284C7', '#FACC15', 2),
    ('anime_wisteria_taisho', 'Kuil Wisteria Era Taisho', 'Kimetsu no Yaiba Vibe', 'ukiyo-e-scroll', 'taisho_lantern', 'wisteria_petals', '#9333EA', '#E879F9', 3),
    ('anime_jujutsu_domain', 'Kuil Tengah Malam & Segel Energi', 'Jujutsu Kaisen Vibe', 'cyber-holo-system', 'cursed_obsidian', 'cursed_sparks', '#6366F1', '#38BDF8', 4),
    ('anime_spirit_bathhouse', 'Jembatan Lentera & Kereta Laut', 'Spirited Away Vibe', 'ghibli-watercolor', 'antique_bathhouse', 'soot_floats', '#DC2626', '#FBBF24', 5),
    ('anime_scout_citadel', 'Menara Pengawas Senja & Peta', 'Attack on Titan Vibe', 'vintage-analog-noir', 'pocket_compass', 'konoha_leaves', '#059669', '#D97706', 6),
    ('anime_berlint_cozy', 'Ruang Tamu Berlint & Papan Misi', 'Spy x Family Vibe', 'vintage-analog-noir', 'berlint_braun', 'sakura_snow', '#10B981', '#F43F5E', 7),
    ('anime_frieren_meadow', 'Padang Bunga Bintang & Menara', 'Sousou no Frieren Vibe', 'ghibli-watercolor', 'grimoire_sundial', 'meteor_stars', '#38BDF8', '#A78BFA', 8),
    ('anime_twilight_comet', 'Tangga Senja & Komet Langit', 'Kimi no Na wa Vibe', 'ghibli-watercolor', 'twilight_glass', 'meteor_stars', '#EC4899', '#60A5FA', 9),
    ('anime_monarch_system', 'Antarmuka Sistem Hunter Gelap', 'Solo Leveling Vibe', 'cyber-holo-system', 'system_hud', 'cursed_sparks', '#3B82F6', '#8B5CF6', 10),
    ('anime_soul_moonlight', 'Pintu Shoji Purnama & Kelopak', 'Bleach Vibe', 'ukiyo-e-scroll', 'sumie_minimal', 'wisteria_petals', '#F97316', '#94A3B8', 11),
    ('anime_neon_edgerunner', 'Gang Neon Hujan Kota Malam', 'Cyberpunk Edgerunners Vibe', 'cyber-holo-system', 'cyberdeck_lcd', 'neon_rain', '#FACC15', '#06B6D4', 12),
    ('anime_sunset_gym', 'GOR Bola Voli Senja & Papan Taktik', 'Haikyuu!! Vibe', 'shonen-manga-pop', 'gym_scoreboard', 'konoha_leaves', '#F97316', '#1E293B', 13),
    ('anime_postal_typewriter', 'Meja Mesin Tik & Bros Zamrud', 'Violet Evergarden Vibe', 'ghibli-watercolor', 'typewriter_brass', 'fireflies', '#10B981', '#EAB308', 14),
    ('anime_kame_island', 'Pulau Tropis & Pondok Oranye', 'Dragon Ball Vibe', 'shonen-manga-pop', 'capsule_radar', 'ocean_glint', '#F59E0B', '#0EA5E9', 15),
    ('anime_pallet_lab', 'Lab Riset Kota Hijau Retro', 'Pokemon Vibe', 'shonen-manga-pop', 'handheld_lcd', 'fireflies', '#EF4444', '#22C55E', 16),
    ('anime_silver_moon', 'Balkon Bulan Perak 90-an', 'Sailor Moon Vibe', 'ghibli-watercolor', 'crescent_locket', 'meteor_stars', '#EC4899', '#C084FC', 17),
    ('anime_hunter_diner', 'Kedai Kopi Retro & Roti Bakar', 'Chainsaw Man Vibe', 'vintage-analog-noir', 'cassette_deck', 'alchemy_embers', '#EA580C', '#FDE047', 18),
    ('anime_whale_island', 'Pulau Paus & Buku Kartu Petualang', 'Hunter x Hunter Vibe', 'shonen-manga-pop', 'hunter_card', 'fireflies', '#16A34A', '#3B82F6', 19),
    ('anime_hero_rooftop', 'Atap Asrama Senja & Catatan Hero', 'My Hero Academia Vibe', 'shonen-manga-pop', 'hero_chrono', 'sakura_snow', '#10B981', '#EF4444', 20),
    ('anime_bebop_lounge', 'Ruang Santai Pesawat Luar Angkasa', 'Cowboy Bebop Vibe', 'vintage-analog-noir', 'space_dial', 'alchemy_embers', '#F59E0B', '#0D9488', 21),
    ('anime_alchemy_library', 'Perpustakaan Lingkaran Alkimia', 'Fullmetal Alchemist Vibe', 'vintage-analog-noir', 'pocket_watch', 'alchemy_embers', '#DC2626', '#FBBF24', 22),
    ('anime_midnight_desk', 'Meja Belajar Tengah Malam & Apel', 'Death Note Vibe', 'vintage-analog-noir', 'gothic_noir', 'soot_floats', '#EF4444', '#94A3B8', 23),
    ('anime_starry_guitar', 'Kamar Gitar Indie & Stiker Band', 'Bocchi the Rock! Vibe', 'shonen-manga-pop', 'pedal_tuner', 'fireflies', '#F472B6', '#FACC15', 24),
    ('anime_psychic_neon', 'Meja Belajar Psikis & Persentase', 'Mob Psycho 100 Vibe', 'shonen-manga-pop', 'psychic_counter', 'cursed_sparks', '#A855F7', '#F43F5E', 25);

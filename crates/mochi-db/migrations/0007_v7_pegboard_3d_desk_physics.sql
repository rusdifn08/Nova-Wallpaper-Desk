-- ============================================================================
-- NOVAWALLDESK v7.0 MIGRATION — BY SUPERNOVA LABS STUDIO
-- 25 Multi-Category Themes (Pegboard, 3D Desk, Kawaii, Felt, Frutiger Aero),
-- Peg-Hole Snap Coordinates, 3D Desk Prop Placement & Category Drag Physics
-- ============================================================================

CREATE TABLE IF NOT EXISTS v7_theme_catalog (
    theme_id TEXT PRIMARY KEY,
    display_name TEXT NOT NULL,
    category_slug TEXT NOT NULL,
    category_label TEXT NOT NULL,
    has_pegboard_snap INTEGER NOT NULL DEFAULT 0,
    peg_pattern TEXT,
    peg_step_x_px INTEGER DEFAULT 24,
    peg_step_y_px INTEGER DEFAULT 24,
    has_3d_desk_plane INTEGER NOT NULL DEFAULT 0,
    desk_plane_height_pct REAL DEFAULT 0.0,
    drag_physics_profile TEXT NOT NULL,
    skin_pack TEXT NOT NULL,
    texture_rel_path TEXT DEFAULT '',
    sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS desk_3d_props (
    id TEXT PRIMARY KEY,
    profile_id TEXT NOT NULL DEFAULT 'default',
    theme_id TEXT NOT NULL,
    prop_type TEXT NOT NULL,
    mount_zone TEXT NOT NULL DEFAULT 'desk_surface',
    pos_x_norm REAL NOT NULL,
    depth_z_norm REAL NOT NULL DEFAULT 0.5,
    scale REAL NOT NULL DEFAULT 1.0,
    state_json TEXT NOT NULL DEFAULT '{}',
    is_visible INTEGER NOT NULL DEFAULT 1,
    updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_desk_3d_props_lookup ON desk_3d_props(profile_id, theme_id);

ALTER TABLE widget_instances ADD COLUMN peg_col_index INTEGER;
ALTER TABLE widget_instances ADD COLUMN peg_row_index INTEGER;
ALTER TABLE widget_instances ADD COLUMN hook_style TEXT DEFAULT 'metal_j_hook';

ALTER TABLE user_profile ADD COLUMN drag_physics_sfx_enabled INTEGER NOT NULL DEFAULT 1;
ALTER TABLE user_profile ADD COLUMN drag_physics_intensity TEXT NOT NULL DEFAULT 'normal';
ALTER TABLE user_profile ADD COLUMN desk_lamp_ambient_sync INTEGER NOT NULL DEFAULT 1;

INSERT OR IGNORE INTO v7_theme_catalog (
    theme_id, display_name, category_slug, category_label, has_pegboard_snap, peg_pattern,
    peg_step_x_px, peg_step_y_px, has_3d_desk_plane, desk_plane_height_pct,
    drag_physics_profile, skin_pack, sort_order
) VALUES
    ('peg_skadis_matte_black', 'Pegboard Hitam Matte Studio', 'pegboard_wall', 'Pegboard Dinding', 1, 'skadis_staggered', 32, 48, 0, 0.0, 'peg_magnetic_metal', 'pegboard-metal-matte', 1),
    ('peg_nordic_white_studio', 'Pegboard Putih Skandinavia', 'pegboard_wall', 'Pegboard Dinding', 1, 'skadis_staggered', 32, 48, 0, 0.0, 'peg_magnetic_soft', 'mochi-glass', 2),
    ('peg_natural_oak_dots', 'Pegboard Kayu Oak Dot Bulat', 'pegboard_wall', 'Pegboard Dinding', 1, 'dot_grid', 24, 24, 0, 0.0, 'peg_magnetic_wood', 'pegboard-wood-oak', 3),
    ('peg_birch_workshop', 'Pegboard Birch & Laci Akrilik', 'pegboard_wall', 'Pegboard Dinding', 1, 'dot_grid', 24, 24, 0, 0.0, 'peg_magnetic_wood', 'pegboard-wood-oak', 4),

    ('pegdesk_black_walnut_3d', 'Pegboard Hitam + Meja Walnut 3D', 'pegboard_3d_desk', 'Pegboard + Meja 3D', 1, 'skadis_staggered', 32, 48, 1, 28.0, 'peg_magnetic_metal', 'pegboard-metal-matte', 5),
    ('pegdesk_white_oak_minimal', 'Pegboard Putih + Meja Oak Minimal', 'pegboard_3d_desk', 'Pegboard + Meja 3D', 1, 'skadis_staggered', 32, 48, 1, 28.0, 'peg_magnetic_soft', 'pegboard-wood-oak', 6),
    ('pegdesk_gamer_modular_rgb', 'Pegboard Modular + Meja Deskmat 3D', 'pegboard_3d_desk', 'Pegboard + Meja 3D', 1, 'skadis_staggered', 32, 48, 1, 28.0, 'peg_magnetic_metal', 'minimal-hitam-crt', 7),
    ('pegdesk_clamp_figurine_stand', 'Pegboard Penjepit + Meja Krem 3D', 'pegboard_3d_desk', 'Pegboard + Meja 3D', 1, 'skadis_staggered', 32, 48, 1, 28.0, 'peg_magnetic_soft', 'mochi-glass', 8),
    ('pegdesk_cozy_dotgrid_retro', 'Cozy Desk Dot-Grid & Rak Kayu 3D', 'pegboard_3d_desk', 'Pegboard + Meja 3D', 1, 'dot_grid', 24, 24, 1, 26.0, 'peg_dot_snap', 'corkboard-denim-craft', 9),

    ('kawaii_bunnerflies_lavender', 'Bunnerflies Pastel Grid', 'kawaii_pastel', 'Kawaii & Pastel', 0, NULL, 24, 24, 0, 0.0, 'kawaii_sparkle_float', 'coquette-scrapbook', 10),
    ('kawaii_sunny_sofa_room', 'Ruang Sofa Jendela Cerah', 'kawaii_pastel', 'Kawaii & Pastel', 0, NULL, 24, 24, 0, 0.0, 'kawaii_cozy_plush', 'mochi-glass', 11),
    ('kawaii_cat_plant_gamer', 'Cat Plant Cozy Gamer', 'kawaii_pastel', 'Kawaii & Pastel', 0, NULL, 24, 24, 0, 0.0, 'kawaii_sparkle_float', 'coquette-scrapbook', 12),
    ('kawaii_sakura_dragon', 'Sakura Dragon Musim Semi', 'kawaii_pastel', 'Kawaii & Pastel', 0, NULL, 24, 24, 0, 0.0, 'kawaii_petal_drift', 'coquette-scrapbook', 13),
    ('kawaii_blue_cats_plants', 'Jendela Biru Kucing & Tanaman', 'kawaii_pastel', 'Kawaii & Pastel', 0, NULL, 24, 24, 0, 0.0, 'kawaii_cozy_plush', 'mochi-glass', 14),

    ('shelf_kallax_botanical', 'Rak Kubus Kayu & Tanaman', 'modular_shelf', 'Rak & Academia', 0, NULL, 24, 24, 0, 0.0, 'shelf_cubby_snap', 'corkboard-denim-craft', 15),
    ('shelf_dark_academia_nook', 'Perpustakaan Walnut Gelap', 'modular_shelf', 'Rak & Academia', 0, NULL, 24, 24, 0, 0.0, 'academia_frame_hang', 'dark-forest-study', 16),
    ('shelf_autumn_doodle_desk', 'Meja Botani Musim Gugur', 'modular_shelf', 'Rak & Academia', 0, NULL, 24, 24, 0, 0.0, 'paper_editorial_glide', 'retro-pop-stationery', 17),

    ('craft_handmade_felt_world', 'Dunia Kain Flanel Jahitan Tangan', 'craft_pixel', 'Felt & Pixel Pond', 0, NULL, 24, 24, 0, 0.0, 'felt_velcro_peel', 'handmade-felt-craft', 18),
    ('craft_ducky_frog_pixel_pond', 'Kolam Piksel Bebek & Katak', 'craft_pixel', 'Felt & Pixel Pond', 0, NULL, 16, 16, 0, 0.0, 'pixel_grid_ripple', 'retro-pop-stationery', 19),
    ('craft_pond_bottle_terrarium', 'Terarium Botol Kolam & Pond Pals', 'craft_pixel', 'Felt & Pixel Pond', 0, NULL, 24, 24, 0, 0.0, 'water_buoyancy_float', 'mochi-glass', 20),

    ('aero_aqua_globe_3d', 'Aqua Globe — Frutiger Aero 3D', 'aero_scenic', 'Frutiger Aero & Seni', 0, NULL, 24, 24, 0, 0.0, 'aero_glass_bubble', 'frutiger-aero-gloss', 21),
    ('scenic_market_loft_christmas', 'Loteng Perapian Pasar Natal', 'aero_scenic', 'Frutiger Aero & Seni', 0, NULL, 24, 24, 0, 0.0, 'warm_hearth_glide', 'festive-christmas-cork', 22),
    ('scenic_impasto_winter_valley', 'Galeri Lukisan Minyak & Lembah Senja', 'aero_scenic', 'Frutiger Aero & Seni', 0, NULL, 24, 24, 0, 0.0, 'gallery_silk_magnetic', 'editorial-bento-neutral', 23),

    ('bento_poodle_meadow_collage', 'Bento Padang Bunga & Pudel', 'editorial_bento', 'Bento Clean', 0, NULL, 24, 24, 0, 0.0, 'bento_flip_swap', 'editorial-bento-neutral', 24),
    ('bento_that_girl_neutral', 'Minimal Neutral That Girl Studio', 'editorial_bento', 'Bento Clean', 0, NULL, 24, 24, 0, 0.0, 'bento_flip_swap', 'editorial-bento-neutral', 25);

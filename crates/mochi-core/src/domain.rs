use serde::{Deserialize, Serialize};
use specta::Type;

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct UserProfile {
    pub id: String,
    pub display_name: String,
    pub active_companion_id: String,
    pub focus_coins: i64,
    pub total_xp: i64,
    pub level: i64,
    pub daily_focus_goal_minutes: i64,
    pub daily_water_goal_ml: i64,
    pub workday_start_hour: i64,
    pub workday_end_hour: i64,
    #[serde(default = "default_poster_quote")]
    pub poster_quote: String,
    #[serde(default)]
    pub poster_image_path: Option<String>,
    #[serde(default = "default_safe_zone")]
    pub icon_safe_zone: String,
    #[serde(default = "default_safe_margin")]
    pub icon_safe_margin_px: i64,
    #[serde(default = "default_true")]
    pub animations_enabled: bool,
    #[serde(default)]
    pub onboarding_completed: bool,
    // v3.0 NovaWalldesk personalization & auto-backup health
    #[serde(default = "default_poster_quote_line_2")]
    pub poster_quote_line_2: String,
    #[serde(default = "default_true")]
    pub show_greeting_pill: bool,
    #[serde(default)]
    pub last_auto_backup_at: Option<i64>,
    #[serde(default)]
    pub last_auto_backup_size_bytes: i64,
    pub created_at: i64,
    pub updated_at: i64,
}

fn default_poster_quote() -> String {
    "Cintai diri sendiri,".into()
}
fn default_poster_quote_line_2() -> String {
    "setiap hari".into()
}
fn default_auto_str() -> String {
    "auto".into()
}
fn default_fokus_fm_str() -> String {
    "fokus_fm".into()
}
fn default_normal_str() -> String {
    "normal".into()
}
fn default_safe_zone() -> String {
    "left".into()
}
fn default_safe_margin() -> i64 {
    150
}
fn default_true() -> bool {
    true
}
fn default_skin_pack() -> String {
    "retro-pop-stationery".into()
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct CompanionInventoryItem {
    pub id: String,
    pub item_key: String,
    pub item_category: String,
    pub is_equipped: bool,
    pub equipped_slot: Option<String>,
    pub unlocked_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct ShopCatalogItem {
    pub item_key: String,
    pub name: String,
    pub description: String,
    pub category: String,
    pub slot: Option<String>,
    pub price_coins: i64,
    pub icon: String,
    pub accent_hex: String,
}

pub fn shop_catalog() -> Vec<ShopCatalogItem> {
    vec![
        // Companions
        ShopCatalogItem {
            item_key: "companion_mochi_cat".into(),
            name: "Mochi Cat".into(),
            description: "Chubby cream mochi kitty who loves matcha & typing beside you.".into(),
            category: "companion".into(),
            slot: Some("companion".into()),
            price_coins: 0,
            icon: "cat".into(),
            accent_hex: "#FF9EBB".into(),
        },
        ShopCatalogItem {
            item_key: "companion_shiba_inu".into(),
            name: "Shiba Inu".into(),
            description: "Cheerful toasted-bread doge wearing cozy headphones.".into(),
            category: "companion".into(),
            slot: Some("companion".into()),
            price_coins: 0,
            icon: "dog".into(),
            accent_hex: "#F4A261".into(),
        },
        ShopCatalogItem {
            item_key: "companion_capybara".into(),
            name: "Capybara".into(),
            description: "Unbothered zen capybara with a fresh yuzu citrus on its head.".into(),
            category: "companion".into(),
            slot: Some("companion".into()),
            price_coins: 120,
            icon: "sparkles".into(),
            accent_hex: "#FFB703".into(),
        },
        ShopCatalogItem {
            item_key: "companion_axolotl".into(),
            name: "Axolotl".into(),
            description: "Bioluminescent pink reef friend who blows happy focus bubbles.".into(),
            category: "companion".into(),
            slot: Some("companion".into()),
            price_coins: 150,
            icon: "fish".into(),
            accent_hex: "#FF7597".into(),
        },
        ShopCatalogItem {
            item_key: "companion_red_panda".into(),
            name: "Red Panda".into(),
            description: "Fluffy striped study buddy with a warm tail and snack pouch.".into(),
            category: "companion".into(),
            slot: Some("companion".into()),
            price_coins: 180,
            icon: "heart".into(),
            accent_hex: "#E76F51".into(),
        },
        ShopCatalogItem {
            item_key: "companion_little_ghost".into(),
            name: "Little Ghost".into(),
            description: "Gentle floating spirit carrying a tiny amber lantern for late nights.".into(),
            category: "companion".into(),
            slot: Some("companion".into()),
            price_coins: 200,
            icon: "ghost".into(),
            accent_hex: "#A5D8FF".into(),
        },
        // Accessories
        ShopCatalogItem {
            item_key: "acc_round_glasses".into(),
            name: "Scholar Round Glasses".into(),
            description: "Gold-rimmed study glasses for instant deep-work focus.".into(),
            category: "accessory".into(),
            slot: Some("face".into()),
            price_coins: 60,
            icon: "glasses".into(),
            accent_hex: "#FFD43B".into(),
        },
        ShopCatalogItem {
            item_key: "acc_cozy_beret".into(),
            name: "Strawberry Artist Beret".into(),
            description: "Soft pastel beret tilted just right for creative days.".into(),
            category: "accessory".into(),
            slot: Some("head".into()),
            price_coins: 80,
            icon: "crown".into(),
            accent_hex: "#FF7B9C".into(),
        },
        ShopCatalogItem {
            item_key: "acc_headphones".into(),
            name: "Lo-Fi Studio Headphones".into(),
            description: "Plush mint headphones pulsing gently with your soundscape.".into(),
            category: "accessory".into(),
            slot: Some("head".into()),
            price_coins: 95,
            icon: "headphones".into(),
            accent_hex: "#74C69D".into(),
        },
        ShopCatalogItem {
            item_key: "acc_matcha_scarf".into(),
            name: "Knitted Matcha Scarf".into(),
            description: "Warm woven scarf for rainy & snowy wallpaper sessions.".into(),
            category: "accessory".into(),
            slot: Some("neck".into()),
            price_coins: 70,
            icon: "ribbon".into(),
            accent_hex: "#8CE99A".into(),
        },
        ShopCatalogItem {
            item_key: "acc_flower_crown".into(),
            name: "Sakura Flower Crown".into(),
            description: "Woven cherry blossoms that sway gently in the breeze.".into(),
            category: "accessory".into(),
            slot: Some("head".into()),
            price_coins: 110,
            icon: "flower".into(),
            accent_hex: "#FF94B2".into(),
        },
        ShopCatalogItem {
            item_key: "acc_wizard_hat".into(),
            name: "Midnight Potion Hat".into(),
            description: "Starry velvet hat with tiny glowing brass buckle.".into(),
            category: "accessory".into(),
            slot: Some("head".into()),
            price_coins: 140,
            icon: "wand".into(),
            accent_hex: "#9775FA".into(),
        },
        ShopCatalogItem {
            item_key: "acc_yuzu_citrus".into(),
            name: "Onsen Yuzu Citrus".into(),
            description: "A lucky little orange yuzu balanced delicately on the head.".into(),
            category: "accessory".into(),
            slot: Some("head".into()),
            price_coins: 50,
            icon: "sun".into(),
            accent_hex: "#FFB703".into(),
        },
        ShopCatalogItem {
            item_key: "acc_star_pin".into(),
            name: "Cosmic Starlight Pin".into(),
            description: "Shining enamel pin earned by dedicated stargazers.".into(),
            category: "accessory".into(),
            slot: Some("neck".into()),
            price_coins: 75,
            icon: "star".into(),
            accent_hex: "#74C0FC".into(),
        },
        // Desk & Plants
        ShopCatalogItem {
            item_key: "plant_monstera".into(),
            name: "Potted Monstera".into(),
            description: "Lush split-leaf houseplant that perks up your windowsill.".into(),
            category: "plant".into(),
            slot: Some("desk_left".into()),
            price_coins: 90,
            icon: "sprout".into(),
            accent_hex: "#52B788".into(),
        },
        ShopCatalogItem {
            item_key: "plant_sakura_bonsai".into(),
            name: "Sakura Bonsai".into(),
            description: "Miniature blooming sakura bonsai dropping tiny petals.".into(),
            category: "plant".into(),
            slot: Some("desk_right".into()),
            price_coins: 130,
            icon: "trees".into(),
            accent_hex: "#FF8FA3".into(),
        },
        ShopCatalogItem {
            item_key: "furniture_lamp".into(),
            name: "Warm Ceramic Lamp".into(),
            description: "Amber desk lamp casting a soft golden pool of light.".into(),
            category: "furniture".into(),
            slot: Some("desk_lamp".into()),
            price_coins: 100,
            icon: "lamp".into(),
            accent_hex: "#FFD166".into(),
        },
        ShopCatalogItem {
            item_key: "utility_streak_freeze".into(),
            name: "Forgiving Streak Freeze".into(),
            description: "Adds +1 Streak Freeze token to protect a habit on busy days.".into(),
            category: "utility".into(),
            slot: None,
            price_coins: 45,
            icon: "snowflake".into(),
            accent_hex: "#74C0FC".into(),
        },
    ]
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct Achievement {
    pub id: String,
    pub code: String,
    pub progress_current: i64,
    pub progress_target: i64,
    pub unlocked_at: Option<i64>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct Project {
    pub id: String,
    pub name: String,
    pub description: Option<String>,
    pub color_hex: String,
    pub icon_name: String,
    pub sort_order: f64,
    pub is_archived: bool,
    pub created_at: i64,
    pub updated_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct Task {
    pub id: String,
    pub project_id: Option<String>,
    pub parent_task_id: Option<String>,
    pub title: String,
    pub description_md: String,
    pub status: String, // 'backlog' | 'todo' | 'in_progress' | 'review' | 'done'
    pub priority: i64,  // 1=Urgent, 2=High, 3=Normal, 4=Low
    pub quest_type: String, // 'main' | 'side' | 'daily'
    pub estimated_pomodoros: i64,
    pub completed_pomodoros: i64,
    pub due_at: Option<i64>,
    pub scheduled_start_at: Option<i64>,
    pub scheduled_end_at: Option<i64>,
    pub recurrence_rule: Option<String>,
    pub sort_order: f64,
    pub completed_at: Option<i64>,
    pub created_at: i64,
    pub updated_at: i64,
    pub tags: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct CreateTaskInput {
    pub title: String,
    pub project_id: Option<String>,
    pub parent_task_id: Option<String>,
    pub description_md: Option<String>,
    pub status: Option<String>,
    pub priority: Option<i64>,
    pub quest_type: Option<String>,
    pub estimated_pomodoros: Option<i64>,
    pub due_at: Option<i64>,
    pub scheduled_start_at: Option<i64>,
    pub scheduled_end_at: Option<i64>,
    pub recurrence_rule: Option<String>,
    pub tags: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct UpdateTaskInput {
    pub id: String,
    pub title: Option<String>,
    pub project_id: Option<String>,
    pub description_md: Option<String>,
    pub status: Option<String>,
    pub priority: Option<i64>,
    pub quest_type: Option<String>,
    pub estimated_pomodoros: Option<i64>,
    pub due_at: Option<i64>,
    pub scheduled_start_at: Option<i64>,
    pub scheduled_end_at: Option<i64>,
    pub recurrence_rule: Option<String>,
    pub sort_order: Option<f64>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct Tag {
    pub id: String,
    pub name: String,
    pub color_hex: String,
    pub created_at: i64,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(rename_all = "snake_case")]
pub enum PomodoroMode {
    Pomodoro,
    DeepWork,
    Ultradian,
    Flowtime,
    ShortBreak,
    LongBreak,
    Custom,
}

impl PomodoroMode {
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::Pomodoro => "pomodoro",
            Self::DeepWork => "deep_work",
            Self::Ultradian => "ultradian",
            Self::Flowtime => "flowtime",
            Self::ShortBreak => "short_break",
            Self::LongBreak => "long_break",
            Self::Custom => "custom",
        }
    }

    pub fn is_break(&self) -> bool {
        matches!(self, Self::ShortBreak | Self::LongBreak)
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct PomodoroState {
    pub is_running: bool,
    pub is_paused: bool,
    pub mode: PomodoroMode,
    pub phase_label: String,
    pub remaining_sec: i64,
    pub elapsed_sec: i64,
    pub planned_sec: i64,
    pub linked_task_id: Option<String>,
    pub linked_task_title: Option<String>,
    pub cycle_count: i64,
    pub started_at: Option<i64>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct FocusSession {
    pub id: String,
    pub task_id: Option<String>,
    pub project_id: Option<String>,
    pub mode: String,
    pub planned_duration_sec: i64,
    pub actual_duration_sec: i64,
    pub status: String,
    pub interruption_count: i64,
    pub focus_rating: Option<i64>,
    pub coins_earned: i64,
    pub xp_earned: i64,
    pub started_at: i64,
    pub ended_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct Habit {
    pub id: String,
    pub title: String,
    pub icon_name: String,
    pub color_hex: String,
    pub habit_type: String,
    pub target_value: f64,
    pub unit_label: String,
    pub frequency_days: String,
    pub linked_plant_slot: Option<String>,
    pub current_streak: i64,
    pub best_streak: i64,
    pub freeze_tokens: i64,
    pub is_archived: bool,
    pub today_value: f64,
    pub today_completed: bool,
    pub created_at: i64,
    pub updated_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct HabitLog {
    pub id: String,
    pub habit_id: String,
    pub log_date: String,
    pub recorded_value: f64,
    pub is_completed: bool,
    pub is_frozen: bool,
    pub note: String,
    pub created_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct Note {
    pub id: String,
    pub title: String,
    pub content_md: String,
    pub note_type: String,
    pub paper_style: String,
    pub tape_style: Option<String>,
    pub is_pinned_to_wallpaper: bool,
    pub pos_x: f64,
    pub pos_y: f64,
    pub width: f64,
    pub height: f64,
    pub rotation_deg: f64,
    pub monitor_id: String,
    pub created_at: i64,
    pub updated_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct DailyCheckin {
    pub id: String,
    pub checkin_date: String,
    pub morning_intention: String,
    pub evening_reflection: String,
    pub mood_code: Option<String>,
    pub energy_level: Option<i64>,
    pub gratitude_json: String,
    pub created_at: i64,
    pub updated_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct WellnessLog {
    pub id: String,
    pub log_type: String,
    pub value_numeric: f64,
    pub recorded_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct WellnessSummary {
    pub water_today_ml: i64,
    pub water_goal_ml: i64,
    pub eye_care_today: i64,
    pub stretch_today: i64,
    pub breathing_today_sec: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct Countdown {
    pub id: String,
    pub title: String,
    pub target_at: i64,
    pub start_at: i64,
    pub color_hex: String,
    pub icon_name: String,
    pub show_on_wallpaper: bool,
    pub created_at: i64,
    pub updated_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct WorkspaceProfile {
    pub id: String,
    pub name: String,
    pub icon_name: String,
    pub theme_id: String,
    pub weather_override: String,
    pub time_override: String,
    pub sound_preset_id: Option<String>,
    pub is_active: bool,
    #[serde(default = "default_skin_pack")]
    pub ui_skin_pack: String,
    #[serde(default)]
    pub accent_override_hex: Option<String>,
    #[serde(default)]
    pub preserve_layout_on_switch: bool,
    #[serde(default = "default_fokus_fm_str")]
    pub pomodoro_gadget_skin: String,
    #[serde(default)]
    pub is_favorite: bool,
    pub created_at: i64,
    pub updated_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct WidgetInstance {
    pub id: String,
    pub profile_id: String,
    pub monitor_id: String,
    pub widget_type: String,
    pub pos_x: f64,
    pub pos_y: f64,
    pub width: f64,
    pub height: f64,
    pub z_index: i64,
    pub opacity: f64,
    pub is_locked: bool,
    pub is_visible: bool,
    pub config_json: String,
    pub updated_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct SoundTrackConfig {
    pub track_id: String,
    pub vol: f64,
    pub pan: f64,
    pub lowpass: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct SoundscapePreset {
    pub id: String,
    pub name: String,
    pub is_builtin: bool,
    pub master_volume: f64,
    pub tracks: Vec<SoundTrackConfig>,
    pub created_at: i64,
    pub updated_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct DistractionRule {
    pub id: String,
    pub match_type: String, // 'process_name' | 'window_title_contains'
    pub pattern: String,
    pub category: String,   // 'productive' | 'neutral' | 'distracting'
    pub nudge_mode: String, // 'gentle' | 'strict' | 'log_only'
    pub grace_period_sec: i64,
    pub is_enabled: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct AppActivityHourly {
    pub id: String,
    pub hour_bucket_utc: i64,
    pub app_name: String,
    pub category: String,
    pub active_seconds: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct SearchResult {
    pub entity_type: String,
    pub entity_id: String,
    pub title: String,
    pub snippet: String,
    pub rank: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct HeatmapDay {
    pub date: String,
    pub focus_minutes: i64,
    pub tasks_completed: i64,
    pub level: i64, // 0..4
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct ProjectTimeSlice {
    pub project_id: Option<String>,
    pub project_name: String,
    pub color_hex: String,
    pub minutes: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct HourSlice {
    pub hour: i64,
    pub minutes: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct AnalyticsSummary {
    pub total_focus_minutes_7d: i64,
    pub total_focus_minutes_30d: i64,
    pub total_sessions_completed: i64,
    pub tasks_completed_7d: i64,
    pub avg_session_minutes: i64,
    pub current_focus_streak_days: i64,
    pub heatmap: Vec<HeatmapDay>,
    pub by_project: Vec<ProjectTimeSlice>,
    pub by_hour: Vec<HourSlice>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct SystemMetrics {
    pub cpu_percent: f64,
    pub ram_used_mb: i64,
    pub ram_total_mb: i64,
    pub battery_percent: Option<i64>,
    pub is_charging: Option<bool>,
    pub active_window_title: String,
    pub active_process_name: String,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(rename_all = "snake_case")]
pub enum PerformanceMode {
    High60,
    Balanced30,
    Eco15,
    Occluded5,
    Paused0,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct MonitorInfo {
    pub id: String,
    pub name: String,
    pub x: i32,
    pub y: i32,
    pub width: u32,
    pub height: u32,
    pub scale_factor: f64,
    pub is_primary: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct HitboxRect {
    pub widget_id: String,
    pub monitor_id: String,
    pub x: f64,
    pub y: f64,
    pub width: f64,
    pub height: f64,
}

// ============================================================================
// COMPREHENSIVE SETTINGS MODEL (Wallpaper + Non-Blocking Always-On-Top Overlay)
// ============================================================================

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
#[serde(default)]
pub struct WallpaperSettings {
    pub layer_mode: String,        // 'desktop_layer' | 'bottom_window' | 'paused'
    pub monitor_mode: String,      // 'primary' | 'independent' | 'mirrored'
    pub selected_monitor_id: String,
    pub theme_id: String,
    pub ui_palette: String,        // 'auto' | 'mochi-cream' | 'midnight-matcha' | 'pixel-retro'
    pub ui_skin_pack: String,      // 'auto' | 'retro-pop-stationery' | 'coquette-scrapbook' | 'bauhaus-grid' | 'dark-forest-study' | 'corkboard-denim-craft' | 'minimal-hitam-crt' | 'festive-christmas-cork'
    #[serde(default = "default_auto_str")]
    pub pomodoro_gadget_skin: String, // 'auto' | 'ring_glass' | 'fokus_fm' | 'kamera_kenangan' | 'lagi_diputar' | 'crt_terminal' | 'starry_mini'
    pub accent_override_hex: Option<String>,
    pub preserve_layout_on_switch: bool,
    pub time_override: String,     // 'auto' | 'dawn' | 'morning' | 'afternoon' | 'dusk' | 'night' | 'midnight'
    pub weather_override: String,  // 'theme_default' | 'clear' | 'rain' | 'storm' | 'snow' | 'sakura' | 'leaves' | 'fireflies' | 'bubbles'
    pub particle_density: f64,     // 0.0 .. 1.5
    pub parallax_enabled: bool,
    pub parallax_intensity: f64,   // 0.0 .. 1.5
    pub widget_opacity: f64,       // 0.3 .. 1.0
    pub widget_blur: bool,
    pub dim_during_focus: bool,
    #[serde(default = "default_true")]
    pub auto_seasonal_enabled: bool,
    #[serde(default = "default_base_theme")]
    pub base_theme_id: String,
    #[serde(default = "default_true")]
    pub desktop_vault_hide_os_icons: bool,
    #[serde(default)]
    pub desktop_icons_preference_set: bool,
    #[serde(default = "default_dock_pos")]
    pub desktop_vault_dock_position: String, // 'bottom_left' | 'left_rail' | 'top_pill' | 'drawer_only'
    #[serde(default = "default_true")]
    pub desktop_vault_single_click: bool,
}

fn default_base_theme() -> String {
    "dark_study_lamp".into()
}

fn default_dock_pos() -> String {
    "bottom_left".into()
}

impl Default for WallpaperSettings {
    fn default() -> Self {
        Self {
            layer_mode: "desktop_layer".into(),
            monitor_mode: "primary".into(),
            selected_monitor_id: "primary".into(),
            theme_id: "dark_study_lamp".into(),
            ui_palette: "auto".into(),
            ui_skin_pack: "auto".into(),
            pomodoro_gadget_skin: "auto".into(),
            accent_override_hex: None,
            preserve_layout_on_switch: false,
            time_override: "auto".into(),
            weather_override: "theme_default".into(),
            particle_density: 1.0,
            parallax_enabled: true,
            parallax_intensity: 1.0,
            widget_opacity: 0.92,
            widget_blur: true,
            dim_during_focus: true,
            auto_seasonal_enabled: true,
            base_theme_id: "dark_study_lamp".into(),
            desktop_vault_hide_os_icons: true,
            desktop_icons_preference_set: false,
            desktop_vault_dock_position: "bottom_left".into(),
            desktop_vault_single_click: true,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
#[serde(default)]
pub struct OverlaySettings {
    pub enabled: bool,
    pub placement: String,         // 'taskbar_ledge' | 'corners' | 'edges' | 'free_roam'
    pub click_mode: String,        // 'smart_hover' | 'full_ghost' | 'auto_dodge'
    pub auto_fade_on_hover: bool,
    pub opacity: f64,              // 0.25 .. 1.0
    pub scale: f64,                // 0.7 .. 1.4
    pub hide_on_fullscreen: bool,
    pub show_speech_bubbles: bool,
}

impl Default for OverlaySettings {
    fn default() -> Self {
        Self {
            enabled: true,
            placement: "taskbar_ledge".into(),
            click_mode: "smart_hover".into(),
            auto_fade_on_hover: true,
            opacity: 0.92,
            scale: 1.0,
            hide_on_fullscreen: true,
            show_speech_bubbles: true,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
#[serde(default)]
pub struct LayerVisibility {
    pub pomodoro: bool,
    pub todo: bool,
    pub sticky_notes: bool,
    pub habits: bool,
    pub sound_mixer: bool,
    pub wellness: bool,
    pub clock: bool,
    pub system_monitor: bool,
    pub countdown: bool,
    pub daily_intention: bool,
    pub media_controls: bool,
    pub companion: bool,
    pub habit_plants: bool,
    pub quote: bool,
    // v2.0 stationery & productivity widgets
    pub fokus_fm: bool,
    pub daily_progress: bool,
    pub calendar_agenda: bool,
    pub poster_quote: bool,
    pub sticky_spawner: bool,
    // v3.0 NovaWalldesk craft, photo wall & greeting layers
    #[serde(default = "default_true")]
    pub photo_wall: bool,
    #[serde(default = "default_true")]
    pub stickers: bool,
    #[serde(default = "default_true")]
    pub greeting_pill: bool,
    #[serde(default = "default_true")]
    pub app_folders: bool,
}

impl LayerVisibility {
    pub fn default_wallpaper() -> Self {
        Self {
            pomodoro: true,
            todo: true,
            sticky_notes: true,
            habits: true,
            sound_mixer: true,
            wellness: true,
            clock: true,
            system_monitor: true,
            countdown: true,
            daily_intention: true,
            media_controls: false,
            companion: true,
            habit_plants: true,
            quote: true,
            fokus_fm: true,
            daily_progress: true,
            calendar_agenda: true,
            poster_quote: true,
            sticky_spawner: true,
            photo_wall: true,
            stickers: true,
            greeting_pill: true,
            app_folders: true,
        }
    }

    pub fn default_overlay() -> Self {
        Self {
            pomodoro: true,
            todo: false,
            sticky_notes: false,
            habits: false,
            sound_mixer: false,
            wellness: true,
            clock: false,
            system_monitor: false,
            countdown: false,
            daily_intention: false,
            media_controls: false,
            companion: true,
            habit_plants: false,
            quote: false,
            fokus_fm: false,
            daily_progress: false,
            calendar_agenda: false,
            poster_quote: false,
            sticky_spawner: false,
            photo_wall: false,
            stickers: false,
            greeting_pill: false,
            app_folders: true,
        }
    }
}

impl Default for LayerVisibility {
    fn default() -> Self {
        Self::default_wallpaper()
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
#[serde(default)]
pub struct VisibilityMatrix {
    pub wallpaper: LayerVisibility,
    pub overlay: LayerVisibility,
}

impl Default for VisibilityMatrix {
    fn default() -> Self {
        Self {
            wallpaper: LayerVisibility::default_wallpaper(),
            overlay: LayerVisibility::default_overlay(),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
#[serde(default)]
pub struct AnimalSettings {
    pub primary_companion: String,
    pub extra_companions: Vec<String>,
    pub roaming_cat: bool,
    pub waddling_ducklings: bool,
    pub hopping_shiba: bool,
    pub butterflies: bool,
    pub koi_fish: bool,
    pub blinking_owl: bool,
    pub fireflies: bool,
    pub movement_speed: f64,       // 0.3 .. 2.0
    pub animal_density: i64,       // 1 .. 10
    pub react_to_cursor: bool,
    pub show_on_wallpaper: bool,
    pub show_on_overlay: bool,
    #[serde(default)]
    pub show_extra_ambient_animals: bool,
}

impl Default for AnimalSettings {
    fn default() -> Self {
        Self {
            primary_companion: "mochi_cat".into(),
            extra_companions: Vec::new(),
            roaming_cat: false,
            waddling_ducklings: false,
            hopping_shiba: false,
            butterflies: false,
            koi_fish: false,
            blinking_owl: false,
            fireflies: false,
            movement_speed: 1.0,
            animal_density: 1,
            react_to_cursor: true,
            show_on_wallpaper: false,
            show_on_overlay: true,
            show_extra_ambient_animals: false,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
#[serde(default)]
pub struct PomodoroSettings {
    pub work_minutes: i64,
    pub short_break_minutes: i64,
    pub long_break_minutes: i64,
    pub cycles_before_long_break: i64,
    pub auto_start_breaks: bool,
    pub auto_start_next_focus: bool,
    pub gentle_chime: bool,
}

impl Default for PomodoroSettings {
    fn default() -> Self {
        Self {
            work_minutes: 25,
            short_break_minutes: 5,
            long_break_minutes: 15,
            cycles_before_long_break: 4,
            auto_start_breaks: false,
            auto_start_next_focus: false,
            gentle_chime: true,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
#[serde(default)]
pub struct WellnessSettings {
    pub water_reminder_enabled: bool,
    pub water_interval_minutes: i64,
    pub eye_care_20_20_20: bool,
    pub stretch_reminder_enabled: bool,
    pub stretch_interval_minutes: i64,
    pub bedtime_reminder_hour: i64,
}

impl Default for WellnessSettings {
    fn default() -> Self {
        Self {
            water_reminder_enabled: true,
            water_interval_minutes: 45,
            eye_care_20_20_20: true,
            stretch_reminder_enabled: true,
            stretch_interval_minutes: 60,
            bedtime_reminder_hour: 23,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
#[serde(default)]
pub struct AudioSettings {
    pub master_volume: f64,
    pub sfx_volume: f64,
    pub sfx_enabled: bool,
    pub auto_duck_on_break: bool,
    pub auto_play_with_pomodoro: bool,
    pub local_music_folder: Option<String>,
}

impl Default for AudioSettings {
    fn default() -> Self {
        Self {
            master_volume: 0.70,
            sfx_volume: 0.75,
            sfx_enabled: true,
            auto_duck_on_break: true,
            auto_play_with_pomodoro: false,
            local_music_folder: None,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
#[serde(default)]
pub struct FocusGuardSettings {
    pub distraction_shield_enabled: bool,
    pub activity_tracker_opt_in: bool,
    pub default_nudge_mode: String, // 'gentle' | 'strict' | 'log_only'
    pub grace_period_sec: i64,
}

impl Default for FocusGuardSettings {
    fn default() -> Self {
        Self {
            distraction_shield_enabled: true,
            activity_tracker_opt_in: false,
            default_nudge_mode: "gentle".into(),
            grace_period_sec: 15,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
#[serde(default)]
pub struct PerformanceSettings {
    pub fps_cap: i64,              // 60 | 30 | 15
    pub pause_on_fullscreen: bool,
    pub eco_on_battery_below: i64,
    pub cpu_throttle_threshold: i64,
}

impl Default for PerformanceSettings {
    fn default() -> Self {
        Self {
            fps_cap: 60,
            pause_on_fullscreen: true,
            eco_on_battery_below: 25,
            cpu_throttle_threshold: 85,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
#[serde(default)]
pub struct AccessibilitySettings {
    pub calm_mode: bool,
    pub high_contrast_scrim: bool,
    pub autostart_with_os: bool,
    pub language: String, // 'id' | 'en'
}

impl Default for AccessibilitySettings {
    fn default() -> Self {
        Self {
            calm_mode: false,
            high_contrast_scrim: false,
            autostart_with_os: false,
            language: "id".into(),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, Type, Default)]
#[serde(default)]
pub struct AppSettings {
    pub wallpaper: WallpaperSettings,
    pub overlay: OverlaySettings,
    pub visibility: VisibilityMatrix,
    pub animals: AnimalSettings,
    pub pomodoro: PomodoroSettings,
    pub wellness: WellnessSettings,
    pub audio: AudioSettings,
    pub focus_guard: FocusGuardSettings,
    pub performance: PerformanceSettings,
    pub accessibility: AccessibilitySettings,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct ThemePalettePair {
    pub sky_top: String,
    pub sky_bottom: String,
    pub accent: String,
    pub desk: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct ThemePalettes {
    pub day: ThemePalettePair,
    pub night: ThemePalettePair,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct ThemeHotspot {
    pub id: String,
    pub label: String,
    pub x: f64,
    pub y: f64,
    pub radius: f64,
    pub sfx_cue: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct ThemeManifest {
    pub id: String,
    pub name: String,
    pub version: String,
    pub author: String,
    pub description: String,
    pub default_companion: String,
    pub default_sound_preset: Option<String>,
    pub ui_palette: String,
    pub weather_default: String,
    pub palettes: ThemePalettes,
    pub interactive_hotspots: Vec<ThemeHotspot>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct LocalAudioTrack {
    pub name: String,
    pub path: String,
    pub extension: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct AudioEngineSnapshot {
    pub master_volume: f64,
    pub sfx_volume: f64,
    pub tracks: Vec<SoundTrackConfig>,
    pub local_playing: bool,
    pub local_current_track: Option<String>,
    pub local_playlist: Vec<LocalAudioTrack>,
}

// ============================================================================
// v2.0 STATIONERY EXPANSION DOMAIN TYPES
// ============================================================================

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct RoamingPetConfig {
    pub id: String,
    pub is_enabled: bool,
    pub pet_species: String, // 'cat_calico'|'cat_tuxedo'|'cat_orange'|'cat_grey'|'cat_white'|'cat_void'|'shiba_mini'|'capy_mini'
    pub pet_name: String,
    pub scale: f64,
    pub roam_speed: f64,
    pub interact_with_cursor: bool,
    pub sleep_during_focus: bool,
    #[serde(default = "default_true")]
    pub show_emote_bubbles: bool,
    #[serde(default = "default_normal_str")]
    pub emote_frequency: String,
    pub updated_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct JournalPage {
    pub id: String,
    pub entry_date: String,
    pub mood_score: Option<i64>,
    pub mood_sticker: Option<String>,
    pub gratitude_1: String,
    pub gratitude_2: String,
    pub gratitude_3: String,
    pub story_content: String,
    pub ribbon_color_hex: String,
    pub word_count: i64,
    pub created_at: i64,
    pub updated_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct UpsertJournalPageInput {
    pub entry_date: String,
    pub mood_score: Option<i64>,
    pub mood_sticker: Option<String>,
    pub gratitude_1: String,
    pub gratitude_2: String,
    pub gratitude_3: String,
    pub story_content: String,
    pub ribbon_color_hex: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct JournalMonthlyNote {
    pub id: String,
    pub year_month: String,
    pub content: String,
    pub updated_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct CalendarSource {
    pub id: String,
    pub provider: String, // 'local' | 'google_oauth' | 'ical_url' | 'ical_file'
    pub display_name: String,
    pub source_uri: Option<String>,
    pub color_hex: String,
    pub sync_token: Option<String>,
    pub last_synced_at: Option<i64>,
    pub is_enabled: bool,
    pub created_at: i64,
    pub updated_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct CalendarEvent {
    pub id: String,
    pub source_id: String,
    pub external_uid: Option<String>,
    pub title: String,
    pub description: String,
    pub location: String,
    pub start_at: i64,
    pub end_at: i64,
    pub is_all_day: bool,
    pub local_date_key: String,
    pub reminder_minutes_before: Option<i64>,
    pub status: String,
    pub updated_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct CreateLocalEventInput {
    pub title: String,
    pub description: Option<String>,
    pub location: Option<String>,
    pub start_at: i64,
    pub end_at: i64,
    pub is_all_day: bool,
    pub local_date_key: String,
    pub reminder_minutes_before: Option<i64>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct PosterQuote {
    pub id: String,
    pub quote_text: String,
    pub author_label: String,
    pub is_pinned: bool,
    pub created_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct DailyProgressStats {
    pub focus_sessions_today: i64,
    pub focus_minutes_today: i64,
    pub tasks_completed_today: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct WorkAreaBounds {
    pub monitor_id: String,
    pub x: i32,
    pub y: i32,
    pub width: u32,
    pub height: u32,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct SafeCanvasBounds {
    pub x: f64,
    pub y: f64,
    pub width: f64,
    pub height: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct UpdatePersonalizationInput {
    pub display_name: Option<String>,
    pub poster_quote: Option<String>,
    #[serde(default)]
    pub poster_quote_line_2: Option<String>,
    pub poster_image_path: Option<String>,
    pub icon_safe_zone: Option<String>,
    pub icon_safe_margin_px: Option<i64>,
    pub animations_enabled: Option<bool>,
    pub onboarding_completed: Option<bool>,
    #[serde(default)]
    pub show_greeting_pill: Option<bool>,
}

// ============================================================================
// v3.0 NOVAWALLDESK PHOTO WALL, STICKERS, MULTI-CALENDAR & BACKUP TYPES
// ============================================================================

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct UserPhoto {
    pub id: String,
    pub content_sha256: String,
    pub original_filename: String,
    pub display_rel_path: String,
    pub thumb_rel_path: String,
    pub display_url: String,
    pub thumb_url: String,
    pub width_px: i64,
    pub height_px: i64,
    pub file_size_bytes: i64,
    pub caption: String,
    pub created_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct PhotoFrameSlot {
    pub id: String,
    pub profile_id: String,
    pub theme_id: String,
    pub slot_key: String,
    pub frame_style: String, // 'polaroid_single' | 'twine_clothespin' | 'photobooth_strip_cell' | 'magazine_clipping'
    pub photo_id: Option<String>,
    pub crop_offset_x: f64,
    pub crop_offset_y: f64,
    pub zoom_scale: f64,
    pub pos_x_norm: Option<f64>,
    pub pos_y_norm: Option<f64>,
    pub rotation_deg: f64,
    pub caption_override: String,
    pub updated_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct UpdatePhotoSlotCropInput {
    pub slot_id: String,
    pub crop_offset_x: f64,
    pub crop_offset_y: f64,
    pub zoom_scale: f64,
    pub caption_override: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct DecorativeSticker {
    pub id: String,
    pub profile_id: String,
    pub theme_id: String,
    pub sticker_asset_key: String,
    pub pos_x_norm: f64,
    pub pos_y_norm: f64,
    pub scale: f64,
    pub rotation_deg: f64,
    pub z_index: i64,
    pub is_visible: bool,
    pub updated_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct UpsertStickerInput {
    pub id: Option<String>,
    pub theme_id: String,
    pub sticker_asset_key: String,
    pub pos_x_norm: f64,
    pub pos_y_norm: f64,
    pub scale: f64,
    pub rotation_deg: f64,
    pub z_index: i64,
    pub is_visible: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct CalendarSubcalendar {
    pub id: String,
    pub source_id: String,
    pub remote_calendar_id: String,
    pub summary: String,
    pub color_hex: String,
    pub is_selected: bool,
    pub updated_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct AutoBackupStatus {
    pub is_active: bool,
    pub backups_dir: String,
    pub last_backup_at: Option<i64>,
    pub last_backup_size_bytes: i64,
    pub backup_count: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct AppFolder {
    pub id: String,
    pub name: String,
    pub genre_key: String, // 'games' | 'dev' | 'multimedia' | 'tools' | 'browsers' | 'custom'
    pub icon_emoji: String,
    pub accent_hex: String,
    pub sort_order: i64,
    pub is_collapsed: bool,
    pub show_on_wallpaper: bool,
    pub created_at: i64,
    pub updated_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct AppShortcut {
    pub id: String,
    pub folder_id: String,
    pub name: String,
    pub target_path: String,
    pub genre_key: String,
    pub is_pinned: bool,
    pub launch_count: i64,
    pub last_launched_at: Option<i64>,
    pub created_at: i64,
    pub updated_at: i64,
    #[serde(default)]
    pub icon_url: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct CreateAppFolderInput {
    pub name: String,
    pub genre_key: String,
    pub icon_emoji: String,
    pub accent_hex: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct AddAppShortcutInput {
    pub folder_id: String,
    pub name: String,
    pub target_path: String,
}

// ============================================================================
// v5.0 BESPOKE CARDS & DIRECT-ON-DESKTOP EDITING MODELS
// ============================================================================

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct PomodoroPreset {
    pub id: String,
    pub name: String,
    pub focus_minutes: i64,
    pub short_break_minutes: i64,
    pub long_break_minutes: i64,
    pub cycles_before_long_break: i64,
    pub auto_start_break: bool,
    pub auto_start_focus: bool,
    pub sound_chime_key: String,
    pub is_active: bool,
    pub is_builtin: bool,
    pub sort_order: i64,
    pub created_at: i64,
    pub updated_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct UpsertPomodoroPresetInput {
    pub id: Option<String>,
    pub name: String,
    pub focus_minutes: i64,
    pub short_break_minutes: i64,
    pub long_break_minutes: i64,
    pub cycles_before_long_break: i64,
    pub auto_start_break: bool,
    pub auto_start_focus: bool,
    pub sound_chime_key: String,
    pub set_active: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct WellnessRitualToday {
    pub id: String,
    pub title: String,
    pub ritual_kind: String, // 'hydration' | 'counter' | 'boolean' | 'timer_prompt'
    pub icon_key: String,
    pub color_hex: String,
    pub daily_target: f64,
    pub step_increment: f64,
    pub unit_label: String,
    pub reminder_interval_min: Option<i64>,
    pub is_enabled: bool,
    pub is_builtin: bool,
    pub sort_order: i64,
    pub recorded_value: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct UpsertWellnessRitualInput {
    pub id: Option<String>,
    pub title: String,
    pub ritual_kind: String,
    pub icon_key: String,
    pub color_hex: String,
    pub daily_target: f64,
    pub step_increment: f64,
    pub unit_label: String,
    pub reminder_interval_min: Option<i64>,
    pub is_enabled: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct CardVisualPref {
    pub widget_type: String,
    pub style_variant: String,
    pub custom_config_json: String,
    pub updated_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct UpdateHabitInput {
    pub id: String,
    pub title: Option<String>,
    pub icon_name: Option<String>,
    pub color_hex: Option<String>,
    pub habit_type: Option<String>,
    pub target_value: Option<f64>,
    pub unit_label: Option<String>,
}

#[derive(Debug, Clone, Default, Serialize, Deserialize, Type)]
pub struct TodayIntentionState {
    pub checkin_date: String,
    pub morning_intention: String,
    pub intention_completed: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct ThemeAudioOverride {
    pub theme_id: String,
    pub custom_bgm_path: Option<String>,
    pub custom_pomo_start_path: Option<String>,
    pub custom_pomo_finish_path: Option<String>,
    pub custom_break_start_path: Option<String>,
    pub custom_task_done_path: Option<String>,
    pub bgm_volume: f64,
    pub sfx_volume: f64,
    pub auto_play_bgm_on_focus: bool,
    pub duck_bgm_on_break: bool,
    pub updated_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct SetThemeCustomAudioInput {
    pub theme_id: String,
    pub custom_bgm_path: Option<String>,
    pub custom_pomo_start_path: Option<String>,
    pub custom_pomo_finish_path: Option<String>,
    pub custom_break_start_path: Option<String>,
    pub custom_task_done_path: Option<String>,
    pub bgm_volume: Option<f64>,
    pub sfx_volume: Option<f64>,
    pub auto_play_bgm_on_focus: Option<bool>,
    pub duck_bgm_on_break: Option<bool>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct PowerEcoSettings {
    pub eco_profile: String, // 'performance' | 'smart_auto' | 'ultra_battery'
    pub enable_windows_eco_qos: bool,
    pub ac_max_fps: i64,
    pub battery_max_fps: i64,
    pub battery_static_threshold_pct: i64,
    pub disable_blur_on_battery: bool,
    pub pause_on_window_occluded: bool,
    pub pause_on_fullscreen_app: bool,
    pub suspend_idle_audio_sec: i64,
    pub updated_at: i64,
}

impl Default for PowerEcoSettings {
    fn default() -> Self {
        Self {
            eco_profile: "smart_auto".into(),
            enable_windows_eco_qos: true,
            ac_max_fps: 30,
            battery_max_fps: 20,
            battery_static_threshold_pct: 25,
            disable_blur_on_battery: true,
            pause_on_window_occluded: true,
            pause_on_fullscreen_app: true,
            suspend_idle_audio_sec: 15,
            updated_at: 0,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct UpdatePowerEcoSettingsInput {
    pub eco_profile: Option<String>,
    pub enable_windows_eco_qos: Option<bool>,
    pub ac_max_fps: Option<i64>,
    pub battery_max_fps: Option<i64>,
    pub battery_static_threshold_pct: Option<i64>,
    pub disable_blur_on_battery: Option<bool>,
    pub pause_on_window_occluded: Option<bool>,
    pub pause_on_fullscreen_app: Option<bool>,
    pub suspend_idle_audio_sec: Option<i64>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct Desk3DProp {
    pub id: String,
    pub profile_id: String,
    pub theme_id: String,
    pub prop_type: String,
    pub mount_zone: String,
    pub pos_x_norm: f64,
    pub depth_z_norm: f64,
    pub scale: f64,
    pub state_json: String,
    pub is_visible: bool,
    pub updated_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct UpsertDesk3DPropInput {
    pub id: Option<String>,
    pub theme_id: String,
    pub prop_type: String,
    pub mount_zone: String,
    pub pos_x_norm: f64,
    pub depth_z_norm: f64,
    pub scale: f64,
    pub state_json: String,
    pub is_visible: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct DragPhysicsPrefs {
    pub drag_physics_sfx_enabled: bool,
    pub drag_physics_intensity: String, // 'off' | 'subtle' | 'normal' | 'expressive'
    pub desk_lamp_ambient_sync: bool,
}

impl Default for DragPhysicsPrefs {
    fn default() -> Self {
        Self {
            drag_physics_sfx_enabled: true,
            drag_physics_intensity: "normal".into(),
            desk_lamp_ambient_sync: true,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct UpdateDragPhysicsPrefsInput {
    pub drag_physics_sfx_enabled: Option<bool>,
    pub drag_physics_intensity: Option<String>,
    pub desk_lamp_ambient_sync: Option<bool>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
pub struct BootstrapPayload {
    pub profile: UserProfile,
    pub inventory: Vec<CompanionInventoryItem>,
    pub shop_catalog: Vec<ShopCatalogItem>,
    pub achievements: Vec<Achievement>,
    pub settings: AppSettings,
    pub projects: Vec<Project>,
    pub tasks: Vec<Task>,
    pub habits: Vec<Habit>,
    pub notes: Vec<Note>,
    pub checkin: DailyCheckin,
    pub wellness: WellnessSummary,
    pub countdowns: Vec<Countdown>,
    pub profiles: Vec<WorkspaceProfile>,
    pub widgets: Vec<WidgetInstance>,
    pub sound_presets: Vec<SoundscapePreset>,
    pub distraction_rules: Vec<DistractionRule>,
    pub pomodoro: PomodoroState,
    pub performance_mode: PerformanceMode,
    pub audio: AudioEngineSnapshot,
    pub monitors: Vec<MonitorInfo>,
    pub custom_themes: Vec<ThemeManifest>,
    // v2.0 payload extensions
    pub roaming_pet: RoamingPetConfig,
    pub today_journal: JournalPage,
    pub monthly_note: JournalMonthlyNote,
    pub calendar_sources: Vec<CalendarSource>,
    pub calendar_events: Vec<CalendarEvent>,
    pub poster_quotes: Vec<PosterQuote>,
    pub daily_progress: DailyProgressStats,
    pub work_area: WorkAreaBounds,
    // v3.0 NovaWalldesk payload extensions
    pub user_photos: Vec<UserPhoto>,
    pub photo_slots: Vec<PhotoFrameSlot>,
    pub decorative_stickers: Vec<DecorativeSticker>,
    pub calendar_subcalendars: Vec<CalendarSubcalendar>,
    pub favorite_theme_ids: Vec<String>,
    pub dismissed_seasons: Vec<String>,
    pub auto_backup_status: AutoBackupStatus,
    // v4.0 App Manager & Genre Folders extensions
    pub app_folders: Vec<AppFolder>,
    pub app_shortcuts: Vec<AppShortcut>,
    // v5.0 Bespoke Artifacts & Direct Editing extensions
    #[serde(default)]
    pub pomodoro_presets: Vec<PomodoroPreset>,
    #[serde(default)]
    pub wellness_rituals: Vec<WellnessRitualToday>,
    #[serde(default)]
    pub card_visual_prefs: Vec<CardVisualPref>,
    #[serde(default)]
    pub today_intention: TodayIntentionState,
    // v6.0 Anime Universe Audio Overrides & EcoQoS Power Governor
    #[serde(default)]
    pub theme_audio_overrides: Vec<ThemeAudioOverride>,
    #[serde(default)]
    pub power_eco_settings: PowerEcoSettings,
    // v7.0 Pegboard, 3D Desk Props & Drag Physics Preferences
    #[serde(default)]
    pub desk_3d_props: Vec<Desk3DProp>,
    #[serde(default)]
    pub drag_physics_prefs: DragPhysicsPrefs,
}

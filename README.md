<div align="center">

# NovaWalldesk

**Living Cozy Interactive Wallpaper, Personal Photo Wall & Offline-First Productivity Suite**  
*Crafted by **Supernova Labs Studio** — part of the NovaDesk Ecosystem (`v3.0.0-CRAFT-AND-MEMORY`)*

![Version](https://img.shields.io/badge/version-3.0.0-FF5B37?style=flat-square)
![Studio](https://img.shields.io/badge/studio-Supernova%20Labs-3B5578?style=flat-square)
![Rust](https://img.shields.io/badge/rust-1.88%2B-DEA584?style=flat-square&logo=rust)
![Tauri](https://img.shields.io/badge/tauri-v2-24C8DB?style=flat-square&logo=tauri)
![React](https://img.shields.io/badge/react-19-61DAFB?style=flat-square&logo=react)
![PixiJS](https://img.shields.io/badge/pixi.js-v8-E72264?style=flat-square)
![SQLite](https://img.shields.io/badge/sqlite-WAL%20%2B%20FTS5-003B57?style=flat-square&logo=sqlite)
![Themes](https://img.shields.io/badge/built--in%20themes-38-2EB872?style=flat-square)
![License](https://img.shields.io/badge/license-MIT-64748B?style=flat-square)

</div>

---

**NovaWalldesk** transforms your desktop into an interactive, non-blocking, **100% offline-first** workspace combining animated **PixiJS v8** environments, a physical-craft **Multi-Frame Personal Photo Wall**, **6 skeuomorphic Pomodoro gadget skins**, roaming animated desktop pets, and **18+ integrated productivity and wellness modules** — backed by an efficient **Rust + SQLite (WAL + FTS5)** backend with zero cloud lock-in.

---

## Table of Contents

- [Evolution Matrix (v1.0 → v2.0 → v3.0)](#evolution-matrix-v10--v20--v30)
- [Core Features](#core-features)
  - [1. Dual-Layer Non-Blocking Desktop Engine](#1-dual-layer-non-blocking-desktop-engine)
  - [2. Interactive Multi-Frame Personal Photo Wall (`Foto kamu`)](#2-interactive-multi-frame-personal-photo-wall-foto-kamu)
  - [3. 38 Built-In Curated Themes & 8 NovaUI Skin Packs](#3-38-built-in-curated-themes--8-novaui-skin-packs)
  - [4. 6 Skeuomorphic Pomodoro Gadget Skins](#4-6-skeuomorphic-pomodoro-gadget-skins)
  - [5. Craft Hardware, Two-Line Poster & Decorative Stickers](#5-craft-hardware-two-line-poster--decorative-stickers)
  - [6. Companions, Roaming Animals & Taskbar Pet Emotes](#6-companions-roaming-animals--taskbar-pet-emotes)
  - [7. Open-Book 2-Page Journal & Hybrid Calendar Sync](#7-open-book-2-page-journal--hybrid-calendar-sync)
  - [8. 18+ Integrated Productivity, Audio & Wellness Modules](#8-18-integrated-productivity-audio--wellness-modules)
- [System Architecture](#system-architecture)
- [Workspace Directory Structure](#workspace-directory-structure)
- [Keyboard Shortcuts](#keyboard-shortcuts)
- [Privacy, Local Storage & Security](#privacy-local-storage--security)
- [Quick Start & Development](#quick-start--development)
- [Testing & Release Build](#testing--release-build)
- [Custom Theme SDK](#custom-theme-sdk)
- [License](#license)

---

## Evolution Matrix (v1.0 → v2.0 → v3.0)

NovaWalldesk `v3.0` is strictly additive: every theme, pet, widget, dashboard tab, and SQLite migration from `v1.0` and `v2.0` remains intact and automatically upgrades in place.

| Pillar | v1.0 (`Core Engine`) | v2.0 (`Stationery Expansion`) | v3.0 (`NovaWalldesk Craft & Memory`) |
| :--- | :--- | :--- | :--- |
| **Brand & Identifier** | MochiDesk Initial Release | Stationery & Journal Release | **NovaWalldesk** by **Supernova Labs Studio** (`studio.supernovalabs.novawalldesk`) |
| **Personalization** | Animated theme backdrops | Single optional poster photo | **Multi-Frame Photo Wall** (`Polaroid`, `Twine Clothespins`, `Photobooth 3-Shot Strip`, `Gallery Wall 6-Frame`), direct click-to-swap, in-frame pan & zoom (`1.0x–3.5x`) |
| **Media Pipeline** | Inline base64 / raw image | 6 MB poster import | **`crates/nova-media`**: EXIF auto-orientation, Lanczos3 SIMD resize (`<=1200px` WebP + `280px` thumb), SHA-256 deduplication, zero-copy `nova-asset://` protocol |
| **Pomodoro Hardware** | Classic Ring Timer | Retro `Fokus FM` radio card | **+4 Skeuomorphic Gadget Skins**: `Kamera Kenangan` (shutter SFX), `Lagi Diputar` (Walkman 3-bar EQ), `CRT Terminal`, `Starry Mini Box` |
| **Poster & Greetings** | Daily quote widget | Single-line custom quote | **Two-Line Typographic Poster** with theme fallback + **Dynamic Greeting Pill** (`selamat pagi/siang/sore/malam`) |
| **Craft Details** | Frosted `mochi-glass` UI | Multi-skin stationery CSS | **Craft Hardware & Materials**: 3D red binder clips, translucent tape drag-handles, denim pocket (`SPECIAL`), twinkling Christmas tree lights, wax seal, postage stamps & **8 Draggable SVG Stickers** |
| **Themes & Skins** | 12 Living Rooms | +12 Stationery Boards (`24`) | **+14 Material, Craft & Seasonal Boards (`38 Total`)**, category search, favorites (`★`), & capability badges (`📷`, `✎`, `✨`) |
| **Pet Controls** | 6 Desk Companions + 6 Roamers | 8-Coat Taskbar Roaming Pet | **Explicit `Tanpa pet` Card** + **Comic Micro-Emotes** (`grrr`, `nyaa?!`, `meow~`, `fokus~`, `yeay! ✨`, `ngantuk...`) |
| **Desktop Safe-Zone** | Manual widget positioning | Left / Right margin solver | **3-Way Safe-Zone**: `Rata kiri` \| `Rata kanan` \| `Tidak ada` + margin slider (`64–260px`) |
| **Calendar & Backup** | `.ics` I/O + `.mochi-vault` | iCal / Google OAuth PKCE + 7-day rolling DB snapshots | **`calendar_subcalendars`** checklist (`✓ Tersambung (N kalender)`) + **Auto-Backup Health Inspector** with one-click `Buka folder` & `.nova-vault` |

---

## Core Features

### 1. Dual-Layer Non-Blocking Desktop Engine
- **Desktop Wallpaper Layer (`wallpaper-primary`)**: Attaches cleanly behind desktop icons on Windows via `WorkerW` / Raised Desktop (with automatic `BottomMost` fallback and multi-monitor `WorkArea` change tracking).
- **Always-On-Top Overlay (`pet-overlay`)**: Uses `WS_EX_TRANSPARENT | WS_EX_NOACTIVATE` and a live Rust `HitboxRegistry` so every non-widget pixel passes mouse clicks directly through to the OS or active full-screen windows. Supports **Smart Hover**, **Full Ghost**, and **Auto-Dodge** click modes.
- **Performance Guardian**: Monitors active foreground applications and power state (`High60`, `Balanced30`, `Eco15`, and `Paused0` full-screen game/video suspension).
- **Desktop Icon Safe-Zone Engine**: Automatically keeps desktop widgets and photo frames clear of OS icon columns using `Rata kiri`, `Rata kanan`, or full-bleed `Tidak ada` modes with configurable pixel margins.

### 2. Interactive Multi-Frame Personal Photo Wall (`Foto kamu`)
- **4 Curated Frame Archetypes**:
  - `polaroid_single` — Classic white-bordered Polaroid with translucent tape and inline editable handwriting caption (`var(--font-handwriting)`).
  - `twine_clothespin` — Catenary SVG rope strung across the upper board with wooden clothespins and subtle pendulum hover sway (`±1.5°`, respects reduced motion).
  - `photobooth_strip_cell` — Vertical 3-shot photobooth strip anchored with star push-pins top and bottom.
  - `magazine_clipping` — Frameless vision-board cutout pinned to the board.
- **Direct Manipulation on the Wallpaper**:
  - **Click any empty slot** (or the hover camera icon) to open the OS file picker and swap photos instantly.
  - **Drag inside the photo viewport** to pan crop offsets (`crop_offset_x`, `crop_offset_y`).
  - **Scroll wheel over a frame** to zoom between `1.0x` and `3.5x` with transient zoom pill feedback and `400ms` debounced SQLite persistence.
- **Settings Gallery Manager**: Batch `+ Tambah foto` ingestion, horizontal thumbnail strip (`280px` WebP thumbs), delete management, and `Pindahkan semua bingkai` slot shuffler.

### 3. 38 Built-In Curated Themes & 8 NovaUI Skin Packs

NovaWalldesk ships with **38 built-in themes** across three generations, searchable and filterable (`Semua`, `Papan Gabus & Foto`, `Stationery`, `Cozy Room`, `Minimal & Dark`, `Musiman`) with favorite pinning (`★`) and capability badges (`📷`, `✎`, `✨`):

<details>
<summary><strong>View All 38 Built-In Themes (12 Living Rooms · 12 Stationery Boards · 14 Craft &amp; Seasonal)</strong></summary>

| # | Theme ID | Display Name | Category | Era |
| :-: | :--- | :--- | :--- | :---: |
| 1 | `mochi_cat_cafe` | Mochi Cat Cafe | Cozy Living Room | v1.0 |
| 2 | `rainy_pixel_lofi` | Rainy Pixel Lo-Fi Room | Cozy Living Room | v1.0 |
| 3 | `skyward_greenhouse` | Skyward Greenhouse | Cozy Living Room | v1.0 |
| 4 | `cyber_kawaii_ramen` | Cyber-Kawaii Ramen Bar | Cozy Living Room | v1.0 |
| 5 | `capybara_winter_onsen` | Capybara Winter Onsen | Cozy Living Room | v1.0 |
| 6 | `astronaut_shiba_station` | Astronaut Shiba Station | Cozy Living Room | v1.0 |
| 7 | `matcha_zen_garden` | Matcha Zen Garden | Cozy Living Room | v1.0 |
| 8 | `witch_potion_library` | Witch's Potion Library | Cozy Living Room | v1.0 |
| 9 | `axolotl_reef_sanctuary` | Axolotl Reef Sanctuary | Cozy Living Room | v1.0 |
| 10 | `retro_tamagotchi_desk` | Retro 90s Tamagotchi Desk | Cozy Living Room | v1.0 |
| 11 | `cottagecore_bakery` | Cottagecore Bakery | Cozy Living Room | v1.0 |
| 12 | `bento_minimalist_studio` | Bento Minimalist Studio | Cozy Living Room | v1.0 |
| 13 | `retro_pop_polka` | Retro Pop Polka Desk | Stationery | v2.0 |
| 14 | `coquette_pink_scrapbook` | Coquette Pink Scrapbook | Stationery | v2.0 |
| 15 | `bauhaus_studio_grid` | Bauhaus Studio Grid | Stationery | v2.0 |
| 16 | `y2k_smiley_monitor` | Y2K Smiley Monitor | Stationery | v2.0 |
| 17 | `study_pennant_party` | Study Pennant Party | Stationery | v2.0 |
| 18 | `dark_forest_malam` | Dark Forest Malam Ini | Stationery (Dark) | v2.0 |
| 19 | `sakura_bento_journal` | Sakura Bento Journal | Stationery | v2.0 |
| 20 | `matcha_grid_planner` | Matcha Grid Planner | Stationery | v2.0 |
| 21 | `blueberry_milk_memo` | Blueberry Milk Memo | Stationery | v2.0 |
| 22 | `vintage_kraft_corkboard` | Vintage Kraft Corkboard | Stationery | v2.0 |
| 23 | `lavender_dream_diary` | Lavender Dream Diary | Stationery | v2.0 |
| 24 | `monochrome_muji_grid` | Monochrome Muji Grid | Stationery | v2.0 |
| 25 | `gabus_denim` | **Gabus Denim** *(2 Polaroids + Denim Pocket)* | Craft &amp; Photo Wall | v3.0 |
| 26 | `papan_gabus_polaroid` | **Papan Gabus Polaroid** *(7 Photos: Strip + Twine)* | Craft &amp; Photo Wall | v3.0 |
| 27 | `natal_gabus` | **Natal Gabus** *(Christmas Tree LEDs + Stamps)* | Seasonal / Festive | v3.0 |
| 28 | `minimal_hitam_crt` | **Minimal Hitam CRT** *(Developer Monochrome)* | Minimal &amp; Dark | v3.0 |
| 29 | `pegboard_kuning` | **Pegboard Kuning** *(Perforated Pop Board)* | Stationery | v3.0 |
| 30 | `dinding_galeri` | **Dinding Galeri** *(6-Frame Exhibition Wall)* | Craft &amp; Photo Wall | v3.0 |
| 31 | `walkman_garis_hijau` | **Walkman Garis Hijau** *(Sage Stripes + Cork)* | Stationery | v3.0 |
| 32 | `kamar_boba` | **Kamar Boba** *(Brown Sugar Milk Tea)* | Cozy Living Room | v3.0 |
| 33 | `kabin_gunung` | **Kabin Gunung** *(Alpine Pine Cabin)* | Cozy Living Room | v3.0 |
| 34 | `studio_musik` | **Studio Musik** *(Vinyl &amp; Synth Loft)* | Cozy Living Room | v3.0 |
| 35 | `retro_70an` | **Retro 70-an** *(Groovy Terracotta Curves)* | Stationery | v3.0 |
| 36 | `meja_gamer` | **Meja Gamer** *(Neon Synth HUD)* | Minimal &amp; Dark | v3.0 |
| 37 | `meja_teratai` | **Meja Teratai** *(Lotus Pond Calm)* | Cozy Living Room | v3.0 |
| 38 | `tahun_baru` | **Tahun Baru** *(Sparkler Midnight + 3 Photos)* | Seasonal / Festive | v3.0 |

</details>

Includes **8 switchable NovaUI Skin Packs** (`corkboard-denim-craft`, `festive-christmas-cork`, `minimal-hitam-crt`, `retro-pop-stationery`, `coquette-scrapbook`, `bauhaus-grid`, `dark-forest-study`, `mochi-glass`) plus custom accent color overrides and an optional *"Pertahankan tata letak saya"* lock when switching boards.

### 4. 6 Skeuomorphic Pomodoro Gadget Skins
All skins stay synchronized with the single Rust `PomodoroEngine` timer and `dailyProgress` session counters:
- `kamera_kenangan` — Charcoal & brushed-silver compact camera with clickable top shutter (`camera_shutter` SFX), optical viewfinder, and warm dark LCD display.
- `lagi_diputar` — Vintage MP3 / Walkman shell featuring an animated 3-bar equalizer (`paused` freezes in `Paused0` or reduced-motion mode) and tactile round transport controls.
- `crt_terminal` — Sleek dark slate developer monitor with `JetBrains Mono` digits, status LED, and hotkey hint.
- `starry_mini` — High-contrast deep indigo night-sky card suited for pastel photo boards.
- `fokus_fm` — Retro radio deck with tactile pill buttons (`fokus | rehat | rehat+`) and `ON AIR` LED.
- `ring_glass` — Clean Mochi Glass classic mode.

### 5. Craft Hardware, Two-Line Poster & Decorative Stickers
- **Two-Line Typographic Poster**: Independent `Baris 1 (Utama)` and `Baris 2 (Penutup)` inputs with automatic per-theme fallback quotes when left blank.
- **Dynamic Greeting Pill**: Time-of-day badge (`selamat pagi` / `siang` / `sore` / `malam`, or English equivalent) directly on the board.
- **Tactile Craft Details**: 3D red metal binder clips, translucent matte drag tape (`"halo! geser aku dari selotipnya"`), wooden clothespins, star push-pins, stitched indigo denim `"SPECIAL"` pocket, `"NATAL"` / `"AIR MAIL"` postage stamps, and red wax seals.
- **8 Draggable SVG Stickers**: `plush_bear`, `cupcake_cherry`, `clover_4`, `strawberry`, `coquette_bow`, `denim_star`, `wax_seal_red`, and `mini_cat` — add, drag, rotate, scale, or remove in `Edit Layout` mode.

### 6. Companions, Roaming Animals & Taskbar Pet Emotes
- **6 Main Desk Companions**: `Mochi Cat`, `Shiba Inu`, `Capybara`, `Axolotl`, `Red Panda`, `Little Ghost` with accessories, coins/XP rewards, and speech bubbles.
- **6 Ambient Roaming Animals**: Roaming cat, waddling ducklings, hopping shiba, butterflies, koi fish, and blinking owls configurable independently per Wallpaper vs. Overlay surface.
- **8-Coat Roaming Taskbar Pet**: Calico, Tuxedo, Orange, Grey Scottish Fold, White Mochi, Black Void, Mini Shiba, and Mini Capybara with autonomous FSM walking, gravity-based drag-and-drop, sleep-on-focus option, explicit **`Tanpa pet`** one-click card, and contextual comic micro-emote bubbles (`grrr`, `nyaa?!`, `meow~`, `♥`, `purrr~`, `fokus~`, `yeay! ✨`, `ngantuk...`).

### 7. Open-Book 2-Page Journal & Hybrid Calendar Sync
- **Open-Book 2-Page Daily Journal (`Ctrl+J`)**: Ruled paper layout with 5 SVG mood stickers, 3 daily gratitude prompts, `"cerita hari ini"` story editor, persistent monthly notes sidebar, `350ms` debounced auto-save, global **FTS5** indexing, and one-click `.md` monthly export.
- **Hybrid Offline-First Calendar & Sub-Calendar Picker**:
  - Works offline with local events and local/imported `.ics` files.
  - Supports private iCal URL feeds and opt-in **Google Calendar OAuth2 PKCE** (tokens stored securely in OS Keychain via `keyring`, zero third-party middleware servers).
  - Live `✓ Tersambung (N kalender)` status badge, granular `calendar_subcalendars` checkboxes, and a 60-second background reminder daemon.

### 8. 18+ Integrated Productivity, Audio & Wellness Modules
- **Productivity Studio (11 Dashboard Tabs & Command Palette `Ctrl+Shift+K`)**: Natural-language Quick Capture, To-Do & RPG Quests, 5-column Kanban, Daily Time-Blocking, Habit Garden (with living desk plants & streak freezes), Draggable 5-color Pastel Sticky Notes (`+ sticky`), Milestone Countdowns, Deep Work Analytics heatmaps, Gentle Distraction Shield, and Focus Economy Shop.
- **Native Rust Audio Engine (`mochi-audio`)**: Real-time `cpal` + `symphonia` 17-track procedural ambience synthesizer (rain on glass, cafe murmur, mechanical keyboard, cat purr, binaural waves, etc.) + local MP3/FLAC/OGG/WAV playback + synthesized UI SFX (`page_flip`, `sticky_peel`, `radio_click`, `cat_meow`, `camera_shutter`, and more).
- **Cozy Settings Studio (`⚙`) & 5-Step Onboarding Wizard**: Unified 2-column control center plus automatic daily backups, transparent backup folder inspector (`Buka folder`), `.nova-vault` / `.mochi-vault` Argon2id + XChaCha20-Poly1305 encrypted export/restore, and safe *"Mulai dari nol"* reset with automatic pre-reset emergency snapshot.

---

## System Architecture

```mermaid
flowchart TD
    UI["apps/desktop-ui (React 19 + TypeScript + Tailwind v4 + PixiJS v8)"]
    WinWP["Wallpaper Window (WorkerW / BottomMost)"]
    WinOV["Pet Overlay (Always-On-Top Click-Through)"]
    WinDash["Dashboard & Settings Studio (11 Tabs + Modals)"]
    IPC["src-tauri (Tauri v2 + tauri-specta Typed IPC)"]
    Proto["protocol.rs (nova-asset:// / http://nova-asset.localhost)"]
    Media["crates/nova-media (EXIF + Lanczos3 SIMD WebP + SHA-256)"]
    DB["crates/mochi-db (SQLite WAL + FTS5 + Migrations 0001..0003)"]
    Core["crates/mochi-core (Domain, Pomodoro Engine, Safe-Zone Solver, ICS)"]
    Audio["crates/mochi-audio (cpal + symphonia + Procedural DSP & SFX)"]
    Cal["crates/mochi-calendar-sync (iCal URL/File + Google PKCE + Reminder Daemon)"]
    Guard["crates/mochi-guardian (Perf Guardian, Focus Guard, Wellness Daemon)"]
    Wall["crates/mochi-wallpaper (Win32 WorkerW, HitboxRegistry, WorkArea Watcher)"]

    UI --> WinWP
    UI --> WinOV
    UI --> WinDash
    WinWP <--> IPC
    WinOV <--> IPC
    WinDash <--> IPC
    WinWP -. "Zero-copy WebP stream" .-> Proto
    IPC --> Media
    IPC --> DB
    IPC --> Core
    IPC --> Audio
    IPC --> Cal
    IPC --> Guard
    IPC --> Wall
    Media --> DB
    Cal --> DB
```

---

## Workspace Directory Structure

```text
c:\Rusdi\NovaDesk\
├── Cargo.toml                     # Cargo workspace root (8 crates)
├── package.json                   # Root pnpm scripts (dev, build, typecheck, tauri:dev)
├── apps/
│   └── desktop-ui/                # React 19 + Vite + PixiJS v8 + Tailwind v4 frontend
│       └── src/
│           ├── bindings.ts        # Auto-generated tauri-specta TypeScript bindings
│           ├── companions/        # Desk CompanionAvatar, RoamingAnimalsLayer, RoamingTaskbarPet
│           ├── components/craft/  # Binder clips, tape handles, GreetingPill, DecorativeStickerLayer
│           ├── design-system/     # tokens.css, skins-v2.css, skins-v3-novaui.css, applySkin.ts
│           ├── store/             # Zustand state + Tauri event listeners (useMochiStore.ts)
│           ├── themes/            # 38-theme catalog, SceneRenderer, ParticleSystem, materials/
│           ├── widgets/           # photo-wall/, pomodoro/ skins, StationeryWidgets, WallpaperWidgets
│           └── windows/           # wallpaper/, overlay/, dashboard/, journal/, settings-studio/, onboarding/, command-palette/
├── crates/
│   ├── mochi-core/                # Shared domain types, Pomodoro FSM, NLP capture, ICS parser, Safe-Zone solver
│   ├── mochi-db/                  # SQLite WAL pool, migrations 0001..0003, repos_v1..v3, Argon2id vault
│   ├── mochi-audio/               # cpal/symphonia native audio mixer, local music player, procedural SFX
│   ├── mochi-wallpaper/           # Win32 WorkerW/BottomMost host, HitboxRegistry, WorkArea watcher
│   ├── mochi-guardian/            # Performance Guardian, Distraction Shield, Wellness reminder daemon
│   ├── mochi-calendar-sync/       # Offline-first iCal sync, Google OAuth2 PKCE + Keyring, reminder loop
│   └── nova-media/                # Pure-Rust EXIF auto-orient, SIMD Lanczos3 WebP pipeline & asset sandbox
├── packages/
│   └── theme-sdk/                 # JSON Schema & example .mochi-theme/.nova-theme manifest
└── src-tauri/                     # Tauri v2 application host, nova-asset:// protocol, commands v1..v3, tray
```

---

## Keyboard Shortcuts

| Shortcut | Scope | Action |
| :--- | :--- | :--- |
| `Ctrl + Shift + K` | Global | Toggle floating **Command Palette** |
| `Ctrl + Shift + O` | Global | Toggle **Always-On-Top Overlay** |
| `Ctrl + Shift + W` | Global | Toggle **Interactive Wallpaper Edit Layer** |
| `Ctrl + Shift + P` | Global | **Pause / Resume** active Pomodoro session |
| `Ctrl + J` | Wallpaper Window | Open / close **Open-Book 2-Page Daily Journal** |
| `Esc` | Modals | Close Settings Studio, Journal, or Command Palette |

---

## Privacy, Local Storage & Security

- **100% Local-First Data**: All tasks, journal pages, stickers, calendar caches, and WebP photos are stored locally on your machine with **zero analytics or telemetry**:
  - **Windows**: `%LOCALAPPDATA%\SupernovaLabs\NovaWalldesk\novawalldesk.db` *(plus `user_photos/` and `backups/`)*
  - **macOS**: `~/Library/Application Support/studio.supernovalabs.novawalldesk/`
  - **Linux**: `~/.local/share/novawalldesk/`
- **Seamless Legacy Migration**: Existing MochiDesk v1.0/v2.0 databases at `%APPDATA%\MochiDesk\mochidesk.db` are automatically copied and upgraded on first v3.0 launch.
- **Encrypted Vault Backups**: `.nova-vault` and `.mochi-vault` exports are encrypted locally using **Argon2id** key derivation + **XChaCha20-Poly1305** authenticated encryption (`crates/mochi-db/src/vault.rs`).
- **Sandboxed Asset Streaming & CSP**: The custom `nova-asset://` (`http://nova-asset.localhost` on Windows WebView2) protocol canonicalizes every request strictly against `user_photos/` and `themes/`, rejecting `..`, backslashes, and null bytes, while Tauri CSP locks network origins to local IPC and asset schemes.

---

## Quick Start & Development

### Prerequisites
- **Rust** `1.88+` (`rustup` + MSVC Build Tools on Windows)
- **Node.js** `20+` & **pnpm** `9+`

### Run in Development Mode
```powershell
pnpm install
pnpm tauri:dev
```

---

## Testing & Release Build

### Frontend Typecheck & Production Bundle
```powershell
pnpm typecheck
pnpm build
```

### Rust Workspace Test Suite (18 Tests across 8 Crates)
```powershell
cargo test --workspace
```
Includes automated tests for EXIF/SIMD resize & SHA-256 deduplication and path-traversal rejection (`nova_media`: 2), SQLite migrations `0001..0003`, FTS5 journal search, photo slots/stickers/sub-calendars, and `.nova-vault` encryption (`mochi_db`: 4), safe-zone layout solver, Pomodoro FSM, NLP capture, and ICS I/O (`mochi_core`: 5), procedural audio & SFX (`mochi_audio`: 2), PKCE & iCal sync (`mochi_calendar_sync`: 2), distraction matching (`mochi_guardian`: 1), hitbox hit-testing (`mochi_wallpaper`: 1), and TypeScript Specta binding export (`mochidesk_lib`: 1).

### Release Executable
```powershell
cargo build --release --manifest-path src-tauri/Cargo.toml
# Output on Windows: target\release\mochidesk.exe
# Full Tauri installer bundle: pnpm tauri:build
```

---

## Custom Theme SDK

Creators can author and import custom `.nova-theme` / `.mochi-theme` bundles validated against:
- Schema: [`packages/theme-sdk/schema/manifest.schema.json`](packages/theme-sdk/schema/manifest.schema.json)
- Example: [`packages/theme-sdk/examples/sakura_tea_veranda/manifest.json`](packages/theme-sdk/examples/sakura_tea_veranda/manifest.json)

---

## License

MIT License — **Supernova Labs Studio** (`NovaDesk` Ecosystem).

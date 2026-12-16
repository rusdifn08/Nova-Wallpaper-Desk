# MochiDesk — Living Cozy Interactive Wallpaper & Offline-First Productivity OS

MochiDesk transforms your desktop into an interactive, non-blocking, offline-first cozy productivity studio powered by **Rust**, **Tauri v2**, **SQLite (WAL + FTS5)**, **React 19**, **PixiJS v8**, and **Tailwind CSS v4**.

## Key Features
- **Dual-Layer Interactive Surface**:
  - **Desktop Wallpaper Layer**: Embedded behind desktop icons on Windows (`WorkerW` / Raised Desktop / `BottomMost` fallback) with 12 animated themes, 6 time-of-day lighting phases, weather particles, clickable scene hotspots, Living Habit plants, and modular widgets.
  - **Always-On-Top Non-Blocking Overlay**: Floats roaming animals and compact HUD widgets over active apps without stealing focus or blocking clicks (`WS_EX_TRANSPARENT` + Smart Hover / Full Ghost / Auto-Dodge modes).
- **12 Cozy Themes & 6 Living Companions + Roaming Animals**: Mochi Cat, Shiba Inu, Capybara, Axolotl, Red Panda, Little Ghost, plus wandering cats, ducklings, butterflies, koi fish, and blinking owls.
- **18+ Integrated Productivity & Wellness Modules**: Smart Pomodoro/Flowtime, Hierarchical To-Do & RPG Quests, 5-Column Kanban, Daily Time-Blocking + `.ics` export/import, Habit Tracker & Garden, Native Rust 15-track Procedural Soundscape Mixer + Local Music, Sticky Notes & Markdown Scratchpad with FTS5 search, Wellness (Water, 20-20-20 Eye Care, Guided Breathing), Daily Micro-Journal, Gentle Distraction Shield, Deep Work Analytics, Cozy Shop, and `.mochi-vault` Argon2id + XChaCha20-Poly1305 encrypted backups.

## Development
```powershell
pnpm install
cargo test --workspace
pnpm tauri:dev
```

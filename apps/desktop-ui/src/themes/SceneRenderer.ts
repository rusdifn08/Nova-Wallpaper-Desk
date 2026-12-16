import { Container, Graphics } from 'pixi.js';
import type { Habit } from '../bindings';
import {
  getBlendedThemeColors,
  resolveTimePhase,
  type ThemeDef,
  type ThemePhaseColors,
} from './themeCatalog';

interface BurstRing {
  gfx: Graphics;
  age: number;
  maxAge: number;
}

export class SceneRenderer {
  public readonly root = new Container();
  private skyLayer = new Container();
  private farLayer = new Container();
  private midLayer = new Container();
  private nearLayer = new Container();
  private plantsLayer = new Container();
  private glowLayer = new Container();
  private fxLayer = new Container();

  private width = 1920;
  private height = 1080;
  private targetNormX = 0.5;
  private targetNormY = 0.5;
  private curNormX = 0.5;
  private curNormY = 0.5;
  private parallaxEnabled = true;
  private parallaxIntensity = 1.0;

  private currentThemeKey = '';
  private timeAccumulator = 0;
  private bursts: BurstRing[] = [];

  // Animated elements inside scenes
  private steamGfx = new Graphics();
  private cloudsGfx = new Graphics();
  private starsGfx = new Graphics();
  private dynamicGlowGfx = new Graphics();

  constructor() {
    this.root.addChild(
      this.skyLayer,
      this.farLayer,
      this.midLayer,
      this.nearLayer,
      this.plantsLayer,
      this.glowLayer,
      this.fxLayer,
    );
    this.farLayer.addChild(this.starsGfx, this.cloudsGfx);
    this.glowLayer.addChild(this.steamGfx, this.dynamicGlowGfx);
  }

  public resize(w: number, h: number) {
    if (this.width === w && this.height === h) return;
    this.width = Math.max(320, w);
    this.height = Math.max(240, h);
    this.currentThemeKey = '';
  }

  public setPointer(normX: number, normY: number) {
    this.targetNormX = Math.max(0, Math.min(1, normX));
    this.targetNormY = Math.max(0, Math.min(1, normY));
  }

  public setParallax(enabled: boolean, intensity: number) {
    this.parallaxEnabled = enabled;
    this.parallaxIntensity = intensity;
  }

  public spawnBurst(x: number, y: number, color: number) {
    const g = new Graphics();
    g.x = x;
    g.y = y;
    g.circle(0, 0, 14).stroke({ width: 3, color, alpha: 0.9 });
    this.fxLayer.addChild(g);
    this.bursts.push({ gfx: g, age: 0, maxAge: 34 });
  }

  public renderScene(theme: ThemeDef, timeOverride: string, habits: Habit[]) {
    const phase = resolveTimePhase(timeOverride);
    const key = `${theme.id}:${phase}:${this.width}x${this.height}`;
    if (key === this.currentThemeKey) return;
    this.currentThemeKey = key;

    const pal = getBlendedThemeColors(theme, phase);
    this.clearStaticLayers();

    if (
      theme.sceneType.startsWith('stationery_') ||
      theme.sceneType.startsWith('craft_') ||
      theme.sceneType.startsWith('minimal_')
    ) {
      this.drawStationeryBoard(theme, pal);
    } else {
      this.drawSkyAndCelestial(pal, phase);
      this.drawThemedArchitecture(theme, pal);
    }
    this.drawHabitPlants(habits, pal);
  }

  private drawStationeryBoard(theme: ThemeDef, pal: ThemePhaseColors) {
    const w = this.width;
    const h = this.height;

    // Clean full-bleed stationery base canvas
    const bg = new Graphics();
    bg.rect(0, 0, w, h).fill(pal.skyTop);
    this.skyLayer.addChild(bg);

    const pattern = new Graphics();
    const mid = new Graphics();

    switch (theme.sceneType) {
      case 'stationery_polka':
      case 'stationery_pennant': {
        const dotCol = theme.sceneType === 'stationery_polka' ? 0xa8700c : 0xc0a060;
        const step = 28;
        for (let y = 16; y < h; y += step) {
          for (let x = 16; x < w; x += step) {
            pattern.circle(x, y, 2.4).fill({ color: dotCol, alpha: 0.28 });
          }
        }
        if (theme.sceneType === 'stationery_pennant') {
          const colors = [0xff5c77, 0x38bdf8, 0xfacc15, 0x34d399, 0xa78bfa];
          for (let i = 0; i < 18; i++) {
            const px = (w / 18) * i;
            const pw = w / 18;
            pattern.poly([px, 0, px + pw, 0, px + pw * 0.5, 42]).fill(colors[i % colors.length]);
          }
        }
        break;
      }
      case 'stationery_bauhaus':
      case 'stationery_matcha':
      case 'stationery_muji': {
        const lineCol = theme.sceneType === 'stationery_matcha' ? 0x588157 : 0x222222;
        const step = 26;
        for (let x = 0; x < w; x += step) {
          pattern.moveTo(x, 0).lineTo(x, h).stroke({ width: 1, color: lineCol, alpha: 0.08 });
        }
        for (let y = 0; y < h; y += step) {
          pattern.moveTo(0, y).lineTo(w, y).stroke({ width: 1, color: lineCol, alpha: 0.08 });
        }
        if (theme.sceneType === 'stationery_bauhaus') {
          mid.circle(w * 0.90, h * 0.22, 62).fill({ color: 0x2563eb, alpha: 0.85 });
          mid.rect(w * 0.80, h * 0.14, 70, 70).fill({ color: 0xeab308, alpha: 0.85 });
          mid.poly([w * 0.85, h * 0.86, w * 0.94, h * 0.86, w * 0.895, h * 0.72]).fill({ color: 0xe11d48, alpha: 0.85 });
        }
        break;
      }
      case 'stationery_y2k': {
        const step = 34;
        for (let x = 0; x < w; x += step) {
          pattern.moveTo(x, 0).lineTo(x, h).stroke({ width: 1.5, color: 0x3b82f6, alpha: 0.16 });
        }
        for (let y = 0; y < h; y += step) {
          pattern.moveTo(0, y).lineTo(w, y).stroke({ width: 1.5, color: 0x3b82f6, alpha: 0.16 });
        }
        // Cute floating Y2K stars
        for (let i = 0; i < 14; i++) {
          const sx = ((i * 271 + 50) % 970) / 970 * w;
          const sy = ((i * 193 + 40) % 880) / 880 * h;
          mid.circle(sx, sy, 6).fill({ color: 0xfde047, alpha: 0.85 });
        }
        break;
      }
      case 'stationery_dark_forest': {
        // Warm pine shadows & glowing amber study lamp cone
        pattern.ellipse(w * 0.88, h * 0.25, 240, 240).fill({ color: 0xf0b429, alpha: 0.10 });
        pattern.ellipse(w * 0.88, h * 0.25, 110, 110).fill({ color: 0xf0b429, alpha: 0.16 });
        for (let i = 0; i < 45; i++) {
          const sx = ((i * 239 + 41) % 997) / 997 * w;
          const sy = ((i * 157 + 19) % 621) / 621 * (h * 0.65);
          this.starsGfx.circle(sx, sy, 1.5).fill({ color: 0xfef3c7, alpha: 0.55 });
        }
        break;
      }
      case 'stationery_coquette':
      case 'stationery_sakura':
      case 'stationery_blueberry':
      case 'stationery_lavender': {
        for (let i = 0; i < 6; i++) {
          const cx = w * (0.12 + i * 0.16);
          const cy = h * (0.18 + (i % 2) * 0.55);
          pattern.circle(cx, cy, 85).fill({ color: pal.farLayer, alpha: 0.35 });
        }
        break;
      }
      case 'stationery_corkboard':
      case 'craft_denim_cork':
      case 'craft_memory_cork':
      case 'craft_christmas_cork': {
        for (let i = 0; i < 160; i++) {
          const cx = ((i * 313 + 17) % 991) / 991 * w;
          const cy = ((i * 211 + 29) % 887) / 887 * h;
          pattern.circle(cx, cy, 1.8).fill({ color: 0x7f5539, alpha: 0.24 });
        }
        break;
      }
      case 'craft_pegboard_yellow': {
        const step = 34;
        for (let y = 24; y < h; y += step) {
          for (let x = 24; x < w; x += step) {
            pattern.circle(x, y, 3.6).fill({ color: 0x9a7b0a, alpha: 0.42 });
            pattern.circle(x - 0.5, y - 0.5, 3.0).fill({ color: 0x5c4704, alpha: 0.35 });
          }
        }
        break;
      }
      case 'minimal_crt_dark':
      case 'craft_gamer_neon': {
        for (let y = 0; y < h; y += 6) {
          pattern.moveTo(0, y).lineTo(w, y).stroke({ width: 1, color: pal.deskTrim, alpha: 0.06 });
        }
        pattern.circle(w * 0.5, h * 0.52, 220).fill({ color: pal.lampGlow, alpha: 0.09 });
        break;
      }
      case 'craft_vintage_mint': {
        for (let x = 0; x < w * 0.44; x += 28) {
          pattern.rect(x, 0, 14, h).fill({ color: 0xe9f0e6, alpha: 0.85 });
        }
        pattern.rect(w * 0.44, 0, w * 0.56, h).fill({ color: 0xc89b6e, alpha: 0.96 });
        break;
      }
      case 'craft_retro_70s': {
        pattern.circle(w * 0.84, h * 0.24, 150).fill({ color: 0xf4a261, alpha: 0.45 });
        pattern.circle(w * 0.84, h * 0.24, 100).fill({ color: 0xe76f51, alpha: 0.55 });
        pattern.circle(w * 0.84, h * 0.24, 52).fill({ color: 0x606c38, alpha: 0.6 });
        break;
      }
      case 'craft_gallery_wall': {
        for (let i = 0; i < 4; i++) {
          pattern.ellipse(w * (0.2 + i * 0.2), h * 0.06, 95, 40).fill({ color: 0xfff8e7, alpha: 0.35 });
        }
        break;
      }
      case 'craft_alpine_cabin':
      case 'craft_music_studio':
      case 'craft_boba_room':
      case 'craft_lotus_calm':
      case 'craft_new_year': {
        for (let i = 0; i < 36; i++) {
          const sx = ((i * 251 + 31) % 997) / 997 * w;
          const sy = ((i * 173 + 19) % 751) / 751 * h;
          pattern.circle(sx, sy, 2.2).fill({ color: pal.lampGlow, alpha: 0.38 });
        }
        break;
      }
      default:
        break;
    }

    // Subtle tactile bottom ledge for Roaming Taskbar Pet
    const near = new Graphics();
    near.rect(0, h - 10, w, 10).fill({ color: pal.deskTrim, alpha: 0.22 });
    for (const hs of theme.hotspots) {
      const hx = hs.nx * w;
      const hy = hs.ny * h;
      near.circle(hx, hy, hs.radius * 0.68).fill({ color: pal.lampGlow, alpha: 0.22 });
      near.circle(hx, hy, hs.radius * 0.45).fill({ color: 0xffffff, alpha: 0.92 });
      near.circle(hx, hy, hs.radius * 0.45).stroke({ width: 2, color: pal.deskTrim, alpha: 0.75 });
    }

    this.farLayer.addChild(pattern);
    this.midLayer.addChild(mid);
    this.nearLayer.addChild(near);
  }

  public updatePlantsOnly(theme: ThemeDef, timeOverride: string, habits: Habit[]) {
    const phase = resolveTimePhase(timeOverride);
    const pal = getBlendedThemeColors(theme, phase);
    this.drawHabitPlants(habits, pal);
  }

  private clearStaticLayers() {
    for (const c of [this.skyLayer, this.nearLayer, this.plantsLayer]) {
      const removed = c.removeChildren();
      for (const child of removed) child.destroy();
    }
    for (const child of [...this.farLayer.children]) {
      if (child !== this.starsGfx && child !== this.cloudsGfx) {
        this.farLayer.removeChild(child);
        child.destroy();
      }
    }
    for (const child of [...this.midLayer.children]) {
      this.midLayer.removeChild(child);
      child.destroy();
    }
    this.starsGfx.clear();
    this.cloudsGfx.clear();
  }

  private drawSkyAndCelestial(pal: ThemePhaseColors, phase: string) {
    const w = this.width;
    const h = this.height;
    const sky = new Graphics();
    // Smooth stepped gradient bands
    const bands = 14;
    for (let i = 0; i < bands; i++) {
      const t = i / (bands - 1);
      const col = this.lerpHex(pal.skyTop, pal.skyBottom, t);
      const y0 = Math.floor((h * i) / bands);
      const bh = Math.ceil(h / bands) + 2;
      sky.rect(0, y0, w, bh).fill(col);
    }
    this.skyLayer.addChild(sky);

    // Stars at night/dusk/midnight
    if (pal.isDark || phase === 'dusk' || phase === 'dawn') {
      for (let i = 0; i < 65; i++) {
        const sx = ((i * 239 + 41) % 997) / 997 * w;
        const sy = ((i * 157 + 19) % 521) / 521 * (h * 0.58);
        const r = i % 5 === 0 ? 2.2 : 1.3;
        this.starsGfx.circle(sx, sy, r).fill({ color: 0xffffff, alpha: 0.55 + (i % 3) * 0.15 });
      }
    }

    // Sun or Moon
    const orb = new Graphics();
    const ox = w * 0.80;
    const oy = h * 0.19;
    if (pal.isDark) {
      orb.circle(ox, oy, 54).fill({ color: 0xfff8dc, alpha: 0.12 });
      orb.circle(ox, oy, 32).fill({ color: 0xfff3b0, alpha: 0.92 });
      orb.circle(ox + 10, oy - 6, 26).fill(pal.skyTop);
    } else {
      orb.circle(ox, oy, 74).fill({ color: 0xffe8a3, alpha: 0.22 });
      orb.circle(ox, oy, 38).fill({ color: 0xfff3c4, alpha: 0.95 });
    }
    this.farLayer.addChild(orb);

    // Soft clouds
    for (let i = 0; i < 5; i++) {
      const cx = (w * (0.14 + i * 0.20));
      const cy = h * (0.14 + (i % 2) * 0.08);
      const alpha = pal.isDark ? 0.09 : 0.45;
      this.cloudsGfx.ellipse(cx, cy, 85, 24).fill({ color: 0xffffff, alpha });
      this.cloudsGfx.ellipse(cx - 32, cy + 6, 52, 18).fill({ color: 0xffffff, alpha });
      this.cloudsGfx.ellipse(cx + 35, cy + 8, 56, 19).fill({ color: 0xffffff, alpha });
    }
  }

  private drawThemedArchitecture(theme: ThemeDef, pal: ThemePhaseColors) {
    const w = this.width;
    const h = this.height;

    // Distant hills / skyline in farLayer
    const far = new Graphics();
    if (theme.sceneType === 'pixel_lofi' || theme.sceneType === 'ramen_bar' || theme.sceneType === 'tamagotchi') {
      // Cozy city silhouettes with tiny lit windows
      const count = 16;
      const bw = w / count;
      for (let i = 0; i < count; i++) {
        const bh = h * (0.22 + ((i * 37) % 19) * 0.014);
        const bx = i * bw - 10;
        const by = h * 0.72 - bh;
        far.rect(bx, by, bw + 12, bh + 60).fill(pal.farLayer);
        if (pal.isDark) {
          for (let wy = by + 16; wy < h * 0.66; wy += 24) {
            if ((i + Math.floor(wy)) % 3 !== 0) {
              far.rect(bx + 14, wy, 10, 12).fill({ color: pal.lampGlow, alpha: 0.45 });
            }
            if ((i + Math.floor(wy)) % 2 === 0) {
              far.rect(bx + bw * 0.55, wy, 10, 12).fill({ color: pal.windowGlow, alpha: 0.35 });
            }
          }
        }
      }
    } else if (theme.sceneType === 'space_station') {
      // Ringed pastel planet & nebula
      far.circle(w * 0.24, h * 0.28, 90).fill({ color: 0x38bdf8, alpha: 0.15 });
      far.circle(w * 0.24, h * 0.28, 62).fill({ color: 0x7dd3fc, alpha: 0.85 });
      far.ellipse(w * 0.24, h * 0.28, 125, 22).stroke({ width: 8, color: 0xfde68a, alpha: 0.65 });
    } else if (theme.sceneType === 'axolotl_reef') {
      // Underwater coral silhouettes & light shafts
      for (let i = 0; i < 4; i++) {
        const sx = w * (0.18 + i * 0.22);
        far.poly([sx - 40, 0, sx + 40, 0, sx + 120, h, sx - 10, h]).fill({ color: 0xa8f9ff, alpha: 0.06 });
      }
      for (let i = 0; i < 10; i++) {
        const cx = w * (0.05 + i * 0.10);
        const ch = 90 + (i % 3) * 55;
        far.roundRect(cx, h * 0.76 - ch, 36, ch + 40, 18).fill({ color: i % 2 === 0 ? 0xff7597 : 0x72efdd, alpha: 0.35 });
      }
    } else {
      // Rolling hills / foliage
      far.ellipse(w * 0.25, h * 0.72, w * 0.42, h * 0.20).fill(pal.farLayer);
      far.ellipse(w * 0.75, h * 0.74, w * 0.45, h * 0.22).fill(pal.farLayer);
      far.ellipse(w * 0.50, h * 0.76, w * 0.50, h * 0.16).fill(pal.midLayer);
    }
    this.farLayer.addChild(far);

    // Mid-layer themed features
    const mid = new Graphics();
    if (theme.sceneType === 'greenhouse') {
      // Conservatory glass arches
      for (let i = 0; i < 4; i++) {
        const ax = w * (0.14 + i * 0.24);
        mid.roundRect(ax - 110, h * 0.08, 220, h * 0.68, 110).stroke({ width: 6, color: 0xffffff, alpha: 0.32 });
      }
    } else if (theme.sceneType === 'ramen_bar') {
      // Hanging noren curtains & glowing lanterns
      for (let i = 0; i < 6; i++) {
        const nx = w * (0.08 + i * 0.16);
        mid.roundRect(nx, 0, w * 0.12, h * 0.11, 10).fill({ color: 0x3b1d3d, alpha: 0.85 });
      }
      for (const lx of [0.20, 0.84]) {
        mid.moveTo(w * lx, 0).lineTo(w * lx, h * 0.16).stroke({ width: 2, color: 0x221122 });
        mid.ellipse(w * lx, h * 0.22, 26, 36).fill(0xff5c8a);
        mid.ellipse(w * lx, h * 0.22, 16, 26).fill({ color: 0xffd166, alpha: 0.65 });
      }
    } else if (theme.sceneType === 'witch_library') {
      // Tall bookshelves on far edges & floating candles
      mid.rect(0, 0, w * 0.11, h * 0.78).fill(pal.midLayer);
      mid.rect(w * 0.89, 0, w * 0.11, h * 0.78).fill(pal.midLayer);
      for (let i = 0; i < 5; i++) {
        const cx = w * (0.20 + i * 0.15);
        const cy = h * (0.18 + (i % 2) * 0.08);
        mid.rect(cx - 4, cy, 8, 26).fill(0xfff3bf);
        mid.circle(cx, cy - 8, 16).fill({ color: 0xffd43b, alpha: 0.22 });
        mid.ellipse(cx, cy - 8, 4, 7).fill(0xffec99);
      }
    } else if (theme.sceneType === 'tamagotchi') {
      // Retro perspective synth grid on lower half
      for (let i = 0; i <= 12; i++) {
        const gx = (w * i) / 12;
        mid.moveTo(w * 0.5 + (gx - w * 0.5) * 0.35, h * 0.52).lineTo(gx, h * 0.82).stroke({ width: 1.5, color: 0x8be9fd, alpha: 0.32 });
      }
      for (let r = 0; r < 6; r++) {
        const gy = h * (0.55 + r * 0.045);
        mid.moveTo(0, gy).lineTo(w, gy).stroke({ width: 1.5, color: 0xff79c6, alpha: 0.28 });
      }
    } else if (theme.sceneType === 'cafe' || theme.sceneType === 'pixel_lofi' || theme.sceneType === 'bakery') {
      // Subtle window frame borders leaving huge clean center for widgets
      mid.rect(0, 0, w, 24).fill({ color: pal.deskTrim, alpha: 0.78 });
      mid.rect(0, 0, 26, h * 0.78).fill({ color: pal.deskTrim, alpha: 0.72 });
      mid.rect(w - 26, 0, 26, h * 0.78).fill({ color: pal.deskTrim, alpha: 0.72 });
      if (theme.sceneType === 'cafe') {
        // Cute hanging bell top-left
        mid.circle(w * 0.22, h * 0.22, 16).fill(0xffd166);
      }
    }
    this.midLayer.addChild(mid);

    // Foreground Desk / Pond / Onsen ledge (bottom 24% of viewport)
    const near = new Graphics();
    const deskY = h * 0.76;

    if (theme.sceneType === 'onsen') {
      // Wooden bamboo fence & steaming turquoise pool
      near.rect(0, deskY - 22, w, 28).fill(pal.deskTrim);
      near.rect(0, deskY, w, h - deskY).fill(pal.deskColor);
      // Floating yuzu oranges
      for (const [yx, yy] of [[0.69, 0.83], [0.74, 0.86], [0.27, 0.85]]) {
        near.circle(w * yx, h * yy, 14).fill(0xff9f1c);
        near.circle(w * yx + 3, h * yy - 10, 4).fill(0x52b788);
      }
    } else if (theme.sceneType === 'zen_garden') {
      // Stone rim & tranquil koi pond water
      near.rect(0, deskY - 14, w, 18).fill(pal.deskTrim);
      near.rect(0, deskY, w, h - deskY).fill(pal.deskColor);
      // Lily pads
      for (const [lx, ly] of [[0.22, 0.84], [0.76, 0.86], [0.81, 0.83]]) {
        near.ellipse(w * lx, h * ly, 28, 13).fill(0x74c69d);
      }
    } else {
      // Warm cozy wooden desk surface
      near.rect(0, deskY, w, h - deskY).fill(pal.deskColor);
      near.rect(0, deskY, w, 12).fill(pal.deskTrim);
      // Subtle wood grain lines
      near.moveTo(w * 0.08, deskY + 42).lineTo(w * 0.42, deskY + 42).stroke({ width: 2, color: pal.deskTrim, alpha: 0.28 });
      near.moveTo(w * 0.58, deskY + 66).lineTo(w * 0.90, deskY + 66).stroke({ width: 2, color: pal.deskTrim, alpha: 0.28 });
    }

    // Draw theme interactive props at hotspot coordinates
    for (const hs of theme.hotspots) {
      const hx = hs.nx * w;
      const hy = hs.ny * h;
      near.circle(hx, hy, hs.radius * 0.72).fill({ color: pal.lampGlow, alpha: 0.22 });
      near.circle(hx, hy, hs.radius * 0.48).fill({ color: 0xffffff, alpha: 0.88 });
      near.circle(hx, hy, hs.radius * 0.48).stroke({ width: 2.5, color: pal.deskTrim, alpha: 0.65 });
    }

    // Desk lamp warm cone at dusk/night
    if (pal.lampAlpha > 0.2) {
      near.poly([w * 0.86, deskY - 90, w * 0.72, h, w * 0.98, h]).fill({ color: pal.lampGlow, alpha: pal.lampAlpha * 0.28 });
      near.roundRect(w * 0.84, deskY - 110, 44, 28, 12).fill(pal.lampGlow);
      near.rect(w * 0.858, deskY - 82, 8, 82).fill(pal.deskTrim);
    }

    this.nearLayer.addChild(near);
  }

  private drawHabitPlants(habits: Habit[], pal: ThemePhaseColors) {
    const removed = this.plantsLayer.removeChildren();
    for (const ch of removed) ch.destroy();

    const w = this.width;
    const h = this.height;
    const baseY = h * 0.76;
    const slots = [w * 0.12, w * 0.20, w * 0.84];

    habits.slice(0, 3).forEach((habit, idx) => {
      const px = slots[idx] ?? w * (0.14 + idx * 0.08);
      const g = new Graphics();
      // Terracotta pot
      g.poly([px - 22, baseY - 38, px + 22, baseY - 38, px + 16, baseY, px - 16, baseY]).fill(0xe07a5f);
      g.roundRect(px - 25, baseY - 46, 50, 10, 4).fill(0xf2cc8f);

      // Growth stage driven by streak + today's completion
      const growth = Math.min(4, Math.floor(habit.current_streak / 2) + (habit.today_completed ? 1 : 0));
      const stemH = 18 + growth * 14;
      const leafCol = habit.today_completed ? 0x52b788 : 0x74c69d;

      g.moveTo(px, baseY - 46).lineTo(px, baseY - 46 - stemH).stroke({ width: 4, color: 0x40916c });

      for (let l = 0; l <= growth; l++) {
        const ly = baseY - 54 - l * 11;
        const dir = l % 2 === 0 ? 1 : -1;
        g.ellipse(px + dir * 13, ly, 12, 6).fill(leafCol);
      }

      if (growth >= 3 || habit.today_completed) {
        const flowerCol = parseInt(habit.color_hex.replace('#', ''), 16) || pal.lampGlow;
        const topY = baseY - 48 - stemH;
        g.circle(px, topY, 9).fill(flowerCol);
        g.circle(px, topY, 4).fill(0xfff3b0);
      }

      this.plantsLayer.addChild(g);
    });
  }

  public tick(dtFactor: number) {
    this.timeAccumulator += 0.02 * dtFactor;

    // Smooth 0.08 lerp parallax
    const lerp = 0.08;
    this.curNormX += (this.targetNormX - this.curNormX) * lerp;
    this.curNormY += (this.targetNormY - this.curNormY) * lerp;

    if (this.parallaxEnabled) {
      const dx = (this.curNormX - 0.5) * 26 * this.parallaxIntensity;
      const dy = (this.curNormY - 0.5) * 14 * this.parallaxIntensity;
      this.farLayer.x = -dx * 0.45;
      this.farLayer.y = -dy * 0.45;
      this.midLayer.x = -dx * 0.85;
      this.midLayer.y = -dy * 0.85;
      this.nearLayer.x = -dx * 1.25;
      this.nearLayer.y = -dy * 0.5;
      this.plantsLayer.x = -dx * 1.25;
      this.plantsLayer.y = -dy * 0.5;
    } else {
      this.farLayer.x = 0;
      this.farLayer.y = 0;
      this.midLayer.x = 0;
      this.midLayer.y = 0;
      this.nearLayer.x = 0;
      this.nearLayer.y = 0;
      this.plantsLayer.x = 0;
      this.plantsLayer.y = 0;
    }

    // Gentle clouds drift & twinkling stars
    this.cloudsGfx.x = Math.sin(this.timeAccumulator * 0.25) * 28;
    this.starsGfx.alpha = 0.72 + Math.sin(this.timeAccumulator * 1.4) * 0.24;

    // Rising gentle steam wisps over desk hotspots
    this.steamGfx.clear();
    const sx = this.width * 0.70;
    const sy = this.height * 0.72;
    for (let i = 0; i < 3; i++) {
      const p = (this.timeAccumulator * 0.9 + i * 0.33) % 1.0;
      const wx = sx + Math.sin(p * 6 + i) * 9;
      const wy = sy - p * 48;
      this.steamGfx.circle(wx, wy, 6 + p * 6).fill({ color: 0xffffff, alpha: (1 - p) * 0.22 });
    }

    // Update hotspot click burst rings
    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const b = this.bursts[i];
      b.age += dtFactor;
      const progress = b.age / b.maxAge;
      b.gfx.scale.set(1 + progress * 2.4);
      b.gfx.alpha = Math.max(0, 1 - progress);
      if (progress >= 1) {
        b.gfx.destroy();
        this.bursts.splice(i, 1);
      }
    }
  }

  private lerpHex(a: number, b: number, t: number): number {
    const ar = (a >> 16) & 0xff;
    const ag = (a >> 8) & 0xff;
    const ab = a & 0xff;
    const br = (b >> 16) & 0xff;
    const bg = (b >> 8) & 0xff;
    const bb = b & 0xff;
    const r = Math.round(ar + (br - ar) * t);
    const g = Math.round(ag + (bg - ag) * t);
    const bl = Math.round(ab + (bb - ab) * t);
    return (r << 16) | (g << 8) | bl;
  }
}

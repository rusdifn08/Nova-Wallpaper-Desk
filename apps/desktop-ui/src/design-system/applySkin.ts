import {
  commands,
  type AppSettings,
  type WidgetInstance,
  type WorkAreaBounds,
} from '../bindings';
import type { ThemeDef } from '../themes/themeCatalog';

export interface SafeBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Applies the active theme palette, skin pack, accessibility attributes, and
 * optional custom accent override hex onto `document.documentElement`.
 */
export function applySkinToDocument(
  themeDef: ThemeDef,
  settings: AppSettings | null,
  animationsEnabled = true,
): void {
  const root = document.documentElement;
  const chosenPalette =
    settings?.wallpaper.ui_palette && settings.wallpaper.ui_palette !== 'auto'
      ? settings.wallpaper.ui_palette
      : themeDef.uiPalette;
  const chosenSkin =
    settings?.wallpaper.ui_skin_pack && settings.wallpaper.ui_skin_pack !== 'auto'
      ? settings.wallpaper.ui_skin_pack
      : themeDef.skinPack ?? 'mochi-glass';

  root.setAttribute('data-ui-theme', chosenPalette);
  root.setAttribute('data-skin-pack', chosenSkin);
  root.setAttribute('data-animations', animationsEnabled ? 'true' : 'false');
  root.setAttribute(
    'data-high-contrast',
    settings?.accessibility.high_contrast_scrim ? 'true' : 'false',
  );
  root.setAttribute(
    'data-calm-mode',
    settings?.accessibility.calm_mode ? 'true' : 'false',
  );

  const accentHex = settings?.wallpaper.accent_override_hex;
  if (accentHex && accentHex.trim().length > 0) {
    root.style.setProperty('--accent-primary', accentHex);
  } else {
    root.style.removeProperty('--accent-primary');
  }
}

/**
 * Mirrors Rust's `compute_safe_canvas` so desktop widgets stay clear of OS icons.
 */
export function computeSafeBoundsJs(
  workArea: WorkAreaBounds | null,
  safeZone: string,
  marginPx: number,
): SafeBounds {
  const totalW = Math.max(320, workArea?.width ?? window.innerWidth ?? 1280);
  const totalH = Math.max(240, workArea?.height ?? window.innerHeight ?? 720);
  const clampedMargin = Math.min(Math.max(0, marginPx), totalW * 0.35);
  const edgePad = 16;

  if (safeZone === 'left') {
    return {
      x: clampedMargin + edgePad,
      y: edgePad,
      width: Math.max(240, totalW - clampedMargin - edgePad * 2),
      height: Math.max(200, totalH - edgePad * 2),
    };
  }
  if (safeZone === 'right') {
    return {
      x: edgePad,
      y: edgePad,
      width: Math.max(240, totalW - clampedMargin - edgePad * 2),
      height: Math.max(200, totalH - edgePad * 2),
    };
  }
  return {
    x: edgePad,
    y: edgePad,
    width: Math.max(240, totalW - edgePad * 2),
    height: Math.max(200, totalH - edgePad * 2),
  };
}

interface CuratedSlot {
  widgetType: string;
  nx: number;
  ny: number;
  w: number;
  h: number;
}

const STATIONERY_CURATED_SLOTS: CuratedSlot[] = [
  { widgetType: 'fokus_fm', nx: 0.02, ny: 0.03, w: 300, h: 170 },
  { widgetType: 'daily_progress', nx: 0.02, ny: 0.30, w: 300, h: 165 },
  { widgetType: 'calendar_agenda', nx: 0.02, ny: 0.56, w: 305, h: 270 },
  { widgetType: 'poster_quote', nx: 0.72, ny: 0.03, w: 280, h: 230 },
  { widgetType: 'todo', nx: 0.72, ny: 0.38, w: 295, h: 255 },
  { widgetType: 'habits', nx: 0.36, ny: 0.03, w: 280, h: 195 },
];

/**
 * When switching onto a Stationery theme (and `preserveLayout` is false), ensures
 * the core stationery widgets are positioned neatly inside the OS icon safe zone.
 */
export async function applyCuratedBoardLayout(
  themeDef: ThemeDef,
  widgets: WidgetInstance[],
  workArea: WorkAreaBounds | null,
  safeZone: string,
  marginPx: number,
  preserveLayout: boolean,
): Promise<void> {
  const isBoardTheme =
    themeDef.category === 'stationery' ||
    themeDef.category === 'cork_photo' ||
    themeDef.category === 'minimal_dark' ||
    themeDef.category === 'seasonal';
  if (preserveLayout || !isBoardTheme) {
    return;
  }

  const safe = computeSafeBoundsJs(workArea, safeZone, marginPx);
  const now = Math.floor(Date.now() / 1000);

  for (const slot of STATIONERY_CURATED_SLOTS) {
    const existing = widgets.find((w) => w.widget_type === slot.widgetType);
    const posX = Math.round(safe.x + slot.nx * Math.max(240, safe.width - slot.w));
    const posY = Math.round(safe.y + slot.ny * Math.max(200, safe.height - slot.h));
    if (existing && !existing.is_locked) {
      await commands.upsertWidgetInstance({
        ...existing,
        pos_x: posX,
        pos_y: posY,
        is_visible: true,
        updated_at: now,
      });
    }
  }
}

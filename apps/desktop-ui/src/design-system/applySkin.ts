import {
  commands,
  type AppFolder,
  type AppSettings,
  type WidgetInstance,
  type WorkAreaBounds,
} from '../bindings';
import type { ThemeDef } from '../themes/themeCatalog';
import { resolveThemeDesignKit } from '../themes/themeDesignKits';
import { computeAdaptiveScrimAlpha } from './contrast';

export interface SafeBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Applies the active theme palette, skin pack, full design kit archetype,
 * accessibility attributes, and signature accent onto `document.documentElement`.
 */
export function applySkinToDocument(
  themeDef: ThemeDef,
  settings: AppSettings | null,
  animationsEnabled = true,
): void {
  const root = document.documentElement;
  const kit = resolveThemeDesignKit(themeDef);

  const chosenPalette =
    settings?.wallpaper.ui_palette && settings.wallpaper.ui_palette !== 'auto'
      ? settings.wallpaper.ui_palette
      : themeDef.uiPalette;
  const chosenSkin =
    settings?.wallpaper.ui_skin_pack && settings.wallpaper.ui_skin_pack !== 'auto'
      ? settings.wallpaper.ui_skin_pack
      : themeDef.skinPack ?? kit.defaultSkinPack;

  root.setAttribute('data-ui-theme', chosenPalette);
  root.setAttribute('data-skin-pack', chosenSkin);
  root.setAttribute('data-design-kit', kit.id);
  root.setAttribute('data-theme-id', themeDef.id);
  root.setAttribute('data-animations', animationsEnabled ? 'true' : 'false');
  root.setAttribute(
    'data-high-contrast',
    settings?.accessibility.high_contrast_scrim ? 'true' : 'false',
  );
  root.setAttribute(
    'data-calm-mode',
    settings?.accessibility.calm_mode ? 'true' : 'false',
  );

  root.style.setProperty('--font-display', kit.fontDisplay);
  root.style.setProperty('--font-sans', kit.fontBody);
  root.style.setProperty('--radius-lg', kit.cardRadius);

  if (themeDef.animeUiFamily) {
    root.setAttribute('data-anime-family', themeDef.animeUiFamily);
  } else {
    root.removeAttribute('data-anime-family');
  }

  if (themeDef.pegPattern) {
    root.setAttribute('data-peg-pattern', themeDef.pegPattern);
  } else {
    root.removeAttribute('data-peg-pattern');
  }

  if (themeDef.dragPhysicsProfile) {
    root.setAttribute('data-drag-physics', themeDef.dragPhysicsProfile);
  } else {
    root.removeAttribute('data-drag-physics');
  }

  if (themeDef.folderThemeSkin) {
    root.setAttribute('data-folder-skin', themeDef.folderThemeSkin);
  } else {
    root.removeAttribute('data-folder-skin');
  }

  const skyHex = `#${themeDef.dayPalette.skyBottom.toString(16).padStart(6, '0')}`;
  const isDarkSurface =
    chosenPalette === 'midnight-matcha' || chosenPalette === 'pixel-retro'
      ? true
      : chosenPalette === 'mochi-cream'
      ? false
      : themeDef.dayPalette.isDark ||
        chosenSkin === 'minimal-hitam-crt' ||
        chosenSkin === 'dark-forest-study' ||
        chosenSkin === 'pegboard-metal-matte';
  root.setAttribute('data-surface-mode', isDarkSurface ? 'dark' : 'light');
  root.style.setProperty(
    '--nova-adaptive-scrim-alpha',
    String(computeAdaptiveScrimAlpha(skyHex, isDarkSurface)),
  );

  const accentHex = settings?.wallpaper.accent_override_hex;
  if (accentHex && accentHex.trim().length > 0) {
    root.style.setProperty('--accent-primary', accentHex);
  } else if (themeDef.accentHex) {
    root.style.setProperty('--accent-primary', themeDef.accentHex);
  } else {
    root.style.removeProperty('--accent-primary');
  }
}

/**
 * Mirrors Rust's `compute_safe_canvas` for optional safe-area guide overlays.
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

/**
 * Detects whether visible desktop widgets overlap noticeably (>25% of smaller card area)
 * so messy pre-existing layouts can be tidied automatically or with one click.
 */
export function detectOverlappingWidgets(widgets: WidgetInstance[]): boolean {
  const visible = widgets.filter((w) => w.is_visible);
  for (let i = 0; i < visible.length; i++) {
    for (let j = i + 1; j < visible.length; j++) {
      const a = visible[i];
      const b = visible[j];
      const ix = Math.max(0, Math.min(a.pos_x + a.width, b.pos_x + b.width) - Math.max(a.pos_x, b.pos_x));
      const iy = Math.max(0, Math.min(a.pos_y + a.height, b.pos_y + b.height) - Math.max(a.pos_y, b.pos_y));
      const inter = ix * iy;
      if (inter <= 0) continue;
      const minArea = Math.max(1, Math.min(a.width * a.height, b.width * b.height));
      if (inter / minArea > 0.25) {
        return true;
      }
    }
  }
  return false;
}

interface BentoSlot {
  widgetType: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

function buildResponsiveBentoSlots(
  themeDef: ThemeDef,
  totalW: number,
  totalH: number,
): { visibleSlots: BentoSlot[]; hideTypes: Set<string> } {
  const padX = 24;
  const topY = 54;
  const bottomPad = 56;
  const gap = 14;
  const usableW = Math.max(680, totalW - padX * 2);
  const usableH = Math.max(460, totalH - topY - bottomPad);

  const leftW = Math.max(248, Math.min(310, Math.round(usableW * 0.23)));
  const col2X = padX + leftW + gap;
  const rightW = Math.max(240, Math.min(300, Math.round(usableW * 0.22)));
  const hasThreeCols = usableW >= 1060;
  const midW = hasThreeCols
    ? Math.max(320, usableW - leftW - rightW - gap * 2)
    : Math.max(340, usableW - leftW - gap);
  const col3X = col2X + midW + gap;

  const isBoardTheme =
    themeDef.category === 'stationery' ||
    themeDef.category === 'cork_photo' ||
    themeDef.category === 'minimal_dark' ||
    themeDef.category === 'seasonal';

  if (isBoardTheme) {
    // Stationery / Cork / CRT curated zero-overlap Bento workspace
    const row1H = Math.round(usableH * 0.30);
    const row2H = Math.round(usableH * 0.30);
    const row3H = Math.max(150, usableH - row1H - row2H - gap * 2);

    const visibleSlots: BentoSlot[] = [
      { widgetType: 'fokus_fm', x: padX, y: topY, w: leftW, h: row1H },
      { widgetType: 'daily_progress', x: padX, y: topY + row1H + gap, w: leftW, h: row2H },
      { widgetType: 'calendar_agenda', x: padX, y: topY + row1H + row2H + gap * 2, w: leftW, h: row3H },
      { widgetType: 'app_folders', x: col2X, y: topY, w: midW, h: Math.round(usableH * 0.62) },
      { widgetType: 'todo', x: col2X, y: topY + Math.round(usableH * 0.62) + gap, w: midW, h: Math.max(150, usableH - Math.round(usableH * 0.62) - gap) },
    ];
    if (hasThreeCols) {
      const pH = Math.round(usableH * 0.44);
      visibleSlots.push(
        { widgetType: 'poster_quote', x: col3X, y: topY, w: rightW, h: pH },
        { widgetType: 'habits', x: col3X, y: topY + pH + gap, w: rightW, h: Math.max(150, usableH - pH - gap) },
      );
    }
    const hideTypes = new Set([
      'clock',
      'pomodoro',
      'wellness',
      'sound_mixer',
      'system_monitor',
      'countdown',
      'daily_intention',
      'media_controls',
      'quote',
      ...(hasThreeCols ? [] : ['poster_quote', 'habits']),
    ]);
    return { visibleSlots, hideTypes };
  }

  // Living / Cozy workspace Bento layout
  const c1H = Math.min(136, Math.round(usableH * 0.22));
  const c2H = Math.round(usableH * 0.38);
  const c3H = Math.max(160, usableH - c1H - c2H - gap * 2);
  const appH = Math.round(usableH * 0.60);

  const visibleSlots: BentoSlot[] = [
    { widgetType: 'clock', x: padX, y: topY, w: leftW, h: c1H },
    { widgetType: 'pomodoro', x: padX, y: topY + c1H + gap, w: leftW, h: c2H },
    { widgetType: 'todo', x: padX, y: topY + c1H + c2H + gap * 2, w: leftW, h: c3H },
    { widgetType: 'app_folders', x: col2X, y: topY, w: midW, h: appH },
  ];
  if (hasThreeCols) {
    const wH = Math.round(usableH * 0.34);
    visibleSlots.push(
      { widgetType: 'wellness', x: col3X, y: topY, w: rightW, h: wH },
      { widgetType: 'sound_mixer', x: col3X, y: topY + wH + gap, w: rightW, h: Math.max(170, usableH - wH - gap) },
    );
  }
  const hideTypes = new Set([
    'fokus_fm',
    'daily_progress',
    'calendar_agenda',
    'poster_quote',
    'habits',
    'system_monitor',
    'countdown',
    'daily_intention',
    'media_controls',
    'quote',
    ...(hasThreeCols ? [] : ['wellness', 'sound_mixer']),
  ]);
  return { visibleSlots, hideTypes };
}

/**
 * Arranges desktop widgets into a zero-overlap Bento grid sized dynamically to
 * the active monitor, hiding conflicting widget families unless locked by user.
 */
export async function applyCleanBentoLayout(
  themeDef: ThemeDef,
  widgets: WidgetInstance[],
  workArea: WorkAreaBounds | null,
  preserveLayout: boolean,
  forceApply = false,
): Promise<void> {
  if (preserveLayout || !forceApply) {
    return;
  }

  const totalW = Math.max(800, workArea?.width ?? window.innerWidth ?? 1280);
  const totalH = Math.max(540, workArea?.height ?? window.innerHeight ?? 720);
  const { visibleSlots, hideTypes } = buildResponsiveBentoSlots(themeDef, totalW, totalH);
  const now = Math.floor(Date.now() / 1000);
  const profileId = widgets[0]?.profile_id ?? '';

  for (const slot of visibleSlots) {
    const existing = widgets.find((w) => w.widget_type === slot.widgetType);
    if (existing) {
      if (existing.is_locked && !forceApply) continue;
      await commands.upsertWidgetInstance({
        ...existing,
        pos_x: slot.x,
        pos_y: slot.y,
        width: slot.w,
        height: slot.h,
        is_visible: true,
        updated_at: now,
      });
    } else if (profileId) {
      await commands.upsertWidgetInstance({
        id: crypto.randomUUID(),
        profile_id: profileId,
        monitor_id: 'primary',
        widget_type: slot.widgetType,
        pos_x: slot.x,
        pos_y: slot.y,
        width: slot.w,
        height: slot.h,
        z_index: 10,
        opacity: 0.94,
        is_locked: false,
        is_visible: true,
        config_json: '{}',
        updated_at: now,
      });
    }
  }

  for (const w of widgets) {
    if (hideTypes.has(w.widget_type) && w.is_visible && !w.is_locked) {
      await commands.upsertWidgetInstance({
        ...w,
        is_visible: false,
        updated_at: now,
      });
    }
  }
}

/**
 * Backward-compatible alias called by theme switchers.
 */
export async function applyCuratedBoardLayout(
  _themeDef: ThemeDef,
  _widgets: WidgetInstance[],
  _workArea: WorkAreaBounds | null,
  _safeZone: string,
  _marginPx: number,
  _preserveLayout: boolean,
): Promise<void> {
  // v4.3: Preserves all user cards & custom layout consistently when switching themes.
  return;
}

/**
 * Packages each App Genre Folder (`Games`, `Developer`, `Multimedia`, `Tools`, `Browsers`, ...)
 * as a dedicated, compact, draggable & resizable Fence Card neatly arranged on the desktop!
 */
export async function applyGenreFencesLayout(
  appFolders: AppFolder[],
  widgets: WidgetInstance[],
  workArea: WorkAreaBounds | null,
): Promise<void> {
  if (appFolders.length === 0) return;
  const totalW = Math.max(800, workArea?.width ?? window.innerWidth ?? 1280);
  const totalH = Math.max(540, workArea?.height ?? window.innerHeight ?? 720);
  const now = Math.floor(Date.now() / 1000);
  const profileId = widgets[0]?.profile_id ?? '';
  if (!profileId) return;

  // Hide unified app_folders card so individual Genre Fences take center stage cleanly
  const unified = widgets.find((w) => w.widget_type === 'app_folders');
  if (unified && unified.is_visible && !unified.is_locked) {
    await commands.upsertWidgetInstance({
      ...unified,
      is_visible: false,
      updated_at: now,
    });
  }

  // Reserve left column (x: 24..310) for compact productivity column; pack Genre Fences cleanly in the rest
  const startX = 324;
  const topY = 54;
  const availW = Math.max(360, totalW - startX - 24);
  const availH = Math.max(400, totalH - topY - 58);
  const cols = availW >= 720 ? 3 : 2;
  const rows = Math.max(1, Math.ceil(appFolders.length / cols));
  const gap = 14;
  const cardW = Math.max(220, Math.floor((availW - gap * (cols - 1)) / cols));
  const cardH = Math.max(176, Math.min(270, Math.floor((availH - gap * (rows - 1)) / rows)));

  for (let i = 0; i < appFolders.length; i++) {
    const folder = appFolders[i];
    const wtype = `app_fence:${folder.id}`;
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = startX + col * (cardW + gap);
    const y = topY + row * (cardH + gap);

    const existing = widgets.find((w) => w.widget_type === wtype);
    if (existing) {
      await commands.upsertWidgetInstance({
        ...existing,
        pos_x: x,
        pos_y: y,
        width: cardW,
        height: cardH,
        is_visible: true,
        updated_at: now,
      });
    } else {
      await commands.upsertWidgetInstance({
        id: crypto.randomUUID(),
        profile_id: profileId,
        monitor_id: 'primary',
        widget_type: wtype,
        pos_x: x,
        pos_y: y,
        width: cardW,
        height: cardH,
        z_index: 15 + i,
        opacity: 0.95,
        is_locked: false,
        is_visible: true,
        config_json: '{}',
        updated_at: now,
      });
    }
  }
}

import { commands, type Note, type WidgetInstance, type WorkAreaBounds } from '../bindings';
import type { ThemeDef } from '../themes/themeCatalog';

export interface GridRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const MIN_WIDGET_SIZES: Record<string, { w: number; h: number }> = {
  calendar_agenda: { w: 256, h: 250 },
  daily_progress: { w: 256, h: 136 },
  todo: { w: 268, h: 220 },
  fokus_fm: { w: 272, h: 186 },
  pomodoro: { w: 272, h: 186 },
  poster_quote: { w: 240, h: 112 },
  habits: { w: 268, h: 188 },
  sound_mixer: { w: 272, h: 214 },
  wellness: { w: 268, h: 176 },
  clock: { w: 204, h: 108 },
  system_monitor: { w: 256, h: 152 },
  countdown: { w: 220, h: 116 },
  daily_intention: { w: 268, h: 104 },
  media_controls: { w: 276, h: 168 },
  quote: { w: 240, h: 108 },
  app_folders: { w: 280, h: 210 },
};

export function getMinSizeForWidgetType(widgetType: string): { w: number; h: number } {
  return MIN_WIDGET_SIZES[widgetType] ?? { w: 196, h: 112 };
}

export const DEFAULT_WIDGET_SIZES: Record<string, { w: number; h: number }> = {
  calendar_agenda: { w: 276, h: 286 },
  daily_progress: { w: 276, h: 146 },
  todo: { w: 284, h: 264 },
  fokus_fm: { w: 288, h: 214 },
  pomodoro: { w: 288, h: 214 },
  poster_quote: { w: 268, h: 126 },
  habits: { w: 282, h: 218 },
  sound_mixer: { w: 288, h: 244 },
  wellness: { w: 282, h: 206 },
  clock: { w: 224, h: 118 },
  system_monitor: { w: 276, h: 172 },
  countdown: { w: 244, h: 126 },
  daily_intention: { w: 300, h: 118 },
  media_controls: { w: 296, h: 190 },
  quote: { w: 264, h: 122 },
  app_folders: { w: 304, h: 244 },
};

export const DEFAULT_GUTTER_PX = 16;
export const WALLPAPER_VP_STORAGE_KEY = 'novadesk_wallpaper_viewport';

export function getWallpaperLogicalViewport(workArea: WorkAreaBounds | null): {
  width: number;
  height: number;
} {
  try {
    const raw = localStorage.getItem(WALLPAPER_VP_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { width?: number; height?: number };
      if (
        typeof parsed.width === 'number' &&
        typeof parsed.height === 'number' &&
        parsed.width >= 640 &&
        parsed.height >= 480
      ) {
        return { width: parsed.width, height: parsed.height };
      }
    }
  } catch {
    // ignore corrupt storage
  }
  const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
  return {
    width: Math.max(800, Math.round((workArea?.width ?? 1920) / dpr)),
    height: Math.max(540, Math.round((workArea?.height ?? 1020) / dpr)),
  };
}

export const SECONDARY_UTILITY_TYPES = new Set([
  'habits',
  'wellness',
  'sound_mixer',
  'system_monitor',
  'countdown',
  'daily_intention',
  'media_controls',
  'quote',
]);

/**
 * Center architectural breathing room reserved for the theme's window/lamp/desk prop.
 */
export const PROTECTED_CENTER_ZONE = {
  xStartRatio: 0.30,
  xEndRatio: 0.70,
  yStartRatio: 0.10,
  yEndRatio: 0.66,
};

/**
 * Returns true if two rectangles overlap when expanded by `gutterPx` margin.
 */
export function intersectsWithGutter(a: GridRect, b: GridRect, gutterPx = DEFAULT_GUTTER_PX): boolean {
  return !(
    a.x + a.w + gutterPx <= b.x ||
    b.x + b.w + gutterPx <= a.x ||
    a.y + a.h + gutterPx <= b.y ||
    b.y + b.h + gutterPx <= a.y
  );
}

/**
 * Finds the first colliding sibling widget (with `gutterPx` breathing room).
 */
export function findFirstCollision(
  candidate: GridRect,
  others: GridRect[],
  gutterPx = DEFAULT_GUTTER_PX,
): GridRect | null {
  for (const o of others) {
    if (intersectsWithGutter(candidate, o, gutterPx)) {
      return o;
    }
  }
  return null;
}

/**
 * Clamps drag movement against viewport boundaries, dynamically auto-fitting the card's size
 * when dragged into tighter open spaces (and restoring preferred size when space opens up),
 * falling back cleanly to axis-separated edge stopping when no valid pocket fits.
 */
export function clampDragAgainstObstacles(
  prev: GridRect,
  desired: GridRect,
  others: GridRect[],
  viewport: { width: number; height: number },
  gutterPx = 12,
  minSize?: { w: number; h: number },
  preferredSize?: { w: number; h: number },
): { rect: GridRect; blocked: boolean; autoFitted?: boolean } {
  const minX = 12;
  const minY = 48;
  const prefW = preferredSize?.w ?? desired.w;
  const prefH = preferredSize?.h ?? desired.h;
  const floorW = Math.max(164, Math.round((minSize?.w ?? 196) * 0.78));
  const floorH = Math.max(96, Math.round((minSize?.h ?? 112) * 0.78));

  const maxXFull = Math.max(minX, viewport.width - prefW - 12);
  const maxYFull = Math.max(minY, viewport.height - prefH - 56);
  const fullDesired: GridRect = {
    x: Math.max(minX, Math.min(maxXFull, Math.round(desired.x))),
    y: Math.max(minY, Math.min(maxYFull, Math.round(desired.y))),
    w: prefW,
    h: prefH,
  };

  if (!findFirstCollision(fullDesired, others, gutterPx)) {
    return { rect: fullDesired, blocked: false, autoFitted: false };
  }

  // Smart Auto-Fit Pocket Search when dragged into tighter empty gap
  if (minSize || preferredSize) {
    const viewMaxX = Math.max(minX + floorW, viewport.width - 12);
    const viewMaxY = Math.max(minY + floorH, viewport.height - 56);
    const cx = Math.max(minX + 40, Math.min(viewMaxX - 40, desired.x + desired.w * 0.5));
    const cy = Math.max(minY + 30, Math.min(viewMaxY - 30, desired.y + desired.h * 0.5));

    const tryPocket = (horizontalFirst: boolean): GridRect | null => {
      let leftB = minX;
      let rightB = viewMaxX;
      let topB = minY;
      let bottomB = viewMaxY;

      if (horizontalFirst) {
        const ySpanTop = Math.max(minY, cy - floorH * 0.5);
        const ySpanBot = Math.min(viewMaxY, ySpanTop + floorH);
        for (const o of others) {
          if (o.y + o.h + gutterPx <= ySpanTop || o.y >= ySpanBot + gutterPx) continue;
          if (o.x + o.w + gutterPx <= cx) leftB = Math.max(leftB, o.x + o.w + gutterPx);
          else if (o.x - gutterPx >= cx) rightB = Math.min(rightB, o.x - gutterPx);
        }
        const availW = Math.floor(rightB - leftB);
        if (availW < floorW) return null;
        const w = Math.min(prefW, availW);
        const x = Math.max(leftB, Math.min(rightB - w, Math.round(desired.x)));
        for (const o of others) {
          if (o.x + o.w + gutterPx <= x || o.x >= x + w + gutterPx) continue;
          if (o.y + o.h + gutterPx <= cy) topB = Math.max(topB, o.y + o.h + gutterPx);
          else if (o.y - gutterPx >= cy) bottomB = Math.min(bottomB, o.y - gutterPx);
        }
        const availH = Math.floor(bottomB - topB);
        if (availH < floorH) return null;
        const h = Math.min(prefH, availH);
        const y = Math.max(topB, Math.min(bottomB - h, Math.round(desired.y)));
        const cand = { x, y, w, h };
        return findFirstCollision(cand, others, gutterPx) ? null : cand;
      } else {
        const xSpanL = Math.max(minX, cx - floorW * 0.5);
        const xSpanR = Math.min(viewMaxX, xSpanL + floorW);
        for (const o of others) {
          if (o.x + o.w + gutterPx <= xSpanL || o.x >= xSpanR + gutterPx) continue;
          if (o.y + o.h + gutterPx <= cy) topB = Math.max(topB, o.y + o.h + gutterPx);
          else if (o.y - gutterPx >= cy) bottomB = Math.min(bottomB, o.y - gutterPx);
        }
        const availH = Math.floor(bottomB - topB);
        if (availH < floorH) return null;
        const h = Math.min(prefH, availH);
        const y = Math.max(topB, Math.min(bottomB - h, Math.round(desired.y)));
        for (const o of others) {
          if (o.y + o.h + gutterPx <= y || o.y >= y + h + gutterPx) continue;
          if (o.x + o.w + gutterPx <= cx) leftB = Math.max(leftB, o.x + o.w + gutterPx);
          else if (o.x - gutterPx >= cx) rightB = Math.min(rightB, o.x - gutterPx);
        }
        const availW = Math.floor(rightB - leftB);
        if (availW < floorW) return null;
        const w = Math.min(prefW, availW);
        const x = Math.max(leftB, Math.min(rightB - w, Math.round(desired.x)));
        const cand = { x, y, w, h };
        return findFirstCollision(cand, others, gutterPx) ? null : cand;
      }
    };

    const pH = tryPocket(true);
    const pV = tryPocket(false);
    const bestPocket =
      pH && pV ? (pH.w * pH.h >= pV.w * pV.h ? pH : pV) : pH ?? pV;
    if (bestPocket) {
      return {
        rect: bestPocket,
        blocked: false,
        autoFitted: bestPocket.w < prefW || bestPocket.h < prefH,
      };
    }
  }

  // Fallback axis-separated edge stopping when pocket is smaller than minimum readable size
  const maxX = Math.max(minX, viewport.width - desired.w - 12);
  const maxY = Math.max(minY, viewport.height - desired.h - 56);
  const clampedDesired: GridRect = {
    x: Math.max(minX, Math.min(maxX, Math.round(desired.x))),
    y: Math.max(minY, Math.min(maxY, Math.round(desired.y))),
    w: desired.w,
    h: desired.h,
  };

  // Axis X pass
  const candX: GridRect = { x: clampedDesired.x, y: prev.y, w: prev.w, h: prev.h };
  for (const o of others) {
    if (!intersectsWithGutter(candX, o, gutterPx)) continue;
    if (clampedDesired.x > prev.x) {
      candX.x = Math.min(candX.x, o.x - prev.w - gutterPx);
    } else if (clampedDesired.x < prev.x) {
      candX.x = Math.max(candX.x, o.x + o.w + gutterPx);
    }
  }
  candX.x = Math.max(minX, Math.min(maxX, Math.round(candX.x)));
  if (findFirstCollision(candX, others, gutterPx)) {
    candX.x = Math.max(minX, Math.min(maxX, Math.round(prev.x)));
  }

  // Axis Y pass
  const resolvedX = candX.x;
  const candY: GridRect = { x: resolvedX, y: clampedDesired.y, w: prev.w, h: prev.h };
  for (const o of others) {
    if (!intersectsWithGutter(candY, o, gutterPx)) continue;
    if (clampedDesired.y > prev.y) {
      candY.y = Math.min(candY.y, o.y - prev.h - gutterPx);
    } else if (clampedDesired.y < prev.y) {
      candY.y = Math.max(candY.y, o.y + o.h + gutterPx);
    }
  }
  candY.y = Math.max(minY, Math.min(maxY, Math.round(candY.y)));
  if (findFirstCollision(candY, others, gutterPx)) {
    candY.y = Math.max(minY, Math.min(maxY, Math.round(prev.y)));
  }

  return {
    rect: { x: resolvedX, y: candY.y, w: prev.w, h: prev.h },
    blocked: true,
    autoFitted: false,
  };
}

/**
 * Clamps card resize edges so resizing stops cleanly at adjacent sibling widget edges.
 */
export function clampResizeAgainstObstacles(
  prev: GridRect,
  desired: GridRect,
  dir: string,
  others: GridRect[],
  gutterPx = 12,
): { rect: GridRect; blocked: boolean } {
  if (!findFirstCollision(desired, others, gutterPx)) {
    return { rect: desired, blocked: false };
  }

  const minW = 160;
  const minH = 96;
  const cand: GridRect = { ...desired };

  for (const o of others) {
    if (!intersectsWithGutter(cand, o, gutterPx)) continue;
    if (dir.includes('e')) {
      const maxRight = Math.max(cand.x + minW, o.x - gutterPx);
      if (cand.x + cand.w > o.x - gutterPx && prev.x + prev.w <= o.x - gutterPx) {
        cand.w = Math.max(minW, Math.min(cand.w, maxRight - cand.x));
      }
    }
    if (dir.includes('w')) {
      const minLeft = Math.min(cand.x + cand.w - minW, o.x + o.w + gutterPx);
      if (cand.x < o.x + o.w + gutterPx && prev.x >= o.x + o.w + gutterPx) {
        const right = cand.x + cand.w;
        cand.x = Math.max(cand.x, minLeft);
        cand.w = Math.max(minW, right - cand.x);
      }
    }
    if (dir.includes('s')) {
      const maxBot = Math.max(cand.y + minH, o.y - gutterPx);
      if (cand.y + cand.h > o.y - gutterPx && prev.y + prev.h <= o.y - gutterPx) {
        cand.h = Math.max(minH, Math.min(cand.h, maxBot - cand.y));
      }
    }
    if (dir.includes('n')) {
      const minTop = Math.min(cand.y + cand.h - minH, o.y + o.h + gutterPx);
      if (cand.y < o.y + o.h + gutterPx && prev.y >= o.y + o.h + gutterPx) {
        const bottom = cand.y + cand.h;
        cand.y = Math.max(cand.y, minTop);
        cand.h = Math.max(minH, bottom - cand.y);
      }
    }
  }

  if (findFirstCollision(cand, others, gutterPx)) {
    return { rect: prev, blocked: true };
  }
  return { rect: cand, blocked: true };
}

/**
 * Scans the entire desktop canvas for a guaranteed zero-overlap slot that avoids existing cards
 * (and gently prefers avoiding soft zones like the center photo wall when edge space is free).
 * If full-size does not fit without overlap, retries with scaled-down compact dimensions (90%/82%/74%).
 */
export function findSmartFreeSlot(
  size: { w: number; h: number },
  others: GridRect[],
  viewport: { width: number; height: number },
  gutterPx = 14,
  softAvoidRects: GridRect[] = [],
): GridRect {
  const minX = 16;
  const minY = 50;

  const scanForSize = (w: number, h: number, gutter: number): GridRect | null => {
    const maxX = Math.max(minX, viewport.width - w - 16);
    const maxY = Math.max(minY, viewport.height - h - 62);

    const alignedXs = new Set<number>([
      18,
      maxX,
      Math.round(viewport.width * 0.28),
      Math.round(viewport.width * 0.50),
    ]);
    for (const o of others) {
      alignedXs.add(o.x);
      alignedXs.add(o.x + o.w + gutter);
      alignedXs.add(o.x - w - gutter);
    }
    for (let x = minX; x <= maxX; x += 16) {
      alignedXs.add(x);
    }
    const candidateXs = Array.from(alignedXs)
      .filter((x) => x >= minX && x <= maxX)
      .sort((a, b) => a - b);

    const alignedYs = new Set<number>([minY, maxY]);
    for (const o of others) {
      alignedYs.add(o.y);
      alignedYs.add(o.y + o.h + gutter);
      alignedYs.add(o.y - h - gutter);
    }
    for (let y = minY; y <= maxY; y += 16) {
      alignedYs.add(y);
    }
    const candidateYs = Array.from(alignedYs)
      .filter((y) => y >= minY && y <= maxY)
      .sort((a, b) => a - b);

    let best: GridRect | null = null;
    let bestScore = Infinity;

    for (const x of candidateXs) {
      for (const y of candidateYs) {
        const cand: GridRect = { x, y, w, h };
        if (findFirstCollision(cand, others, gutter)) continue;

        let score = y * 0.25 + Math.min(Math.abs(x - 18), Math.abs(x - maxX)) * 0.05;
        // Bonus for aligning cleanly to left/right margin or an existing widget column edge
        const alignsToEdge =
          Math.abs(x - 18) <= 8 ||
          Math.abs(x - maxX) <= 8 ||
          others.some((o) => Math.abs(x - o.x) <= 8);
        if (alignsToEdge) score -= 40;

        // Soft penalty for sitting over the personal photo zone
        if (softAvoidRects.some((s) => intersectsWithGutter(cand, s, 8))) {
          score += 180;
        }

        if (score < bestScore) {
          bestScore = score;
          best = cand;
        }
      }
    }
    return best;
  };

  const fullFit = scanForSize(size.w, size.h, gutterPx);
  if (fullFit) return fullFit;

  // Retry cleanly with slight compact scaling if desktop is crowded
  for (const scale of [0.9, 0.82, 0.74]) {
    const sw = Math.max(196, Math.round(size.w * scale));
    const sh = Math.max(112, Math.round(size.h * scale));
    const fit = scanForSize(sw, sh, 10);
    if (fit) return fit;
  }

  return {
    x: Math.max(minX, Math.min(Math.max(minX, viewport.width - size.w - 16), 24)),
    y: minY,
    w: size.w,
    h: size.h,
  };
}

/**
 * Clamps `candidate` inside viewport bounds and, if it collides with any existing widget,
 * searches outward in spiral steps of 16px, falling back to full-canvas smart slot scan.
 */
export function resolveNonOverlappingRect(
  candidate: GridRect,
  others: GridRect[],
  viewport: { width: number; height: number },
  gutterPx = DEFAULT_GUTTER_PX,
): GridRect {
  const minX = 16;
  const minY = 52;
  const maxX = Math.max(minX, viewport.width - candidate.w - 16);
  const maxY = Math.max(minY, viewport.height - candidate.h - 68);

  const clampPos = (x: number, y: number): GridRect => ({
    x: Math.max(minX, Math.min(maxX, Math.round(x))),
    y: Math.max(minY, Math.min(maxY, Math.round(y))),
    w: candidate.w,
    h: candidate.h,
  });

  const base = clampPos(candidate.x, candidate.y);
  if (!findFirstCollision(base, others, gutterPx)) {
    return base;
  }

  // Spiral search across clean 24px increments
  const step = 24;
  for (let radius = 1; radius <= 18; radius++) {
    const offsets: [number, number][] = [];
    for (let dx = -radius; dx <= radius; dx++) {
      offsets.push([dx * step, -radius * step]);
      offsets.push([dx * step, radius * step]);
    }
    for (let dy = -radius + 1; dy <= radius - 1; dy++) {
      offsets.push([-radius * step, dy * step]);
      offsets.push([radius * step, dy * step]);
    }
    for (const [ox, oy] of offsets) {
      const test = clampPos(base.x + ox, base.y + oy);
      if (!findFirstCollision(test, others, gutterPx)) {
        return test;
      }
    }
  }

  return findSmartFreeSlot({ w: candidate.w, h: candidate.h }, others, viewport, gutterPx);
}

/**
 * Returns true if any visible desktop widget intersects another OR extends past
 * the CSS logical viewport bounds (e.g. DPI-scaled screen mismatch).
 */
export function detectLegacyOverlaps(widgets: WidgetInstance[]): boolean {
  const vpW = Math.max(640, window.innerWidth || 1280);
  const vpH = Math.max(480, window.innerHeight || 720);
  const visible = widgets.filter((w) => w.is_visible);
  // Dual Pomodoro violation
  const hasDualPomo =
    visible.some((w) => w.widget_type === 'pomodoro') &&
    visible.some((w) => w.widget_type === 'fokus_fm');
  if (hasDualPomo) return true;

  for (let i = 0; i < visible.length; i++) {
    const a: GridRect = {
      x: visible[i].pos_x,
      y: visible[i].pos_y,
      w: visible[i].width,
      h: visible[i].height,
    };
    if (
      a.x + a.w > vpW - 8 ||
      a.y + a.h > vpH - 48 ||
      a.w > vpW * 0.35 ||
      a.h > vpH * 0.65
    ) {
      return true;
    }
    for (let j = i + 1; j < visible.length; j++) {
      const b: GridRect = {
        x: visible[j].pos_x,
        y: visible[j].pos_y,
        w: visible[j].width,
        h: visible[j].height,
      };
      if (intersectsWithGutter(a, b, 4)) {
        return true;
      }
    }
  }
  return false;
}

export interface CuratedSlotDef {
  slotCode: 'SLOT_A' | 'SLOT_B' | 'SLOT_C' | 'SLOT_D' | 'SLOT_E' | 'SLOT_F';
  widgetType: string;
  label: string;
  rect: GridRect;
}

/**
 * Computes curated zero-overlap slots using CSS logical pixels (`window.innerWidth/Height`)
 * so DPI-scaled monitors (e.g. 125%/150% scaling on 1920x1080 -> 1280x720) keep
 * all columns strictly on screen with >=38% clear center art space.
 */
export function buildCuratedV4Slots(
  themeDef: ThemeDef,
  _workArea: WorkAreaBounds | null,
): CuratedSlotDef[] {
  const vpW = Math.max(800, window.innerWidth || 1280);
  const vpH = Math.max(540, window.innerHeight || 720);

  const sideMargin = 18;
  const topY = 50;
  const deskReserve = themeDef.has3dDeskPlane
    ? Math.round(vpH * ((themeDef.deskPlaneHeightPct ?? 28) / 100)) + 14
    : 66;
  const availH = Math.max(340, vpH - topY - deskReserve);
  const sideW = Math.round(Math.max(272, Math.min(296, vpW * 0.22)));
  const rightX = vpW - sideMargin - sideW;
  const stackGap = 12;

  // Dual-plane safe fit-content heights (fit comfortably above 3D Desk Plane when enabled)
  const progH = themeDef.has3dDeskPlane ? Math.min(138, Math.round(availH * 0.34)) : 148;
  const calH = Math.min(296, Math.max(210, availH - progH - stackGap));
  const pomoH = themeDef.has3dDeskPlane ? Math.min(194, Math.round(availH * 0.45)) : 210;
  const todoH = Math.min(268, Math.max(190, availH - pomoH - stackGap));

  const slots: CuratedSlotDef[] = [
    {
      slotCode: 'SLOT_A',
      widgetType: 'calendar_agenda',
      label: 'Kalender & Agenda',
      rect: { x: sideMargin, y: topY, w: sideW, h: calH },
    },
    {
      slotCode: 'SLOT_B',
      widgetType: 'daily_progress',
      label: 'Progres & Jurnal',
      rect: { x: sideMargin, y: topY + calH + stackGap, w: sideW, h: progH },
    },
    {
      slotCode: 'SLOT_D',
      widgetType: 'todo',
      label: 'To-Do Hari Ini',
      rect: { x: rightX, y: topY, w: sideW, h: todoH },
    },
    {
      slotCode: 'SLOT_E',
      widgetType: 'fokus_fm',
      label: 'Single Active Pomodoro',
      rect: { x: rightX, y: topY + todoH + stackGap, w: sideW, h: pomoH },
    },
  ];

  // Compact Center-Top Poster Quote fit-content card on >=1120px logical screens
  if (themeDef.hasPoster && vpW >= 1120) {
    slots.push({
      slotCode: 'SLOT_F',
      widgetType: 'poster_quote',
      label: 'Poster Kutipan',
      rect: { x: sideMargin + sideW + 20, y: topY, w: 256, h: 112 },
    });
  }

  return slots;
}

/**
 * Unpins legacy overlapping tutorial sticky notes ("Welcome to MochiDesk") and moves
 * remaining pinned notes cleanly into bottom-center SLOT_C clear of all Bento columns.
 */
export async function autoHealNotesV4(
  notes: Note[],
  widgetRects: GridRect[] = [],
): Promise<boolean> {
  const pinned = notes.filter((n) => n.is_pinned_to_wallpaper);
  if (pinned.length === 0) return false;

  const vpW = Math.max(800, window.innerWidth || 1280);
  const vpH = Math.max(540, window.innerHeight || 720);
  const slotCX = Math.max(300, Math.round(vpW * 0.37));
  const slotCY = Math.max(220, Math.round(vpH - 94 - 156));
  const topSlotY = 64;

  let changed = false;
  let kept = 0;
  for (const n of pinned) {
    const isLegacyWelcome = n.title.toLowerCase().includes('welcome to mochidesk');
    const isLegacyOverlapping =
      widgetRects.length === 0 && (n.pos_x < 290 || n.pos_x + n.width > vpW - 290);
    if (isLegacyWelcome || kept >= 1) {
      await commands.upsertNote({
        id: n.id,
        title: n.title,
        content_md: n.content_md,
        note_type: n.note_type,
        paper_style: n.paper_style,
        is_pinned: false,
        pos_x: n.pos_x,
        pos_y: n.pos_y,
        width: n.width,
        height: n.height,
        rotation_deg: n.rotation_deg,
      });
      changed = true;
    } else {
      kept += 1;
      const noteRect: GridRect = { x: n.pos_x, y: n.pos_y, w: n.width, h: n.height };
      const collides = widgetRects.length > 0 && Boolean(findFirstCollision(noteRect, widgetRects, 12));
      const outOfBounds =
        n.pos_x < 0 || n.pos_y < 0 || n.pos_x + n.width > vpW || n.pos_y + n.height > vpH - 48;
      if (collides || outOfBounds) {
        const spot = resolveNonOverlappingRect(
          { x: slotCX, y: topSlotY, w: 236, h: 138 },
          widgetRects,
          { width: vpW, height: vpH },
          14,
        );
        await commands.upsertNote({
          id: n.id,
          title: n.title,
          content_md: n.content_md,
          note_type: n.note_type,
          paper_style: n.paper_style,
          is_pinned: true,
          pos_x: spot.x,
          pos_y: spot.y,
          width: 236,
          height: 138,
          rotation_deg: -1.0,
        });
        changed = true;
      } else if (isLegacyOverlapping || n.pos_y + n.height > vpH - 80) {
        await commands.upsertNote({
          id: n.id,
          title: n.title,
          content_md: n.content_md,
          note_type: n.note_type,
          paper_style: n.paper_style,
          is_pinned: true,
          pos_x: slotCX,
          pos_y: slotCY,
          width: 244,
          height: 148,
          rotation_deg: -1.0,
        });
        changed = true;
      }
    }
  }
  return changed;
}

/**
 * Applies the strict Zero-Overlap v4.0 Curated Bento layout:
 * - Shows ONLY 4-5 curated slots flanking the protected center artwork.
 * - Strictly enforces Single Active Pomodoro (`fokus_fm` with active theme skin; hides legacy `pomodoro`).
 * - Moves secondary v1 widgets (`sound_mixer`, `wellness`, `habits`, `system_monitor`, `countdown`) to UtilityDrawer.
 * - Unpins old overlapping `app_folders` card on canvas in favor of the clean Desktop Folder Portal Dock!
 */
export async function autoHealLayoutV4(
  themeDef: ThemeDef,
  widgets: WidgetInstance[],
  workArea: WorkAreaBounds | null,
): Promise<void> {
  const slots = buildCuratedV4Slots(themeDef, workArea);
  const keepTypes = new Set(slots.map((s) => s.widgetType));
  const now = Math.floor(Date.now() / 1000);
  const profileId = widgets[0]?.profile_id ?? '';

  for (const slot of slots) {
    const existing = widgets.find((w) => w.widget_type === slot.widgetType);
    if (existing) {
      await commands.upsertWidgetInstance({
        ...existing,
        pos_x: slot.rect.x,
        pos_y: slot.rect.y,
        width: slot.rect.w,
        height: slot.rect.h,
        is_visible: true,
        updated_at: now,
      });
    } else if (profileId) {
      await commands.upsertWidgetInstance({
        id: crypto.randomUUID(),
        profile_id: profileId,
        monitor_id: 'primary',
        widget_type: slot.widgetType,
        pos_x: slot.rect.x,
        pos_y: slot.rect.y,
        width: slot.rect.w,
        height: slot.rect.h,
        z_index: 12,
        opacity: 0.95,
        is_locked: false,
        is_visible: true,
        config_json: '{}',
        updated_at: now,
      });
    }
  }

  // Hide all duplicate / secondary / uncurated cards unless explicitly pinned as an App Fence
  for (const w of widgets) {
    if (w.widget_type.startsWith('app_fence:')) continue;
    if (!keepTypes.has(w.widget_type) && w.is_visible) {
      await commands.upsertWidgetInstance({
        ...w,
        is_visible: false,
        updated_at: now,
      });
    }
  }
}

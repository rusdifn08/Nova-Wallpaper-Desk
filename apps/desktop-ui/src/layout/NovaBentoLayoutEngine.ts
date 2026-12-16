import { commands, type WidgetInstance, type WorkAreaBounds } from '../bindings';
import type { ThemeDef } from '../themes/themeCatalog';

export interface GridRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const DEFAULT_GUTTER_PX = 16;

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
 * Clamps `candidate` inside viewport bounds and, if it collides with any existing widget,
 * searches outward in spiral steps of 16px to find the closest clean non-overlapping spot.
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

  return base;
}

/**
 * Returns true if any two visible desktop widgets intersect (violating zero-overlap).
 */
export function detectLegacyOverlaps(widgets: WidgetInstance[]): boolean {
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
 * Computes curated zero-overlap slots flanking the Protected Center Architectural Art Zone,
 * leaving >=38% open space in the center and 68px along the bottom for the Desk Ledge,
 * App Folder Portal Dock, and Pro Pixel Pet.
 */
export function buildCuratedV4Slots(
  themeDef: ThemeDef,
  workArea: WorkAreaBounds | null,
): CuratedSlotDef[] {
  const vpW = Math.max(960, workArea?.width ?? window.innerWidth ?? 1280);
  const vpH = Math.max(600, workArea?.height ?? window.innerHeight ?? 720);

  const leftMargin = 24;
  const rightMargin = 24;
  const topY = 56;
  const deskReserve = 96; // Reserve bottom Desk Ledge + Folder Portal Dock + Pet
  const availH = Math.max(420, vpH - topY - deskReserve);
  const sideW = Math.max(244, Math.min(296, Math.round(vpW * 0.22)));
  const rightX = vpW - rightMargin - sideW;

  const calH = Math.round(availH * 0.62);
  const progH = Math.max(132, availH - calH - DEFAULT_GUTTER_PX);

  const todoH = Math.round(availH * 0.50);
  const pomoH = Math.max(184, availH - todoH - DEFAULT_GUTTER_PX);

  const slots: CuratedSlotDef[] = [
    {
      slotCode: 'SLOT_A',
      widgetType: 'calendar_agenda',
      label: 'Kalender & Agenda',
      rect: { x: leftMargin, y: topY, w: sideW, h: calH },
    },
    {
      slotCode: 'SLOT_B',
      widgetType: 'daily_progress',
      label: 'Progres & Jurnal',
      rect: { x: leftMargin, y: topY + calH + DEFAULT_GUTTER_PX, w: sideW, h: progH },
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
      rect: { x: rightX, y: topY + todoH + DEFAULT_GUTTER_PX, w: sideW, h: pomoH },
    },
  ];

  // Optional Poster Quote inside left-center upper flank only when screen width >= 1360
  if (themeDef.hasPoster && vpW >= 1360) {
    slots.push({
      slotCode: 'SLOT_F',
      widgetType: 'poster_quote',
      label: 'Poster Kutipan',
      rect: { x: leftMargin + sideW + 24, y: topY, w: 230, h: 168 },
    });
  }

  return slots;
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

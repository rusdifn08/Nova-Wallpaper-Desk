import { commands, type Note, type WidgetInstance, type WorkAreaBounds } from '../bindings';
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
    if (a.x + a.w > vpW - 6 || a.y + a.h > vpH - 48) {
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

  const leftMargin = 20;
  const rightMargin = 20;
  const topY = 54;
  const deskReserve = 94; // Reserve bottom Desk Ledge + Folder Portal Dock + Pro Pet
  const availH = Math.max(380, vpH - topY - deskReserve);
  const sideW = Math.max(248, Math.min(300, Math.round(vpW * 0.22)));
  const rightX = vpW - rightMargin - sideW;

  const calH = Math.round(availH * 0.61);
  const progH = Math.max(128, availH - calH - DEFAULT_GUTTER_PX);

  const todoH = Math.round(availH * 0.50);
  const pomoH = Math.max(172, availH - todoH - DEFAULT_GUTTER_PX);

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

  // Optional Poster Quote only on >=1440px logical wide screens
  if (themeDef.hasPoster && vpW >= 1440) {
    slots.push({
      slotCode: 'SLOT_F',
      widgetType: 'poster_quote',
      label: 'Poster Kutipan',
      rect: { x: leftMargin + sideW + 24, y: topY, w: 230, h: 160 },
    });
  }

  return slots;
}

/**
 * Unpins legacy overlapping tutorial sticky notes ("Welcome to MochiDesk") and moves
 * remaining pinned notes cleanly into bottom-center SLOT_C clear of all Bento columns.
 */
export async function autoHealNotesV4(notes: Note[]): Promise<boolean> {
  const pinned = notes.filter((n) => n.is_pinned_to_wallpaper);
  if (pinned.length === 0) return false;

  const vpW = Math.max(800, window.innerWidth || 1280);
  const vpH = Math.max(540, window.innerHeight || 720);
  const slotCX = Math.max(300, Math.round(vpW * 0.37));
  const slotCY = Math.max(220, Math.round(vpH - 94 - 156));

  let changed = false;
  let kept = 0;
  for (const n of pinned) {
    const isLegacyWelcome = n.title.toLowerCase().includes('welcome to mochidesk');
    const isLegacyOverlapping = n.pos_x < 290 || n.pos_x + n.width > vpW - 290;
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
      if (isLegacyOverlapping || n.pos_y + n.height > vpH - 80) {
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

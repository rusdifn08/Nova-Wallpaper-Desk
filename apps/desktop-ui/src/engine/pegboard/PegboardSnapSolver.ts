import { findFirstCollision, type GridRect } from '../../layout/NovaBentoLayoutEngine';

export interface PegSnapResult {
  x: number;
  y: number;
  colIndex: number;
  rowIndex: number;
  holePoints: { x: number; y: number }[];
}

const ORIGIN_X = 16;
const ORIGIN_Y = 48;

/**
 * Computes exact magnetic peg-hole coordinates for both `dot_grid` (24x24px)
 * and staggered IKEA Skadis (`skadis_staggered`, 32x48px) pegboards, resolving
 * collisions cleanly via spiral outward search to nearest unoccupied peg hole.
 */
export function snapToPegboard(
  x: number,
  y: number,
  w: number,
  h: number,
  pattern: 'dot_grid' | 'skadis_staggered',
  stepX: number,
  stepY: number,
  others: GridRect[],
  viewport: { width: number; height: number; wallBottomY: number },
): PegSnapResult {
  const sx = Math.max(12, stepX || (pattern === 'skadis_staggered' ? 32 : 24));
  const sy = Math.max(12, stepY || (pattern === 'skadis_staggered' ? 48 : 24));

  const minX = ORIGIN_X;
  const minY = ORIGIN_Y;
  const maxX = Math.max(minX, viewport.width - w - 16);
  const maxY = Math.max(minY, viewport.wallBottomY - h - 10);

  const projectAt = (row: number, col: number): { px: number; py: number } => {
    const staggerOffset = pattern === 'skadis_staggered' && Math.abs(row % 2) === 1 ? sx * 0.5 : 0;
    const rawX = ORIGIN_X + col * sx + staggerOffset;
    const rawY = ORIGIN_Y + row * sy;
    return {
      px: Math.max(minX, Math.min(maxX, Math.round(rawX))),
      py: Math.max(minY, Math.min(maxY, Math.round(rawY))),
    };
  };

  const baseRow = Math.max(0, Math.round((y - ORIGIN_Y) / sy));
  const baseStagger = pattern === 'skadis_staggered' && Math.abs(baseRow % 2) === 1 ? sx * 0.5 : 0;
  const baseCol = Math.max(0, Math.round((x - ORIGIN_X - baseStagger) / sx));

  let chosenRow = baseRow;
  let chosenCol = baseCol;
  let chosenPos = projectAt(baseRow, baseCol);

  if (findFirstCollision({ x: chosenPos.px, y: chosenPos.py, w, h }, others, 10)) {
    // Outward Manhattan spiral search across nearest peg holes
    outer: for (let radius = 1; radius <= 12; radius++) {
      for (let dr = -radius; dr <= radius; dr++) {
        for (let dc = -radius; dc <= radius; dc++) {
          if (Math.abs(dr) !== radius && Math.abs(dc) !== radius) continue;
          const r = Math.max(0, baseRow + dr);
          const c = Math.max(0, baseCol + dc);
          const pos = projectAt(r, c);
          if (!findFirstCollision({ x: pos.px, y: pos.py, w, h }, others, 10)) {
            chosenRow = r;
            chosenCol = c;
            chosenPos = pos;
            break outer;
          }
        }
      }
    }
  }

  // Two hook attachment holes near top-left & top-right thirds of the pegged card
  const hookLeftX = Math.round(chosenPos.px + Math.min(44, w * 0.24));
  const hookRightX = Math.round(chosenPos.px + Math.max(w - 44, w * 0.76));
  const hookY = Math.round(chosenPos.py + 8);

  return {
    x: chosenPos.px,
    y: chosenPos.py,
    colIndex: chosenCol,
    rowIndex: chosenRow,
    holePoints: [
      { x: hookLeftX, y: hookY },
      { x: hookRightX, y: hookY },
    ],
  };
}

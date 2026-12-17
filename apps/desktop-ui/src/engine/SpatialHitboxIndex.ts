/**
 * O(1) 64x64px Spatial Hash Grid for instant hitbox coordinate lookup over cards and props.
 */

export interface SpatialRect {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

const CELL_SIZE = 64;

export class SpatialHitboxIndex {
  private cells = new Map<number, SpatialRect[]>();

  public rebuild(rects: SpatialRect[]): void {
    this.cells.clear();
    for (const r of rects) {
      const minGx = Math.floor(r.x / CELL_SIZE);
      const maxGx = Math.floor((r.x + r.w) / CELL_SIZE);
      const minGy = Math.floor(r.y / CELL_SIZE);
      const maxGy = Math.floor((r.y + r.h) / CELL_SIZE);
      for (let gx = minGx; gx <= maxGx; gx++) {
        for (let gy = minGy; gy <= maxGy; gy++) {
          const key = (gx + 512) * 2048 + (gy + 512);
          let bucket = this.cells.get(key);
          if (!bucket) {
            bucket = [];
            this.cells.set(key, bucket);
          }
          bucket.push(r);
        }
      }
    }
  }

  public hitTest(px: number, py: number): string | null {
    const gx = Math.floor(px / CELL_SIZE);
    const gy = Math.floor(py / CELL_SIZE);
    const key = (gx + 512) * 2048 + (gy + 512);
    const bucket = this.cells.get(key);
    if (!bucket) return null;
    for (let i = bucket.length - 1; i >= 0; i--) {
      const r = bucket[i];
      if (px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h) {
        return r.id;
      }
    }
    return null;
  }
}

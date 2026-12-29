/**
 * Grid-Based BFS Pathfinding (Phase 1 — inspired by pixel-agents tile pathfinding)
 * Builds a 44x20 walkability grid respecting walls, doorways, Volkan's sliding door,
 * analyst desks, and dynamic PlacedFurniture from OfficeLayout.
 */

import type { OfficeLayout } from '../types';

export interface TilePoint {
  col: number;
  row: number;
}

export interface WorldWaypoint {
  x: number;
  y: number;
}

export interface DeskRect {
  col: number;
  row: number;
  w: number;
  h: number;
}

const FURNITURE_FOOTPRINTS: Record<string, { w: number; h: number; blocks: boolean }> = {
  potted_plant: { w: 1, h: 1, blocks: true },
  office_cabinet: { w: 2, h: 2, blocks: true },
  printer_fax: { w: 1, h: 1, blocks: true },
  velvet_sofa: { w: 3, h: 2, blocks: true },
  whiteboard: { w: 2, h: 1, blocks: false },
  server_rack: { w: 2, h: 2, blocks: true },
  coffee_bar: { w: 2, h: 2, blocks: true },
  water_cooler: { w: 1, h: 2, blocks: true },
  gold_safe: { w: 2, h: 2, blocks: true },
  news_radar: { w: 3, h: 1, blocks: false },
  arcade_kf84: { w: 2, h: 2, blocks: true },
  conference_table: { w: 4, h: 2, blocks: true },
  guest_armchair: { w: 1, h: 1, blocks: true },
  ticker_board: { w: 3, h: 1, blocks: false },
  desk_lamp: { w: 1, h: 1, blocks: false },
  rug_accent: { w: 2, h: 2, blocks: false },
};

export function getFurnitureFootprint(kind: string) {
  return FURNITURE_FOOTPRINTS[kind] || { w: 1, h: 1, blocks: true };
}

export class OfficePathfinder {
  public readonly cols: number;
  public readonly rows: number;
  private walkable: boolean[][];

  constructor(cols = 44, rows = 20) {
    this.cols = cols;
    this.rows = rows;
    this.walkable = this.createEmptyGrid(true);
  }

  private createEmptyGrid(val: boolean): boolean[][] {
    return Array.from({ length: this.rows }, () => Array<boolean>(this.cols).fill(val));
  }

  public rebuildGrid(layout: OfficeLayout, desks: DeskRect[] = []) {
    const grid = this.createEmptyGrid(true);

    // 1. Exterior walls & top back wall (rows 0..2) and outer side walls (col 0, col 43) and bottom edge (row 19)
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        if (r <= 2 || r >= this.rows - 1 || c === 0 || c >= this.cols - 1) {
          grid[r][c] = false;
        }
      }
    }

    // 2. Top vertical partition walls: col 13 (BIST/Volkan) and col 30 (Volkan/NASDAQ), rows 0..9
    for (let r = 0; r <= 9; r++) {
      grid[r][13] = false;
      grid[r][30] = false;
    }

    // 3. Horizontal middle wall (row 9) with doorway openings:
    // BIST door: cols 5..8, Volkan sliding door: cols 20..23, NASDAQ door: cols 35..38
    for (let c = 1; c < this.cols - 1; c++) {
      const isDoor =
        (c >= 5 && c <= 8) ||
        (c >= 20 && c <= 23) ||
        (c >= 35 && c <= 38);
      if (!isDoor) grid[9][c] = false;
    }

    // 4. Horizontal bottom room top wall (row 12) + bottom room back wall (row 13) with doorway openings:
    // Mola door: cols 5..7, Fon door: cols 16..18, Haber door: cols 26..28, Emtia door: cols 36..38
    for (let c = 1; c < this.cols - 1; c++) {
      const isDoor =
        (c >= 5 && c <= 7) ||
        (c >= 16 && c <= 18) ||
        (c >= 26 && c <= 28) ||
        (c >= 36 && c <= 38);
      if (!isDoor) {
        grid[12][c] = false;
        grid[13][c] = false;
      }
    }

    // 5. Bottom vertical partition walls: cols 12, 22, 32 (rows 12..19)
    for (let r = 12; r < this.rows; r++) {
      grid[r][12] = false;
      grid[r][22] = false;
      grid[r][32] = false;
    }

    // 6. Analyst desks (block the tabletop row directly in front of the seat, leave seat itself walkable)
    for (const d of desks) {
      for (let r = Math.floor(d.row); r < Math.floor(d.row + d.h); r++) {
        for (let c = Math.floor(d.col); c < Math.floor(d.col + d.w); c++) {
          if (r >= 0 && r < this.rows && c >= 0 && c < this.cols) {
            grid[r][c] = false;
          }
        }
      }
    }

    // 7. Dynamic placed furniture from layout
    for (const item of layout.furniture) {
      const fp = getFurnitureFootprint(item.kind);
      const blocks = item.blocksMovement ?? fp.blocks;
      if (!blocks) continue;
      for (let dr = 0; dr < fp.h; dr++) {
        for (let dc = 0; dc < fp.w; dc++) {
          const r = Math.floor(item.row) + dr;
          const c = Math.floor(item.col) + dc;
          if (r >= 0 && r < this.rows && c >= 0 && c < this.cols) {
            // Never block doorway tiles or corridor centerline (row 10..11)
            if (r === 10 || r === 11) continue;
            grid[r][c] = false;
          }
        }
      }
    }

    this.walkable = grid;
  }

  public isWalkable(col: number, row: number): boolean {
    if (col < 0 || col >= this.cols || row < 0 || row >= this.rows) return false;
    return this.walkable[row][col];
  }

  public findNearestWalkable(col: number, row: number): TilePoint {
    const sc = Math.max(1, Math.min(this.cols - 2, Math.round(col)));
    const sr = Math.max(3, Math.min(this.rows - 2, Math.round(row)));
    if (this.isWalkable(sc, sr)) return { col: sc, row: sr };

    const queue: TilePoint[] = [{ col: sc, row: sr }];
    const visited = new Set<number>([sr * this.cols + sc]);
    const dirs = [
      [0, 1], [0, -1], [1, 0], [-1, 0],
      [1, 1], [-1, 1], [1, -1], [-1, -1],
    ];

    while (queue.length > 0) {
      const cur = queue.shift()!;
      for (const [dc, dr] of dirs) {
        const nc = cur.col + dc;
        const nr = cur.row + dr;
        if (nc < 0 || nc >= this.cols || nr < 0 || nr >= this.rows) continue;
        const key = nr * this.cols + nc;
        if (visited.has(key)) continue;
        visited.add(key);
        if (this.isWalkable(nc, nr)) return { col: nc, row: nr };
        queue.push({ col: nc, row: nr });
      }
    }
    return { col: 22, row: 10 };
  }

  /**
   * Shortest 4-directional path via BFS, returning smoothed corner waypoints in tile coordinates.
   */
  public findPath(start: WorldWaypoint, dest: WorldWaypoint): WorldWaypoint[] {
    const sTile = this.findNearestWalkable(start.x, start.y);
    const eTile = this.findNearestWalkable(dest.x, dest.y);

    if (sTile.col === eTile.col && sTile.row === eTile.row) {
      return [{ x: dest.x, y: dest.y }];
    }

    const total = this.cols * this.rows;
    const parent = new Int32Array(total).fill(-1);
    const visited = new Uint8Array(total);

    const startIdx = sTile.row * this.cols + sTile.col;
    const endIdx = eTile.row * this.cols + eTile.col;

    const queue: number[] = [startIdx];
    visited[startIdx] = 1;

    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];

    let found = false;
    while (queue.length > 0) {
      const cur = queue.shift()!;
      if (cur === endIdx) {
        found = true;
        break;
      }
      const cr = Math.floor(cur / this.cols);
      const cc = cur % this.cols;

      for (const [dc, dr] of dirs) {
        const nc = cc + dc;
        const nr = cr + dr;
        if (!this.isWalkable(nc, nr)) continue;
        const nIdx = nr * this.cols + nc;
        if (visited[nIdx]) continue;
        visited[nIdx] = 1;
        parent[nIdx] = cur;
        queue.push(nIdx);
      }
    }

    if (!found) {
      // Safe fallback via corridor center
      return [
        { x: start.x, y: 10.5 },
        { x: dest.x, y: 10.5 },
        { x: dest.x, y: dest.y },
      ];
    }

    // Reconstruct tile chain
    const rawTiles: TilePoint[] = [];
    let cur = endIdx;
    while (cur !== -1) {
      rawTiles.push({ col: cur % this.cols, row: Math.floor(cur / this.cols) });
      cur = parent[cur];
    }
    rawTiles.reverse();

    // Compress collinear tiles into clean corner waypoints
    const waypoints: WorldWaypoint[] = [];
    for (let i = 1; i < rawTiles.length; i++) {
      const prev = rawTiles[i - 1];
      const curr = rawTiles[i];
      const next = rawTiles[i + 1];
      if (!next) {
        waypoints.push({ x: dest.x, y: dest.y });
      } else {
        const dx1 = curr.col - prev.col;
        const dy1 = curr.row - prev.row;
        const dx2 = next.col - curr.col;
        const dy2 = next.row - curr.row;
        if (dx1 !== dx2 || dy1 !== dy2) {
          waypoints.push({ x: curr.col + 0.25, y: curr.row + 0.25 });
        }
      }
    }

    return waypoints.length > 0 ? waypoints : [{ x: dest.x, y: dest.y }];
  }

  public getRandomWalkableSpot(minCol = 2, maxCol = 41, minRow = 10, maxRow = 11): WorldWaypoint {
    for (let tries = 0; tries < 25; tries++) {
      const c = Math.floor(minCol + Math.random() * (maxCol - minCol + 1));
      const r = Math.floor(minRow + Math.random() * (maxRow - minRow + 1));
      if (this.isWalkable(c, r)) return { x: c, y: r };
    }
    return { x: 22, y: 10.5 };
  }
}

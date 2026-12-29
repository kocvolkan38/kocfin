/**
 * Room Floors, Floor Overrides, Partition Walls, Corridor, Sliding Door & Lighting Renderer
 */

import type { ClockSchedule, FloorStyle, OfficeLayout } from '../../types';
import type { OfficeAssets } from '../assets';

export interface RoomRenderContext {
  ctx: CanvasRenderingContext2D;
  assets: OfficeAssets;
  cols: number;
  rows: number;
  tileSize: number;
  isDarkTheme: boolean;
  volkanDoorProgress: number;
  clockSchedule: ClockSchedule | null;
  layout: OfficeLayout;
}

export function renderRoomFloors(rc: RoomRenderContext) {
  const { ctx, cols, rows, tileSize: ts, isDarkTheme } = rc;

  // Clean outer architectural foundation fill
  ctx.fillStyle = isDarkTheme ? '#090d16' : '#cbd5e1';
  ctx.fillRect(0, 0, cols * ts, rows * ts);

  // 1. Top Rooms Back Walls (Y: 0 to 3.2 * ts)
  drawWallPanels(ctx, 1 * ts, 0, 12 * ts, 3.2 * ts, isDarkTheme ? '#1c2231' : '#dbe3ec', isDarkTheme ? '#283045' : '#cbd5e1', '#ef4444');
  drawWallPanels(ctx, 14 * ts, 0, 16 * ts, 3.2 * ts, isDarkTheme ? '#1d140f' : '#e0cbb6', isDarkTheme ? '#2b1e16' : '#d2b79c', '#f59e0b');
  drawWallPanels(ctx, 31 * ts, 0, 12 * ts, 3.2 * ts, isDarkTheme ? '#0e1629' : '#d4dce6', isDarkTheme ? '#192642' : '#c3cedb', '#a855f7');

  // Top Rooms Baseboard & Molding Trim
  ctx.fillStyle = isDarkTheme ? '#0b1120' : '#475569';
  ctx.fillRect(1 * ts, 3.05 * ts, 42 * ts, 3);
  ctx.fillStyle = isDarkTheme ? '#334155' : '#94a3b8';
  ctx.fillRect(1 * ts, 3.05 * ts, 42 * ts, 1);

  // 2. Top Rooms Floors — Bespoke Pixel-Art Surfaces
  // BIST 100 (Warm Honey Oak Staggered Parquet + Crimson Analyst Rug)
  drawWoodParquet(
    ctx,
    1 * ts,
    3.2 * ts,
    12 * ts,
    5.8 * ts,
    isDarkTheme
      ? ['#3b2a1e', '#443123', '#36261b', '#4b3626']
      : ['#d8b996', '#e2c5a3', '#cfa982', '#e8cfa9'],
    isDarkTheme ? '#221710' : '#b28c66',
    isDarkTheme ? 'rgba(255,220,180,0.06)' : 'rgba(255,255,255,0.22)'
  );
  drawAreaRug(
    ctx,
    2.6 * ts,
    4.6 * ts,
    8.6 * ts,
    3.4 * ts,
    isDarkTheme ? '#2b1520' : '#7f1d1d',
    isDarkTheme ? '#3e1c2b' : '#991b1b',
    '#f87171',
    '#fbbf24'
  );
  drawRoomAmbientOcclusion(ctx, 1 * ts, 3.2 * ts, 12 * ts, 5.8 * ts, isDarkTheme);

  // VOLKAN EXECUTIVE SUITE (Rich Walnut Executive Parquet + Brass Frame + Royal Navy Rug)
  drawExecutiveParquet(
    ctx,
    14 * ts,
    3.2 * ts,
    16 * ts,
    5.8 * ts,
    isDarkTheme
      ? ['#2c1910', '#361f14', '#26150d', '#3e2417']
      : ['#b78a64', '#c59770', '#a97d58', '#cfa37b'],
    isDarkTheme ? '#180d08' : '#8b6140'
  );
  // Subtle brass floor inlay perimeter
  ctx.strokeStyle = isDarkTheme ? 'rgba(245, 158, 11, 0.28)' : 'rgba(180, 83, 9, 0.32)';
  ctx.lineWidth = 1;
  ctx.strokeRect(14 * ts + 6.5, 3.2 * ts + 6.5, 16 * ts - 13, 5.8 * ts - 13);
  // Executive Rug under Volkan's desk & conference area
  drawAreaRug(
    ctx,
    16.2 * ts,
    4.3 * ts,
    11.6 * ts,
    3.7 * ts,
    isDarkTheme ? '#10213d' : '#1e3a5f',
    isDarkTheme ? '#173056' : '#254a78',
    '#38bdf8',
    '#f59e0b'
  );
  drawRoomAmbientOcclusion(ctx, 14 * ts, 3.2 * ts, 16 * ts, 5.8 * ts, isDarkTheme);

  // NASDAQ & TEKNOLOJİ (Sleek Raised Data-Center Floor Tiles + Violet/Cyan Trim)
  drawTechFloor(
    ctx,
    31 * ts,
    3.2 * ts,
    12 * ts,
    5.8 * ts,
    isDarkTheme ? '#111a2e' : '#cfd9e6',
    isDarkTheme ? '#18243e' : '#dde6f0',
    isDarkTheme ? '#090f1d' : '#94a3b8',
    isDarkTheme ? '#a855f7' : '#7c3aed'
  );
  drawRoomAmbientOcclusion(ctx, 31 * ts, 3.2 * ts, 12 * ts, 5.8 * ts, isDarkTheme);

  // 3. Bottom Rooms Back Walls (Y: 12.0 to 13.5 * ts)
  drawWallPanels(ctx, 1 * ts, 12.0 * ts, 11 * ts, 1.5 * ts, isDarkTheme ? '#16172a' : '#e4e7ee', isDarkTheme ? '#232440' : '#d1d5db', '#ec4899');
  drawWallPanels(ctx, 13 * ts, 12.0 * ts, 9 * ts, 1.5 * ts, isDarkTheme ? '#14221d' : '#dcebe4', isDarkTheme ? '#1d322b' : '#c6ded3', '#10b981');
  drawWallPanels(ctx, 23 * ts, 12.0 * ts, 9 * ts, 1.5 * ts, isDarkTheme ? '#101d2d' : '#d8e5f0', isDarkTheme ? '#182d46' : '#c3d7e8', '#06b6d4');
  drawWallPanels(ctx, 33 * ts, 12.0 * ts, 10 * ts, 1.5 * ts, isDarkTheme ? '#221a10' : '#ebe0ce', isDarkTheme ? '#332617' : '#dccbb2', '#f59e0b');

  ctx.fillStyle = isDarkTheme ? '#0b1120' : '#475569';
  ctx.fillRect(1 * ts, 13.38 * ts, 42 * ts, 2.5);
  ctx.fillStyle = isDarkTheme ? '#334155' : '#94a3b8';
  ctx.fillRect(1 * ts, 13.38 * ts, 42 * ts, 0.8);

  // 4. Bottom Rooms Floors
  // MOLA & ARCADE (Crisp Retro Diner / Arcade Beveled Checkered Floor + Neon Lounge Accent)
  drawArcadeFloor(
    ctx,
    1 * ts,
    13.5 * ts,
    11 * ts,
    5.5 * ts,
    isDarkTheme ? '#14192b' : '#f1f5f9',
    isDarkTheme ? '#222b45' : '#cbd5e1',
    isDarkTheme ? '#ec4899' : '#db2777'
  );
  drawRoomAmbientOcclusion(ctx, 1 * ts, 13.5 * ts, 11 * ts, 5.5 * ts, isDarkTheme);

  // TEFAS & FONLAR (Warm Cherrywood Parquet + Emerald Wealth Rug)
  drawWoodParquet(
    ctx,
    13 * ts,
    13.5 * ts,
    9 * ts,
    5.5 * ts,
    isDarkTheme
      ? ['#352218', '#3f291d', '#2f1e15', '#462e21']
      : ['#dcbca2', '#e6c8b0', '#d1ae92', '#ecd1bc'],
    isDarkTheme ? '#1d120c' : '#b28c70',
    isDarkTheme ? 'rgba(255,215,180,0.05)' : 'rgba(255,255,255,0.22)'
  );
  drawAreaRug(
    ctx,
    14.4 * ts,
    14.7 * ts,
    6.2 * ts,
    3.2 * ts,
    isDarkTheme ? '#09342a' : '#065f46',
    isDarkTheme ? '#0e483a' : '#047857',
    '#34d399',
    '#a7f3d0'
  );
  drawRoomAmbientOcclusion(ctx, 13 * ts, 13.5 * ts, 9 * ts, 5.5 * ts, isDarkTheme);

  // HABER MERKEZİ (Cool Slate-Granite Broadcast Studio Floor + Cyan Radar Trim)
  drawTechFloor(
    ctx,
    23 * ts,
    13.5 * ts,
    9 * ts,
    5.5 * ts,
    isDarkTheme ? '#121e2e' : '#d7e2ec',
    isDarkTheme ? '#192a40' : '#e4edf5',
    isDarkTheme ? '#0a121d' : '#94a3b8',
    isDarkTheme ? '#06b6d4' : '#0284c7'
  );
  drawRoomAmbientOcclusion(ctx, 23 * ts, 13.5 * ts, 9 * ts, 5.5 * ts, isDarkTheme);

  // EMTİA & MADEN (Warm Travertine Sandstone Vault Floor + Gold-Trimmed Rug)
  drawStoneFloor(
    ctx,
    33 * ts,
    13.5 * ts,
    10 * ts,
    5.5 * ts,
    isDarkTheme
      ? ['#2c2216', '#332819', '#261d12', '#3a2d1c']
      : ['#e2d1b7', '#eadbc4', '#d7c3a4', '#efe2ce'],
    isDarkTheme ? '#1a140c' : '#b8a080'
  );
  drawAreaRug(
    ctx,
    34.6 * ts,
    14.7 * ts,
    6.8 * ts,
    3.2 * ts,
    isDarkTheme ? '#3b260b' : '#92400e',
    isDarkTheme ? '#4f330f' : '#b45309',
    '#fbbf24',
    '#fde68a'
  );
  drawRoomAmbientOcclusion(ctx, 33 * ts, 13.5 * ts, 10 * ts, 5.5 * ts, isDarkTheme);

  // Bottom exterior baseboard border
  ctx.fillStyle = isDarkTheme ? '#1e293b' : '#64748b';
  ctx.fillRect(0, 19 * ts, cols * ts, ts);
  ctx.fillStyle = isDarkTheme ? '#334155' : '#94a3b8';
  ctx.fillRect(0, 19 * ts, cols * ts, 2);

  // Left & Right exterior walls
  ctx.fillStyle = isDarkTheme ? '#1e293b' : '#64748b';
  ctx.fillRect(0, 0, ts, rows * ts);
  ctx.fillRect((cols - 1) * ts, 0, ts, rows * ts);

  // 5. Phase 4: Custom painted floor tile overrides
  for (const ov of rc.layout.floorOverrides) {
    drawFloorOverrideTile(rc, ov.col * ts, ov.row * ts, ov.style);
  }
}

function drawFloorOverrideTile(rc: RoomRenderContext, x: number, y: number, style: FloorStyle) {
  const { ctx, tileSize: ts } = rc;
  switch (style) {
    case 'parquet_oak':
      ctx.fillStyle = '#443123';
      ctx.fillRect(x, y, ts, ts);
      ctx.fillStyle = '#533c2a';
      ctx.fillRect(x + 1, y + 1, ts - 2, ts / 2 - 2);
      ctx.fillRect(x + 1, y + ts / 2 + 1, ts - 2, ts / 2 - 2);
      ctx.fillStyle = '#261a12';
      ctx.fillRect(x, y + ts / 2 - 0.5, ts, 1);
      break;
    case 'parquet_walnut':
      ctx.fillStyle = '#2c1910';
      ctx.fillRect(x, y, ts, ts);
      ctx.fillStyle = '#3f2416';
      ctx.fillRect(x + 1, y + 1, ts - 2, ts / 2 - 2);
      ctx.fillRect(x + 1, y + ts / 2 + 1, ts - 2, ts / 2 - 2);
      ctx.fillStyle = '#180d08';
      ctx.fillRect(x, y + ts / 2 - 0.5, ts, 1);
      break;
    case 'slate_grid':
      ctx.fillStyle = '#152238';
      ctx.fillRect(x, y, ts, ts);
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.fillRect(x + 1, y + 1, ts - 2, 1);
      ctx.strokeStyle = '#283d63';
      ctx.lineWidth = 0.8;
      ctx.strokeRect(x + 0.5, y + 0.5, ts - 1, ts - 1);
      break;
    case 'checker_diner':
      ctx.fillStyle = '#14192b';
      ctx.fillRect(x, y, ts, ts);
      ctx.fillStyle = '#2c385a';
      ctx.fillRect(x, y, ts / 2, ts / 2);
      ctx.fillRect(x + ts / 2, y + ts / 2, ts / 2, ts / 2);
      break;
    case 'marble':
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(x, y, ts, ts);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(x + 1, y + 1, ts - 2, ts - 2);
      ctx.fillStyle = 'rgba(148,163,184,0.45)';
      ctx.fillRect(x + 3, y + 5, 6, 1);
      ctx.fillRect(x + 7, y + 10, 5, 1);
      break;
    case 'emerald_carpet':
      ctx.fillStyle = '#064e3b';
      ctx.fillRect(x, y, ts, ts);
      ctx.fillStyle = '#047857';
      ctx.fillRect(x + 1.5, y + 1.5, ts - 3, ts - 3);
      ctx.fillStyle = 'rgba(52,211,153,0.25)';
      ctx.fillRect(x + 3, y + 3, ts - 6, 1);
      break;
  }
}

function drawWallPanels(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  bg: string,
  stripe: string,
  accentColor: string
) {
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = stripe;
  for (let px = x + 16; px < x + w; px += 24) {
    ctx.fillRect(px, y, 1, h);
  }
  // Subtle top wainscot accent line along room wall
  ctx.fillStyle = accentColor;
  ctx.globalAlpha = 0.28;
  ctx.fillRect(x, y + h - 5, w, 1.2);
  ctx.globalAlpha = 1;
}

function tileHash(gx: number, gy: number): number {
  let n = gx * 374761393 + gy * 668265263;
  n = (n ^ (n >> 13)) * 1274126177;
  return Math.abs(n ^ (n >> 16));
}

/** Staggered pixel-art hardwood planks with wood-grain micro-highlights */
function drawWoodParquet(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  shades: string[],
  seamColor: string,
  sheenColor: string
) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  const plankH = 8;
  const plankW = 24;
  ctx.fillStyle = seamColor;
  ctx.fillRect(x, y, w, h);

  let rowIdx = 0;
  for (let py = y; py < y + h; py += plankH) {
    const offset = (rowIdx % 2 === 0 ? 0 : -12) + ((rowIdx % 4 === 2) ? 6 : 0);
    let colIdx = 0;
    for (let px = x + offset; px < x + w; px += plankW) {
      const hVal = tileHash(colIdx + Math.round(x), rowIdx + Math.round(y));
      ctx.fillStyle = shades[hVal % shades.length];
      ctx.fillRect(px + 0.5, py + 0.5, plankW - 1, plankH - 1);

      // Top highlight edge
      ctx.fillStyle = sheenColor;
      ctx.fillRect(px + 1, py + 1, plankW - 2, 1);

      // Subtle pixel wood grain fleck
      if (hVal % 3 === 0) {
        ctx.fillStyle = seamColor;
        ctx.globalAlpha = 0.25;
        ctx.fillRect(px + 4 + (hVal % 10), py + 4, 6, 1);
        ctx.globalAlpha = 1;
      }
      colIdx++;
    }
    rowIdx++;
  }
  ctx.restore();
}

/** Executive walnut chevron/basket-weave style parquet for Volkan's Suite */
function drawExecutiveParquet(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  shades: string[],
  seamColor: string
) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  const block = 16;
  ctx.fillStyle = seamColor;
  ctx.fillRect(x, y, w, h);

  for (let py = y, r = 0; py < y + h; py += block, r++) {
    for (let px = x, c = 0; px < x + w; px += block, c++) {
      const horizontal = (r + c) % 2 === 0;
      const baseHash = tileHash(c + 17, r + 31);
      if (horizontal) {
        for (let s = 0; s < 3; s++) {
          ctx.fillStyle = shades[(baseHash + s) % shades.length];
          ctx.fillRect(px + 0.5, py + 0.5 + s * 5.2, block - 1, 4.4);
        }
      } else {
        for (let s = 0; s < 3; s++) {
          ctx.fillStyle = shades[(baseHash + s + 1) % shades.length];
          ctx.fillRect(px + 0.5 + s * 5.2, py + 0.5, 4.4, block - 1);
        }
      }
      // Subtle polish sheen
      ctx.fillStyle = 'rgba(255, 224, 178, 0.05)';
      ctx.fillRect(px + 1, py + 1, block - 2, 1);
    }
  }
  ctx.restore();
}

/** Sleek raised data-center / broadcast studio floor tiles with beveled seams & LED accents */
function drawTechFloor(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  c1: string,
  c2: string,
  seam: string,
  accent: string
) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  const tile = 16;
  ctx.fillStyle = seam;
  ctx.fillRect(x, y, w, h);

  for (let py = y, r = 0; py < y + h; py += tile, r++) {
    for (let px = x, c = 0; px < x + w; px += tile, c++) {
      const alt = (r + c) % 2 === 0;
      ctx.fillStyle = alt ? c1 : c2;
      ctx.fillRect(px + 0.7, py + 0.7, tile - 1.4, tile - 1.4);

      // Crisp top/left chamfer highlight
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.fillRect(px + 1, py + 1, tile - 2, 1);
      ctx.fillRect(px + 1, py + 1, 1, tile - 2);

      // Subtle micro-vent / raised floor screw dots
      ctx.fillStyle = seam;
      ctx.globalAlpha = 0.55;
      ctx.fillRect(px + 2.5, py + 2.5, 1, 1);
      ctx.fillRect(px + tile - 3.5, py + tile - 3.5, 1, 1);
      ctx.globalAlpha = 1;
    }
  }

  // Glowing perimeter tech floor accent strip
  ctx.strokeStyle = accent;
  ctx.globalAlpha = 0.25;
  ctx.lineWidth = 1.2;
  ctx.strokeRect(x + 7, y + 7, w - 14, h - 14);
  ctx.globalAlpha = 1;

  ctx.restore();
}

/** Crisp retro diner / arcade beveled checkered tiles */
function drawArcadeFloor(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  c1: string,
  c2: string,
  neonAccent: string
) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  const tile = 16;
  for (let py = y, r = 0; py < y + h; py += tile, r++) {
    for (let px = x, c = 0; px < x + w; px += tile, c++) {
      const isA = (r + c) % 2 === 0;
      ctx.fillStyle = isA ? c1 : c2;
      ctx.fillRect(px, py, tile, tile);

      // Clean pixel tile bevel
      ctx.fillStyle = isA ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.09)';
      ctx.fillRect(px + 1, py + 1, tile - 2, 1);
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.fillRect(px, py + tile - 1, tile, 1);
      ctx.fillRect(px + tile - 1, py, 1, tile);
    }
  }

  // Subtle retro neon-magenta lounge border
  ctx.strokeStyle = neonAccent;
  ctx.globalAlpha = 0.26;
  ctx.lineWidth = 1.2;
  ctx.strokeRect(x + 6, y + 6, w - 12, h - 12);
  ctx.globalAlpha = 1;

  ctx.restore();
}

/** Natural travertine / sandstone tiles for Emtia & Bullion room */
function drawStoneFloor(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  shades: string[],
  mortar: string
) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  const tw = 20;
  const th = 16;
  ctx.fillStyle = mortar;
  ctx.fillRect(x, y, w, h);

  for (let py = y, r = 0; py < y + h; py += th, r++) {
    const off = r % 2 === 0 ? 0 : -10;
    for (let px = x + off, c = 0; px < x + w; px += tw, c++) {
      const hv = tileHash(c + 53, r + 91);
      ctx.fillStyle = shades[hv % shades.length];
      ctx.fillRect(px + 0.8, py + 0.8, tw - 1.6, th - 1.6);

      // Stone highlight edge + mineral fleck
      ctx.fillStyle = 'rgba(255, 240, 200, 0.08)';
      ctx.fillRect(px + 1, py + 1, tw - 2, 1);
      if (hv % 2 === 0) {
        ctx.fillStyle = 'rgba(245, 158, 11, 0.09)';
        ctx.fillRect(px + 4 + (hv % 8), py + 6 + (hv % 5), 3, 2);
      }
    }
  }
  ctx.restore();
}

/** Woven pixel-art area rug with decorative double border and side fringes */
function drawAreaRug(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  outerColor: string,
  innerColor: string,
  borderColor: string,
  accentColor: string
) {
  ctx.save();
  // Soft drop shadow beneath rug
  ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
  ctx.fillRect(x + 1.5, y + 2, w, h);

  // Rug base
  ctx.fillStyle = outerColor;
  ctx.fillRect(x, y, w, h);

  // Inner woven field
  ctx.fillStyle = innerColor;
  ctx.fillRect(x + 4, y + 4, w - 8, h - 8);

  // Subtle woven horizontal pixel bands
  ctx.fillStyle = 'rgba(255,255,255,0.035)';
  for (let ry = y + 6; ry < y + h - 5; ry += 4) {
    ctx.fillRect(x + 5, ry, w - 10, 1);
  }

  // Ornamental inner border
  ctx.strokeStyle = borderColor;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 2.5, y + 2.5, w - 5, h - 5);

  // Corner gold medallions
  ctx.fillStyle = accentColor;
  ctx.globalAlpha = 0.7;
  const corners = [
    [x + 4, y + 4],
    [x + w - 7, y + 4],
    [x + 4, y + h - 7],
    [x + w - 7, y + h - 7],
  ];
  for (const [cx, cy] of corners) {
    ctx.fillRect(cx, cy, 3, 3);
  }

  // Tiny side fringes (left & right)
  ctx.fillStyle = accentColor;
  ctx.globalAlpha = 0.45;
  for (let fy = y + 2; fy < y + h - 2; fy += 4) {
    ctx.fillRect(x - 1.5, fy, 1.5, 2);
    ctx.fillRect(x + w, fy, 1.5, 2);
  }
  ctx.restore();
}

/** Soft ambient occlusion shadow along top & side room walls for 2.5D grounded look */
function drawRoomAmbientOcclusion(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  isDarkTheme: boolean
) {
  ctx.save();
  const alphaTop = isDarkTheme ? 0.34 : 0.16;
  const topGrad = ctx.createLinearGradient(x, y, x, y + 12);
  topGrad.addColorStop(0, `rgba(0, 0, 0, ${alphaTop})`);
  topGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = topGrad;
  ctx.fillRect(x, y, w, 12);

  // Subtle left & right wall edge shadow
  const edgeAlpha = isDarkTheme ? 0.22 : 0.1;
  ctx.fillStyle = `rgba(0, 0, 0, ${edgeAlpha})`;
  ctx.fillRect(x, y, 4, h);
  ctx.fillRect(x + w - 3, y, 3, h);
  ctx.restore();
}

export function renderPartitionWalls(rc: RoomRenderContext) {
  const { ctx, cols, tileSize: ts, isDarkTheme } = rc;
  const wallCol = isDarkTheme ? '#1e293b' : '#64748b';
  const wallTop = isDarkTheme ? '#334155' : '#94a3b8';

  // Top Exterior Wall Header
  ctx.fillStyle = wallCol;
  ctx.fillRect(0, 0, cols * ts, ts);
  ctx.fillStyle = wallTop;
  ctx.fillRect(0, 0, cols * ts, 3);

  // Top Vertical Dividers
  drawVerticalPartition(ctx, 13 * ts, 0, 9 * ts, isDarkTheme);
  drawVerticalPartition(ctx, 30 * ts, 0, 9 * ts, isDarkTheme);

  // Middle Walls (row 9) with doorway gaps
  drawHorizontalWallWithDoor(ctx, 1 * ts, 9 * ts, 12 * ts, 5.5 * ts, 2.5 * ts, isDarkTheme);
  drawHorizontalWallWithDoor(ctx, 14 * ts, 9 * ts, 16 * ts, 20.5 * ts, 3.0 * ts, isDarkTheme);
  drawHorizontalWallWithDoor(ctx, 31 * ts, 9 * ts, 12 * ts, 35.5 * ts, 2.5 * ts, isDarkTheme);

  // Bottom Room Top Walls (row 12) with doorway gaps
  drawHorizontalWallWithDoor(ctx, 1 * ts, 12 * ts, 11 * ts, 5.0 * ts, 2.5 * ts, isDarkTheme);
  drawHorizontalWallWithDoor(ctx, 13 * ts, 12 * ts, 9 * ts, 16.5 * ts, 2.5 * ts, isDarkTheme);
  drawHorizontalWallWithDoor(ctx, 23 * ts, 12 * ts, 9 * ts, 26.5 * ts, 2.5 * ts, isDarkTheme);
  drawHorizontalWallWithDoor(ctx, 33 * ts, 12 * ts, 10 * ts, 36.5 * ts, 2.5 * ts, isDarkTheme);

  // Bottom Vertical Dividers
  drawVerticalPartition(ctx, 12 * ts, 12 * ts, 8 * ts, isDarkTheme);
  drawVerticalPartition(ctx, 22 * ts, 12 * ts, 8 * ts, isDarkTheme);
  drawVerticalPartition(ctx, 32 * ts, 12 * ts, 8 * ts, isDarkTheme);

  renderVolkanSlidingGlassDoor(rc);
}

function drawVerticalPartition(ctx: CanvasRenderingContext2D, x: number, y: number, h: number, isDarkTheme: boolean) {
  ctx.fillStyle = isDarkTheme ? '#1e293b' : '#64748b';
  ctx.fillRect(x, y, 4, h);
  ctx.fillStyle = isDarkTheme ? '#334155' : '#94a3b8';
  ctx.fillRect(x, y, 1, h);
}

function drawHorizontalWallWithDoor(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  doorX: number,
  doorW: number,
  isDarkTheme: boolean
) {
  const wallCol = isDarkTheme ? '#1e293b' : '#64748b';
  const trimCol = isDarkTheme ? '#334155' : '#94a3b8';

  const leftW = Math.max(0, doorX - x);
  if (leftW > 0) {
    ctx.fillStyle = wallCol;
    ctx.fillRect(x, y, leftW, 4);
    ctx.fillStyle = trimCol;
    ctx.fillRect(x, y, leftW, 1);
  }

  const rightX = doorX + doorW;
  const rightW = Math.max(0, x + w - rightX);
  if (rightW > 0) {
    ctx.fillStyle = wallCol;
    ctx.fillRect(rightX, y, rightW, 4);
    ctx.fillStyle = trimCol;
    ctx.fillRect(rightX, y, rightW, 1);
  }

  ctx.fillStyle = isDarkTheme ? '#0284c7' : '#38bdf8';
  ctx.fillRect(doorX + 2, y + 1, doorW - 4, 2);
}

function renderVolkanSlidingGlassDoor(rc: RoomRenderContext) {
  const { ctx, tileSize: ts, volkanDoorProgress } = rc;
  const doorX = 20.5 * ts;
  const doorY = 9.0 * ts;
  const doorW = 3.0 * ts;
  const halfW = doorW / 2;
  const slideOffset = volkanDoorProgress * (halfW - 2);

  ctx.save();
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(doorX - 2, doorY - 3, doorW + 4, 3);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(doorX - 2, doorY - 3, doorW + 4, 1);

  ctx.fillStyle = volkanDoorProgress > 0.05 ? '#22c55e' : '#0284c7';
  ctx.fillRect(doorX + halfW - 2, doorY - 4, 4, 2);

  const leftX = doorX - slideOffset;
  ctx.fillStyle = 'rgba(56, 189, 248, 0.45)';
  ctx.fillRect(leftX, doorY - 2, halfW - 1, 6);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 0.8;
  ctx.strokeRect(leftX, doorY - 2, halfW - 1, 6);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(leftX + halfW - 3, doorY - 1, 1, 4);

  const rightX = doorX + halfW + slideOffset;
  ctx.fillStyle = 'rgba(56, 189, 248, 0.45)';
  ctx.fillRect(rightX + 1, doorY - 2, halfW - 1, 6);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 0.8;
  ctx.strokeRect(rightX + 1, doorY - 2, halfW - 1, 6);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(rightX + 2, doorY - 1, 1, 4);
  ctx.restore();
}

export function renderCorridor(rc: RoomRenderContext) {
  const { ctx, tileSize: ts, isDarkTheme } = rc;
  const cx = 1 * ts;
  const cy = 9 * ts;
  const cw = 42 * ts;
  const ch = 3 * ts;

  // Polished Italian Marble Corridor Tiles
  const marbleA = isDarkTheme ? '#182234' : '#e8eef5';
  const marbleB = isDarkTheme ? '#1e2a40' : '#f4f7fb';
  const grout = isDarkTheme ? '#0d1422' : '#cbd5e1';

  ctx.fillStyle = grout;
  ctx.fillRect(cx, cy, cw, ch);

  for (let py = cy, r = 0; py < cy + ch; py += ts, r++) {
    for (let px = cx, c = 0; px < cx + cw; px += ts, c++) {
      const alt = (r + c) % 2 === 0;
      ctx.fillStyle = alt ? marbleA : marbleB;
      ctx.fillRect(px + 0.6, py + 0.6, ts - 1.2, ts - 1.2);

      // Subtle marble diagonal vein & polished corner glint
      ctx.fillStyle = isDarkTheme ? 'rgba(148, 163, 184, 0.08)' : 'rgba(100, 116, 139, 0.14)';
      ctx.fillRect(px + 3 + ((r + c) % 4), py + 4, 5, 1);
      ctx.fillRect(px + 7 + ((r + c) % 3), py + 9, 4, 1);
      ctx.fillStyle = isDarkTheme ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.55)';
      ctx.fillRect(px + 1, py + 1, ts - 2, 1);
    }
  }

  // Soft corridor edge shadow along top wall
  const edgeGrad = ctx.createLinearGradient(cx, cy, cx, cy + 7);
  edgeGrad.addColorStop(0, 'rgba(0,0,0,0.28)');
  edgeGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = edgeGrad;
  ctx.fillRect(cx, cy, cw, 7);

  // Brass doorway threshold plates at every single room entrance
  const topDoors: Array<[number, number]> = [
    [5.5 * ts, 2.5 * ts],
    [20.5 * ts, 3.0 * ts],
    [35.5 * ts, 2.5 * ts],
  ];
  const bottomDoors: Array<[number, number]> = [
    [5.0 * ts, 2.5 * ts],
    [16.5 * ts, 2.5 * ts],
    [26.5 * ts, 2.5 * ts],
    [36.5 * ts, 2.5 * ts],
  ];
  for (const [dx, dw] of topDoors) {
    drawBrassThreshold(ctx, dx, cy, dw);
  }
  for (const [dx, dw] of bottomDoors) {
    drawBrassThreshold(ctx, dx, cy + ch - 3, dw);
  }

  // Royal Crimson Corridor Carpet Runner with Dual Gold Trim & Medallions
  const runnerY = cy + 9;
  const runnerH = ch - 18;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(cx, runnerY + 1, cw, runnerH + 1);

  ctx.fillStyle = isDarkTheme ? '#4c0d18' : '#881337';
  ctx.fillRect(cx, runnerY, cw, runnerH);

  // Inner darker weave band
  ctx.fillStyle = isDarkTheme ? '#3b0912' : '#70102d';
  ctx.fillRect(cx, runnerY + 4, cw, runnerH - 8);

  // Dual gold border piping
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(cx, runnerY + 1, cw, 1);
  ctx.fillRect(cx, runnerY + runnerH - 2, cw, 1);
  ctx.fillStyle = 'rgba(251, 191, 36, 0.45)';
  ctx.fillRect(cx, runnerY + 3, cw, 0.8);
  ctx.fillRect(cx, runnerY + runnerH - 3.8, cw, 0.8);

  // Woven gold diamond medallions along runner center
  const midY = runnerY + runnerH / 2;
  for (let px = cx + 16; px < cx + cw - 8; px += 28) {
    ctx.fillStyle = 'rgba(245, 158, 11, 0.25)';
    ctx.beginPath();
    ctx.moveTo(px, midY - 6);
    ctx.lineTo(px + 6, midY);
    ctx.lineTo(px, midY + 6);
    ctx.lineTo(px - 6, midY);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(px - 1, midY - 1, 2, 2);
  }

  drawRoomSign(ctx, 5.5 * ts, 9.2 * ts, 'BIST 100 MASASI', '#ef4444');
  drawRoomSign(ctx, 20.5 * ts, 9.2 * ts, 'PORTFÖY YÖNETİCİSİ - VOLKAN', '#38bdf8');
  drawRoomSign(ctx, 35.5 * ts, 9.2 * ts, 'NASDAQ & TEKNOLOJİ', '#a855f7');

  drawRoomSign(ctx, 5.0 * ts, 11.5 * ts, 'MOLA & ARCADE', '#ec4899');
  drawRoomSign(ctx, 16.5 * ts, 11.5 * ts, 'TEFAS & FONLAR', '#10b981');
  drawRoomSign(ctx, 26.5 * ts, 11.5 * ts, 'HABER MERKEZİ', '#06b6d4');
  drawRoomSign(ctx, 36.5 * ts, 11.5 * ts, 'EMTİA & MADEN', '#f59e0b');

  drawHallwayPlant(ctx, 2 * ts, 10.5 * ts);
  drawHallwayPlant(ctx, 13 * ts, 10.5 * ts);
  drawHallwayPlant(ctx, 30.5 * ts, 10.5 * ts);
  drawHallwayPlant(ctx, 42 * ts, 10.5 * ts);
}

function drawBrassThreshold(ctx: CanvasRenderingContext2D, x: number, y: number, w: number) {
  ctx.fillStyle = '#92400e';
  ctx.fillRect(x, y, w, 3);
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(x + 1, y + 0.5, w - 2, 1.5);
  ctx.fillStyle = '#fef3c7';
  ctx.fillRect(x + 3, y + 0.7, w - 6, 0.6);
}

function drawRoomSign(ctx: CanvasRenderingContext2D, x: number, y: number, text: string, color: string) {
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(x - 2, y - 1, 46, 8);
  ctx.strokeStyle = color;
  ctx.lineWidth = 0.8;
  ctx.strokeRect(x - 2, y - 1, 46, 8);

  ctx.fillStyle = color;
  ctx.fillRect(x, y + 1, 2, 4);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 4.5px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(text, x + 4, y + 5);
}

function drawHallwayPlant(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.fillStyle = '#92400e';
  ctx.fillRect(x + 2, y + 6, 8, 6);
  ctx.fillStyle = '#15803d';
  ctx.beginPath();
  ctx.arc(x + 6, y + 4, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#22c55e';
  ctx.beginPath();
  ctx.arc(x + 7, y + 2, 4, 0, Math.PI * 2);
  ctx.fill();
}

export function renderSkylineWindows(rc: RoomRenderContext) {
  const { ctx, tileSize: ts } = rc;
  const lighting = rc.clockSchedule?.lighting || 'NIGHT';
  drawSkylineWindow(ctx, 2.5 * ts, 0.8 * ts, 3.8 * ts, 2.0 * ts, lighting);
  drawSkylineWindow(ctx, 27.5 * ts, 0.8 * ts, 2.6 * ts, 2.0 * ts, lighting);
  drawSkylineWindow(ctx, 32.5 * ts, 0.8 * ts, 3.8 * ts, 2.0 * ts, lighting);
}

function drawSkylineWindow(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, lighting: string) {
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(x - 1, y - 1, w + 2, h + 2);

  let skyTop = '#0f172a';
  let skyBottom = '#1e293b';
  if (lighting === 'DAY') {
    skyTop = '#0284c7';
    skyBottom = '#bae6fd';
  } else if (lighting === 'SUNSET') {
    skyTop = '#c2410c';
    skyBottom = '#fbbf24';
  }

  const skyGrad = ctx.createLinearGradient(x, y, x, y + h);
  skyGrad.addColorStop(0, skyTop);
  skyGrad.addColorStop(1, skyBottom);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(x, y, w, h);

  ctx.fillStyle = lighting === 'DAY' ? '#475569' : '#090d16';
  ctx.fillRect(x + 2, y + 8, 8, h - 8);
  ctx.fillRect(x + 12, y + 4, 10, h - 4);
  ctx.fillRect(x + 24, y + 10, 9, h - 10);
  ctx.fillRect(x + 35, y + 6, 12, h - 6);

  if (lighting !== 'DAY') {
    ctx.fillStyle = '#fef08a';
    for (let wy = y + 8; wy < y + h - 2; wy += 4) {
      ctx.fillRect(x + 14, wy, 2, 2);
      ctx.fillRect(x + 18, wy, 2, 2);
      ctx.fillRect(x + 38, wy, 2, 2);
    }
  }

  ctx.fillStyle = '#334155';
  ctx.fillRect(x + w / 2 - 0.5, y, 1, h);
  ctx.fillRect(x, y + h / 2 - 0.5, w, 1);
}

export function renderLightingOverlay(rc: RoomRenderContext) {
  const lighting = rc.clockSchedule?.lighting || 'NIGHT';
  if (lighting === 'DAY') return;

  const w = rc.cols * rc.tileSize;
  const h = rc.rows * rc.tileSize;

  rc.ctx.save();
  if (lighting === 'SUNSET') {
    rc.ctx.fillStyle = 'rgba(249, 115, 22, 0.12)';
    rc.ctx.fillRect(0, 0, w, h);
  } else if (lighting === 'NIGHT') {
    rc.ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
    rc.ctx.fillRect(0, 0, w, h);
  }
  rc.ctx.restore();
}

export function renderEditorGridOverlay(
  ctx: CanvasRenderingContext2D,
  cols: number,
  rows: number,
  ts: number,
  hoverTile: { col: number; row: number } | null
) {
  ctx.save();
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.18)';
  ctx.lineWidth = 0.5;
  for (let c = 0; c <= cols; c++) {
    ctx.beginPath();
    ctx.moveTo(c * ts, 0);
    ctx.lineTo(c * ts, rows * ts);
    ctx.stroke();
  }
  for (let r = 0; r <= rows; r++) {
    ctx.beginPath();
    ctx.moveTo(0, r * ts);
    ctx.lineTo(cols * ts, r * ts);
    ctx.stroke();
  }
  if (hoverTile) {
    ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
    ctx.fillRect(hoverTile.col * ts, hoverTile.row * ts, ts, ts);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1;
    ctx.strokeRect(hoverTile.col * ts + 0.5, hoverTile.row * ts + 0.5, ts - 1, ts - 1);
  }
  ctx.restore();
}

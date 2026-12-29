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
  const { ctx, tileSize: ts, isDarkTheme } = rc;

  // 1. Top Rooms Back Walls (Y: 0 to 3.2 * ts)
  drawWallPanels(ctx, 1 * ts, 0, 12 * ts, 3.2 * ts, isDarkTheme ? '#1e2330' : '#dbe1e8', isDarkTheme ? '#2a3142' : '#cbd5e1');
  drawWallPanels(ctx, 14 * ts, 0, 16 * ts, 3.2 * ts, isDarkTheme ? '#18110c' : '#dec7b2', isDarkTheme ? '#261b13' : '#d0b59c');
  drawWallPanels(ctx, 31 * ts, 0, 12 * ts, 3.2 * ts, isDarkTheme ? '#0b1324' : '#d1d8e0', isDarkTheme ? '#15213b' : '#c3ccd6');

  // Baseboard for top rooms
  ctx.fillStyle = isDarkTheme ? '#0f172a' : '#475569';
  ctx.fillRect(1 * ts, 3.1 * ts, 42 * ts, 2);
  ctx.fillStyle = isDarkTheme ? '#334155' : '#94a3b8';
  ctx.fillRect(1 * ts, 3.1 * ts, 42 * ts, 0.7);

  // 2. Top Rooms Floors
  drawParquetFloor(rc, 1 * ts, 3.2 * ts, 12 * ts, 5.8 * ts, isDarkTheme ? '#1e1b18' : '#e2d5c5', isDarkTheme ? '#2a241f' : '#edd8c5', false);
  drawParquetFloor(rc, 14 * ts, 3.2 * ts, 16 * ts, 5.8 * ts, isDarkTheme ? '#1f130b' : '#d8b99c', isDarkTheme ? '#2d1b10' : '#e2c6ac', true);
  drawGridTiles(rc, 31 * ts, 3.2 * ts, 12 * ts, 5.8 * ts, isDarkTheme ? '#0f172a' : '#cbd5e1', isDarkTheme ? '#1e293b' : '#e2e8f0');

  // 3. Bottom Rooms Back Walls
  drawWallPanels(ctx, 1 * ts, 12.0 * ts, 11 * ts, 1.5 * ts, isDarkTheme ? '#111827' : '#e5e7eb', isDarkTheme ? '#1f2937' : '#d1d5db');
  drawWallPanels(ctx, 13 * ts, 12.0 * ts, 9 * ts, 1.5 * ts, isDarkTheme ? '#1a130f' : '#edd8c7', isDarkTheme ? '#281d17' : '#dfc6b3');
  drawWallPanels(ctx, 23 * ts, 12.0 * ts, 9 * ts, 1.5 * ts, isDarkTheme ? '#0f1b2b' : '#d9e4ec', isDarkTheme ? '#192b42' : '#c9d8e2');
  drawWallPanels(ctx, 33 * ts, 12.0 * ts, 10 * ts, 1.5 * ts, isDarkTheme ? '#1a150e' : '#ebdecb', isDarkTheme ? '#2a2014' : '#decbbe');

  ctx.fillStyle = isDarkTheme ? '#0f172a' : '#475569';
  ctx.fillRect(1 * ts, 13.4 * ts, 42 * ts, 2);

  // 4. Bottom Rooms Floors
  drawCheckeredFloor(rc, 1 * ts, 13.5 * ts, 11 * ts, 5.5 * ts, isDarkTheme ? '#090d16' : '#ffffff', isDarkTheme ? '#1e293b' : '#334155');
  drawParquetFloor(rc, 13 * ts, 13.5 * ts, 9 * ts, 5.5 * ts, isDarkTheme ? '#241209' : '#e8cbb5', isDarkTheme ? '#31180c' : '#f1d7c4', false);
  drawGridTiles(rc, 23 * ts, 13.5 * ts, 9 * ts, 5.5 * ts, isDarkTheme ? '#131b26' : '#dde3ea', isDarkTheme ? '#1e2d40' : '#e9eef4');
  drawParquetFloor(rc, 33 * ts, 13.5 * ts, 10 * ts, 5.5 * ts, isDarkTheme ? '#241a0e' : '#e5d0b8', isDarkTheme ? '#352512' : '#ebdcc9', false);

  // 5. Phase 4: Custom painted floor tile overrides
  for (const ov of rc.layout.floorOverrides) {
    drawFloorOverrideTile(rc, ov.col * ts, ov.row * ts, ov.style);
  }
}

function drawFloorOverrideTile(rc: RoomRenderContext, x: number, y: number, style: FloorStyle) {
  const { ctx, tileSize: ts } = rc;
  switch (style) {
    case 'parquet_oak':
      ctx.fillStyle = '#3b2b1d';
      ctx.fillRect(x, y, ts, ts);
      ctx.fillStyle = '#4d3826';
      ctx.fillRect(x + 1, y + 1, ts - 2, ts / 2 - 1);
      break;
    case 'parquet_walnut':
      ctx.fillStyle = '#261409';
      ctx.fillRect(x, y, ts, ts);
      ctx.fillStyle = '#3a2010';
      ctx.fillRect(x + 1, y + 1, ts - 2, ts / 2 - 1);
      break;
    case 'slate_grid':
      ctx.fillStyle = '#132038';
      ctx.fillRect(x, y, ts, ts);
      ctx.strokeStyle = '#25395c';
      ctx.lineWidth = 0.7;
      ctx.strokeRect(x + 0.5, y + 0.5, ts - 1, ts - 1);
      break;
    case 'checker_diner':
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(x, y, ts, ts);
      ctx.fillStyle = '#334155';
      ctx.fillRect(x, y, ts / 2, ts / 2);
      ctx.fillRect(x + ts / 2, y + ts / 2, ts / 2, ts / 2);
      break;
    case 'marble':
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(x, y, ts, ts);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(x + 6, y + 6, 4, 4);
      break;
    case 'emerald_carpet':
      ctx.fillStyle = '#064e3b';
      ctx.fillRect(x, y, ts, ts);
      ctx.fillStyle = '#047857';
      ctx.fillRect(x + 2, y + 2, ts - 4, ts - 4);
      break;
  }
}

function drawWallPanels(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, bg: string, stripe: string) {
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = stripe;
  for (let px = x + 16; px < x + w; px += 24) {
    ctx.fillRect(px, y, 1, h);
  }
}

function drawParquetFloor(rc: RoomRenderContext, x: number, y: number, w: number, h: number, c1: string, c2: string, isExecutive: boolean) {
  const { ctx, assets } = rc;
  if (assets.roomBuilderTileset && assets.roomBuilderTileset.complete && assets.roomBuilderTileset.naturalWidth > 0) {
    const baseCol = isExecutive ? 4 : 0;
    for (let py = y; py < y + h; py += 16) {
      for (let px = x; px < x + w; px += 16) {
        const colOffset = Math.floor((px - x) / 16) % 4;
        const drawW = Math.min(16, x + w - px);
        const drawH = Math.min(16, y + h - py);
        assets.drawTile(ctx, 'room', baseCol + colOffset, 4, px, py, drawW, drawH, drawW, drawH);
      }
    }
    return;
  }
  ctx.fillStyle = c1;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = c2;
  for (let py = y; py < y + h; py += 16) {
    for (let px = x; px < x + w; px += 32) {
      ctx.fillRect(px + (Math.floor(py / 16) % 2 === 0 ? 0 : 16), py, 15, 15);
    }
  }
}

function drawGridTiles(rc: RoomRenderContext, x: number, y: number, w: number, h: number, bg: string, border: string) {
  const { ctx, assets } = rc;
  if (assets.roomBuilderTileset && assets.roomBuilderTileset.complete && assets.roomBuilderTileset.naturalWidth > 0) {
    for (let py = y; py < y + h; py += 16) {
      for (let px = x; px < x + w; px += 16) {
        const colOffset = Math.floor((px - x) / 16) % 4;
        const drawW = Math.min(16, x + w - px);
        const drawH = Math.min(16, y + h - py);
        assets.drawTile(ctx, 'room', colOffset, 5, px, py, drawW, drawH, drawW, drawH);
      }
    }
    return;
  }
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = border;
  ctx.lineWidth = 0.5;
  for (let px = x; px <= x + w; px += 16) {
    ctx.beginPath();
    ctx.moveTo(px, y);
    ctx.lineTo(px, y + h);
    ctx.stroke();
  }
  for (let py = y; py <= y + h; py += 16) {
    ctx.beginPath();
    ctx.moveTo(x, py);
    ctx.lineTo(x + w, py);
    ctx.stroke();
  }
}

function drawCheckeredFloor(rc: RoomRenderContext, x: number, y: number, w: number, h: number, c1: string, c2: string) {
  const { ctx, assets } = rc;
  if (assets.roomBuilderTileset && assets.roomBuilderTileset.complete && assets.roomBuilderTileset.naturalWidth > 0) {
    for (let py = y; py < y + h; py += 16) {
      for (let px = x; px < x + w; px += 16) {
        const colOffset = Math.floor((px - x) / 16) % 4;
        const drawW = Math.min(16, x + w - px);
        const drawH = Math.min(16, y + h - py);
        assets.drawTile(ctx, 'room', colOffset, 6, px, py, drawW, drawH, drawW, drawH);
      }
    }
    return;
  }
  for (let py = y; py < y + h; py += 16) {
    for (let px = x; px < x + w; px += 16) {
      const isDark = ((px - x) / 16 + (py - y) / 16) % 2 === 0;
      ctx.fillStyle = isDark ? c1 : c2;
      ctx.fillRect(px, py, 16, 16);
    }
  }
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
  const cx = 0;
  const cy = 9 * ts;
  const cw = 44 * ts;
  const ch = 3 * ts;

  ctx.fillStyle = isDarkTheme ? '#0f172a' : '#f8fafc';
  ctx.fillRect(cx, cy, cw, ch);

  for (let px = 8; px < cw; px += 24) {
    ctx.fillStyle = isDarkTheme ? '#1e293b' : '#e2e8f0';
    ctx.beginPath();
    ctx.moveTo(px, cy + ch / 2 - 8);
    ctx.lineTo(px + 8, cy + ch / 2);
    ctx.lineTo(px, cy + ch / 2 + 8);
    ctx.lineTo(px - 8, cy + ch / 2);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#d97706';
    ctx.fillRect(px - 1, cy + ch / 2 - 1, 2, 2);
  }

  const runnerY = cy + 8;
  const runnerH = ch - 16;
  ctx.fillStyle = isDarkTheme ? '#450a0a' : '#881337';
  ctx.fillRect(cx, runnerY, cw, runnerH);

  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(cx, runnerY, cw, 1);
  ctx.fillRect(cx, runnerY + runnerH - 1, cw, 1);

  for (let fx = 0; fx < cw; fx += 6) {
    ctx.fillStyle = '#d97706';
    ctx.fillRect(fx, runnerY - 1, 2, 1);
    ctx.fillRect(fx, runnerY + runnerH, 2, 1);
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

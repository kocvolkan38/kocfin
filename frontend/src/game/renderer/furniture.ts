/**
 * Furniture, Interactive Objects, Workstations & Live Wall Screen Renderer
 * Supports data-driven PlacedFurniture items (Phase 4) and Y-sorted draw callbacks (Phase 1).
 */

import type { AgentInfo, ClockSchedule, PlacedFurniture, PortfolioData } from '../../types';
import type { OfficeAssets } from '../assets';

export interface FurnitureRenderDeps {
  ctx: CanvasRenderingContext2D;
  assets: OfficeAssets;
  tileSize: number;
  animTimer: number;
  clockSchedule: ClockSchedule | null;
  portfolioData: PortfolioData | null;
  selectedFurnitureUid?: string | null;
}

export function renderLiveWallScreen(deps: FurnitureRenderDeps) {
  const { ctx, tileSize: ts, animTimer, portfolioData, clockSchedule } = deps;
  const sx = 20.0 * ts;
  const sy = 0.8 * ts;
  const sw = 5.6 * ts;
  const sh = 2.2 * ts;

  ctx.fillStyle = '#020617';
  ctx.fillRect(sx, sy, sw, sh);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 1;
  ctx.strokeRect(sx, sy, sw, sh);

  ctx.fillStyle = '#0369a1';
  ctx.fillRect(sx + 1, sy + 1, sw - 2, 6);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 4px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('PORTFÖY CANLI', sx + 3, sy + 5);

  const totalVal = portfolioData?.total_value || 102450;
  const pnl = portfolioData?.daily_pnl ?? 2.45;
  ctx.textAlign = 'right';
  ctx.fillStyle = pnl >= 0 ? '#34d399' : '#f87171';
  ctx.fillText(`₺${totalVal.toLocaleString('tr-TR')} (${pnl >= 0 ? '+' : ''}%${pnl})`, sx + sw - 3, sy + 5);

  const chartX = sx + 2;
  const chartY = sy + 7;
  const chartW = sw - 4;
  const chartH = sh - 8;

  ctx.fillStyle = '#090d16';
  ctx.fillRect(chartX, chartY, chartW, chartH);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.lineWidth = 0.5;
  for (let i = 1; i < 3; i++) {
    const gy = chartY + (chartH / 3) * i;
    ctx.beginPath();
    ctx.moveTo(chartX, gy);
    ctx.lineTo(chartX + chartW, gy);
    ctx.stroke();
  }

  const history = portfolioData?.chart_history || [98400, 99100, 99600, 100000, 100450, 101100, 101850, 102450];
  const minVal = Math.min(...history) * 0.995;
  const maxVal = Math.max(...history) * 1.005;

  ctx.beginPath();
  history.forEach((val, idx) => {
    const px = chartX + (idx / Math.max(1, history.length - 1)) * chartW;
    const py = chartY + chartH - ((val - minVal) / Math.max(1, maxVal - minVal)) * chartH;
    if (idx === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });

  const lastX = chartX + chartW;
  const lastY = chartY + chartH - ((history[history.length - 1] - minVal) / Math.max(1, maxVal - minVal)) * chartH;

  ctx.save();
  ctx.lineTo(lastX, chartY + chartH);
  ctx.lineTo(chartX, chartY + chartH);
  ctx.closePath();
  const areaGrad = ctx.createLinearGradient(chartX, chartY, chartX, chartY + chartH);
  areaGrad.addColorStop(0, 'rgba(16, 185, 129, 0.3)');
  areaGrad.addColorStop(1, 'rgba(16, 185, 129, 0)');
  ctx.fillStyle = areaGrad;
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = '#10b981';
  ctx.lineWidth = 1.0;
  ctx.beginPath();
  history.forEach((val, idx) => {
    const px = chartX + (idx / Math.max(1, history.length - 1)) * chartW;
    const py = chartY + chartH - ((val - minVal) / Math.max(1, maxVal - minVal)) * chartH;
    if (idx === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.stroke();

  const pulseR = 1.6 + Math.sin(animTimer * 6) * 0.6;
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.arc(lastX, lastY, pulseR, 0, Math.PI * 2);
  ctx.fill();

  const istTime = clockSchedule?.time_str?.slice(0, 5) || '14:30';
  const istH = clockSchedule?.hour ?? 14;
  const istM = clockSchedule?.minute ?? 30;
  const nyH = (istH - 7 + 24) % 24;
  const nyTime = `${nyH.toString().padStart(2, '0')}:${istM.toString().padStart(2, '0')}`;

  drawMiniClock(ctx, sx - 26, sy + 1, 'İSTANBUL', istTime);
  drawMiniClock(ctx, sx + sw + 4, sy + 1, 'NEW YORK', nyTime);
}

function drawMiniClock(ctx: CanvasRenderingContext2D, x: number, y: number, city: string, timeStr: string) {
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(x, y, 22, 14);
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 0.5;
  ctx.strokeRect(x, y, 22, 14);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '4px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(city, x + 11, y + 5);

  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 5px monospace';
  ctx.fillText(timeStr, x + 11, y + 11);
}

export function getFurnitureSortY(item: PlacedFurniture, ts: number): number {
  const baseY = item.row * ts;
  switch (item.kind) {
    case 'whiteboard':
    case 'news_radar':
    case 'ticker_board':
    case 'rug_accent':
      return baseY - 40; // Always behind characters
    case 'arcade_kf84':
      return baseY + 34;
    case 'conference_table':
      return baseY + 26;
    case 'office_cabinet':
      return baseY + 32;
    case 'velvet_sofa':
      return baseY + 18;
    default:
      return baseY + 16;
  }
}

export function renderPlacedFurniture(deps: FurnitureRenderDeps, item: PlacedFurniture) {
  const { ctx, assets, tileSize: ts, animTimer, selectedFurnitureUid } = deps;
  const x = item.col * ts;
  const y = item.row * ts;

  switch (item.kind) {
    case 'potted_plant':
      drawPottedPlant(ctx, assets, x, y);
      break;
    case 'office_cabinet':
      drawOfficeCabinet(ctx, assets, x, y, 1.6 * ts, 3.6 * ts);
      break;
    case 'printer_fax':
      drawLaserPrinterFax(ctx, x, y, item.label || 'KOC-PRT', animTimer);
      break;
    case 'velvet_sofa':
      drawVelvetSofa(ctx, assets, x, y);
      break;
    case 'whiteboard':
      drawWhiteboard(ctx, x, y, item.label || 'STRATEJİ');
      break;
    case 'server_rack':
      drawServerRack(ctx, x, y, item.label || 'L2-FEED', animTimer);
      break;
    case 'coffee_bar':
      drawCoffeeBar(ctx, assets, x, y);
      break;
    case 'water_cooler':
      drawWaterCooler(ctx, assets, x, y);
      break;
    case 'gold_safe':
      drawGoldSafe(ctx, x, y);
      break;
    case 'news_radar':
      drawNewsRadarWall(ctx, x, y, animTimer);
      break;
    case 'arcade_kf84':
      drawArcadeMachine(ctx, x, y, animTimer);
      break;
    case 'conference_table':
      drawVolkanConferenceTable(ctx, x, y);
      break;
    case 'guest_armchair':
      drawGuestArmchair(ctx, assets, x, y);
      break;
    case 'ticker_board':
      drawTickerBoard(ctx, x, y, item.label || 'BIST +1.8%  NVDA +3.4%', animTimer);
      break;
    case 'desk_lamp':
      drawNeonLamp(ctx, x, y, item.color || '#38bdf8', animTimer);
      break;
    case 'rug_accent':
      drawAccentRug(ctx, x, y, item.color || '#1e3a8a');
      break;
  }

  if (selectedFurnitureUid && selectedFurnitureUid === item.uid) {
    ctx.save();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([3, 2]);
    ctx.strokeRect(x - 2, y - 2, 24, 24);
    ctx.restore();
  }
}

export function renderDeskChair(deps: FurnitureRenderDeps, agent: AgentInfo) {
  const { ctx, assets, tileSize: ts } = deps;
  const cx = agent.deskX * ts;
  const cy = agent.deskY * ts;
  const isExec = agent.id === 'volkan';

  if (assets.interiorsTileset && assets.interiorsTileset.complete && assets.interiorsTileset.naturalWidth > 0) {
    assets.drawTile(ctx, 'interiors', 6, 32, cx - 8, cy - 12, 16, 24, 16, 24);
    return;
  }

  ctx.fillStyle = isExec ? '#1e293b' : '#334155';
  ctx.fillRect(cx - 7, cy - 8, 14, 12);
  ctx.fillStyle = isExec ? '#0284c7' : '#64748b';
  ctx.fillRect(cx - 5, cy - 8, 10, 3);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(cx - 9, cy - 4, 2, 8);
  ctx.fillRect(cx + 7, cy - 4, 2, 8);
}

export function renderWorkstationDesk(deps: FurnitureRenderDeps, agent: AgentInfo) {
  const { ctx, assets, tileSize: ts, animTimer } = deps;
  const isExec = agent.id === 'volkan';
  const w = (isExec ? 4.2 : 3.4) * ts;
  const h = 2.2 * ts;
  const x = (agent.deskX - (isExec ? 2.1 : 1.7)) * ts;
  const y = agent.deskY * ts - 2;
  const tagColor = agent.appearance?.accentColor || '#38bdf8';

  ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
  ctx.fillRect(x + 2, y + h - 2, w - 4, 3);

  const hasTiles = !!(assets.interiorsTileset && assets.interiorsTileset.complete && assets.interiorsTileset.naturalWidth > 0);
  if (hasTiles) {
    assets.drawTile(ctx, 'interiors', 0, 33, x, y + 8, 16, 16);
    assets.drawTile(ctx, 'interiors', 1, 33, x + 16, y + 8, 16, 16);
    if (isExec) {
      assets.drawTile(ctx, 'interiors', 1, 33, x + 32, y + 8, 16, 16);
      assets.drawTile(ctx, 'interiors', 2, 33, x + 48, y + 8, 16, 16);
    } else {
      assets.drawTile(ctx, 'interiors', 2, 33, x + 32, y + 8, 16, 16);
    }
  } else {
    ctx.fillStyle = isExec ? '#581c0c' : '#451a03';
    ctx.fillRect(x, y + 10, w, h - 10);
    ctx.fillStyle = isExec ? '#7c2d12' : '#78350f';
    ctx.fillRect(x, y + 10, w, 2);
  }

  ctx.fillStyle = isExec ? '#090d16' : '#1e293b';
  ctx.fillRect(x + w / 2 - 13, y + 13, 26, 12);

  if (hasTiles) {
    const monX = x + (w - 32) / 2;
    assets.drawTile(ctx, 'interiors', 1, 36, monX, y - 3, 32, 16, 32, 16);
    assets.drawTile(ctx, 'interiors', 8, 36, x + w - 10, y + 6, 10, 20, 16, 32);
    assets.drawTile(ctx, 'interiors', 1, 37, x + w / 2 - 8, y + 16, 16, 8, 16, 8);
    assets.drawTile(ctx, 'interiors', 0, 37, x + 2, y + 11, 10, 10, 16, 16);
  } else {
    const monW = 15;
    const monH = 11;
    const monStartX = x + (w - 32) / 2;
    for (let s = 0; s < 2; s++) {
      const mx = monStartX + s * (monW + 2);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(mx, y - 1, monW, monH);
      ctx.fillStyle = '#020617';
      ctx.fillRect(mx + 1, y, monW - 2, monH - 2);
      ctx.fillStyle = tagColor;
      ctx.fillRect(mx + 1, y, monW - 2, 1);
    }
  }

  // Steaming coffee cup
  const cmX = x + w - 8;
  const cmY = y + 13;
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(cmX, cmY, 4, 5);
  ctx.fillStyle = '#0284c7';
  ctx.fillRect(cmX + 1, cmY, 2, 1);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.fillRect(cmX + 1, cmY - 2 + (Math.sin(animTimer * 5) > 0 ? -1 : 0), 1, 2);

  // Framed photo
  const phX = x + w - 16;
  const phY = y + 12;
  ctx.fillStyle = '#d97706';
  ctx.fillRect(phX, phY, 6, 6);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(phX + 1, phY + 1, 4, 4);

  // Desk nameplate with agent accent color
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(x + w / 2 - 12, y + h - 7, 24, 5);
  ctx.fillStyle = tagColor;
  ctx.fillRect(x + w / 2 - 12, y + h - 7, 2, 5);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 3.8px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(agent.name.toUpperCase(), x + w / 2 + 1, y + h - 3.3);

  // Guest seating in front of desk
  const guestY = y + h + 6;
  drawGuestArmchair(ctx, assets, x + 2, guestY);
  drawGuestArmchair(ctx, assets, x + w - 14, guestY);

  const sehpaX = x + w / 2 - 7;
  const sehpaY = guestY + 1;
  ctx.fillStyle = '#451a03';
  ctx.fillRect(sehpaX, sehpaY, 14, 8);
  ctx.fillStyle = '#78350f';
  ctx.fillRect(sehpaX + 1, sehpaY + 1, 12, 6);
  ctx.fillStyle = 'rgba(56, 189, 248, 0.7)';
  ctx.fillRect(sehpaX + 5, sehpaY + 2, 4, 3);
}

function drawGuestArmchair(ctx: CanvasRenderingContext2D, assets: OfficeAssets, x: number, y: number) {
  if (assets.interiorsTileset && assets.interiorsTileset.complete && assets.interiorsTileset.naturalWidth > 0) {
    assets.drawTile(ctx, 'interiors', 6, 18, x - 2, y - 2, 16, 16, 16, 16);
    return;
  }
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(x, y, 12, 10);
  ctx.fillStyle = '#334155';
  ctx.fillRect(x + 1, y + 1, 10, 8);
}

function drawVolkanConferenceTable(ctx: CanvasRenderingContext2D, x: number, y: number) {
  const w = 52;
  const h = 26;
  for (let c = 0; c < 3; c++) {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(x + 8 + c * 15, y - 6, 9, 6);
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(x + 9 + c * 15, y - 5, 7, 2);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(x + 8 + c * 15, y + h, 9, 6);
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(x + 9 + c * 15, y + h + 3, 7, 2);
  }
  ctx.fillStyle = '#451a03';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#78350f';
  ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h / 2, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#22c55e';
  ctx.fillRect(x + w / 2 - 1, y + h / 2 - 1, 2, 2);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(x + 8, y + 6, 6, 8);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(x + 36, y + 6, 8, 6);
}

function drawLaserPrinterFax(ctx: CanvasRenderingContext2D, x: number, y: number, label: string, animTimer: number) {
  ctx.fillStyle = '#334155';
  ctx.fillRect(x, y, 18, 16);
  ctx.fillStyle = '#64748b';
  ctx.fillRect(x + 1, y + 1, 16, 4);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x + 3, y + 6, 12, 3);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(x + 2, y + 10, 8, 4);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(x + 3, y + 11, 6, 2);
  ctx.fillStyle = Math.sin(animTimer * 6) > 0 ? '#22c55e' : '#15803d';
  ctx.fillRect(x + 13, y + 11, 2, 2);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '3.5px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(label, x + 9, y + 15);
}

function drawOfficeCabinet(ctx: CanvasRenderingContext2D, assets: OfficeAssets, x: number, y: number, w: number, h: number) {
  if (assets.interiorsTileset && assets.interiorsTileset.complete && assets.interiorsTileset.naturalWidth > 0) {
    for (let px = x; px < x + w; px += 16) {
      assets.drawTile(ctx, 'interiors', 10, 33, px, y, 16, 32, 16, 32);
    }
    return;
  }
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 0.5;
  ctx.strokeRect(x, y, w, h);
}

function drawArcadeMachine(ctx: CanvasRenderingContext2D, x: number, y: number, animTimer: number) {
  const w = 26;
  const h = 38;
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.fillRect(x + 2, y + h - 2, w - 4, 3);
  ctx.fillStyle = '#1e1b4b';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#ec4899';
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, w, h);

  ctx.fillStyle = Math.sin(animTimer * 5) > 0 ? '#f43f5e' : '#fbbf24';
  ctx.fillRect(x + 2, y + 2, w - 4, 8);
  ctx.fillStyle = '#000000';
  ctx.font = 'bold 5px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('KF-84', x + w / 2, y + 8);

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(x + 3, y + 12, w - 6, 14);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(x + 6 + Math.sin(animTimer * 4) * 5, y + 21, 4, 3);
  ctx.fillStyle = '#a855f7';
  ctx.fillRect(x + 6 + Math.cos(animTimer * 3) * 5, y + 14, 4, 3);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
  ctx.fillRect(x + 3, y + 16, w - 6, 1);
  ctx.fillRect(x + 3, y + 20, w - 6, 1);

  ctx.fillStyle = '#334155';
  ctx.fillRect(x + 2, y + 28, w - 4, 5);
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(x + 6 + Math.sin(animTimer * 6) * 1.5, y + 28, 2, 2);
  ctx.fillStyle = '#eab308';
  ctx.fillRect(x + 14, y + 29, 2, 2);
  ctx.fillStyle = '#22c55e';
  ctx.fillRect(x + 18, y + 29, 2, 2);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(x + 7, y + 34, 12, 3);
}

function drawCoffeeBar(ctx: CanvasRenderingContext2D, assets: OfficeAssets, x: number, y: number) {
  if (assets.interiorsTileset && assets.interiorsTileset.complete && assets.interiorsTileset.naturalWidth > 0) {
    assets.drawTile(ctx, 'interiors', 0, 33, x, y + 6, 16, 16);
    assets.drawTile(ctx, 'interiors', 2, 33, x + 16, y + 6, 16, 16);
    assets.drawTile(ctx, 'interiors', 2, 49, x + 6, y - 4, 16, 16);
    return;
  }
  ctx.fillStyle = '#451a03';
  ctx.fillRect(x, y + 8, 32, 14);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(x + 4, y, 14, 12);
}

function drawWaterCooler(ctx: CanvasRenderingContext2D, assets: OfficeAssets, x: number, y: number) {
  if (assets.interiorsTileset && assets.interiorsTileset.complete && assets.interiorsTileset.naturalWidth > 0) {
    assets.drawTile(ctx, 'interiors', 0, 49, x - 2, y - 4, 16, 32, 16, 32);
    return;
  }
  ctx.fillStyle = 'rgba(56, 189, 248, 0.7)';
  ctx.fillRect(x + 2, y, 8, 10);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(x, y + 10, 12, 14);
}

function drawVelvetSofa(ctx: CanvasRenderingContext2D, assets: OfficeAssets, x: number, y: number) {
  if (assets.interiorsTileset && assets.interiorsTileset.complete && assets.interiorsTileset.naturalWidth > 0) {
    assets.drawTile(ctx, 'interiors', 2, 18, x - 4, y - 4, 40, 20, 48, 24);
    return;
  }
  ctx.fillStyle = '#831843';
  ctx.fillRect(x, y, 28, 12);
}

function drawPottedPlant(ctx: CanvasRenderingContext2D, assets: OfficeAssets, x: number, y: number) {
  if (assets.interiorsTileset && assets.interiorsTileset.complete && assets.interiorsTileset.naturalWidth > 0) {
    assets.drawTile(ctx, 'interiors', 3, 68, x, y - 8, 16, 32, 16, 32);
    return;
  }
  ctx.fillStyle = '#78350f';
  ctx.fillRect(x + 3, y + 12, 10, 10);
  ctx.fillStyle = '#15803d';
  ctx.beginPath();
  ctx.arc(x + 8, y + 8, 8, 0, Math.PI * 2);
  ctx.fill();
}

function drawWhiteboard(ctx: CanvasRenderingContext2D, x: number, y: number, title: string) {
  ctx.fillStyle = '#64748b';
  ctx.fillRect(x - 1, y - 1, 38, 22);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(x, y, 36, 20);
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 4px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(title, x + 3, y + 5);
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(x + 3, y + 8, 6, 5);
  ctx.fillStyle = '#bae6fd';
  ctx.fillRect(x + 11, y + 8, 6, 5);
  ctx.fillStyle = '#fbcfe8';
  ctx.fillRect(x + 19, y + 8, 6, 5);
  ctx.strokeStyle = '#ef4444';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(x + 3, y + 17);
  ctx.lineTo(x + 10, y + 15);
  ctx.lineTo(x + 20, y + 18);
  ctx.lineTo(x + 30, y + 14);
  ctx.stroke();
}

function drawServerRack(ctx: CanvasRenderingContext2D, x: number, y: number, label: string, animTimer: number) {
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(x, y, 20, 28);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 0.8;
  ctx.strokeRect(x, y, 20, 28);
  for (let u = 0; u < 4; u++) {
    const uy = y + 3 + u * 6;
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(x + 2, uy, 16, 4);
    ctx.fillStyle = Math.sin(animTimer * 8 + u) > 0 ? '#22c55e' : '#15803d';
    ctx.fillRect(x + 14, uy + 1, 2, 2);
  }
  ctx.fillStyle = '#64748b';
  ctx.font = '4px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(label, x + 10, y + 26);
}

function drawNewsRadarWall(ctx: CanvasRenderingContext2D, x: number, y: number, animTimer: number) {
  ctx.fillStyle = '#020617';
  ctx.fillRect(x, y, 42, 18);
  ctx.strokeStyle = '#06b6d4';
  ctx.lineWidth = 0.8;
  ctx.strokeRect(x, y, 42, 18);
  ctx.fillStyle = '#0891b2';
  ctx.fillRect(x + 1, y + 1, 40, 4);
  ctx.fillStyle = '#ffffff';
  ctx.font = '4px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('BLOOMBERG & REUTERS SİNYAL RADARI', x + 3, y + 4);
  const cx = x + 21;
  const cy = y + 11;
  ctx.strokeStyle = 'rgba(6, 182, 212, 0.4)';
  ctx.lineWidth = 0.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 6, 0, Math.PI * 2);
  ctx.stroke();
  // Animated radar sweep line
  const angle = animTimer * 2.2;
  ctx.strokeStyle = '#22d3ee';
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(angle) * 5.5, cy + Math.sin(angle) * 5.5);
  ctx.stroke();
}

function drawGoldSafe(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.fillStyle = '#78350f';
  ctx.fillRect(x, y, 24, 24);
  ctx.fillStyle = '#d97706';
  ctx.fillRect(x + 2, y + 2, 20, 20);
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(x + 6, y + 8, 12, 3);
  ctx.fillRect(x + 8, y + 5, 8, 3);
  ctx.fillRect(x + 5, y + 12, 14, 3);
}

function drawTickerBoard(ctx: CanvasRenderingContext2D, x: number, y: number, label: string, animTimer: number) {
  ctx.fillStyle = '#020617';
  ctx.fillRect(x, y, 44, 14);
  ctx.strokeStyle = '#10b981';
  ctx.lineWidth = 0.8;
  ctx.strokeRect(x, y, 44, 14);
  ctx.fillStyle = Math.sin(animTimer * 4) > 0 ? '#34d399' : '#22c55e';
  ctx.font = 'bold 4px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(label.slice(0, 14), x + 3, y + 9);
}

function drawNeonLamp(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, animTimer: number) {
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(x + 5, y + 10, 6, 5);
  ctx.fillStyle = '#64748b';
  ctx.fillRect(x + 7, y + 5, 2, 6);
  ctx.fillStyle = color;
  ctx.fillRect(x + 4, y + 2, 8, 4);
  ctx.save();
  ctx.globalAlpha = 0.18 + Math.sin(animTimer * 3) * 0.06;
  ctx.beginPath();
  ctx.arc(x + 8, y + 6, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawAccentRug(ctx: CanvasRenderingContext2D, x: number, y: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, 32, 24);
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 0.8;
  ctx.strokeRect(x + 2, y + 2, 28, 20);
}

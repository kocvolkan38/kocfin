/**
 * Character Sprites (Pixel-Level Recolored LimeZu + Accessories + Blink + Bubbles + Volkan Badge)
 */

import type { AgentId, AgentInfo, VolkanDecisionBadge } from '../../types';
import type { OfficeAssets } from '../assets';

export interface CharacterRenderDeps {
  ctx: CanvasRenderingContext2D;
  assets: OfficeAssets;
  tileSize: number;
  animTimer: number;
  selectedAgentId: AgentId | null;
  hoveredAgentId: AgentId | null;
  followAgentId: AgentId | null;
}

export function renderSingleCharacter(deps: CharacterRenderDeps, agent: AgentInfo) {
  if (agent.shiftStatus === 'OUT_OF_OFFICE' || agent.state === 'OFFLINE') return;

  const { ctx, assets, tileSize: ts, animTimer, selectedAgentId, hoveredAgentId, followAgentId } = deps;
  const px = Math.round(agent.currentX * ts);
  const py = Math.round(agent.currentY * ts);
  const base = agent.appearance?.spriteBase || agent.spriteBase;
  const accent = agent.appearance?.accentColor || '#38bdf8';

  ctx.save();

  if (agent.state === 'SITTING') {
    const sprite = assets.getRecoloredSprite(base, 'sit', agent.appearance);
    if (sprite) {
      ctx.drawImage(sprite, 0, 0, 32, 32, px - 8, py - 18, 32, 32);
    } else {
      drawFallbackCharacter(ctx, px, py - 6, agent);
    }
  } else {
    const actionType = agent.state === 'WALKING' ? 'run' : 'idle_anim';
    const sprite = assets.getRecoloredSprite(base, actionType, agent.appearance);
    if (sprite) {
      const frameCount = 6;
      const frame = Math.floor((animTimer * 7) % frameCount);
      const facingLeft = agent.direction === 'left';

      if (facingLeft) {
        ctx.save();
        ctx.translate(px + 16, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(sprite, frame * 16, 0, 16, 32, 0, py - 18, 16, 32);
        ctx.restore();
      } else {
        ctx.drawImage(sprite, frame * 16, 0, 16, 32, px, py - 18, 16, 32);
      }
    } else {
      drawFallbackCharacter(ctx, px, py - 6, agent);
    }
  }

  // Subtle pixel accessory overlay (Phase 3 Option A)
  drawPixelAccessory(ctx, px, py - 18, agent.appearance?.accessory, accent);

  // Subtle blink effect when sitting/idle
  if (agent.isBlinking && agent.state !== 'WALKING') {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
    ctx.fillRect(px + 5, py - 8, 6, 1);
  }

  ctx.restore();

  // Selection / Hover / Camera-Follow ring
  const isFollowing = followAgentId === agent.id;
  if (selectedAgentId === agent.id || hoveredAgentId === agent.id || isFollowing) {
    ctx.save();
    ctx.strokeStyle = isFollowing ? '#10b981' : accent;
    ctx.lineWidth = isFollowing ? 1.4 : 1;
    if (isFollowing) ctx.setLineDash([2, 2]);
    ctx.beginPath();
    ctx.arc(px + 8, py - 6, 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawPixelAccessory(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  accessory: string | undefined,
  accent: string
) {
  if (!accessory || accessory === 'none') return;
  switch (accessory) {
    case 'crown':
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(px + 5, py + 1, 6, 2);
      ctx.fillRect(px + 5, py, 1, 1);
      ctx.fillRect(px + 7, py - 1, 2, 2);
      ctx.fillRect(px + 10, py, 1, 1);
      break;
    case 'headset':
      ctx.fillStyle = '#06b6d4';
      ctx.fillRect(px + 3, py + 5, 2, 4);
      ctx.fillRect(px + 11, py + 5, 2, 4);
      ctx.fillRect(px + 4, py + 3, 8, 1);
      break;
    case 'glasses':
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(px + 5, py + 9, 2, 1);
      ctx.fillRect(px + 9, py + 9, 2, 1);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(px + 7, py + 9, 2, 1);
      break;
    case 'tie':
      ctx.fillStyle = accent;
      ctx.fillRect(px + 7, py + 15, 2, 4);
      break;
    case 'star':
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(px + 11, py + 2, 2, 2);
      ctx.fillRect(px + 10, py + 3, 4, 1);
      break;
  }
}

function drawFallbackCharacter(ctx: CanvasRenderingContext2D, px: number, py: number, agent: AgentInfo) {
  ctx.fillStyle = agent.appearance?.accentColor || (agent.gender === 'female' ? '#ec4899' : '#0284c7');
  ctx.fillRect(px + 3, py - 8, 10, 10);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(px + 2, py + 2, 12, 10);
}

export function renderSpeechBubbles(
  ctx: CanvasRenderingContext2D,
  agents: Map<AgentId, AgentInfo>,
  ts: number
) {
  agents.forEach((agent) => {
    if (agent.shiftStatus === 'OUT_OF_OFFICE' || agent.state === 'OFFLINE') return;
    if (!agent.speechBubble) return;

    const px = agent.currentX * ts + 8;
    const py = agent.currentY * ts - 24;
    const text = agent.speechBubble.text;

    ctx.save();
    ctx.font = 'bold 5.5px sans-serif';
    const textWidth = ctx.measureText(text).width;
    const bubbleW = textWidth + 10;
    const bubbleH = 12;
    const bx = px - bubbleW / 2;
    const by = py - bubbleH;

    // Hard pixel offset shadow (pixel-agents style)
    ctx.fillStyle = '#020617';
    ctx.fillRect(bx + 1.5, by + 1.5, bubbleW, bubbleH);

    ctx.fillStyle = 'rgba(15, 23, 42, 0.96)';
    ctx.fillRect(bx, by, bubbleW, bubbleH);

    const cat = agent.speechBubble.category;
    const catCol =
      cat === 'news' ? '#06b6d4'
      : cat === 'arcade' ? '#ec4899'
      : cat === 'decision' ? '#10b981'
      : cat === 'dialog' ? '#f59e0b'
      : '#38bdf8';

    ctx.strokeStyle = catCol;
    ctx.lineWidth = 1;
    ctx.strokeRect(bx, by, bubbleW, bubbleH);

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText(text, px, by + 8);

    ctx.fillStyle = catCol;
    ctx.beginPath();
    ctx.moveTo(px - 2, by + bubbleH);
    ctx.lineTo(px + 2, by + bubbleH);
    ctx.lineTo(px, by + bubbleH + 3);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  });
}

export function renderVolkanDecisionBadge(
  ctx: CanvasRenderingContext2D,
  badge: VolkanDecisionBadge | null,
  ts: number,
  animTimer: number
) {
  if (!badge) return;

  const bx = 16.0 * ts;
  const by = 2.8 * ts;
  const bw = 5.0 * ts;
  const bh = 1.7 * ts;

  const isApprove = badge.type === 'APPROVED';
  const bgCol = isApprove ? '#064e3b' : '#881337';
  const borderCol = isApprove ? '#34d399' : '#f87171';
  const bounce = Math.sin(animTimer * 6) * 1.5;

  ctx.save();
  ctx.fillStyle = '#020617';
  ctx.fillRect(bx + 2, by + 2 + bounce, bw, bh);

  ctx.fillStyle = bgCol;
  ctx.fillRect(bx, by + bounce, bw, bh);

  ctx.strokeStyle = borderCol;
  ctx.lineWidth = 1.2;
  ctx.strokeRect(bx, by + bounce, bw, bh);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 6px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(badge.text, bx + bw / 2, by + 8 + bounce);

  ctx.fillStyle = isApprove ? '#6ee7b7' : '#fca5a5';
  ctx.font = '5px sans-serif';
  ctx.fillText(`${badge.symbol} | ${(badge.reason || '').slice(0, 26)}`, bx + bw / 2, by + 17 + bounce);

  ctx.fillStyle = borderCol;
  ctx.beginPath();
  ctx.moveTo(bx + bw / 2 - 3, by + bh + bounce);
  ctx.lineTo(bx + bw / 2 + 3, by + bh + bounce);
  ctx.lineTo(bx + bw / 2, by + bh + 4 + bounce);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

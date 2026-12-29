/**
 * Pixel-Perfect Camera Controller (Phase 1 — inspired by pixel-agents projection.ts)
 * - Integer/clean zoom levels (1x .. 5x)
 * - Cursor-centered wheel zoom
 * - Drag pan & touch pinch-zoom
 * - Smooth cameraFollowId tracking (released automatically on manual pan)
 */

import type { AgentId, CameraSnapshot } from '../types';

export class OfficeCamera {
  public zoom: number = 2;
  public minZoom: number = 1;
  public maxZoom: number = 5;
  public panX: number = 0; // world pixel offset (top-left of viewport in world coords)
  public panY: number = 0;
  public followAgentId: AgentId | null = null;

  private worldW: number;
  private worldH: number;
  private viewW: number;
  private viewH: number;

  constructor(worldW: number, worldH: number, viewW: number, viewH: number) {
    this.worldW = worldW;
    this.worldH = worldH;
    this.viewW = viewW;
    this.viewH = viewH;
    this.fitToView();
  }

  public setViewport(viewW: number, viewH: number) {
    if (viewW <= 0 || viewH <= 0) return;
    this.viewW = viewW;
    this.viewH = viewH;
    this.clampPan();
  }

  public fitToView() {
    const isPortrait = this.viewH > this.viewW;
    if (isPortrait) {
      // On vertical mobile screens, fill the viewport height nicely so the user gets full-screen crisp pixel art
      // and can smoothly pan horizontally & vertically across all rooms.
      const heightZoom = this.viewH / this.worldH;
      this.zoom = Math.max(1.5, Math.min(3.5, Math.round(heightZoom * 2) / 2));
      // Center on Volkan's executive suite & central corridor
      const visibleW = this.viewW / this.zoom;
      const visibleH = this.viewH / this.zoom;
      this.panX = this.worldW * 0.48 - visibleW / 2;
      this.panY = this.worldH * 0.45 - visibleH / 2;
      this.clampPan();
    } else {
      const fitZ = Math.min(this.viewW / this.worldW, this.viewH / this.worldH);
      this.zoom = Math.max(this.minZoom, Math.min(this.maxZoom, Math.round(fitZ * 2) / 2));
      this.centerWorld();
    }
    this.followAgentId = null;
  }

  public centerWorld() {
    const visibleW = this.viewW / this.zoom;
    const visibleH = this.viewH / this.zoom;
    this.panX = (this.worldW - visibleW) / 2;
    this.panY = (this.worldH - visibleH) / 2;
  }

  public setZoom(nextZoom: number, anchorScreenX?: number, anchorScreenY?: number) {
    const clamped = Math.max(this.minZoom, Math.min(this.maxZoom, Math.round(nextZoom * 2) / 2));
    if (Math.abs(clamped - this.zoom) < 0.01) return;

    const sx = anchorScreenX ?? this.viewW / 2;
    const sy = anchorScreenY ?? this.viewH / 2;
    const worldBefore = this.screenToWorld(sx, sy);

    this.zoom = clamped;
    this.panX = worldBefore.x - sx / this.zoom;
    this.panY = worldBefore.y - sy / this.zoom;
    this.clampPan();
  }

  public panByScreenDelta(dx: number, dy: number) {
    this.followAgentId = null; // Manual pan releases camera follow
    this.panX -= dx / this.zoom;
    this.panY -= dy / this.zoom;
    this.clampPan();
  }

  public followTarget(worldX: number, worldY: number, dt: number) {
    const visibleW = this.viewW / this.zoom;
    const visibleH = this.viewH / this.zoom;
    const targetPanX = worldX - visibleW / 2;
    const targetPanY = worldY - visibleH / 2;
    const lerp = 1 - Math.exp(-6 * Math.min(dt, 0.1));
    this.panX += (targetPanX - this.panX) * lerp;
    this.panY += (targetPanY - this.panY) * lerp;
    this.clampPan();
  }

  public clampPan() {
    const visibleW = this.viewW / this.zoom;
    const visibleH = this.viewH / this.zoom;

    if (visibleW >= this.worldW) {
      this.panX = (this.worldW - visibleW) / 2;
    } else {
      const pad = 24;
      this.panX = Math.max(-pad, Math.min(this.worldW - visibleW + pad, this.panX));
    }

    if (visibleH >= this.worldH) {
      this.panY = (this.worldH - visibleH) / 2;
    } else {
      const pad = 24;
      this.panY = Math.max(-pad, Math.min(this.worldH - visibleH + pad, this.panY));
    }
  }

  public screenToWorld(sx: number, sy: number): { x: number; y: number } {
    return {
      x: this.panX + sx / this.zoom,
      y: this.panY + sy / this.zoom,
    };
  }

  public applyTransform(ctx: CanvasRenderingContext2D) {
    ctx.scale(this.zoom, this.zoom);
    ctx.translate(-Math.round(this.panX), -Math.round(this.panY));
  }

  public getSnapshot(): CameraSnapshot {
    return {
      zoom: this.zoom,
      panX: Math.round(this.panX),
      panY: Math.round(this.panY),
      followAgentId: this.followAgentId,
    };
  }
}

/**
 * KocFin Modular 2D Pixel Art Office Engine
 * Integrates:
 * - Phase 0: Clean modular architecture
 * - Phase 1: Pixel-perfect Camera (zoom/pan/touch/cameraFollowId), Grid BFS Pathfinding, Y-Sorted Rendering
 * - Phase 2: Multi-stop VisitsController, Agent-to-Agent Dialogs, Idle Breaks, Blink
 * - Phase 3A: LimeZu Pixel-Level Palette Recoloring & Custom Analysts
 * - Phase 4: JSON OfficeLayout, Interactive Furniture & Visual Layout Editor
 */

import type {
  AgentId,
  AgentInfo,
  CameraSnapshot,
  CharacterAppearance,
  CharacterProfileConfig,
  ClockSchedule,
  EditorTool,
  FloorStyle,
  FurnitureKind,
  OfficeDialogMessage,
  OfficeLayout,
  PlacedFurniture,
  PortfolioData,
  VolkanDecisionBadge,
} from '../types';
import { DEFAULT_APPEARANCES, OfficeAssets } from './assets';
import { OfficeCamera } from './camera';
import { cloneLayout, createDefaultLayout, FURNITURE_CATALOG } from './layout/defaultLayout';
import { OfficePathfinder, type DeskRect } from './pathfinding';
import { renderSingleCharacter, renderSpeechBubbles, renderVolkanDecisionBadge } from './renderer/characters';
import {
  getFurnitureSortY,
  renderDeskChair,
  renderLiveWallScreen,
  renderPlacedFurniture,
  renderWorkstationDesk,
} from './renderer/furniture';
import {
  renderCorridor,
  renderEditorGridOverlay,
  renderLightingOverlay,
  renderPartitionWalls,
  renderRoomFloors,
  renderSkylineWindows,
} from './renderer/rooms';
import { VisitsController } from './visits';

export interface OfficeEngineConfig {
  canvas: HTMLCanvasElement;
  onAgentClick: (agentId: AgentId) => void;
  onDialogShow?: (msg: OfficeDialogMessage) => void;
  onCameraChange?: (snapshot: CameraSnapshot) => void;
  onLayoutChange?: (layout: OfficeLayout) => void;
  onSound?: (kind: 'news' | 'dialog' | 'arcade' | 'decision') => void;
}

const ROOM_ZONES: Array<{ agentId: AgentId; x1: number; y1: number; x2: number; y2: number }> = [
  { agentId: 'cengiz', x1: 1, y1: 1, x2: 13, y2: 9 },
  { agentId: 'volkan', x1: 14, y1: 1, x2: 30, y2: 9 },
  { agentId: 'asuman', x1: 31, y1: 1, x2: 43, y2: 9 },
  { agentId: 'dogan', x1: 13, y1: 12, x2: 22, y2: 19 },
  { agentId: 'mujde', x1: 23, y1: 12, x2: 32, y2: 19 },
  { agentId: 'demir', x1: 33, y1: 12, x2: 43, y2: 19 },
];

export class OfficeEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private config: OfficeEngineConfig;

  private isRunning = false;
  private animationFrameId: number | null = null;
  private lastTime = 0;

  public readonly cols = 44;
  public readonly rows = 20;
  public readonly tileSize = 16;
  public scale = 2.0;

  public assets: OfficeAssets;
  public camera: OfficeCamera;
  public pathfinder: OfficePathfinder;
  public visits: VisitsController;
  public layout: OfficeLayout;

  public agents: Map<AgentId, AgentInfo> = new Map();
  public selectedAgentId: AgentId | null = null;
  private hoveredAgentId: AgentId | null = null;
  public volkanDecisionBadge: VolkanDecisionBadge | null = null;

  private volkanDoorProgress = 0.0;
  public clockSchedule: ClockSchedule | null = null;
  public portfolioData: PortfolioData | null = null;
  public isDarkTheme = true;
  private animTimer = 0;

  // Layout editor state (Phase 4)
  public editorMode = false;
  public editorTool: EditorTool = 'none';
  public editorFurnitureKind: FurnitureKind = 'potted_plant';
  public editorFloorStyle: FloorStyle = 'parquet_oak';
  public selectedFurnitureUid: string | null = null;
  private hoverTile: { col: number; row: number } | null = null;

  // Pointer drag / touch state
  private isDragging = false;
  private dragMoved = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private lastPinchDist = 0;

  // Event cleanup handlers
  private cleanupListeners: Array<() => void> = [];

  constructor(config: OfficeEngineConfig) {
    this.canvas = config.canvas;
    const context = this.canvas.getContext('2d');
    if (!context) throw new Error('Could not get 2D context');
    this.ctx = context;
    this.config = config;

    this.assets = new OfficeAssets();
    this.layout = createDefaultLayout();
    this.pathfinder = new OfficePathfinder(this.cols, this.rows);
    this.camera = new OfficeCamera(
      this.cols * this.tileSize,
      this.rows * this.tileSize,
      this.cols * this.tileSize * 2,
      this.rows * this.tileSize * 2
    );

    this.visits = new VisitsController(this.pathfinder, {
      onShowBubble: (id, text, cat, ms) => this.showSpeechBubble(id, text, cat, ms),
      onShowDialog: (msg) => this.config.onDialogShow?.(msg),
      onSound: (kind) => this.config.onSound?.(kind),
    });

    this.initDefaultAgents();
    this.rebuildWalkability();
    this.bindEvents();
  }

  private initDefaultAgents() {
    const list: AgentInfo[] = [
      {
        id: 'volkan',
        name: 'Volkan',
        role: 'Portföy Yöneticisi',
        market: '100.000 TL Portföy',
        gender: 'male',
        spriteBase: 'Adam',
        appearance: { ...DEFAULT_APPEARANCES.volkan },
        deskX: 18.0,
        deskY: 5.2,
        currentX: 18.0,
        currentY: 5.2,
        state: 'SITTING',
        direction: 'down',
        shiftStatus: 'ACTIVE_TRADING',
        stats: { winRate: 92, tradesToday: 16, favSymbol: 'DENGELİ MODEL' },
      },
      {
        id: 'cengiz',
        name: 'Cengiz',
        role: 'BIST Kıdemli Analisti',
        market: 'BIST 100',
        gender: 'male',
        spriteBase: 'Bob',
        appearance: { ...DEFAULT_APPEARANCES.cengiz },
        deskX: 6.5,
        deskY: 5.2,
        currentX: 6.5,
        currentY: 5.2,
        state: 'SITTING',
        direction: 'down',
        shiftStatus: 'ACTIVE_TRADING',
        stats: { winRate: 85, tradesToday: 8, favSymbol: 'THYAO' },
      },
      {
        id: 'asuman',
        name: 'Asuman',
        role: 'NASDAQ & Global Teknoloji',
        market: 'NASDAQ',
        gender: 'female',
        spriteBase: 'Amelia',
        appearance: { ...DEFAULT_APPEARANCES.asuman },
        deskX: 36.5,
        deskY: 5.2,
        currentX: 36.5,
        currentY: 5.2,
        state: 'SITTING',
        direction: 'down',
        shiftStatus: 'ACTIVE_TRADING',
        stats: { winRate: 89, tradesToday: 12, favSymbol: 'NVDA' },
      },
      {
        id: 'dogan',
        name: 'Doğan',
        role: 'Fon & Sabit Getiri',
        market: 'TEFAS / Tahvil',
        gender: 'male',
        spriteBase: 'Alex',
        appearance: { ...DEFAULT_APPEARANCES.dogan },
        deskX: 17.5,
        deskY: 15.2,
        currentX: 17.5,
        currentY: 15.2,
        state: 'SITTING',
        direction: 'down',
        shiftStatus: 'ACTIVE_TRADING',
        stats: { winRate: 96, tradesToday: 6, favSymbol: 'PPZ' },
      },
      {
        id: 'demir',
        name: 'Demir',
        role: 'Emtia & Değerli Maden',
        market: 'Emtia',
        gender: 'male',
        spriteBase: 'Adam',
        appearance: { ...DEFAULT_APPEARANCES.demir },
        deskX: 37.5,
        deskY: 15.2,
        currentX: 37.5,
        currentY: 15.2,
        state: 'SITTING',
        direction: 'down',
        shiftStatus: 'ACTIVE_TRADING',
        stats: { winRate: 83, tradesToday: 7, favSymbol: 'ONS ALTIN' },
      },
      {
        id: 'mujde',
        name: 'Müjde',
        role: 'Haberci & İstihbarat',
        market: 'Merkezi Haber Hub',
        gender: 'female',
        spriteBase: 'Amelia',
        appearance: { ...DEFAULT_APPEARANCES.mujde },
        deskX: 27.5,
        deskY: 15.2,
        currentX: 27.5,
        currentY: 15.2,
        state: 'SITTING',
        direction: 'down',
        shiftStatus: 'ACTIVE_TRADING',
        stats: { winRate: 98, tradesToday: 34, favSymbol: 'BLOOMBERG' },
      },
    ];

    list.forEach(a => this.agents.set(a.id, a));
  }

  public rebuildWalkability() {
    const desks: DeskRect[] = [];
    this.agents.forEach((ag) => {
      // Block desk tabletop directly below seat (leave seat itself walkable so agent can sit/stand)
      desks.push({
        col: ag.deskX - 1.5,
        row: ag.deskY + 1,
        w: 3.5,
        h: 1.5,
      });
    });
    this.pathfinder.rebuildGrid(this.layout, desks);
  }

  public resizeViewport(width: number, height: number) {
    if (width <= 0 || height <= 0) return;
    this.canvas.width = width;
    this.canvas.height = height;
    this.camera.setViewport(width, height);
    this.notifyCamera();
  }

  public fitCamera() {
    this.camera.fitToView();
    this.notifyCamera();
  }

  public setZoom(z: number) {
    this.camera.setZoom(z);
    this.notifyCamera();
  }

  public followAgent(agentId: AgentId | null) {
    this.camera.followAgentId = agentId;
    if (agentId && this.camera.zoom < 2.5) {
      this.camera.setZoom(2.5);
    }
    this.notifyCamera();
  }

  private notifyCamera() {
    this.config.onCameraChange?.(this.camera.getSnapshot());
  }

  // --- Phase 3A: Character Appearance & Custom Agents ---

  public applyCharacterProfiles(profiles: CharacterProfileConfig[]) {
    for (const p of profiles) {
      const existing = this.agents.get(p.id);
      if (existing) {
        existing.name = p.name;
        existing.role = p.role;
        existing.market = p.market;
        existing.gender = p.gender;
        existing.spriteBase = p.appearance.spriteBase;
        existing.appearance = { ...p.appearance };
      } else if (p.isCustom) {
        this.agents.set(p.id, {
          id: p.id,
          name: p.name,
          role: p.role,
          market: p.market,
          gender: p.gender,
          spriteBase: p.appearance.spriteBase,
          appearance: { ...p.appearance },
          isCustom: true,
          deskX: p.deskX,
          deskY: p.deskY,
          currentX: p.deskX,
          currentY: p.deskY,
          state: 'SITTING',
          direction: 'down',
          shiftStatus: 'ACTIVE_TRADING',
          stats: { winRate: 84, tradesToday: 3, favSymbol: p.market.toUpperCase() },
        });
      }
    }
    this.rebuildWalkability();
  }

  public updateAgentAppearance(agentId: AgentId, appearance: CharacterAppearance, name?: string, role?: string) {
    const ag = this.agents.get(agentId);
    if (!ag) return;
    ag.appearance = { ...appearance };
    ag.spriteBase = appearance.spriteBase;
    if (name) ag.name = name;
    if (role) ag.role = role;
  }

  public getCharacterProfiles(): CharacterProfileConfig[] {
    const out: CharacterProfileConfig[] = [];
    this.agents.forEach((ag) => {
      out.push({
        id: ag.id,
        name: ag.name,
        role: ag.role,
        market: ag.market,
        gender: ag.gender,
        deskX: ag.deskX,
        deskY: ag.deskY,
        appearance: ag.appearance ? { ...ag.appearance } : { ...DEFAULT_APPEARANCES.volkan },
        isCustom: ag.isCustom,
      });
    });
    return out;
  }

  // --- Phase 4: Layout Management & Editor ---

  public setLayout(next: OfficeLayout) {
    this.layout = cloneLayout(next);
    this.rebuildWalkability();
  }

  public setEditorMode(enabled: boolean, tool: EditorTool = 'furniture_place') {
    this.editorMode = enabled;
    this.editorTool = enabled ? tool : 'none';
    if (!enabled) {
      this.selectedFurnitureUid = null;
      this.hoverTile = null;
    }
  }

  public setEditorTool(tool: EditorTool, furnitureKind?: FurnitureKind, floorStyle?: FloorStyle) {
    this.editorTool = tool;
    if (furnitureKind) this.editorFurnitureKind = furnitureKind;
    if (floorStyle) this.editorFloorStyle = floorStyle;
  }

  private handleEditorClick(worldX: number, worldY: number) {
    const col = Math.floor(worldX / this.tileSize);
    const row = Math.floor(worldY / this.tileSize);
    if (col < 1 || col >= this.cols - 1 || row < 1 || row >= this.rows - 1) return;

    const next = cloneLayout(this.layout);

    if (this.editorTool === 'furniture_place') {
      const cat = FURNITURE_CATALOG.find(c => c.kind === this.editorFurnitureKind);
      const item: PlacedFurniture = {
        uid: `furn_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        kind: this.editorFurnitureKind,
        col,
        row,
        label: cat?.defaultLabel,
        color: cat?.defaultColor,
        blocksMovement: cat?.blocksMovement ?? true,
      };
      next.furniture.push(item);
      this.selectedFurnitureUid = item.uid;
    } else if (this.editorTool === 'floor_paint') {
      const existingIdx = next.floorOverrides.findIndex(o => o.col === col && o.row === row);
      if (existingIdx >= 0) {
        next.floorOverrides[existingIdx].style = this.editorFloorStyle;
      } else {
        next.floorOverrides.push({ col, row, style: this.editorFloorStyle });
      }
    } else if (this.editorTool === 'erase') {
      // Remove nearest furniture within 1.5 tiles first; otherwise remove floor override
      const fIdx = next.furniture.findIndex(f => Math.hypot(f.col - col, f.row - row) < 1.8);
      if (fIdx >= 0) {
        next.furniture.splice(fIdx, 1);
      } else {
        const ovIdx = next.floorOverrides.findIndex(o => o.col === col && o.row === row);
        if (ovIdx >= 0) next.floorOverrides.splice(ovIdx, 1);
      }
      this.selectedFurnitureUid = null;
    } else if (this.editorTool === 'select') {
      const f = next.furniture.find(item => Math.hypot(item.col - col, item.row - row) < 1.8);
      if (f) {
        this.selectedFurnitureUid = f.uid;
        return;
      } else if (this.selectedFurnitureUid) {
        const selected = next.furniture.find(item => item.uid === this.selectedFurnitureUid);
        if (selected) {
          selected.col = col;
          selected.row = row;
        }
      }
    }

    this.layout = next;
    this.rebuildWalkability();
    this.config.onLayoutChange?.(cloneLayout(this.layout));
  }

  // --- Input Binding (Mouse, Wheel, Drag Pan, Touch Pinch) ---

  private getCanvasLocalPos(clientX: number, clientY: number) {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = this.canvas.width / Math.max(1, rect.width);
    const scaleY = this.canvas.height / Math.max(1, rect.height);
    return {
      sx: (clientX - rect.left) * scaleX,
      sy: (clientY - rect.top) * scaleY,
    };
  }

  private bindEvents() {
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const { sx, sy } = this.getCanvasLocalPos(e.clientX, e.clientY);
      const delta = e.deltaY < 0 ? 0.5 : -0.5;
      this.camera.setZoom(this.camera.zoom + delta, sx, sy);
      this.notifyCamera();
    };

    const onMouseDown = (e: MouseEvent) => {
      if (e.button === 1 || e.button === 0) {
        this.isDragging = true;
        this.dragMoved = false;
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;
      }
    };

    const onMouseMove = (e: MouseEvent) => {
      const { sx, sy } = this.getCanvasLocalPos(e.clientX, e.clientY);
      const world = this.camera.screenToWorld(sx, sy);

      if (this.isDragging) {
        const dx = e.clientX - this.lastPointerX;
        const dy = e.clientY - this.lastPointerY;
        if (Math.hypot(dx, dy) > 3) {
          this.dragMoved = true;
        }
        if (this.dragMoved) {
          const rect = this.canvas.getBoundingClientRect();
          const scaleX = this.canvas.width / Math.max(1, rect.width);
          const scaleY = this.canvas.height / Math.max(1, rect.height);
          this.camera.panByScreenDelta(dx * scaleX, dy * scaleY);
          this.lastPointerX = e.clientX;
          this.lastPointerY = e.clientY;
          this.notifyCamera();
          this.canvas.style.cursor = 'grabbing';
          return;
        }
      }

      if (this.editorMode) {
        this.hoverTile = {
          col: Math.max(0, Math.min(this.cols - 1, Math.floor(world.x / this.tileSize))),
          row: Math.max(0, Math.min(this.rows - 1, Math.floor(world.y / this.tileSize))),
        };
        this.canvas.style.cursor = 'crosshair';
        return;
      }

      this.hoveredAgentId = this.hitTestAgent(world.x, world.y);
      this.canvas.style.cursor = this.hoveredAgentId ? 'pointer' : 'grab';
    };

    const onMouseUp = (e: MouseEvent) => {
      const wasDrag = this.dragMoved;
      this.isDragging = false;
      this.dragMoved = false;
      if (wasDrag) return;

      const { sx, sy } = this.getCanvasLocalPos(e.clientX, e.clientY);
      const world = this.camera.screenToWorld(sx, sy);

      if (this.editorMode) {
        this.handleEditorClick(world.x, world.y);
        return;
      }

      const clicked = this.hitTestAgent(world.x, world.y);
      if (clicked) {
        this.selectedAgentId = clicked;
        this.followAgent(clicked);
        this.config.onAgentClick(clicked);
      }
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        this.isDragging = true;
        this.dragMoved = false;
        this.lastPointerX = e.touches[0].clientX;
        this.lastPointerY = e.touches[0].clientY;
      } else if (e.touches.length === 2) {
        this.lastPinchDist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 1 && this.isDragging) {
        const dx = e.touches[0].clientX - this.lastPointerX;
        const dy = e.touches[0].clientY - this.lastPointerY;
        if (Math.hypot(dx, dy) > 4) {
          this.dragMoved = true;
          e.preventDefault();
          const rect = this.canvas.getBoundingClientRect();
          const scaleX = this.canvas.width / Math.max(1, rect.width);
          const scaleY = this.canvas.height / Math.max(1, rect.height);
          this.camera.panByScreenDelta(dx * scaleX, dy * scaleY);
          this.lastPointerX = e.touches[0].clientX;
          this.lastPointerY = e.touches[0].clientY;
          this.notifyCamera();
        }
      } else if (e.touches.length === 2) {
        e.preventDefault();
        const dist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        if (this.lastPinchDist > 0) {
          const factor = dist / this.lastPinchDist;
          if (Math.abs(factor - 1) > 0.08) {
            this.camera.setZoom(this.camera.zoom + (factor > 1 ? 0.5 : -0.5));
            this.lastPinchDist = dist;
            this.notifyCamera();
          }
        }
      }
    };

    const onTouchEnd = (e: TouchEvent) => {
      const wasDrag = this.dragMoved;
      this.isDragging = false;
      this.dragMoved = false;
      this.lastPinchDist = 0;

      if (!wasDrag && e.changedTouches.length === 1) {
        const touch = e.changedTouches[0];
        const { sx, sy } = this.getCanvasLocalPos(touch.clientX, touch.clientY);
        const world = this.camera.screenToWorld(sx, sy);

        if (this.editorMode) {
          this.handleEditorClick(world.x, world.y);
          return;
        }

        const clicked = this.hitTestAgent(world.x, world.y);
        if (clicked) {
          this.selectedAgentId = clicked;
          // Auto-follow tapped agent on mobile so camera tracks them as they walk!
          this.followAgent(clicked);
          this.config.onAgentClick(clicked);
        }
      }
    };

    this.canvas.addEventListener('wheel', onWheel, { passive: false });
    this.canvas.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    this.canvas.addEventListener('touchstart', onTouchStart, { passive: true });
    this.canvas.addEventListener('touchmove', onTouchMove, { passive: false });
    this.canvas.addEventListener('touchend', onTouchEnd);

    this.cleanupListeners.push(() => {
      this.canvas.removeEventListener('wheel', onWheel);
      this.canvas.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      this.canvas.removeEventListener('touchstart', onTouchStart);
      this.canvas.removeEventListener('touchmove', onTouchMove);
      this.canvas.removeEventListener('touchend', onTouchEnd);
    });
  }

  private hitTestAgent(worldX: number, worldY: number): AgentId | null {
    const ts = this.tileSize;
    for (const [id, agent] of this.agents.entries()) {
      if (agent.shiftStatus === 'OUT_OF_OFFICE' || agent.state === 'OFFLINE') continue;
      const ax = agent.currentX * ts;
      const ay = agent.currentY * ts;
      const charHit = worldX >= ax - 14 && worldX <= ax + 26 && worldY >= ay - 24 && worldY <= ay + 20;
      const deskHit =
        worldX >= (agent.deskX - 1.8) * ts &&
        worldX <= (agent.deskX + 2.5) * ts &&
        worldY >= (agent.deskY - 1.2) * ts &&
        worldY <= (agent.deskY + 2.5) * ts;
      if (charHit || deskHit) return id;
    }

    for (const zone of ROOM_ZONES) {
      if (
        worldX >= zone.x1 * ts &&
        worldX < zone.x2 * ts &&
        worldY >= zone.y1 * ts &&
        worldY < zone.y2 * ts
      ) {
        return zone.agentId;
      }
    }
    return null;
  }

  // --- Public State & Trigger APIs ---

  public setClockSchedule(schedule: ClockSchedule) {
    this.clockSchedule = schedule;
    if (schedule && schedule.agents) {
      for (const [id, data] of Object.entries(schedule.agents)) {
        const ag = this.agents.get(id);
        if (ag) {
          ag.shiftStatus = data.status;
          if (data.status === 'OUT_OF_OFFICE') {
            ag.state = 'OFFLINE';
            ag.speechBubble = undefined;
            ag.waypoints = undefined;
            ag.visit = undefined;
          } else if (ag.state === 'OFFLINE') {
            ag.state = 'SITTING';
            ag.currentX = ag.deskX;
            ag.currentY = ag.deskY;
            ag.direction = 'down';
          }
        }
      }
    }
  }

  public setPortfolioData(data: PortfolioData | null) {
    this.portfolioData = data;
  }

  public setDarkTheme(isDark: boolean) {
    this.isDarkTheme = isDark;
  }

  public showVolkanDecision(badge: VolkanDecisionBadge) {
    this.volkanDecisionBadge = {
      ...badge,
      expires_at: Date.now() + 6500,
    };
    this.config.onSound?.('decision');
  }

  public showSpeechBubble(
    agentId: AgentId,
    text: string,
    category: 'news' | 'decision' | 'arcade' | 'analysis' | 'dialog' = 'analysis',
    durationMs = 6000
  ) {
    const agent = this.agents.get(agentId);
    if (!agent || agent.shiftStatus === 'OUT_OF_OFFICE' || agent.state === 'OFFLINE') return;
    agent.speechBubble = {
      text,
      expiresAt: Date.now() + durationMs,
      category,
    };
  }

  public triggerNewsDelivery(targetAgentId: AgentId, headline: string) {
    const mujde = this.agents.get('mujde');
    const target = this.agents.get(targetAgentId);
    if (!mujde || !target) return;
    this.visits.startAgentToAgentVisit(mujde, target, headline, 'news', 4.5, this.agents);
  }

  public triggerAgentVisit(
    fromId: AgentId,
    toId: AgentId,
    gist: string,
    category: 'news' | 'decision' | 'analysis' | 'dialog' = 'analysis',
    lingerSec = 4.5
  ) {
    const fromAg = this.agents.get(fromId);
    const toAg = this.agents.get(toId);
    if (!fromAg || !toAg || fromId === toId) return;
    this.visits.startAgentToAgentVisit(fromAg, toAg, gist, category, lingerSec, this.agents);
  }

  public triggerArcadePlay(agentId: AgentId) {
    const ag = this.agents.get(agentId);
    if (!ag) return;
    this.visits.startArcadeVisit(ag, this.agents);
  }

  public triggerCoffeeBreak(agentId: AgentId) {
    const ag = this.agents.get(agentId);
    if (!ag) return;
    this.visits.startCoffeeBreak(ag, this.agents);
  }

  public triggerTeamHuddle(gist?: string) {
    this.visits.startTeamHuddle(this.agents, gist);
  }

  // --- Loop & Update ---

  public start() {
    if (this.isRunning) return;
    this.isRunning = true;
    this.lastTime = performance.now();
    this.loop(this.lastTime);
  }

  public stop() {
    this.isRunning = false;
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
    this.cleanupListeners.forEach(fn => fn());
    this.cleanupListeners = [];
  }

  private loop(currentTime: number) {
    if (!this.isRunning) return;
    const dt = Math.min(0.1, Math.max(0.001, (currentTime - this.lastTime) / 1000));
    this.lastTime = currentTime;

    this.update(dt);
    this.render();
    this.animationFrameId = requestAnimationFrame(t => this.loop(t));
  }

  private update(dt: number) {
    this.animTimer += dt;

    // 1. Volkan's Automatic Sliding Glass Door sensor at (22.0, 9.0)
    let agentNearVolkanDoor = false;
    this.agents.forEach((agent) => {
      if (agent.state === 'WALKING') {
        const dist = Math.hypot(agent.currentX - 22.0, agent.currentY - 9.0);
        if (dist < 2.6) agentNearVolkanDoor = true;
      }
    });
    if (agentNearVolkanDoor) {
      this.volkanDoorProgress = Math.min(1.0, this.volkanDoorProgress + dt * 3.5);
    } else {
      this.volkanDoorProgress = Math.max(0.0, this.volkanDoorProgress - dt * 2.5);
    }

    // 2. Update visits, BFS movement, blink
    this.visits.update(dt, this.agents);

    // 3. Camera smooth follow
    if (this.camera.followAgentId) {
      const target = this.agents.get(this.camera.followAgentId);
      if (target && target.shiftStatus !== 'OUT_OF_OFFICE') {
        this.camera.followTarget(target.currentX * this.tileSize + 8, target.currentY * this.tileSize, dt);
      }
    }

    // 4. Expire bubbles & Volkan decision badge
    const now = Date.now();
    this.agents.forEach((ag) => {
      if (ag.speechBubble && now > ag.speechBubble.expiresAt) {
        ag.speechBubble = undefined;
      }
    });
    if (this.volkanDecisionBadge && now > this.volkanDecisionBadge.expires_at) {
      this.volkanDecisionBadge = null;
    }
  }

  // --- Y-Sorted Render Pipeline ---

  private render() {
    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = false;

    // Clear full viewport
    ctx.fillStyle = this.isDarkTheme ? '#070b14' : '#cbd5e1';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    ctx.save();
    this.camera.applyTransform(ctx);

    const roomCtx = {
      ctx,
      assets: this.assets,
      cols: this.cols,
      rows: this.rows,
      tileSize: this.tileSize,
      isDarkTheme: this.isDarkTheme,
      volkanDoorProgress: this.volkanDoorProgress,
      clockSchedule: this.clockSchedule,
      layout: this.layout,
    };

    const furnDeps = {
      ctx,
      assets: this.assets,
      tileSize: this.tileSize,
      animTimer: this.animTimer,
      clockSchedule: this.clockSchedule,
      portfolioData: this.portfolioData,
      selectedFurnitureUid: this.editorMode ? this.selectedFurnitureUid : null,
    };

    const charDeps = {
      ctx,
      assets: this.assets,
      tileSize: this.tileSize,
      animTimer: this.animTimer,
      selectedAgentId: this.selectedAgentId,
      hoveredAgentId: this.hoveredAgentId,
      followAgentId: this.camera.followAgentId,
    };

    // 1. Background architecture layers
    renderRoomFloors(roomCtx);
    renderPartitionWalls(roomCtx);
    renderCorridor(roomCtx);
    renderSkylineWindows(roomCtx);
    renderLiveWallScreen(furnDeps);

    // 2. Chairs behind seated characters
    this.agents.forEach(ag => renderDeskChair(furnDeps, ag));

    // 3. Y-Sorted dynamic entities (placed furniture, characters, desk tabletops)
    const renderables: Array<{ zY: number; draw: () => void }> = [];

    for (const item of this.layout.furniture) {
      renderables.push({
        zY: getFurnitureSortY(item, this.tileSize),
        draw: () => renderPlacedFurniture(furnDeps, item),
      });
    }

    this.agents.forEach((ag) => {
      // Character sorts by foot Y
      renderables.push({
        zY: ag.currentY * this.tileSize + 2,
        draw: () => renderSingleCharacter(charDeps, ag),
      });
      // Desk tabletop sorts slightly in front of seated character so legs tuck behind desk
      renderables.push({
        zY: ag.deskY * this.tileSize + 10,
        draw: () => renderWorkstationDesk(furnDeps, ag),
      });
    });

    renderables.sort((a, b) => a.zY - b.zY);
    for (const r of renderables) {
      r.draw();
    }

    // 4. Overlays (Volkan badge, speech bubbles, lighting, editor grid)
    renderVolkanDecisionBadge(ctx, this.volkanDecisionBadge, this.tileSize, this.animTimer);
    renderSpeechBubbles(ctx, this.agents, this.tileSize);
    renderLightingOverlay(roomCtx);

    if (this.editorMode) {
      renderEditorGridOverlay(ctx, this.cols, this.rows, this.tileSize, this.hoverTile);
    }

    ctx.restore();
  }
}

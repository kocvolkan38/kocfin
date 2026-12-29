/**
 * KocFin 2D Pixel Art Office Engine - Full Width Multi-Room Department Architecture
 * - Full-width layout (44 cols x 20 rows) with dedicated department rooms for each analyst
 * - Strict waypoint pathfinding: Characters walk exclusively through doorways and the central corridor (NO wall clipping)
 * - Automatic sliding glass door with motion sensors at Volkan's executive suite entrance
 * - Realistic desk depth sorting: Chairs -> Sitting character (facing user) -> Desk tabletop, multi-monitors, VoIP phone, steaming coffee, photo frames
 * - Guest seating: 2 armchairs and coffee table (sehpa) in front of each analyst desk
 * - Volkan's executive suite: Large walnut conference meeting table with 6 executive chairs and 360° conference mic
 * - Room details: Skyline windows with day/sunset/night sky, office cabinets, multifunction laser printers & fax machines with blinking LEDs
 * - Luxury corridor floor: Polished marble diamond inlay, brass geometric borders, ceremonial runner with gold braided fringes
 * - Accurate pixel hit-detection for agent selection
 * - Strict shift enforcement: Out-of-office agents never show speech bubbles
 */

import type { AgentId, AgentInfo, ClockSchedule, PortfolioData, VolkanDecisionBadge } from '../types';

export interface OfficeEngineConfig {
  canvas: HTMLCanvasElement;
  onAgentClick: (agentId: AgentId) => void;
}

interface Waypoint {
  x: number;
  y: number;
}

export class OfficeEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private onAgentClick: (agentId: AgentId) => void;

  private isRunning: boolean = false;
  private animationFrameId: number | null = null;
  private lastTime: number = 0;

  // Grid dimensions: Full width layout (44 cols x 20 rows)
  public readonly cols: number = 44;
  public readonly rows: number = 20;
  public readonly tileSize: number = 16;
  public scale: number = 2.0;

  // Character sprites
  private characterSprites: Map<string, HTMLImageElement> = new Map();

  // Modern Tilesets (Interiors & Room Builder)
  private interiorsTileset: HTMLImageElement | null = null;
  private roomBuilderTileset: HTMLImageElement | null = null;

  // Agents
  public agents: Map<AgentId, AgentInfo> = new Map();
  public selectedAgentId: AgentId | null = null;
  private hoveredAgentId: AgentId | null = null;

  // Volkan Approval / Rejection Desk Badge
  public volkanDecisionBadge: VolkanDecisionBadge | null = null;

  // Volkan Automatic Sliding Glass Door Progress (0.0 = closed, 1.0 = fully open)
  private volkanDoorProgress: number = 0.0;

  // World state
  public clockSchedule: ClockSchedule | null = null;
  public portfolioData: PortfolioData | null = null;
  public isDarkTheme: boolean = true;
  private animTimer: number = 0;

  // Doorway coordinates for pathfinding (stepping clearly past doorway frames)
  private readonly doors: Record<string, Waypoint> = {
    bist: { x: 6.5, y: 8.8 },
    volkan: { x: 22.0, y: 8.8 },
    nasdaq: { x: 36.5, y: 8.8 },
    mola: { x: 6.0, y: 12.2 },
    fon: { x: 17.5, y: 12.2 },
    haber: { x: 27.5, y: 12.2 },
    emtia: { x: 37.5, y: 12.2 },
  };

  constructor(config: OfficeEngineConfig) {
    this.canvas = config.canvas;
    const context = this.canvas.getContext('2d');
    if (!context) throw new Error('Could not get 2D context');
    this.ctx = context;
    this.onAgentClick = config.onAgentClick;

    this.initAgents();
    this.loadAssets();
    this.bindEvents();
  }

  private initAgents() {
    const list: AgentInfo[] = [
      {
        id: 'volkan',
        name: 'Volkan',
        role: 'Portföy Yöneticisi',
        market: '100.000 TL Portföy',
        gender: 'male',
        spriteBase: 'Adam',
        deskX: 18.0,
        deskY: 5.2,
        currentX: 18.0,
        currentY: 5.2,
        state: 'SITTING',
        direction: 'down',
        shiftStatus: 'ACTIVE_TRADING',
        stats: { winRate: 92, tradesToday: 16, favSymbol: 'DENGELİ MODEL' }
      },
      {
        id: 'cengiz',
        name: 'Cengiz',
        role: 'BIST Kıdemli Analisti',
        market: 'BIST 100',
        gender: 'male',
        spriteBase: 'Bob',
        deskX: 6.5,
        deskY: 5.2,
        currentX: 6.5,
        currentY: 5.2,
        state: 'SITTING',
        direction: 'down',
        shiftStatus: 'ACTIVE_TRADING',
        stats: { winRate: 85, tradesToday: 8, favSymbol: 'THYAO' }
      },
      {
        id: 'asuman',
        name: 'Asuman',
        role: 'NASDAQ & Global Teknoloji',
        market: 'NASDAQ',
        gender: 'female',
        spriteBase: 'Amelia',
        deskX: 36.5,
        deskY: 5.2,
        currentX: 36.5,
        currentY: 5.2,
        state: 'SITTING',
        direction: 'down',
        shiftStatus: 'ACTIVE_TRADING',
        stats: { winRate: 89, tradesToday: 12, favSymbol: 'NVDA' }
      },
      {
        id: 'dogan',
        name: 'Doğan',
        role: 'Fon & Sabit Getiri',
        market: 'TEFAS / Tahvil',
        gender: 'male',
        spriteBase: 'Alex',
        deskX: 17.5,
        deskY: 15.2,
        currentX: 17.5,
        currentY: 15.2,
        state: 'SITTING',
        direction: 'down',
        shiftStatus: 'ACTIVE_TRADING',
        stats: { winRate: 96, tradesToday: 6, favSymbol: 'PPZ' }
      },
      {
        id: 'demir',
        name: 'Demir',
        role: 'Emtia & Değerli Maden',
        market: 'Emtia',
        gender: 'male',
        spriteBase: 'Adam',
        colorTone: 'sepia(0.35) saturate(1.5) hue-rotate(25deg)',
        deskX: 37.5,
        deskY: 15.2,
        currentX: 37.5,
        currentY: 15.2,
        state: 'SITTING',
        direction: 'down',
        shiftStatus: 'ACTIVE_TRADING',
        stats: { winRate: 83, tradesToday: 7, favSymbol: 'ONS ALTIN' }
      },
      {
        id: 'mujde',
        name: 'Müjde',
        role: 'Haberci & İstihbarat',
        market: 'Merkezi Haber Hub',
        gender: 'female',
        spriteBase: 'Amelia',
        deskX: 27.5,
        deskY: 15.2,
        currentX: 27.5,
        currentY: 15.2,
        state: 'SITTING',
        direction: 'down',
        shiftStatus: 'ACTIVE_TRADING',
        stats: { winRate: 98, tradesToday: 34, favSymbol: 'BLOOMBERG' }
      }
    ];

    list.forEach(agent => this.agents.set(agent.id, agent));
  }

  private loadAssets() {
    const loadImage = (src: string): HTMLImageElement => {
      const img = new Image();
      img.src = src;
      return img;
    };

    const charBases = ['Adam', 'Amelia', 'Bob', 'Alex'];
    const types = ['idle_anim', 'run', 'sit', 'phone'];

    charBases.forEach(base => {
      types.forEach(type => {
        const key = `${base}_${type}`;
        this.characterSprites.set(key, loadImage(`/characters/${base}_${type}_16x16.png`));
      });
    });

    // Load Modern Tilesets (Interiors and Room Builder)
    this.interiorsTileset = loadImage('/tiles/Interiors_free_16x16.png');
    this.roomBuilderTileset = loadImage('/tiles/Room_Builder_free_16x16.png');
  }

  public drawTile(
    ctx: CanvasRenderingContext2D,
    tilesetKey: 'interiors' | 'room',
    col: number,
    row: number,
    dx: number,
    dy: number,
    dw: number = 16,
    dh: number = 16,
    tw: number = 16,
    th: number = 16
  ): boolean {
    const img = tilesetKey === 'interiors' ? this.interiorsTileset : this.roomBuilderTileset;
    if (img && img.complete && img.naturalWidth > 0) {
      ctx.drawImage(img, col * 16, row * 16, tw, th, dx, dy, dw, dh);
      return true;
    }
    return false;
  }

  private bindEvents() {
    this.canvas.addEventListener('mousemove', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const mouseX = (e.clientX - rect.left) / this.scale;
      const mouseY = (e.clientY - rect.top) / this.scale;

      let found: AgentId | null = null;
      for (const [id, agent] of this.agents.entries()) {
        if (agent.shiftStatus === 'OUT_OF_OFFICE' || agent.state === 'OFFLINE') continue;

        const ax = agent.currentX * this.tileSize;
        const ay = agent.currentY * this.tileSize;

        // Accurate bounding box covering character and their workstation desk
        const charHit = mouseX >= ax - 14 && mouseX <= ax + 26 && mouseY >= ay - 24 && mouseY <= ay + 20;
        const deskHit = mouseX >= (agent.deskX - 1.8) * this.tileSize &&
                         mouseX <= (agent.deskX + 2.5) * this.tileSize &&
                         mouseY >= (agent.deskY - 1.2) * this.tileSize &&
                         mouseY <= (agent.deskY + 2.5) * this.tileSize;

        if (charHit || deskHit) {
          found = id;
          break;
        }
      }

      // Check room zones on hover
      if (!found) {
        const ts = this.tileSize;
        const ROOM_ZONES: Array<{ agentId: AgentId; x1: number; y1: number; x2: number; y2: number }> = [
          { agentId: 'cengiz',  x1: 1,  y1: 1,  x2: 13, y2: 9  },
          { agentId: 'volkan',  x1: 14, y1: 1,  x2: 30, y2: 9  },
          { agentId: 'asuman',  x1: 31, y1: 1,  x2: 43, y2: 9  },
          { agentId: 'dogan',   x1: 13, y1: 12, x2: 22, y2: 19 },
          { agentId: 'mujde',   x1: 23, y1: 12, x2: 32, y2: 19 },
          { agentId: 'demir',   x1: 33, y1: 12, x2: 43, y2: 19 },
        ];
        for (const zone of ROOM_ZONES) {
          if (
            mouseX >= zone.x1 * ts && mouseX < zone.x2 * ts &&
            mouseY >= zone.y1 * ts && mouseY < zone.y2 * ts
          ) {
            found = zone.agentId;
            break;
          }
        }
      }

      this.hoveredAgentId = found;
      this.canvas.style.cursor = found ? 'pointer' : 'default';
    });

    this.canvas.addEventListener('click', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const mouseX = (e.clientX - rect.left) / this.scale;
      const mouseY = (e.clientY - rect.top) / this.scale;
      const ts = this.tileSize;

      // Room zones in TILE coordinates (cols × rows). Click anywhere in a room → open that agent's drawer.
      const ROOM_ZONES: Array<{ agentId: AgentId; x1: number; y1: number; x2: number; y2: number }> = [
        { agentId: 'cengiz',  x1: 1,  y1: 1,  x2: 13, y2: 9  },
        { agentId: 'volkan',  x1: 14, y1: 1,  x2: 30, y2: 9  },
        { agentId: 'asuman',  x1: 31, y1: 1,  x2: 43, y2: 9  },
        { agentId: 'dogan',   x1: 13, y1: 12, x2: 22, y2: 19 },
        { agentId: 'mujde',   x1: 23, y1: 12, x2: 32, y2: 19 },
        { agentId: 'demir',   x1: 33, y1: 12, x2: 43, y2: 19 },
      ];

      // Mola room (cols 1-12, rows 12-19): clicking arcade sends random active agent
      const inMola = mouseX >= 1 * ts && mouseX < 12 * ts && mouseY >= 12 * ts && mouseY < 19 * ts;
      if (inMola) {
        const activeInOffice = Array.from(this.agents.values()).filter(a => a.shiftStatus !== 'OUT_OF_OFFICE' && a.state !== 'OFFLINE');
        if (activeInOffice.length > 0) {
          const luckyAgent = activeInOffice[Math.floor(Math.random() * activeInOffice.length)];
          this.triggerArcadePlay(luckyAgent.id);
        }
        return;
      }

      // Check room zones
      for (const zone of ROOM_ZONES) {
        if (
          mouseX >= zone.x1 * ts && mouseX < zone.x2 * ts &&
          mouseY >= zone.y1 * ts && mouseY < zone.y2 * ts
        ) {
          this.selectedAgentId = zone.agentId;
          this.onAgentClick(zone.agentId);
          return;
        }
      }
    });
  }


  // --- Strict Waypoint Pathfinding (NO Walking Through Walls) ---
  private getClosestDoor(pos: Waypoint): Waypoint {
    if (pos.y <= 9.0) {
      // Top rooms
      if (pos.x <= 13.5) return this.doors.bist;
      if (pos.x <= 30.5) return this.doors.volkan;
      return this.doors.nasdaq;
    } else if (pos.y >= 12.0) {
      // Bottom rooms
      if (pos.x <= 12.5) return this.doors.mola;
      if (pos.x <= 22.5) return this.doors.fon;
      if (pos.x <= 32.5) return this.doors.haber;
      return this.doors.emtia;
    }
    // Already in corridor (Y: 9.0 to 12.0)
    return { x: pos.x, y: 10.5 };
  }

  private buildPath(start: Waypoint, dest: Waypoint): Waypoint[] {
    const hallwayY = 10.5;
    const startDoor = this.getClosestDoor(start);
    const destDoor = this.getClosestDoor(dest);

    // If within same room, move directly
    if (Math.abs(startDoor.x - destDoor.x) < 0.5 && Math.abs(startDoor.y - destDoor.y) < 0.5) {
      return [{ x: dest.x, y: dest.y }];
    }

    const path: Waypoint[] = [];
    const isInRoom = start.y < 9.0 || start.y > 12.0;

    if (isInRoom) {
      path.push({ x: startDoor.x, y: startDoor.y }); // Exit through room doorway
      path.push({ x: startDoor.x, y: hallwayY });   // Step into corridor center
    } else {
      path.push({ x: start.x, y: hallwayY });
    }

    // Walk horizontally down the hallway
    path.push({ x: destDoor.x, y: hallwayY });

    const isDestInRoom = dest.y < 9.0 || dest.y > 12.0;
    if (isDestInRoom) {
      path.push({ x: destDoor.x, y: destDoor.y }); // Step through target doorway
    }
    path.push({ x: dest.x, y: dest.y });            // Walk to final spot

    return path;
  }

  public setClockSchedule(schedule: ClockSchedule) {
    this.clockSchedule = schedule;
    if (schedule && schedule.agents) {
      for (const [id, data] of Object.entries(schedule.agents)) {
        const ag = this.agents.get(id as AgentId);
        if (ag) {
          ag.shiftStatus = data.status;
          if (data.status === 'OUT_OF_OFFICE') {
            ag.state = 'OFFLINE';
            ag.speechBubble = undefined; // Never show bubbles when out of office
            ag.waypoints = undefined;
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
      expires_at: Date.now() + 6500
    };
  }

  public showSpeechBubble(agentId: AgentId, text: string, category: 'news' | 'decision' | 'arcade' | 'analysis' = 'analysis', durationMs = 6000) {
    const agent = this.agents.get(agentId);
    if (!agent || agent.shiftStatus === 'OUT_OF_OFFICE' || agent.state === 'OFFLINE') {
      return; // Strictly suppress speech bubbles if agent is out of office
    }
    agent.speechBubble = {
      text,
      expiresAt: Date.now() + durationMs,
      category
    };
  }

  public triggerNewsDelivery(targetAgentId: AgentId, headline: string) {
    const mujde = this.agents.get('mujde');
    const target = this.agents.get(targetAgentId);
    if (!mujde || !target) return;
    if (mujde.shiftStatus === 'OUT_OF_OFFICE' || mujde.state === 'OFFLINE') return;

    this.showSpeechBubble('mujde', `Sıcak Haber! ${headline.slice(0, 30)}...`, 'news', 4500);

    // Deliver news: Müjde exits newsroom -> corridor -> walks to target desk front
    const dest = {
      x: target.deskX + (target.deskX > 22 ? -1.8 : 1.8),
      y: target.deskY + 1.2
    };

    mujde.waypoints = this.buildPath({ x: mujde.currentX, y: mujde.currentY }, dest);
    mujde.state = 'WALKING';

    setTimeout(() => {
      if (target.shiftStatus !== 'OUT_OF_OFFICE' && target.state !== 'OFFLINE') {
        this.showSpeechBubble(targetAgentId, `İnceliyorum! (${headline.slice(0, 24)}...)`, 'analysis', 5000);
      }
      // Müjde returns to her desk
      mujde.waypoints = this.buildPath({ x: mujde.currentX, y: mujde.currentY }, { x: mujde.deskX, y: mujde.deskY });
      mujde.state = 'WALKING';
    }, 5500);
  }

  public triggerArcadePlay(agentId: AgentId) {
    const agent = this.agents.get(agentId);
    if (!agent || agent.shiftStatus === 'OUT_OF_OFFICE' || agent.state === 'OFFLINE') return;

    this.showSpeechBubble(agentId, '🕹️ Mola! Yüksek skoru tazelemeye gidiyorum!', 'arcade', 4000);

    // Target spot: precisely in front of the arcade cabinet controls (X: 4.3, Y: 15.8)
    const arcadeSpot = { x: 4.3, y: 15.8 };
    const molaDoor = this.doors.mola; // { x: 6.0, y: 12.2 }
    const hallwayY = 10.5;

    // Build explicit waypoint path:
    // start -> own door -> corridor (hallwayY) -> mola door -> arcade controls
    const start = { x: agent.currentX, y: agent.currentY };
    const ownDoor = this.getClosestDoor(start);
    const path: Array<{ x: number; y: number }> = [];

    const inCorridorOrMola = start.y >= 9.0 && start.y <= 12.0;
    if (!inCorridorOrMola) {
      if (Math.abs(ownDoor.x - molaDoor.x) > 0.5 || Math.abs(ownDoor.y - molaDoor.y) > 0.5) {
        path.push({ x: ownDoor.x, y: ownDoor.y });   // exit own room
        path.push({ x: ownDoor.x, y: hallwayY });      // step into corridor
      }
    }

    // Walk along corridor to mola doorway X
    path.push({ x: molaDoor.x, y: hallwayY });
    // Step through mola doorway into room
    path.push({ x: molaDoor.x, y: molaDoor.y });
    // Walk directly to arcade controls
    path.push({ x: arcadeSpot.x, y: arcadeSpot.y });

    agent.waypoints = path;
    agent.state = 'WALKING';
  }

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
  }

  private loop(currentTime: number) {
    if (!this.isRunning) return;
    const dt = (currentTime - this.lastTime) / 1000;
    this.lastTime = currentTime;

    this.update(dt);
    this.render();

    this.animationFrameId = requestAnimationFrame((t) => this.loop(t));
  }

  private update(dt: number) {
    this.animTimer += dt;

    // 1. Automatic Sliding Glass Door for Volkan's Office:
    // Doorway is at (22.0, 9.0). Check if any moving agent is within 2.4 tiles
    let agentNearVolkanDoor = false;
    this.agents.forEach((agent) => {
      if (agent.state === 'WALKING') {
        const dist = Math.hypot(agent.currentX - 22.0, agent.currentY - 9.0);
        if (dist < 2.4) agentNearVolkanDoor = true;
      }
    });

    if (agentNearVolkanDoor) {
      this.volkanDoorProgress = Math.min(1.0, this.volkanDoorProgress + dt * 3.5);
    } else {
      this.volkanDoorProgress = Math.max(0.0, this.volkanDoorProgress - dt * 2.5);
    }

    // 2. Update agent waypoint path navigation
    this.agents.forEach((agent) => {
      if (agent.shiftStatus === 'OUT_OF_OFFICE') {
        agent.state = 'OFFLINE';
        agent.speechBubble = undefined;
        return;
      }

      if (agent.state === 'WALKING' && agent.waypoints && agent.waypoints.length > 0) {
        const nextTarget = agent.waypoints[0];
        const dx = nextTarget.x - agent.currentX;
        const dy = nextTarget.y - agent.currentY;
        const dist = Math.hypot(dx, dy);

        if (dist < 0.15) {
          // Arrived at current waypoint
          agent.currentX = nextTarget.x;
          agent.currentY = nextTarget.y;
          agent.waypoints.shift();

          if (agent.waypoints.length === 0) {
            // Arrived at final destination:
            // Check if back at desk
            if (Math.abs(agent.currentX - agent.deskX) < 0.3 && Math.abs(agent.currentY - agent.deskY) < 0.3) {
              agent.state = 'SITTING';
              agent.direction = 'down';
            }
            // Check if arrived at arcade cabinet (4.3, 15.8)
            else if (Math.hypot(agent.currentX - 4.3, agent.currentY - 15.8) < 0.6) {
              agent.state = 'PLAYING_ARCADE';
              agent.direction = 'up'; // Face UP directly at the arcade cabinet screen
              agent.actionEndTime = Date.now() + 6500; // Play for 6.5 seconds
              this.showSpeechBubble(agent.id, '👾 Kombo! 104,200 Puan!', 'arcade', 4500);
            } else {
              agent.state = 'IDLE';
              agent.direction = 'down';
            }
          }
        } else {
          // Move towards current waypoint
          const speed = 2.6 * dt;
          agent.currentX += (dx / dist) * Math.min(speed, dist);
          agent.currentY += (dy / dist) * Math.min(speed, dist);

          if (Math.abs(dx) > Math.abs(dy)) {
            agent.direction = dx > 0 ? 'right' : 'left';
          } else {
            agent.direction = dy > 0 ? 'down' : 'up';
          }
        }
      }

      // Check if arcade playtime has concluded -> walk back to desk
      if (agent.state === 'PLAYING_ARCADE' && agent.actionEndTime && Date.now() > agent.actionEndTime) {
        agent.actionEndTime = undefined;
        agent.waypoints = this.buildPath({ x: agent.currentX, y: agent.currentY }, { x: agent.deskX, y: agent.deskY });
        agent.state = 'WALKING';
      }

      // Expire speech bubbles
      if (agent.speechBubble && Date.now() > agent.speechBubble.expiresAt) {
        agent.speechBubble = undefined;
      }
    });

    // Expire Volkan decision badge
    if (this.volkanDecisionBadge && Date.now() > this.volkanDecisionBadge.expires_at) {
      this.volkanDecisionBadge = null;
    }
  }

  private render() {
    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = false;

    ctx.save();
    ctx.scale(this.scale, this.scale);

    // 1. Clear background
    ctx.fillStyle = this.isDarkTheme ? '#0b0f19' : '#e2e8f0';
    ctx.fillRect(0, 0, this.cols * this.tileSize, this.rows * this.tileSize);

    // 2. Render Distinct Department Room Flooring
    this.renderRoomFloors(ctx);

    // 3. Render Room Partition Walls & Doorway Openings
    this.renderPartitionWalls(ctx);

    // 4. Render Corridor (Luxury Marble Diamond Inlay & Brass Trim)
    this.renderCorridor(ctx);

    // 5. Render Central Wall Screen (Live Portfolio Equity Curve in Volkan's Suite)
    this.renderLiveWallScreen(ctx);

    // 6. Render Room Furnishings: Windows, Cabinets, Printers, Volkan Meeting Table
    this.renderRoomFurnishings(ctx);

    // 7. Render Chairs (Drawn behind characters)
    this.renderDeskChairs(ctx);

    // 8. Render Characters (Sitting / Walking / Arcade)
    this.renderCharacters(ctx);

    // 9. Render Desk Tabletop & Accessories (Drawn IN FRONT of sitting characters so legs are hidden behind desk)
    this.renderDeskTabletopsAndAccessories(ctx);

    // 10. Render Volkan Desk Decision Badge (Pixelart ONAY/RET kutusu)
    this.renderVolkanDecisionBadge(ctx);

    // 11. Render Speech Bubbles (Only active, in-office agents)
    this.renderSpeechBubbles(ctx);

    // 12. Render Ambient Lighting Overlay
    this.renderLightingOverlay(ctx);

    ctx.restore();
  }

  private renderRoomFloors(ctx: CanvasRenderingContext2D) {
    const ts = this.tileSize;

    // --- 1. Top Rooms: Dedicated Back Walls (Y: 0 to 3.2 * ts) ---
    // Room 1 (BIST): Warm Oak Wood Paneled Wall
    this.drawWallPanels(ctx, 1 * ts, 0, 12 * ts, 3.2 * ts, this.isDarkTheme ? '#1e2330' : '#dbe1e8', this.isDarkTheme ? '#2a3142' : '#cbd5e1');
    // Room 2 (Volkan): Luxury Executive Walnut Wall with acoustic slat texture
    this.drawWallPanels(ctx, 14 * ts, 0, 16 * ts, 3.2 * ts, this.isDarkTheme ? '#18110c' : '#dec7b2', this.isDarkTheme ? '#261b13' : '#d0b59c');
    // Room 3 (NASDAQ): High-tech Cyber Slate Back Wall
    this.drawWallPanels(ctx, 31 * ts, 0, 12 * ts, 3.2 * ts, this.isDarkTheme ? '#0b1324' : '#d1d8e0', this.isDarkTheme ? '#15213b' : '#c3ccd6');

    // Baseboard (Süpürgelik) dividing wall from floor for top rooms
    ctx.fillStyle = this.isDarkTheme ? '#0f172a' : '#475569';
    ctx.fillRect(1 * ts, 3.1 * ts, 42 * ts, 2);
    ctx.fillStyle = this.isDarkTheme ? '#334155' : '#94a3b8';
    ctx.fillRect(1 * ts, 3.1 * ts, 42 * ts, 0.7);

    // --- 2. Top Rooms: Floors starting below the wall (Y: 3.2 * ts to 9.0 * ts) ---
    // Room 1: BIST Room Floor - Oak parquet
    this.drawParquetFloor(ctx, 1 * ts, 3.2 * ts, 12 * ts, 5.8 * ts, this.isDarkTheme ? '#1e1b18' : '#e2d5c5', this.isDarkTheme ? '#2a241f' : '#edd8c5');

    // Room 2: Volkan's Executive Suite Floor - Executive Mahogany Parquet
    this.drawParquetFloor(ctx, 14 * ts, 3.2 * ts, 16 * ts, 5.8 * ts, this.isDarkTheme ? '#1f130b' : '#d8b99c', this.isDarkTheme ? '#2d1b10' : '#e2c6ac');

    // Room 3: NASDAQ Room Floor - High-tech Slate Tiles
    this.drawGridTiles(ctx, 31 * ts, 3.2 * ts, 12 * ts, 5.8 * ts, this.isDarkTheme ? '#0f172a' : '#cbd5e1', this.isDarkTheme ? '#1e293b' : '#e2e8f0');

    // --- 3. Bottom Rooms: Back Walls (Y: 12.0 * ts to 13.5 * ts) ---
    this.drawWallPanels(ctx, 1 * ts, 12.0 * ts, 11 * ts, 1.5 * ts, this.isDarkTheme ? '#111827' : '#e5e7eb', this.isDarkTheme ? '#1f2937' : '#d1d5db');
    this.drawWallPanels(ctx, 13 * ts, 12.0 * ts, 9 * ts, 1.5 * ts, this.isDarkTheme ? '#1a130f' : '#edd8c7', this.isDarkTheme ? '#281d17' : '#dfc6b3');
    this.drawWallPanels(ctx, 23 * ts, 12.0 * ts, 9 * ts, 1.5 * ts, this.isDarkTheme ? '#0f1b2b' : '#d9e4ec', this.isDarkTheme ? '#192b42' : '#c9d8e2');
    this.drawWallPanels(ctx, 33 * ts, 12.0 * ts, 10 * ts, 1.5 * ts, this.isDarkTheme ? '#1a150e' : '#ebdecb', this.isDarkTheme ? '#2a2014' : '#decbbe');

    // Baseboard for bottom rooms
    ctx.fillStyle = this.isDarkTheme ? '#0f172a' : '#475569';
    ctx.fillRect(1 * ts, 13.4 * ts, 42 * ts, 2);

    // --- 4. Bottom Rooms: Floors starting below the wall (Y: 13.5 * ts to 19.0 * ts) ---
    // Room 4: Arcade & Mola Salonu (Bottom Left: cols 1-12, rows 13.5-19) - Retro Checkered Diner Tiles
    this.drawCheckeredFloor(ctx, 1 * ts, 13.5 * ts, 11 * ts, 5.5 * ts, this.isDarkTheme ? '#090d16' : '#ffffff', this.isDarkTheme ? '#1e293b' : '#334155');

    // Room 5: TEFAS & Fon Odası (Bottom Center-Left: cols 13-22, rows 13.5-19) - Cherrywood
    this.drawParquetFloor(ctx, 13 * ts, 13.5 * ts, 9 * ts, 5.5 * ts, this.isDarkTheme ? '#241209' : '#e8cbb5', this.isDarkTheme ? '#31180c' : '#f1d7c4');

    // Room 6: Merkezi Haber & İstihbarat Odası (Bottom Center: cols 23-32, rows 13.5-19) - Modern Blue Granite
    this.drawGridTiles(ctx, 23 * ts, 13.5 * ts, 9 * ts, 5.5 * ts, this.isDarkTheme ? '#131b26' : '#dde3ea', this.isDarkTheme ? '#1e2d40' : '#e9eef4');

    // Room 7: Emtia & Madenler Odası (Bottom Right: cols 33-43, rows 13.5-19) - Bronze Amber Slate
    this.drawParquetFloor(ctx, 33 * ts, 13.5 * ts, 10 * ts, 5.5 * ts, this.isDarkTheme ? '#241a0e' : '#e5d0b8', this.isDarkTheme ? '#352512' : '#ebdcc9');
  }

  private drawWallPanels(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, bg: string, stripe: string) {
    ctx.fillStyle = bg;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = stripe;
    for (let px = x + 16; px < x + w; px += 24) {
      ctx.fillRect(px, y, 1, h);
    }
  }

  private drawParquetFloor(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, c1: string, c2: string, isExecutive: boolean = false) {
    if (this.roomBuilderTileset && this.roomBuilderTileset.complete && this.roomBuilderTileset.naturalWidth > 0) {
      const baseCol = isExecutive ? 4 : 0;
      for (let py = y; py < y + h; py += 16) {
        for (let px = x; px < x + w; px += 16) {
          const colOffset = Math.floor((px - x) / 16) % 4;
          const drawW = Math.min(16, x + w - px);
          const drawH = Math.min(16, y + h - py);
          this.drawTile(ctx, 'room', baseCol + colOffset, 4, px, py, drawW, drawH, drawW, drawH);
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

  private drawGridTiles(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, bg: string, border: string) {
    if (this.roomBuilderTileset && this.roomBuilderTileset.complete && this.roomBuilderTileset.naturalWidth > 0) {
      for (let py = y; py < y + h; py += 16) {
        for (let px = x; px < x + w; px += 16) {
          const colOffset = Math.floor((px - x) / 16) % 4;
          const drawW = Math.min(16, x + w - px);
          const drawH = Math.min(16, y + h - py);
          this.drawTile(ctx, 'room', colOffset, 5, px, py, drawW, drawH, drawW, drawH);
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

  private drawCheckeredFloor(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, c1: string, c2: string) {
    if (this.roomBuilderTileset && this.roomBuilderTileset.complete && this.roomBuilderTileset.naturalWidth > 0) {
      for (let py = y; py < y + h; py += 16) {
        for (let px = x; px < x + w; px += 16) {
          const colOffset = Math.floor((px - x) / 16) % 4;
          const drawW = Math.min(16, x + w - px);
          const drawH = Math.min(16, y + h - py);
          this.drawTile(ctx, 'room', colOffset, 6, px, py, drawW, drawH, drawW, drawH);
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

  private renderPartitionWalls(ctx: CanvasRenderingContext2D) {
    const ts = this.tileSize;
    const wallCol = this.isDarkTheme ? '#1e293b' : '#64748b';
    const wallTop = this.isDarkTheme ? '#334155' : '#94a3b8';

    // Top Exterior Wall Header
    ctx.fillStyle = wallCol;
    ctx.fillRect(0, 0, this.cols * ts, ts);
    ctx.fillStyle = wallTop;
    ctx.fillRect(0, 0, this.cols * ts, 3);

    // Vertical Divider 1: BIST / Volkan (col 13 to 14)
    this.drawVerticalPartition(ctx, 13 * ts, 0, 9 * ts);

    // Vertical Divider 2: Volkan / NASDAQ (col 30 to 31)
    this.drawVerticalPartition(ctx, 30 * ts, 0, 9 * ts);

    // Horizontal Middle Walls (row 9) with door gaps
    this.drawHorizontalWallWithDoor(ctx, 1 * ts, 9 * ts, 12 * ts, 5.5 * ts, 2.5 * ts);
    // Volkan doorway (Automatic sliding glass door)
    this.drawHorizontalWallWithDoor(ctx, 14 * ts, 9 * ts, 16 * ts, 20.5 * ts, 3.0 * ts);
    this.drawHorizontalWallWithDoor(ctx, 31 * ts, 9 * ts, 12 * ts, 35.5 * ts, 2.5 * ts);

    // Horizontal Bottom Room Top Walls (row 12) with door gaps
    this.drawHorizontalWallWithDoor(ctx, 1 * ts, 12 * ts, 11 * ts, 5.0 * ts, 2.5 * ts);
    this.drawHorizontalWallWithDoor(ctx, 13 * ts, 12 * ts, 9 * ts, 16.5 * ts, 2.5 * ts);
    this.drawHorizontalWallWithDoor(ctx, 23 * ts, 12 * ts, 9 * ts, 26.5 * ts, 2.5 * ts);
    this.drawHorizontalWallWithDoor(ctx, 33 * ts, 12 * ts, 10 * ts, 36.5 * ts, 2.5 * ts);

    // Vertical Divider bottom rooms
    this.drawVerticalPartition(ctx, 12 * ts, 12 * ts, 8 * ts);
    this.drawVerticalPartition(ctx, 22 * ts, 12 * ts, 8 * ts);
    this.drawVerticalPartition(ctx, 32 * ts, 12 * ts, 8 * ts);

    // Render Volkan Automatic Sliding Glass Door at (col 20.5 to 23.5, row 9)
    this.renderVolkanSlidingGlassDoor(ctx);
  }

  private drawVerticalPartition(ctx: CanvasRenderingContext2D, x: number, y: number, h: number) {
    ctx.fillStyle = this.isDarkTheme ? '#1e293b' : '#64748b';
    ctx.fillRect(x, y, 4, h);
    ctx.fillStyle = this.isDarkTheme ? '#334155' : '#94a3b8';
    ctx.fillRect(x, y, 1, h);
  }

  private drawHorizontalWallWithDoor(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, doorX: number, doorW: number) {
    const wallCol = this.isDarkTheme ? '#1e293b' : '#64748b';
    const trimCol = this.isDarkTheme ? '#334155' : '#94a3b8';

    // Left segment
    const leftW = Math.max(0, doorX - x);
    if (leftW > 0) {
      ctx.fillStyle = wallCol;
      ctx.fillRect(x, y, leftW, 4);
      ctx.fillStyle = trimCol;
      ctx.fillRect(x, y, leftW, 1);
    }

    // Right segment
    const rightX = doorX + doorW;
    const rightW = Math.max(0, (x + w) - rightX);
    if (rightW > 0) {
      ctx.fillStyle = wallCol;
      ctx.fillRect(rightX, y, rightW, 4);
      ctx.fillStyle = trimCol;
      ctx.fillRect(rightX, y, rightW, 1);
    }

    // Floor doorway transition trim
    ctx.fillStyle = this.isDarkTheme ? '#0284c7' : '#38bdf8';
    ctx.fillRect(doorX + 2, y + 1, doorW - 4, 2);
  }

  private renderVolkanSlidingGlassDoor(ctx: CanvasRenderingContext2D) {
    const ts = this.tileSize;
    const doorX = 20.5 * ts;
    const doorY = 9.0 * ts;
    const doorW = 3.0 * ts; // 48px
    const halfW = doorW / 2;

    const slideOffset = this.volkanDoorProgress * (halfW - 2);

    ctx.save();

    // Top aluminum rail header & motion sensor
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(doorX - 2, doorY - 3, doorW + 4, 3);
    ctx.fillStyle = '#38bdf8'; // Aluminum highlight
    ctx.fillRect(doorX - 2, doorY - 3, doorW + 4, 1);

    // Cyan motion sensor LED in middle (blinks when motion detected)
    const sensorColor = this.volkanDoorProgress > 0.05 ? '#22c55e' : '#0284c7';
    ctx.fillStyle = sensorColor;
    ctx.fillRect(doorX + halfW - 2, doorY - 4, 4, 2);

    // Left sliding glass panel
    const leftX = doorX - slideOffset;
    ctx.fillStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.fillRect(leftX, doorY - 2, halfW - 1, 6);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 0.8;
    ctx.strokeRect(leftX, doorY - 2, halfW - 1, 6);

    // Silver vertical handle
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(leftX + halfW - 3, doorY - 1, 1, 4);

    // Right sliding glass panel
    const rightX = doorX + halfW + slideOffset;
    ctx.fillStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.fillRect(rightX + 1, doorY - 2, halfW - 1, 6);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 0.8;
    ctx.strokeRect(rightX + 1, doorY - 2, halfW - 1, 6);

    // Silver vertical handle
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(rightX + 2, doorY - 1, 1, 4);

    ctx.restore();
  }

  private renderCorridor(ctx: CanvasRenderingContext2D) {
    const ts = this.tileSize;
    const cx = 0;
    const cy = 9 * ts;
    const cw = 44 * ts;
    const ch = 3 * ts;

    // 1. Polished Italian Marble with Diamond Inlays
    ctx.fillStyle = this.isDarkTheme ? '#0f172a' : '#f8fafc';
    ctx.fillRect(cx, cy, cw, ch);

    // Diamond inlays along corridor length
    for (let px = 8; px < cw; px += 24) {
      ctx.fillStyle = this.isDarkTheme ? '#1e293b' : '#e2e8f0';
      ctx.beginPath();
      ctx.moveTo(px, cy + ch / 2 - 8);
      ctx.lineTo(px + 8, cy + ch / 2);
      ctx.lineTo(px, cy + ch / 2 + 8);
      ctx.lineTo(px - 8, cy + ch / 2);
      ctx.closePath();
      ctx.fill();

      // Brass geometric dot in center
      ctx.fillStyle = '#d97706';
      ctx.fillRect(px - 1, cy + ch / 2 - 1, 2, 2);
    }

    // 2. Ornate Royal Red Carpet Runner through hallway center
    const runnerY = cy + 8;
    const runnerH = ch - 16;
    ctx.fillStyle = this.isDarkTheme ? '#450a0a' : '#881337';
    ctx.fillRect(cx, runnerY, cw, runnerH);

    // Braided Gold Borders
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(cx, runnerY, cw, 1);
    ctx.fillRect(cx, runnerY + runnerH - 1, cw, 1);

    // Fringe texture
    for (let fx = 0; fx < cw; fx += 6) {
      ctx.fillStyle = '#d97706';
      ctx.fillRect(fx, runnerY - 1, 2, 1);
      ctx.fillRect(fx, runnerY + runnerH, 2, 1);
    }

    // Room Entrance Signs at Doorways
    this.drawRoomSign(ctx, 5.5 * ts, 9.2 * ts, 'BIST 100 MASASI', '#ef4444');
    this.drawRoomSign(ctx, 20.5 * ts, 9.2 * ts, 'PORTFÖY YÖNETİCİSİ - VOLKAN', '#38bdf8');
    this.drawRoomSign(ctx, 35.5 * ts, 9.2 * ts, 'NASDAQ & TEKNOLOJİ', '#a855f7');

    this.drawRoomSign(ctx, 5.0 * ts, 11.5 * ts, 'MOLA & ARCADE', '#ec4899');
    this.drawRoomSign(ctx, 16.5 * ts, 11.5 * ts, 'TEFAS & FONLAR', '#10b981');
    this.drawRoomSign(ctx, 26.5 * ts, 11.5 * ts, 'HABER MERKEZİ', '#06b6d4');
    this.drawRoomSign(ctx, 36.5 * ts, 11.5 * ts, 'EMTİA & MADEN', '#f59e0b');

    // Plants in hallway
    this.drawPlant(ctx, 2 * ts, 10.5 * ts);
    this.drawPlant(ctx, 13 * ts, 10.5 * ts);
    this.drawPlant(ctx, 30.5 * ts, 10.5 * ts);
    this.drawPlant(ctx, 42 * ts, 10.5 * ts);
  }

  private drawRoomSign(ctx: CanvasRenderingContext2D, x: number, y: number, text: string, color: string) {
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

  private renderLiveWallScreen(ctx: CanvasRenderingContext2D) {
    const ts = this.tileSize;
    // Compact size centered on Volkan's office back wall
    const sx = 20.0 * ts;
    const sy = 0.8 * ts;
    const sw = 5.6 * ts;
    const sh = 2.2 * ts;

    // Bezel
    ctx.fillStyle = '#020617';
    ctx.fillRect(sx, sy, sw, sh);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1;
    ctx.strokeRect(sx, sy, sw, sh);

    // Screen Title Bar
    ctx.fillStyle = '#0369a1';
    ctx.fillRect(sx + 1, sy + 1, sw - 2, 6);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 4px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('PORTFÖY CANLI', sx + 3, sy + 5);

    const totalVal = this.portfolioData?.total_value || 102450;
    const pnl = this.portfolioData?.daily_pnl || 2.45;
    ctx.textAlign = 'right';
    ctx.fillStyle = '#34d399';
    ctx.fillText(`₺${totalVal.toLocaleString('tr-TR')} (+%${pnl})`, sx + sw - 3, sy + 5);

    // Chart Canvas Area
    const chartX = sx + 2;
    const chartY = sy + 7;
    const chartW = sw - 4;
    const chartH = sh - 8;

    ctx.fillStyle = '#090d16';
    ctx.fillRect(chartX, chartY, chartW, chartH);

    // Grid lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 0.5;
    for (let i = 1; i < 3; i++) {
      const gy = chartY + (chartH / 3) * i;
      ctx.beginPath();
      ctx.moveTo(chartX, gy);
      ctx.lineTo(chartX + chartW, gy);
      ctx.stroke();
    }

    const history = this.portfolioData?.chart_history || [98400, 99100, 99600, 100000, 100450, 101100, 101850, 102450];
    const minVal = Math.min(...history) * 0.995;
    const maxVal = Math.max(...history) * 1.005;

    // Draw Line & Area Fill
    ctx.beginPath();
    history.forEach((val, idx) => {
      const px = chartX + (idx / Math.max(1, history.length - 1)) * chartW;
      const py = chartY + chartH - ((val - minVal) / Math.max(1, maxVal - minVal)) * chartH;
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });

    const lastX = chartX + chartW;
    const lastY = chartY + chartH - ((history[history.length - 1] - minVal) / Math.max(1, maxVal - minVal)) * chartH;

    // Gradient fill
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

    // Line stroke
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

    // Pulse dot
    const pulseR = 1.6 + Math.sin(this.animTimer * 6) * 0.6;
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(lastX, lastY, pulseR, 0, Math.PI * 2);
    ctx.fill();

    // World clocks - mounted cleanly on Volkan's back wall flanking the screen
    this.drawMiniClock(ctx, sx - 26, sy + 1, 'İSTANBUL', this.clockSchedule?.time_str?.slice(0, 5) || '14:30');
    this.drawMiniClock(ctx, sx + sw + 4, sy + 1, 'NEW YORK', '07:30');
  }

  private drawMiniClock(ctx: CanvasRenderingContext2D, x: number, y: number, city: string, timeStr: string) {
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

  private renderRoomFurnishings(ctx: CanvasRenderingContext2D) {
    const ts = this.tileSize;

    // 1. High-rise Skyline Windows mounted ON BACK WALLS (Y: 0.8 * ts to 2.8 * ts)
    // BIST Window
    this.drawSkylineWindow(ctx, 2.5 * ts, 0.8 * ts, 3.8 * ts, 2.0 * ts);
    // Volkan's Executive Suite Window
    this.drawSkylineWindow(ctx, 27.5 * ts, 0.8 * ts, 2.6 * ts, 2.0 * ts);
    // NASDAQ Window
    this.drawSkylineWindow(ctx, 32.5 * ts, 0.8 * ts, 3.8 * ts, 2.0 * ts);

    // 2. Room 1 (BIST):
    // Office cabinet on floor
    this.drawOfficeCabinet(ctx, 1.2 * ts, 3.6 * ts, 1.6 * ts, 4.0 * ts);
    // Whiteboard mounted on back wall
    this.drawWhiteboard(ctx, 7.5 * ts, 0.8 * ts, 'BIST 100 GÖRÜNÜM');
    // Multifunction Laser Printer on floor
    this.drawLaserPrinterFax(ctx, 11.2 * ts, 3.4 * ts, 'BIST-FAX');

    // 3. Room 2 (Volkan's Executive Suite):
    // Filing cabinet placed at lower-left of suite, 42px away from Istanbul clock
    this.drawOfficeCabinet(ctx, 14.2 * ts, 4.2 * ts, 1.6 * ts, 3.5 * ts);
    // Large Executive Conference / Meeting Table with 6 chairs
    this.drawVolkanConferenceTable(ctx, 24.8 * ts, 4.6 * ts);

    // 4. Room 3 (NASDAQ):
    // Server Rack & High-rise Ticker Board
    this.drawServerRack(ctx, 41.2 * ts, 1.0 * ts, 'NASDAQ-L2');
    this.drawLaserPrinterFax(ctx, 38.5 * ts, 3.4 * ts, 'SEC-FAX');
    this.drawOfficeCabinet(ctx, 41.2 * ts, 4.6 * ts, 1.5 * ts, 3.5 * ts);

    // 5. Room 4 (Mola & Arcade):
    // Arcade Cabinet precisely at X: 3.5, Y: 13.5
    this.drawArcadeMachine(ctx, 3.5 * ts, 13.5 * ts);
    this.drawCoffeeBar(ctx, 7.0 * ts, 13.5 * ts);
    this.drawWaterCooler(ctx, 10.0 * ts, 13.5 * ts);
    this.drawVelvetSofa(ctx, 6.5 * ts, 16.5 * ts);

    // 6. Room 5 (TEFAS / Fon):
    this.drawOfficeCabinet(ctx, 13.2 * ts, 14.0 * ts, 1.6 * ts, 3.8 * ts);
    this.drawLaserPrinterFax(ctx, 20.5 * ts, 14.0 * ts, 'TEFAS-PRT');

    // 7. Room 6 (Müjde - Haber Merkezi):
    this.drawNewsRadarWall(ctx, 24.5 * ts, 13.2 * ts);
    this.drawLaserPrinterFax(ctx, 30.5 * ts, 14.0 * ts, 'REUTERS-FAX');

    // 8. Room 7 (Demir - Emtia):
    this.drawGoldSafe(ctx, 40.5 * ts, 14.0 * ts);
    this.drawOfficeCabinet(ctx, 33.2 * ts, 14.0 * ts, 1.6 * ts, 3.8 * ts);

    // 9. Lush Potted Indoor Plants (Monstera / Ficus) from Modern Interiors
    this.drawPottedPlant(ctx, 1.5 * ts, 7.0 * ts);
    this.drawPottedPlant(ctx, 14.5 * ts, 1.2 * ts);
    this.drawPottedPlant(ctx, 29.2 * ts, 1.2 * ts);
    this.drawPottedPlant(ctx, 41.5 * ts, 7.0 * ts);
    this.drawPottedPlant(ctx, 1.5 * ts, 16.5 * ts);
    this.drawPottedPlant(ctx, 31.0 * ts, 16.5 * ts);
  }


  // --- Depth Sorted Desk & Character Rendering ---

  private renderDeskChairs(ctx: CanvasRenderingContext2D) {
    // Draws ergonomic desk chairs behind characters
    const ts = this.tileSize;
    this.agents.forEach((agent) => {
      const cx = agent.deskX * ts;
      const cy = agent.deskY * ts;
      const isExec = agent.id === 'volkan';

      if (this.interiorsTileset && this.interiorsTileset.complete && this.interiorsTileset.naturalWidth > 0) {
        // Draw real executive/swivel chair from Modern Interiors (row 32, col 6, 16x24)
        this.drawTile(ctx, 'interiors', 6, 32, cx - 8, cy - 12, 16, 24, 16, 24);
        return;
      }

      // Office Swivel Chair Backrest Fallback
      ctx.fillStyle = isExec ? '#1e293b' : '#334155';
      ctx.fillRect(cx - 7, cy - 8, 14, 12);
      ctx.fillStyle = isExec ? '#0284c7' : '#64748b'; // Headrest
      ctx.fillRect(cx - 5, cy - 8, 10, 3);
      // Armrests
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(cx - 9, cy - 4, 2, 8);
      ctx.fillRect(cx + 7, cy - 4, 2, 8);
    });
  }

  private renderCharacters(ctx: CanvasRenderingContext2D) {
    this.agents.forEach((agent) => {
      // If out of office, character is not present in office
      if (agent.shiftStatus === 'OUT_OF_OFFICE' || agent.state === 'OFFLINE') return;

      const px = Math.round(agent.currentX * this.tileSize);
      const py = Math.round(agent.currentY * this.tileSize);

      ctx.save();
      if (agent.colorTone) {
        ctx.filter = agent.colorTone;
      }

      if (agent.state === 'SITTING') {
        const sprite = this.characterSprites.get(`${agent.spriteBase}_sit`);
        if (sprite && sprite.complete && sprite.naturalWidth > 0) {
          // Frame 0 is facing DOWN towards the user
          ctx.drawImage(
            sprite,
            0, 0, 32, 32,
            px - 8, py - 18, 32, 32
          );
        } else {
          this.drawFallbackCharacter(ctx, px, py - 6, agent);
        }
      } else {
        const actionType = agent.state === 'WALKING' ? 'run' : 'idle_anim';
        const sprite = this.characterSprites.get(`${agent.spriteBase}_${actionType}`);

        if (sprite && sprite.complete && sprite.naturalWidth > 0) {
          const frameCount = 6;
          const frame = Math.floor((this.animTimer * 7) % frameCount);
          const facingLeft = agent.direction === 'left';

          if (facingLeft) {
            // Flip sprite horizontally for left-facing movement
            ctx.save();
            ctx.translate((px + 16) * 1, 0); // translate to the right edge of sprite
            ctx.scale(-1, 1);                  // mirror on X axis
            ctx.drawImage(
              sprite,
              frame * 16, 0, 16, 32,
              0, py - 18, 16, 32            // draw at origin after translate+flip
            );
            ctx.restore();
          } else {
            ctx.drawImage(
              sprite,
              frame * 16, 0, 16, 32,
              px, py - 18, 16, 32
            );
          }
        } else {
          this.drawFallbackCharacter(ctx, px, py - 6, agent);
        }
      }

      ctx.restore();

      // Selected / Hovered indicator ring
      if (this.selectedAgentId === agent.id || this.hoveredAgentId === agent.id) {
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(px + 8, py - 6, 12, 0, Math.PI * 2);
        ctx.stroke();
      }
    });
  }

  private renderDeskTabletopsAndAccessories(ctx: CanvasRenderingContext2D) {
    // Draws desk tabletops in FRONT of characters, covering lower body/legs,
    // plus monitors, VoIP phones, steaming coffee, photo frames, and guest chairs in front!
    this.drawWorkstationDesk(ctx, 'cengiz', {
      title: 'CENGİZ - BIST 100',
      tagColor: '#ef4444',
      screens: 2,
      chartColor: '#22c55e',
      hasPhone: true,
      hasCoffee: true,
      hasPhoto: true
    });

    this.drawWorkstationDesk(ctx, 'volkan', {
      title: 'VOLKAN - PORTFÖY YÖNETİCİSİ',
      tagColor: '#38bdf8',
      screens: 3,
      isExecutive: true,
      chartColor: '#38bdf8',
      hasPhone: true,
      hasCoffee: true,
      hasPhoto: true
    });

    this.drawWorkstationDesk(ctx, 'asuman', {
      title: 'ASUMAN - NASDAQ',
      tagColor: '#a855f7',
      screens: 2,
      chartColor: '#c084fc',
      hasPhone: true,
      hasCoffee: true,
      hasPhoto: true
    });

    this.drawWorkstationDesk(ctx, 'dogan', {
      title: 'DOĞAN - TEFAS & FON',
      tagColor: '#10b981',
      screens: 2,
      chartColor: '#34d399',
      hasPhone: true,
      hasCoffee: true,
      hasPhoto: true
    });

    this.drawWorkstationDesk(ctx, 'mujde', {
      title: 'MÜJDE - HABER DÖKÜM',
      tagColor: '#06b6d4',
      screens: 3,
      chartColor: '#06b6d4',
      hasPhone: true,
      hasCoffee: true,
      hasPhoto: true
    });

    this.drawWorkstationDesk(ctx, 'demir', {
      title: 'DEMİR - EMTİA & MADEN',
      tagColor: '#f59e0b',
      screens: 2,
      chartColor: '#fbbf24',
      hasPhone: true,
      hasCoffee: true,
      hasPhoto: true
    });
  }

  private drawWorkstationDesk(
    ctx: CanvasRenderingContext2D,
    agentId: AgentId,
    opts: {
      title: string;
      tagColor: string;
      screens: number;
      isExecutive?: boolean;
      chartColor?: string;
      hasPhone?: boolean;
      hasCoffee?: boolean;
      hasPhoto?: boolean;
    }
  ) {
    const agent = this.agents.get(agentId);
    if (!agent) return;

    const ts = this.tileSize;
    const isExec = opts.isExecutive;
    const w = (isExec ? 4.2 : 3.4) * ts;
    const h = 2.2 * ts;
    const x = (agent.deskX - (isExec ? 2.1 : 1.7)) * ts;
    const y = agent.deskY * ts - 2;

    // 1. Desk Base Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
    ctx.fillRect(x + 2, y + h - 2, w - 4, 3);

    // 2. Heavy Walnut Tabletop (Covers character waist down)
    const hasTiles = !!(this.interiorsTileset && this.interiorsTileset.complete && this.interiorsTileset.naturalWidth > 0);

    if (hasTiles) {
      // Draw authentic modular desk from Modern Interiors (row 33, cols 0-2)
      this.drawTile(ctx, 'interiors', 0, 33, x, y + 8, 16, 16);
      this.drawTile(ctx, 'interiors', 1, 33, x + 16, y + 8, 16, 16);
      if (isExec) {
        this.drawTile(ctx, 'interiors', 1, 33, x + 32, y + 8, 16, 16);
        this.drawTile(ctx, 'interiors', 2, 33, x + 48, y + 8, 16, 16);
      } else {
        this.drawTile(ctx, 'interiors', 2, 33, x + 32, y + 8, 16, 16);
      }
    } else {
      const woodTone = isExec ? '#581c0c' : '#451a03';
      const woodHighlight = isExec ? '#7c2d12' : '#78350f';
      ctx.fillStyle = woodTone;
      ctx.fillRect(x, y + 10, w, h - 10);

      // Bevel Edge Highlight
      ctx.fillStyle = woodHighlight;
      ctx.fillRect(x, y + 10, w, 2);

      // Drawers with Brass handles
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(x + 2, y + 14, 10, h - 16);
      ctx.fillRect(x + w - 12, y + 14, 10, h - 16);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(x + 5, y + 18, 4, 1.5);
      ctx.fillRect(x + w - 9, y + 18, 4, 1.5);
    }

    // 3. Leather Desk Blotter Pad
    ctx.fillStyle = isExec ? '#090d16' : '#1e293b';
    ctx.fillRect(x + w / 2 - 13, y + 13, 26, 12);

    // 4. Multi-Monitors Setup
    if (hasTiles) {
      // Draw authentic LCD Monitors & PC Tower from Modern Interiors
      const monX = x + (w - 32) / 2;
      this.drawTile(ctx, 'interiors', 1, 36, monX, y - 3, 32, 16, 32, 16);
      // PC Tower on side (row 36, col 8, 16x32)
      this.drawTile(ctx, 'interiors', 8, 36, x + w - 10, y + 6, 10, 20, 16, 32);
      // Keyboard on desk pad
      this.drawTile(ctx, 'interiors', 1, 37, x + w / 2 - 8, y + 16, 16, 8, 16, 8);
    } else {
      const screenCount = opts.screens || 2;
      const monW = 15;
      const monH = 11;
      const totalMonW = screenCount * monW + (screenCount - 1) * 2;
      const monStartX = x + (w - totalMonW) / 2;

      for (let s = 0; s < screenCount; s++) {
        const mx = monStartX + s * (monW + 2);
        const my = y - 1;

        // Stand
        ctx.fillStyle = '#64748b';
        ctx.fillRect(mx + 5, my + monH, 4, 3);
        ctx.fillRect(mx + 3, my + monH + 2, 8, 1);

        // Bezel
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(mx, my, monW, monH);

        // Display Area
        ctx.fillStyle = '#020617';
        ctx.fillRect(mx + 1, my + 1, monW - 2, monH - 2);

        // Candlesticks / chart
        ctx.fillStyle = opts.chartColor || '#10b981';
        ctx.fillRect(mx + 2, my + 5, 2, 3);
        ctx.fillRect(mx + 5, my + 3, 2, 5);
        ctx.fillRect(mx + 8, my + 2, 2, 6);
        ctx.fillRect(mx + 11, my + 4, 2, 4);

        // Top color tag
        ctx.fillStyle = opts.tagColor;
        ctx.fillRect(mx + 1, my + 1, monW - 2, 1);
      }

      // Mechanical Keyboard Fallback
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(x + w / 2 - 7, y + 17, 14, 4);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(x + w / 2 - 6, y + 18, 12, 2);
    }

    // 5. Desktop Accessories:
    // Desktop VoIP Telephone with curly cord
    if (opts.hasPhone) {
      if (hasTiles) {
        this.drawTile(ctx, 'interiors', 0, 37, x + 2, y + 11, 10, 10, 16, 16);
      } else {
        const px = x + 3;
        const py = y + 12;
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(px, py, 7, 7);
        ctx.fillStyle = '#38bdf8'; // Handset display
        ctx.fillRect(px + 1, py + 1, 5, 2);
        ctx.fillStyle = '#64748b'; // Keypad
        ctx.fillRect(px + 1, py + 4, 5, 2);
      }
    }

    // Steaming Coffee Cup
    if (opts.hasCoffee) {
      const cmX = x + w - 8;
      const cmY = y + 13;
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(cmX, cmY, 4, 5);
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(cmX + 1, cmY, 2, 1);
      // Steam
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.fillRect(cmX + 1, cmY - 2 + (Math.sin(this.animTimer * 5) > 0 ? -1 : 0), 1, 2);
    }

    // Framed Photo Frame (Fotoğraf Çerçevesi)
    if (opts.hasPhoto) {
      const phX = x + w - 16;
      const phY = y + 12;
      ctx.fillStyle = '#d97706'; // Gold/Wood frame
      ctx.fillRect(phX, phY, 6, 6);
      ctx.fillStyle = '#38bdf8'; // Photo content
      ctx.fillRect(phX + 1, phY + 1, 4, 4);
      ctx.fillStyle = '#ffffff'; // White portrait silhouette
      ctx.fillRect(phX + 2, phY + 2, 2, 2);
    }

    // 6. Guest Seating: 2 Armchairs and Coffee Table (Sehpa) in Front of Desk
    const guestY = y + h + 6;
    const chairLeftX = x + 2;
    const chairRightX = x + w - 14;

    // Left Guest Armchair
    this.drawGuestArmchair(ctx, chairLeftX, guestY);

    // Right Guest Armchair
    this.drawGuestArmchair(ctx, chairRightX, guestY);

    // Coffee Table (Sehpa) between the guest chairs
    const sehpaX = x + w / 2 - 7;
    const sehpaY = guestY + 1;
    ctx.fillStyle = '#451a03';
    ctx.fillRect(sehpaX, sehpaY, 14, 8);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(sehpaX + 1, sehpaY + 1, 12, 6);
    // Glass or financial magazine on sehpa
    ctx.fillStyle = 'rgba(56, 189, 248, 0.7)';
    ctx.fillRect(sehpaX + 5, sehpaY + 2, 4, 3);
  }

  private drawGuestArmchair(ctx: CanvasRenderingContext2D, x: number, y: number) {
    if (this.interiorsTileset && this.interiorsTileset.complete && this.interiorsTileset.naturalWidth > 0) {
      // Draw authentic luxury armchair from Modern Interiors (row 18, col 6, 16x16)
      this.drawTile(ctx, 'interiors', 6, 18, x - 2, y - 2, 16, 16, 16, 16);
      return;
    }
    // Elegant guest chair facing towards desk
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(x, y, 12, 10);
    ctx.fillStyle = '#334155';
    ctx.fillRect(x + 1, y + 1, 10, 8);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(x + 2, y + 2, 8, 4);
  }

  private drawVolkanConferenceTable(ctx: CanvasRenderingContext2D, x: number, y: number) {
    // Large Executive Conference Meeting Table in Volkan's suite
    const w = 52;
    const h = 26;

    // Top Chairs (3 chairs)
    for (let c = 0; c < 3; c++) {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(x + 8 + c * 15, y - 6, 9, 6);
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(x + 9 + c * 15, y - 5, 7, 2);
    }

    // Bottom Chairs (3 chairs)
    for (let c = 0; c < 3; c++) {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(x + 8 + c * 15, y + h, 9, 6);
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(x + 9 + c * 15, y + h + 3, 7, 2);
    }

    // Tabletop - Polished Mahogany / Walnut
    ctx.fillStyle = '#451a03';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(x + 2, y + 2, w - 4, h - 4);

    // Central 360° Conference Speakerphone & Microphones
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(x + w / 2, y + h / 2, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#22c55e'; // Green mic active LED
    ctx.fillRect(x + w / 2 - 1, y + h / 2 - 1, 2, 2);

    // Meeting documents & laptops on table
    ctx.fillStyle = '#f8fafc'; // Paper dossier
    ctx.fillRect(x + 8, y + 6, 6, 8);
    ctx.fillStyle = '#38bdf8'; // Open laptop
    ctx.fillRect(x + 36, y + 6, 8, 6);
  }

  private drawLaserPrinterFax(ctx: CanvasRenderingContext2D, x: number, y: number, label: string) {
    // Multifunction Office Laser Printer / Fax Machine
    ctx.fillStyle = '#334155';
    ctx.fillRect(x, y, 18, 16);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(x + 1, y + 1, 16, 4);

    // Paper Output Tray
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x + 3, y + 6, 12, 3);

    // Keypad & Status Display
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x + 2, y + 10, 8, 4);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(x + 3, y + 11, 6, 2);

    // Blinking activity LEDs
    const isBlink = Math.sin(this.animTimer * 6) > 0;
    ctx.fillStyle = isBlink ? '#22c55e' : '#15803d';
    ctx.fillRect(x + 13, y + 11, 2, 2);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '3.5px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(label, x + 9, y + 15);
  }

  private drawOfficeCabinet(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
    if (this.interiorsTileset && this.interiorsTileset.complete && this.interiorsTileset.naturalWidth > 0) {
      // Draw authentic filing cabinets from Modern Interiors (row 33, col 10, 16x32)
      for (let px = x; px < x + w; px += 16) {
        this.drawTile(ctx, 'interiors', 10, 33, px, y, 16, 32, 16, 32);
      }
      return;
    }
    // Office Storage & Filing Cabinet along walls
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 0.5;
    ctx.strokeRect(x, y, w, h);

    const shelves = Math.floor(h / 12);
    for (let s = 0; s < shelves; s++) {
      const sy = y + s * 12 + 2;
      ctx.fillStyle = '#334155';
      ctx.fillRect(x + 2, sy, w - 4, 10);
      ctx.fillStyle = '#d97706'; // Brass handle
      ctx.fillRect(x + w / 2 - 2, sy + 4, 4, 1.5);
    }
  }

  private drawSkylineWindow(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
    // High-rise Panoramic Window with Dynamic City Skyline
    const lighting = this.clockSchedule?.lighting || 'NIGHT';

    // Window Frame
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x - 1, y - 1, w + 2, h + 2);

    // Sky Background Gradient based on office clock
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

    // City Skyscraper Silhouettes
    ctx.fillStyle = lighting === 'DAY' ? '#475569' : '#090d16';
    ctx.fillRect(x + 2, y + 8, 8, h - 8);
    ctx.fillRect(x + 12, y + 4, 10, h - 4);
    ctx.fillRect(x + 24, y + 10, 9, h - 10);
    ctx.fillRect(x + 35, y + 6, 12, h - 6);

    // Glowing Yellow Skyscraper Windows (at night/sunset)
    if (lighting !== 'DAY') {
      ctx.fillStyle = '#fef08a';
      for (let wy = y + 8; wy < y + h - 2; wy += 4) {
        ctx.fillRect(x + 14, wy, 2, 2);
        ctx.fillRect(x + 18, wy, 2, 2);
        ctx.fillRect(x + 38, wy, 2, 2);
      }
    }

    // Window Panes divider
    ctx.fillStyle = '#334155';
    ctx.fillRect(x + w / 2 - 0.5, y, 1, h);
    ctx.fillRect(x, y + h / 2 - 0.5, w, 1);
  }

  private renderVolkanDecisionBadge(ctx: CanvasRenderingContext2D) {
    if (!this.volkanDecisionBadge) return;

    // Volkan's desk is at (18.0, 5.2). Badge floats directly above his desk
    const bx = 16.0 * this.tileSize;
    const by = 2.8 * this.tileSize;
    const bw = 5.0 * this.tileSize;
    const bh = 1.7 * this.tileSize;

    const isApprove = this.volkanDecisionBadge.type === 'APPROVED';
    const bgCol = isApprove ? '#064e3b' : '#881337';
    const borderCol = isApprove ? '#34d399' : '#f87171';
    const titleText = this.volkanDecisionBadge.text;
    const symbol = this.volkanDecisionBadge.symbol;
    const reason = this.volkanDecisionBadge.reason || '';

    const bounce = Math.sin(this.animTimer * 6) * 1.5;

    ctx.save();
    // Drop shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.fillRect(bx + 2, by + 2 + bounce, bw, bh);

    // Background
    ctx.fillStyle = bgCol;
    ctx.fillRect(bx, by + bounce, bw, bh);

    // Border
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = 1.2;
    ctx.strokeRect(bx, by + bounce, bw, bh);

    // Header Stamp: [ ✓ ONAYLANDI ] or [ ✗ REDDEDİLDİ ]
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 6px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(titleText, bx + bw / 2, by + 8 + bounce);

    // Sub-text: Symbol & Reason
    ctx.fillStyle = isApprove ? '#6ee7b7' : '#fca5a5';
    ctx.font = '5px sans-serif';
    ctx.fillText(`${symbol} | ${reason.slice(0, 26)}`, bx + bw / 2, by + 17 + bounce);

    // Speech Pointer
    ctx.fillStyle = borderCol;
    ctx.beginPath();
    ctx.moveTo(bx + bw / 2 - 3, by + bh + bounce);
    ctx.lineTo(bx + bw / 2 + 3, by + bh + bounce);
    ctx.lineTo(bx + bw / 2, by + bh + 4 + bounce);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  private drawFallbackCharacter(ctx: CanvasRenderingContext2D, px: number, py: number, agent: AgentInfo) {
    ctx.fillStyle = agent.gender === 'female' ? '#ec4899' : '#0284c7';
    ctx.fillRect(px + 3, py - 8, 10, 10);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(px + 2, py + 2, 12, 10);
  }

  private renderSpeechBubbles(ctx: CanvasRenderingContext2D) {
    this.agents.forEach((agent) => {
      // Out of office agents MUST NEVER show speech bubbles!
      if (agent.shiftStatus === 'OUT_OF_OFFICE' || agent.state === 'OFFLINE') return;
      if (!agent.speechBubble) return;

      const px = agent.currentX * this.tileSize + 8;
      const py = agent.currentY * this.tileSize - 24;
      const text = agent.speechBubble.text;

      ctx.save();
      ctx.font = 'bold 5.5px sans-serif';
      const textWidth = ctx.measureText(text).width;
      const bubbleW = textWidth + 8;
      const bubbleH = 12;
      const bx = px - bubbleW / 2;
      const by = py - bubbleH;

      ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
      ctx.fillRect(bx, by, bubbleW, bubbleH);

      const catCol = agent.speechBubble.category === 'news' ? '#06b6d4' : (agent.speechBubble.category === 'arcade' ? '#ec4899' : '#38bdf8');
      ctx.strokeStyle = catCol;
      ctx.lineWidth = 1;
      ctx.strokeRect(bx, by, bubbleW, bubbleH);

      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.fillText(text, px, by + 8);

      // Bubble tail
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

  private renderLightingOverlay(ctx: CanvasRenderingContext2D) {
    const lighting = this.clockSchedule?.lighting || 'NIGHT';
    if (lighting === 'DAY') return;

    const w = this.cols * this.tileSize;
    const h = this.rows * this.tileSize;

    ctx.save();
    if (lighting === 'SUNSET') {
      ctx.fillStyle = 'rgba(249, 115, 22, 0.12)';
      ctx.fillRect(0, 0, w, h);
    } else if (lighting === 'NIGHT') {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
      ctx.fillRect(0, 0, w, h);
    }
    ctx.restore();
  }

  // --- Mola Salonu & Room Assets ---

  private drawArcadeMachine(ctx: CanvasRenderingContext2D, x: number, y: number) {
    const w = 26;
    const h = 38;

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fillRect(x + 2, y + h - 2, w - 4, 3);

    // Cabinet body
    ctx.fillStyle = '#1e1b4b';
    ctx.fillRect(x, y, w, h);

    ctx.strokeStyle = '#ec4899';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, w, h);

    // Marquee Header
    const marqueeGlow = Math.sin(this.animTimer * 5) > 0 ? '#f43f5e' : '#fbbf24';
    ctx.fillStyle = marqueeGlow;
    ctx.fillRect(x + 2, y + 2, w - 4, 8);

    ctx.fillStyle = '#000000';
    ctx.font = 'bold 5px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('KF-84', x + w / 2, y + 8);

    // CRT Screen with animated space invaders
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x + 3, y + 12, w - 6, 14);

    const shipX = x + 6 + Math.sin(this.animTimer * 4) * 5;
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(shipX, y + 21, 4, 3);

    const alienX = x + 6 + Math.cos(this.animTimer * 3) * 5;
    ctx.fillStyle = '#a855f7';
    ctx.fillRect(alienX, y + 14, 4, 3);

    // Scanlines
    ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
    ctx.fillRect(x + 3, y + 16, w - 6, 1);
    ctx.fillRect(x + 3, y + 20, w - 6, 1);

    // Controls
    ctx.fillStyle = '#334155';
    ctx.fillRect(x + 2, y + 28, w - 4, 5);

    const joyOffset = Math.sin(this.animTimer * 6) * 1.5;
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(x + 6 + joyOffset, y + 28, 2, 2);

    ctx.fillStyle = '#eab308';
    ctx.fillRect(x + 14, y + 29, 2, 2);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(x + 18, y + 29, 2, 2);

    // Coin Door
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x + 7, y + 34, 12, 3);
  }

  private drawCoffeeBar(ctx: CanvasRenderingContext2D, x: number, y: number) {
    if (this.interiorsTileset && this.interiorsTileset.complete && this.interiorsTileset.naturalWidth > 0) {
      // Countertop table from Modern Interiors
      this.drawTile(ctx, 'interiors', 0, 33, x, y + 6, 16, 16);
      this.drawTile(ctx, 'interiors', 2, 33, x + 16, y + 6, 16, 16);
      // Coffee machine (row 49, col 2, 16x16)
      this.drawTile(ctx, 'interiors', 2, 49, x + 6, y - 4, 16, 16);
      return;
    }
    ctx.fillStyle = '#451a03';
    ctx.fillRect(x, y + 8, 32, 14);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(x, y + 8, 32, 2);

    // Espresso Machine Fallback
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(x + 4, y, 14, 12);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(x + 7, y + 3, 2, 2);
    ctx.fillStyle = '#3b82f6';
    ctx.fillRect(x + 11, y + 3, 2, 2);
  }

  private drawWaterCooler(ctx: CanvasRenderingContext2D, x: number, y: number) {
    if (this.interiorsTileset && this.interiorsTileset.complete && this.interiorsTileset.naturalWidth > 0) {
      // Water cooler (row 49, col 0, 16x32)
      this.drawTile(ctx, 'interiors', 0, 49, x - 2, y - 4, 16, 32, 16, 32);
      return;
    }
    ctx.fillStyle = 'rgba(56, 189, 248, 0.7)';
    ctx.fillRect(x + 2, y, 8, 10);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(x, y + 10, 12, 14);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(x + 3, y + 13, 2, 2);
    ctx.fillStyle = '#3b82f6';
    ctx.fillRect(x + 7, y + 13, 2, 2);
  }

  private drawVelvetSofa(ctx: CanvasRenderingContext2D, x: number, y: number) {
    if (this.interiorsTileset && this.interiorsTileset.complete && this.interiorsTileset.naturalWidth > 0) {
      // Leather sofa from Modern Interiors (row 18, col 2, 48x24)
      this.drawTile(ctx, 'interiors', 2, 18, x - 4, y - 4, 40, 20, 48, 24);
      return;
    }
    ctx.fillStyle = '#831843';
    ctx.fillRect(x, y, 28, 12);
    ctx.fillStyle = '#9d174d';
    ctx.fillRect(x + 2, y + 2, 24, 8);
  }

  private drawPottedPlant(ctx: CanvasRenderingContext2D, x: number, y: number) {
    if (this.interiorsTileset && this.interiorsTileset.complete && this.interiorsTileset.naturalWidth > 0) {
      // Monstera/Palm potted plant (row 68, col 3, 16x32)
      this.drawTile(ctx, 'interiors', 3, 68, x, y - 8, 16, 32, 16, 32);
      return;
    }
    ctx.fillStyle = '#78350f';
    ctx.fillRect(x + 3, y + 12, 10, 10);
    ctx.fillStyle = '#15803d';
    ctx.beginPath();
    ctx.arc(x + 8, y + 8, 8, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawWhiteboard(ctx: CanvasRenderingContext2D, x: number, y: number, title: string) {
    ctx.fillStyle = '#64748b';
    ctx.fillRect(x - 1, y - 1, 38, 22);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(x, y, 36, 20);

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 4px sans-serif';
    ctx.fillText(title, x + 3, y + 5);

    // Sticky Notes
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(x + 3, y + 8, 6, 5);
    ctx.fillStyle = '#bae6fd';
    ctx.fillRect(x + 11, y + 8, 6, 5);
    ctx.fillStyle = '#fbcfe8';
    ctx.fillRect(x + 19, y + 8, 6, 5);

    // Marker chart line
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(x + 3, y + 17);
    ctx.lineTo(x + 10, y + 15);
    ctx.lineTo(x + 20, y + 18);
    ctx.lineTo(x + 30, y + 14);
    ctx.stroke();
  }

  private drawServerRack(ctx: CanvasRenderingContext2D, x: number, y: number, label: string) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x, y, 20, 28);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 0.8;
    ctx.strokeRect(x, y, 20, 28);

    for (let u = 0; u < 4; u++) {
      const uy = y + 3 + u * 6;
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(x + 2, uy, 16, 4);

      const isBlink = Math.sin(this.animTimer * 8 + u) > 0;
      ctx.fillStyle = isBlink ? '#22c55e' : '#15803d';
      ctx.fillRect(x + 14, uy + 1, 2, 2);
    }

    ctx.fillStyle = '#64748b';
    ctx.font = '4px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(label, x + 10, y + 26);
  }

  private drawNewsRadarWall(ctx: CanvasRenderingContext2D, x: number, y: number) {
    ctx.fillStyle = '#020617';
    ctx.fillRect(x, y, 42, 18);
    ctx.strokeStyle = '#06b6d4';
    ctx.lineWidth = 0.8;
    ctx.strokeRect(x, y, 42, 18);

    ctx.fillStyle = '#0891b2';
    ctx.fillRect(x + 1, y + 1, 40, 4);
    ctx.fillStyle = '#ffffff';
    ctx.font = '4px sans-serif';
    ctx.fillText('BLOOMBERG & REUTERS SİNYAL RADARI', x + 3, y + 4);

    const cx = x + 21;
    const cy = y + 11;
    ctx.strokeStyle = 'rgba(6, 182, 212, 0.4)';
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 6, 0, Math.PI * 2);
    ctx.stroke();
  }

  private drawGoldSafe(ctx: CanvasRenderingContext2D, x: number, y: number) {
    ctx.fillStyle = '#78350f';
    ctx.fillRect(x, y, 24, 24);
    ctx.fillStyle = '#d97706';
    ctx.fillRect(x + 2, y + 2, 20, 20);

    ctx.fillStyle = '#fef08a';
    ctx.fillRect(x + 6, y + 8, 12, 3);
    ctx.fillRect(x + 8, y + 5, 8, 3);
    ctx.fillRect(x + 5, y + 12, 14, 3);
  }

  private drawPlant(ctx: CanvasRenderingContext2D, x: number, y: number) {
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
}

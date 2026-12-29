/**
 * Multi-Stop Visits, Natural Idle Breaks & Blink Controller (Phase 2 — inspired by pixel-agents visitsController.ts & blink.ts)
 */

import type { AgentId, AgentInfo, OfficeDialogMessage, VisitStop } from '../types';
import type { OfficePathfinder } from './pathfinding';

export interface VisitCallbacks {
  onShowBubble: (agentId: AgentId, text: string, category?: 'news' | 'decision' | 'arcade' | 'analysis' | 'dialog', durationMs?: number) => void;
  onShowDialog: (msg: OfficeDialogMessage) => void;
  onSound?: (kind: 'news' | 'dialog' | 'arcade' | 'decision') => void;
}

export class VisitsController {
  private pathfinder: OfficePathfinder;
  private callbacks: VisitCallbacks;

  constructor(pathfinder: OfficePathfinder, callbacks: VisitCallbacks) {
    this.pathfinder = pathfinder;
    this.callbacks = callbacks;
  }

  public startVisit(
    agent: AgentInfo,
    stops: VisitStop[],
    afterVisit: 'seat' | 'stay' | 'wander' = 'seat',
    agents: Map<AgentId, AgentInfo>
  ) {
    if (agent.shiftStatus === 'OUT_OF_OFFICE' || agent.state === 'OFFLINE' || stops.length === 0) return;

    agent.visit = {
      stops: stops.map(s => ({ ...s })),
      afterVisit,
      arrived: false,
      lingerRemaining: 0,
    };

    this.navigateToCurrentStop(agent, agents);
  }

  public startAgentToAgentVisit(
    fromAgent: AgentInfo,
    toAgent: AgentInfo,
    gist: string,
    category: 'news' | 'decision' | 'analysis' | 'dialog' = 'dialog',
    lingerSec = 4.5,
    agents: Map<AgentId, AgentInfo>,
    onArriveExtra?: () => void
  ) {
    if (
      fromAgent.shiftStatus === 'OUT_OF_OFFICE' ||
      fromAgent.state === 'OFFLINE' ||
      toAgent.shiftStatus === 'OUT_OF_OFFICE' ||
      toAgent.state === 'OFFLINE'
    ) {
      return;
    }

    const spot = this.findSpotBesideAgent(toAgent);
    this.callbacks.onShowBubble(
      fromAgent.id,
      category === 'news' ? `Sıcak Haber! ${gist.slice(0, 26)}...` : `${toAgent.name}'e gidiyorum...`,
      category,
      3200
    );

    const stop: VisitStop = {
      col: spot.col,
      row: spot.row,
      dir: spot.col < toAgent.deskX ? 'right' : 'left',
      besideAgentId: toAgent.id,
      lingerSec,
      say: gist.slice(0, 40),
      category,
      dialogTitle: `${fromAgent.name} → ${toAgent.name}`,
      dialogText: gist,
      onArrive: () => {
        this.callbacks.onShowDialog({
          id: `dlg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          fromId: fromAgent.id,
          fromName: fromAgent.name,
          toId: toAgent.id,
          toName: toAgent.name,
          category,
          text: gist,
          timestamp: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
          expiresAt: Date.now() + Math.max(4500, lingerSec * 1000 + 1200),
        });
        this.callbacks.onSound?.(category === 'news' ? 'news' : 'dialog');
        if (toAgent.shiftStatus !== 'OUT_OF_OFFICE' && toAgent.state !== 'OFFLINE') {
          const reply =
            category === 'news'
              ? `Aldım! ${gist.slice(0, 24)}...`
              : category === 'analysis'
              ? `Değerlendiriyorum!`
              : `Tamamdır ${fromAgent.name}!`;
          this.callbacks.onShowBubble(toAgent.id, reply, category === 'news' ? 'analysis' : category, 4200);
        }
        onArriveExtra?.();
      },
    };

    this.startVisit(fromAgent, [stop], 'seat', agents);
  }

  public startCoffeeBreak(agent: AgentInfo, agents: Map<AgentId, AgentInfo>) {
    if (agent.shiftStatus === 'OUT_OF_OFFICE' || agent.state === 'OFFLINE') return;
    this.callbacks.onShowBubble(agent.id, '☕ Kısa bir kahve molası!', 'dialog', 3200);
    const stop: VisitStop = {
      col: 7.5,
      row: 15.8,
      dir: 'up',
      lingerSec: 4.5,
      say: '☕ Taze espresso hazır!',
      category: 'dialog',
      onArrive: () => {
        agent.state = 'COFFEE';
      },
    };
    this.startVisit(agent, [stop], 'seat', agents);
  }

  public startArcadeVisit(agent: AgentInfo, agents: Map<AgentId, AgentInfo>) {
    if (agent.shiftStatus === 'OUT_OF_OFFICE' || agent.state === 'OFFLINE') return;
    this.callbacks.onShowBubble(agent.id, '🕹️ Mola! Yüksek skoru tazelemeye!', 'arcade', 3500);
    const stop: VisitStop = {
      col: 4.3,
      row: 15.8,
      dir: 'up',
      lingerSec: 6.5,
      say: '👾 Kombo! 104.200 Puan!',
      category: 'arcade',
      onArrive: () => {
        agent.state = 'PLAYING_ARCADE';
        agent.direction = 'up';
        this.callbacks.onSound?.('arcade');
      },
    };
    this.startVisit(agent, [stop], 'seat', agents);
  }

  public startTeamHuddle(agents: Map<AgentId, AgentInfo>, gist = 'Volkan ekibi toplantı masasına çağırdı!') {
    const spots = [
      { col: 25.0, row: 4.0, dir: 'down' as const },
      { col: 26.5, row: 4.0, dir: 'down' as const },
      { col: 25.0, row: 7.2, dir: 'up' as const },
      { col: 26.5, row: 7.2, dir: 'up' as const },
      { col: 28.0, row: 7.2, dir: 'up' as const },
      { col: 24.0, row: 5.5, dir: 'right' as const },
    ];
    let idx = 0;
    agents.forEach((ag) => {
      if (ag.shiftStatus === 'OUT_OF_OFFICE' || ag.state === 'OFFLINE') return;
      const s = spots[idx % spots.length];
      idx++;
      this.startVisit(
        ag,
        [
          {
            col: s.col,
            row: s.row,
            dir: s.dir,
            lingerSec: 6.0,
            say: ag.id === 'volkan' ? '📊 Portföy strateji toplantısı!' : 'Not alıyorum Volkan!',
            category: 'decision',
            onArrive: ag.id === 'volkan'
              ? () => {
                  this.callbacks.onShowDialog({
                    id: `huddle-${Date.now()}`,
                    fromId: 'volkan',
                    fromName: 'Volkan',
                    category: 'decision',
                    text: gist,
                    timestamp: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
                    expiresAt: Date.now() + 6500,
                  });
                  this.callbacks.onSound?.('decision');
                }
              : undefined,
          },
        ],
        'seat',
        agents
      );
    });
  }

  private findSpotBesideAgent(target: AgentInfo): { col: number; row: number } {
    const candidates = [
      { col: target.deskX + 2.2, row: target.deskY + 1.2 },
      { col: target.deskX - 2.2, row: target.deskY + 1.2 },
      { col: target.deskX, row: target.deskY + 2.6 },
    ];
    for (const c of candidates) {
      if (this.pathfinder.isWalkable(Math.round(c.col), Math.round(c.row))) {
        return c;
      }
    }
    const nearest = this.pathfinder.findNearestWalkable(target.deskX, target.deskY + 2);
    return { col: nearest.col, row: nearest.row };
  }

  private navigateToCurrentStop(agent: AgentInfo, agents: Map<AgentId, AgentInfo>) {
    const visit = agent.visit;
    if (!visit || visit.stops.length === 0) return;
    const stop = visit.stops[0];

    let destX = stop.col;
    let destY = stop.row;
    if (stop.besideAgentId) {
      const recipient = agents.get(stop.besideAgentId);
      if (recipient && recipient.shiftStatus !== 'OUT_OF_OFFICE') {
        const spot = this.findSpotBesideAgent(recipient);
        destX = spot.col;
        destY = spot.row;
      }
    }

    agent.waypoints = this.pathfinder.findPath(
      { x: agent.currentX, y: agent.currentY },
      { x: destX, y: destY }
    );
    agent.state = 'WALKING';
    visit.arrived = false;
  }

  public update(dt: number, agents: Map<AgentId, AgentInfo>) {
    agents.forEach((agent) => {
      if (agent.shiftStatus === 'OUT_OF_OFFICE' || agent.state === 'OFFLINE') {
        agent.visit = undefined;
        return;
      }

      // 1. Eye blink clock (inspired by pixel-agents blink.ts)
      if (agent.blinkTimer === undefined) {
        agent.blinkTimer = 2 + Math.random() * 4;
      }
      agent.blinkTimer -= dt;
      if (agent.blinkTimer <= 0) {
        if (agent.isBlinking) {
          agent.isBlinking = false;
          agent.blinkTimer = 2.5 + Math.random() * 4.5;
        } else {
          agent.isBlinking = true;
          agent.blinkTimer = 0.14;
        }
      }

      // 2. Active visit linger countdown
      if (agent.visit && agent.visit.arrived) {
        agent.visit.lingerRemaining -= dt;
        if (agent.visit.lingerRemaining <= 0) {
          agent.visit.stops.shift();
          if (agent.visit.stops.length > 0) {
            this.navigateToCurrentStop(agent, agents);
          } else {
            const afterMode = agent.visit.afterVisit;
            agent.visit = undefined;
            if (afterMode === 'seat') {
              agent.waypoints = this.pathfinder.findPath(
                { x: agent.currentX, y: agent.currentY },
                { x: agent.deskX, y: agent.deskY }
              );
              agent.state = 'WALKING';
            } else if (afterMode === 'wander') {
              const spot = this.pathfinder.getRandomWalkableSpot();
              agent.waypoints = this.pathfinder.findPath({ x: agent.currentX, y: agent.currentY }, spot);
              agent.state = 'WALKING';
            } else {
              agent.state = 'IDLE';
            }
          }
        }
      }

      // 3. Movement along BFS waypoints
      if (agent.state === 'WALKING' && agent.waypoints && agent.waypoints.length > 0) {
        const nextTarget = agent.waypoints[0];
        const dx = nextTarget.x - agent.currentX;
        const dy = nextTarget.y - agent.currentY;
        const dist = Math.hypot(dx, dy);

        if (dist < 0.16) {
          agent.currentX = nextTarget.x;
          agent.currentY = nextTarget.y;
          agent.waypoints.shift();

          if (agent.waypoints.length === 0) {
            // Arrived at a VisitStop?
            if (agent.visit && agent.visit.stops.length > 0 && !agent.visit.arrived) {
              const stop = agent.visit.stops[0];
              agent.visit.arrived = true;
              agent.visit.lingerRemaining = stop.lingerSec ?? 4.0;
              agent.direction = stop.dir;
              agent.state = 'TALKING';
              if (stop.say) {
                this.callbacks.onShowBubble(agent.id, stop.say, stop.category || 'dialog', (stop.lingerSec ?? 4) * 1000);
              }
              stop.onArrive?.();
            } else if (Math.abs(agent.currentX - agent.deskX) < 0.45 && Math.abs(agent.currentY - agent.deskY) < 0.45) {
              agent.currentX = agent.deskX;
              agent.currentY = agent.deskY;
              agent.state = 'SITTING';
              agent.direction = 'down';
            } else {
              agent.state = 'IDLE';
              agent.direction = 'down';
            }
          }
        } else {
          const speed = 3.0 * dt;
          agent.currentX += (dx / dist) * Math.min(speed, dist);
          agent.currentY += (dy / dist) * Math.min(speed, dist);

          if (Math.abs(dx) > Math.abs(dy)) {
            agent.direction = dx > 0 ? 'right' : 'left';
          } else {
            agent.direction = dy > 0 ? 'down' : 'up';
          }
        }
      }
    });
  }
}

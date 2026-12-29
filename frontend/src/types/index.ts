export type AgentId = 'volkan' | 'cengiz' | 'asuman' | 'dogan' | 'demir' | 'mujde';

export type AgentState = 
  | 'SITTING'
  | 'IDLE'
  | 'WALKING'
  | 'PLAYING_ARCADE'
  | 'COFFEE'
  | 'TALKING'
  | 'OFFLINE';

export type Direction = 'down' | 'up' | 'left' | 'right';

export interface AgentInfo {
  id: AgentId;
  name: string;
  role: string;
  market: string;
  gender: 'male' | 'female';
  spriteBase: string; // 'Adam', 'Amelia', 'Bob', 'Alex'
  colorTone?: string; // For tinting variants like Demir/Müjde
  deskX: number;
  deskY: number;
  currentX: number;
  currentY: number;
  targetX?: number;
  targetY?: number;
  waypoints?: Array<{ x: number; y: number }>;
  state: AgentState;
  direction: Direction;
  shiftStatus: 'OUT_OF_OFFICE' | 'PRE_MARKET' | 'ACTIVE_TRADING' | 'POST_MARKET';
  speechBubble?: {
    text: string;
    expiresAt: number;
    category?: 'news' | 'decision' | 'arcade' | 'analysis';
  };
  thoughts?: {
    current_focus: string;
    active_action: string;
    market_sentiment: string;
    internal_monologue: string;
    recent_activities: string[];
  };
  lastAnalysis?: {
    action?: string;
    confidence?: number;
    summary?: string;
    timestamp?: string;
  };
  stats: {
    winRate: number;
    tradesToday: number;
    favSymbol: string;
  };
  actionEndTime?: number;
}

export interface VolkanDecisionBadge {
  type: 'APPROVED' | 'REJECTED';
  text: string;
  symbol: string;
  price?: number;
  reason?: string;
  expires_at: number;
}

export interface MarketPriceItem {
  symbol: string;
  name: string;
  market: string;
  price: number;
  currency: string;
  change_pct: number;
  bid: number;
  ask: number;
}

export interface MarketInfo {
  name: string;
  is_open: boolean;
  hours: string;
}

export interface ClockSchedule {
  time_str: string;
  date_str: string;
  hour: number;
  minute: number;
  lighting: 'DAY' | 'SUNSET' | 'NIGHT';
  markets: {
    bist: MarketInfo;
    nasdaq: MarketInfo;
    fon: MarketInfo;
    emtia: MarketInfo;
  };
  agents: Record<AgentId, {
    name: string;
    role: string;
    status: 'OUT_OF_OFFICE' | 'PRE_MARKET' | 'ACTIVE_TRADING' | 'POST_MARKET';
    market: string;
  }>;
}

export interface ActivityLog {
  id: string;
  timestamp: string;
  agent_id: AgentId;
  agent_name: string;
  category: string;
  message: string;
  meta?: any;
}

export interface PortfolioAllocation {
  name: string;
  code: string;
  ratio: number;
  target: number;
  agent: string;
  pnl: number;
}

export interface PortfolioHolding {
  symbol: string;
  name: string;
  market: string;
  weight: number;
  return: number;
  amount?: number;
  shares?: number;
  currency?: string;
  entry_price?: number;
  current_price?: number;
  approval_date?: string;
  lock_status?: string;
  volkan_approval_reason?: string;
}

export interface PortfolioData {
  initial_capital?: number;
  total_value: number;
  daily_pnl: number;
  portfolio_beta?: number;
  cash?: number;
  cash_ratio: number;
  chart_history?: number[];
  allocation: PortfolioAllocation[];
  top_holdings: PortfolioHolding[];
  pending_orders?: Array<{
    id: string;
    symbol: string;
    market: string;
    action: string;
    amount_tl: number;
    status: string;
    reason: string;
    created_at: string;
  }>;
  cooldowns?: Record<string, {
    action: string;
    timestamp: number;
    expires_in_hours: number;
  }>;
}

export interface FinbertNewsItem {
  id: string;
  timestamp: string;
  headline_tr: string;
  headline_en: string;
  target_market: string;
  target_agent: string;
  sentiment: 'positive' | 'negative' | 'neutral';
  score: number;
  badge_color: string;
}


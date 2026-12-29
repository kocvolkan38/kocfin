export type AgentId = string;

export type CoreAgentId = 'volkan' | 'cengiz' | 'asuman' | 'dogan' | 'demir' | 'mujde';

export type AgentState =
  | 'SITTING'
  | 'IDLE'
  | 'WALKING'
  | 'PLAYING_ARCADE'
  | 'COFFEE'
  | 'TALKING'
  | 'OFFLINE';

export type Direction = 'down' | 'up' | 'left' | 'right';

export type SpriteBase = 'Adam' | 'Amelia' | 'Bob' | 'Alex';

export interface CharacterAppearance {
  spriteBase: SpriteBase;
  paletteId: string;
  hueShift: number;        // -180 .. 180
  saturation: number;      // 0.5 .. 1.8
  brightness: number;      // 0.7 .. 1.3
  accentColor: string;     // Badge / ring / nameplate accent
  accessory?: 'none' | 'crown' | 'headset' | 'glasses' | 'tie' | 'star';
}

export interface CharacterProfileConfig {
  id: AgentId;
  name: string;
  role: string;
  market: string;
  gender: 'male' | 'female';
  deskX: number;
  deskY: number;
  appearance: CharacterAppearance;
  isCustom?: boolean;
}

export interface VisitStop {
  col: number;
  row: number;
  dir: Direction;
  lingerSec?: number;
  besideAgentId?: AgentId;
  say?: string;
  category?: 'news' | 'decision' | 'arcade' | 'analysis' | 'dialog';
  dialogTitle?: string;
  dialogText?: string;
  onArrive?: () => void;
}

export interface CharacterVisit {
  stops: VisitStop[];
  afterVisit: 'seat' | 'stay' | 'wander';
  arrived: boolean;
  lingerRemaining: number;
}

export interface OfficeDialogMessage {
  id: string;
  fromId: AgentId;
  fromName: string;
  toId?: AgentId;
  toName?: string;
  category: 'news' | 'decision' | 'analysis' | 'arcade' | 'dialog';
  text: string;
  timestamp: string;
  expiresAt: number;
}

export type OfficeActionKind =
  | 'visit_volkan'
  | 'deliver_news'
  | 'coffee_break'
  | 'arcade_break'
  | 'team_huddle';

export interface OfficeAction {
  kind: OfficeActionKind;
  from_agent: AgentId;
  to_agent?: AgentId;
  gist: string;
  category?: 'news' | 'decision' | 'analysis' | 'arcade' | 'dialog';
  linger_sec?: number;
}

export interface AgentInfo {
  id: AgentId;
  name: string;
  role: string;
  market: string;
  gender: 'male' | 'female';
  spriteBase: SpriteBase;
  colorTone?: string;
  appearance?: CharacterAppearance;
  isCustom?: boolean;
  deskX: number;
  deskY: number;
  currentX: number;
  currentY: number;
  targetX?: number;
  targetY?: number;
  waypoints?: Array<{ x: number; y: number }>;
  visit?: CharacterVisit;
  blinkTimer?: number;
  isBlinking?: boolean;
  wanderCooldown?: number;
  state: AgentState;
  direction: Direction;
  shiftStatus: 'OUT_OF_OFFICE' | 'PRE_MARKET' | 'ACTIVE_TRADING' | 'POST_MARKET';
  speechBubble?: {
    text: string;
    expiresAt: number;
    category?: 'news' | 'decision' | 'arcade' | 'analysis' | 'dialog';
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
  agents: Record<string, {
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
  published_at?: string;
  headline_tr: string;
  headline_en: string;
  summary?: string;
  source?: string;
  link?: string;
  target_market: string;
  target_agent: string;
  sentiment: 'positive' | 'negative' | 'neutral';
  score: number;
  badge_color: string;
}

// --- Phase 4: JSON Office Layout System ---

export type FurnitureKind =
  | 'potted_plant'
  | 'office_cabinet'
  | 'printer_fax'
  | 'velvet_sofa'
  | 'whiteboard'
  | 'server_rack'
  | 'coffee_bar'
  | 'water_cooler'
  | 'gold_safe'
  | 'news_radar'
  | 'arcade_kf84'
  | 'conference_table'
  | 'guest_armchair'
  | 'ticker_board'
  | 'desk_lamp'
  | 'rug_accent';

export type FloorStyle = 'parquet_oak' | 'parquet_walnut' | 'slate_grid' | 'checker_diner' | 'marble' | 'emerald_carpet';

export interface PlacedFurniture {
  uid: string;
  kind: FurnitureKind;
  col: number;
  row: number;
  label?: string;
  color?: string;
  blocksMovement?: boolean;
}

export interface FloorTileOverride {
  col: number;
  row: number;
  style: FloorStyle;
}

export interface OfficeLayout {
  version: number;
  cols: number;
  rows: number;
  furniture: PlacedFurniture[];
  floorOverrides: FloorTileOverride[];
}

export type EditorTool = 'none' | 'select' | 'furniture_place' | 'floor_paint' | 'erase';

export interface CameraSnapshot {
  zoom: number;
  panX: number;
  panY: number;
  followAgentId: AgentId | null;
}

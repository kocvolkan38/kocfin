import React, { useCallback, useEffect, useRef, useState } from 'react';
import { OfficeEngine } from './game/OfficeEngine';
import { Header } from './components/Header';
import { ApiKeyModal } from './components/ApiKeyModal';
import { AgentDrawer } from './components/AgentDrawer';
import { LogStream } from './components/LogStream';
import { PortfolioSummary } from './components/PortfolioSummary';
import { ZoomControls } from './components/ZoomControls';
import { OfficeDialogBar } from './components/OfficeDialogBar';
import { CharacterCustomizerModal } from './components/CharacterCustomizerModal';
import { LayoutEditorToolbar } from './components/LayoutEditorToolbar';
import { FinancePortal } from './components/finance/FinancePortal';
import type { AutonomousScanReport } from './components/finance/ModelPortfolioView';
import { NotificationToast } from './components/NotificationToast';
import { cloneLayout, createDefaultLayout } from './game/layout/defaultLayout';
import { assetUrl } from './game/assets';
import { soundEngine } from './utils/sound';
import { APP_VERSION, getLocalNimModel, isNativeAndroid, setLocalNimKey, setLocalNimModel } from './config/appMeta';
import { generateDirectNimAnalysis, hasLocalNimKey } from './services/directNimClient';
import {
  clearNotificationHistory,
  emitAppNotification,
  loadNotificationHistory,
  subscribeNotificationRoutes,
  subscribeNotificationToasts,
  type AppNotificationItem,
  type NotificationRoute,
} from './services/notifications';
import {
  buildIstanbulClock,
  createDemoFinbertItem,
  createInitialDemoLogs,
  createInitialDemoPortfolio,
  createInitialDemoPrices,
  createResetPortfolio,
  DEMO_NEWS_POOL,
  generateDemoAnalysis,
  generateDemoDecision,
} from './services/demoSimulator';
import {
  fetchLiveCandles,
  fetchLiveFinanceNews,
  fetchLiveMarketQuotes,
  fetchLiveTefasFunds,
  fetchSingleTefasFund,
  type LiveTefasFundQuote,
} from './services/liveMarketService';
import {
  buildHistoricalCandles,
  COMMODITIES_CATALOG,
  computeTechnicalSummary,
  INITIAL_PORTFOLIO_TXS,
  STOCK_CATALOG,
  type PortfolioTx,
} from './data/kocfinCatalog';
import type {
  ActivityLog,
  AgentId,
  AgentInfo,
  CameraSnapshot,
  CharacterProfileConfig,
  ClockSchedule,
  EditorTool,
  FinbertNewsItem,
  FloorStyle,
  FurnitureKind,
  MarketPriceItem,
  OfficeAction,
  OfficeDialogMessage,
  OfficeLayout,
  PortfolioData,
} from './types';

const LAYOUT_STORAGE_KEY = 'kocfin_office_layout_v1';
const CHARS_STORAGE_KEY = 'kocfin_character_profiles_v1';
const PORTFOLIO_STORAGE_KEY = 'kocfin_portfolio_v1';
const TXS_STORAGE_KEY = 'kocfin_txs_v1';

const ROTATION_CANDIDATES = [
  { symbol: 'ASELS', name: 'Aselsan Elektronik', market: 'BIST', weight: 6.5, return: 1.8, amount: 6650, currency: 'TRY', entry_price: 386.75, current_price: 386.75, lock_status: 'Yeni Eklendi (24s Kuralı)' },
  { symbol: 'MSFT', name: 'Microsoft Corporation', market: 'NASDAQ', weight: 7.0, return: 1.2, amount: 7180, currency: 'USD', entry_price: 463.73, current_price: 463.73, lock_status: 'Yeni Eklendi (24s Kuralı)' },
  { symbol: 'KCHOL', name: 'Koç Holding', market: 'BIST', weight: 6.0, return: 1.4, amount: 6150, currency: 'TRY', entry_price: 181.8, current_price: 181.8, lock_status: 'Yeni Eklendi (24s Kuralı)' },
  { symbol: 'TI3', name: 'İş Portföy Teknoloji Fonu', market: 'FON', weight: 5.5, return: 1.4, amount: 5620, currency: 'TRY', entry_price: 3.452, current_price: 3.452, lock_status: 'Yeni Eklendi' },
];

function loadSavedPortfolio(): PortfolioData {
  try {
    const raw = localStorage.getItem(PORTFOLIO_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PortfolioData;
      if (parsed && typeof parsed.total_value === 'number' && Array.isArray(parsed.top_holdings)) {
        return parsed;
      }
    }
  } catch {
    // ignore
  }
  return createInitialDemoPortfolio();
}

function loadSavedTransactions(): PortfolioTx[] {
  try {
    const raw = localStorage.getItem(TXS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PortfolioTx[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  return INITIAL_PORTFOLIO_TXS;
}

export const App: React.FC = () => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<OfficeEngine | null>(null);

  const [activeView, setActiveView] = useState<'finance' | 'pixel'>('finance');
  const [pendingFocusAgentId, setPendingFocusAgentId] = useState<AgentId | null>(null);
  const [splashStage, setSplashStage] = useState<'visible' | 'fading' | 'hidden'>('visible');

  // Branded KOÇFİN launch splash screen (Android APK & Web startup)
  useEffect(() => {
    const t1 = window.setTimeout(() => setSplashStage('fading'), 1150);
    const t2 = window.setTimeout(() => setSplashStage('hidden'), 1550);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, []);

  // Core UI state
  const [isDarkTheme, setIsDarkTheme] = useState(true);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [clockSchedule, setClockSchedule] = useState<ClockSchedule | null>(null);
  const [isSimulatedTime, setIsSimulatedTime] = useState(false);
  const simTimeRef = useRef({ isSim: false, hour: 14, min: 30 });
  const [isConfigured, setIsConfigured] = useState(() => hasLocalNimKey());
  const [currentModel, setCurrentModel] = useState(() => getLocalNimModel());
  const [isApiKeyModalOpen, setIsApiKeyModalOpen] = useState(false);

  // Shared live financial & agent state
  const [selectedAgent, setSelectedAgent] = useState<AgentInfo | null>(null);
  const [agentsSnapshot, setAgentsSnapshot] = useState<AgentInfo[]>([]);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [portfolio, setPortfolio] = useState<PortfolioData | null>(() => loadSavedPortfolio());
  const [transactions, setTransactions] = useState<PortfolioTx[]>(() => loadSavedTransactions());
  const portfolioRef = useRef<PortfolioData | null>(portfolio);
  const prevHoldingsRef = useRef<Set<string>>(
    new Set((portfolio?.top_holdings || []).map(h => h.symbol))
  );
  const signalMapRef = useRef<Record<string, 'AL' | 'SAT' | 'TUT'>>({
    THYAO: 'TUT',
    ASELS: 'AL',
    NVDA: 'AL',
    AAPL: 'TUT',
    'ONS ALTIN': 'AL',
    BRENT: 'TUT',
    PPZ: 'AL',
  });
  const [prices, setPrices] = useState<Record<string, MarketPriceItem>>(() => createInitialDemoPrices());
  const pricesRef = useRef<Record<string, MarketPriceItem>>(prices);
  const [liveFunds, setLiveFunds] = useState<Record<string, LiveTefasFundQuote>>({});
  const [lastScanReport, setLastScanReport] = useState<AutonomousScanReport | null>(null);
  const [isLivePrices, setIsLivePrices] = useState(false);
  const [lastPricesSync, setLastPricesSync] = useState<string | null>(null);
  const [newsFeed, setNewsFeed] = useState<FinbertNewsItem[]>([]);
  const [portfolioBeta, setPortfolioBeta] = useState<number>(1.08);

  // In-App Notification Toast + History + Deep-Link Route
  const [activeToast, setActiveToast] = useState<AppNotificationItem | null>(null);
  const [notificationHistory, setNotificationHistory] = useState<AppNotificationItem[]>(() => loadNotificationHistory());
  const [pendingRoute, setPendingRoute] = useState<NotificationRoute | null>(null);

  // Phase 1: Camera state
  const [camera, setCamera] = useState<CameraSnapshot>({ zoom: 2, panX: 0, panY: 0, followAgentId: null });

  // Phase 2: RPG Dialog Bar
  const [activeDialog, setActiveDialog] = useState<OfficeDialogMessage | null>(null);

  // Phase 3A: Character Customizer
  const [isCharModalOpen, setIsCharModalOpen] = useState(false);
  const [characterProfiles, setCharacterProfiles] = useState<CharacterProfileConfig[]>([]);

  // Phase 4: Visual Office Layout Editor
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editorTool, setEditorTool] = useState<EditorTool>('furniture_place');
  const [editorFurnitureKind, setEditorFurnitureKind] = useState<FurnitureKind>('potted_plant');
  const [editorFloorStyle, setEditorFloorStyle] = useState<FloorStyle>('parquet_oak');
  const [officeLayout, setOfficeLayout] = useState<OfficeLayout>(() => createDefaultLayout());
  const [layoutHistory, setLayoutHistory] = useState<OfficeLayout[]>([]);

  // Phase 5: Sound & 8-bit Radio
  const [sfxEnabled, setSfxEnabled] = useState(false);
  const [radioEnabled, setRadioEnabled] = useState(false);

  const handleNavigateFromNotification = useCallback((route: NotificationRoute) => {
    if (route.tab === 'pixel') {
      if (route.agentId) setPendingFocusAgentId(route.agentId);
      setActiveView('pixel');
      return;
    }
    setIsEditorOpen(false);
    engineRef.current?.setEditorMode(false);
    setActiveView('finance');
    setPendingRoute(route);
  }, []);

  // Subscribe to notification toasts & Android/Web deep-link notification taps
  useEffect(() => {
    const unsubToast = subscribeNotificationToasts((item) => {
      setActiveToast(item);
      setNotificationHistory(loadNotificationHistory());
    });
    const unsubRoute = subscribeNotificationRoutes((route) => {
      handleNavigateFromNotification(route);
    });
    return () => {
      unsubToast();
      unsubRoute();
    };
  }, [handleNavigateFromNotification]);

  useEffect(() => {
    if (!activeToast) return;
    const t = window.setTimeout(() => setActiveToast(null), 5500);
    return () => window.clearTimeout(t);
  }, [activeToast]);

  // Watch portfolio additions & removals -> emit configurable notifications!
  const applyPortfolioWithNotifications = useCallback((nextPortfolio: PortfolioData) => {
    const prevSet = prevHoldingsRef.current;
    const nextHoldings = nextPortfolio.top_holdings || [];
    const nextSet = new Set(nextHoldings.map(h => h.symbol));

    for (const h of nextHoldings) {
      if (!prevSet.has(h.symbol)) {
        emitAppNotification(
          'portfolioAdd',
          `💼 Portföye Eklendi: ${h.symbol}`,
          `${h.name} (${h.market}) portföye %${h.weight} ağırlıkla eklendi.`,
          false,
          { tab: 'portfolio' }
        );
      }
    }
    for (const oldSym of prevSet) {
      if (!nextSet.has(oldSym)) {
        emitAppNotification(
          'portfolioRemove',
          `📤 Portföyden Çıkarıldı: ${oldSym}`,
          `${oldSym} pozisyonu kapatılarak portföyden çıkarıldı.`,
          false,
          { tab: 'portfolio' }
        );
      }
    }

    prevHoldingsRef.current = nextSet;
    portfolioRef.current = nextPortfolio;
    setPortfolio(nextPortfolio);
    try {
      localStorage.setItem(PORTFOLIO_STORAGE_KEY, JSON.stringify(nextPortfolio));
    } catch {
      // ignore
    }
  }, []);

  const syncLiveQuotesNow = useCallback(async (fromBackend = false) => {
    try {
      if (fromBackend && !isNativeAndroid()) {
        const res = await fetch('/api/prices');
        if (res.ok && (res.headers.get('content-type') || '').includes('application/json')) {
          const data = (await res.json()) as Record<string, MarketPriceItem>;
          if (data && Object.keys(data).length > 0) {
            pricesRef.current = { ...pricesRef.current, ...data };
            setPrices(pricesRef.current);
            setIsLivePrices(true);
            setLastPricesSync(new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
            return;
          }
        }
      }

      const { quotes, liveCount } = await fetchLiveMarketQuotes();
      if (liveCount > 0) {
        const prev = pricesRef.current;
        for (const [sym, q] of Object.entries(quotes)) {
          const oldChg = prev[sym]?.change_pct ?? 0;
          if (Math.abs(q.change_pct) >= 3.0 && Math.abs(oldChg) < 3.0) {
            const targetRoute: NotificationRoute =
              q.market === 'EMTIA'
                ? { tab: 'commodity', id: sym }
                : q.market === 'FON'
                ? { tab: 'fund', code: sym }
                : { tab: 'stock', symbol: sym };
            emitAppNotification(
              'priceAlerts',
              `📈 Canlı Fiyat Hareketi: ${sym}`,
              `${q.name} ${q.change_pct >= 0 ? '+' : ''}%${q.change_pct.toFixed(2)} seviyesinde.`,
              false,
              targetRoute
            );
          }
        }

        const merged = { ...prev, ...quotes };
        pricesRef.current = merged;
        setPrices(merged);
        setIsLivePrices(true);
        setLastPricesSync(new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));

        // Revalue current holdings with real live prices
        const currPort = portfolioRef.current;
        if (currPort && currPort.top_holdings.length > 0) {
          const updatedHoldings = currPort.top_holdings.map(h => {
            const liveQ = merged[h.symbol];
            if (!liveQ) return h;
            const entry = h.entry_price || liveQ.price;
            const ret = entry > 0 ? Number((((liveQ.price - entry) / entry) * 100).toFixed(2)) : 0;
            return { ...h, current_price: liveQ.price, return: ret };
          });
          const nextPort: PortfolioData = { ...currPort, top_holdings: updatedHoldings };
          portfolioRef.current = nextPort;
          setPortfolio(nextPort);
        }
      }
    } catch {
      // keep existing quotes
    }
  }, []);

  const syncLiveFundsNow = useCallback(async () => {
    try {
      const funds = await fetchLiveTefasFunds();
      if (funds && Object.keys(funds).length > 0) {
        setLiveFunds(funds);
        setPrices(prev => {
          const next = { ...prev };
          for (const [code, f] of Object.entries(funds)) {
            if (f.price > 0) {
              next[code] = {
                symbol: code,
                name: f.name || prev[code]?.name || code,
                market: 'FON',
                price: f.price,
                currency: 'TRY',
                change_pct: f.dailyChangePct ?? 0,
                bid: f.price,
                ask: f.price,
              };
            }
          }
          pricesRef.current = next;
          return next;
        });
      }
    } catch {
      // ignore
    }
  }, []);

  const handleLookupTefasFund = useCallback(async (code: string): Promise<LiveTefasFundQuote | null> => {
    const found = await fetchSingleTefasFund(code);
    if (found) {
      setLiveFunds(prev => ({ ...prev, [found.code]: found }));
    }
    return found;
  }, []);

  const syncLiveNewsNow = useCallback(async () => {
    try {
      const liveItems = await fetchLiveFinanceNews();
      if (liveItems && liveItems.length > 0) {
        setNewsFeed(liveItems);
      }
    } catch {
      // keep existing news
    }
  }, []);
  // Track signal flips (e.g., AL -> SAT or TUT -> AL) -> emit notification!
  // CRITICAL RULE: NEVER emit a SAT signal for an instrument NOT held in the portfolio!
  const checkAndNotifySignalFlip = useCallback((symbol: string, nextSignal?: string, agentName = 'Analist') => {
    if (!symbol || !nextSignal) return;
    const key = symbol.toUpperCase();
    const isHeld = Boolean(portfolioRef.current?.top_holdings?.some(h => h.symbol.toUpperCase() === key));
    const norm = nextSignal.toUpperCase();
    let mapped: 'AL' | 'SAT' | 'TUT' | null =
      norm.includes('SAT') ? 'SAT' : norm.includes('AL') || norm.includes('ARTIR') ? 'AL' : norm.includes('TUT') || norm.includes('KORU') || norm.includes('BEKLE') ? 'TUT' : null;
    if (!mapped) return;
    if (mapped === 'SAT' && !isHeld) {
      mapped = 'TUT'; // Never produce SAT for non-held instruments!
    }

    const prev = signalMapRef.current[key];
    if (prev && prev !== mapped) {
      const targetRoute: NotificationRoute =
        key === 'GTL' || key === 'PPZ' || key === 'TI1' || key === 'TI3' || key === 'MAC' || key === 'TETYL'
          ? { tab: 'fund', code: key }
          : key.includes('ALTIN') || key.includes('BRENT') || key.includes('GÜMÜŞ') || key === 'WTI' || key === 'BAKIR'
          ? { tab: 'commodity', id: key }
          : { tab: 'stock', symbol: key };
      const displayNext = mapped === 'TUT' && !isHeld ? 'BEKLE' : mapped;
      emitAppNotification(
        'signalChanges',
        `🔄 Sinyal Değişimi: ${key} (${prev} → ${displayNext})`,
        `${agentName}, ${key} için sinyalini ${prev} yönünden ${displayNext} yönüne güncelledi.`,
        false,
        targetRoute
      );
    }
    signalMapRef.current[key] = mapped;
  }, []);

  const syncAgentsFromEngine = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    const list: AgentInfo[] = [];
    engine.agents.forEach((ag) => list.push({ ...ag }));
    setAgentsSnapshot(list);
    setCharacterProfiles(engine.getCharacterProfiles());
  }, []);

  const executeOfficeAction = useCallback((action?: OfficeAction) => {
    const engine = engineRef.current;
    if (!engine || !action) return;
    if (action.kind === 'visit_volkan' || action.kind === 'deliver_news') {
      const cat = action.category === 'arcade' ? 'dialog' : (action.category || 'analysis');
      engine.triggerAgentVisit(
        action.from_agent,
        action.to_agent || 'volkan',
        action.gist,
        cat,
        action.linger_sec || 4.8
      );
    } else if (action.kind === 'arcade_break') {
      engine.triggerArcadePlay(action.from_agent);
    } else if (action.kind === 'coffee_break') {
      engine.triggerCoffeeBreak(action.from_agent);
    } else if (action.kind === 'team_huddle') {
      engine.triggerTeamHuddle(action.gist);
    }
  }, []);

  // Theme sync
  useEffect(() => {
    if (isDarkTheme) document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
    engineRef.current?.setDarkTheme(isDarkTheme);
  }, [isDarkTheme]);

  // Portfolio sync into OfficeEngine
  useEffect(() => {
    if (engineRef.current && portfolio) {
      engineRef.current.setPortfolioData(portfolio);
    }
  }, [portfolio]);

  // Dialog auto-expire
  useEffect(() => {
    if (!activeDialog) return;
    const ms = Math.max(1200, activeDialog.expiresAt - Date.now());
    const t = window.setTimeout(() => setActiveDialog(null), ms);
    return () => window.clearTimeout(t);
  }, [activeDialog]);

  // Initialize persistent OfficeEngine
  useEffect(() => {
    if (!canvasRef.current) return;

    const engine = new OfficeEngine({
      canvas: canvasRef.current,
      onAgentClick: (agentId: AgentId) => {
        const ag = engine.agents.get(agentId) || null;
        setSelectedAgent(ag ? { ...ag } : null);
      },
      onDialogShow: (msg) => setActiveDialog(msg),
      onCameraChange: (snap) => setCamera(snap),
      onLayoutChange: (nextLayout) => {
        setOfficeLayout(prev => {
          setLayoutHistory(h => [...h.slice(-19), cloneLayout(prev)]);
          return nextLayout;
        });
      },
      onSound: (kind) => soundEngine.playSfx(kind),
    });

    engineRef.current = engine;

    try {
      const savedLayout = localStorage.getItem(LAYOUT_STORAGE_KEY);
      if (savedLayout) {
        const parsed = JSON.parse(savedLayout) as OfficeLayout;
        if (Array.isArray(parsed.furniture)) {
          engine.setLayout(parsed);
          setOfficeLayout(parsed);
        }
      }
      const savedChars = localStorage.getItem(CHARS_STORAGE_KEY);
      if (savedChars) {
        const parsed = JSON.parse(savedChars) as CharacterProfileConfig[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          engine.applyCharacterProfiles(parsed);
        }
      }
    } catch {
      // ignore
    }

    syncAgentsFromEngine();
    engine.start();

    return () => {
      engine.stop();
    };
  }, [syncAgentsFromEngine]);

  // Responsive full-screen portrait & landscape canvas sizing
  useEffect(() => {
    if (activeView !== 'pixel') return;

    const updateViewport = (refit = false) => {
      const stage = stageRef.current;
      const engine = engineRef.current;
      if (!stage || !engine) return;
      const w = Math.max(320, Math.floor(stage.clientWidth));
      const h = Math.max(240, Math.floor(stage.clientHeight));
      engine.resizeViewport(w, h);
      if (refit) engine.fitCamera();
    };

    const raf = requestAnimationFrame(() => {
      updateViewport(true);
      if (pendingFocusAgentId && engineRef.current) {
        engineRef.current.selectedAgentId = pendingFocusAgentId;
        engineRef.current.followAgent(pendingFocusAgentId);
        const ag = engineRef.current.agents.get(pendingFocusAgentId) || null;
        setSelectedAgent(ag ? { ...ag } : null);
        setPendingFocusAgentId(null);
      }
    });

    const onOrientOrResize = () => {
      window.setTimeout(() => updateViewport(!engineRef.current?.camera.followAgentId), 120);
    };

    const ro = new ResizeObserver(() => updateViewport(false));
    if (stageRef.current) ro.observe(stageRef.current);
    window.addEventListener('orientationchange', onOrientOrResize);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('orientationchange', onOrientOrResize);
    };
  }, [activeView, pendingFocusAgentId]);

  // Connect to same-origin backend (if self-hosted web) OR run standalone/direct-NIM engine (Android APK / GitHub Pages)
  useEffect(() => {
    let eventSource: EventSource | null = null;
    let demoClockInterval: number | null = null;
    let demoEventInterval: number | null = null;
    let livePriceInterval: number | null = null;
    let cancelled = false;

    const startStandaloneEngine = () => {
      if (cancelled) return;
      setIsDemoMode(true);
      setIsConfigured(hasLocalNimKey());
      const initClock = buildIstanbulClock(simTimeRef.current.isSim, simTimeRef.current.hour, simTimeRef.current.min);
      const initPortfolio = loadSavedPortfolio();
      const initPrices = createInitialDemoPrices();
      setClockSchedule(initClock);
      prevHoldingsRef.current = new Set((initPortfolio.top_holdings || []).map(h => h.symbol));
      portfolioRef.current = initPortfolio;
      setPortfolio(initPortfolio);
      pricesRef.current = initPrices;
      setPrices(initPrices);
      setLogs(createInitialDemoLogs());
      engineRef.current?.setClockSchedule(initClock);
      engineRef.current?.setPortfolioData(initPortfolio);
      syncAgentsFromEngine();

      // Immediately fetch real live Yahoo Finance quotes + live TEFAS funds + live RSS news
      syncLiveQuotesNow(false);
      syncLiveFundsNow();
      syncLiveNewsNow();
      livePriceInterval = window.setInterval(() => {
        syncLiveQuotesNow(false);
      }, 45000);

      setNewsFeed(
        DEMO_NEWS_POOL.slice(0, 6).map(n =>
          createDemoFinbertItem(n.headline, n.market, n.target, n.sentiment, n.score, n.headlineEn, n.summary, n.source, n.link)
        )
      );

      demoClockInterval = window.setInterval(() => {
        const c = buildIstanbulClock(simTimeRef.current.isSim, simTimeRef.current.hour, simTimeRef.current.min);
        setClockSchedule(c);
        engineRef.current?.setClockSchedule(c);
        syncAgentsFromEngine();
      }, 2500);

      demoEventInterval = window.setInterval(async () => {
        const engine = engineRef.current;
        if (!engine) return;
        const activeIds: AgentId[] = [];
        engine.agents.forEach((ag) => {
          if (ag.shiftStatus !== 'OUT_OF_OFFICE' && ag.state !== 'OFFLINE') activeIds.push(ag.id);
        });
        if (activeIds.length === 0) return;

        const roll = Math.random();
        const ts = new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

        if (roll < 0.28 && activeIds.includes('mujde')) {
          const item = DEMO_NEWS_POOL[Math.floor(Math.random() * DEMO_NEWS_POOL.length)];
          const target = activeIds.includes(item.target) ? item.target : activeIds[0];
          const fb = createDemoFinbertItem(item.headline, item.market, target, item.sentiment, item.score, item.headlineEn, item.summary, item.source, item.link);
          setNewsFeed(prev => [fb, ...prev.slice(0, 39)]);
          engine.triggerNewsDelivery(target, item.headline);
          emitAppNotification(
            'breakingNews',
            `📰 Yeni Haber [${item.market.toUpperCase()}]`,
            `${item.headline} (FinBERT: ${item.sentiment.toUpperCase()} %${Math.round(item.score * 100)})`,
            false,
            { tab: 'news' }
          );
          setLogs(prev => [
            { id: `d-news-${Date.now()}`, timestamp: ts, agent_id: 'mujde', agent_name: 'Müjde', category: 'SICAK HABER', message: `${target.toUpperCase()} masasına ulaştırıldı: ${item.headline}` },
            ...prev.slice(0, 99),
          ]);
        } else if (roll < 0.58) {
          const analysts = activeIds.filter(id => id !== 'volkan' && id !== 'mujde');
          const chosen = analysts.length > 0 ? analysts[Math.floor(Math.random() * analysts.length)] : activeIds[0];
          const ag = engine.agents.get(chosen);
          const symMap: Record<string, string> = { cengiz: 'THYAO', asuman: 'NVDA', demir: 'BRENT', dogan: 'PPZ' };
          const targetSym = symMap[chosen] || 'THYAO';

          // If user entered a direct NVIDIA NIM key, run live direct model call; otherwise simulated
          const targetIsHeld = Boolean(portfolioRef.current?.top_holdings?.some(h => h.symbol.toUpperCase() === targetSym.toUpperCase()));
          const liveDirect = hasLocalNimKey() ? await generateDirectNimAnalysis(chosen, targetSym, undefined, targetIsHeld) : null;
          const result = liveDirect || generateDemoAnalysis(chosen, targetSym, undefined, targetIsHeld);
          const allowedSigs = targetIsHeld ? (['AL', 'SAT', 'TUT'] as const) : (['AL', 'BEKLE'] as const);
          const sig = liveDirect?.action || allowedSigs[Math.floor(Math.random() * allowedSigs.length)];

          checkAndNotifySignalFlip(targetSym, sig, ag?.name || chosen);

          if (ag) {
            ag.thoughts = {
              current_focus: result.analysis.slice(0, 68),
              active_action: `Sinyal: ${sig} • Volkan ile paylaşılıyor.`,
              market_sentiment: sig === 'AL' ? 'BOĞA (AL)' : sig === 'SAT' ? 'TEMKİNLİ (SAT)' : 'NÖTR (TUT)',
              internal_monologue: 'Güncel raporumu baş portföy yöneticisine sunuyorum.',
              recent_activities: [result.analysis.slice(0, 80)],
            };
          }
          if (chosen !== 'volkan' && activeIds.includes('volkan')) {
            engine.triggerAgentVisit(chosen, 'volkan', result.office_action.gist, 'analysis', 4.5);
          } else {
            engine.showSpeechBubble(chosen, result.analysis.slice(0, 38) + '...', 'analysis', 5000);
          }
          setLogs(prev => [
            { id: `d-an-${Date.now()}`, timestamp: ts, agent_id: chosen, agent_name: ag?.name || chosen, category: liveDirect ? 'NIM ANALİZ' : 'ANALİZ', message: result.analysis },
            ...prev.slice(0, 99),
          ]);
        } else if (roll < 0.84 && portfolioRef.current && portfolioRef.current.top_holdings.length > 0) {
          const dec = generateDemoDecision(portfolioRef.current);
          const nextPort: PortfolioData = {
            ...dec.portfolio,
            top_holdings: [...dec.portfolio.top_holdings],
          };
          if (dec.badge.type === 'APPROVED' && Math.random() < 0.35) {
            if (nextPort.top_holdings.length < 5) {
              const cand = ROTATION_CANDIDATES.find(c => !nextPort.top_holdings.some(h => h.symbol === c.symbol));
              if (cand) {
                const liveQ = pricesRef.current[cand.symbol];
                nextPort.top_holdings.push({
                  ...cand,
                  entry_price: liveQ?.price ?? cand.entry_price,
                  current_price: liveQ?.price ?? cand.current_price,
                });
              }
            } else {
              const removableIdx = nextPort.top_holdings.findIndex(h => ROTATION_CANDIDATES.some(c => c.symbol === h.symbol));
              if (removableIdx >= 0) nextPort.top_holdings.splice(removableIdx, 1);
            }
          }
          applyPortfolioWithNotifications(nextPort);
          engine.showVolkanDecision(dec.badge);
          engine.showSpeechBubble('volkan', `${dec.badge.symbol}: ${dec.badge.text}`, 'decision', 5000);
          if (dec.badge.type === 'APPROVED') {
            emitAppNotification(
              'volkanDecisions',
              `Volkan: ${dec.badge.symbol} ${dec.badge.text}`,
              dec.message,
              false,
              { tab: 'portfolio' }
            );
          }
          setLogs(prev => [
            { id: `d-dec-${Date.now()}`, timestamp: ts, agent_id: 'volkan', agent_name: 'Volkan', category: dec.badge.type === 'APPROVED' ? 'PORTFÖY ONAY' : 'PORTFÖY RET', message: dec.message },
            ...prev.slice(0, 99),
          ]);
        } else {
          const chosen = activeIds[Math.floor(Math.random() * activeIds.length)];
          if (Math.random() < 0.5) engine.triggerArcadePlay(chosen);
          else engine.triggerCoffeeBreak(chosen);
        }
        syncAgentsFromEngine();
      }, 11000);
    };

    const connectBackend = async () => {
      // On Android APK, NEVER require a separate server — run standalone + direct NVIDIA NIM!
      if (isNativeAndroid()) {
        startStandaloneEngine();
        return;
      }

      try {
        const controller = new AbortController();
        const timeout = window.setTimeout(() => controller.abort(), 2200);
        const statusRes = await fetch('/api/status', { signal: controller.signal });
        window.clearTimeout(timeout);
        if (!statusRes.ok) throw new Error('Backend unavailable');
        const contentType = statusRes.headers.get('content-type') || '';
        if (!contentType.includes('application/json')) throw new Error('Static host');

        const statusData = await statusRes.json();
        if (cancelled) return;

        setIsDemoMode(false);
        setIsConfigured(statusData.api_key_configured || hasLocalNimKey());
        setCurrentModel(statusData.model);
        setClockSchedule(statusData.clock);
        setIsSimulatedTime(statusData.is_simulated_clock);
        if (statusData.prices) {
          pricesRef.current = statusData.prices;
          setPrices(statusData.prices);
          setIsLivePrices(true);
          setLastPricesSync(new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
        }
        syncLiveFundsNow();
        livePriceInterval = window.setInterval(() => {
          syncLiveQuotesNow(true);
        }, 45000);
        if (statusData.clock) engineRef.current?.setClockSchedule(statusData.clock);

        const [portRes, logsRes, newsRes, betaRes, layoutRes, charsRes] = await Promise.allSettled([
          fetch('/api/portfolio').then(r => r.json()),
          fetch('/api/logs').then(r => r.json()),
          fetch('/api/news/feed').then(r => r.json()),
          fetch('/api/portfolio/beta').then(r => r.json()),
          fetch('/api/layout').then(r => (r.ok ? r.json() : null)),
          fetch('/api/characters').then(r => (r.ok ? r.json() : null)),
        ]);

        if (portRes.status === 'fulfilled' && portRes.value) {
          prevHoldingsRef.current = new Set((portRes.value.top_holdings || []).map((h: any) => h.symbol));
          portfolioRef.current = portRes.value;
          setPortfolio(portRes.value);
        }
        if (logsRes.status === 'fulfilled' && logsRes.value?.logs) setLogs(logsRes.value.logs);
        if (newsRes.status === 'fulfilled' && newsRes.value?.feed) setNewsFeed(newsRes.value.feed);
        if (betaRes.status === 'fulfilled' && betaRes.value?.portfolio_beta) setPortfolioBeta(betaRes.value.portfolio_beta);
        if (layoutRes.status === 'fulfilled' && layoutRes.value?.furniture) {
          engineRef.current?.setLayout(layoutRes.value);
          setOfficeLayout(layoutRes.value);
        }
        if (charsRes.status === 'fulfilled' && Array.isArray(charsRes.value?.profiles) && charsRes.value.profiles.length > 0) {
          engineRef.current?.applyCharacterProfiles(charsRes.value.profiles);
        }
        syncAgentsFromEngine();

        eventSource = new EventSource('/api/events');
        eventSource.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            const engine = engineRef.current;

            const updateThoughts = (thoughtsMap?: any) => {
              if (!thoughtsMap || !engine) return;
              for (const [aid, t] of Object.entries(thoughtsMap)) {
                const ag = engine.agents.get(aid);
                if (ag) ag.thoughts = t as any;
              }
              syncAgentsFromEngine();
              setSelectedAgent(prev => {
                if (!prev) return null;
                const updated = engine.agents.get(prev.id);
                return updated ? { ...updated } : prev;
              });
            };

            if (data.type === 'INIT') {
              setClockSchedule(data.clock);
              setIsConfigured(data.is_configured || hasLocalNimKey());
              if (data.portfolio) {
                prevHoldingsRef.current = new Set((data.portfolio.top_holdings || []).map((h: any) => h.symbol));
                portfolioRef.current = data.portfolio;
                setPortfolio(data.portfolio);
              }
              if (data.prices) setPrices(data.prices);
              if (data.logs) setLogs(data.logs);
              if (engine && data.clock) engine.setClockSchedule(data.clock);
              if (data.thoughts) updateThoughts(data.thoughts);
            } else if (data.type === 'HEARTBEAT') {
              setClockSchedule(data.clock);
              if (engine && data.clock) engine.setClockSchedule(data.clock);
            } else if (data.type === 'NEWS_DISPATCH') {
              engine?.triggerNewsDelivery(data.target, data.headline);
              if (data.thoughts) updateThoughts(data.thoughts);
              if (data.finbert) setNewsFeed(prev => [data.finbert, ...prev.slice(0, 49)]);
              emitAppNotification(
                'breakingNews',
                `📰 Yeni Haber [${String(data.target_market || '').toUpperCase()}]`,
                data.headline,
                false,
                { tab: 'news' }
              );
              setLogs(prev => [
                {
                  id: `log-${Date.now()}`,
                  timestamp: data.timestamp,
                  agent_id: 'mujde',
                  agent_name: 'Müjde',
                  category: 'SICAK HABER',
                  message: `${String(data.target).toUpperCase()} masasına ulaştırıldı: ${data.headline}`,
                },
                ...prev.slice(0, 100),
              ]);
            } else if (data.type === 'AGENT_VISIT') {
              executeOfficeAction(data.action);
              if (data.thoughts) updateThoughts(data.thoughts);
            } else if (data.type === 'AGENT_DIALOG') {
              setActiveDialog({
                id: `srv-dlg-${Date.now()}`,
                fromId: data.from_id,
                fromName: data.from_name,
                toId: data.to_id,
                toName: data.to_name,
                category: data.category || 'dialog',
                text: data.text,
                timestamp: data.timestamp,
                expiresAt: Date.now() + 6000,
              });
            } else if (data.type === 'ARCADE_PLAY') {
              engine?.triggerArcadePlay(data.agent_id);
              if (data.thoughts) updateThoughts(data.thoughts);
            } else if (data.type === 'ANALYSIS_UPDATE') {
              if (data.office_action) executeOfficeAction(data.office_action);
              else engine?.showSpeechBubble(data.agent_id, data.bubble, 'analysis', 5000);
              if (data.analysis?.action) {
                const match = String(data.analysis.analysis || '').match(/\[([A-Z0-9\s]+)\]/);
                checkAndNotifySignalFlip(match?.[1] || data.agent_name, data.analysis.action, data.agent_name);
              }
              if (data.thoughts) updateThoughts(data.thoughts);
              setLogs(prev => [
                {
                  id: `log-${Date.now()}`,
                  timestamp: data.timestamp,
                  agent_id: data.agent_id,
                  agent_name: data.agent_name,
                  category: 'ANALİZ',
                  message: data.analysis?.analysis || 'Piyasa analizi tamamlandı.',
                },
                ...prev.slice(0, 100),
              ]);
            } else if (data.type === 'PORTFOLIO_UPDATE') {
              if (data.portfolio) applyPortfolioWithNotifications(data.portfolio);
            } else if (data.type === 'VOLKAN_DECISION') {
              engine?.showSpeechBubble('volkan', data.bubble, 'decision', 6000);
              if (data.decision_badge) {
                engine?.showVolkanDecision(data.decision_badge);
                if (data.decision_badge.type === 'APPROVED') {
                  emitAppNotification(
                    'volkanDecisions',
                    `Volkan: ${data.decision_badge.symbol} ${data.decision_badge.text}`,
                    data.message || data.decision_badge.reason || 'Portföy kararı onaylandı.',
                    false,
                    { tab: 'portfolio' }
                  );
                }
              }
              if (data.thoughts) updateThoughts(data.thoughts);
              if (data.portfolio) applyPortfolioWithNotifications(data.portfolio);
              setLogs(prev => [
                {
                  id: `log-${Date.now()}`,
                  timestamp: data.timestamp,
                  agent_id: 'volkan',
                  agent_name: 'Volkan',
                  category: data.decision_badge?.type === 'APPROVED' ? 'PORTFÖY ONAY' : 'PORTFÖY RET / KURAL',
                  message: data.message || 'Portföy dengelendi.',
                },
                ...prev.slice(0, 100),
              ]);
            }
          } catch (e) {
            console.error('SSE parse error:', e);
          }
        };
      } catch {
        startStandaloneEngine();
      }
    };

    connectBackend();

    return () => {
      cancelled = true;
      eventSource?.close();
      if (demoClockInterval !== null) window.clearInterval(demoClockInterval);
      if (demoEventInterval !== null) window.clearInterval(demoEventInterval);
      if (livePriceInterval !== null) window.clearInterval(livePriceInterval);
    };
  }, [applyPortfolioWithNotifications, checkAndNotifySignalFlip, executeOfficeAction, syncAgentsFromEngine, syncLiveFundsNow, syncLiveNewsNow, syncLiveQuotesNow]);

  // --- Shared Handlers ---

  const handleWatchAgents = (focusAgentId?: AgentId) => {
    if (focusAgentId) setPendingFocusAgentId(focusAgentId);
    setActiveView('pixel');
  };

  const handleSaveApiKey = async (key: string, model: string): Promise<boolean> => {
    setLocalNimKey(key);
    setLocalNimModel(model);
    setCurrentModel(model);
    setIsConfigured(key.trim().length > 8);

    if (isDemoMode || isNativeAndroid()) {
      return true;
    }
    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ api_key: key, model }),
      });
      const data = await res.json();
      setIsConfigured(data.is_configured || hasLocalNimKey());
      return Boolean(data.success);
    } catch {
      return true;
    }
  };

  const handleClearApiKey = () => {
    setLocalNimKey('');
    setIsConfigured(false);
  };

  const handleResetPortfolio = async (initialCapital = 100000) => {
    const cap = Math.max(1000, Math.round(initialCapital));
    let nextPort = createResetPortfolio(cap);

    if (!isDemoMode && !isNativeAndroid()) {
      try {
        const res = await fetch('/api/portfolio/reset', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ initial_capital: cap }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data?.portfolio) nextPort = data.portfolio;
        }
      } catch {
        // fallback to local reset
      }
    }

    prevHoldingsRef.current = new Set();
    portfolioRef.current = nextPort;
    setPortfolio(nextPort);
    setPortfolioBeta(0.02);
    engineRef.current?.setPortfolioData(nextPort);

    const nowStr = new Date().toLocaleString('tr-TR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
    const resetTx: PortfolioTx[] = [
      {
        id: `tx-reset-${Date.now()}`,
        date: nowStr,
        type: 'KALKAN',
        code: 'GTL',
        market: 'FON',
        amountTL: cap,
        price: 0.1398,
        agent: 'Volkan (Sıfırlama)',
        reason: `Portföy sıfırlandı. ₺${cap.toLocaleString('tr-TR')} başlangıç sermayesi %100 GTL Sıfır-Nakit Kalkanına aktarıldı.`,
      },
    ];
    setTransactions(resetTx);

    try {
      localStorage.setItem(PORTFOLIO_STORAGE_KEY, JSON.stringify(nextPort));
      localStorage.setItem(TXS_STORAGE_KEY, JSON.stringify(resetTx));
    } catch {
      // ignore
    }

    const ts = new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    setLogs(prev => [
      {
        id: `reset-${Date.now()}`,
        timestamp: ts,
        agent_id: 'volkan',
        agent_name: 'Volkan',
        category: 'PORTFÖY SIFIRLANDI',
        message: `Portföy ₺${cap.toLocaleString('tr-TR')} başlangıç sermayesine (%100 GTL) sıfırlandı.`,
      },
      ...prev.slice(0, 99),
    ]);

    engineRef.current?.showSpeechBubble('volkan', `Portföy ₺${cap.toLocaleString('tr-TR')} olarak sıfırlandı!`, 'decision', 5000);
    emitAppNotification(
      'volkanDecisions',
      '🔄 Portföy Sıfırlandı',
      `Tüm pozisyonlar kapatıldı. Yeni başlangıç sermayesi: ₺${cap.toLocaleString('tr-TR')} (%100 GTL Nakit Kalkanı).`,
      true,
      { tab: 'portfolio' }
    );
  };

  const handleToggleTimeSimulation = async (isSim: boolean, hour?: number, minute?: number) => {
    simTimeRef.current = {
      isSim,
      hour: hour ?? simTimeRef.current.hour,
      min: minute ?? simTimeRef.current.min,
    };
    setIsSimulatedTime(isSim);

    if (isDemoMode || isNativeAndroid()) {
      const c = buildIstanbulClock(isSim, simTimeRef.current.hour, simTimeRef.current.min);
      setClockSchedule(c);
      engineRef.current?.setClockSchedule(c);
      syncAgentsFromEngine();
      return;
    }

    try {
      const res = await fetch('/api/clock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_simulated: isSim, simulated_hour: hour, simulated_minute: minute }),
      });
      const data = await res.json();
      if (data.clock) {
        setClockSchedule(data.clock);
        engineRef.current?.setClockSchedule(data.clock);
        syncAgentsFromEngine();
      }
    } catch (e) {
      console.error('Clock update error:', e);
    }
  };

  const handleTriggerArcade = () => {
    const engine = engineRef.current;
    if (!engine) return;
    const active = Array.from(engine.agents.values()).filter(a => a.shiftStatus !== 'OUT_OF_OFFICE');
    if (active.length === 0) return;
    const chosen = active[Math.floor(Math.random() * active.length)];
    engine.triggerArcadePlay(chosen.id);
  };

  const handleDispatchNews = async (headline: string, market: string, impact: string) => {
    const targetAgent = market === 'bist' ? 'cengiz' : market === 'nasdaq' ? 'asuman' : market === 'emtia' ? 'demir' : 'dogan';
    engineRef.current?.triggerNewsDelivery(targetAgent, headline);
    emitAppNotification('breakingNews', `📰 Yeni Haber [${market.toUpperCase()}]`, headline, false, { tab: 'news' });

    if (isDemoMode || isNativeAndroid()) {
      const sent = impact === 'negatif' ? 'negative' : impact === 'pozitif' ? 'positive' : 'neutral';
      const fb = createDemoFinbertItem(headline, market, targetAgent, sent, 0.89);
      setNewsFeed(prev => [fb, ...prev.slice(0, 39)]);
      setLogs(prev => [
        { id: `d-man-news-${Date.now()}`, timestamp: fb.timestamp, agent_id: 'mujde', agent_name: 'Müjde', category: 'SICAK HABER', message: `${targetAgent.toUpperCase()} masasına ulaştırıldı: ${headline}` },
        ...prev.slice(0, 99),
      ]);
      return;
    }

    try {
      await fetch('/api/news/dispatch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ headline, target_market: market, impact }),
      });
    } catch (e) {
      console.error('Dispatch error:', e);
    }
  };

  const handleDispatchQuickNews = async () => {
    const picked = DEMO_NEWS_POOL[Math.floor(Math.random() * DEMO_NEWS_POOL.length)];
    await handleDispatchNews(picked.headline, picked.market, picked.sentiment === 'negative' ? 'negatif' : 'pozitif');
  };

  const handleRunAgentAnalysis = async (agentId: string, symbol?: string, prompt?: string, isHeldArg?: boolean) => {
    const symUpper = symbol?.trim().toUpperCase();
    const isHeld =
      isHeldArg !== undefined
        ? isHeldArg
        : symUpper && symUpper !== 'PORTFÖY'
        ? Boolean(portfolioRef.current?.top_holdings?.some(h => h.symbol.toUpperCase() === symUpper))
        : undefined;

    // 1. Direct NVIDIA NIM call when standalone (APK / Demo) and user entered API key!
    if ((isDemoMode || isNativeAndroid()) && hasLocalNimKey()) {
      const live = await generateDirectNimAnalysis(agentId, symbol, prompt, isHeld);
      if (live) {
        executeOfficeAction(live.office_action);
        if (symbol && live.action) {
          checkAndNotifySignalFlip(symbol, live.action, engineRef.current?.agents.get(agentId)?.name || agentId);
        }
        return live;
      }
    }

    if (isDemoMode || isNativeAndroid()) {
      const sim = generateDemoAnalysis(agentId, symbol, prompt, isHeld);
      executeOfficeAction(sim.office_action);
      return sim;
    }

    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ agent_id: agentId, symbol, custom_prompt: prompt, is_held: isHeld }),
      });
      const data = await res.json();
      if (data.office_action) executeOfficeAction(data.office_action);
      else engineRef.current?.showSpeechBubble(agentId, `Analiz Bitti: ${data.analysis?.slice(0, 32)}...`, 'analysis', 5000);
      if (symbol && data.action) {
        checkAndNotifySignalFlip(symbol, data.action, engineRef.current?.agents.get(agentId)?.name || agentId);
      }
      return data;
    } catch {
      const sim = generateDemoAnalysis(agentId, symbol, prompt, isHeld);
      executeOfficeAction(sim.office_action);
      return sim;
    }
  };

  const handleAutonomousScan = async (): Promise<AutonomousScanReport> => {
    engineRef.current?.triggerTeamHuddle('Volkan 6 ajanla otonom portföy taraması başlattı!');
    const currPort = portfolioRef.current || loadSavedPortfolio();
    const currPrices = pricesRef.current;
    const heldSet = new Set(currPort.top_holdings.map(h => h.symbol.toUpperCase()));

    // Score all catalog stocks + key commodities using REAL LIVE 3M Yahoo OHLC candles
    // (100% identical data source to StockDetailView & CommoditiesView — zero score mismatch!)
    const rawTargets: Array<{
      symbol: string;
      name: string;
      market: string;
      currency: 'TRY' | 'USD';
      price: number;
    }> = [
      ...STOCK_CATALOG.map(s => ({
        symbol: s.symbol,
        name: s.name,
        market: s.market,
        currency: s.currency,
        price: currPrices[s.symbol]?.price ?? s.basePrice,
      })),
      ...COMMODITIES_CATALOG.filter(x => x.id === 'ONS ALTIN' || x.id === 'GRAM ALTIN').map(c => ({
        symbol: c.id,
        name: c.name,
        market: 'EMTIA',
        currency: c.currency,
        price: currPrices[c.id]?.price ?? c.price,
      })),
    ];

    const candidates: Array<{
      symbol: string;
      name: string;
      market: string;
      currency: 'TRY' | 'USD';
      price: number;
      score: number;
      signal: string;
      isHeld: boolean;
      isLiveBars: boolean;
    }> = [];

    // Fetch live 3M Yahoo OHLC candles in batches of 5 (reuses 3-min candleCache!)
    for (let i = 0; i < rawTargets.length; i += 5) {
      const batch = rawTargets.slice(i, i + 5);
      const settled = await Promise.allSettled(
        batch.map(async (item) => {
          const liveBars = await fetchLiveCandles(item.symbol, '3M');
          const isHeld = heldSet.has(item.symbol.toUpperCase());
          const bars = liveBars && liveBars.length >= 15 ? liveBars : buildHistoricalCandles(item.symbol, item.price, 90);
          const tech = computeTechnicalSummary(bars, isHeld);
          return {
            ...item,
            score: tech.score,
            signal: tech.signal,
            isHeld,
            isLiveBars: Boolean(liveBars && liveBars.length >= 15),
          };
        })
      );
      for (const res of settled) {
        if (res.status === 'fulfilled') candidates.push(res.value);
      }
    }

    candidates.sort((a, b) => b.score - a.score);

    const executedActions: AutonomousScanReport['executedActions'] = [];
    const nextHoldings = [...currPort.top_holdings];
    let nextCash: number = currPort.cash ?? 0;
    const newTxs: PortfolioTx[] = [];
    const nowDateStr = new Date().toLocaleString('tr-TR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    // 1. Evaluate ONLY existing holdings for potential weak-score exit (NEVER sell what we don't own!)
    for (let i = nextHoldings.length - 1; i >= 0; i--) {
      const h = nextHoldings[i];
      const match = candidates.find(c => c.symbol === h.symbol);
      if (match && match.score < 42 && h.market !== 'FON') {
        const proceeds = h.amount || 0;
        nextCash += proceeds;
        nextHoldings.splice(i, 1);
        heldSet.delete(h.symbol.toUpperCase());
        executedActions.push({
          action: 'SATIM',
          symbol: h.symbol,
          name: h.name,
          market: h.market,
          amountTL: Math.round(proceeds),
          score: match.score,
          reason: `Portföydeki pozisyon teknik skoru ${match.score}/100 altına düştü; sermaye GTL Kalkanına aktarıldı.`,
        });
        newTxs.push({
          id: `tx-scan-s-${Date.now()}-${h.symbol}`,
          date: nowDateStr,
          type: 'SATIM',
          code: h.symbol,
          market: h.market,
          amountTL: Math.round(proceeds),
          price: match.price,
          agent: 'Volkan (Otonom Tarama)',
          reason: `Skor ${match.score}/100 — risk kontrol satışı, gelir GTL kalkanına geçti.`,
        });
      }
    }

    // 2. Deploy idle GTL cash into up to 2 highest-scoring non-held opportunities (score >= 64, solid AL/GÜÇLÜ AL)
    const commodityVal = nextHoldings.filter(h => h.market === 'EMTIA').reduce((s, h) => s + (h.amount || 0), 0);
    let addedCount = 0;
    for (const cand of candidates) {
      if (addedCount >= 2) break;
      if (cand.isHeld || heldSet.has(cand.symbol.toUpperCase())) continue;
      if (cand.score < 64) continue;
      if (nextCash < 12000) break;
      if (cand.market === 'EMTIA' && commodityVal / Math.max(1, currPort.total_value) >= 0.16) continue;

      const buyTL = Math.min(Math.round(currPort.total_value * 0.14), Math.round(nextCash - 5000));
      if (buyTL < 5000) break;

      nextCash -= buyTL;
      const weight = Number(((buyTL / Math.max(1, currPort.total_value)) * 100).toFixed(1));
      nextHoldings.push({
        symbol: cand.symbol,
        name: cand.name,
        market: cand.market,
        weight,
        return: 0,
        amount: buyTL,
        currency: cand.currency,
        entry_price: cand.price,
        current_price: cand.price,
        lock_status: 'Otonom Tarama (24s Kuralı)',
      });
      heldSet.add(cand.symbol.toUpperCase());
      addedCount++;

      executedActions.push({
        action: 'ALIM',
        symbol: cand.symbol,
        name: cand.name,
        market: cand.market,
        amountTL: buyTL,
        score: cand.score,
        reason: `Güçlü teknik skor (${cand.score}/100, ${cand.signal}) ile GTL kalkanından kademeli alım yapıldı.`,
      });
      newTxs.push({
        id: `tx-scan-b-${Date.now()}-${cand.symbol}`,
        date: nowDateStr,
        type: 'ALIM',
        code: cand.symbol,
        market: cand.market,
        amountTL: buyTL,
        price: cand.price,
        agent: 'Volkan (Otonom Tarama)',
        reason: `Otonom tarama skoru ${cand.score}/100 (${cand.signal}) — 24s kuralı ile portföye eklendi.`,
      });
    }

    if (executedActions.length === 0) {
      executedActions.push({
        action: 'KORU',
        symbol: 'PORTFÖY',
        name: 'Mevcut Dağılım & GTL Kalkanı',
        market: 'MULTI',
        score: 78,
        reason: 'Mevcut pozisyonlar ve GTL nakit rezervi dengeli; gereksiz al-sat (anti-churn) yapılmadı.',
      });
    }

    // Recalculate allocations & cash ratio cleanly
    const holdingsTotal = nextHoldings.reduce((s, h) => s + (h.amount || 0), 0);
    const totalVal = Math.max(1000, Math.round(nextCash + holdingsTotal));
    const ratioFor = (mkt: string) =>
      Number(((nextHoldings.filter(h => h.market === mkt).reduce((s, h) => s + (h.amount || 0), 0) / totalVal) * 100).toFixed(1));

    const updatedPort: PortfolioData = {
      ...currPort,
      total_value: totalVal,
      cash: Math.round(nextCash),
      cash_ratio: Number(((nextCash / totalVal) * 100).toFixed(1)),
      top_holdings: nextHoldings.map(h => ({
        ...h,
        weight: Number((((h.amount || 0) / totalVal) * 100).toFixed(1)),
      })),
      allocation: [
        { name: 'BIST Hisseleri', code: 'BIST', ratio: ratioFor('BIST'), target: 30.0, agent: 'Cengiz', pnl: currPort.allocation[0]?.pnl ?? 0 },
        { name: 'NASDAQ / ABD Teknoloji', code: 'NASDAQ', ratio: ratioFor('NASDAQ'), target: 30.0, agent: 'Asuman', pnl: currPort.allocation[1]?.pnl ?? 0 },
        { name: 'Emtia & Değerli Maden', code: 'EMTIA', ratio: ratioFor('EMTIA'), target: 15.0, agent: 'Demir', pnl: currPort.allocation[2]?.pnl ?? 0 },
        { name: 'TEFAS / Para Piyasası Fonları', code: 'FON', ratio: ratioFor('FON'), target: 10.0, agent: 'Doğan', pnl: currPort.allocation[3]?.pnl ?? 0 },
      ],
    };

    applyPortfolioWithNotifications(updatedPort);

    if (newTxs.length > 0) {
      setTransactions(prev => {
        const next = [...newTxs, ...prev].slice(0, 60);
        try {
          localStorage.setItem(TXS_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
    }

    // Request Volkan's Turkish macro summary (live NVIDIA NIM if configured, else crisp algorithmic Turkish)
    const top4 = candidates.slice(0, 4);
    const scanPrompt = `Otonom tarama tamamlandı (${candidates.length} enstrüman). En yüksek skorlar: ${top4.map(x => `${x.symbol} (${x.score})`).join(', ')}. Alınan aksiyonlar: ${executedActions.map(a => `${a.action} ${a.symbol}`).join(', ')}. Toplam portföy: ₺${totalVal.toLocaleString('tr-TR')}, GTL Nakit Kalkanı: %${updatedPort.cash_ratio}. Kısa ve net 2-3 cümlelik Türkçe makro özet ver.`;
    const aiRes = await handleRunAgentAnalysis('volkan', 'PORTFÖY', scanPrompt);
    const volkanSummary =
      aiRes?.analysis ||
      `${candidates.length} enstrüman tarandı. En güçlü teknik momentum ${top4[0]?.symbol} (${top4[0]?.score}/100) ve ${top4[1]?.symbol} (${top4[1]?.score}/100) tarafında. GTL Nakit Kalkanı %${updatedPort.cash_ratio} seviyesinde korunuyor.`;

    const ts = new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const report: AutonomousScanReport = {
      timestamp: ts,
      scannedCount: candidates.length,
      mode: aiRes?.mode === 'live' ? 'live' : 'algorithmic',
      volkanSummary,
      executedActions,
      topOpportunities: top4.map(x => ({ symbol: x.symbol, market: x.market, score: x.score, signal: x.signal })),
    };
    setLastScanReport(report);

    setLogs(prev => [
      {
        id: `scan-${Date.now()}`,
        timestamp: ts,
        agent_id: 'volkan',
        agent_name: 'Volkan',
        category: 'OTONOM TARAMA',
        message: `${candidates.length} enstrüman tarandı • ${executedActions.map(a => `${a.action} ${a.symbol}`).join(', ')}`,
      },
      ...prev.slice(0, 99),
    ]);

    emitAppNotification(
      'volkanDecisions',
      '🤖 Otonom Tarama Tamamlandı',
      `${candidates.length} enstrüman tarandı: ${executedActions.map(a => `${a.action} ${a.symbol}`).join(', ')}`,
      true,
      { tab: 'portfolio' }
    );

    return report;
  };

  const handleSaveCharacters = async (profiles: CharacterProfileConfig[]) => {
    engineRef.current?.applyCharacterProfiles(profiles);
    syncAgentsFromEngine();
    try {
      localStorage.setItem(CHARS_STORAGE_KEY, JSON.stringify(profiles));
    } catch {
      // ignore
    }
    if (!isDemoMode && !isNativeAndroid()) {
      fetch('/api/characters', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profiles }),
      }).catch(() => {});
    }
  };

  const handleResetCharacters = async () => {
    localStorage.removeItem(CHARS_STORAGE_KEY);
    if (!isDemoMode && !isNativeAndroid()) {
      await fetch('/api/characters/reset', { method: 'POST' }).catch(() => {});
    }
    window.location.reload();
  };

  const handleToggleEditor = () => {
    const next = !isEditorOpen;
    setIsEditorOpen(next);
    engineRef.current?.setEditorMode(next, editorTool);
  };

  const handleSelectEditorTool = (tool: EditorTool, kind?: FurnitureKind, floor?: FloorStyle) => {
    setEditorTool(tool);
    if (kind) setEditorFurnitureKind(kind);
    if (floor) setEditorFloorStyle(floor);
    engineRef.current?.setEditorTool(tool, kind ?? editorFurnitureKind, floor ?? editorFloorStyle);
  };

  const handleUndoLayout = () => {
    if (layoutHistory.length === 0) return;
    const prev = layoutHistory[layoutHistory.length - 1];
    setLayoutHistory(h => h.slice(0, -1));
    setOfficeLayout(prev);
    engineRef.current?.setLayout(prev);
  };

  const handleSaveLayout = async () => {
    try {
      localStorage.setItem(LAYOUT_STORAGE_KEY, JSON.stringify(officeLayout));
    } catch {
      // ignore
    }
    if (!isDemoMode && !isNativeAndroid()) {
      await fetch('/api/layout', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(officeLayout),
      }).catch(() => {});
    }
    setActiveDialog({
      id: `layout-saved-${Date.now()}`,
      fromId: 'volkan',
      fromName: 'KocFin Ofis',
      category: 'decision',
      text: 'Ofis düzeni kaydedildi ve BFS yol bulma haritası güncellendi!',
      timestamp: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      expiresAt: Date.now() + 4000,
    });
  };

  const handleResetLayout = async () => {
    const def = createDefaultLayout();
    setLayoutHistory(h => [...h, cloneLayout(officeLayout)]);
    setOfficeLayout(def);
    engineRef.current?.setLayout(def);
    localStorage.removeItem(LAYOUT_STORAGE_KEY);
    if (!isDemoMode && !isNativeAndroid()) {
      await fetch('/api/layout/reset', { method: 'POST' }).catch(() => {});
    }
  };

  const handleImportLayout = (imported: OfficeLayout) => {
    setLayoutHistory(h => [...h, cloneLayout(officeLayout)]);
    setOfficeLayout(imported);
    engineRef.current?.setLayout(imported);
  };

  return (
    <div className={`min-h-screen ${isDarkTheme ? 'bg-slate-950 text-slate-100' : 'bg-slate-100 text-slate-900'} relative`}>
      {/* Branded KOÇFİN Launch Splash Screen */}
      {splashStage !== 'hidden' && (
        <div
          className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#091326] transition-opacity duration-400 ${
            splashStage === 'fading' ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
        >
          <div className="relative flex flex-col items-center gap-5 px-8">
            <div className="absolute -inset-12 rounded-full bg-amber-300/10 blur-3xl pointer-events-none" />
            <img
              src={assetUrl('logo-dark.png')}
              alt="KOÇFİN — Finansal Piyasa Analizleri"
              className="relative w-52 sm:w-64 h-auto object-contain drop-shadow-[0_8px_28px_rgba(242,216,167,0.22)] animate-pulse"
            />
            <div className="relative w-36 h-1 rounded-full bg-slate-800 overflow-hidden">
              <div className="h-full w-2/3 rounded-full bg-gradient-to-r from-amber-300 via-yellow-200 to-emerald-400 animate-pulse" />
            </div>
            <span className="relative text-[11px] font-mono tracking-widest text-amber-200/70 uppercase">
              v{APP_VERSION} • AI Portföy & Piyasa Platformu
            </span>
          </div>
        </div>
      )}

      {/* Global In-App Notification Toast (Clickable -> Deep-Links to Target Page!) */}
      <NotificationToast
        toast={activeToast}
        onClose={() => setActiveToast(null)}
        onNavigate={handleNavigateFromNotification}
      />

      {/* 1. Primary KocFin Web Finance Portal */}
      <div className={activeView === 'finance' ? 'block' : 'hidden'}>
        <FinancePortal
          portfolio={portfolio}
          transactions={transactions}
          lastScanReport={lastScanReport}
          prices={prices}
          liveFunds={liveFunds}
          isLivePrices={isLivePrices}
          lastPricesSync={lastPricesSync}
          agents={agentsSnapshot}
          logs={logs}
          newsFeed={newsFeed}
          notificationHistory={notificationHistory}
          clockSchedule={clockSchedule}
          pendingRoute={pendingRoute}
          isDarkTheme={isDarkTheme}
          isConfigured={isConfigured}
          isDemoMode={isDemoMode}
          sfxEnabled={sfxEnabled}
          radioEnabled={radioEnabled}
          onConsumePendingRoute={() => setPendingRoute(null)}
          onRefreshPrices={() => syncLiveQuotesNow(!isDemoMode && !isNativeAndroid())}
          onRefreshFunds={syncLiveFundsNow}
          onLookupFund={handleLookupTefasFund}
          onRefreshNews={syncLiveNewsNow}
          onResetPortfolio={handleResetPortfolio}
          onWatchAgents={handleWatchAgents}
          onRunAnalysis={handleRunAgentAnalysis}
          onDispatchNews={handleDispatchNews}
          onTriggerAutonomousScan={handleAutonomousScan}
          onNavigateFromNotification={handleNavigateFromNotification}
          onClearNotifications={() => {
            clearNotificationHistory();
            setNotificationHistory([]);
          }}
          onToggleTheme={() => setIsDarkTheme(prev => !prev)}
          onToggleSfx={() => {
            const next = !sfxEnabled;
            setSfxEnabled(next);
            soundEngine.setSfxEnabled(next);
          }}
          onToggleRadio={() => {
            const next = !radioEnabled;
            setRadioEnabled(next);
            soundEngine.setRadioEnabled(next);
          }}
          onSaveApiKey={handleSaveApiKey}
          onClearApiKey={handleClearApiKey}
        />
      </div>

      {/* 2. Full-Screen 2D Pixel-Art Trading Floor */}
      <div
        className={
          activeView === 'pixel'
            ? 'fixed inset-0 z-40 flex flex-col h-[100dvh] w-screen overflow-hidden select-none bg-slate-950'
            : 'fixed -left-[9999px] top-0 w-[800px] h-[400px] opacity-0 pointer-events-none'
        }
      >
        <Header
          clockSchedule={clockSchedule}
          isSimulatedTime={isSimulatedTime}
          isConfigured={isConfigured}
          isDemoMode={isDemoMode}
          isDarkTheme={isDarkTheme}
          isEditorOpen={isEditorOpen}
          sfxEnabled={sfxEnabled}
          radioEnabled={radioEnabled}
          onBackToFinance={() => {
            setIsEditorOpen(false);
            engineRef.current?.setEditorMode(false);
            setSelectedAgent(null);
            setActiveView('finance');
          }}
          onToggleTheme={() => setIsDarkTheme(prev => !prev)}
          onOpenApiKeyModal={() => setIsApiKeyModalOpen(true)}
          onToggleTimeSimulation={handleToggleTimeSimulation}
          onTriggerArcade={handleTriggerArcade}
          onDispatchQuickNews={handleDispatchQuickNews}
          onTriggerHuddle={() => engineRef.current?.triggerTeamHuddle('Volkan tüm analistleri strateji toplantısına çağırdı!')}
          onToggleEditor={handleToggleEditor}
          onOpenCharacters={() => {
            syncAgentsFromEngine();
            setIsCharModalOpen(true);
          }}
          onToggleSfx={() => {
            const next = !sfxEnabled;
            setSfxEnabled(next);
            soundEngine.setSfxEnabled(next);
          }}
          onToggleRadio={() => {
            const next = !radioEnabled;
            setRadioEnabled(next);
            soundEngine.setRadioEnabled(next);
          }}
        />

        <main className="flex-1 relative w-full h-full min-h-0 overflow-hidden">
          <div ref={stageRef} className="relative w-full h-full bg-slate-950 overflow-hidden">
            <canvas ref={canvasRef} className="pixel-canvas block w-full h-full" />

            <ZoomControls
              camera={camera}
              selectedAgentName={selectedAgent?.name || null}
              onZoomIn={() => engineRef.current?.setZoom(camera.zoom + 0.5)}
              onZoomOut={() => engineRef.current?.setZoom(camera.zoom - 0.5)}
              onFit={() => engineRef.current?.fitCamera()}
              onToggleFollow={() => {
                if (!engineRef.current) return;
                if (camera.followAgentId) engineRef.current.followAgent(null);
                else if (selectedAgent) engineRef.current.followAgent(selectedAgent.id);
              }}
            />

            <LayoutEditorToolbar
              isOpen={isEditorOpen}
              tool={editorTool}
              furnitureKind={editorFurnitureKind}
              floorStyle={editorFloorStyle}
              canUndo={layoutHistory.length > 0}
              layout={officeLayout}
              onSelectTool={handleSelectEditorTool}
              onUndo={handleUndoLayout}
              onReset={handleResetLayout}
              onSave={handleSaveLayout}
              onImport={handleImportLayout}
              onClose={() => {
                setIsEditorOpen(false);
                engineRef.current?.setEditorMode(false);
              }}
            />

            <OfficeDialogBar dialog={activeDialog} onClose={() => setActiveDialog(null)} />

            <div className="absolute bottom-2 left-2 right-2 z-20 flex items-center justify-start sm:justify-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 pointer-events-auto">
              {agentsSnapshot.map(agent => {
                const accent = agent.appearance?.accentColor || '#38bdf8';
                const isFollowed = camera.followAgentId === agent.id;
                return (
                  <button
                    key={agent.id}
                    onClick={() => {
                      if (engineRef.current) {
                        engineRef.current.selectedAgentId = agent.id;
                        engineRef.current.followAgent(agent.id);
                        const ag = engineRef.current.agents.get(agent.id) || null;
                        setSelectedAgent(ag ? { ...ag } : null);
                      }
                    }}
                    style={{ borderColor: isFollowed ? '#10b981' : `${accent}88` }}
                    className={`px-2.5 py-1 rounded-xl border text-[11px] font-semibold backdrop-blur-md transition-all shadow-md flex items-center gap-1.5 shrink-0 ${
                      isFollowed ? 'bg-emerald-950/90 text-emerald-200 ring-1 ring-emerald-400' : 'bg-slate-950/85 text-slate-100'
                    }`}
                  >
                    <span className="w-2 h-2 rounded-full animate-pulse" style={{ backgroundColor: accent }} />
                    <span>{agent.name}</span>
                    <span className="opacity-70 text-[9px] font-mono hidden sm:inline">[{agent.market}]</span>
                  </button>
                );
              })}
            </div>
          </div>
        </main>

        {activeView === 'pixel' && (
          <>
            <PortfolioSummary
              portfolio={portfolio}
              onSelectAgent={(agentId) => {
                if (engineRef.current) {
                  engineRef.current.selectedAgentId = agentId;
                  engineRef.current.followAgent(agentId);
                  const ag = engineRef.current.agents.get(agentId) || null;
                  setSelectedAgent(ag ? { ...ag } : null);
                }
              }}
            />

            <AgentDrawer
              agent={selectedAgent}
              newsFeed={newsFeed}
              portfolioBeta={portfolioBeta}
              isDemoMode={isDemoMode}
              onClose={() => {
                setSelectedAgent(null);
                if (engineRef.current) engineRef.current.selectedAgentId = null;
              }}
              onAnalyze={handleRunAgentAnalysis}
              onSendArcade={(agentId) => engineRef.current?.triggerArcadePlay(agentId)}
              onSendCoffee={(agentId) => engineRef.current?.triggerCoffeeBreak(agentId)}
              onVisitVolkan={(agentId) => {
                const ag = engineRef.current?.agents.get(agentId);
                engineRef.current?.triggerAgentVisit(
                  agentId,
                  'volkan',
                  `${ag?.name || agentId}: ${ag?.market || 'Piyasa'} güncel teknik değerlendirmesini sunuyorum!`,
                  'analysis',
                  4.8
                );
              }}
            />

            <LogStream
              logs={logs}
              onDispatchNews={handleDispatchNews}
              onSelectAgent={(agentId) => {
                if (engineRef.current) {
                  engineRef.current.selectedAgentId = agentId;
                  engineRef.current.followAgent(agentId);
                  const ag = engineRef.current.agents.get(agentId) || null;
                  setSelectedAgent(ag ? { ...ag } : null);
                }
              }}
            />
          </>
        )}
      </div>

      {/* Shared Modals */}
      <ApiKeyModal
        isOpen={isApiKeyModalOpen}
        onClose={() => setIsApiKeyModalOpen(false)}
        isConfigured={isConfigured}
        isDemoMode={isDemoMode}
        currentModel={currentModel}
        onSave={handleSaveApiKey}
      />

      <CharacterCustomizerModal
        isOpen={isCharModalOpen}
        profiles={characterProfiles}
        assets={engineRef.current?.assets || null}
        onClose={() => setIsCharModalOpen(false)}
        onSaveProfiles={handleSaveCharacters}
        onResetDefaults={handleResetCharacters}
      />
    </div>
  );
};

export default App;

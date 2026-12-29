import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  ArrowUpRight,
  BarChart3,
  Bell,
  BookOpen,
  Bot,
  ChevronRight,
  Clock,
  ExternalLink,
  Eye,
  Flame,
  Gamepad2,
  History,
  Landmark,
  LayoutDashboard,
  Menu,
  Newspaper,
  PieChart,
  RefreshCw,
  Search,
  Send,
  Settings,
  ShieldAlert,
  Star,
  TrendingDown,
  TrendingUp,
  Wallet,
  X,
} from 'lucide-react';
import type {
  ActivityLog,
  AgentId,
  AgentInfo,
  ClockSchedule,
  FinbertNewsItem,
  MarketPriceItem,
  PortfolioData,
} from '../../types';
import { assetUrl } from '../../game/assets';
import { APP_VERSION } from '../../config/appMeta';
import {
  buildHistoricalCandles,
  COMMODITIES_CATALOG,
  computeTechnicalSummary,
  STOCK_CATALOG,
  type PortfolioTx,
} from '../../data/kocfinCatalog';
import type { AppNotificationItem, NotificationRoute } from '../../services/notifications';
import { fetchLiveCandles, getCachedCandles, type LiveTefasFundQuote } from '../../services/liveMarketService';
import { openExternalUrl } from '../../services/updater';
import { MarketTicker } from './MarketTicker';
import { SettingsPanel } from './SettingsPanel';
import { StockDetailView } from './StockDetailView';
import { TefasFundsView } from './TefasFundsView';
import { CommoditiesView } from './CommoditiesView';
import { ModelPortfolioView, type AutonomousScanReport } from './ModelPortfolioView';
import { IndicatorsGuideView, NotificationsCenterView, VersionHistoryView } from './ReferenceViews';

type PortalRoute =
  | 'dashboard'
  | 'watchlist'
  | 'bist'
  | 'nasdaq'
  | 'stock'
  | 'funds'
  | 'commodities'
  | 'portfolio'
  | 'news'
  | 'indicators'
  | 'notifications'
  | 'versions'
  | 'settings';

interface FinancePortalProps {
  portfolio: PortfolioData | null;
  transactions: PortfolioTx[];
  lastScanReport: AutonomousScanReport | null;
  prices: Record<string, MarketPriceItem>;
  liveFunds: Record<string, LiveTefasFundQuote>;
  isLivePrices: boolean;
  lastPricesSync: string | null;
  agents: AgentInfo[];
  logs: ActivityLog[];
  newsFeed: FinbertNewsItem[];
  notificationHistory: AppNotificationItem[];
  clockSchedule: ClockSchedule | null;
  pendingRoute: NotificationRoute | null;
  isDarkTheme: boolean;
  isConfigured: boolean;
  isDemoMode: boolean;
  sfxEnabled: boolean;
  radioEnabled: boolean;
  onConsumePendingRoute: () => void;
  onRefreshPrices: () => void;
  onRefreshFunds: () => void;
  onLookupFund: (code: string) => Promise<LiveTefasFundQuote | null>;
  onRefreshNews: () => void;
  onResetPortfolio: (initialCapital?: number) => Promise<void>;
  onWatchAgents: (focusAgentId?: AgentId) => void;
  onRunAnalysis: (agentId: string, symbol?: string, prompt?: string, isHeld?: boolean) => Promise<any>;
  onDispatchNews: (headline: string, market: string, impact: string) => void;
  onTriggerAutonomousScan: () => Promise<AutonomousScanReport>;
  onNavigateFromNotification: (route: NotificationRoute) => void;
  onClearNotifications: () => void;
  onToggleTheme: () => void;
  onToggleSfx: () => void;
  onToggleRadio: () => void;
  onSaveApiKey: (apiKey: string, model: string) => Promise<boolean>;
  onClearApiKey: () => void;
}

const WATCHLIST_KEY = 'kocfin_watchlist_v1';

export const FinancePortal: React.FC<FinancePortalProps> = ({
  portfolio,
  transactions,
  lastScanReport,
  prices,
  liveFunds,
  isLivePrices,
  lastPricesSync,
  agents,
  logs,
  newsFeed,
  notificationHistory,
  clockSchedule,
  pendingRoute,
  isDarkTheme,
  isConfigured,
  isDemoMode,
  sfxEnabled,
  radioEnabled,
  onConsumePendingRoute,
  onRefreshPrices,
  onRefreshFunds,
  onLookupFund,
  onRefreshNews,
  onResetPortfolio,
  onWatchAgents,
  onRunAnalysis,
  onDispatchNews,
  onTriggerAutonomousScan,
  onNavigateFromNotification,
  onClearNotifications,
  onToggleTheme,
  onToggleSfx,
  onToggleRadio,
  onSaveApiKey,
  onClearApiKey,
}) => {
  const [route, setRoute] = useState<PortalRoute>('dashboard');
  const [selectedStock, setSelectedStock] = useState<string>('THYAO');
  const [selectedFundCode, setSelectedFundCode] = useState<string | null>(null);
  const [selectedCommodityId, setSelectedCommodityId] = useState<string | null>(null);
  const [selectedNews, setSelectedNews] = useState<FinbertNewsItem | null>(null);
  const [candleCacheRev, setCandleCacheRev] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [newsHeadline, setNewsHeadline] = useState('');
  const [newsMarket, setNewsMarket] = useState('bist');

  const [watchlist, setWatchlist] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(WATCHLIST_KEY);
      return raw ? JSON.parse(raw) : ['THYAO', 'NVDA', 'ASELS', 'AAPL'];
    } catch {
      return ['THYAO', 'NVDA', 'ASELS', 'AAPL'];
    }
  });

  // Handle deep-link navigation from tapped Android/Web/Toast notifications!
  useEffect(() => {
    if (!pendingRoute) return;
    if (pendingRoute.tab === 'stock') {
      const exists = STOCK_CATALOG.some(s => s.symbol === pendingRoute.symbol);
      if (exists) {
        setSelectedStock(pendingRoute.symbol);
        setRoute('stock');
      } else {
        setRoute('bist');
      }
    } else if (pendingRoute.tab === 'fund') {
      setSelectedFundCode(pendingRoute.code);
      setRoute('funds');
    } else if (pendingRoute.tab === 'commodity') {
      setSelectedCommodityId(pendingRoute.id);
      setRoute('commodities');
    } else if (pendingRoute.tab === 'portfolio') {
      setRoute('portfolio');
    } else if (pendingRoute.tab === 'news') {
      setRoute('news');
    } else if (pendingRoute.tab === 'markets') {
      setRoute(pendingRoute.market === 'NASDAQ' ? 'nasdaq' : 'bist');
    } else if (pendingRoute.tab === 'dashboard') {
      setRoute('dashboard');
    }
    setMobileMenuOpen(false);
    onConsumePendingRoute();
  }, [pendingRoute, onConsumePendingRoute]);

  const toggleWatch = (symbol: string) => {
    setWatchlist(prev => {
      const next = prev.includes(symbol) ? prev.filter(s => s !== symbol) : [...prev, symbol];
      try {
        localStorage.setItem(WATCHLIST_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const openStock = (sym: string) => {
    const upper = sym.toUpperCase();
    if (COMMODITIES_CATALOG.some(c => c.id === upper)) {
      setSelectedCommodityId(upper);
      setRoute('commodities');
      return;
    }
    setSelectedStock(upper);
    setRoute('stock');
  };

  const openFund = (code: string) => {
    setSelectedFundCode(code.toUpperCase());
    setRoute('funds');
  };

  const heldSymbols = useMemo(
    () => new Set((portfolio?.top_holdings || []).map(h => h.symbol.toUpperCase())),
    [portfolio]
  );

  // Preload canonical live 3M Yahoo OHLC candles when viewing BIST / NASDAQ / Watchlist tables
  // so table scores match StockDetailView & Autonomous Scan 1-to-1!
  useEffect(() => {
    if (route !== 'bist' && route !== 'nasdaq' && route !== 'watchlist') return;
    let cancelled = false;
    const targets =
      route === 'bist'
        ? STOCK_CATALOG.filter(s => s.market === 'BIST').map(s => s.symbol)
        : route === 'nasdaq'
        ? STOCK_CATALOG.filter(s => s.market === 'NASDAQ').map(s => s.symbol)
        : watchlist;

    const missing = targets.filter(sym => !getCachedCandles(sym, '3M'));
    if (missing.length === 0) return;

    Promise.allSettled(missing.map(sym => fetchLiveCandles(sym, '3M'))).then(() => {
      if (!cancelled) setCandleCacheRev(r => r + 1);
    });
    return () => {
      cancelled = true;
    };
  }, [route, watchlist]);

  const marketStocks = useMemo(() => {
    void candleCacheRev;
    const base =
      route === 'bist'
        ? STOCK_CATALOG.filter(s => s.market === 'BIST')
        : route === 'nasdaq'
        ? STOCK_CATALOG.filter(s => s.market === 'NASDAQ')
        : route === 'watchlist'
        ? STOCK_CATALOG.filter(s => watchlist.includes(s.symbol))
        : STOCK_CATALOG;

    const q = searchQuery.trim().toLowerCase();
    return base
      .filter(s => !q || s.symbol.toLowerCase().includes(q) || s.name.toLowerCase().includes(q) || s.sector.toLowerCase().includes(q))
      .map(s => {
        const live = prices[s.symbol];
        const price = live?.price ?? s.basePrice;
        const changePct = live?.change_pct ?? s.changePct;
        const isHeld = heldSymbols.has(s.symbol.toUpperCase());
        const bars = getCachedCandles(s.symbol, '3M') || buildHistoricalCandles(s.symbol, price, 90);
        const tech = computeTechnicalSummary(bars, isHeld);
        return { ...s, price, changePct, tech, isHeld };
      });
  }, [route, searchQuery, prices, watchlist, heldSymbols, candleCacheRev]);

  const activeAgentCount = agents.filter(a => a.shiftStatus !== 'OUT_OF_OFFICE').length;

  const equityHistory = portfolio?.chart_history || [98400, 99100, 99600, 100000, 100450, 101100, 101850, 102450];
  const eqMin = Math.min(...equityHistory) * 0.996;
  const eqMax = Math.max(...equityHistory) * 1.004;
  const equityPoints = equityHistory
    .map((val, i) => {
      const x = (i / Math.max(1, equityHistory.length - 1)) * 100;
      const y = 100 - ((val - eqMin) / Math.max(1, eqMax - eqMin)) * 100;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const sidebarItems: Array<{ id: PortalRoute; label: string; icon: React.ReactNode; badge?: number }> = [
    { id: 'dashboard', label: 'Genel Bakış', icon: <LayoutDashboard size={16} /> },
    { id: 'portfolio', label: 'Model Portföy (AI)', icon: <PieChart size={16} /> },
    { id: 'bist', label: 'BIST Hisseleri', icon: <BarChart3 size={16} /> },
    { id: 'nasdaq', label: 'NASDAQ Hisseleri', icon: <TrendingUp size={16} /> },
    { id: 'funds', label: 'TEFAS & SPK Risk', icon: <Landmark size={16} /> },
    { id: 'commodities', label: 'Emtialar', icon: <Flame size={16} /> },
    { id: 'watchlist', label: 'İzleme Listesi', icon: <Star size={16} />, badge: watchlist.length },
    { id: 'news', label: 'Canlı Haberler', icon: <Newspaper size={16} /> },
    { id: 'indicators', label: 'İndikatörler Rehberi', icon: <BookOpen size={16} /> },
    { id: 'notifications', label: 'Bildirimler', icon: <Bell size={16} />, badge: notificationHistory.length },
    { id: 'versions', label: 'Sürüm Geçmişi', icon: <History size={16} /> },
    { id: 'settings', label: 'Ayarlar & Güncelleme', icon: <Settings size={16} /> },
  ];

  const navigateSidebar = (id: PortalRoute) => {
    setRoute(id);
    if (id === 'funds') setSelectedFundCode(null);
    if (id === 'commodities') setSelectedCommodityId(null);
    if (id === 'news') setSelectedNews(null);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Header with Official KocFin Logo + Prominent "Ajanları İzle" Button */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 border-b border-slate-200 dark:border-slate-800 backdrop-blur-md px-3 sm:px-5 py-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            onClick={() => setMobileMenuOpen(v => !v)}
            className="lg:hidden p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
            aria-label="Menü"
          >
            {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>

          <button onClick={() => navigateSidebar('dashboard')} className="flex items-center gap-2 min-w-0">
            <img
              src={assetUrl(isDarkTheme ? 'logo-dark.png' : 'logo.png')}
              alt="KocFin"
              className="h-8 sm:h-9 w-auto object-contain"
              onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
            />
            <span className="hidden sm:inline-block text-[9px] font-pixel px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
              v{APP_VERSION}
            </span>
          </button>
        </div>

        {/* Center Clock pill */}
        <div className="hidden xl:flex items-center gap-2 px-3 py-1 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-mono">
          <Clock size={13} className="text-emerald-500" />
          <span className="font-bold text-emerald-600 dark:text-emerald-400">{clockSchedule?.time_str || '12:30:00'}</span>
          <span className="text-[10px] text-slate-500">TR</span>
          <span className="w-px h-3 bg-slate-300 dark:bg-slate-700" />
          <span className="text-[11px] text-slate-600 dark:text-slate-300">{activeAgentCount}/{agents.length} Ajan Görevde</span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Bell Shortcut */}
          <button
            onClick={() => navigateSidebar('notifications')}
            className="relative p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition"
            title="Bildirimler"
          >
            <Bell size={16} />
            {notificationHistory.length > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[9px] font-bold flex items-center justify-center">
                {Math.min(99, notificationHistory.length)}
              </span>
            )}
          </button>

          {/* Prominent "Ajanları İzle" Button */}
          <button
            onClick={() => onWatchAgents()}
            className="px-3 sm:px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 via-teal-600 to-sky-600 hover:from-emerald-500 hover:to-sky-500 text-white font-bold text-xs sm:text-sm shadow-lg shadow-emerald-900/30 border border-emerald-400/40 flex items-center gap-1.5 sm:gap-2 transition active:scale-95"
          >
            <Gamepad2 size={16} />
            <span>Ajanları İzle</span>
            <span className="w-2 h-2 rounded-full bg-amber-300 animate-ping" />
          </button>
        </div>
      </header>

      {/* Dual BIST & NASDAQ Market Ticker (KocFin v1.7.2 signature strip!) */}
      <MarketTicker
        prices={prices}
        isLivePrices={isLivePrices}
        lastPricesSync={lastPricesSync}
        onRefreshPrices={onRefreshPrices}
        onOpenStock={openStock}
        onOpenCommodity={(id) => { setSelectedCommodityId(id); setRoute('commodities'); }}
      />

      {/* Main Layout */}
      <div className="flex-1 flex min-h-0 relative">
        {/* Mobile Drawer Backdrop */}
        {mobileMenuOpen && (
          <div
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden fixed inset-0 z-30 bg-black/60 backdrop-blur-xs"
          />
        )}

        {/* Responsive Left Sidebar */}
        <aside
          className={`fixed lg:static inset-y-0 left-0 z-40 w-64 shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 flex flex-col gap-1 overflow-y-auto transform transition-transform duration-200 ${
            mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
          }`}
        >
          <div className="lg:hidden flex items-center justify-between pb-2.5 mb-2 border-b border-slate-200 dark:border-slate-800">
            <img
              src={assetUrl(isDarkTheme ? 'logo-dark.png' : 'logo.png')}
              alt="KOÇFİN"
              className="h-8 w-auto object-contain"
            />
            <button onClick={() => setMobileMenuOpen(false)} className="p-1 text-slate-400"><X size={16} /></button>
          </div>

          {sidebarItems.map(item => {
            const isActive = route === item.id || (route === 'stock' && (item.id === 'bist' || item.id === 'nasdaq'));
            return (
              <button
                key={item.id}
                onClick={() => navigateSidebar(item.id)}
                className={`w-full px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between transition ${
                  isActive
                    ? 'bg-sky-500/15 text-sky-600 dark:text-sky-300 border border-sky-500/30'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  {item.icon}
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}

          <div className="pt-3 mt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              onClick={() => { setMobileMenuOpen(false); onWatchAgents(); }}
              className="w-full p-3 rounded-xl bg-slate-950 border-2 border-emerald-500/50 text-left space-y-1.5 hover:border-emerald-400 transition group"
            >
              <div className="flex items-center justify-between text-emerald-400 font-pixel text-[9px]">
                <span>2D PIXEL OFİS</span>
                <Eye size={13} className="group-hover:scale-110 transition-transform" />
              </div>
              <p className="text-[11px] text-slate-300 leading-snug">
                Portföyü yöneten 6 AI ajanı arkaplanda canlı izle.
              </p>
            </button>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 p-3 sm:p-5 lg:p-6 pb-24 lg:pb-8 overflow-y-auto min-w-0 space-y-6">
          {/* 1. DASHBOARD */}
          {route === 'dashboard' && (
            <div className="max-w-6xl mx-auto space-y-5">
              {/* Hero Portfolio Managed by AI Agents */}
              <div className="rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/90 border border-slate-800 p-5 text-white shadow-xl grid grid-cols-1 lg:grid-cols-3 gap-5 items-center">
                <div className="lg:col-span-2 space-y-3">
                  <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[11px] font-mono">
                    <Bot size={13} />
                    <span>6 AI Ajan Tarafından Yönetilen KocFin Model Portföy</span>
                  </div>

                  <div className="flex items-baseline gap-3 flex-wrap">
                    <span className="text-3xl sm:text-4xl font-extrabold font-mono tracking-tight">
                      ₺{(portfolio?.total_value || 102450).toLocaleString('tr-TR')}
                    </span>
                    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-mono text-sm font-bold ${
                      (portfolio?.daily_pnl ?? 0) >= 0 ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'
                    }`}>
                      <ArrowUpRight size={15} />
                      {(portfolio?.daily_pnl ?? 0) >= 0 ? '+' : ''}%{portfolio?.daily_pnl ?? 2.45}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2 text-xs text-slate-300 font-mono">
                    <span className="px-2.5 py-1 rounded-lg bg-slate-950/60 border border-slate-800">GTL Kalkanı: %{portfolio?.cash_ratio ?? 21.9}</span>
                    <span className="px-2.5 py-1 rounded-lg bg-slate-950/60 border border-slate-800">Beta: β {(portfolio?.portfolio_beta ?? 1.08).toFixed(2)}</span>
                    <span className="px-2.5 py-1 rounded-lg bg-slate-950/60 border border-slate-800">Aktif Ajan: {activeAgentCount}/{agents.length}</span>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      onClick={() => onWatchAgents()}
                      className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs sm:text-sm flex items-center gap-2 transition shadow-lg"
                    >
                      <Eye size={16} /> Ajanları İzle (Pixel-Art Ofis)
                    </button>
                    <button
                      onClick={() => navigateSidebar('portfolio')}
                      className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-xs sm:text-sm flex items-center gap-2 transition"
                    >
                      <Wallet size={15} /> Model Portföy
                    </button>
                  </div>
                </div>

                {/* Live Equity Curve */}
                <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                    <span>CANLI PORTFÖY EĞRİSİ</span>
                    <span className="text-emerald-400">100K Başlangıç</span>
                  </div>
                  <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="w-full h-28">
                    <defs>
                      <linearGradient id="eqFill3" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#10b981" stopOpacity="0.35" />
                        <stop offset="100%" stopColor="#10b981" stopOpacity="0.0" />
                      </linearGradient>
                    </defs>
                    <polygon points={`0,100 ${equityPoints} 100,100`} fill="url(#eqFill3)" />
                    <polyline points={equityPoints} fill="none" stroke="#10b981" strokeWidth="2.4" vectorEffect="non-scaling-stroke" />
                  </svg>
                </div>
              </div>

              {/* Quick Module Cards (KocFin v1.7.2 style) */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                {[
                  { title: 'BIST 30 / 100', desc: 'Canlı mum grafikleri & Genel Skor', color: 'border-rose-500/30 hover:border-rose-500', to: 'bist' as PortalRoute },
                  { title: 'NASDAQ 100', desc: 'NVDA, AAPL, MSFT, AI liderleri', color: 'border-indigo-500/30 hover:border-indigo-500', to: 'nasdaq' as PortalRoute },
                  { title: 'TEFAS & SPK Risk', desc: 'GTL/TI1 & Eylül 2026 risk denetimi', color: 'border-emerald-500/30 hover:border-emerald-500', to: 'funds' as PortalRoute },
                  { title: 'Emtialar', desc: 'Ons/Gram Altın, Gümüş, Brent, Bakır', color: 'border-amber-500/30 hover:border-amber-500', to: 'commodities' as PortalRoute },
                ].map(card => (
                  <button
                    key={card.title}
                    onClick={() => navigateSidebar(card.to)}
                    className={`text-left p-4 rounded-2xl bg-white dark:bg-slate-900 border ${card.color} transition shadow-xs space-y-1`}
                  >
                    <div className="font-extrabold text-sm text-slate-900 dark:text-white">{card.title}</div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">{card.desc}</p>
                  </button>
                ))}
              </div>

              {/* Live AI Agents Status Grid */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                    <Activity size={16} className="text-emerald-500" />
                    Portföyü Yöneten AI Ajan Kadrosu
                  </h3>
                  <button onClick={() => onWatchAgents()} className="text-xs font-semibold text-sky-500 hover:underline">
                    Ofiste Canlı İzle →
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                  {agents.map(ag => {
                    const isOnline = ag.shiftStatus !== 'OUT_OF_OFFICE';
                    return (
                      <button
                        key={ag.id}
                        onClick={() => onWatchAgents(ag.id)}
                        className="text-left p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-emerald-500/60 transition flex items-start gap-3 group"
                      >
                        <div className="w-11 h-11 rounded-xl bg-slate-950 border border-slate-700 shrink-0 flex items-center justify-center overflow-hidden">
                          <img
                            src={assetUrl(`avatars/${ag.id}.png`)}
                            onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
                            alt={ag.name}
                            className="w-11 h-11 object-contain pixel-canvas"
                          />
                        </div>
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-sm text-slate-900 dark:text-white truncate">{ag.name}</span>
                            <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono ${
                              isOnline ? 'bg-emerald-500/15 text-emerald-500 border border-emerald-500/30' : 'bg-slate-500/15 text-slate-400'
                            }`}>
                              {isOnline ? '● Aktif' : '○ Mesai Dışı'}
                            </span>
                          </div>
                          <div className="text-[11px] font-medium text-sky-500">{ag.role}</div>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2">
                            {ag.thoughts?.current_focus || `${ag.market} verilerini analiz ediyor...`}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Recent Agent Logs */}
              <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2.5">
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">Son Ajan Kararları & İşlem Akışı</h3>
                <div className="space-y-1.5 max-h-56 overflow-y-auto">
                  {logs.slice(0, 8).map(log => (
                    <div key={log.id} className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800/80 flex items-start gap-2 text-xs">
                      <span className="font-mono text-[10px] text-slate-400 shrink-0 mt-0.5">{log.timestamp}</span>
                      <span className="px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-500 font-bold text-[10px] shrink-0">{log.agent_name}</span>
                      <span className="text-slate-700 dark:text-slate-300 leading-snug">{log.message}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 2. BIST / NASDAQ / WATCHLIST MARKET TABLE */}
          {(route === 'bist' || route === 'nasdaq' || route === 'watchlist') && (
            <div className="max-w-6xl mx-auto space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                      {route === 'bist' ? 'Borsa İstanbul (BIST)' : route === 'nasdaq' ? 'NASDAQ 100 Hisseleri' : 'İzleme Listesi (Watchlist)'}
                    </h2>
                    {route === 'bist' && (
                      <span className="px-2 py-0.5 rounded-lg text-[10px] font-mono font-bold bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 inline-flex items-center gap-1">
                        <Clock size={10} /> BIST verileri 15 dk gecikmelidir
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Canlı mum grafikleri, 8 teknik indikatör (RSI/EMA/MACD/Bollinger/Pivot) ve Türkçe AI analizi için herhangi bir hisseye tıklayın
                  </p>
                </div>
                <div className="relative">
                  <Search size={14} className="absolute left-3 top-2.5 text-slate-400" />
                  <input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Sembol, şirket veya sektör..."
                    className="w-full sm:w-60 pl-8 pr-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead className="bg-slate-100 dark:bg-slate-950 text-slate-500 uppercase text-[10px]">
                      <tr>
                        <th className="text-left px-4 py-3">Sembol / Şirket</th>
                        <th className="text-left px-4 py-3">Sektör</th>
                        <th className="text-right px-4 py-3">Fiyat</th>
                        <th className="text-right px-4 py-3">Günlük %</th>
                        <th className="text-right px-4 py-3">RSI(14)</th>
                        <th className="text-center px-4 py-3">Genel Skor</th>
                        <th className="text-center px-4 py-3">Favori</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {marketStocks.map(s => {
                        const cur = s.currency === 'USD' ? '$' : '₺';
                        const up = s.changePct >= 0;
                        const watched = watchlist.includes(s.symbol);
                        return (
                          <tr
                            key={s.symbol}
                            onClick={() => openStock(s.symbol)}
                            className="hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer transition"
                          >
                            <td className="px-4 py-3">
                              <div className="font-extrabold text-sky-600 dark:text-sky-400">{s.symbol}</div>
                              <div className="text-[11px] text-slate-500">{s.name}</div>
                            </td>
                            <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{s.sector}</td>
                            <td className="px-4 py-3 text-right font-mono font-bold text-slate-900 dark:text-white">
                              {cur}{s.price.toLocaleString('tr-TR', { maximumFractionDigits: 2 })}
                            </td>
                            <td className={`px-4 py-3 text-right font-mono font-bold ${up ? 'text-emerald-500' : 'text-rose-500'}`}>
                              <span className="inline-flex items-center gap-0.5">
                                {up ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                                {up ? '+' : ''}%{s.changePct.toFixed(2)}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right font-mono">{s.tech.rsi14.toFixed(1)}</td>
                            <td className="px-4 py-3 text-center">
                              <span className={`px-2 py-0.5 rounded-lg font-mono font-bold text-[10px] ${
                                s.tech.signal === 'GÜÇLÜ AL' || s.tech.signal === 'AL'
                                  ? 'bg-emerald-500/15 text-emerald-500'
                                  : s.tech.signal === 'SAT'
                                  ? 'bg-rose-500/15 text-rose-500'
                                  : 'bg-amber-500/15 text-amber-500'
                              }`}>
                                {s.tech.score} • {s.tech.signal}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-center">
                              <button
                                onClick={(e) => { e.stopPropagation(); toggleWatch(s.symbol); }}
                                className={`p-1.5 rounded-lg ${watched ? 'text-amber-400' : 'text-slate-400 hover:text-amber-400'}`}
                              >
                                <Star size={15} fill={watched ? 'currentColor' : 'none'} />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 3. STOCK DETAIL WITH LIGHTWEIGHT CHARTS */}
          {route === 'stock' && (
            <StockDetailView
              symbol={selectedStock}
              prices={prices}
              isHeld={heldSymbols.has(selectedStock.toUpperCase())}
              isDarkTheme={isDarkTheme}
              isWatched={watchlist.includes(selectedStock)}
              onToggleWatch={toggleWatch}
              onBack={() => setRoute(STOCK_CATALOG.find(s => s.symbol === selectedStock)?.market === 'NASDAQ' ? 'nasdaq' : 'bist')}
              onWatchAgents={onWatchAgents}
              onRunAnalysis={onRunAnalysis}
            />
          )}

          {/* 4. TEFAS FUNDS & SPK RISK */}
          {route === 'funds' && (
            <TefasFundsView
              selectedCode={selectedFundCode}
              liveFunds={liveFunds}
              heldSymbols={heldSymbols}
              isDarkTheme={isDarkTheme}
              onRefreshFunds={onRefreshFunds}
              onLookupFund={onLookupFund}
              onSelectFund={setSelectedFundCode}
              onWatchAgents={onWatchAgents}
              onRunAnalysis={onRunAnalysis}
            />
          )}

          {/* 5. COMMODITIES */}
          {route === 'commodities' && (
            <CommoditiesView
              selectedId={selectedCommodityId}
              prices={prices}
              heldSymbols={heldSymbols}
              isDarkTheme={isDarkTheme}
              onSelectCommodity={setSelectedCommodityId}
              onWatchAgents={onWatchAgents}
              onRunAnalysis={onRunAnalysis}
            />
          )}

          {/* 6. MODEL PORTFOLIO */}
          {route === 'portfolio' && (
            <ModelPortfolioView
              portfolio={portfolio}
              transactions={transactions}
              lastScanReport={lastScanReport}
              onWatchAgents={onWatchAgents}
              onOpenStock={openStock}
              onOpenFund={openFund}
              onTriggerAutonomousScan={onTriggerAutonomousScan}
              onResetPortfolio={onResetPortfolio}
            />
          )}

          {/* 7. NEWS (FINBERT + CLICKABLE DETAIL & SOURCE LINK) */}
          {route === 'news' && (
            <div className="space-y-4 max-w-4xl mx-auto">
              {selectedNews ? (
                /* Full News Article Detail View with Clickable Original Source Link */
                <div className="space-y-4">
                  <button
                    onClick={() => setSelectedNews(null)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-sky-500 text-xs font-semibold transition"
                  >
                    <ArrowLeft size={14} /> Tüm Haberlere Dön
                  </button>

                  <article className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
                    <div className="flex items-center justify-between gap-2 flex-wrap text-xs font-mono">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="px-2.5 py-0.5 rounded-lg bg-sky-500/15 text-sky-500 border border-sky-500/30 font-bold">
                          {selectedNews.target_market.toUpperCase()}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold">
                          Kaynak: {selectedNews.source || 'KocFin Haber Merkezi'}
                        </span>
                        <span className="text-slate-400 inline-flex items-center gap-1">
                          <Clock size={12} /> {selectedNews.published_at || selectedNews.timestamp}
                        </span>
                      </div>
                      <span className={`px-2.5 py-0.5 rounded-lg font-bold ${
                        selectedNews.sentiment === 'positive'
                          ? 'bg-emerald-500/15 text-emerald-500 border border-emerald-500/30'
                          : selectedNews.sentiment === 'negative'
                          ? 'bg-rose-500/15 text-rose-500 border border-rose-500/30'
                          : 'bg-amber-500/15 text-amber-500 border border-amber-500/30'
                      }`}>
                        FinBERT: {selectedNews.sentiment === 'positive' ? 'POZİTİF' : selectedNews.sentiment === 'negative' ? 'NEGATİF' : 'NÖTR'} %{Math.round(selectedNews.score * 100)}
                      </span>
                    </div>

                    <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white leading-snug">
                      {selectedNews.headline_tr}
                    </h2>

                    {selectedNews.headline_en && selectedNews.headline_en !== selectedNews.headline_tr && (
                      <p className="text-xs italic text-slate-500 border-l-2 border-slate-300 dark:border-slate-700 pl-3">
                        EN: {selectedNews.headline_en}
                      </p>
                    )}

                    {/* Detailed Summary Body */}
                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-line">
                      {selectedNews.summary || `${selectedNews.headline_tr} — Bu haber Müjde tarafından FinBERT duygu analizinden geçirilerek ${selectedNews.target_agent.toUpperCase()} uzman masasına iletilmiştir.`}
                    </div>

                    {/* FinBERT Sentiment Bar + Target Agent */}
                    <div className="p-3.5 rounded-xl bg-sky-500/5 border border-sky-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="text-xs text-slate-600 dark:text-slate-300">
                        <span className="font-bold text-sky-500">İlgili AI Analist: </span>
                        {selectedNews.target_agent.toUpperCase()} masasına yönlendirildi.
                      </div>
                      <button
                        onClick={() => onWatchAgents(selectedNews.target_agent)}
                        className="px-3.5 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-600 dark:text-emerald-300 text-xs font-bold inline-flex items-center gap-1.5 transition shrink-0"
                      >
                        <Eye size={13} /> {selectedNews.target_agent.toUpperCase()} Masasını İzle
                      </button>
                    </div>

                    {/* Prominent Clickable Original Source Link (Native Android Browser Intent + Web) */}
                    {(() => {
                      const targetUrl =
                        selectedNews.link && /^https?:\/\//i.test(selectedNews.link)
                          ? selectedNews.link
                          : 'https://www.bloomberght.com/piyasalar';
                      return (
                        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="min-w-0">
                            <div className="text-[11px] font-bold uppercase text-slate-400">Orijinal Haber Kaynağı</div>
                            <button
                              type="button"
                              onClick={() => openExternalUrl(targetUrl)}
                              className="text-left text-xs font-mono text-sky-500 hover:underline truncate block max-w-full"
                            >
                              {targetUrl}
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => openExternalUrl(targetUrl)}
                            className="px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 active:scale-95 text-white font-bold text-xs inline-flex items-center justify-center gap-2 shadow-lg shadow-sky-900/25 transition shrink-0"
                          >
                            <span>Kaynağa Git ({selectedNews.source || 'Haber Sitesi'})</span>
                            <ExternalLink size={14} />
                          </button>
                        </div>
                      );
                    })()}
                  </article>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div>
                      <h2 className="text-xl font-bold text-slate-900 dark:text-white">Canlı Finans Haberleri (FinBERT)</h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Detayını okumak ve orijinal kaynak bağlantısına gitmek için herhangi bir habere tıklayın
                      </p>
                    </div>
                    <button
                      onClick={onRefreshNews}
                      className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-sky-500 text-xs font-mono font-semibold inline-flex items-center gap-1.5 transition"
                    >
                      <RefreshCw size={12} /> Haberleri Yenile
                    </button>
                  </div>

                  <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
                    <h3 className="font-bold text-sm text-slate-900 dark:text-white">Müjde'ye Sıcak Haber Gönder</h3>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <select
                        value={newsMarket}
                        onChange={(e) => setNewsMarket(e.target.value)}
                        className="bg-slate-100 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-mono"
                      >
                        <option value="bist">BIST → Cengiz</option>
                        <option value="nasdaq">NASDAQ → Asuman</option>
                        <option value="emtia">Emtia → Demir</option>
                        <option value="fon">TEFAS → Doğan</option>
                      </select>
                      <input
                        value={newsHeadline}
                        onChange={(e) => setNewsHeadline(e.target.value)}
                        placeholder="Haber başlığını yazın (Müjde ofiste ilgili masaya taşır)..."
                        className="flex-1 bg-slate-100 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs"
                      />
                      <button
                        onClick={() => {
                          if (!newsHeadline.trim()) return;
                          onDispatchNews(newsHeadline.trim(), newsMarket, 'pozitif');
                          setNewsHeadline('');
                        }}
                        className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold flex items-center justify-center gap-1.5"
                      >
                        <Send size={13} /> İlet
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    {newsFeed.map(item => (
                      <button
                        key={item.id}
                        onClick={() => setSelectedNews(item)}
                        className="w-full text-left p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-sky-500/70 transition space-y-2 group"
                      >
                        <div className="flex items-center justify-between gap-2 flex-wrap text-[11px] font-mono">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-sky-500">[{item.target_market.toUpperCase()}] → {item.target_agent.toUpperCase()}</span>
                            <span className="text-slate-400">• {item.source || 'KocFin'}</span>
                            <span className="text-slate-400">• {item.published_at || item.timestamp}</span>
                          </div>
                          <span className={`px-2 py-0.5 rounded font-bold ${
                            item.sentiment === 'positive'
                              ? 'bg-emerald-500/15 text-emerald-500'
                              : item.sentiment === 'negative'
                              ? 'bg-rose-500/15 text-rose-500'
                              : 'bg-amber-500/15 text-amber-500'
                          }`}>
                            FinBERT: {item.sentiment.toUpperCase()} %{Math.round(item.score * 100)}
                          </span>
                        </div>
                        <p className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-sky-500 transition">
                          {item.headline_tr}
                        </p>
                        {item.summary && (
                          <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                            {item.summary}
                          </p>
                        )}
                        <div className="flex items-center justify-between text-[11px] text-sky-500 font-semibold pt-0.5">
                          <span className="inline-flex items-center gap-1">
                            Detayı Oku & Kaynağa Git <ChevronRight size={13} className="group-hover:translate-x-0.5 transition-transform" />
                          </span>
                          {item.link && item.link !== '#' && (
                            <span className="text-[10px] font-mono text-slate-400 inline-flex items-center gap-1">
                              <ExternalLink size={10} /> Kaynak linki mevcut
                            </span>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}

          {/* 8. INDICATORS GUIDE */}
          {route === 'indicators' && <IndicatorsGuideView />}

          {/* 9. NOTIFICATIONS CENTER (Deep-Link Clickable!) */}
          {route === 'notifications' && (
            <NotificationsCenterView
              items={notificationHistory}
              onNavigate={onNavigateFromNotification}
              onClearAll={onClearNotifications}
            />
          )}

          {/* 10. VERSION HISTORY */}
          {route === 'versions' && <VersionHistoryView />}

          {/* 11. SETTINGS & UPDATER */}
          {route === 'settings' && (
            <SettingsPanel
              isDarkTheme={isDarkTheme}
              isConfigured={isConfigured}
              isDemoMode={isDemoMode}
              sfxEnabled={sfxEnabled}
              radioEnabled={radioEnabled}
              onToggleTheme={onToggleTheme}
              onToggleSfx={onToggleSfx}
              onToggleRadio={onToggleRadio}
              onSaveApiKey={onSaveApiKey}
              onClearApiKey={onClearApiKey}
              onResetPortfolio={onResetPortfolio}
            />
          )}

          {/* Legal Disclaimer */}
          <div className="max-w-6xl mx-auto pt-4">
            <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-900 dark:text-amber-200 text-[11px] flex items-start gap-2.5">
              <ShieldAlert size={18} className="text-amber-500 shrink-0 mt-0.5" />
              <p className="leading-relaxed opacity-90">
                <strong>Yasal Uyarı & Sorumluluk Reddi (YTD):</strong> KocFin platformunda sunulan hisse, endeks, TEFAS fonu, emtia ve model portföy verileri yalnızca algoritmik analiz ve eğitim amaçlıdır; <strong>yatırım tavsiyesi niteliğinde değildir</strong>.
              </p>
            </div>
          </div>
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 dark:bg-slate-900/95 border-t border-slate-200 dark:border-slate-800 backdrop-blur-md px-1 py-1.5 flex items-center justify-around">
        {[
          { id: 'dashboard' as PortalRoute, label: 'Özet', icon: <LayoutDashboard size={17} /> },
          { id: 'portfolio' as PortalRoute, label: 'Portföy', icon: <PieChart size={17} /> },
          { id: 'bist' as PortalRoute, label: 'BIST', icon: <BarChart3 size={17} /> },
          { id: 'funds' as PortalRoute, label: 'TEFAS', icon: <Landmark size={17} /> },
          { id: 'settings' as PortalRoute, label: 'Ayarlar', icon: <Settings size={17} /> },
        ].map(item => (
          <button
            key={item.id}
            onClick={() => navigateSidebar(item.id)}
            className={`flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-xl text-[10px] font-semibold transition ${
              route === item.id ? 'text-emerald-500 bg-emerald-500/10' : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            {item.icon}
            <span>{item.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
};

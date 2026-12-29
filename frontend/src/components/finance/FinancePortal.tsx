import React, { useMemo, useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  BarChart3,
  Bot,
  Clock,
  Eye,
  Gamepad2,
  LayoutDashboard,
  Newspaper,
  PieChart,
  Search,
  Send,
  Settings,
  ShieldAlert,
  Sparkles,
  Star,
  TrendingDown,
  TrendingUp,
  Wallet,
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
import { MarketTicker } from './MarketTicker';
import { SettingsPanel } from './SettingsPanel';

type FinanceTab = 'dashboard' | 'portfolio' | 'markets' | 'news' | 'settings';

interface FinancePortalProps {
  portfolio: PortfolioData | null;
  prices: Record<string, MarketPriceItem>;
  agents: AgentInfo[];
  logs: ActivityLog[];
  newsFeed: FinbertNewsItem[];
  clockSchedule: ClockSchedule | null;
  isDarkTheme: boolean;
  isConfigured: boolean;
  isDemoMode: boolean;
  sfxEnabled: boolean;
  radioEnabled: boolean;
  onWatchAgents: (focusAgentId?: AgentId) => void;
  onRunAnalysis: (agentId: string, symbol?: string, prompt?: string) => Promise<any>;
  onDispatchNews: (headline: string, market: string, impact: string) => void;
  onToggleTheme: () => void;
  onToggleSfx: () => void;
  onToggleRadio: () => void;
  onSaveApiKey: (apiKey: string, model: string) => Promise<boolean>;
  onClearApiKey: () => void;
}

const WATCHLIST_KEY = 'kocfin_watchlist_v1';

export const FinancePortal: React.FC<FinancePortalProps> = ({
  portfolio,
  prices,
  agents,
  logs,
  newsFeed,
  clockSchedule,
  isDarkTheme,
  isConfigured,
  isDemoMode,
  sfxEnabled,
  radioEnabled,
  onWatchAgents,
  onRunAnalysis,
  onDispatchNews,
  onToggleTheme,
  onToggleSfx,
  onToggleRadio,
  onSaveApiKey,
  onClearApiKey,
}) => {
  const [activeTab, setActiveTab] = useState<FinanceTab>('dashboard');
  const [marketFilter, setMarketFilter] = useState<'ALL' | 'BIST' | 'NASDAQ' | 'FON' | 'EMTIA' | 'WATCHLIST'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [watchlist, setWatchlist] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(WATCHLIST_KEY);
      return raw ? JSON.parse(raw) : ['THYAO', 'NVDA', 'ONS ALTIN', 'PPZ'];
    } catch {
      return ['THYAO', 'NVDA', 'ONS ALTIN', 'PPZ'];
    }
  });
  const [analyzingSym, setAnalyzingSym] = useState<string | null>(null);
  const [lastAiReport, setLastAiReport] = useState<{ symbol: string; agent: string; text: string; confidence?: number } | null>(null);

  // Quick news dispatch form
  const [newsHeadline, setNewsHeadline] = useState('');
  const [newsMarket, setNewsMarket] = useState('bist');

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

  const agentForMarket = (market: string): AgentId => {
    const m = market.toUpperCase();
    if (m === 'BIST') return 'cengiz';
    if (m === 'NASDAQ') return 'asuman';
    if (m === 'EMTIA') return 'demir';
    if (m === 'FON') return 'dogan';
    return 'volkan';
  };

  const handleAskAgentForSymbol = async (item: MarketPriceItem) => {
    const aid = agentForMarket(item.market);
    setAnalyzingSym(item.symbol);
    try {
      const res = await onRunAnalysis(aid, item.symbol, `${item.symbol} güncel fiyatı ${item.price} ${item.currency}. Kısa teknik ve portföy değerlendirmesi yap.`);
      const ag = agents.find(a => a.id === aid);
      setLastAiReport({
        symbol: item.symbol,
        agent: ag?.name || aid,
        text: res?.analysis || 'Analiz tamamlandı.',
        confidence: res?.confidence,
      });
    } finally {
      setAnalyzingSym(null);
    }
  };

  const filteredPrices = useMemo(() => {
    return Object.values(prices)
      .filter(p => p.market !== 'FX')
      .filter(p => {
        if (marketFilter === 'WATCHLIST') return watchlist.includes(p.symbol);
        if (marketFilter !== 'ALL' && p.market !== marketFilter) return false;
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return p.symbol.toLowerCase().includes(q) || p.name.toLowerCase().includes(q);
      });
  }, [prices, marketFilter, searchQuery, watchlist]);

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

  const navItems: Array<{ id: FinanceTab; label: string; icon: React.ReactNode }> = [
    { id: 'dashboard', label: 'Genel Bakış', icon: <LayoutDashboard size={17} /> },
    { id: 'portfolio', label: 'AI Portföy', icon: <PieChart size={17} /> },
    { id: 'markets', label: 'Piyasalar', icon: <BarChart3 size={17} /> },
    { id: 'news', label: 'Haberler', icon: <Newspaper size={17} /> },
    { id: 'settings', label: 'Ayarlar', icon: <Settings size={17} /> },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 border-b border-slate-200 dark:border-slate-800 backdrop-blur-md px-3 sm:px-5 py-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-500 via-sky-500 to-indigo-600 p-0.5 shadow-md shrink-0">
            <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center font-pixel text-emerald-400 text-[11px]">
              KF
            </div>
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-extrabold text-base tracking-tight text-slate-900 dark:text-white">KocFin</span>
              <span className="text-[9px] font-pixel px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                v{APP_VERSION}
              </span>
            </div>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate font-mono">
              AI Çoklu-Ajan Portföy & Piyasa Platformu
            </p>
          </div>
        </div>

        {/* Center Clock pill on desktop */}
        <div className="hidden md:flex items-center gap-2 px-3 py-1 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-mono">
          <Clock size={13} className="text-emerald-500" />
          <span className="font-bold text-emerald-600 dark:text-emerald-400">{clockSchedule?.time_str || '10:30:00'}</span>
          <span className="text-[10px] text-slate-500">TR</span>
          <span className="w-px h-3 bg-slate-300 dark:bg-slate-700" />
          <span className="text-[11px] text-slate-600 dark:text-slate-300">{activeAgentCount}/{agents.length} Ajan Aktif</span>
        </div>

        {/* Prominent "Ajanları İzle" Button */}
        <button
          onClick={() => onWatchAgents()}
          className="px-3.5 sm:px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 via-teal-600 to-sky-600 hover:from-emerald-500 hover:to-sky-500 text-white font-bold text-xs sm:text-sm shadow-lg shadow-emerald-900/30 border border-emerald-400/40 flex items-center gap-2 transition active:scale-95 shrink-0"
        >
          <Gamepad2 size={16} />
          <span>Ajanları İzle</span>
          <span className="w-2 h-2 rounded-full bg-amber-300 animate-ping" />
        </button>
      </header>

      {/* Dual Live Market Ticker */}
      <MarketTicker
        prices={prices}
        onSelectSymbol={(item) => {
          setActiveTab('markets');
          setSearchQuery(item.symbol);
        }}
      />

      {/* Desktop Sidebar + Main Body */}
      <div className="flex-1 flex min-h-0">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex flex-col w-60 shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-3 space-y-1.5">
          {navItems.map(item => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2.5 transition ${
                activeTab === item.id
                  ? 'bg-sky-500/15 text-sky-600 dark:text-sky-300 border border-sky-500/30'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}

          <div className="pt-4 mt-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
            <div className="px-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Arkaplan Trading Floor
            </div>
            <button
              onClick={() => onWatchAgents()}
              className="w-full p-3 rounded-xl bg-slate-950 border-2 border-emerald-500/50 text-left space-y-1.5 hover:border-emerald-400 transition group"
            >
              <div className="flex items-center justify-between text-emerald-400 font-pixel text-[9px]">
                <span>2D PIXEL OFİS</span>
                <Eye size={13} className="group-hover:scale-110 transition-transform" />
              </div>
              <p className="text-[11px] text-slate-300 leading-snug">
                Volkan ve 5 analistin portföyü nasıl yönettiğini canlı izle.
              </p>
            </button>
          </div>
        </aside>

        {/* Scrollable Content */}
        <main className="flex-1 p-3 sm:p-5 lg:p-6 pb-24 lg:pb-8 overflow-y-auto min-w-0 space-y-5">
          {/* TAB 1: DASHBOARD */}
          {activeTab === 'dashboard' && (
            <div className="space-y-5 max-w-6xl mx-auto">
              {/* Hero Portfolio Banner Managed by AI Agents */}
              <div className="rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/90 border border-slate-800 p-5 text-white shadow-xl grid grid-cols-1 lg:grid-cols-3 gap-5 items-center">
                <div className="lg:col-span-2 space-y-3">
                  <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[11px] font-mono">
                    <Bot size={13} />
                    <span>6 AI Ajan Tarafından Canlı Yönetilen Portföy</span>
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

                  <div className="flex flex-wrap gap-3 text-xs text-slate-300 font-mono">
                    <span className="px-2.5 py-1 rounded-lg bg-slate-950/60 border border-slate-800">
                      Nakit: %{portfolio?.cash_ratio ?? 21.9}
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-slate-950/60 border border-slate-800">
                      Beta: β {(portfolio?.portfolio_beta ?? 1.08).toFixed(2)}
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-slate-950/60 border border-slate-800">
                      Aktif Ajan: {activeAgentCount}/{agents.length}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2.5 pt-1">
                    <button
                      onClick={() => onWatchAgents()}
                      className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs sm:text-sm flex items-center gap-2 transition shadow-lg"
                    >
                      <Eye size={16} /> Ajanları İzle (Pixel-Art Ofis)
                    </button>
                    <button
                      onClick={() => setActiveTab('portfolio')}
                      className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-xs sm:text-sm flex items-center gap-2 transition"
                    >
                      <Wallet size={15} /> Portföy Detayı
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
                      <linearGradient id="eqFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#10b981" stopOpacity="0.35" />
                        <stop offset="100%" stopColor="#10b981" stopOpacity="0.0" />
                      </linearGradient>
                    </defs>
                    <polygon points={`0,100 ${equityPoints} 100,100`} fill="url(#eqFill)" />
                    <polyline points={equityPoints} fill="none" stroke="#10b981" strokeWidth="2.4" vectorEffect="non-scaling-stroke" />
                  </svg>
                </div>
              </div>

              {/* Live AI Agents Status Grid (Click any agent to jump to office & follow them!) */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                    <Activity size={16} className="text-emerald-500" />
                    Portföyü Yöneten AI Ajan Kadrosu
                  </h3>
                  <button
                    onClick={() => onWatchAgents()}
                    className="text-xs font-semibold text-sky-500 hover:underline flex items-center gap-1"
                  >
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
                        className="text-left p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-emerald-500/60 transition shadow-sm flex items-start gap-3 group"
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
                              isOnline
                                ? 'bg-emerald-500/15 text-emerald-500 border border-emerald-500/30'
                                : 'bg-slate-500/15 text-slate-400 border border-slate-600/30'
                            }`}>
                              {isOnline ? '● Aktif' : '○ Mesai Dışı'}
                            </span>
                          </div>
                          <div className="text-[11px] font-medium text-sky-500">{ag.role}</div>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 leading-snug">
                            {ag.thoughts?.current_focus || `${ag.market} verilerini analiz ediyor...`}
                          </p>
                          <div className="text-[10px] font-semibold text-emerald-500 opacity-80 group-hover:opacity-100">
                            Kamerayla takip etmek için dokun →
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Recent Agent Decisions / Logs */}
              <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white">Son Ajan Kararları & İşlem Akışı</h3>
                  <span className="text-[11px] font-mono text-slate-400">Canlı Senkron</span>
                </div>
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {logs.slice(0, 8).map(log => (
                    <div
                      key={log.id}
                      className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800/80 flex items-start gap-2.5 text-xs"
                    >
                      <span className="font-mono text-[10px] text-slate-400 shrink-0 mt-0.5">{log.timestamp}</span>
                      <span className="px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-500 font-bold text-[10px] shrink-0">
                        {log.agent_name}
                      </span>
                      <span className="text-slate-700 dark:text-slate-300 leading-snug">{log.message}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: AI MODEL PORTFOLIO */}
          {activeTab === 'portfolio' && portfolio && (
            <div className="space-y-5 max-w-6xl mx-auto">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">AI Yönetimli Model Portföy</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Volkan & uzman analist masalarının 24 saat kuralı ve seans disipliniyle yönettiği canlı portföy
                  </p>
                </div>
                <button
                  onClick={() => onWatchAgents('volkan')}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-2 transition"
                >
                  <Eye size={14} /> Volkan'ı Ofiste İzle
                </button>
              </div>

              {/* Allocation Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {portfolio.allocation.map(al => (
                  <div key={al.code} className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-900 dark:text-white">{al.name}</span>
                      <span className="font-mono text-sm font-extrabold text-emerald-500">%{al.ratio}</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                      <div className="h-full bg-gradient-to-r from-emerald-500 to-sky-500" style={{ width: `${Math.min(100, al.ratio * 2.2)}%` }} />
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                      <span>Ajan: <strong className="text-sky-500">{al.agent}</strong></span>
                      <span className="font-mono text-emerald-500 font-bold">+{al.pnl}%</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Holdings Table */}
              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white">Aktif Portföy Pozisyonları</h3>
                  <span className="text-xs font-mono text-slate-400">Nakit Rezerv: ₺{(portfolio.cash || 22450).toLocaleString('tr-TR')}</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead className="bg-slate-100 dark:bg-slate-950 text-slate-500 uppercase text-[10px]">
                      <tr>
                        <th className="text-left px-4 py-2.5">Enstrüman</th>
                        <th className="text-left px-4 py-2.5">Piyasa</th>
                        <th className="text-right px-4 py-2.5">Ağırlık</th>
                        <th className="text-right px-4 py-2.5">Tutar (TL)</th>
                        <th className="text-right px-4 py-2.5">Getiri</th>
                        <th className="text-left px-4 py-2.5">Durum / Kural</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {portfolio.top_holdings.map(h => (
                        <tr key={h.symbol} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                          <td className="px-4 py-3">
                            <div className="font-bold text-slate-900 dark:text-white">{h.symbol}</div>
                            <div className="text-[11px] text-slate-500">{h.name}</div>
                          </td>
                          <td className="px-4 py-3 font-mono text-sky-500 font-semibold">{h.market}</td>
                          <td className="px-4 py-3 text-right font-mono font-bold">%{h.weight}</td>
                          <td className="px-4 py-3 text-right font-mono">₺{(h.amount || 0).toLocaleString('tr-TR')}</td>
                          <td className={`px-4 py-3 text-right font-mono font-bold ${h.return >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                            {h.return >= 0 ? '+' : ''}%{h.return}
                          </td>
                          <td className="px-4 py-3 text-[11px] text-slate-500 dark:text-slate-400">
                            {h.lock_status || 'Aktif'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: MARKETS (BIST, NASDAQ, TEFAS, EMTIA, WATCHLIST) */}
          {activeTab === 'markets' && (
            <div className="space-y-4 max-w-6xl mx-auto">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {(['ALL', 'BIST', 'NASDAQ', 'FON', 'EMTIA', 'WATCHLIST'] as const).map(f => (
                    <button
                      key={f}
                      onClick={() => setMarketFilter(f)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                        marketFilter === f
                          ? 'bg-sky-600 text-white'
                          : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {f === 'ALL' ? 'Tümü' : f === 'WATCHLIST' ? '★ İzleme Listesi' : f}
                    </button>
                  ))}
                </div>

                <div className="relative">
                  <Search size={14} className="absolute left-3 top-2.5 text-slate-400" />
                  <input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Sembol veya şirket ara..."
                    className="w-full sm:w-56 pl-8 pr-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              {lastAiReport && (
                <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-emerald-600 dark:text-emerald-300 flex items-center gap-1.5">
                      <Sparkles size={14} /> {lastAiReport.agent} → {lastAiReport.symbol} AI Analiz Raporu
                    </span>
                    <button
                      onClick={() => onWatchAgents(agentForMarket(prices[lastAiReport.symbol]?.market || 'BIST'))}
                      className="text-[11px] font-bold text-sky-500 hover:underline"
                    >
                      Ofiste Ajanı İzle →
                    </button>
                  </div>
                  <p className="text-slate-700 dark:text-slate-200 leading-relaxed">{lastAiReport.text}</p>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                {filteredPrices.map(item => {
                  const isUp = item.change_pct >= 0;
                  const isWatched = watchlist.includes(item.symbol);
                  const cur = item.currency === 'USD' ? '$' : '₺';
                  return (
                    <div
                      key={item.symbol}
                      className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-extrabold text-sm text-slate-900 dark:text-white">{item.symbol}</span>
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 font-mono">
                              {item.market}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5">{item.name}</p>
                        </div>
                        <button
                          onClick={() => toggleWatch(item.symbol)}
                          className={`p-1.5 rounded-lg transition ${isWatched ? 'text-amber-400' : 'text-slate-400 hover:text-amber-400'}`}
                          title="İzleme listesine ekle/çıkar"
                        >
                          <Star size={16} fill={isWatched ? 'currentColor' : 'none'} />
                        </button>
                      </div>

                      <div className="flex items-baseline justify-between">
                        <span className="text-xl font-bold font-mono text-slate-900 dark:text-white">
                          {cur}
                          {item.price.toLocaleString('tr-TR', { maximumFractionDigits: item.price < 10 ? 4 : 2 })}
                        </span>
                        <span className={`inline-flex items-center gap-1 text-xs font-mono font-bold ${isUp ? 'text-emerald-500' : 'text-rose-500'}`}>
                          {isUp ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
                          {isUp ? '+' : ''}%{item.change_pct.toFixed(2)}
                        </span>
                      </div>

                      <button
                        onClick={() => handleAskAgentForSymbol(item)}
                        disabled={analyzingSym === item.symbol}
                        className="w-full py-2 rounded-xl bg-sky-600/15 hover:bg-sky-600/25 border border-sky-500/30 text-sky-600 dark:text-sky-300 text-xs font-bold flex items-center justify-center gap-1.5 transition"
                      >
                        <Bot size={14} />
                        {analyzingSym === item.symbol ? 'Ajan Analiz Ediyor...' : 'AI Uzmana Analiz Ettir'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 4: FINBERT NEWS */}
          {activeTab === 'news' && (
            <div className="space-y-4 max-w-4xl mx-auto">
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
                  <div
                    key={item.id}
                    className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                      <span className="font-bold text-sky-500">[{item.target_market.toUpperCase()}] → {item.target_agent.toUpperCase()}</span>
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
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">{item.headline_tr}</p>
                    {item.headline_en && (
                      <p className="text-xs italic text-slate-500">EN: "{item.headline_en}"</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 5: SETTINGS, NOTIFICATIONS & GITHUB AUTO-UPDATER */}
          {activeTab === 'settings' && (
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
            />
          )}

          {/* Global Legal Disclaimer (from KocFin Web) */}
          <div className="max-w-6xl mx-auto pt-4">
            <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-900 dark:text-amber-200 text-[11px] flex items-start gap-2.5">
              <ShieldAlert size={18} className="text-amber-500 shrink-0 mt-0.5" />
              <p className="leading-relaxed opacity-90">
                <strong>Yasal Uyarı (YTD):</strong> KocFin platformunda sunulan hisse, fon, emtia ve AI ajan simülasyon verileri yalnızca bilgi ve modelleme amaçlıdır; <strong>yatırım tavsiyesi niteliğinde değildir</strong>.
              </p>
            </div>
          </div>
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar (Portrait & Landscape friendly) */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 dark:bg-slate-900/95 border-t border-slate-200 dark:border-slate-800 backdrop-blur-md px-2 py-1.5 flex items-center justify-around">
        {navItems.map(item => (
          <button
            key={item.id}
            onClick={() => setActiveTab(item.id)}
            className={`flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-xl text-[10px] font-semibold transition ${
              activeTab === item.id
                ? 'text-emerald-500 bg-emerald-500/10'
                : 'text-slate-500 dark:text-slate-400'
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

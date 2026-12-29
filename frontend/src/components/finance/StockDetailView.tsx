import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bot,
  Building2,
  Eye,
  Sparkles,
  Star,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import type { AgentId, MarketPriceItem } from '../../types';
import {
  buildHistoricalCandles,
  computeTechnicalSummary,
  STOCK_CATALOG,
} from '../../data/kocfinCatalog';
import { LightweightChartBox } from './LightweightChartBox';

interface StockDetailViewProps {
  symbol: string;
  prices: Record<string, MarketPriceItem>;
  isDarkTheme: boolean;
  isWatched: boolean;
  onToggleWatch: (symbol: string) => void;
  onBack: () => void;
  onWatchAgents: (agentId: AgentId) => void;
  onRunAnalysis: (agentId: string, symbol?: string, prompt?: string) => Promise<any>;
}

export const StockDetailView: React.FC<StockDetailViewProps> = ({
  symbol,
  prices,
  isDarkTheme,
  isWatched,
  onToggleWatch,
  onBack,
  onWatchAgents,
  onRunAnalysis,
}) => {
  const [aiLoading, setAiLoading] = useState(false);
  const [aiReport, setAiReport] = useState<{ analysis: string; confidence?: number; mode?: string } | null>(null);

  const profile = STOCK_CATALOG.find(s => s.symbol === symbol) || STOCK_CATALOG[0];
  const live = prices[profile.symbol];
  const currentPrice = live?.price ?? profile.basePrice;
  const changePct = live?.change_pct ?? profile.changePct;
  const cur = profile.currency === 'USD' ? '$' : '₺';
  const expertAgentId: AgentId = profile.market === 'BIST' ? 'cengiz' : 'asuman';
  const expertName = profile.market === 'BIST' ? 'Cengiz (BIST Uzmanı)' : 'Asuman (NASDAQ Uzmanı)';

  const tech = useMemo(() => {
    const candles = buildHistoricalCandles(profile.symbol, currentPrice, 90);
    return computeTechnicalSummary(candles);
  }, [profile.symbol, currentPrice]);

  const handleAnalyze = async () => {
    setAiLoading(true);
    try {
      const res = await onRunAnalysis(
        expertAgentId,
        profile.symbol,
        `${profile.symbol} (${profile.name}) fiyatı ${cur}${currentPrice}, RSI=${tech.rsi14}, EMA50=${tech.ema50}, Genel Skor=${tech.score}/100. Teknik ve temel değerlendirme yap.`
      );
      setAiReport(res);
    } finally {
      setAiLoading(false);
    }
  };

  const scoreColor =
    tech.score >= 75
      ? 'text-emerald-500 bg-emerald-500/15 border-emerald-500/30'
      : tech.score >= 55
      ? 'text-sky-500 bg-sky-500/15 border-sky-500/30'
      : 'text-amber-500 bg-amber-500/15 border-amber-500/30';

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="flex items-start gap-3">
          <button
            onClick={onBack}
            className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-sky-500 transition"
          >
            <ArrowLeft size={16} />
          </button>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">{profile.symbol}</h2>
              <span className="px-2 py-0.5 rounded-lg text-[10px] font-mono font-bold bg-sky-500/15 text-sky-500 border border-sky-500/30">
                {profile.market}
              </span>
              <span className={`px-2.5 py-0.5 rounded-lg text-[11px] font-mono font-bold border ${scoreColor}`}>
                Genel Skor: {tech.score}/100 • {tech.signal}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {profile.name} • {profile.sector} / {profile.industry}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="text-right mr-2">
            <div className="text-2xl font-extrabold font-mono text-slate-900 dark:text-white">
              {cur}{currentPrice.toLocaleString('tr-TR', { maximumFractionDigits: 2 })}
            </div>
            <div className={`text-xs font-mono font-bold flex items-center justify-end gap-1 ${changePct >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
              {changePct >= 0 ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
              {changePct >= 0 ? '+' : ''}%{changePct.toFixed(2)}
            </div>
          </div>

          <button
            onClick={() => onToggleWatch(profile.symbol)}
            className={`p-2.5 rounded-xl border transition ${
              isWatched
                ? 'bg-amber-500/15 border-amber-500/40 text-amber-400'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-400'
            }`}
            title="İzleme Listesi"
          >
            <Star size={18} fill={isWatched ? 'currentColor' : 'none'} />
          </button>
        </div>
      </div>

      {/* Interactive TradingView Lightweight Chart */}
      <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
        <LightweightChartBox symbol={profile.symbol} currentPrice={currentPrice} isDarkTheme={isDarkTheme} height={300} />
      </div>

      {/* Technical Indicators Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'RSI (14)', val: tech.rsi14.toFixed(1), sub: tech.rsi14 < 35 ? 'Aşırı Satım' : tech.rsi14 > 70 ? 'Aşırı Alım' : 'Dengeli' },
          { label: 'EMA 50', val: `${cur}${tech.ema50}`, sub: currentPrice > tech.ema50 ? 'Üstünde (Pozitif)' : 'Altında' },
          { label: 'EMA 200', val: `${cur}${tech.ema200}`, sub: 'Uzun Trend' },
          { label: 'MACD', val: tech.macd.toFixed(2), sub: tech.macd > tech.macdSignal ? 'Pozitif Kesişim' : 'Negatif' },
          { label: 'Destek / Direnç', val: `${cur}${tech.support}`, sub: `Direnç: ${cur}${tech.resistance}` },
          { label: 'Bollinger (20)', val: `${cur}${tech.bbLower}`, sub: `Üst: ${cur}${tech.bbUpper}` },
        ].map(ind => (
          <div key={ind.label} className="p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
            <div className="text-[10px] font-bold uppercase text-slate-400">{ind.label}</div>
            <div className="text-sm font-extrabold font-mono text-slate-900 dark:text-white">{ind.val}</div>
            <div className="text-[10px] text-sky-500 font-medium">{ind.sub}</div>
          </div>
        ))}
      </div>

      {/* AI Specialist Analysis + Company Profile */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
              <Bot size={16} className="text-emerald-500" /> {expertName} AI Değerlendirmesi
            </h3>
            <button
              onClick={() => onWatchAgents(expertAgentId)}
              className="text-xs font-semibold text-sky-500 hover:underline flex items-center gap-1"
            >
              <Eye size={13} /> Ofiste İzle
            </button>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Analiz isteği gönderdiğinizde uzman ajan ofiste raporunu hazırlayıp Volkan'ın masasına götürür.
          </p>
          <button
            onClick={handleAnalyze}
            disabled={aiLoading}
            className="w-full py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-sky-600 hover:from-emerald-500 hover:to-sky-500 text-white font-bold text-xs flex items-center justify-center gap-2 transition"
          >
            <Sparkles size={14} />
            {aiLoading ? 'AI Uzman Analiz Ediyor...' : `${profile.symbol} İçin Canlı AI Analiz İste`}
          </button>

          {aiReport && (
            <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-slate-800 dark:text-slate-100 leading-relaxed space-y-1">
              <div className="font-mono text-[10px] text-emerald-500 font-bold">
                {aiReport.mode === 'live' ? 'NVIDIA NIM CANLI YANIT' : 'KOCFİN SİMÜLASYON'} • Güven: %{aiReport.confidence || 90}
              </div>
              <p>{aiReport.analysis}</p>
            </div>
          )}
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
          <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
            <Building2 size={16} className="text-sky-500" /> Şirket Profili & Temel Çarpanlar
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{profile.description}</p>
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 pt-1 text-center font-mono">
            {[
              { k: 'F/K', v: profile.peRatio.toFixed(1) },
              { k: 'PD/DD', v: profile.pbRatio.toFixed(2) },
              { k: 'ROE', v: `%${profile.roe}` },
              { k: 'Net Marj', v: `%${profile.netMargin}` },
              { k: 'Büyüme', v: `%${profile.growthRate}` },
            ].map(m => (
              <div key={m.k} className="p-2 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <div className="text-[10px] text-slate-400">{m.k}</div>
                <div className="text-xs font-bold text-slate-900 dark:text-white mt-0.5">{m.v}</div>
              </div>
            ))}
          </div>
          <div className="text-[11px] text-slate-400">
            CEO: <strong className="text-slate-700 dark:text-slate-200">{profile.ceo}</strong> • Günlük Hacim: <strong className="font-mono">{profile.volumeLabel}</strong>
          </div>
        </div>
      </div>
    </div>
  );
};

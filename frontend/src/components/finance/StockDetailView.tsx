import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  Bot,
  Building2,
  Clock,
  Eye,
  Gauge,
  Sparkles,
  Star,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import type { AgentId, MarketPriceItem } from '../../types';
import {
  buildHistoricalCandles,
  computeTechnicalSummary,
  evaluateStockRatios,
  STOCK_CATALOG,
  type CandleBar,
} from '../../data/kocfinCatalog';
import { fetchLiveCandles, getCachedCandles } from '../../services/liveMarketService';
import { LightweightChartBox } from './LightweightChartBox';

interface StockDetailViewProps {
  symbol: string;
  prices: Record<string, MarketPriceItem>;
  isHeld: boolean;
  isDarkTheme: boolean;
  isWatched: boolean;
  onToggleWatch: (symbol: string) => void;
  onBack: () => void;
  onWatchAgents: (agentId: AgentId) => void;
  onRunAnalysis: (agentId: string, symbol?: string, prompt?: string, isHeld?: boolean) => Promise<any>;
}

export const StockDetailView: React.FC<StockDetailViewProps> = ({
  symbol,
  prices,
  isHeld,
  isDarkTheme,
  isWatched,
  onToggleWatch,
  onBack,
  onWatchAgents,
  onRunAnalysis,
}) => {
  const [aiLoading, setAiLoading] = useState(false);
  const [aiReport, setAiReport] = useState<{ analysis: string; confidence?: number; mode?: string } | null>(null);
  const [liveCandles, setLiveCandles] = useState<CandleBar[] | null>(() => getCachedCandles(symbol, '3M'));

  const profile = STOCK_CATALOG.find(s => s.symbol === symbol) || STOCK_CATALOG[0];
  const live = prices[profile.symbol];
  const currentPrice = live?.price ?? profile.basePrice;
  const changePct = live?.change_pct ?? profile.changePct;
  const cur = profile.currency === 'USD' ? '$' : '₺';
  const expertAgentId: AgentId = profile.market === 'BIST' ? 'cengiz' : 'asuman';
  const expertName = profile.market === 'BIST' ? 'Cengiz (BIST Uzmanı)' : 'Asuman (NASDAQ Uzmanı)';

  // Always compute canonical KocFin score from live 3M Yahoo OHLC candles (identical to Autonomous Scan!)
  useEffect(() => {
    let cancelled = false;
    setLiveCandles(getCachedCandles(profile.symbol, '3M'));
    fetchLiveCandles(profile.symbol, '3M')
      .then((bars) => {
        if (!cancelled && bars && bars.length >= 15) setLiveCandles(bars);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [profile.symbol]);

  const tech = useMemo(() => {
    const candles = liveCandles && liveCandles.length >= 15 ? liveCandles : buildHistoricalCandles(profile.symbol, currentPrice, 90);
    return computeTechnicalSummary(candles, isHeld);
  }, [profile.symbol, currentPrice, liveCandles, isHeld]);

  const ratios = useMemo(() => evaluateStockRatios(profile), [profile]);

  const handleAnalyze = async () => {
    setAiLoading(true);
    try {
      const holdNote = isHeld
        ? 'Bu hisse şu an portföyümüzde MEVCUT.'
        : 'Bu hisse şu an portföyümüzde YOK (kesinlikle SAT sinyali üretme, yalnızca AL veya BEKLE belirt).';
      const res = await onRunAnalysis(
        expertAgentId,
        profile.symbol,
        `${profile.symbol} (${profile.name}) fiyatı ${cur}${currentPrice}, RSI(14)=${tech.rsi14}, EMA50=${cur}${tech.ema50}, MACD=${tech.macd}, Destek S1=${cur}${tech.s1}, Direnç R1=${cur}${tech.r1}, KocFin Genel Skor=${tech.score}/100. ${holdNote} Tamamen Türkçe teknik ve temel değerlendirme yap.`,
        isHeld
      );
      setAiReport(res);
    } finally {
      setAiLoading(false);
    }
  };

  const scoreColor =
    tech.signal === 'GÜÇLÜ AL' || tech.signal === 'AL'
      ? 'text-emerald-500 bg-emerald-500/15 border-emerald-500/30'
      : tech.signal === 'SAT'
      ? 'text-rose-500 bg-rose-500/15 border-rose-500/30'
      : 'text-amber-500 bg-amber-500/15 border-amber-500/30';

  const badgeToneClass = (tone: 'buy' | 'neutral' | 'wait' | 'sell') =>
    tone === 'buy'
      ? 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30'
      : tone === 'sell'
      ? 'bg-rose-500/15 text-rose-500 border-rose-500/30'
      : tone === 'wait'
      ? 'bg-amber-500/15 text-amber-500 border-amber-500/30'
      : 'bg-slate-500/15 text-slate-400 border-slate-500/30';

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
              {profile.market === 'BIST' && (
                <span className="px-2 py-0.5 rounded-lg text-[10px] font-mono font-bold bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 inline-flex items-center gap-1">
                  <Clock size={10} /> 15 dk gecikmeli
                </span>
              )}
              <span className={`px-2.5 py-0.5 rounded-lg text-[11px] font-mono font-bold border ${scoreColor}`}>
                Genel Skor: {tech.score}/100 • {tech.signal}
              </span>
              <span className={`px-2 py-0.5 rounded-lg text-[10px] font-mono border ${
                isHeld
                  ? 'bg-indigo-500/15 text-indigo-400 border-indigo-500/30'
                  : 'bg-slate-200/70 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-300 dark:border-slate-700'
              }`}>
                {isHeld ? 'Portföyde Mevcut' : 'Portföyde Yok (SAT üretilmez)'}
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

      {/* Interactive TradingView Lightweight Chart with Toggleable EMA20 / EMA50 / Bollinger */}
      <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
        <LightweightChartBox
          symbol={profile.symbol}
          currentPrice={currentPrice}
          isDarkTheme={isDarkTheme}
          height={310}
        />
      </div>

      {/* KocFin Composite Technical Summary Gauge + 8 Individual Indicators (Restored from kocfin-eski!) */}
      <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
              <Gauge size={17} className="text-sky-500" /> Teknik İndikatörler Özeti & Kompozit Sinyal
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              8 teknik göstergenin canlı OHLC mum verileriyle ağırlıklı değerlendirmesi
              {!isHeld && ' • Portföyde olmadığı için olumsuz göstergeler SAT yerine BEKLE olarak gösterilir.'}
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs font-mono shrink-0">
            <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-500 font-bold">AL: {tech.buyCount}</span>
            <span className="px-2.5 py-1 rounded-lg bg-slate-500/15 text-slate-400 font-bold">NÖTR: {tech.neutralCount}</span>
            <span className={`px-2.5 py-1 rounded-lg font-bold ${isHeld ? 'bg-rose-500/15 text-rose-500' : 'bg-amber-500/15 text-amber-500'}`}>
              {isHeld ? 'SAT' : 'BEKLE'}: {tech.cautionCount}
            </span>
          </div>
        </div>

        {/* Visual Score Gauge */}
        <div className="space-y-1.5">
          <div className="w-full h-3 rounded-full bg-gradient-to-r from-amber-500 via-sky-500 to-emerald-500 relative overflow-hidden">
            <div
              className="absolute top-0 bottom-0 w-1.5 bg-white shadow-lg ring-2 ring-slate-950"
              style={{ left: `calc(${tech.score}% - 3px)` }}
            />
          </div>
          <div className="flex justify-between text-[10px] font-mono text-slate-400">
            <span>0 • {isHeld ? 'SAT' : 'BEKLE'}</span>
            <span>50 • {isHeld ? 'TUT / NÖTR' : 'İZLE / BEKLE'}</span>
            <span>100 • GÜÇLÜ AL</span>
          </div>
        </div>

        {/* 8 Indicator Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {tech.indicators.map(ind => (
            <div key={ind.name} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">{ind.name}</span>
                <span className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-bold border ${badgeToneClass(ind.tone)}`}>
                  {ind.badge}
                </span>
              </div>
              <div className="text-base font-extrabold font-mono text-slate-900 dark:text-white">{ind.value}</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">{ind.detail}</div>
            </div>
          ))}
        </div>

        {/* Dynamic Price Action Support & Resistance Strip (S2 / S1 / Pivot / R1 / R2) */}
        <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
          <div className="text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
            <Activity size={14} className="text-emerald-500" /> Dinamik Destek & Direnç Seviyeleri (Price Action)
          </div>
          <div className="grid grid-cols-5 gap-2 text-center font-mono">
            {[
              { label: 'Destek S2', val: tech.s2, cls: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/25' },
              { label: 'Destek S1', val: tech.s1, cls: 'text-emerald-400 bg-emerald-500/5 border-emerald-500/20' },
              { label: 'Pivot', val: tech.pivot, cls: 'text-sky-400 bg-sky-500/10 border-sky-500/25' },
              { label: 'Direnç R1', val: tech.r1, cls: 'text-amber-400 bg-amber-500/10 border-amber-500/20' },
              { label: 'Direnç R2', val: tech.r2, cls: 'text-rose-400 bg-rose-500/10 border-rose-500/25' },
            ].map(lv => (
              <div key={lv.label} className={`p-2 rounded-xl border ${lv.cls}`}>
                <div className="text-[9px] uppercase opacity-80">{lv.label}</div>
                <div className="text-xs font-extrabold mt-0.5">{cur}{lv.val}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* AI Specialist Analysis + Sector-Aware Fundamental Ratios */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
              <Bot size={16} className="text-emerald-500" /> {expertName} Canlı AI Değerlendirmesi
            </h3>
            <button
              onClick={() => onWatchAgents(expertAgentId)}
              className="text-xs font-semibold text-sky-500 hover:underline flex items-center gap-1"
            >
              <Eye size={13} /> Ofiste İzle
            </button>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Analiz isteği gönderdiğinizde uzman ajan %100 Türkçe raporunu hazırlayıp Volkan'ın masasına götürür.
          </p>
          <button
            onClick={handleAnalyze}
            disabled={aiLoading}
            className="w-full py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-sky-600 hover:from-emerald-500 hover:to-sky-500 text-white font-bold text-xs flex items-center justify-center gap-2 transition"
          >
            <Sparkles size={14} />
            {aiLoading ? 'AI Uzman Türkçe Analiz Hazırlıyor...' : `${profile.symbol} İçin Canlı AI Analiz İste`}
          </button>

          {aiReport && (
            <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-slate-800 dark:text-slate-100 leading-relaxed space-y-1">
              <div className="font-mono text-[10px] text-emerald-500 font-bold">
                {aiReport.mode === 'live' ? 'NVIDIA NIM CANLI TÜRKÇE YANIT' : 'KOCFİN YEREL ANALİZ'} • Güven: %{aiReport.confidence || 90}
              </div>
              <p className="whitespace-pre-line">{aiReport.analysis}</p>
            </div>
          )}
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
          <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
            <Building2 size={16} className="text-sky-500" /> Şirket Profili & Sektör Duyarlı Temel Çarpanlar
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{profile.description}</p>
          <div className="space-y-1.5">
            {ratios.map(r => (
              <div key={r.name} className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
                <div>
                  <span className="font-bold text-slate-800 dark:text-slate-100">{r.name}</span>
                  <span className="block text-[10px] text-slate-500">{r.desc}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0 font-mono">
                  <strong className="text-slate-900 dark:text-white">{r.value}</strong>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                    r.tone === 'positive'
                      ? 'bg-emerald-500/15 text-emerald-500'
                      : r.tone === 'negative'
                      ? 'bg-amber-500/15 text-amber-500'
                      : 'bg-slate-500/15 text-slate-400'
                  }`}>
                    {r.status}
                  </span>
                </div>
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

import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Bot, Eye, Sparkles, TrendingDown, TrendingUp } from 'lucide-react';
import type { AgentId, MarketPriceItem } from '../../types';
import { buildHistoricalCandles, COMMODITIES_CATALOG, computeTechnicalSummary, type CandleBar } from '../../data/kocfinCatalog';
import { fetchLiveCandles, getCachedCandles } from '../../services/liveMarketService';
import { LightweightChartBox } from './LightweightChartBox';

interface CommoditiesViewProps {
  selectedId: string | null;
  prices: Record<string, MarketPriceItem>;
  heldSymbols: Set<string>;
  isDarkTheme: boolean;
  onSelectCommodity: (id: string | null) => void;
  onWatchAgents: (agentId: AgentId) => void;
  onRunAnalysis: (agentId: string, symbol?: string, prompt?: string, isHeld?: boolean) => Promise<any>;
}

export const CommoditiesView: React.FC<CommoditiesViewProps> = ({
  selectedId,
  prices,
  heldSymbols,
  isDarkTheme,
  onSelectCommodity,
  onWatchAgents,
  onRunAnalysis,
}) => {
  const [aiLoading, setAiLoading] = useState(false);
  const [aiReport, setAiReport] = useState<string | null>(null);
  const [liveCandles, setLiveCandles] = useState<CandleBar[] | null>(() =>
    selectedId ? getCachedCandles(selectedId, '3M') : null
  );

  const selected = selectedId ? COMMODITIES_CATALOG.find(c => c.id === selectedId) || COMMODITIES_CATALOG[0] : null;
  const liveSelected = selected ? prices[selected.id] : undefined;
  const currentPrice = selected ? (liveSelected?.price ?? selected.price) : 0;
  const isHeld = selected ? heldSymbols.has(selected.id.toUpperCase()) : false;

  // Always compute canonical KocFin score from live 3M Yahoo OHLC candles (identical to Autonomous Scan!)
  useEffect(() => {
    if (!selected) {
      setLiveCandles(null);
      return;
    }
    let cancelled = false;
    const cached = getCachedCandles(selected.id, '3M');
    setLiveCandles(cached);
    fetchLiveCandles(selected.id, '3M')
      .then((bars) => {
        if (!cancelled && bars && bars.length >= 15) setLiveCandles(bars);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [selected]);

  const tech = useMemo(() => {
    if (!selected) return null;
    const bars = liveCandles && liveCandles.length >= 15 ? liveCandles : buildHistoricalCandles(selected.id, currentPrice, 90);
    return computeTechnicalSummary(bars, isHeld);
  }, [selected, currentPrice, liveCandles, isHeld]);

  if (selected && tech) {
    const chg = liveSelected?.change_pct ?? selected.changePct;
    const cur = selected.currency === 'USD' ? '$' : '₺';
    return (
      <div className="max-w-6xl mx-auto space-y-5">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="flex items-start gap-3">
            <button
              onClick={() => { setAiReport(null); setLiveCandles(null); onSelectCommodity(null); }}
              className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-amber-500"
            >
              <ArrowLeft size={16} />
            </button>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">{selected.id}</h2>
                <span className="px-2 py-0.5 rounded-lg text-[10px] font-mono bg-amber-500/15 text-amber-500 border border-amber-500/30">
                  {selected.category} • {selected.symbol}
                </span>
                <span className="px-2 py-0.5 rounded-lg text-[11px] font-mono font-bold bg-sky-500/15 text-sky-500 border border-sky-500/30">
                  Skor: {tech.score}/100 • {tech.signal}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{selected.name}</p>
            </div>
          </div>

          <div className="text-right font-mono">
            <div className="text-2xl font-extrabold text-slate-900 dark:text-white">
              {cur}{currentPrice.toLocaleString('tr-TR', { maximumFractionDigits: 2 })} <span className="text-xs text-slate-400">{selected.unit}</span>
            </div>
            <div className={`text-xs font-bold ${chg >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
              {chg >= 0 ? '+' : ''}%{chg.toFixed(2)}
            </div>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <LightweightChartBox
            symbol={selected.id}
            currentPrice={currentPrice}
            isDarkTheme={isDarkTheme}
            height={290}
          />
        </div>

        {/* Commodity Technical Indicators Summary */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {tech.indicators.slice(0, 4).map(ind => (
            <div key={ind.name} className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-bold text-slate-500">{ind.name}</span>
                <span className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold ${
                  ind.tone === 'buy' ? 'bg-emerald-500/15 text-emerald-500' : ind.tone === 'sell' ? 'bg-rose-500/15 text-rose-500' : 'bg-amber-500/15 text-amber-500'
                }`}>{ind.badge}</span>
              </div>
              <div className="font-mono font-extrabold text-sm text-slate-900 dark:text-white">{ind.value}</div>
              <div className="text-[10px] text-slate-400">{ind.detail}</div>
            </div>
          ))}
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
              <Bot size={16} className="text-amber-500" /> Demir (Emtia Analisti) Yorumu
            </h3>
            <button onClick={() => onWatchAgents('demir')} className="text-xs text-sky-500 hover:underline flex items-center gap-1">
              <Eye size={13} /> Demir'i İzle
            </button>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">{selected.description}</p>
          <button
            onClick={async () => {
              setAiLoading(true);
              try {
                const holdNote = isHeld
                  ? 'Bu emtia portföyümüzde mevcut.'
                  : 'Bu emtia portföyümüzde bulunmuyor (kesinlikle SAT sinyali verme, AL veya BEKLE belirt).';
                const res = await onRunAnalysis(
                  'demir',
                  selected.id,
                  `${selected.name} (${cur}${currentPrice}) için RSI=${tech.rsi14}, Skor=${tech.score}/100. ${holdNote} Tamamen Türkçe emtia ve hedge değerlendirmesi yap.`,
                  isHeld
                );
                setAiReport(res?.analysis || 'Emtia analizi tamamlandı.');
              } finally {
                setAiLoading(false);
              }
            }}
            disabled={aiLoading}
            className="px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs flex items-center gap-2"
          >
            <Sparkles size={14} /> {aiLoading ? 'Demir Türkçe Analiz Hazırlıyor...' : `${selected.id} İçin Canlı AI Analiz İste`}
          </button>
          {aiReport && <p className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs leading-relaxed whitespace-pre-line">{aiReport}</p>}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-4">
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">Emtialar & Değerli Madenler</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          COMEX / ICE / NYMEX vadeli sözleşmeleri ve USD/TRY kur takası bazlı TL Gram fiyatları
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {COMMODITIES_CATALOG.map(c => {
          const live = prices[c.id];
          const p = live?.price ?? c.price;
          const chg = live?.change_pct ?? c.changePct;
          const up = chg >= 0;
          const cur = c.currency === 'USD' ? '$' : '₺';
          return (
            <button
              key={c.id}
              onClick={() => onSelectCommodity(c.id)}
              className="text-left p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-amber-500/60 transition space-y-2.5"
            >
              <div className="flex items-start justify-between">
                <div>
                  <span className="font-extrabold text-sm text-slate-900 dark:text-white">{c.id}</span>
                  <div className="text-[11px] text-slate-500">{c.name}</div>
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/15 text-amber-500">{c.category}</span>
              </div>
              <div className="flex items-baseline justify-between font-mono">
                <span className="text-xl font-bold text-slate-900 dark:text-white">
                  {cur}{p.toLocaleString('tr-TR', { maximumFractionDigits: 2 })}
                </span>
                <span className={`text-xs font-bold flex items-center gap-1 ${up ? 'text-emerald-500' : 'text-rose-500'}`}>
                  {up ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
                  {up ? '+' : ''}%{chg.toFixed(2)}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

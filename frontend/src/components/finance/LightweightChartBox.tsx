import React, { useEffect, useRef, useState } from 'react';
import { ColorType, createChart } from 'lightweight-charts';
import { buildHistoricalCandles, type CandleBar } from '../../data/kocfinCatalog';
import { fetchLiveCandles } from '../../services/liveMarketService';

interface LightweightChartBoxProps {
  symbol: string;
  currentPrice: number;
  isDarkTheme: boolean;
  mode?: 'candle' | 'area';
  height?: number;
}

const RANGES = [
  { id: '1M', label: '1 Ay', days: 30 },
  { id: '3M', label: '3 Ay', days: 90 },
  { id: '6M', label: '6 Ay', days: 180 },
  { id: '1Y', label: '1 Yıl', days: 320 },
];

export const LightweightChartBox: React.FC<LightweightChartBoxProps> = ({
  symbol,
  currentPrice,
  isDarkTheme,
  mode = 'candle',
  height = 280,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [rangeId, setRangeId] = useState<'1M' | '3M' | '6M' | '1Y'>('3M');
  const [liveBars, setLiveBars] = useState<CandleBar[] | null>(null);
  const [isLiveSource, setIsLiveSource] = useState(false);

  // Fetch real Yahoo Finance OHLC candles when symbol/range changes
  useEffect(() => {
    let cancelled = false;
    setIsLiveSource(false);
    setLiveBars(null);

    fetchLiveCandles(symbol, rangeId)
      .then((bars) => {
        if (cancelled) return;
        if (bars && bars.length >= 5) {
          setLiveBars(bars);
          setIsLiveSource(true);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [symbol, rangeId]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const days = RANGES.find(r => r.id === rangeId)?.days || 90;
    const candles = liveBars && liveBars.length >= 5 ? liveBars : buildHistoricalCandles(symbol, currentPrice, days);

    const chart = createChart(el, {
      width: el.clientWidth || 600,
      height,
      layout: {
        background: { type: ColorType.Solid, color: isDarkTheme ? '#090d16' : '#ffffff' },
        textColor: isDarkTheme ? '#94a3b8' : '#334155',
      },
      grid: {
        vertLines: { color: isDarkTheme ? 'rgba(148,163,184,0.08)' : 'rgba(15,23,42,0.06)' },
        horzLines: { color: isDarkTheme ? 'rgba(148,163,184,0.08)' : 'rgba(15,23,42,0.06)' },
      },
      rightPriceScale: {
        borderColor: isDarkTheme ? '#1e293b' : '#cbd5e1',
      },
      timeScale: {
        borderColor: isDarkTheme ? '#1e293b' : '#cbd5e1',
      },
    });

    if (mode === 'area') {
      const areaSeries = chart.addAreaSeries({
        lineColor: '#10b981',
        topColor: 'rgba(16, 185, 129, 0.35)',
        bottomColor: 'rgba(16, 185, 129, 0.02)',
        lineWidth: 2,
      });
      areaSeries.setData(candles.map(c => ({ time: c.time, value: c.close })));
    } else {
      const candleSeries = chart.addCandlestickSeries({
        upColor: '#10b981',
        downColor: '#ef4444',
        borderVisible: false,
        wickUpColor: '#10b981',
        wickDownColor: '#ef4444',
      });
      candleSeries.setData(candles);

      // EMA-20 trend overlay
      const k = 2 / 21;
      let emaVal = candles[0]?.close || currentPrice;
      const emaData = candles.map(c => {
        emaVal = c.close * k + emaVal * (1 - k);
        return { time: c.time, value: Number(emaVal.toFixed(currentPrice < 10 ? 4 : 2)) };
      });
      const emaLine = chart.addLineSeries({
        color: '#38bdf8',
        lineWidth: 1,
        priceLineVisible: false,
      });
      emaLine.setData(emaData);
    }

    chart.timeScale().fitContent();

    const ro = new ResizeObserver(() => {
      if (el.clientWidth > 0) {
        chart.applyOptions({ width: el.clientWidth });
      }
    });
    ro.observe(el);

    return () => {
      ro.disconnect();
      chart.remove();
    };
  }, [symbol, currentPrice, isDarkTheme, mode, rangeId, height, liveBars]);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
            TradingView Lightweight Charts • {mode === 'area' ? 'Alan Grafiği' : 'Mum + EMA20'}
          </span>
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border ${
            isLiveSource
              ? 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30'
              : 'bg-slate-500/10 text-slate-400 border-slate-500/20'
          }`}>
            {isLiveSource ? '● Canlı Yahoo OHLC' : '○ Yerel Seri'}
          </span>
        </div>
        <div className="flex items-center gap-1">
          {RANGES.map(r => (
            <button
              key={r.id}
              onClick={() => setRangeId(r.id as any)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold transition ${
                rangeId === r.id
                  ? 'bg-sky-600 text-white'
                  : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-700'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>
      <div
        ref={containerRef}
        className="w-full rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800"
        style={{ height }}
      />
    </div>
  );
};

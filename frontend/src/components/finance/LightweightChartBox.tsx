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
  onCandlesLoaded?: (candles: CandleBar[]) => void;
}

const RANGES = [
  { id: '1M', label: '1 Ay', days: 30 },
  { id: '3M', label: '3 Ay', days: 90 },
  { id: '6M', label: '6 Ay', days: 180 },
  { id: '1Y', label: '1 Yıl', days: 320 },
];

const TEFAS_SET = new Set(['GTL', 'PPZ', 'TI1', 'TTE', 'AFT', 'IIH', 'TI3', 'MAC']);

export const LightweightChartBox: React.FC<LightweightChartBoxProps> = ({
  symbol,
  currentPrice,
  isDarkTheme,
  mode = 'candle',
  height = 290,
  onCandlesLoaded,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [rangeId, setRangeId] = useState<'1M' | '3M' | '6M' | '1Y'>('3M');
  const [liveBars, setLiveBars] = useState<CandleBar[] | null>(null);
  const [isLiveSource, setIsLiveSource] = useState(false);

  // Toggleable chart indicator overlays (restored from kocfin-eski!)
  const [showEma20, setShowEma20] = useState(true);
  const [showEma50, setShowEma50] = useState(true);
  const [showBollinger, setShowBollinger] = useState(false);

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
          onCandlesLoaded?.(bars);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [symbol, rangeId, onCandlesLoaded]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const days = RANGES.find(r => r.id === rangeId)?.days || 90;
    const candles = liveBars && liveBars.length >= 5 ? liveBars : buildHistoricalCandles(symbol, currentPrice, days);
    const dec = currentPrice < 10 ? 4 : 2;
    const round = (n: number) => Number(n.toFixed(dec));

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

      const calcEmaSeries = (period: number) => {
        const k = 2 / (period + 1);
        let e = candles[0]?.close || currentPrice;
        return candles.map(c => {
          e = c.close * k + e * (1 - k);
          return { time: c.time, value: round(e) };
        });
      };

      if (showEma20) {
        const ema20Line = chart.addLineSeries({
          color: '#38bdf8',
          lineWidth: 1,
          priceLineVisible: false,
        });
        ema20Line.setData(calcEmaSeries(20));
      }

      if (showEma50) {
        const ema50Line = chart.addLineSeries({
          color: '#f59e0b',
          lineWidth: 2,
          priceLineVisible: false,
        });
        ema50Line.setData(calcEmaSeries(50));
      }

      if (showBollinger && candles.length >= 20) {
        const upperData: Array<{ time: string; value: number }> = [];
        const lowerData: Array<{ time: string; value: number }> = [];
        for (let i = 19; i < candles.length; i++) {
          const slice = candles.slice(i - 19, i + 1).map(x => x.close);
          const mean = slice.reduce((a, b) => a + b, 0) / 20;
          const std = Math.sqrt(slice.reduce((a, b) => a + (b - mean) ** 2, 0) / 20);
          upperData.push({ time: candles[i].time, value: round(mean + 2 * std) });
          lowerData.push({ time: candles[i].time, value: round(Math.max(0.0001, mean - 2 * std)) });
        }
        const bbUp = chart.addLineSeries({ color: 'rgba(168, 85, 247, 0.75)', lineWidth: 1, priceLineVisible: false });
        const bbLo = chart.addLineSeries({ color: 'rgba(168, 85, 247, 0.75)', lineWidth: 1, priceLineVisible: false });
        bbUp.setData(upperData);
        bbLo.setData(lowerData);
      }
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
  }, [symbol, currentPrice, isDarkTheme, mode, rangeId, height, liveBars, showEma20, showEma50, showBollinger]);

  const isTefas = TEFAS_SET.has(symbol.toUpperCase());

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border ${
            isLiveSource
              ? 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30'
              : 'bg-slate-500/10 text-slate-400 border-slate-500/20'
          }`}>
            {isLiveSource ? (isTefas ? '● Canlı TEFAS NAV' : '● Canlı Yahoo OHLC') : '○ Yerel Seri'}
          </span>

          {mode === 'candle' && (
            <>
              <button
                onClick={() => setShowEma20(v => !v)}
                className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-bold border transition ${
                  showEma20 ? 'bg-sky-500/15 text-sky-400 border-sky-500/40' : 'bg-slate-200 dark:bg-slate-800 text-slate-500 border-transparent'
                }`}
              >
                EMA20
              </button>
              <button
                onClick={() => setShowEma50(v => !v)}
                className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-bold border transition ${
                  showEma50 ? 'bg-amber-500/15 text-amber-400 border-amber-500/40' : 'bg-slate-200 dark:bg-slate-800 text-slate-500 border-transparent'
                }`}
              >
                EMA50
              </button>
              <button
                onClick={() => setShowBollinger(v => !v)}
                className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-bold border transition ${
                  showBollinger ? 'bg-purple-500/15 text-purple-400 border-purple-500/40' : 'bg-slate-200 dark:bg-slate-800 text-slate-500 border-transparent'
                }`}
              >
                Bollinger (20,2σ)
              </button>
            </>
          )}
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

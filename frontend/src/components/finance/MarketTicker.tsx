import React, { useState } from 'react';
import { Clock, Pause, Play, RefreshCw, TrendingDown, TrendingUp } from 'lucide-react';
import type { MarketPriceItem } from '../../types';
import { STOCK_CATALOG } from '../../data/kocfinCatalog';

interface MarketTickerProps {
  prices: Record<string, MarketPriceItem>;
  isLivePrices?: boolean;
  lastPricesSync?: string | null;
  onRefreshPrices?: () => void;
  onOpenStock: (symbol: string) => void;
  onOpenCommodity?: (id: string) => void;
}

export const MarketTicker: React.FC<MarketTickerProps> = ({
  prices,
  isLivePrices,
  lastPricesSync,
  onRefreshPrices,
  onOpenStock,
  onOpenCommodity,
}) => {
  const [paused, setPaused] = useState(false);

  const bistItems = STOCK_CATALOG.filter(s => s.market === 'BIST').map(s => {
    const live = prices[s.symbol];
    return {
      symbol: s.symbol,
      price: live?.price ?? s.basePrice,
      change: live?.change_pct ?? s.changePct,
      currency: '₺',
    };
  });

  const nasdaqItems = STOCK_CATALOG.filter(s => s.market === 'NASDAQ').map(s => {
    const live = prices[s.symbol];
    return {
      symbol: s.symbol,
      price: live?.price ?? s.basePrice,
      change: live?.change_pct ?? s.changePct,
      currency: '$',
    };
  });

  const renderItem = (
    it: { symbol: string; price: number; change: number; currency: string },
    key: string,
    isCommodity = false
  ) => {
    const up = it.change >= 0;
    return (
      <button
        key={key}
        onClick={() => (isCommodity ? onOpenCommodity?.(it.symbol) : onOpenStock(it.symbol))}
        className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-800 text-[11px] font-mono transition shrink-0 mx-1"
      >
        <span className="font-bold text-slate-900 dark:text-white">{it.symbol}</span>
        <span className="text-slate-600 dark:text-slate-300">
          {it.currency}
          {it.price.toLocaleString('tr-TR', { maximumFractionDigits: 2 })}
        </span>
        <span className={`flex items-center gap-0.5 font-bold ${up ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
          {up ? <TrendingUp size={10} /> : <TrendingDown size={10} />}
          {up ? '+' : ''}
          {it.change.toFixed(2)}%
        </span>
      </button>
    );
  };

  const renderMarqueeStrip = (
    label: string,
    color: string,
    items: typeof bistItems,
    opts: { delayTag?: string; showControls?: boolean; slow?: boolean; isCommodity?: boolean }
  ) => (
    <div className="flex items-center gap-2 px-2.5 sm:px-3 py-1 border-b border-slate-200/70 dark:border-slate-800/80 overflow-hidden">
      {/* Left Fixed Badge */}
      <div className="flex items-center gap-1.5 shrink-0 z-10 bg-white dark:bg-slate-950 pr-1">
        <span className={`text-[9px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded ${color}`}>
          {label}
        </span>
        {opts.delayTag && (
          <span
            title="Borsa İstanbul (Yahoo Finance) verileri yasal olarak 15 dakika gecikmelidir."
            className="hidden sm:inline-flex items-center gap-0.5 text-[9px] font-mono font-semibold px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30"
          >
            <Clock size={9} /> {opts.delayTag}
          </span>
        )}
      </div>

      {/* Seamless Infinite Scrolling Marquee Track */}
      <div className={`flex-1 overflow-hidden min-w-0 kocfin-ticker-wrap ${paused ? 'kocfin-ticker-paused' : ''}`}>
        <div className={opts.slow ? 'kocfin-ticker-track-slow' : 'kocfin-ticker-track'}>
          <div className="flex items-center shrink-0">
            {items.map((it, idx) => renderItem(it, `a-${it.symbol}-${idx}`, opts.isCommodity))}
          </div>
          <div className="flex items-center shrink-0" aria-hidden="true">
            {items.map((it, idx) => renderItem(it, `b-${it.symbol}-${idx}`, opts.isCommodity))}
          </div>
        </div>
      </div>

      {/* Right Fixed Controls (Pause/Play + Live Sync) */}
      {opts.showControls && (
        <div className="flex items-center gap-1 shrink-0 z-10 bg-white dark:bg-slate-950 pl-1">
          <button
            onClick={() => setPaused(p => !p)}
            title={paused ? 'Kayan bandı devam ettir' : 'Kayan bandı duraklat'}
            className="p-1 rounded-md bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300"
          >
            {paused ? <Play size={10} /> : <Pause size={10} />}
          </button>
          {onRefreshPrices && (
            <button
              onClick={onRefreshPrices}
              title="Canlı piyasa fiyatlarını şimdi yenile"
              className={`flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-mono border transition ${
                isLivePrices
                  ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20'
                  : 'bg-slate-100 dark:bg-slate-900 text-slate-500 border-slate-200 dark:border-slate-800 hover:border-sky-500'
              }`}
            >
              <RefreshCw size={10} />
              <span className="hidden sm:inline">{isLivePrices ? `Canlı ${lastPricesSync || ''}` : 'Yenile'}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );

  return (
    <div className="w-full bg-white/95 dark:bg-slate-950/95">
      {renderMarqueeStrip(
        'BİST',
        'bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30',
        bistItems,
        { delayTag: '15 dk gecikmeli', showControls: true, slow: false }
      )}
      {renderMarqueeStrip(
        'NASDAQ',
        'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border border-indigo-500/30',
        nasdaqItems,
        { showControls: false, slow: true }
      )}
    </div>
  );
};

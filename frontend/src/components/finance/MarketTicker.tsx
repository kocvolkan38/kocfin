import React from 'react';
import { RefreshCw, TrendingDown, TrendingUp } from 'lucide-react';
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

  const renderStrip = (label: string, color: string, items: typeof bistItems, showLiveBadge = false, isCommodity = false) => (
    <div className="flex items-center gap-2 px-3 py-1 border-b border-slate-200/70 dark:border-slate-800/80 overflow-x-auto no-scrollbar">
      <span className={`text-[9px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded shrink-0 ${color}`}>
        {label}
      </span>
      <div className="flex items-center gap-2 min-w-max">
        {items.map(it => {
          const up = it.change >= 0;
          return (
            <button
              key={it.symbol}
              onClick={() => (isCommodity ? onOpenCommodity?.(it.symbol) : onOpenStock(it.symbol))}
              className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-800 text-[11px] font-mono transition shrink-0"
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
        })}
      </div>
      {showLiveBadge && onRefreshPrices && (
        <button
          onClick={onRefreshPrices}
          title="Canlı piyasa fiyatlarını şimdi yenile"
          className={`ml-auto shrink-0 flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-mono border transition ${
            isLivePrices
              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20'
              : 'bg-slate-100 dark:bg-slate-900 text-slate-500 border-slate-200 dark:border-slate-800 hover:border-sky-500'
          }`}
        >
          <RefreshCw size={10} />
          <span>{isLivePrices ? `Canlı ${lastPricesSync || ''}` : 'Fiyat Yenile'}</span>
        </button>
      )}
    </div>
  );

  return (
    <div className="w-full bg-white/95 dark:bg-slate-950/95">
      {renderStrip('BİST', 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30', bistItems, true)}
      {renderStrip('NASDAQ', 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border border-indigo-500/30', nasdaqItems, false)}
    </div>
  );
};

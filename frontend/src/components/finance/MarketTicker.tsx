import React from 'react';
import { TrendingDown, TrendingUp } from 'lucide-react';
import type { MarketPriceItem } from '../../types';

interface MarketTickerProps {
  prices: Record<string, MarketPriceItem>;
  onSelectSymbol?: (item: MarketPriceItem) => void;
}

export const MarketTicker: React.FC<MarketTickerProps> = ({ prices, onSelectSymbol }) => {
  const list = Object.values(prices).filter(p => p.market !== 'FX');
  if (list.length === 0) return null;

  return (
    <div className="w-full bg-slate-950/95 border-b border-slate-800/80 overflow-x-auto no-scrollbar">
      <div className="flex items-center gap-2 px-3 py-1.5 min-w-max">
        {list.map((item) => {
          const isUp = item.change_pct >= 0;
          const cur = item.currency === 'USD' ? '$' : '₺';
          return (
            <button
              key={item.symbol}
              onClick={() => onSelectSymbol?.(item)}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900/90 hover:bg-slate-800 border border-slate-800 text-[11px] font-mono transition shrink-0"
            >
              <span className="text-[9px] px-1 py-0.5 rounded bg-slate-800 text-slate-400 font-bold">
                {item.market}
              </span>
              <span className="font-bold text-white">{item.symbol}</span>
              <span className="text-slate-200">
                {cur}
                {item.price.toLocaleString('tr-TR', { maximumFractionDigits: item.price < 10 ? 4 : 2 })}
              </span>
              <span className={`flex items-center gap-0.5 font-bold ${isUp ? 'text-emerald-400' : 'text-rose-400'}`}>
                {isUp ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
                {isUp ? '+' : ''}
                {item.change_pct.toFixed(2)}%
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

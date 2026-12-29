import React, { useState } from 'react';
import { ArrowUpRight, Bot, CheckCircle2, Eye, Info, Lock, RefreshCw, RotateCcw, ShieldCheck, Sparkles } from 'lucide-react';
import type { AgentId, PortfolioData } from '../../types';
import type { PortfolioTx } from '../../data/kocfinCatalog';

export interface AutonomousScanReport {
  timestamp: string;
  scannedCount: number;
  mode: 'live' | 'algorithmic';
  volkanSummary: string;
  executedActions: Array<{
    action: 'ALIM' | 'SATIM' | 'KORU';
    symbol: string;
    name: string;
    market: string;
    amountTL?: number;
    score: number;
    reason: string;
  }>;
  topOpportunities: Array<{
    symbol: string;
    market: string;
    score: number;
    signal: string;
  }>;
}

interface ModelPortfolioViewProps {
  portfolio: PortfolioData | null;
  transactions: PortfolioTx[];
  lastScanReport: AutonomousScanReport | null;
  onWatchAgents: (agentId?: AgentId) => void;
  onOpenStock: (symbol: string) => void;
  onOpenFund: (code: string) => void;
  onTriggerAutonomousScan: () => Promise<AutonomousScanReport>;
  onResetPortfolio: (initialCapital?: number) => Promise<void>;
}

export const ModelPortfolioView: React.FC<ModelPortfolioViewProps> = ({
  portfolio,
  transactions,
  lastScanReport,
  onWatchAgents,
  onOpenStock,
  onOpenFund,
  onTriggerAutonomousScan,
  onResetPortfolio,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetCapitalInput, setResetCapitalInput] = useState('100000');
  const [resetting, setResetting] = useState(false);
  const [scanning, setScanning] = useState(false);

  if (!portfolio) return null;

  const handleConfirmReset = async () => {
    const num = Number(resetCapitalInput.replace(/[^0-9]/g, '')) || 100000;
    setResetting(true);
    try {
      await onResetPortfolio(Math.max(1000, num));
      setConfirmReset(false);
    } finally {
      setResetting(false);
    }
  };

  const handleRunScan = async () => {
    if (scanning) return;
    setScanning(true);
    try {
      await onTriggerAutonomousScan();
    } finally {
      setScanning(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      {/* Top Hero */}
      <div className="p-5 rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900 to-sky-950 border border-slate-800 text-white space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[11px] font-mono flex items-center gap-1.5">
                <Bot size={13} /> KocFin Otonom Model Portföy (6 AI Ajan Yönetimi)
              </span>
              <span className="px-2 py-0.5 rounded-full bg-indigo-500/20 border border-indigo-500/40 text-indigo-300 text-[10px] font-mono flex items-center gap-1">
                <ShieldCheck size={12} /> GTL Sıfır-Nakit Kalkanı
              </span>
              <span className="px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 text-[10px] font-mono flex items-center gap-1">
                <Lock size={11} /> 24s Anti-Churn • Max %18 Emtia
              </span>
            </div>

            <div className="flex items-baseline gap-3 flex-wrap">
              <span className="text-3xl font-extrabold font-mono">₺{portfolio.total_value.toLocaleString('tr-TR')}</span>
              <span className={`font-mono text-sm font-bold flex items-center ${portfolio.daily_pnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                <ArrowUpRight size={15} /> {portfolio.daily_pnl >= 0 ? '+' : ''}%{portfolio.daily_pnl}
              </span>
              <span className="text-xs font-mono text-slate-400">
                Başlangıç: ₺{(portfolio.initial_capital || 100000).toLocaleString('tr-TR')} • Beta: β {(portfolio.portfolio_beta ?? 1.08).toFixed(2)}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={handleRunScan}
              disabled={scanning}
              className="px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-60 text-white font-bold text-xs flex items-center gap-1.5 transition shadow-lg shadow-sky-900/30"
            >
              <RefreshCw size={14} className={scanning ? 'animate-spin' : ''} />
              {scanning ? 'Ajanlar Piyasaları Tarıyor...' : 'Otonom Tarama Başlat'}
            </button>
            <button
              onClick={() => onWatchAgents('volkan')}
              className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs flex items-center gap-1.5 transition"
            >
              <Eye size={15} /> Ajanları Ofiste İzle
            </button>
            <button
              onClick={() => setConfirmReset(v => !v)}
              className="px-3.5 py-2.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-200 font-bold text-xs flex items-center gap-1.5 transition"
            >
              <RotateCcw size={14} /> Portföyü Sıfırla
            </button>
          </div>
        </div>

        {/* Clear explanation of what Otonom Tarama does */}
        <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 text-[11px] text-slate-300 flex items-start gap-2">
          <Info size={14} className="text-sky-400 shrink-0 mt-0.5" />
          <span>
            <strong className="text-sky-300">Otonom Tarama Ne İşe Yarar?</strong> BIST, NASDAQ, Emtia ve TEFAS piyasalarını teknik indikatör skorlarıyla tarar; GTL nakit kalkanında boşta sermaye varsa en güçlü <strong>AL</strong> fırsatlarını portföye ekler, yalnızca <strong>portföyünüzde bulunan</strong> zayıflayan varlıklar için satış/dengeleme önerir ve Volkan'ın Türkçe makro raporunu oluşturur.
          </span>
        </div>

        {confirmReset && (
          <div className="p-3.5 rounded-xl bg-rose-950/60 border border-rose-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1 text-xs">
              <div className="font-bold text-rose-200">Portföy Sıfırlama Onayı</div>
              <p className="text-rose-200/80 text-[11px]">
                Tüm açık pozisyonlar kapatılacak ve belirlediğiniz başlangıç sermayesi %100 GTL Nakit Kalkanına aktarılacak.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0 flex-wrap">
              <div className="flex items-center gap-1 bg-slate-950/80 border border-rose-500/30 rounded-lg px-2.5 py-1.5">
                <span className="text-xs font-mono text-slate-400">₺</span>
                <input
                  type="number"
                  min={1000}
                  step={10000}
                  value={resetCapitalInput}
                  onChange={(e) => setResetCapitalInput(e.target.value)}
                  className="w-24 bg-transparent text-xs font-mono font-bold text-white focus:outline-none"
                />
              </div>
              <button
                onClick={handleConfirmReset}
                disabled={resetting}
                className="px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition disabled:opacity-60"
              >
                {resetting ? 'Sıfırlanıyor...' : 'Evet, Sıfırla'}
              </button>
              <button
                onClick={() => setConfirmReset(false)}
                className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition"
              >
                Vazgeç
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Live Autonomous Scan Result Report */}
      {lastScanReport && (
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border-2 border-sky-500/40 shadow-sm space-y-3.5">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <Sparkles size={17} className="text-sky-500" />
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                Son Otonom Tarama Raporu ({lastScanReport.scannedCount} Enstrüman Tarandı)
              </h3>
            </div>
            <div className="flex items-center gap-2 text-[11px] font-mono">
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500 border border-emerald-500/30 font-bold">
                {lastScanReport.mode === 'live' ? 'NVIDIA NIM Canlı' : 'KocFin Algoritmik Tarama'}
              </span>
              <span className="text-slate-400">{lastScanReport.timestamp}</span>
            </div>
          </div>

          <p className="p-3 rounded-xl bg-sky-500/10 border border-sky-500/25 text-xs text-slate-800 dark:text-slate-100 leading-relaxed whitespace-pre-line">
            <strong className="text-sky-600 dark:text-sky-400">Volkan'ın Makro Özeti: </strong>
            {lastScanReport.volkanSummary}
          </p>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <div className="text-[11px] font-bold uppercase text-slate-500">Uygulanan Portföy Aksiyonları</div>
              {lastScanReport.executedActions.map((act, idx) => (
                <div key={idx} className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-start justify-between gap-2 text-xs">
                  <div className="flex items-start gap-2">
                    <span className={`px-2 py-0.5 rounded font-mono font-bold text-[10px] shrink-0 ${
                      act.action === 'ALIM'
                        ? 'bg-emerald-500/15 text-emerald-500'
                        : act.action === 'SATIM'
                        ? 'bg-rose-500/15 text-rose-500'
                        : 'bg-sky-500/15 text-sky-400'
                    }`}>
                      {act.action}
                    </span>
                    <div>
                      <div className="font-bold text-slate-900 dark:text-white">
                        {act.symbol} <span className="font-normal text-slate-400">({act.market} • Skor {act.score})</span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">{act.reason}</p>
                    </div>
                  </div>
                  {act.amountTL && (
                    <span className="font-mono font-bold text-slate-900 dark:text-white shrink-0">
                      ₺{act.amountTL.toLocaleString('tr-TR')}
                    </span>
                  )}
                </div>
              ))}
            </div>

            <div className="space-y-1.5">
              <div className="text-[11px] font-bold uppercase text-slate-500">En Yüksek Skorlu Fırsatlar</div>
              <div className="grid grid-cols-2 gap-2">
                {lastScanReport.topOpportunities.map(op => (
                  <button
                    key={op.symbol}
                    onClick={() => onOpenStock(op.symbol)}
                    className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-emerald-500/50 text-left transition flex items-center justify-between gap-2"
                  >
                    <div>
                      <div className="font-bold text-xs text-sky-600 dark:text-sky-400">{op.symbol}</div>
                      <div className="text-[10px] text-slate-400">{op.market}</div>
                    </div>
                    <div className="text-right font-mono">
                      <div className="text-xs font-extrabold text-emerald-500">{op.score}/100</div>
                      <div className="text-[9px] text-emerald-400 flex items-center justify-end gap-0.5">
                        <CheckCircle2 size={9} /> {op.signal}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Allocation Bars */}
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
            <div className="flex justify-between text-[11px] text-slate-500">
              <span>Sorumlu: <strong className="text-sky-500">{al.agent}</strong></span>
              <span className="font-mono text-emerald-500 font-bold">{al.pnl >= 0 ? '+' : ''}{al.pnl}%</span>
            </div>
          </div>
        ))}
      </div>

      {/* Holdings Table (Clickable rows -> Stock or Fund Detail!) */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between flex-wrap gap-2">
          <h3 className="font-bold text-sm text-slate-900 dark:text-white">Aktif Portföy Pozisyonları</h3>
          <button
            onClick={() => onOpenFund('GTL')}
            className="text-xs font-mono text-emerald-500 hover:underline"
          >
            GTL Hazine Kalkanı Rezervi: ₺{(portfolio.cash || 0).toLocaleString('tr-TR')} →
          </button>
        </div>
        {portfolio.top_holdings.length === 0 ? (
          <div className="p-8 text-center space-y-2">
            <div className="text-sm font-bold text-slate-800 dark:text-slate-200">Portföy %100 GTL Nakit Kalkanında</div>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              Tüm açık pozisyonlar sıfırlandı. Sermayeniz (₺{portfolio.total_value.toLocaleString('tr-TR')}) GTL Para Piyasası Fonunda korunuyor. Yeni pozisyonlar için Otonom Tarama başlatabilirsiniz.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-100 dark:bg-slate-950 text-slate-500 uppercase text-[10px]">
                <tr>
                  <th className="text-left px-4 py-2.5">Enstrüman</th>
                  <th className="text-left px-4 py-2.5">Piyasa</th>
                  <th className="text-right px-4 py-2.5">Ağırlık</th>
                  <th className="text-right px-4 py-2.5">Tutar (TL)</th>
                  <th className="text-right px-4 py-2.5">Getiri</th>
                  <th className="text-left px-4 py-2.5">Kural / Onay</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {portfolio.top_holdings.map(h => (
                  <tr
                    key={h.symbol}
                    onClick={() => (h.market === 'FON' ? onOpenFund(h.symbol) : onOpenStock(h.symbol))}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer transition"
                  >
                    <td className="px-4 py-3">
                      <div className="font-bold text-sky-600 dark:text-sky-400">{h.symbol}</div>
                      <div className="text-[11px] text-slate-500">{h.name}</div>
                    </td>
                    <td className="px-4 py-3 font-mono font-semibold">{h.market}</td>
                    <td className="px-4 py-3 text-right font-mono font-bold">%{h.weight}</td>
                    <td className="px-4 py-3 text-right font-mono">₺{(h.amount || 0).toLocaleString('tr-TR')}</td>
                    <td className={`px-4 py-3 text-right font-mono font-bold ${h.return >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                      {h.return >= 0 ? '+' : ''}%{h.return}
                    </td>
                    <td className="px-4 py-3 text-[11px] text-slate-500 dark:text-slate-400">{h.lock_status || 'Aktif'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Transaction History */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800">
          <h3 className="font-bold text-sm text-slate-900 dark:text-white">AI Ajan İşlem Geçmişi & Karar Gerekçeleri</h3>
        </div>
        <div className="divide-y divide-slate-200 dark:divide-slate-800">
          {transactions.map(tx => (
            <div key={tx.id} className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div className="flex items-start gap-2.5">
                <span className={`px-2 py-0.5 rounded font-mono font-bold text-[10px] shrink-0 ${
                  tx.type === 'ALIM'
                    ? 'bg-emerald-500/15 text-emerald-500'
                    : tx.type === 'SATIM'
                    ? 'bg-rose-500/15 text-rose-500'
                    : 'bg-indigo-500/15 text-indigo-400'
                }`}>
                  {tx.type}
                </span>
                <div>
                  <div className="font-bold text-slate-900 dark:text-white">
                    {tx.code} <span className="font-normal text-slate-500">• {tx.agent}</span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">{tx.reason}</p>
                </div>
              </div>
              <div className="text-right font-mono shrink-0">
                <div className="font-bold text-slate-900 dark:text-white">₺{tx.amountTL.toLocaleString('tr-TR')}</div>
                <div className="text-[10px] text-slate-400">{tx.date}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

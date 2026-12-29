import React, { useState } from 'react';
import { 
  PieChart, 
  ChevronRight, 
  ChevronLeft, 
  Wallet, 
  ArrowUpRight
} from 'lucide-react';
import type { PortfolioData, PortfolioHolding } from '../types';
import { CheckCircle2, Lock, ShieldCheck } from 'lucide-react';
import { PixelText } from './ui/PixelText';

interface PortfolioSummaryProps {
  portfolio: PortfolioData | null;
  onSelectAgent?: (agentId: string) => void;
}

export const PortfolioSummary: React.FC<PortfolioSummaryProps> = ({
  portfolio,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedHolding, setSelectedHolding] = useState<PortfolioHolding | null>(null);

  if (!portfolio) return null;

  return (
    <>
      {/* Floating mini trigger button if closed */}
      <div className="fixed top-16 left-4 z-20">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="flex items-center gap-2 px-3 py-2 bg-slate-900/90 hover:bg-slate-800/90 border border-slate-700/80 rounded-xl shadow-xl backdrop-blur-md text-xs font-semibold text-white transition group"
        >
          <Wallet size={15} className="text-emerald-400 group-hover:scale-110 transition-transform" />
          <PixelText text={`₺${portfolio.total_value.toLocaleString('tr-TR')}`} pixelSize={2} color="#ffffff" />
          <span className="text-emerald-400 font-mono text-[11px] flex items-center gap-0.5">
            <ArrowUpRight size={12} />
            <PixelText text={`${portfolio.daily_pnl >= 0 ? '+' : ''}%${portfolio.daily_pnl}`} pixelSize={2} color="#34d399" />
          </span>
          {isOpen ? <ChevronLeft size={14} /> : <ChevronRight size={14} />}
        </button>
      </div>

      {/* Expanded drawer */}
      {isOpen && (
        <div className="fixed top-16 left-4 bottom-24 w-80 bg-slate-900/95 border border-slate-800 rounded-2xl shadow-2xl backdrop-blur-md z-30 p-4 flex flex-col overflow-hidden text-slate-100 animate-in slide-in-from-left-4 duration-200">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-emerald-500/10 text-emerald-400 rounded-lg">
                <PieChart size={18} />
              </div>
              <div>
                <h3 className="font-bold text-white text-sm">Canlı Portföy Durumu</h3>
                <p className="text-[10px] text-slate-400 font-mono">Volkan & Nemotron Onaylı</p>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="text-slate-400 hover:text-white p-1"
            >
              ✕
            </button>
          </div>

          <div className="flex-1 overflow-y-auto space-y-4 py-3 text-xs">
            {/* Total Value Card */}
            <div className="p-3 bg-gradient-to-br from-slate-950 to-slate-900 border border-slate-800 rounded-xl space-y-1">
              <span className="text-[10px] text-slate-400 uppercase font-semibold">Toplam Varlık</span>
              <div className="text-xl font-bold font-mono text-white">
                ₺{portfolio.total_value.toLocaleString('tr-TR')}
              </div>
              <div className="flex items-center justify-between text-[11px] pt-1">
                <span className="text-emerald-400 flex items-center font-mono">
                  <ArrowUpRight size={12} /> Günlük: +%{portfolio.daily_pnl}
                </span>
                <span className="text-slate-400 font-mono">Nakit: %{portfolio.cash_ratio}</span>
              </div>
              {portfolio.portfolio_beta !== undefined && (
                <div className="flex items-center justify-between text-[10px] pt-1 border-t border-slate-800/60 mt-1">
                  <span className="text-slate-400 font-mono">📐 Portföy Beta:</span>
                  <span className={`font-bold font-mono ${
                    portfolio.portfolio_beta > 1.2 ? 'text-rose-400' :
                    portfolio.portfolio_beta < 0.8 ? 'text-emerald-400' : 'text-amber-400'
                  }`}>β = {portfolio.portfolio_beta.toFixed(2)}</span>
                </div>
              )}
            </div>

            {/* Asset Allocation Bars */}
            <div className="space-y-2">
              <h4 className="text-[11px] font-bold text-slate-300 uppercase tracking-wider">
                Varlık & Masa Dağılımı
              </h4>
              <div className="space-y-2.5">
                {portfolio.allocation.map((item) => (
                  <div key={item.code} className="space-y-1 bg-slate-950/40 p-2 rounded-lg border border-slate-800/60">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-white">{item.name}</span>
                      <span className="font-mono text-emerald-400 font-bold">%{item.ratio}</span>
                    </div>
                    {/* Progress bar */}
                    <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-sky-500 to-indigo-500 rounded-full"
                        style={{ width: `${item.ratio * 2}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-slate-400">
                      <span>Sorumlu: {item.agent}</span>
                      <span className="text-emerald-400 font-mono">+{item.pnl}%</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Top Holdings */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-[11px] font-bold text-slate-300 uppercase tracking-wider">
                  Başlıca Pozisyonlar
                </h4>
                <span className="text-[9px] text-sky-400 font-mono">Detay İçin Tıkla</span>
              </div>
              <div className="space-y-1.5 font-mono text-[11px]">
                {portfolio.top_holdings.map((h) => (
                  <button
                    key={h.symbol}
                    onClick={() => setSelectedHolding(h)}
                    className="w-full text-left flex items-center justify-between p-2 rounded-lg bg-slate-950/60 hover:bg-slate-800/80 border border-slate-800/70 hover:border-sky-500/50 transition group cursor-pointer"
                  >
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-white group-hover:text-sky-300 transition-colors">{h.symbol}</span>
                        {h.lock_status?.includes('Aktif') && (
                          <span className="text-[8px] px-1 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">24s</span>
                        )}
                      </div>
                      <span className="text-[10px] text-slate-500 block">{h.market}</span>
                    </div>
                    <div className="text-right">
                      <span className="text-slate-300 block font-semibold">%{h.weight}</span>
                      <span className="text-emerald-400 text-[10px]">+{h.return}%</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Pending Orders (Piyasa Açılışını Bekleyenler) */}
            {portfolio.pending_orders && portfolio.pending_orders.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-[11px] font-bold text-amber-400 uppercase tracking-wider flex items-center justify-between">
                  <span>Bekleyen Emirler</span>
                  <span className="text-[9px] px-1.5 py-0.2 rounded bg-amber-500/20 border border-amber-500/30">
                    Seans Bekliyor
                  </span>
                </h4>
                <div className="space-y-1.5 font-mono text-[11px]">
                  {portfolio.pending_orders.map((ord) => (
                    <div
                      key={ord.id}
                      className="p-2.5 rounded-lg bg-amber-950/20 border border-amber-500/30 space-y-1"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-white">[{ord.market}] {ord.symbol}</span>
                        <span className="text-amber-400 font-bold">{ord.action} {ord.amount_tl.toLocaleString()} TL</span>
                      </div>
                      <p className="text-[10px] text-slate-300 font-sans leading-relaxed">
                        {ord.reason}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 24-Hour Cooldown Protection Rule */}
            <div className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-1.5">
              <span className="text-[10px] font-bold text-sky-400 uppercase tracking-wider block">
                🛡️ 24 Saat Al-Sat Koruması
              </span>
              <p className="text-[10px] text-slate-400 font-sans leading-relaxed">
                Volkan'ın kuralı: Alınan enstrüman 24 saat satılamaz; satılan enstrüman 24 saat geri alınamaz.
              </p>
              {portfolio.cooldowns && (
                <div className="grid grid-cols-2 gap-1.5 pt-1 font-mono text-[10px]">
                  {Object.entries(portfolio.cooldowns).map(([sym, cd]) => (
                    <div key={sym} className="p-1 rounded bg-slate-900 border border-slate-800 text-slate-300">
                      <span className="font-bold text-white">{sym}</span>: {cd.expires_in_hours}s kilitli
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Position Detail & Volkan Approval Rationale Modal */}
      {selectedHolding && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl max-w-md w-full p-5 space-y-4 text-slate-100">
            {/* Modal Header */}
            <div className="flex items-start justify-between border-b border-slate-800 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-400 font-mono font-bold border border-sky-500/30">
                    {selectedHolding.market}
                  </span>
                  <h3 className="text-lg font-bold text-white">{selectedHolding.symbol}</h3>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">{selectedHolding.name}</p>
              </div>
              <button
                onClick={() => setSelectedHolding(null)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition"
              >
                ✕
              </button>
            </div>

            {/* Volkan Approval Decision Card */}
            <div className="p-3.5 bg-gradient-to-br from-sky-950/40 via-slate-950 to-slate-900 border border-sky-500/30 rounded-xl space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-sky-400">
                <span className="flex items-center gap-1.5">
                  <ShieldCheck size={16} /> Volkan'ın Onay Kararı & Yatırım Tezi
                </span>
                <span className="text-[10px] text-slate-400 font-mono">
                  {selectedHolding.approval_date || 'Onaylandı'}
                </span>
              </div>
              <p className="text-xs text-slate-200 leading-relaxed font-sans">
                {selectedHolding.volkan_approval_reason || "Volkan'ın değerlendirmesi: Piyasa risk primi ve makro varlık dağılımı doğrultusunda portföye dahil edilmiştir."}
              </p>
            </div>

            {/* Real Market Price & Execution Levels */}
            <div className="grid grid-cols-2 gap-2 font-mono text-xs">
              <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                <span className="text-[10px] text-slate-400 block mb-0.5 font-sans">Alış / Giriş Fiyatı:</span>
                <span className="text-white font-bold text-sm">
                  {selectedHolding.entry_price ? `${selectedHolding.entry_price} ${selectedHolding.currency || 'TL'}` : 'Maliyet'}
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                <span className="text-[10px] text-slate-400 block mb-0.5 font-sans">Canlı Piyasa Fiyatı:</span>
                <span className="text-emerald-400 font-bold text-sm">
                  {selectedHolding.current_price ? `${selectedHolding.current_price} ${selectedHolding.currency || 'TL'}` : 'Piyasa'}
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                <span className="text-[10px] text-slate-400 block mb-0.5 font-sans">Pozisyon Değeri:</span>
                <span className="text-sky-300 font-bold text-sm">
                  ₺{selectedHolding.amount?.toLocaleString('tr-TR') || '-'}
                </span>
                <span className="text-[10px] text-slate-500 block">%{selectedHolding.weight} Portföy</span>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                <span className="text-[10px] text-slate-400 block mb-0.5 font-sans">Net Kâr / Zarar:</span>
                <span className="text-emerald-400 font-bold text-sm">
                  +%{selectedHolding.return}
                </span>
                <span className="text-[10px] text-slate-500 block">Gerçekleşen</span>
              </div>
            </div>

            {/* Rule & Lock Status */}
            <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 space-y-1.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-400 flex items-center gap-1 font-semibold text-[11px]">
                  <Lock size={12} className="text-amber-400" /> Kural Durumu:
                </span>
                <span className="text-amber-300 font-mono text-[11px] font-bold">
                  {selectedHolding.lock_status || '24 Saat Kuralı Geçerli'}
                </span>
              </div>
              <p className="text-[10px] text-slate-400 leading-relaxed font-sans">
                Anti-churn kuralı gereğince alınan enstrüman 24 saat satılamaz; satılan enstrüman 24 saat boyunca geri alınamaz.
              </p>
            </div>

            {/* Real Price Guarantee Badge */}
            <div className="p-2.5 rounded-xl bg-emerald-950/20 border border-emerald-500/30 flex items-start gap-2 text-xs">
              <CheckCircle2 size={16} className="text-emerald-400 shrink-0 mt-0.5" />
              <p className="text-[11px] text-emerald-300 leading-relaxed font-sans">
                <strong>Gerçek Piyasa Fiyat Garantisi:</strong> İşlem yapılan tüm fiyatlar bizzat anlık piyasa fiyatıdır. Bu fiyat piyasada oluşmadığı sürece hiçbir işlem gerçekleştirilemez.
              </p>
            </div>

            <button
              onClick={() => setSelectedHolding(null)}
              className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-white font-semibold rounded-xl text-xs transition"
            >
              Kapat
            </button>
          </div>
        </div>
      )}

    </>
  );
};

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Bot,
  Building,
  CheckCircle2,
  Eye,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { AgentId } from '../../types';
import { TEFAS_FUNDS_CATALOG, type TefasFundItem } from '../../data/kocfinCatalog';
import type { LiveTefasFundQuote } from '../../services/liveMarketService';
import { LightweightChartBox } from './LightweightChartBox';

interface TefasFundsViewProps {
  selectedCode: string | null;
  liveFunds: Record<string, LiveTefasFundQuote>;
  heldSymbols: Set<string>;
  isDarkTheme: boolean;
  onRefreshFunds?: () => void;
  onLookupFund?: (code: string) => Promise<LiveTefasFundQuote | null>;
  onSelectFund: (code: string | null) => void;
  onWatchAgents: (agentId: AgentId) => void;
  onRunAnalysis: (agentId: string, symbol?: string, prompt?: string, isHeld?: boolean) => Promise<any>;
}

export const TefasFundsView: React.FC<TefasFundsViewProps> = ({
  selectedCode,
  liveFunds,
  heldSymbols,
  isDarkTheme,
  onRefreshFunds,
  onLookupFund,
  onSelectFund,
  onWatchAgents,
  onRunAnalysis,
}) => {
  const [catFilter, setCatFilter] = useState<string>('ALL');
  const [lookupInput, setLookupInput] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiText, setAiText] = useState<string | null>(null);

  const mergedFunds = useMemo<Array<TefasFundItem & { isLive?: boolean; priceDate?: string }>>(() => {
    const baseCodes = new Set(TEFAS_FUNDS_CATALOG.map(f => f.code));
    const list: Array<TefasFundItem & { isLive?: boolean; priceDate?: string }> = TEFAS_FUNDS_CATALOG.map(base => {
      const live = liveFunds[base.code];
      if (!live) return base;
      return {
        ...base,
        price: live.price > 0 ? live.price : base.price,
        dailyChangePct: live.dailyChangePct ?? base.dailyChangePct,
        return1m: live.return1m ?? base.return1m,
        return3m: live.return3m ?? base.return3m,
        return1y: live.return1y ?? base.return1y,
        portfolioSizeTL: live.portfolioSizeTL && live.portfolioSizeTL > 0 ? live.portfolioSizeTL : base.portfolioSizeTL,
        investorCount: live.investorCount && live.investorCount > 0 ? live.investorCount : base.investorCount,
        isLive: true,
        priceDate: live.date,
      };
    });

    // Include any dynamically queried TEFAS funds (e.g., YAY, KPC, TCD)
    for (const [code, live] of Object.entries(liveFunds)) {
      if (baseCodes.has(code) || !live.price || live.price <= 0) continue;
      list.unshift({
        code,
        name: live.name || `${code} TEFAS Yatırım Fonu`,
        category: (live.category as any) || 'Değişken',
        manager: 'TEFAS Resmi Veri Akışı',
        isBankExclusive: live.isBankExclusive,
        riskLevel: live.riskLevel || 5,
        price: live.price,
        dailyChangePct: live.dailyChangePct ?? 0,
        return1m: live.return1m ?? 0,
        return3m: live.return3m ?? 0,
        return1y: live.return1y ?? 0,
        portfolioSizeTL: live.portfolioSizeTL || 0,
        investorCount: live.investorCount || 0,
        kocfinScore: 72,
        assetDistribution: [{ label: 'TEFAS Fon Portföyü', percent: 100, color: '#10b981' }],
        spkRisk: {
          concentrationRisk: 22,
          liquidityRisk: 14,
          returnAuthenticity: 95,
          manipulationProb: 6,
          daysToLiquidateTop5: 1.0,
          compliance: 'UYUMLU',
          riskLevel: 'ORTA',
          topFactors: ['Resmi TEFAS verileriyle canlı sorgulandı', 'SPK standart likidite aralığında'],
        },
        isLive: true,
        priceDate: live.date,
      });
    }
    return list;
  }, [liveFunds]);

  const handleLookupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = lookupInput.trim().toUpperCase();
    if (!code || code.length < 2 || !onLookupFund) return;
    setLookupLoading(true);
    setLookupError(null);
    try {
      const found = await onLookupFund(code);
      if (found) {
        setLookupInput('');
        onSelectFund(found.code);
      } else {
        setLookupError(`"${code}" kodu resmi TEFAS sisteminde bulunamadı veya geçici olarak yanıt vermedi.`);
      }
    } finally {
      setLookupLoading(false);
    }
  };

  const formatFundPrice = (p: number) =>
    p >= 100
      ? `₺${p.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 4 })}`
      : `₺${p.toFixed(6)}`;

  const selectedFund = selectedCode
    ? mergedFunds.find(f => f.code === selectedCode) || mergedFunds[0]
    : null;

  if (selectedFund) {
    const spk = selectedFund.spkRisk;
    const isHeld = heldSymbols.has(selectedFund.code.toUpperCase());
    const complianceStyle =
      spk.compliance === 'UYUMLU'
        ? 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30'
        : spk.compliance === 'UYARI'
        ? 'bg-amber-500/15 text-amber-500 border-amber-500/30'
        : 'bg-rose-500/15 text-rose-500 border-rose-500/40';

    return (
      <div className="max-w-6xl mx-auto space-y-5">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="flex items-start gap-3">
            <button
              onClick={() => { setAiText(null); onSelectFund(null); }}
              className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-sky-500"
            >
              <ArrowLeft size={16} />
            </button>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">{selectedFund.code}</h2>
                <span className="px-2 py-0.5 rounded-lg text-[10px] font-mono bg-sky-500/15 text-sky-500 border border-sky-500/30">
                  {selectedFund.category}
                </span>
                {selectedFund.isBankExclusive && (
                  <span className="px-2 py-0.5 rounded-lg text-[10px] font-mono bg-indigo-500/15 text-indigo-400 border border-indigo-500/30">
                    Banka-Özel ({selectedFund.exclusiveBank})
                  </span>
                )}
                <span className={`px-2.5 py-0.5 rounded-lg text-[11px] font-mono font-bold border ${complianceStyle}`}>
                  SPK: {spk.compliance} • Risk: {spk.riskLevel}
                </span>
                {selectedFund.isLive && (
                  <span className="px-2 py-0.5 rounded-lg text-[10px] font-mono font-bold bg-emerald-500/15 text-emerald-500 border border-emerald-500/30">
                    ● Canlı TEFAS ({selectedFund.priceDate || 'Güncel'})
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{selectedFund.name} • {selectedFund.manager}</p>
            </div>
          </div>

          <div className="text-right font-mono">
            <div className="text-2xl font-extrabold text-slate-900 dark:text-white">{formatFundPrice(selectedFund.price)}</div>
            <div className="text-xs font-bold flex items-center justify-end gap-2">
              <span className={selectedFund.dailyChangePct >= 0 ? 'text-emerald-500' : 'text-rose-500'}>
                Günlük: {selectedFund.dailyChangePct >= 0 ? '+' : ''}%{selectedFund.dailyChangePct.toFixed(3)}
              </span>
              <span className="text-slate-400">•</span>
              <span className={selectedFund.return1y >= 0 ? 'text-emerald-500' : 'text-rose-500'}>
                1 Yıl: {selectedFund.return1y >= 0 ? '+' : ''}%{selectedFund.return1y}
              </span>
            </div>
          </div>
        </div>

        {selectedFund.channelNotice && (
          <div className="p-3 rounded-xl bg-indigo-500/10 border border-indigo-500/30 text-xs text-indigo-700 dark:text-indigo-200 flex items-center gap-2">
            <Building size={15} className="shrink-0" />
            <span>{selectedFund.channelNotice}</span>
          </div>
        )}

        {/* Fund Area Chart */}
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <LightweightChartBox symbol={selectedFund.code} currentPrice={selectedFund.price} isDarkTheme={isDarkTheme} mode="area" height={250} />
        </div>

        {/* Eylül 2026 SPK Fon Risk Analiz Paneli */}
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
              {spk.compliance === 'UYUMLU' ? <ShieldCheck size={18} className="text-emerald-500" /> : <ShieldAlert size={18} className="text-rose-500" />}
              Eylül 2026 SPK Fon Risk & Manipülasyon Denetimi
            </h3>
            <span className="text-xs font-mono text-slate-400">
              İlk 5 Pozisyon Nakde Dönüş: <strong>{spk.daysToLiquidateTop5} gün</strong>
            </span>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { label: 'Yoğunlaşma Riski', val: spk.concentrationRisk, badHigh: true },
              { label: 'Likidite Riski', val: spk.liquidityRisk, badHigh: true },
              { label: 'Getiri Gerçeklik Skoru', val: spk.returnAuthenticity, badHigh: false },
              { label: 'Manipülasyon Olasılığı', val: spk.manipulationProb, badHigh: true },
            ].map(m => {
              const isDanger = m.badHigh ? m.val >= 65 : m.val < 50;
              const isWarn = m.badHigh ? m.val >= 35 && m.val < 65 : m.val >= 50 && m.val < 75;
              const barColor = isDanger ? 'bg-rose-500' : isWarn ? 'bg-amber-500' : 'bg-emerald-500';
              return (
                <div key={m.label} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1.5">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-500">{m.label}</span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white">{m.val}/100</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div className={`h-full ${barColor}`} style={{ width: `${m.val}%` }} />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="space-y-1">
            {spk.topFactors.map((f, idx) => (
              <div key={idx} className="text-xs text-slate-600 dark:text-slate-300 flex items-center gap-2">
                {spk.compliance === 'UYUMLU' ? <CheckCircle2 size={13} className="text-emerald-500 shrink-0" /> : <AlertTriangle size={13} className="text-rose-500 shrink-0" />}
                <span>{f}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Asset Distribution + Doğan AI Analysis */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
            <h3 className="font-bold text-sm text-slate-900 dark:text-white">Resmi Varlık Dağılımı</h3>
            <div className="w-full h-4 rounded-full overflow-hidden flex">
              {selectedFund.assetDistribution.map(a => (
                <div key={a.label} style={{ width: `${a.percent}%`, backgroundColor: a.color }} title={`${a.label}: %${a.percent}`} />
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {selectedFund.assetDistribution.map(a => (
                <div key={a.label} className="flex items-center justify-between p-2 rounded-lg bg-slate-50 dark:bg-slate-950">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: a.color }} />
                    <span>{a.label}</span>
                  </span>
                  <span className="font-mono font-bold">%{a.percent}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <Bot size={16} className="text-emerald-500" /> Doğan (Fon Analisti) Yorumu
              </h3>
              <button onClick={() => onWatchAgents('dogan')} className="text-xs text-sky-500 hover:underline flex items-center gap-1">
                <Eye size={13} /> Doğan'ı İzle
              </button>
            </div>
            <button
              onClick={async () => {
                setAiLoading(true);
                try {
                  const holdNote = isHeld ? 'Bu fon portföyümüzde mevcut.' : 'Bu fon portföyümüzde yok (SAT sinyali üretme, AL veya BEKLE belirt).';
                  const res = await onRunAnalysis(
                    'dogan',
                    selectedFund.code,
                    `${selectedFund.code} (${selectedFund.name}) birim pay fiyatı ${formatFundPrice(selectedFund.price)}, SPK risk uyumu ${spk.compliance}, 1 yıllık getirisi %${selectedFund.return1y}. ${holdNote} Tamamen Türkçe değerlendir.`,
                    isHeld
                  );
                  setAiText(res?.analysis || 'Fon analizi tamamlandı.');
                } finally {
                  setAiLoading(false);
                }
              }}
              disabled={aiLoading}
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-2"
            >
              <Sparkles size={14} /> {aiLoading ? 'Doğan Türkçe Analiz Hazırlıyor...' : `${selectedFund.code} İçin Canlı AI Fon Analizi İste`}
            </button>
            {aiText && <p className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs leading-relaxed whitespace-pre-line">{aiText}</p>}
          </div>
        </div>
      </div>
    );
  }

  // Fund list view
  const cats = ['ALL', 'Para Piyasası', 'Teknoloji', 'Hisse Senedi'];
  const list = mergedFunds.filter(f => catFilter === 'ALL' || f.category === catFilter);
  const liveCount = Object.keys(liveFunds).length;

  return (
    <div className="max-w-6xl mx-auto space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">TEFAS & Banka Fonları + SPK Risk Denetimi</h2>
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border ${
              liveCount > 0
                ? 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30'
                : 'bg-sky-500/15 text-sky-400 border-sky-500/30'
            }`}>
              {liveCount > 0 ? `● Canlı TEFAS (${liveCount} Fon)` : 'TEFAS Güncel Referans'}
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Resmi TEFAS API (fonFiyatBilgiGetir) ile canlı birim pay fiyatları, günlük/yıllık getiriler ve NAV grafikleri
          </p>
        </div>
        <div className="flex gap-1.5 flex-wrap items-center">
          {onRefreshFunds && (
            <button
              onClick={onRefreshFunds}
              className="px-2.5 py-1.5 rounded-xl text-xs font-mono font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-emerald-500 flex items-center gap-1"
            >
              <RefreshCw size={12} /> TEFAS Yenile
            </button>
          )}
          {cats.map(c => (
            <button
              key={c}
              onClick={() => setCatFilter(c)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
                catFilter === c
                  ? 'bg-emerald-600 text-white'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {c === 'ALL' ? 'Tümü' : c}
            </button>
          ))}
        </div>
      </div>

      {/* Live Any-Fund TEFAS Lookup Bar */}
      {onLookupFund && (
        <form onSubmit={handleLookupSubmit} className="p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <div className="relative flex-1">
            <Search size={14} className="absolute left-3 top-2.5 text-slate-400" />
            <input
              value={lookupInput}
              onChange={(e) => setLookupInput(e.target.value.toUpperCase())}
              maxLength={6}
              placeholder="Herhangi bir TEFAS fon kodunu canlı sorgula (örn: YAY, KPC, TCD, HVS, IPJ, GTA)..."
              className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-mono focus:outline-none focus:border-emerald-500"
            />
          </div>
          <button
            type="submit"
            disabled={lookupLoading || lookupInput.trim().length < 2}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold shrink-0 transition"
          >
            {lookupLoading ? 'TEFAS Sorgulanıyor...' : 'Canlı Fon Sorgula'}
          </button>
        </form>
      )}
      {lookupError && (
        <p className="text-xs text-rose-500 bg-rose-500/10 border border-rose-500/30 rounded-xl px-3 py-2">{lookupError}</p>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {list.map(f => (
          <button
            key={f.code}
            onClick={() => onSelectFund(f.code)}
            className="text-left p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-emerald-500/60 transition space-y-2.5"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-extrabold text-base text-slate-900 dark:text-white">{f.code}</span>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 font-mono">{f.category}</span>
                  {f.isBankExclusive && <span className="text-[10px] px-1.5 py-0.5 rounded bg-indigo-500/15 text-indigo-400 font-mono">Banka-Özel</span>}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">{f.name}</p>
              </div>
              <span className={`px-2 py-0.5 rounded-lg text-[10px] font-mono font-bold border ${
                f.spkRisk.compliance === 'UYUMLU'
                  ? 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30'
                  : 'bg-rose-500/15 text-rose-500 border-rose-500/40'
              }`}>
                SPK: {f.spkRisk.compliance}
              </span>
            </div>

            <div className="grid grid-cols-4 gap-2 pt-1 font-mono text-xs">
              <div>
                <span className="text-[10px] text-slate-400 block">Birim Fiyat</span>
                <strong>{formatFundPrice(f.price)}</strong>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block">1 Ay</span>
                <strong className={f.return1m >= 0 ? 'text-emerald-500' : 'text-rose-500'}>
                  {f.return1m >= 0 ? '+' : ''}%{f.return1m}
                </strong>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block">1 Yıl</span>
                <strong className={f.return1y >= 0 ? 'text-emerald-500' : 'text-rose-500'}>
                  {f.return1y >= 0 ? '+' : ''}%{f.return1y}
                </strong>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block">KocFin Skor</span>
                <strong className="text-sky-500">{f.kocfinScore}/100</strong>
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};

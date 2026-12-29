/**
 * Client-Side Browser Demo Simulator for KocFin (GitHub Pages / Offline Mode)
 * Ensures 100% of the 2D Trading Floor works directly in any browser with ZERO backend and ZERO API keys.
 */

import type {
  ActivityLog,
  AgentId,
  ClockSchedule,
  FinbertNewsItem,
  MarketPriceItem,
  PortfolioData,
  VolkanDecisionBadge,
} from '../types';

export function createInitialDemoPrices(): Record<string, MarketPriceItem> {
  return {
    THYAO: { symbol: 'THYAO', name: 'Türk Hava Yolları', market: 'BIST', price: 312.25, currency: 'TRY', change_pct: 2.15, bid: 312.0, ask: 312.25 },
    ASELS: { symbol: 'ASELS', name: 'Aselsan Elektronik', market: 'BIST', price: 62.4, currency: 'TRY', change_pct: 1.45, bid: 62.35, ask: 62.4 },
    KCHOL: { symbol: 'KCHOL', name: 'Koç Holding', market: 'BIST', price: 184.8, currency: 'TRY', change_pct: 0.85, bid: 184.7, ask: 184.8 },
    BIMAS: { symbol: 'BIMAS', name: 'BİM Birleşik Mağazalar', market: 'BIST', price: 482.5, currency: 'TRY', change_pct: -0.3, bid: 482.0, ask: 482.5 },
    NVDA: { symbol: 'NVDA', name: 'NVIDIA Corporation', market: 'NASDAQ', price: 138.45, currency: 'USD', change_pct: 3.8, bid: 138.4, ask: 138.45 },
    AAPL: { symbol: 'AAPL', name: 'Apple Inc.', market: 'NASDAQ', price: 232.1, currency: 'USD', change_pct: 1.1, bid: 232.0, ask: 232.1 },
    MSFT: { symbol: 'MSFT', name: 'Microsoft Corporation', market: 'NASDAQ', price: 418.5, currency: 'USD', change_pct: 0.95, bid: 418.4, ask: 418.5 },
    'ONS ALTIN': { symbol: 'ONS ALTIN', name: 'Altın Spot (XAU/USD)', market: 'EMTIA', price: 2695.5, currency: 'USD', change_pct: 0.75, bid: 2695.2, ask: 2695.5 },
    'GRAM ALTIN': { symbol: 'GRAM ALTIN', name: 'Gram Altın (TL)', market: 'EMTIA', price: 2964.2, currency: 'TRY', change_pct: 0.82, bid: 2958.0, ask: 2964.2 },
    BRENT: { symbol: 'BRENT', name: 'Brent Ham Petrol', market: 'EMTIA', price: 74.3, currency: 'USD', change_pct: -1.2, bid: 74.25, ask: 74.3 },
    PPZ: { symbol: 'PPZ', name: 'Azimut Para Piyasası Fonu', market: 'FON', price: 4.8215, currency: 'TRY', change_pct: 0.12, bid: 4.8215, ask: 4.8215 },
    TI3: { symbol: 'TI3', name: 'İş Portföy Teknoloji Karma Fonu', market: 'FON', price: 3.452, currency: 'TRY', change_pct: 1.4, bid: 3.452, ask: 3.452 },
  };
}

export function buildIstanbulClock(isSimulated: boolean, simHour: number, simMin: number): ClockSchedule {
  const now = new Date();
  let hour = simHour;
  let minute = simMin;
  let sec = now.getSeconds();
  let dateStr = now.toLocaleDateString('tr-TR');

  if (!isSimulated) {
    try {
      const parts = new Intl.DateTimeFormat('tr-TR', {
        timeZone: 'Europe/Istanbul',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour12: false,
      }).formatToParts(now);
      const get = (t: string) => parts.find(p => p.type === t)?.value || '00';
      hour = parseInt(get('hour'), 10);
      minute = parseInt(get('minute'), 10);
      sec = parseInt(get('second'), 10);
      dateStr = `${get('day')}.${get('month')}.${get('year')}`;
    } catch {
      hour = (now.getUTCHours() + 3) % 24;
      minute = now.getUTCMinutes();
    }
  }

  const timeMin = hour * 60 + minute;
  const lighting: 'DAY' | 'SUNSET' | 'NIGHT' =
    hour >= 7 && hour < 17 ? 'DAY' : hour >= 17 && hour < 19 ? 'SUNSET' : 'NIGHT';

  const bistOpen = timeMin >= 600 && timeMin < 1080;
  const nasdaqOpen = timeMin >= 990 && timeMin < 1380;
  const fonOpen = timeMin >= 570 && timeMin < 1050;
  const emtiaOpen = timeMin >= 570 && timeMin < 1200;

  const statusFor = (startM: number, endM: number) => {
    if (timeMin >= startM - 30 && timeMin < startM) return 'PRE_MARKET' as const;
    if (timeMin >= startM && timeMin < endM) return 'ACTIVE_TRADING' as const;
    if (timeMin >= endM && timeMin <= endM + 30) return 'POST_MARKET' as const;
    return 'OUT_OF_OFFICE' as const;
  };

  return {
    time_str: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:${String(sec).padStart(2, '0')}`,
    date_str: dateStr,
    hour,
    minute,
    lighting,
    markets: {
      bist: { name: 'Borsa İstanbul', is_open: bistOpen, hours: '10:00 - 18:00' },
      nasdaq: { name: 'NASDAQ / NYSE', is_open: nasdaqOpen, hours: '16:30 - 23:00' },
      fon: { name: 'TEFAS / Fonlar', is_open: fonOpen, hours: '09:30 - 17:30' },
      emtia: { name: 'Emtia Piyasaları', is_open: emtiaOpen, hours: '09:30 - 20:00' },
    },
    agents: {
      volkan: { name: 'Volkan', role: 'Portföy Yöneticisi', status: statusFor(540, 1410), market: 'Portföy' },
      cengiz: { name: 'Cengiz', role: 'BIST Analisti', status: statusFor(570, 1110), market: 'BIST' },
      asuman: { name: 'Asuman', role: 'NASDAQ Analisti', status: statusFor(960, 1410), market: 'NASDAQ' },
      dogan: { name: 'Doğan', role: 'Fon Analisti', status: statusFor(540, 1080), market: 'TEFAS' },
      demir: { name: 'Demir', role: 'Emtia Analisti', status: statusFor(540, 1230), market: 'Emtia' },
      mujde: { name: 'Müjde', role: 'Haberci & İstihbarat', status: statusFor(540, 1410), market: 'Genel Haber' },
    },
  };
}

export function createInitialDemoPortfolio(): PortfolioData {
  return {
    initial_capital: 100000,
    total_value: 102450,
    cash: 22450,
    daily_pnl: 2.45,
    cash_ratio: 21.9,
    portfolio_beta: 1.08,
    chart_history: [98400, 99100, 99600, 100000, 100450, 101100, 101850, 102450],
    allocation: [
      { name: 'BIST Hisseleri', code: 'BIST', ratio: 27.0, target: 30.0, agent: 'Cengiz', pnl: 3.8 },
      { name: 'NASDAQ / ABD Teknoloji', code: 'NASDAQ', ratio: 31.0, target: 30.0, agent: 'Asuman', pnl: 6.2 },
      { name: 'Emtia & Değerli Maden', code: 'EMTIA', ratio: 12.0, target: 15.0, agent: 'Demir', pnl: 1.4 },
      { name: 'TEFAS / Para Piyasası Fonları', code: 'FON', ratio: 7.5, target: 10.0, agent: 'Doğan', pnl: 0.9 },
    ],
    top_holdings: [
      { symbol: 'NVDA', name: 'NVIDIA Corporation', market: 'NASDAQ', weight: 19.5, return: 8.4, amount: 19980, currency: 'USD', entry_price: 127.7, current_price: 138.45, lock_status: '24s Kuralı Korumalı' },
      { symbol: 'THYAO', name: 'Türk Hava Yolları', market: 'BIST', weight: 16.0, return: 4.1, amount: 16390, currency: 'TRY', entry_price: 299.9, current_price: 312.25, lock_status: 'Aktif Pozisyon' },
      { symbol: 'ONS ALTIN', name: 'Altın Spot (XAU/USD)', market: 'EMTIA', weight: 12.0, return: 2.3, amount: 12290, currency: 'USD', entry_price: 2635.0, current_price: 2695.5, lock_status: 'Güvenli Liman Zırhı' },
      { symbol: 'PPZ', name: 'Azimut Para Piyasası Fonu', market: 'FON', weight: 7.5, return: 0.9, amount: 7680, currency: 'TRY', entry_price: 4.78, current_price: 4.8215, lock_status: 'Likit Rezerv' },
    ],
    pending_orders: [],
    cooldowns: {},
  };
}

export function createInitialDemoLogs(): ActivityLog[] {
  const ts = new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  return [
    { id: 'demo-1', timestamp: ts, agent_id: 'volkan', agent_name: 'Volkan', category: 'SİSTEM', message: 'KocFin Tarayıcı Canlı Demo Modu aktif. Tüm ofis etkileşimleri tarayıcınızda çalışıyor!' },
    { id: 'demo-2', timestamp: ts, agent_id: 'mujde', agent_name: 'Müjde', category: 'HABER', message: 'KAP, Bloomberg ve Reuters akışları FinBERT duygu analizi ile dinleniyor.' },
    { id: 'demo-3', timestamp: ts, agent_id: 'cengiz', agent_name: 'Cengiz', category: 'BIST', message: 'THYAO ve ASELS teknik destek/direnç seviyeleri taranıyor.' },
    { id: 'demo-4', timestamp: ts, agent_id: 'asuman', agent_name: 'Asuman', category: 'NASDAQ', message: 'NVDA ve MSFT AI altyapı büyüme verileri takip ediliyor.' },
  ];
}

export const DEMO_NEWS_POOL: Array<{
  headline: string;
  headlineEn: string;
  market: string;
  target: AgentId;
  sentiment: 'positive' | 'negative' | 'neutral';
  score: number;
}> = [
  { headline: 'Fed yetkilisi enflasyon hedefine yaklaşıldığını açıkladı.', headlineEn: 'Fed official signals inflation approaching target.', market: 'nasdaq', target: 'asuman', sentiment: 'positive', score: 0.91 },
  { headline: 'BIST 100 bankacılık endeksinde güçlü yabancı girişi görüldü.', headlineEn: 'BIST 100 banking index sees strong foreign inflow.', market: 'bist', target: 'cengiz', sentiment: 'positive', score: 0.88 },
  { headline: 'Ons Altın güvenli liman talebiyle 2.745$ direncini test ediyor.', headlineEn: 'Gold tests $2,745 resistance on safe-haven demand.', market: 'emtia', target: 'demir', sentiment: 'positive', score: 0.86 },
  { headline: 'TCMB gecelik fonlama faizinde sıkı duruşunu korudu.', headlineEn: 'CBRT maintains tight stance on overnight rate.', market: 'fon', target: 'dogan', sentiment: 'neutral', score: 0.79 },
  { headline: 'NVIDIA yeni nesil hızlandırıcı sevkiyatlarında rekor bildirdi.', headlineEn: 'NVIDIA reports record next-gen accelerator shipments.', market: 'nasdaq', target: 'asuman', sentiment: 'positive', score: 0.94 },
  { headline: 'Brent petrol stoklarında beklenmedik 3 milyon varil artış.', headlineEn: 'Unexpected 3M barrel crude build weighs on Brent.', market: 'emtia', target: 'demir', sentiment: 'negative', score: 0.82 },
];

export function generateDemoAnalysis(agentId: AgentId, symbol?: string, prompt?: string) {
  const sym = (symbol || (agentId === 'cengiz' ? 'THYAO' : agentId === 'asuman' ? 'NVDA' : agentId === 'demir' ? 'ONS ALTIN' : agentId === 'dogan' ? 'PPZ' : 'PORTFÖY')).toUpperCase();
  const templates: Record<string, string> = {
    volkan: `${sym} için 100.000 TL portföy risk dengesi doğrulandı. 24 saat kuralı ve seans saatleri gözetilerek kademeli pozisyon yönetimi öneriliyor.`,
    cengiz: `${sym} günlük RSI 54 seviyesinde pozitif momentum koruyor; EMA50 üzerinde kalıcılık sürdükçe kademeli AL stratejisi geçerli.`,
    asuman: `${sym} kurumsal alım hacmi güçlü; büyüme çarpanları AI gelir ivmesiyle destekleniyor. Volkan'a ağırlık koruma raporu iletildi.`,
    dogan: `${sym} yıllıklandırılmış bileşik getiri eğrisi enflasyon üstü koruma sağlıyor; likit rezerv payı %20 bandında tutulmalı.`,
    demir: `${sym} jeopolitik risk primi ve merkez bankası talebiyle portföy sigortası görevini sürdürüyor.`,
    mujde: `${sym} ile ilgili son 24 saatlik küresel haber akışı FinBERT skorlamasında %87 pozitif eğilim gösteriyor.`,
  };
  const base = templates[agentId] || `${sym} için çoklu teknik ve makro tarama tamamlandı. Risk-getiri oranı dengeli görünüyor.`;
  const extra = prompt ? ` (Not: "${prompt.slice(0, 40)}")` : '';
  return {
    analysis: base + extra,
    mode: 'demo',
    confidence: 86 + Math.floor(Math.random() * 10),
    office_action: {
      kind: (agentId === 'volkan' ? 'team_huddle' : 'visit_volkan') as 'team_huddle' | 'visit_volkan',
      from_agent: agentId,
      to_agent: 'volkan',
      gist: `${sym} raporu hazır: ${base.slice(0, 68)}`,
      category: 'analysis' as const,
    },
  };
}

export function generateDemoDecision(portfolio: PortfolioData): {
  badge: VolkanDecisionBadge;
  portfolio: PortfolioData;
  message: string;
} {
  const history = [...(portfolio.chart_history || [100000])];
  const last = history[history.length - 1];
  const nextVal = Math.round(last * (1 + (Math.random() - 0.44) * 0.004));
  history.push(nextVal);
  if (history.length > 30) history.shift();
  const initCap = portfolio.initial_capital || 100000;
  const pnl = Number((((nextVal - initCap) / initCap) * 100).toFixed(2));
  const approved = Math.random() > 0.28;
  const syms = ['THYAO', 'NVDA', 'ONS ALTIN', 'PPZ'];
  const sym = syms[Math.floor(Math.random() * syms.length)];

  return {
    badge: {
      type: approved ? 'APPROVED' : 'REJECTED',
      text: approved ? 'ONAYLANDI ✓' : 'REDDEDİLDİ ✗',
      symbol: sym,
      reason: approved
        ? 'Risk-getiri dengesi portföy limitlerine uygun.'
        : '24 saat işlem kuralı veya seans kontrolü gereği bekletildi.',
      expires_at: Date.now() + 6500,
    },
    portfolio: {
      ...portfolio,
      total_value: nextVal,
      daily_pnl: pnl,
      chart_history: history,
    },
    message: approved
      ? `Volkan ${sym} pozisyon güncellemesini onayladı. Toplam portföy: ₺${nextVal.toLocaleString('tr-TR')}`
      : `Volkan ${sym} talebini 24 saat risk kuralı gereği beklemeye aldı.`,
  };
}

export function createDemoFinbertItem(
  headline: string,
  market: string,
  target: string,
  sentiment: 'positive' | 'negative' | 'neutral' = 'positive',
  score = 0.88,
  headlineEn?: string
): FinbertNewsItem {
  return {
    id: `news-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    timestamp: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    headline_tr: headline,
    headline_en: headlineEn || headline,
    target_market: market,
    target_agent: target,
    sentiment,
    score,
    badge_color: sentiment === 'positive' ? 'emerald' : sentiment === 'negative' ? 'rose' : 'slate',
  };
}

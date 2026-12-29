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
    THYAO: { symbol: 'THYAO', name: 'Türk Hava Yolları', market: 'BIST', price: 335.75, currency: 'TRY', change_pct: 0.67, bid: 335.5, ask: 335.75 },
    ASELS: { symbol: 'ASELS', name: 'Aselsan Elektronik', market: 'BIST', price: 386.75, currency: 'TRY', change_pct: 5.96, bid: 386.5, ask: 386.75 },
    KCHOL: { symbol: 'KCHOL', name: 'Koç Holding', market: 'BIST', price: 181.8, currency: 'TRY', change_pct: 2.42, bid: 181.6, ask: 181.8 },
    BIMAS: { symbol: 'BIMAS', name: 'BİM Birleşik Mağazalar', market: 'BIST', price: 405.0, currency: 'TRY', change_pct: 4.11, bid: 404.5, ask: 405.0 },
    GARAN: { symbol: 'GARAN', name: 'Garanti BBVA', market: 'BIST', price: 142.9, currency: 'TRY', change_pct: 3.33, bid: 142.8, ask: 142.9 },
    TUPRS: { symbol: 'TUPRS', name: 'Tüpraş Rafinerileri', market: 'BIST', price: 356.0, currency: 'TRY', change_pct: 1.42, bid: 355.75, ask: 356.0 },
    EREGL: { symbol: 'EREGL', name: 'Ereğli Demir Çelik', market: 'BIST', price: 31.64, currency: 'TRY', change_pct: 2.39, bid: 31.6, ask: 31.64 },
    NVDA: { symbol: 'NVDA', name: 'NVIDIA Corporation', market: 'NASDAQ', price: 141.85, currency: 'USD', change_pct: 0.01, bid: 141.75, ask: 141.85 },
    AAPL: { symbol: 'AAPL', name: 'Apple Inc.', market: 'NASDAQ', price: 343.76, currency: 'USD', change_pct: -0.55, bid: 343.6, ask: 343.76 },
    MSFT: { symbol: 'MSFT', name: 'Microsoft Corporation', market: 'NASDAQ', price: 463.73, currency: 'USD', change_pct: -0.62, bid: 463.5, ask: 463.73 },
    GOOGL: { symbol: 'GOOGL', name: 'Alphabet Inc. (Google)', market: 'NASDAQ', price: 290.16, currency: 'USD', change_pct: -0.94, bid: 290.0, ask: 290.16 },
    TSLA: { symbol: 'TSLA', name: 'Tesla, Inc.', market: 'NASDAQ', price: 385.83, currency: 'USD', change_pct: -1.95, bid: 385.6, ask: 385.83 },
    AMD: { symbol: 'AMD', name: 'Advanced Micro Devices', market: 'NASDAQ', price: 484.13, currency: 'USD', change_pct: 0.63, bid: 484.0, ask: 484.13 },
    'ONS ALTIN': { symbol: 'ONS ALTIN', name: 'Altın Spot (XAU/USD)', market: 'EMTIA', price: 3623.0, currency: 'USD', change_pct: 0.55, bid: 3622.5, ask: 3623.0 },
    'GRAM ALTIN': { symbol: 'GRAM ALTIN', name: 'Gram Altın (TL)', market: 'EMTIA', price: 6018.5, currency: 'TRY', change_pct: 0.6, bid: 6012.0, ask: 6018.5 },
    'ONS GÜMÜŞ': { symbol: 'ONS GÜMÜŞ', name: 'Ons Gümüş (XAG/USD)', market: 'EMTIA', price: 42.9, currency: 'USD', change_pct: 3.24, bid: 42.85, ask: 42.9 },
    'GRAM GÜMÜŞ': { symbol: 'GRAM GÜMÜŞ', name: 'Gram Gümüş (TL)', market: 'EMTIA', price: 71.27, currency: 'TRY', change_pct: 3.29, bid: 71.1, ask: 71.27 },
    BRENT: { symbol: 'BRENT', name: 'Brent Ham Petrol', market: 'EMTIA', price: 88.83, currency: 'USD', change_pct: -1.46, bid: 88.75, ask: 88.83 },
    WTI: { symbol: 'WTI', name: 'WTI Ham Petrol', market: 'EMTIA', price: 80.88, currency: 'USD', change_pct: 1.24, bid: 80.8, ask: 80.88 },
    BAKIR: { symbol: 'BAKIR', name: 'Bakır (COMEX)', market: 'EMTIA', price: 5.4965, currency: 'USD', change_pct: 1.88, bid: 5.49, ask: 5.4965 },
    USDTRY: { symbol: 'USDTRY', name: 'Dolar / Türk Lirası', market: 'FX', price: 51.6742, currency: 'TRY', change_pct: 0.05, bid: 51.6225, ask: 51.6742 },
    GTL: { symbol: 'GTL', name: 'Garanti Portföy Birinci Para Piyasası Fonu', market: 'FON', price: 0.152538, currency: 'TRY', change_pct: 0.093, bid: 0.152538, ask: 0.152538 },
    PPZ: { symbol: 'PPZ', name: 'Azimut Para Piyasası Fonu', market: 'FON', price: 7.470808, currency: 'TRY', change_pct: 0.1, bid: 7.470808, ask: 7.470808 },
    TI1: { symbol: 'TI1', name: 'İş Portföy Para Piyasası (TL) Fonu', market: 'FON', price: 1888.989799, currency: 'TRY', change_pct: 0.093, bid: 1888.989799, ask: 1888.989799 },
    TI3: { symbol: 'TI3', name: 'İş Portföy İş Bankası İştirakleri Hisse Fonu', market: 'FON', price: 0.090239, currency: 'TRY', change_pct: -0.127, bid: 0.090239, ask: 0.090239 },
    MAC: { symbol: 'MAC', name: 'Marmara Capital Hisse Senedi Fonu', market: 'FON', price: 0.566611, currency: 'TRY', change_pct: -0.9, bid: 0.566611, ask: 0.566611 },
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
      { symbol: 'NVDA', name: 'NVIDIA Corporation', market: 'NASDAQ', weight: 19.5, return: 4.2, amount: 19980, currency: 'USD', entry_price: 136.1, current_price: 141.85, lock_status: '24s Kuralı Korumalı' },
      { symbol: 'THYAO', name: 'Türk Hava Yolları', market: 'BIST', weight: 16.0, return: 3.1, amount: 16390, currency: 'TRY', entry_price: 325.6, current_price: 335.75, lock_status: 'Aktif Pozisyon' },
      { symbol: 'ONS ALTIN', name: 'Altın Spot (XAU/USD)', market: 'EMTIA', weight: 12.0, return: 2.3, amount: 12290, currency: 'USD', entry_price: 3541.5, current_price: 3623.0, lock_status: 'Güvenli Liman Zırhı' },
      { symbol: 'PPZ', name: 'Azimut Para Piyasası Fonu', market: 'FON', weight: 7.5, return: 0.9, amount: 7680, currency: 'TRY', entry_price: 7.40, current_price: 7.470808, lock_status: 'Likit Rezerv' },
    ],
    pending_orders: [],
    cooldowns: {},
  };
}

export function createResetPortfolio(initialCapital = 100000): PortfolioData {
  return {
    initial_capital: initialCapital,
    total_value: initialCapital,
    cash: initialCapital,
    daily_pnl: 0.0,
    cash_ratio: 100.0,
    portfolio_beta: 0.02,
    chart_history: [initialCapital],
    allocation: [
      { name: 'BIST Hisseleri', code: 'BIST', ratio: 0.0, target: 30.0, agent: 'Cengiz', pnl: 0.0 },
      { name: 'NASDAQ / ABD Teknoloji', code: 'NASDAQ', ratio: 0.0, target: 30.0, agent: 'Asuman', pnl: 0.0 },
      { name: 'Emtia & Değerli Maden', code: 'EMTIA', ratio: 0.0, target: 15.0, agent: 'Demir', pnl: 0.0 },
      { name: 'TEFAS / Para Piyasası Fonları', code: 'FON', ratio: 0.0, target: 10.0, agent: 'Doğan', pnl: 0.0 },
    ],
    top_holdings: [],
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
  summary: string;
  source: string;
  link: string;
  market: string;
  target: AgentId;
  sentiment: 'positive' | 'negative' | 'neutral';
  score: number;
}> = [
  {
    headline: 'Fed yetkilisi enflasyon hedefine yaklaşıldığını açıkladı.',
    headlineEn: 'Fed official signals inflation approaching target.',
    summary: 'ABD Merkez Bankası (Fed) üyelerinden gelen son açıklamalarda çekirdek enflasyonun kademeli olarak %2 hedefine yakınsadığı vurgulandı. Tahvil getirilerindeki sakinleşme NASDAQ teknoloji hisselerinde alım iştahını destekliyor.',
    source: 'Bloomberg HT',
    link: 'https://www.bloomberght.com/piyasalar',
    market: 'nasdaq',
    target: 'asuman',
    sentiment: 'positive',
    score: 0.91,
  },
  {
    headline: 'BIST 100 bankacılık endeksinde güçlü yabancı girişi görüldü.',
    headlineEn: 'BIST 100 banking index sees strong foreign inflow.',
    summary: 'Borsa İstanbul’da bankacılık ve havacılık öncülüğünde işlem hacmi yükselirken yabancı kurumsal fonların nette alım tarafında yer aldığı gözlendi.',
    source: 'Dünya Finans',
    link: 'https://www.dunya.com/finans',
    market: 'bist',
    target: 'cengiz',
    sentiment: 'positive',
    score: 0.88,
  },
  {
    headline: 'Ons Altın güvenli liman talebiyle güçlü seyrini sürdürüyor.',
    headlineEn: 'Gold holds bullish momentum on safe-haven demand.',
    summary: 'Küresel merkez bankalarının fiziksel altın alımları ve jeopolitik başlıklar Ons Altın ile TL bazlı Gram Altın fiyatlarında destek oluşturmaya devam ediyor.',
    source: 'Investing.com TR',
    link: 'https://tr.investing.com/commodities/gold',
    market: 'emtia',
    target: 'demir',
    sentiment: 'positive',
    score: 0.86,
  },
  {
    headline: 'TCMB gecelik fonlama faizinde sıkı duruşunu korudu.',
    headlineEn: 'CBRT maintains tight stance on overnight rate.',
    summary: 'Türkiye Cumhuriyet Merkez Bankası dezenflasyon patikasını desteklemek amacıyla likidite yönetiminde sıkı duruşun süreceğini açıkladı. Para piyasası fonları (GTL, PPZ, TI1) günlük bileşik getiri avantajını koruyor.',
    source: 'TCMB',
    link: 'https://www.tcmb.gov.tr/',
    market: 'fon',
    target: 'dogan',
    sentiment: 'neutral',
    score: 0.79,
  },
  {
    headline: 'NVIDIA yeni nesil hızlandırıcı sevkiyatlarında rekor bildirdi.',
    headlineEn: 'NVIDIA reports record next-gen accelerator shipments.',
    summary: 'Veri merkezi bulut sağlayıcılarının artan yapay zeka altyapı yatırımları sayesinde NVIDIA yeni nesil GPU sevkiyatlarında beklentilerin üzerinde büyüme kaydetti.',
    source: 'Reuters Markets',
    link: 'https://www.reuters.com/markets/',
    market: 'nasdaq',
    target: 'asuman',
    sentiment: 'positive',
    score: 0.94,
  },
  {
    headline: 'Brent petrol stoklarında beklenmedik 3 milyon varil artış.',
    headlineEn: 'Unexpected 3M barrel crude build weighs on Brent.',
    summary: 'Haftalık enerji stok verilerinde ham petrol rezervlerinin beklentinin üzerinde artması Brent ve WTI vadeli kontratlarında kısa vadeli baskı yarattı.',
    source: 'Investing.com TR',
    link: 'https://tr.investing.com/commodities/brent-oil',
    market: 'emtia',
    target: 'demir',
    sentiment: 'negative',
    score: 0.82,
  },
];

export function generateDemoAnalysis(agentId: AgentId, symbol?: string, prompt?: string, isHeld?: boolean) {
  const sym = (symbol || (agentId === 'cengiz' ? 'THYAO' : agentId === 'asuman' ? 'NVDA' : agentId === 'demir' ? 'ONS ALTIN' : agentId === 'dogan' ? 'PPZ' : 'PORTFÖY')).toUpperCase();
  const signalText = isHeld === false ? 'Sinyal: AL / BEKLE (Portföyde bulunmadığı için satış sinyali üretilmez).' : 'Sinyal: TUT / AL.';
  const templates: Record<string, string> = {
    volkan: `${sym} için portföy risk dengesi doğrulandı. 24 saat kuralı ve seans saatleri gözetilerek kademeli pozisyon yönetimi öneriliyor. ${signalText}`,
    cengiz: `${sym} günlük RSI ve EMA50 trend görünümü incelendi; destek üzerinde kalıcılık sürdükçe kademeli takip stratejisi geçerli. ${signalText}`,
    asuman: `${sym} kurumsal alım hacmi ve büyüme çarpanları AI gelir ivmesiyle birlikte değerlendirildi. Volkan'a güncel değerlendirme iletildi. ${signalText}`,
    dogan: `${sym} yıllıklandırılmış bileşik getiri eğrisi ve SPK likidite metrikleri incelendi; GTL hazine kalkanı dengesi korunmalı. ${signalText}`,
    demir: `${sym} jeopolitik risk primi, USD/TRY kur etkisi ve merkez bankası talebiyle portföy sigortası kapsamında değerlendirildi. ${signalText}`,
    mujde: `${sym} ile ilgili son 24 saatlik küresel haber akışı FinBERT duygu skorlamasında pozitif-nötr dengede seyrediyor.`,
  };
  const base = templates[agentId] || `${sym} için çoklu teknik ve makro tarama tamamlandı. ${signalText}`;
  const extra = prompt ? '' : '';
  return {
    analysis: base + extra,
    action: (isHeld === false ? 'BEKLE' : 'TUT') as 'AL' | 'BEKLE' | 'TUT' | 'SAT',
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
  headlineEn?: string,
  summary?: string,
  source?: string,
  link?: string
): FinbertNewsItem {
  const ts = new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  return {
    id: `news-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    timestamp: ts,
    published_at: ts,
    headline_tr: headline,
    headline_en: headlineEn || '',
    summary: summary || `${headline} — Piyasa etkisi FinBERT duygu analizi ile değerlendirilerek ilgili uzman masasına iletildi.`,
    source: source || 'KocFin Haber Merkezi',
    link: link || 'https://www.bloomberght.com/piyasalar',
    target_market: market,
    target_agent: target,
    sentiment,
    score,
    badge_color: sentiment === 'positive' ? 'emerald' : sentiment === 'negative' ? 'rose' : 'slate',
  };
}

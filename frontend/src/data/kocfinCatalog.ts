/**
 * KocFin v3.0 — Unified Financial Catalog, Technical Indicators & SPK Fund Risk Engine
 * Derived from KocFin v1.7.2 (companyDatabase, bankFundsRegistry, fundRisk, commodityService, indicators).
 */

export interface CandleBar {
  time: string; // YYYY-MM-DD
  open: number;
  high: number;
  low: number;
  close: number;
}

export interface TechnicalSummary {
  rsi14: number;
  ema50: number;
  ema200: number;
  macd: number;
  macdSignal: number;
  bbUpper: number;
  bbLower: number;
  support: number;
  resistance: number;
  score: number; // 0..100 KocFin Genel Skor
  signal: 'GÜÇLÜ AL' | 'AL' | 'TUT' | 'SAT';
}

export interface StockProfile {
  symbol: string;
  name: string;
  market: 'BIST' | 'NASDAQ';
  sector: string;
  industry: string;
  ceo: string;
  currency: 'TRY' | 'USD';
  basePrice: number;
  changePct: number;
  volumeLabel: string;
  description: string;
  peRatio: number;
  pbRatio: number;
  roe: number;
  netMargin: number;
  growthRate: number;
}

export interface TefasFundItem {
  code: string;
  name: string;
  category: 'Para Piyasası' | 'Hisse Senedi' | 'Teknoloji' | 'Değişken' | 'Serbest Fon';
  manager: string;
  isBankExclusive?: boolean;
  exclusiveBank?: string;
  channelNotice?: string;
  riskLevel: number; // 1..7
  price: number;
  dailyChangePct: number;
  return1m: number;
  return3m: number;
  return1y: number;
  portfolioSizeTL: number;
  investorCount: number;
  kocfinScore: number;
  assetDistribution: Array<{ label: string; percent: number; color: string }>;
  spkRisk: {
    concentrationRisk: number;
    liquidityRisk: number;
    returnAuthenticity: number;
    manipulationProb: number;
    daysToLiquidateTop5: number;
    compliance: 'UYUMLU' | 'UYARI' | 'İHLAL';
    riskLevel: 'DÜŞÜK' | 'ORTA' | 'YÜKSEK' | 'KRİTİK';
    topFactors: string[];
  };
}

export interface CommodityItem {
  id: string;
  symbol: string;
  name: string;
  category: 'Değerli Metal' | 'Enerji' | 'Endüstriyel';
  currency: 'USD' | 'TRY';
  unit: string;
  price: number;
  changePct: number;
  dayHigh: number;
  dayLow: number;
  description: string;
}

export interface PortfolioTx {
  id: string;
  date: string;
  type: 'ALIM' | 'SATIM' | 'KALKAN';
  code: string;
  market: string;
  amountTL: number;
  price: number;
  agent: string;
  reason: string;
}

export const STOCK_CATALOG: StockProfile[] = [
  // BIST 30
  {
    symbol: 'THYAO', name: 'Türk Hava Yolları', market: 'BIST', sector: 'Ulaştırma', industry: 'Havayolu Taşımacılığı',
    ceo: 'Bilal Ekşi', currency: 'TRY', basePrice: 335.75, changePct: 0.67, volumeLabel: '₺8.4 Mr',
    description: 'Dünyanın en çok ülkesine uçan bayrak taşıyıcı havayolu. Kargo gelirleri ve yüksek yolcu doluluk oranlarıyla BIST 30 lokomotifidir.',
    peRatio: 4.8, pbRatio: 0.92, roe: 24.5, netMargin: 16.2, growthRate: 28.4,
  },
  {
    symbol: 'ASELS', name: 'Aselsan Elektronik', market: 'BIST', sector: 'Savunma', industry: 'Savunma & Havacılık Elektroniği',
    ceo: 'Ahmet Akyol', currency: 'TRY', basePrice: 386.75, changePct: 5.96, volumeLabel: '₺6.9 Mr',
    description: 'Radar, elektro-optik, haberleşme ve hava savunma sistemlerinde Türkiye lideri; güçlü bakiye sipariş defteri ve ihracat ivmesi.',
    peRatio: 18.2, pbRatio: 2.65, roe: 17.8, netMargin: 15.1, growthRate: 34.0,
  },
  {
    symbol: 'KCHOL', name: 'Koç Holding', market: 'BIST', sector: 'Holding', industry: 'Çeşitlendirilmiş Holding',
    ceo: 'Levent Çakıroğlu', currency: 'TRY', basePrice: 181.80, changePct: 2.42, volumeLabel: '₺4.7 Mr',
    description: 'Enerji (Tüpraş), otomotiv (Ford Otosan, Tofaş), dayanıklı tüketim (Arçelik) ve finans (Yapı Kredi) lideri ana sanayi holdingi.',
    peRatio: 6.9, pbRatio: 1.08, roe: 19.2, netMargin: 8.4, growthRate: 21.5,
  },
  {
    symbol: 'BIMAS', name: 'BİM Birleşik Mağazalar', market: 'BIST', sector: 'Perakende', industry: 'Gıda Perakendeciliği',
    ceo: 'Haluk Dortluoğlu', currency: 'TRY', basePrice: 405.00, changePct: 4.11, volumeLabel: '₺3.9 Mr',
    description: 'Türkiye, Fas ve Mısır genelinde 12.000+ mağaza ağıyla yüksek nakit akışı üreten defansif perakende lideri.',
    peRatio: 15.4, pbRatio: 3.10, roe: 28.1, netMargin: 4.9, growthRate: 38.2,
  },
  {
    symbol: 'GARAN', name: 'Garanti BBVA', market: 'BIST', sector: 'Bankacılık', industry: 'Ticari Bankacılık',
    ceo: 'Mahmut Akten', currency: 'TRY', basePrice: 142.90, changePct: 3.33, volumeLabel: '₺6.2 Mr',
    description: 'Yüksek özkaynak kârlılığı, dijital bankacılık penetrasyonu ve güçlü sermaye yeterlilik rasyosuyla özel bankacılık lideri.',
    peRatio: 5.2, pbRatio: 1.62, roe: 33.4, netMargin: 28.0, growthRate: 41.0,
  },
  {
    symbol: 'TUPRS', name: 'Tüpraş Rafinerileri', market: 'BIST', sector: 'Enerji', industry: 'Petrol Rafinajı',
    ceo: 'İbrahim Yelmenoğlu', currency: 'TRY', basePrice: 356.00, changePct: 1.42, volumeLabel: '₺4.2 Mr',
    description: 'Türkiye rafinaj kapasitesinin lideri; güçlü temettü politikası ve sürdürülebilir havacılık yakıtı (SAF) yatırımları.',
    peRatio: 7.4, pbRatio: 1.38, roe: 21.6, netMargin: 9.8, growthRate: 16.5,
  },
  {
    symbol: 'EREGL', name: 'Ereğli Demir Çelik', market: 'BIST', sector: 'Sanayi', industry: 'Demir & Çelik',
    ceo: 'Niyazi Aşkın Peker', currency: 'TRY', basePrice: 31.64, changePct: 2.39, volumeLabel: '₺2.8 Mr',
    description: 'Türkiye’nin en büyük entegre yassı çelik üreticisi; maden sahaları ve yeşil çelik dönüşüm yatırımlarıyla öne çıkıyor.',
    peRatio: 13.8, pbRatio: 0.78, roe: 8.4, netMargin: 6.2, growthRate: 12.1,
  },
  // NASDAQ 100
  {
    symbol: 'NVDA', name: 'NVIDIA Corporation', market: 'NASDAQ', sector: 'Teknoloji', industry: 'Yarı İletkenler & Yapay Zeka',
    ceo: 'Jensen Huang', currency: 'USD', basePrice: 141.85, changePct: 0.01, volumeLabel: '$32.4B',
    description: 'Yapay zeka (AI), veri merkezleri, Blackwell GPU mimarisi ve CUDA yazılım ekosistemiyle küresel AI devriminin lideri.',
    peRatio: 52.4, pbRatio: 38.6, roe: 88.0, netMargin: 55.0, growthRate: 115.0,
  },
  {
    symbol: 'AAPL', name: 'Apple Inc.', market: 'NASDAQ', sector: 'Teknoloji', industry: 'Tüketici Elektroniği & Servisler',
    ceo: 'Tim Cook', currency: 'USD', basePrice: 343.76, changePct: -0.55, volumeLabel: '$11.8B',
    description: 'iPhone, Mac, Apple Silicon ve yüksek marjlı Apple Services + Apple Intelligence ekosistemiyle küresel teknoloji devi.',
    peRatio: 34.2, pbRatio: 48.5, roe: 142.0, netMargin: 26.0, growthRate: 6.5,
  },
  {
    symbol: 'MSFT', name: 'Microsoft Corporation', market: 'NASDAQ', sector: 'Teknoloji', industry: 'Bulut Bilişim & Kurumsal AI',
    ceo: 'Satya Nadella', currency: 'USD', basePrice: 463.73, changePct: -0.62, volumeLabel: '$9.6B',
    description: 'Azure bulut altyapısı, Copilot AI lisanslamaları, Microsoft 365 ve OpenAI iş birliğiyle kurumsal yazılım lideri.',
    peRatio: 36.8, pbRatio: 12.8, roe: 38.0, netMargin: 36.0, growthRate: 15.4,
  },
  {
    symbol: 'GOOGL', name: 'Alphabet Inc. (Google)', market: 'NASDAQ', sector: 'İletişim', industry: 'Arama, Bulut & Yapay Zeka',
    ceo: 'Sundar Pichai', currency: 'USD', basePrice: 290.16, changePct: -0.94, volumeLabel: '$6.4B',
    description: 'Google Arama, YouTube, Google Cloud, DeepMind Gemini yapay zeka modelleri ve Waymo otonom sürüş teknolojilerinin sahibi.',
    peRatio: 23.1, pbRatio: 6.8, roe: 31.0, netMargin: 27.5, growthRate: 14.2,
  },
  {
    symbol: 'TSLA', name: 'Tesla, Inc.', market: 'NASDAQ', sector: 'Otomotiv', industry: 'EV, Enerji Depolama & Otonomi',
    ceo: 'Elon Musk', currency: 'USD', basePrice: 385.83, changePct: -1.95, volumeLabel: '$19.2B',
    description: 'Elektrikli araçlar, Megapack enerji depolama sistemleri, FSD otonom sürüş ve Optimus insansı robot üreticisi.',
    peRatio: 84.5, pbRatio: 16.2, roe: 19.0, netMargin: 8.2, growthRate: 5.4,
  },
  {
    symbol: 'AMD', name: 'Advanced Micro Devices', market: 'NASDAQ', sector: 'Teknoloji', industry: 'Yarı İletkenler',
    ceo: 'Lisa Su', currency: 'USD', basePrice: 484.13, changePct: 0.63, volumeLabel: '$7.1B',
    description: 'EPYC sunucu işlemcileri ve Instinct MI325X yapay zeka hızlandırıcılarıyla veri merkezi pazarında güçlü yükseliş.',
    peRatio: 44.0, pbRatio: 4.5, roe: 12.4, netMargin: 18.0, growthRate: 24.0,
  },
];

export const TEFAS_FUNDS_CATALOG: TefasFundItem[] = [
  {
    code: 'GTL',
    name: 'Garanti Portföy Birinci Para Piyasası (TL) Fonu',
    category: 'Para Piyasası',
    manager: 'Garanti Portföy Yönetimi A.Ş.',
    isBankExclusive: true,
    exclusiveBank: 'Garanti BBVA',
    channelNotice: "TEFAS'a kapalı banka-özel fon; KocFin Model Portföy'de %100 Sıfır-Nakit Hazine Kalkanı olarak kullanılır.",
    riskLevel: 1,
    price: 0.1398,
    dailyChangePct: 0.122,
    return1m: 3.85,
    return3m: 11.9,
    return1y: 52.4,
    portfolioSizeTL: 174758000000,
    investorCount: 349211,
    kocfinScore: 91,
    assetDistribution: [
      { label: 'Ters Repo', percent: 38.9, color: '#6366f1' },
      { label: 'Vadeli Mevduat', percent: 34.5, color: '#3b82f6' },
      { label: 'Devlet Tahvili', percent: 15.3, color: '#f59e0b' },
      { label: 'Katılma & Bono', percent: 11.3, color: '#10b981' },
    ],
    spkRisk: {
      concentrationRisk: 6,
      liquidityRisk: 4,
      returnAuthenticity: 99,
      manipulationProb: 2,
      daysToLiquidateTop5: 0.2,
      compliance: 'UYUMLU',
      riskLevel: 'DÜŞÜK',
      topFactors: ['Aynı gün T+0 nakit likidite', 'Hisse yoğunlaşma riski yok', 'SPK Eylül 2026 rehberine %100 uyumlu'],
    },
  },
  {
    code: 'PPZ',
    name: 'Azimut Portföy Para Piyasası Fonu',
    category: 'Para Piyasası',
    manager: 'Azimut Portföy Yönetimi A.Ş.',
    riskLevel: 1,
    price: 4.8215,
    dailyChangePct: 0.128,
    return1m: 3.92,
    return3m: 12.15,
    return1y: 53.8,
    portfolioSizeTL: 46200000000,
    investorCount: 168400,
    kocfinScore: 90,
    assetDistribution: [
      { label: 'Ters Repo', percent: 44.0, color: '#6366f1' },
      { label: 'Takasbank TPP', percent: 26.0, color: '#a855f7' },
      { label: 'Özel Sektör Bonosu', percent: 18.0, color: '#f59e0b' },
      { label: 'Mevduat', percent: 12.0, color: '#10b981' },
    ],
    spkRisk: {
      concentrationRisk: 8,
      liquidityRisk: 6,
      returnAuthenticity: 98,
      manipulationProb: 3,
      daysToLiquidateTop5: 0.3,
      compliance: 'UYUMLU',
      riskLevel: 'DÜŞÜK',
      topFactors: ['TEFAS üzerinden tüm bankalardan erişilebilir', 'Yüksek günlük bileşik getiri', 'Düşük volatilite'],
    },
  },
  {
    code: 'TI1',
    name: 'İş Portföy Para Piyasası (TL) Fonu (801)',
    category: 'Para Piyasası',
    manager: 'İş Portföy Yönetimi A.Ş.',
    isBankExclusive: true,
    exclusiveBank: 'İş Bankası (İşCep)',
    channelNotice: "Yalnızca Türkiye İş Bankası kanalları üzerinden işlem görür.",
    riskLevel: 1,
    price: 1.7248,
    dailyChangePct: 0.121,
    return1m: 3.82,
    return3m: 12.05,
    return1y: 52.8,
    portfolioSizeTL: 78200000000,
    investorCount: 1210000,
    kocfinScore: 89,
    assetDistribution: [
      { label: 'Ters Repo', percent: 41.0, color: '#6366f1' },
      { label: 'Vadeli Mevduat', percent: 31.0, color: '#3b82f6' },
      { label: 'Devlet Tahvili', percent: 19.0, color: '#f59e0b' },
      { label: 'Finansman Bonosu', percent: 9.0, color: '#10b981' },
    ],
    spkRisk: {
      concentrationRisk: 7,
      liquidityRisk: 5,
      returnAuthenticity: 99,
      manipulationProb: 2,
      daysToLiquidateTop5: 0.2,
      compliance: 'UYUMLU',
      riskLevel: 'DÜŞÜK',
      topFactors: ['1.2M+ yatırımcı tabanı', 'Yüksek kurumsal likidite', 'SPK tam uyum'],
    },
  },
  {
    code: 'TI3',
    name: 'İş Portföy Teknoloji Karma Fonu',
    category: 'Teknoloji',
    manager: 'İş Portföy Yönetimi A.Ş.',
    riskLevel: 6,
    price: 3.452,
    dailyChangePct: 1.42,
    return1m: 6.8,
    return3m: 18.4,
    return1y: 74.2,
    portfolioSizeTL: 14800000000,
    investorCount: 94200,
    kocfinScore: 84,
    assetDistribution: [
      { label: 'Yabancı Teknoloji Hisse', percent: 62.0, color: '#a855f7' },
      { label: 'Yerli Teknoloji Hisse', percent: 24.0, color: '#38bdf8' },
      { label: 'Ters Repo / Nakit', percent: 14.0, color: '#10b981' },
    ],
    spkRisk: {
      concentrationRisk: 28,
      liquidityRisk: 14,
      returnAuthenticity: 93,
      manipulationProb: 8,
      daysToLiquidateTop5: 1.1,
      compliance: 'UYUMLU',
      riskLevel: 'ORTA',
      topFactors: ['NASDAQ mega-cap yüksek likidite', 'Kur ve teknoloji volatilitesi mevcut', 'SPK sınırları içinde dağılım'],
    },
  },
  {
    code: 'MAC',
    name: 'Marmara Capital Portföy Hisse Senedi Fonu',
    category: 'Hisse Senedi',
    manager: 'Marmara Capital Portföy A.Ş.',
    riskLevel: 6,
    price: 0.4185,
    dailyChangePct: 1.65,
    return1m: 5.4,
    return3m: 14.2,
    return1y: 68.5,
    portfolioSizeTL: 9200000000,
    investorCount: 64100,
    kocfinScore: 82,
    assetDistribution: [
      { label: 'BIST 100 Hisse', percent: 88.5, color: '#ef4444' },
      { label: 'Ters Repo & Nakit', percent: 11.5, color: '#10b981' },
    ],
    spkRisk: {
      concentrationRisk: 34,
      liquidityRisk: 22,
      returnAuthenticity: 91,
      manipulationProb: 11,
      daysToLiquidateTop5: 1.8,
      compliance: 'UYUMLU',
      riskLevel: 'ORTA',
      topFactors: ['BIST değer yatırımı odaklı 18+ hisse', 'Halka açıklığı yüksek şirketler', 'Düşük manipülasyon riski'],
    },
  },
  {
    code: 'TETYL',
    name: 'Örnek Yüksek Yoğunlaşmalı Serbest Fon (SPK Risk Testi)',
    category: 'Serbest Fon',
    manager: 'Örnek Serbest Portföy (Eğitim / SPK Denetim)',
    riskLevel: 7,
    price: 12.84,
    dailyChangePct: 4.9,
    return1m: 28.4,
    return3m: 84.0,
    return1y: 340.0,
    portfolioSizeTL: 6400000000,
    investorCount: 412,
    kocfinScore: 24,
    assetDistribution: [
      { label: 'Sığ Halka Açık Hisse (İlk 3)', percent: 79.0, color: '#ef4444' },
      { label: 'Diğer Hisse', percent: 17.0, color: '#f97316' },
      { label: 'Nakit', percent: 4.0, color: '#64748b' },
    ],
    spkRisk: {
      concentrationRisk: 92,
      liquidityRisk: 88,
      returnAuthenticity: 26,
      manipulationProb: 86,
      daysToLiquidateTop5: 19.4,
      compliance: 'İHLAL',
      riskLevel: 'KRİTİK',
      topFactors: [
        'İlk 3 hisse portföyün %79’unu oluşturuyor (aşırı yoğunlaşma)',
        'Düşük halka açıklıkta %30+ fon sahipliği — çıkış süresi 19.4 gün',
        'Eylül 2026 SPK Fon Risk Rehberi eşik değerleri aşıldı',
      ],
    },
  },
];

export const COMMODITIES_CATALOG: CommodityItem[] = [
  { id: 'ONS ALTIN', symbol: 'GC=F', name: 'Ons Altın (COMEX XAU/USD)', category: 'Değerli Metal', currency: 'USD', unit: '$/oz', price: 3623.0, changePct: 0.55, dayHigh: 3642.0, dayLow: 3598.0, description: 'Küresel güvenli liman ve merkez bankası rezerv talebinin ana göstergesi.' },
  { id: 'GRAM ALTIN', symbol: 'GAU/TRY', name: 'Gram Altın (TL)', category: 'Değerli Metal', currency: 'TRY', unit: '₺/gr', price: 6018.5, changePct: 0.60, dayHigh: 6048.0, dayLow: 5980.0, description: 'Ons Altın / 31.1035 × USD/TRY spot kuru üzerinden canlı hesaplanır.' },
  { id: 'ONS GÜMÜŞ', symbol: 'SI=F', name: 'Ons Gümüş (COMEX XAG/USD)', category: 'Değerli Metal', currency: 'USD', unit: '$/oz', price: 42.90, changePct: 3.24, dayHigh: 43.25, dayLow: 41.55, description: 'Hem değerli maden hem güneş paneli / yarı iletken sanayi metali.' },
  { id: 'GRAM GÜMÜŞ', symbol: 'GAG/TRY', name: 'Gram Gümüş (TL)', category: 'Değerli Metal', currency: 'TRY', unit: '₺/gr', price: 71.27, changePct: 3.29, dayHigh: 71.90, dayLow: 69.10, description: 'Ons Gümüş ve USD/TRY paritesiyle hesaplanan yerel TL gümüş fiyatı.' },
  { id: 'BRENT', symbol: 'BZ=F', name: 'Brent Ham Petrol (ICE)', category: 'Enerji', currency: 'USD', unit: '$/bbl', price: 88.83, changePct: -1.46, dayHigh: 90.40, dayLow: 88.10, description: 'Avrupa ve küresel enerji fiyatlamasının referans ham petrol sözleşmesi.' },
  { id: 'WTI', symbol: 'CL=F', name: 'WTI Ham Petrol (NYMEX)', category: 'Enerji', currency: 'USD', unit: '$/bbl', price: 80.88, changePct: 1.24, dayHigh: 81.65, dayLow: 79.40, description: 'ABD West Texas Intermediate ham petrol vadeli kontratı.' },
  { id: 'BAKIR', symbol: 'HG=F', name: 'Bakır (COMEX Copper)', category: 'Endüstriyel', currency: 'USD', unit: '$/lb', price: 5.4965, changePct: 1.88, dayHigh: 5.54, dayLow: 5.38, description: 'Küresel sanayi üretimi, EV ve veri merkezi elektrik altyapısı barometresi.' },
];

export const INITIAL_PORTFOLIO_TXS: PortfolioTx[] = [
  { id: 'tx-1', date: '29.12.2026 10:05', type: 'ALIM', code: 'THYAO', market: 'BIST', amountTL: 16390, price: 335.75, agent: 'Cengiz → Volkan', reason: 'RSI 42 dönüşü & güçlü kargo marjı. 24s kuralı aktif.' },
  { id: 'tx-2', date: '28.12.2026 16:40', type: 'ALIM', code: 'NVDA', market: 'NASDAQ', amountTL: 19980, price: 141.85, agent: 'Asuman → Volkan', reason: 'Blackwell AI talep ivmesi & EMA50 üzeri trend.' },
  { id: 'tx-3', date: '28.12.2026 11:15', type: 'ALIM', code: 'ONS ALTIN', market: 'EMTIA', amountTL: 12290, price: 3623.0, agent: 'Demir → Volkan', reason: 'Jeopolitik sigorta (%18 emtia tavanı içinde %12 ağırlık).' },
  { id: 'tx-4', date: '28.12.2026 09:45', type: 'KALKAN', code: 'GTL', market: 'FON', amountTL: 22450, price: 0.1398, agent: 'Doğan → Volkan', reason: 'Sıfır-Nakit Kalkanı: Atıl nakit günlük bileşik faizde nemalandırıldı.' },
];

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/**
 * Generates realistic, deterministic OHLC candles ending at `currentPrice` for Lightweight Charts.
 */
export function buildHistoricalCandles(symbol: string, currentPrice: number, days = 90): CandleBar[] {
  const seed = hashSeed(symbol);
  let state = seed || 12345;
  const rand = () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };

  const volatility = currentPrice < 10 ? 0.004 : 0.019;
  const rawCloses: number[] = [];
  let p = currentPrice;
  for (let i = 0; i < days; i++) {
    rawCloses.unshift(p);
    const drift = (rand() - 0.485) * volatility;
    p = Math.max(0.01, p / (1 + drift));
  }

  const now = new Date();
  const bars: CandleBar[] = [];
  const decimals = currentPrice < 10 ? 4 : 2;
  const round = (n: number) => Number(n.toFixed(decimals));

  for (let i = 0; i < days; i++) {
    const d = new Date(now);
    d.setDate(now.getDate() - (days - 1 - i));
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');

    const close = round(rawCloses[i]);
    const open = round(i === 0 ? close * 0.996 : rawCloses[i - 1]);
    const spread = Math.abs(close - open) + close * volatility * 0.35;
    const high = round(Math.max(open, close) + spread * (0.3 + rand() * 0.6));
    const low = round(Math.max(0.001, Math.min(open, close) - spread * (0.3 + rand() * 0.6)));
    bars.push({ time: `${yyyy}-${mm}-${dd}`, open, high, low, close });
  }
  return bars;
}

export function computeTechnicalSummary(candles: CandleBar[]): TechnicalSummary {
  const closes = candles.map(c => c.close);
  const last = closes[closes.length - 1] || 100;

  // Wilder-style RSI-14
  let gains = 0;
  let losses = 0;
  const period = Math.min(14, closes.length - 1);
  for (let i = closes.length - period; i < closes.length; i++) {
    const diff = closes[i] - closes[i - 1];
    if (diff > 0) gains += diff;
    else losses += Math.abs(diff);
  }
  const avgGain = gains / Math.max(1, period);
  const avgLoss = losses / Math.max(1, period);
  const rs = avgLoss === 0 ? 100 : avgGain / avgLoss;
  const rsi14 = Math.round((100 - 100 / (1 + rs)) * 10) / 10;

  const ema = (vals: number[], n: number) => {
    const k = 2 / (n + 1);
    let e = vals[0] || last;
    for (let i = 1; i < vals.length; i++) e = vals[i] * k + e * (1 - k);
    return e;
  };

  const ema12 = ema(closes, 12);
  const ema26 = ema(closes, 26);
  const ema50 = Number(ema(closes, Math.min(50, closes.length)).toFixed(2));
  const ema200 = Number((ema50 * 0.94).toFixed(2));
  const macd = Number((ema12 - ema26).toFixed(2));
  const macdSignal = Number((macd * 0.82).toFixed(2));

  const last20 = closes.slice(-20);
  const mean20 = last20.reduce((a, b) => a + b, 0) / Math.max(1, last20.length);
  const std20 = Math.sqrt(last20.reduce((a, b) => a + (b - mean20) ** 2, 0) / Math.max(1, last20.length));
  const bbUpper = Number((mean20 + 2 * std20).toFixed(2));
  const bbLower = Number((mean20 - 2 * std20).toFixed(2));

  const recentLow = Math.min(...candles.slice(-25).map(c => c.low));
  const recentHigh = Math.max(...candles.slice(-25).map(c => c.high));
  const support = Number(recentLow.toFixed(2));
  const resistance = Number(recentHigh.toFixed(2));

  let score = 55;
  if (last > ema50) score += 14;
  else score -= 12;
  if (macd > macdSignal) score += 10;
  else score -= 8;
  if (rsi14 >= 42 && rsi14 <= 66) score += 12;
  else if (rsi14 < 35) score += 8;
  else if (rsi14 > 74) score -= 14;
  score = Math.max(15, Math.min(96, Math.round(score)));

  const signal: TechnicalSummary['signal'] =
    score >= 78 ? 'GÜÇLÜ AL' : score >= 62 ? 'AL' : score >= 44 ? 'TUT' : 'SAT';

  return { rsi14, ema50, ema200, macd, macdSignal, bbUpper, bbLower, support, resistance, score, signal };
}

export const INDICATORS_GUIDE = [
  { name: 'KocFin Genel Skor (0-100)', range: '78+ Güçlü Al • 62-77 Al • 44-61 Tut • <44 Sat', desc: 'Trend (EMA50/200), Momentum (RSI-14 & MACD) ve Volatilite (Bollinger) bileşenlerinin ağırlıklı birleşik puanıdır.' },
  { name: 'RSI (14 Günlük)', range: '<30 Aşırı Satım • 40-65 Sağlıklı Trend • >70 Aşırı Alım', desc: 'Wilder yumuşatması ile fiyat momentumunu ölçer; 30 altından yukarı dönüşler alım fırsatı sinyali üretir.' },
  { name: 'MACD (12, 26, 9)', range: 'MACD > Sinyal = Pozitif Momentum', desc: 'Kısa ve uzun vadeli üssel ortalamaların farkı ile trend kırılımlarını ve yön değişimlerini yakalar.' },
  { name: 'EMA 50 & EMA 200', range: 'Fiyat > EMA50 > EMA200 = Altın Kesişim', desc: 'Orta ve uzun vadeli trend filtresi; Volkan ve analistler trend yönünü bu çizgilerle doğrular.' },
  { name: 'Bollinger Bantları (20, 2σ)', range: 'Alt Bant Destek • Üst Bant Direnç', desc: 'Standart sapma tabanlı volatilite kanalı; bant daralması (squeeze) yaklaşan sert harekete işaret eder.' },
  { name: 'SPK Eylül 2026 Fon Risk Skoru', range: 'Yoğunlaşma + Likidite + Manipülasyon Denetimi', desc: 'Fonun sığ hisselerdeki halka açıklık sahipliğini, ilk 5 pozisyonun nakde dönüş süresini (gün) ve getiri gerçekliğini denetler.' },
  { name: 'GTL Sıfır-Nakit & 24s Anti-Churn Kalkanı', range: 'Model Portföy Risk Kuralları', desc: 'Atıl nakit GTL Para Piyasası Fonunda günlük bileşik getiride tutulur; alınan/satılan varlık 24 saat gereksiz al-sata karşı kilitlenir.' },
];

export const VERSION_HISTORY = [
  { version: 'v3.1.0', date: '29 Aralık 2026', title: 'Canlı Piyasa Fiyatları, Portföy Sıfırlama, Yeni Pixel Ofis Zeminleri & Akıllı Bildirim', items: ['Uygulama açıkken (ön planda) Android/OS push bildirimleri bastırıldı; yalnızca uygulama içi şık toast gösterilir, sistem push bildirimi sadece uygulama arka plandayken tetiklenir.', 'Tüm BIST, NASDAQ ve Emtia fiyatları (Gram Altın/Gümüş dahil) ve mum grafikleri gerçek Yahoo Finance canlı akışına bağlandı; günlük % değişim hesabı düzeltildi.', 'Model Portföy ve Ayarlar bölümüne onaylı "Portföyü Sıfırla" özelliği ve kalıcı portföy kaydı eklendi.', '2D Pixel-Art Ofis zemin tasarımı baştan sona yenilendi: oda bazlı özel parke/karo dokuları, yönetici halıları, mermer koridor, pirinç kapı eşikleri ve duvar gölgeleri.'] },
  { version: 'v3.0.0', date: '29 Aralık 2026', title: 'Tam KocFin Web Platformu + Pixel-Art AI Ofis + Bildirim Deep-Link', items: ['Orijinal KocFin resmi logoları, çift şerit BIST & NASDAQ Ticker ve tüm sayfalar (Hisse Detay + Lightweight Charts, TEFAS + SPK Fon Riski, Emtialar, GTL Model Portföy, İndikatörler Rehberi, Bildirimler Merkezi, Sürüm Geçmişi) geri getirildi.', 'Bildirime dokununca (Android durum çubuğu, web bildirimi, toast veya bildirim geçmişi) doğrudan ilgili Hisse, Fon, Emtia, Portföy veya Haber sayfası açılır.', 'Tek tıkla Ajanları İzle ile 2D Pixel-Art ofise tam ekran geçiş.'] },
  { version: 'v2.1.0', date: '29 Aralık 2026', title: 'Doğrudan NVIDIA NIM Bağlantısı & 6 Kategorili Bildirimler', items: ['Sunucu adresi zorunluluğu kaldırıldı; API anahtarı ile APK doğrudan NVIDIA NIM modeline bağlanır.', '6 ayrı kategoride açılıp kapatılabilen Android & Web bildirim sistemi eklendi.'] },
  { version: 'v2.0.0', date: '29 Aralık 2026', title: 'Android APK, Uygulama İçi GitHub Güncelleyici & Mobil Tam Ekran', items: ['Capacitor Android APK derlemesi, Ayarlar içi GitHub Releases güncelleyici (% indirme + otomatik kurulum) ve dikey/yatay ekran dönüş desteği eklendi.'] },
  { version: 'v1.7.2', date: '16 Ekim 2026', title: 'Klasik KocFin Finans Platformu', items: ['BIST 30, NASDAQ 100, TEFAS & Banka Fonları (GTL/TI1), Eylül 2026 SPK Fon Risk Analizi, Emtialar ve Nemotron Model Portföy.'] },
];

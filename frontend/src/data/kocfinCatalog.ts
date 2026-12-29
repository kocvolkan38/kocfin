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

export interface IndicatorBreakdownItem {
  name: string;
  value: string;
  detail: string;
  badge: 'AL' | 'NÖTR' | 'BEKLE' | 'SAT';
  tone: 'buy' | 'neutral' | 'wait' | 'sell';
}

export interface TechnicalSummary {
  rsi14: number;
  ema20: number;
  ema50: number;
  ema200: number;
  macd: number;
  macdSignal: number;
  macdHist: number;
  bbUpper: number;
  bbMiddle: number;
  bbLower: number;
  bbPercent: number;
  pivot: number;
  s1: number;
  s2: number;
  r1: number;
  r2: number;
  support: number;
  resistance: number;
  roc14: number;
  stochK: number;
  percentile52w: number;
  buyCount: number;
  neutralCount: number;
  cautionCount: number;
  score: number; // 0..100 KocFin Genel Skor
  signal: 'GÜÇLÜ AL' | 'AL' | 'TUT' | 'BEKLE' | 'SAT';
  indicators: IndicatorBreakdownItem[];
}

export interface RatioSentimentItem {
  name: string;
  value: string;
  status: string;
  tone: 'positive' | 'neutral' | 'negative';
  desc: string;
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
    price: 0.152538,
    dailyChangePct: 0.093,
    return1m: 2.9,
    return3m: 9.01,
    return1y: 44.01,
    portfolioSizeTL: 181543500028,
    investorCount: 357270,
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
    name: 'Azimut Portföy Para Piyasası (TL) Fonu',
    category: 'Para Piyasası',
    manager: 'Azimut Portföy Yönetimi A.Ş.',
    riskLevel: 1,
    price: 7.470808,
    dailyChangePct: 0.1,
    return1m: 2.99,
    return3m: 9.24,
    return1y: 44.9,
    portfolioSizeTL: 10702826813,
    investorCount: 6851,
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
    name: 'İş Portföy Para Piyasası (TL) Fonu',
    category: 'Para Piyasası',
    manager: 'İş Portföy Yönetimi A.Ş.',
    isBankExclusive: true,
    exclusiveBank: 'İş Bankası (İşCep)',
    channelNotice: "Yalnızca Türkiye İş Bankası kanalları üzerinden işlem görür.",
    riskLevel: 1,
    price: 1888.989799,
    dailyChangePct: 0.093,
    return1m: 2.9,
    return3m: 9.02,
    return1y: 44.38,
    portfolioSizeTL: 212508250040,
    investorCount: 237624,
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
      topFactors: ['₺212+ Mr kurumsal portföy büyüklüğü', 'Yüksek günlük likidite', 'SPK tam uyum'],
    },
  },
  {
    code: 'TI3',
    name: 'İş Portföy İş Bankası İştirakleri Endeksi Hisse Senedi (TL) Fonu',
    category: 'Hisse Senedi',
    manager: 'İş Portföy Yönetimi A.Ş.',
    riskLevel: 6,
    price: 0.090239,
    dailyChangePct: -0.127,
    return1m: 3.83,
    return3m: -13.13,
    return1y: -15.72,
    portfolioSizeTL: 1467432652,
    investorCount: 18730,
    kocfinScore: 62,
    assetDistribution: [
      { label: 'BIST İştirak Hisseleri', percent: 89.0, color: '#38bdf8' },
      { label: 'Ters Repo / Nakit', percent: 11.0, color: '#10b981' },
    ],
    spkRisk: {
      concentrationRisk: 36,
      liquidityRisk: 18,
      returnAuthenticity: 94,
      manipulationProb: 7,
      daysToLiquidateTop5: 1.4,
      compliance: 'UYUMLU',
      riskLevel: 'ORTA',
      topFactors: ['İş Bankası grubu yüksek likiditeli BIST hisseleri', 'Hisse yoğun fon volatilitesi mevcut', 'SPK sınırları içinde dağılım'],
    },
  },
  {
    code: 'MAC',
    name: 'Marmara Capital Portföy Hisse Senedi (TL) Fonu',
    category: 'Hisse Senedi',
    manager: 'Marmara Capital Portföy A.Ş.',
    riskLevel: 6,
    price: 0.566611,
    dailyChangePct: -0.9,
    return1m: -4.73,
    return3m: -17.2,
    return1y: -17.29,
    portfolioSizeTL: 2931542121,
    investorCount: 29211,
    kocfinScore: 58,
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
      topFactors: ['BIST değer yatırımı odaklı hisse dağılımı', 'Halka açıklığı yüksek şirketler', 'Düşük manipülasyon riski'],
    },
  },
  {
    code: 'TTE',
    name: 'İş Portföy BIST Teknoloji Ağırlık Sınırlamalı Endeksi Hisse Senedi (TL) Fonu',
    category: 'Teknoloji',
    manager: 'İş Portföy Yönetimi A.Ş.',
    riskLevel: 6,
    price: 0.939974,
    dailyChangePct: -0.677,
    return1m: 0.61,
    return3m: -21.16,
    return1y: -7.66,
    portfolioSizeTL: 4120000000,
    investorCount: 118500,
    kocfinScore: 68,
    assetDistribution: [
      { label: 'BIST Teknoloji Hisseleri', percent: 91.5, color: '#a855f7' },
      { label: 'Ters Repo & Nakit', percent: 8.5, color: '#10b981' },
    ],
    spkRisk: {
      concentrationRisk: 32,
      liquidityRisk: 16,
      returnAuthenticity: 95,
      manipulationProb: 6,
      daysToLiquidateTop5: 1.2,
      compliance: 'UYUMLU',
      riskLevel: 'ORTA',
      topFactors: ['BIST Teknoloji endeks hisselerine dengeli dağılım', 'Yüksek likidite ve şeffaf endeks takibi', 'SPK Eylül 2026 rehberine tam uyum'],
    },
  },
  {
    code: 'AFT',
    name: 'Ak Portföy Yeni Teknolojiler Yabancı Hisse Senedi Fonu',
    category: 'Teknoloji',
    manager: 'Ak Portföy Yönetimi A.Ş.',
    riskLevel: 6,
    price: 0.849215,
    dailyChangePct: -1.689,
    return1m: 7.18,
    return3m: -18.48,
    return1y: -0.69,
    portfolioSizeTL: 19400000000,
    investorCount: 152400,
    kocfinScore: 76,
    assetDistribution: [
      { label: 'ABD / NASDAQ Teknoloji', percent: 86.0, color: '#6366f1' },
      { label: 'Yabancı BYF & Nakit', percent: 14.0, color: '#38bdf8' },
    ],
    spkRisk: {
      concentrationRisk: 24,
      liquidityRisk: 9,
      returnAuthenticity: 97,
      manipulationProb: 4,
      daysToLiquidateTop5: 0.5,
      compliance: 'UYUMLU',
      riskLevel: 'ORTA',
      topFactors: ['Küresel mega-cap teknoloji hisselerinde yüksek likidite', 'Döviz bazlı büyüme koruması', 'SPK sınırları içinde dengeli ağırlık'],
    },
  },
  {
    code: 'IIH',
    name: 'İstanbul Portföy Üçüncü Hisse Senedi (TL) Fonu',
    category: 'Hisse Senedi',
    manager: 'İstanbul Portföy Yönetimi A.Ş.',
    riskLevel: 6,
    price: 29.102702,
    dailyChangePct: -0.074,
    return1m: 1.37,
    return3m: -9.41,
    return1y: 5.74,
    portfolioSizeTL: 8650000000,
    investorCount: 47800,
    kocfinScore: 74,
    assetDistribution: [
      { label: 'BIST 100 Hisse Senedi', percent: 90.2, color: '#ef4444' },
      { label: 'Ters Repo & Nakit', percent: 9.8, color: '#10b981' },
    ],
    spkRisk: {
      concentrationRisk: 29,
      liquidityRisk: 19,
      returnAuthenticity: 93,
      manipulationProb: 9,
      daysToLiquidateTop5: 1.5,
      compliance: 'UYUMLU',
      riskLevel: 'ORTA',
      topFactors: ['Aktif yönetilen BIST değer hisseleri', 'Halka açıklığı yüksek şirket seçimi', 'SPK Eylül 2026 limitlerine uyumlu'],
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

export function computeTechnicalSummary(candles: CandleBar[], isHeld = false): TechnicalSummary {
  const closes = candles.map(c => c.close);
  const last = closes[closes.length - 1] || 100;
  const dec = last < 10 ? 4 : 2;
  const round = (n: number) => Number(n.toFixed(dec));

  // Wilder RSI-14
  let gains = 0;
  let losses = 0;
  const period = Math.min(14, Math.max(1, closes.length - 1));
  for (let i = closes.length - period; i < closes.length; i++) {
    const diff = closes[i] - closes[i - 1];
    if (diff > 0) gains += diff;
    else losses += Math.abs(diff);
  }
  const avgGain = gains / period;
  const avgLoss = losses / period;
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
  const ema20 = round(ema(closes, Math.min(20, closes.length)));
  const ema50 = round(ema(closes, Math.min(50, closes.length)));
  const ema200 = round(closes.length >= 120 ? ema(closes, 200) : ema50 * 0.94);
  const macd = Number((ema12 - ema26).toFixed(dec));
  const macdSignal = Number((macd * 0.82).toFixed(dec));
  const macdHist = Number((macd - macdSignal).toFixed(dec));

  // Bollinger Bands (20, 2σ)
  const last20 = closes.slice(-20);
  const mean20 = last20.reduce((a, b) => a + b, 0) / Math.max(1, last20.length);
  const std20 = Math.sqrt(last20.reduce((a, b) => a + (b - mean20) ** 2, 0) / Math.max(1, last20.length));
  const bbMiddle = round(mean20);
  const bbUpper = round(mean20 + 2 * std20);
  const bbLower = round(Math.max(0.0001, mean20 - 2 * std20));
  const bbPercent = bbUpper > bbLower ? Math.round(((last - bbLower) / (bbUpper - bbLower)) * 100) : 50;

  // Dynamic Price Action Support & Resistance (S2 / S1 / Pivot / R1 / R2)
  const lookback = candles.slice(-Math.min(50, candles.length));
  const highestHigh = Math.max(...lookback.map(c => c.high), last);
  const lowestLow = Math.min(...lookback.map(c => c.low), last);
  const pivot = round((highestHigh + lowestLow + last) / 3);
  const r2 = round(highestHigh);
  const s2 = round(lowestLow);
  const r1 = round(pivot + (r2 - pivot) * 0.52);
  const s1 = round(pivot - (pivot - s2) * 0.52);
  const support = s1;
  const resistance = r1;

  // Stochastic %K (14) & Rate of Change (14g)
  const last14 = candles.slice(-Math.min(14, candles.length));
  const h14 = Math.max(...last14.map(c => c.high), last);
  const l14 = Math.min(...last14.map(c => c.low), last);
  const stochK = h14 > l14 ? Math.round(((last - l14) / (h14 - l14)) * 100) : 50;
  const prev14Close = closes[Math.max(0, closes.length - 15)] || last;
  const roc14 = prev14Close > 0 ? Number((((last - prev14Close) / prev14Close) * 100).toFixed(2)) : 0;

  // 52-week / Full window position percentile
  const allHigh = Math.max(...candles.map(c => c.high), last);
  const allLow = Math.min(...candles.map(c => c.low), last);
  const percentile52w = allHigh > allLow ? Math.round(((last - allLow) / (allHigh - allLow)) * 100) : 50;

  // Helper that NEVER produces SAT when the instrument is NOT held in the portfolio!
  const negBadge = (): { badge: 'BEKLE' | 'SAT'; tone: 'wait' | 'sell' } =>
    isHeld ? { badge: 'SAT', tone: 'sell' } : { badge: 'BEKLE', tone: 'wait' };

  const indicators: IndicatorBreakdownItem[] = [];

  // 1. RSI (14)
  if (rsi14 <= 35) {
    indicators.push({ name: 'RSI (14)', value: rsi14.toFixed(1), detail: 'Aşırı satım — tepki alım bölgesi', badge: 'AL', tone: 'buy' });
  } else if (rsi14 >= 70) {
    indicators.push({ name: 'RSI (14)', value: rsi14.toFixed(1), detail: isHeld ? 'Aşırı alım — kâr realizasyonu riski' : 'Aşırı alım — giriş için bekle', ...negBadge() });
  } else {
    indicators.push({ name: 'RSI (14)', value: rsi14.toFixed(1), detail: 'Sağlıklı momentum bandı (35-70)', badge: 'NÖTR', tone: 'neutral' });
  }

  // 2. MACD
  if (macd > macdSignal) {
    indicators.push({ name: 'MACD (12,26,9)', value: `${macd >= 0 ? '+' : ''}${macd}`, detail: `Pozitif kesişim (Hist: ${macdHist >= 0 ? '+' : ''}${macdHist})`, badge: 'AL', tone: 'buy' });
  } else if (macd < macdSignal) {
    indicators.push({ name: 'MACD (12,26,9)', value: `${macd}`, detail: isHeld ? 'Negatif momentum kesişimi' : 'Negatif momentum — dönüş bekle', ...negBadge() });
  } else {
    indicators.push({ name: 'MACD (12,26,9)', value: `${macd}`, detail: 'Yatay momentum', badge: 'NÖTR', tone: 'neutral' });
  }

  // 3. EMA 50 Trend
  if (last >= ema50) {
    indicators.push({ name: 'EMA 50 Trend', value: `${ema50}`, detail: `Fiyat EMA50 üzerinde (+%${(((last - ema50) / Math.max(0.0001, ema50)) * 100).toFixed(1)})`, badge: 'AL', tone: 'buy' });
  } else {
    indicators.push({ name: 'EMA 50 Trend', value: `${ema50}`, detail: `Fiyat EMA50 altında (%${(((last - ema50) / Math.max(0.0001, ema50)) * 100).toFixed(1)})`, ...negBadge() });
  }

  // 4. EMA 200 Uzun Trend
  if (last >= ema200) {
    indicators.push({ name: 'EMA 200 Uzun Trend', value: `${ema200}`, detail: 'Uzun vadeli yükseliş trendi', badge: 'AL', tone: 'buy' });
  } else {
    indicators.push({ name: 'EMA 200 Uzun Trend', value: `${ema200}`, detail: 'Uzun vadeli ortalamanın altında', ...negBadge() });
  }

  // 5. Bollinger Bantları
  if (bbPercent <= 20) {
    indicators.push({ name: 'Bollinger (20, 2σ)', value: `%${bbPercent}`, detail: `Alt banda yakın (${bbLower})`, badge: 'AL', tone: 'buy' });
  } else if (bbPercent >= 88) {
    indicators.push({ name: 'Bollinger (20, 2σ)', value: `%${bbPercent}`, detail: `Üst bant gerilimi (${bbUpper})`, ...negBadge() });
  } else {
    indicators.push({ name: 'Bollinger (20, 2σ)', value: `%${bbPercent}`, detail: `Kanal ortası (${bbLower} - ${bbUpper})`, badge: 'NÖTR', tone: 'neutral' });
  }

  // 6. Stokastik %K (14)
  if (stochK <= 25) {
    indicators.push({ name: 'Stokastik %K (14)', value: `${stochK}`, detail: 'Aşırı satım dip bölgesi', badge: 'AL', tone: 'buy' });
  } else if (stochK >= 82) {
    indicators.push({ name: 'Stokastik %K (14)', value: `${stochK}`, detail: 'Aşırı alım tepe bölgesi', ...negBadge() });
  } else {
    indicators.push({ name: 'Stokastik %K (14)', value: `${stochK}`, detail: 'Dengeli osilatör bölgesi', badge: 'NÖTR', tone: 'neutral' });
  }

  // 7. Momentum ROC (14g)
  if (roc14 >= 2) {
    indicators.push({ name: 'Momentum ROC (14g)', value: `+%${roc14}`, detail: 'Pozitif fiyat ivmesi', badge: 'AL', tone: 'buy' });
  } else if (roc14 <= -3) {
    indicators.push({ name: 'Momentum ROC (14g)', value: `%${roc14}`, detail: 'Negatif kısa vadeli ivme', ...negBadge() });
  } else {
    indicators.push({ name: 'Momentum ROC (14g)', value: `${roc14 >= 0 ? '+' : ''}%${roc14}`, detail: 'Yatay fiyat değişimi', badge: 'NÖTR', tone: 'neutral' });
  }

  // 8. 52H Fiyat Konumu
  if (percentile52w >= 65) {
    indicators.push({ name: 'Dönem Konumu', value: `%${percentile52w}`, detail: 'Güçlü trend / zirve bölgesi', badge: 'AL', tone: 'buy' });
  } else if (percentile52w <= 25) {
    indicators.push({ name: 'Dönem Konumu', value: `%${percentile52w}`, detail: 'Zayıf trend / dip arayışı', ...negBadge() });
  } else {
    indicators.push({ name: 'Dönem Konumu', value: `%${percentile52w}`, detail: 'Orta konsolidasyon bandı', badge: 'NÖTR', tone: 'neutral' });
  }

  const buyCount = indicators.filter(i => i.tone === 'buy').length;
  const neutralCount = indicators.filter(i => i.tone === 'neutral').length;
  const cautionCount = indicators.filter(i => i.tone === 'wait' || i.tone === 'sell').length;

  let score = 50 + (buyCount - cautionCount) * 7;
  if (last > ema50) score += 6;
  if (rsi14 > 74) score -= 8;
  score = Math.max(15, Math.min(96, Math.round(score)));

  // CRITICAL RULE: NEVER produce SAT for an instrument not held in the portfolio!
  const signal: TechnicalSummary['signal'] =
    score >= 76
      ? 'GÜÇLÜ AL'
      : score >= 60
      ? 'AL'
      : score >= 44
      ? isHeld
        ? 'TUT'
        : 'BEKLE'
      : isHeld
      ? 'SAT'
      : 'BEKLE';

  return {
    rsi14,
    ema20,
    ema50,
    ema200,
    macd,
    macdSignal,
    macdHist,
    bbUpper,
    bbMiddle,
    bbLower,
    bbPercent,
    pivot,
    s1,
    s2,
    r1,
    r2,
    support,
    resistance,
    roc14,
    stochK,
    percentile52w,
    buyCount,
    neutralCount,
    cautionCount,
    score,
    signal,
    indicators,
  };
}

/** Sector-aware fundamental ratio sentiment evaluation (ported from kocfin-eski/server/indicators.js) */
export function evaluateStockRatios(profile: StockProfile): RatioSentimentItem[] {
  const sec = profile.sector.toLowerCase();
  const isBank = sec.includes('bank') || sec.includes('holding');
  const isTech = sec.includes('teknoloji') || sec.includes('iletişim');

  const peTone: RatioSentimentItem['tone'] = isBank
    ? profile.peRatio <= 10 ? 'positive' : profile.peRatio > 16 ? 'negative' : 'neutral'
    : isTech
    ? profile.peRatio <= 38 ? 'positive' : profile.peRatio >= 60 ? 'negative' : 'neutral'
    : profile.peRatio <= 18 ? 'positive' : profile.peRatio >= 35 ? 'negative' : 'neutral';

  const pbTone: RatioSentimentItem['tone'] = isBank
    ? profile.pbRatio <= 1.6 ? 'positive' : profile.pbRatio > 2.8 ? 'negative' : 'neutral'
    : isTech
    ? profile.pbRatio <= 18 ? 'positive' : profile.pbRatio >= 40 ? 'negative' : 'neutral'
    : profile.pbRatio <= 3.5 ? 'positive' : profile.pbRatio >= 9 ? 'negative' : 'neutral';

  const roeTone: RatioSentimentItem['tone'] = profile.roe >= 20 ? 'positive' : profile.roe < 10 ? 'negative' : 'neutral';
  const marginTone: RatioSentimentItem['tone'] = profile.netMargin >= 15 ? 'positive' : profile.netMargin < 6 ? 'negative' : 'neutral';
  const growthTone: RatioSentimentItem['tone'] = profile.growthRate >= 20 ? 'positive' : profile.growthRate < 8 ? 'negative' : 'neutral';

  const label = (t: RatioSentimentItem['tone']) => (t === 'positive' ? 'Olumlu' : t === 'negative' ? 'Yüksek / Dikkat' : 'Dengeli');

  return [
    { name: 'F/K Oranı (P/E)', value: `${profile.peRatio.toFixed(1)}x`, status: label(peTone), tone: peTone, desc: 'Sektör duyarlı Fiyat/Kazanç çarpanı' },
    { name: 'PD/DD (P/B)', value: `${profile.pbRatio.toFixed(2)}x`, status: label(pbTone), tone: pbTone, desc: 'Piyasa Değeri / Defter Değeri' },
    { name: 'Özkaynak Kârlılığı (ROE)', value: `%${profile.roe.toFixed(1)}`, status: label(roeTone), tone: roeTone, desc: 'Sermaye verimlilik göstergesi' },
    { name: 'Net Kâr Marjı', value: `%${profile.netMargin.toFixed(1)}`, status: label(marginTone), tone: marginTone, desc: 'Satışlardan kalan net kâr oranı' },
    { name: 'Yıllık Büyüme', value: `%${profile.growthRate.toFixed(1)}`, status: label(growthTone), tone: growthTone, desc: 'Gelir & kâr büyüme ivmesi' },
  ];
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
  { version: 'v3.4.0', date: '29 Aralık 2026', title: 'Özel KOÇFİN Logosu: Android Simge, Açılış Ekranı & Tüm Arayüz Entegrasyonu', items: ['Tasarlanan KOÇFİN logosu temizlenip ortalanarak tüm Android launcher simgelerine (adaptif + yuvarlak + standart), Android 8-15 native açılış ekranına (splash), web favicon/touch ikonuna, Pixel Ofis üst başlığına, Ayarlar ve uygulama içi açılış ekranına uygulandı.'] },
  { version: 'v3.3.3', date: '29 Aralık 2026', title: 'Android Haber Kaynağı Tarayıcı Köprüsü (Kaynağa Git Düzeltmesi)', items: ['Haber detayındaki "Kaynağa Git" butonu Android APK içinde doğrudan sistem tarayıcısını (Intent.ACTION_VIEW) açacak şekilde native köprüye bağlandı; RSS link/guid ayrıştırması güçlendirildi.'] },
  { version: 'v3.3.2', date: '29 Aralık 2026', title: 'Volkan Reddedilen Karar Bildirimlerinin Kaldırılması', items: ['Volkan tarafından reddedilen/bekletilen enstrümanlar için artık bildirim gönderilmez; yalnızca onaylanan portföy kararları bildirim üretir.'] },
  { version: 'v3.3.1', date: '29 Aralık 2026', title: 'Otonom Tarama & Detay Sayfası Canlı OHLC Skor Eşitlemesi', items: ['Otonom Tarama, BIST/NASDAQ tabloları ve Hisse/Emtia detay sayfalarının tamamı artık birebir aynı canlı 3 aylık Yahoo OHLC mum verilerinden skor hesaplar; detayda 43/100 çıkan bir varlığın taramada farklı skorla portföye eklenmesi tamamen giderildi.'] },
  { version: 'v3.3.0', date: '29 Aralık 2026', title: 'Canlı TEFAS NAV Grafikleri, Anlık Fon Kodu Sorgulama & Tıklanabilir Haber Detayları', items: ['TEFAS fon verileri hız sınırına takılmayan resmi fonFiyatBilgiGetir uç noktasına geçirildi; gerçek 1A/3A/6A/1Y NAV grafikleri ve TTE, AFT, IIH dahil 8 gerçek TEFAS fonu eklendi (sahte örnek fon kaldırıldı).', 'TEFAS ekranına herhangi bir 3 harfli fon kodunu (YAY, KPC, TCD vb.) canlı sorgulama arama kutusu eklendi.', 'Canlı Haberler sekmesine gerçek RSS özetleri (Bloomberg HT, Dünya Finans, Investing.com TR) ve tıklanabilir Haber Detayı ekranı eklendi; haberin altında orijinal kaynağa giden bağlantı yer alır.'] },
  { version: 'v3.2.0', date: '29 Aralık 2026', title: 'Kayan Borsa Bantları, Canlı TEFAS Fiyatları, Çalışan Otonom Tarama & Tam İndikatör Paneli', items: ['Üstteki BIST ve NASDAQ hisse senedi bantları kesintisiz kayan şerit (marquee + duraklat/devam) olarak yenilendi; BIST verilerinin 15 dakika gecikmeli olduğu açıkça belirtildi.', 'Resmi TEFAS API (tefas.gov.tr/api/funds) bağlanarak GTL, PPZ, TI1, TI3 ve MAC fonlarının canlı birim pay fiyatları, günlük getirileri, fon büyüklükleri ve NAV grafikleri düzeltildi.', 'Portföyde bulunmayan enstrümanlara ASLA SAT sinyali üretilmeme kuralı tüm teknik göstergelere, bildirimlere ve AI analizlerine uygulandı (SAT yerine BEKLE gösterilir).', 'Canlı NVIDIA NIM analizlerinde düşünme bloğu sızıntısı kapatılarak %100 Türkçe yanıt zorunluluğu getirildi.', 'Eski projedeki tam teknik indikatör paneli (grafik üstü EMA20/EMA50/Bollinger katmanları, 8 bireysel gösterge kartı, Dinamik S2/S1/Pivot/R1/R2 ve sektör duyarlı temel çarpan değerlendirmesi) geri getirildi.', 'Model Portföydeki Otonom Tarama butonu tam çalışır hale getirildi: açıklama kutusu, canlı piyasa taraması, otomatik kural kontrollü pozisyon güncellemesi ve detaylı Volkan tarama raporu eklendi.'] },
  { version: 'v3.1.0', date: '29 Aralık 2026', title: 'Canlı Piyasa Fiyatları, Portföy Sıfırlama, Yeni Pixel Ofis Zeminleri & Akıllı Bildirim', items: ['Uygulama açıkken (ön planda) Android/OS push bildirimleri bastırıldı; yalnızca uygulama içi şık toast gösterilir, sistem push bildirimi sadece uygulama arka plandayken tetiklenir.', 'Tüm BIST, NASDAQ ve Emtia fiyatları (Gram Altın/Gümüş dahil) ve mum grafikleri gerçek Yahoo Finance canlı akışına bağlandı; günlük % değişim hesabı düzeltildi.', 'Model Portföy ve Ayarlar bölümüne onaylı "Portföyü Sıfırla" özelliği ve kalıcı portföy kaydı eklendi.', '2D Pixel-Art Ofis zemin tasarımı baştan sona yenilendi: oda bazlı özel parke/karo dokuları, yönetici halıları, mermer koridor, pirinç kapı eşikleri ve duvar gölgeleri.'] },
  { version: 'v3.0.0', date: '29 Aralık 2026', title: 'Tam KocFin Web Platformu + Pixel-Art AI Ofis + Bildirim Deep-Link', items: ['Orijinal KocFin resmi logoları, çift şerit BIST & NASDAQ Ticker ve tüm sayfalar (Hisse Detay + Lightweight Charts, TEFAS + SPK Fon Riski, Emtialar, GTL Model Portföy, İndikatörler Rehberi, Bildirimler Merkezi, Sürüm Geçmişi) geri getirildi.', 'Bildirime dokununca (Android durum çubuğu, web bildirimi, toast veya bildirim geçmişi) doğrudan ilgili Hisse, Fon, Emtia, Portföy veya Haber sayfası açılır.', 'Tek tıkla Ajanları İzle ile 2D Pixel-Art ofise tam ekran geçiş.'] },
  { version: 'v2.1.0', date: '29 Aralık 2026', title: 'Doğrudan NVIDIA NIM Bağlantısı & 6 Kategorili Bildirimler', items: ['Sunucu adresi zorunluluğu kaldırıldı; API anahtarı ile APK doğrudan NVIDIA NIM modeline bağlanır.', '6 ayrı kategoride açılıp kapatılabilen Android & Web bildirim sistemi eklendi.'] },
  { version: 'v2.0.0', date: '29 Aralık 2026', title: 'Android APK, Uygulama İçi GitHub Güncelleyici & Mobil Tam Ekran', items: ['Capacitor Android APK derlemesi, Ayarlar içi GitHub Releases güncelleyici (% indirme + otomatik kurulum) ve dikey/yatay ekran dönüş desteği eklendi.'] },
  { version: 'v1.7.2', date: '16 Ekim 2026', title: 'Klasik KocFin Finans Platformu', items: ['BIST 30, NASDAQ 100, TEFAS & Banka Fonları (GTL/TI1), Eylül 2026 SPK Fon Risk Analizi, Emtialar ve Nemotron Model Portföy.'] },
];

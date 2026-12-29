/**
 * KocFin Live Market & OHLC Candles Service
 * - Self-hosted Web: uses /api/prices & /api/candles/{symbol}
 * - Android APK: calls Yahoo Finance v8 Chart API directly via CapacitorHttp (zero CORS, 100% live)
 * - GitHub Pages / Static Web: fetches live Yahoo Finance via CORS-friendly proxy fallback chain
 */

import { CapacitorHttp } from '@capacitor/core';
import { isNativeAndroid } from '../config/appMeta';
import type { MarketPriceItem } from '../types';
import type { CandleBar } from '../data/kocfinCatalog';

interface SymbolDef {
  local: string;
  yahoo: string;
  name: string;
  market: 'BIST' | 'NASDAQ' | 'EMTIA' | 'FX';
  currency: 'TRY' | 'USD';
}

export const LIVE_SYMBOL_DEFS: SymbolDef[] = [
  { local: 'THYAO', yahoo: 'THYAO.IS', name: 'Türk Hava Yolları', market: 'BIST', currency: 'TRY' },
  { local: 'ASELS', yahoo: 'ASELS.IS', name: 'Aselsan Elektronik', market: 'BIST', currency: 'TRY' },
  { local: 'KCHOL', yahoo: 'KCHOL.IS', name: 'Koç Holding', market: 'BIST', currency: 'TRY' },
  { local: 'BIMAS', yahoo: 'BIMAS.IS', name: 'BİM Birleşik Mağazalar', market: 'BIST', currency: 'TRY' },
  { local: 'GARAN', yahoo: 'GARAN.IS', name: 'Garanti BBVA', market: 'BIST', currency: 'TRY' },
  { local: 'TUPRS', yahoo: 'TUPRS.IS', name: 'Tüpraş Rafinerileri', market: 'BIST', currency: 'TRY' },
  { local: 'EREGL', yahoo: 'EREGL.IS', name: 'Ereğli Demir Çelik', market: 'BIST', currency: 'TRY' },
  { local: 'NVDA', yahoo: 'NVDA', name: 'NVIDIA Corporation', market: 'NASDAQ', currency: 'USD' },
  { local: 'AAPL', yahoo: 'AAPL', name: 'Apple Inc.', market: 'NASDAQ', currency: 'USD' },
  { local: 'MSFT', yahoo: 'MSFT', name: 'Microsoft Corporation', market: 'NASDAQ', currency: 'USD' },
  { local: 'GOOGL', yahoo: 'GOOGL', name: 'Alphabet Inc. (Google)', market: 'NASDAQ', currency: 'USD' },
  { local: 'TSLA', yahoo: 'TSLA', name: 'Tesla, Inc.', market: 'NASDAQ', currency: 'USD' },
  { local: 'AMD', yahoo: 'AMD', name: 'Advanced Micro Devices', market: 'NASDAQ', currency: 'USD' },
  { local: 'ONS ALTIN', yahoo: 'GC=F', name: 'Altın Spot (XAU/USD)', market: 'EMTIA', currency: 'USD' },
  { local: 'ONS GÜMÜŞ', yahoo: 'SI=F', name: 'Ons Gümüş (XAG/USD)', market: 'EMTIA', currency: 'USD' },
  { local: 'BRENT', yahoo: 'BZ=F', name: 'Brent Ham Petrol', market: 'EMTIA', currency: 'USD' },
  { local: 'WTI', yahoo: 'CL=F', name: 'WTI Ham Petrol', market: 'EMTIA', currency: 'USD' },
  { local: 'BAKIR', yahoo: 'HG=F', name: 'Bakır (COMEX)', market: 'EMTIA', currency: 'USD' },
  { local: 'USDTRY', yahoo: 'USDTRY=X', name: 'Dolar / Türk Lirası', market: 'FX', currency: 'TRY' },
];

const LOCAL_TO_YAHOO: Record<string, string> = Object.fromEntries(
  LIVE_SYMBOL_DEFS.map(d => [d.local, d.yahoo])
);

const candleCache = new Map<string, { ts: number; bars: CandleBar[] }>();
const CANDLE_TTL_MS = 180_000;

async function fetchJsonWithTimeout(url: string, timeoutMs = 8000): Promise<any | null> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    const text = await res.text();
    return JSON.parse(text);
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

async function fetchYahooChart(yahooSymbol: string, range = '5d', interval = '1d'): Promise<any | null> {
  const targetUrl = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(yahooSymbol)}?interval=${interval}&range=${range}`;

  if (isNativeAndroid()) {
    try {
      const res = await CapacitorHttp.get({
        url: targetUrl,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/126.0 Mobile Safari/537.36',
          Accept: 'application/json',
        },
        connectTimeout: 9000,
        readTimeout: 9000,
      });
      if (res.status >= 200 && res.status < 300) {
        const data = typeof res.data === 'string' ? JSON.parse(res.data) : res.data;
        const result = data?.chart?.result?.[0];
        if (result) return result;
      }
    } catch {
      // fall through
    }
    return null;
  }

  // Static browser (GitHub Pages): try CORS-friendly proxies
  const proxyUrls = [
    `https://corsproxy.io/?url=${encodeURIComponent(targetUrl)}`,
    `https://api.allorigins.win/raw?url=${encodeURIComponent(targetUrl)}`,
  ];

  for (const pUrl of proxyUrls) {
    const data = await fetchJsonWithTimeout(pUrl, 7500);
    const result = data?.chart?.result?.[0];
    if (result) return result;
  }
  return null;
}

function parseQuoteFromChart(def: SymbolDef, chart: any): MarketPriceItem | null {
  const meta = chart?.meta || {};
  const closesRaw: Array<number | null> = chart?.indicators?.quote?.[0]?.close || [];
  const validCloses = closesRaw.filter((v): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0);

  const rawPrice =
    typeof meta.regularMarketPrice === 'number' && meta.regularMarketPrice > 0
      ? meta.regularMarketPrice
      : validCloses[validCloses.length - 1];

  if (!rawPrice || !Number.isFinite(rawPrice)) return null;

  const dec = rawPrice < 10 || def.market === 'FX' ? 4 : 2;
  const price = Number(rawPrice.toFixed(dec));

  // Accurate daily previous close (never rely blindly on multi-day chartPreviousClose!)
  const metaPrev = meta.previousClose || meta.regularMarketPreviousClose;
  let prevClose = price;
  if (typeof metaPrev === 'number' && metaPrev > 0) {
    prevClose = metaPrev;
  } else if (validCloses.length >= 2) {
    prevClose = validCloses[validCloses.length - 2];
  } else if (typeof meta.chartPreviousClose === 'number' && meta.chartPreviousClose > 0) {
    prevClose = meta.chartPreviousClose;
  }

  const changePct = prevClose > 0 ? Number((((price - prevClose) / prevClose) * 100).toFixed(2)) : 0;

  return {
    symbol: def.local,
    name: def.name,
    market: def.market,
    price,
    currency: def.currency,
    change_pct: changePct,
    bid: Number((price * 0.999).toFixed(dec)),
    ask: price,
  };
}

/**
 * Fetches live market quotes for all 19 instruments + derives live Gram Altın & Gram Gümüş.
 */
export async function fetchLiveMarketQuotes(): Promise<{
  quotes: Record<string, MarketPriceItem>;
  liveCount: number;
}> {
  const quotes: Record<string, MarketPriceItem> = {};
  let liveCount = 0;

  // Fetch in small parallel batches of 5 to avoid throttling
  const batchSize = 5;
  for (let i = 0; i < LIVE_SYMBOL_DEFS.length; i += batchSize) {
    const chunk = LIVE_SYMBOL_DEFS.slice(i, i + batchSize);
    const settled = await Promise.allSettled(
      chunk.map(async (def) => {
        const chart = await fetchYahooChart(def.yahoo, '5d', '1d');
        if (!chart) return null;
        return parseQuoteFromChart(def, chart);
      })
    );
    for (const s of settled) {
      if (s.status === 'fulfilled' && s.value) {
        quotes[s.value.symbol] = s.value;
        liveCount += 1;
      }
    }
  }

  // Derive live Gram Altın & Gram Gümüş in TRY
  const usdTry = quotes.USDTRY?.price;
  const fxChg = quotes.USDTRY?.change_pct ?? 0;

  if (quotes['ONS ALTIN'] && usdTry && usdTry > 0) {
    const gramGold = Number(((quotes['ONS ALTIN'].price / 31.1034768) * usdTry).toFixed(2));
    quotes['GRAM ALTIN'] = {
      symbol: 'GRAM ALTIN',
      name: 'Gram Altın (TL)',
      market: 'EMTIA',
      price: gramGold,
      currency: 'TRY',
      change_pct: Number((quotes['ONS ALTIN'].change_pct + fxChg).toFixed(2)),
      bid: Number((gramGold * 0.998).toFixed(2)),
      ask: gramGold,
    };
  }

  if (quotes['ONS GÜMÜŞ'] && usdTry && usdTry > 0) {
    const gramSilver = Number(((quotes['ONS GÜMÜŞ'].price / 31.1034768) * usdTry).toFixed(2));
    quotes['GRAM GÜMÜŞ'] = {
      symbol: 'GRAM GÜMÜŞ',
      name: 'Gram Gümüş (TL)',
      market: 'EMTIA',
      price: gramSilver,
      currency: 'TRY',
      change_pct: Number((quotes['ONS GÜMÜŞ'].change_pct + fxChg).toFixed(2)),
      bid: Number((gramSilver * 0.997).toFixed(2)),
      ask: gramSilver,
    };
  }

  return { quotes, liveCount };
}

function chartToCandles(chart: any): CandleBar[] {
  const timestamps: number[] = chart?.timestamp || [];
  const q = chart?.indicators?.quote?.[0] || {};
  const opens: Array<number | null> = q.open || [];
  const highs: Array<number | null> = q.high || [];
  const lows: Array<number | null> = q.low || [];
  const closes: Array<number | null> = q.close || [];

  const byDay = new Map<string, CandleBar>();
  for (let i = 0; i < timestamps.length; i++) {
    const cRaw = closes[i];
    if (typeof cRaw !== 'number' || !Number.isFinite(cRaw) || cRaw <= 0) continue;
    const dec = cRaw < 10 ? 4 : 2;
    const round = (n: number) => Number(n.toFixed(dec));
    const close = round(cRaw);
    const open = typeof opens[i] === 'number' && Number.isFinite(opens[i]!) ? round(opens[i]!) : close;
    const high = typeof highs[i] === 'number' && Number.isFinite(highs[i]!) ? round(highs[i]!) : Math.max(open, close);
    const low = typeof lows[i] === 'number' && Number.isFinite(lows[i]!) ? round(lows[i]!) : Math.min(open, close);
    const d = new Date(timestamps[i] * 1000);
    const dayStr = d.toISOString().slice(0, 10);
    byDay.set(dayStr, { time: dayStr, open, high, low, close });
  }

  return Array.from(byDay.values()).sort((a, b) => a.time.localeCompare(b.time));
}

export async function fetchLiveCandles(
  symbol: string,
  rangeId: '1M' | '3M' | '6M' | '1Y'
): Promise<CandleBar[] | null> {
  const upper = symbol.trim().toUpperCase();
  const yahooRange = rangeId === '1M' ? '1mo' : rangeId === '3M' ? '3mo' : rangeId === '6M' ? '6mo' : '1y';
  const cacheKey = `${upper}:${yahooRange}`;
  const cached = candleCache.get(cacheKey);
  if (cached && Date.now() - cached.ts < CANDLE_TTL_MS) {
    return cached.bars;
  }

  // 1. Try self-hosted backend /api/candles first when not on native Android
  if (!isNativeAndroid()) {
    try {
      const controller = new AbortController();
      const t = window.setTimeout(() => controller.abort(), 3000);
      const res = await fetch(`/api/candles/${encodeURIComponent(upper)}?range=${yahooRange}`, { signal: controller.signal });
      window.clearTimeout(t);
      if (res.ok && (res.headers.get('content-type') || '').includes('application/json')) {
        const data = await res.json();
        if (Array.isArray(data?.candles) && data.candles.length >= 5) {
          candleCache.set(cacheKey, { ts: Date.now(), bars: data.candles });
          return data.candles;
        }
      }
    } catch {
      // fall through to direct Yahoo
    }
  }

  // 2. TEFAS Mutual Fund live NAV history (Android direct via CapacitorHttp)
  if (['GTL', 'PPZ', 'TI1', 'TI3', 'MAC'].includes(upper)) {
    const tefasBars = await fetchDirectTefasCandles(upper, rangeId);
    if (tefasBars && tefasBars.length >= 5) {
      candleCache.set(cacheKey, { ts: Date.now(), bars: tefasBars });
      return tefasBars;
    }
    return null;
  }

  // 3. Derived Gram Altın / Gram Gümüş candles
  if (upper === 'GRAM ALTIN' || upper === 'GRAM GÜMÜŞ') {
    const metalYahoo = upper === 'GRAM ALTIN' ? 'GC=F' : 'SI=F';
    const [mChart, fxChart] = await Promise.all([
      fetchYahooChart(metalYahoo, yahooRange, '1d'),
      fetchYahooChart('USDTRY=X', yahooRange, '1d'),
    ]);
    if (!mChart || !fxChart) return null;
    const mBars = chartToCandles(mChart);
    const fxBars = chartToCandles(fxChart);
    const fxMap = new Map(fxBars.map(b => [b.time, b.close]));
    let lastFx = fxBars[fxBars.length - 1]?.close || 51.67;
    const derived = mBars.map(b => {
      const fx = fxMap.get(b.time) ?? lastFx;
      lastFx = fx;
      const mult = fx / 31.1034768;
      return {
        time: b.time,
        open: Number((b.open * mult).toFixed(2)),
        high: Number((b.high * mult).toFixed(2)),
        low: Number((b.low * mult).toFixed(2)),
        close: Number((b.close * mult).toFixed(2)),
      };
    });
    if (derived.length >= 5) {
      candleCache.set(cacheKey, { ts: Date.now(), bars: derived });
      return derived;
    }
    return null;
  }

  // 4. Standard Yahoo symbol
  const yahooSym = LOCAL_TO_YAHOO[upper];
  if (!yahooSym) return null;

  const chart = await fetchYahooChart(yahooSym, yahooRange, '1d');
  if (!chart) return null;
  const bars = chartToCandles(chart);
  if (bars.length >= 5) {
    candleCache.set(cacheKey, { ts: Date.now(), bars });
    return bars;
  }
  return null;
}

// ─── Official Live TEFAS Mutual Fund Fetcher (tefas.gov.tr/api/funds) ───

export interface LiveTefasFundQuote {
  code: string;
  name?: string;
  date?: string;
  price: number;
  dailyChangePct: number;
  return1m?: number;
  return3m?: number;
  return1y?: number;
  portfolioSizeTL?: number;
  investorCount?: number;
  source: 'tefas';
}

const TEFAS_BASE = 'https://www.tefas.gov.tr/api/funds';
const TEFAS_CODES = ['GTL', 'PPZ', 'TI1', 'TI3', 'MAC'];
const TEFAS_HEADERS = {
  Accept: 'application/json, text/plain, */*',
  'Content-Type': 'application/json',
  Origin: 'https://www.tefas.gov.tr',
  Referer: 'https://www.tefas.gov.tr/tr/fon-karsilastirma',
  'User-Agent': 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/146.0.0.0 Mobile Safari/537.36',
};

function formatYmd(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}${m}${day}`;
}

async function fetchDirectTefasCandles(code: string, rangeId: '1M' | '3M' | '6M' | '1Y'): Promise<CandleBar[] | null> {
  if (!isNativeAndroid()) return null;
  const days = rangeId === '1M' ? 32 : rangeId === '3M' ? 95 : rangeId === '6M' ? 185 : 365;
  const now = new Date();
  const past = new Date(now.getTime() - days * 86400_000);
  try {
    const resp = await CapacitorHttp.post({
      url: `${TEFAS_BASE}/fonGnlBlgSiraliGetir`,
      headers: TEFAS_HEADERS,
      data: {
        fonTipi: 'YAT',
        fonKodu: code,
        aramaMetni: null,
        fonTurKod: null,
        fonGrubu: null,
        sfonTurKod: null,
        fonTurAciklama: null,
        kurucuKod: null,
        basTarih: formatYmd(past),
        bitTarih: formatYmd(now),
        basSira: 1,
        bitSira: 400,
        dil: 'TR',
        sFonTurKod: '',
        fonKod: code,
        fonGrup: '',
        fonUnvanTip: '',
      },
      connectTimeout: 10000,
      readTimeout: 12000,
    });
    if (resp.status < 200 || resp.status >= 300) return null;
    const data = typeof resp.data === 'string' ? JSON.parse(resp.data) : resp.data;
    const rows: any[] = data?.resultList || [];
    const byDay = new Map<string, CandleBar>();
    for (const r of rows) {
      const t = String(r?.tarih || '').slice(0, 10);
      const p = Number(r?.fiyat || 0);
      if (t.length === 10 && p > 0) {
        const val = Number(p.toFixed(6));
        byDay.set(t, { time: t, open: val, high: val, low: val, close: val });
      }
    }
    return Array.from(byDay.values()).sort((a, b) => a.time.localeCompare(b.time));
  } catch {
    return null;
  }
}

export async function fetchLiveTefasFunds(): Promise<Record<string, LiveTefasFundQuote>> {
  // 1. Self-hosted backend /api/funds
  if (!isNativeAndroid()) {
    try {
      const controller = new AbortController();
      const t = window.setTimeout(() => controller.abort(), 5000);
      const res = await fetch('/api/funds', { signal: controller.signal });
      window.clearTimeout(t);
      if (res.ok && (res.headers.get('content-type') || '').includes('application/json')) {
        const data = await res.json();
        if (data?.funds && Object.keys(data.funds).length > 0) {
          return data.funds as Record<string, LiveTefasFundQuote>;
        }
      }
    } catch {
      // fall through
    }
    return {};
  }

  // 2. Android APK: direct official TEFAS API via CapacitorHttp (zero CORS!)
  const now = new Date();
  const past = new Date(now.getTime() - 14 * 86400_000);
  const startYmd = formatYmd(past);
  const endYmd = formatYmd(now);
  const out: Record<string, LiveTefasFundQuote> = {};

  await Promise.allSettled(
    TEFAS_CODES.map(async (code) => {
      try {
        const resp = await CapacitorHttp.post({
          url: `${TEFAS_BASE}/fonGnlBlgSiraliGetir`,
          headers: TEFAS_HEADERS,
          data: {
            fonTipi: 'YAT',
            fonKodu: code,
            aramaMetni: null,
            fonTurKod: null,
            fonGrubu: null,
            sfonTurKod: null,
            fonTurAciklama: null,
            kurucuKod: null,
            basTarih: startYmd,
            bitTarih: endYmd,
            basSira: 1,
            bitSira: 5,
            dil: 'TR',
            sFonTurKod: '',
            fonKod: code,
            fonGrup: '',
            fonUnvanTip: '',
          },
          connectTimeout: 9000,
          readTimeout: 10000,
        });
        if (resp.status >= 200 && resp.status < 300) {
          const data = typeof resp.data === 'string' ? JSON.parse(resp.data) : resp.data;
          const rows: any[] = data?.resultList || [];
          if (rows.length > 0) {
            const p0 = Number(rows[0].fiyat || 0);
            const p1 = rows.length > 1 ? Number(rows[1].fiyat || p0) : p0;
            if (p0 > 0) {
              out[code] = {
                code,
                name: rows[0].fonUnvan || code,
                date: rows[0].tarih || now.toISOString().slice(0, 10),
                price: Number(p0.toFixed(6)),
                dailyChangePct: p1 > 0 ? Number((((p0 - p1) / p1) * 100).toFixed(3)) : 0,
                portfolioSizeTL: Number(rows[0].portfoyBuyukluk || 0),
                investorCount: Number(rows[0].kisiSayisi || 0),
                source: 'tefas',
              };
            }
          }
        }
      } catch {
        // ignore single fund failure
      }
    })
  );

  // Enrich with 1m / 3m / 1y returns
  for (const islem of [1, 0]) {
    try {
      const resp = await CapacitorHttp.post({
        url: `${TEFAS_BASE}/fonGetiriBazliBilgiGetir`,
        headers: TEFAS_HEADERS,
        data: {
          dil: 'TR',
          fonTipi: 'YAT',
          kurucuKodu: null,
          sfonTurKod: null,
          fonTurAciklama: null,
          islem,
          fonTurKod: null,
          fonGrubu: null,
          donemGetiri1a: '1',
          donemGetiri3a: '1',
          donemGetiri6a: '1',
          donemGetiri1y: '1',
          donemGetiriyb: '1',
          donemGetiri3y: '1',
          donemGetiri5y: '1',
          basTarih: null,
          bitTarih: null,
          calismaTipi: 2,
          getiriOrani: '1',
        },
        connectTimeout: 10000,
        readTimeout: 12000,
      });
      if (resp.status >= 200 && resp.status < 300) {
        const data = typeof resp.data === 'string' ? JSON.parse(resp.data) : resp.data;
        const rows: any[] = data?.resultList || [];
        for (const r of rows) {
          const code = String(r?.fonKodu || '').toUpperCase();
          if (out[code]) {
            if (r.getiri1a != null) out[code].return1m = Number(Number(r.getiri1a).toFixed(2));
            if (r.getiri3a != null) out[code].return3m = Number(Number(r.getiri3a).toFixed(2));
            if (r.getiri1y != null) out[code].return1y = Number(Number(r.getiri1y).toFixed(2));
          }
        }
      }
    } catch {
      // ignore
    }
  }

  return out;
}

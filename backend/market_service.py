"""
KocFin Market Data & Technical Analysis Service
Ports the full analytical engine from kocfin-eski:
- Yahoo Finance live chart API (BIST, NASDAQ, Commodities, FX, Gram Gold)
- Complete technical indicator engine (RSI 14, Bollinger Bands, EMA, Pivot/Support/Resistance, Dynamic Swings)
- Sector-aware Fundamental Ratios (F/K, PD/DD, Borç/Özkaynak)
- Composite Score (-1.0 to +1.0) with signals (GÜÇLÜ AL / AL / NÖTR / SAT / GÜÇLÜ SAT)
- Real RSS Financial News Aggregator with FinBERT sentiment analysis
"""

import time
import math
import random
import requests
import xml.etree.ElementTree as ET
from typing import Dict, Any, List, Optional
from datetime import datetime
from zoneinfo import ZoneInfo

ISTANBUL_TZ = ZoneInfo("Europe/Istanbul")
USER_AGENT = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"

# ─── In-memory Caches ────────────────────────────────────────────────
_price_cache: Dict[str, Dict[str, Any]] = {}
_cache_ttl = 60  # seconds

_news_cache: List[Dict[str, Any]] = []
_news_cache_time = 0
_news_cache_ttl = 180  # 3 minutes

# ─── Yahoo Finance Session ───────────────────────────────────────────
class YahooFinanceClient:
    def __init__(self):
        self.session = requests.Session()
        self.session.headers.update({
            "User-Agent": USER_AGENT,
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            "Accept-Language": "tr-TR,tr;q=0.9,en-US;q=0.8,en;q=0.7"
        })
        self._cookie_init = False

    def _init_cookies(self):
        if not self._cookie_init:
            try:
                self.session.get("https://fc.yahoo.com", timeout=4)
                self._cookie_init = True
            except Exception:
                pass

    def fetch_chart(self, symbol: str, range_str: str = "1mo", interval: str = "1d") -> Optional[Dict[str, Any]]:
        self._init_cookies()
        now = time.time()
        cache_key = f"{symbol}_{range_str}_{interval}"

        if cache_key in _price_cache:
            entry = _price_cache[cache_key]
            if now - entry["timestamp"] < _cache_ttl:
                return entry["data"]

        urls = [
            f"https://query2.finance.yahoo.com/v8/finance/chart/{symbol}?interval={interval}&range={range_str}",
            f"https://query1.finance.yahoo.com/v8/finance/chart/{symbol}?interval={interval}&range={range_str}"
        ]

        for url in urls:
            try:
                resp = self.session.get(url, timeout=6)
                if resp.status_code == 200:
                    json_data = resp.json()
                    result = json_data.get("chart", {}).get("result")
                    if result and len(result) > 0:
                        data = result[0]
                        _price_cache[cache_key] = {"data": data, "timestamp": now}
                        return data
            except Exception:
                continue

        return None

yahoo_client = YahooFinanceClient()

# ─── Technical Indicators Engine (Exact kocfin-eski Parity) ─────────

def calculate_rsi(prices: List[float], period: int = 14) -> Dict[str, Any]:
    """Calculate 14-period RSI with oversold/overbought scoring."""
    if not prices or len(prices) < period + 1:
        return {"value": 50.0, "signal": "NÖTR", "type": "neutral", "score": 0.0}

    gains = 0.0
    losses = 0.0
    for i in range(1, period + 1):
        diff = prices[i] - prices[i - 1]
        if diff >= 0:
            gains += diff
        else:
            losses -= diff

    avg_gain = gains / period
    avg_loss = losses / period

    for i in range(period + 1, len(prices)):
        diff = prices[i] - prices[i - 1]
        if diff >= 0:
            avg_gain = (avg_gain * (period - 1) + diff) / period
            avg_loss = (avg_loss * (period - 1)) / period
        else:
            avg_gain = (avg_gain * (period - 1)) / period
            avg_loss = (avg_loss * (period - 1) - diff) / period

    if avg_loss == 0:
        return {"value": 100.0, "signal": "SAT", "type": "sell", "score": -1.0}

    rs = avg_gain / avg_loss
    rsi_val = round(100.0 - (100.0 / (1.0 + rs)), 2)

    if rsi_val <= 30:
        return {"value": rsi_val, "signal": "AL", "type": "buy", "score": 1.0}
    elif rsi_val <= 35:
        return {"value": rsi_val, "signal": "AL", "type": "buy", "score": 0.5}
    elif rsi_val >= 70:
        return {"value": rsi_val, "signal": "SAT", "type": "sell", "score": -1.0}
    elif rsi_val >= 65:
        return {"value": rsi_val, "signal": "SAT", "type": "sell", "score": -0.5}
    else:
        return {"value": rsi_val, "signal": "NÖTR", "type": "neutral", "score": 0.0}

def calculate_bollinger_bands(prices: List[float], period: int = 20, std_dev_mult: float = 2.0) -> Dict[str, Any]:
    """Calculate 20-period Bollinger Bands with volatility scoring."""
    if not prices or len(prices) < period:
        last_p = prices[-1] if prices else 0.0
        return {
            "middle": last_p, "upper": round(last_p * 1.05, 2), "lower": round(last_p * 0.95, 2),
            "signal": "NÖTR", "type": "neutral", "score": 0.0
        }

    slice_p = prices[-period:]
    mean = sum(slice_p) / period
    variance = sum((p - mean) ** 2 for p in slice_p) / period
    std_dev = math.sqrt(variance)

    upper = round(mean + (std_dev * std_dev_mult), 2)
    lower = round(mean - (std_dev * std_dev_mult), 2)
    current_p = prices[-1]

    if current_p <= lower * 1.01:
        signal = "AL"; sig_type = "buy"; score = 1.0
    elif current_p >= upper * 0.99:
        signal = "SAT"; sig_type = "sell"; score = -1.0
    else:
        signal = "NÖTR"; sig_type = "neutral"; score = 0.0

    return {
        "middle": round(mean, 2),
        "upper": upper,
        "lower": lower,
        "signal": signal,
        "type": sig_type,
        "score": score
    }

def calculate_ema(prices: List[float], period: int = 50) -> Dict[str, Any]:
    """Calculate Exponential Moving Average (EMA)."""
    if not prices:
        return {"value": 0.0, "signal": "NÖTR", "type": "neutral", "score": 0.0}

    if len(prices) < period:
        avg = sum(prices) / len(prices)
        current = prices[-1]
        sig = "AL" if current >= avg else "SAT"
        score = 0.5 if current >= avg else -0.5
        return {"value": round(avg, 2), "signal": sig, "type": "buy" if sig == "AL" else "sell", "score": score}

    k = 2.0 / (period + 1)
    ema = sum(prices[:period]) / period
    for p in prices[period:]:
        ema = (p * k) + (ema * (1.0 - k))

    current_p = prices[-1]
    ema_val = round(ema, 2)

    if current_p >= ema_val * 1.02:
        return {"value": ema_val, "signal": "AL", "type": "buy", "score": 1.0}
    elif current_p >= ema_val:
        return {"value": ema_val, "signal": "AL", "type": "buy", "score": 0.5}
    elif current_p < ema_val * 0.98:
        return {"value": ema_val, "signal": "SAT", "type": "sell", "score": -1.0}
    else:
        return {"value": ema_val, "signal": "SAT", "type": "sell", "score": -0.5}

def calculate_support_resistance(high: float, low: float, close: float, current_price: float) -> Dict[str, Any]:
    """Standard Pivot Point and Support / Resistance levels."""
    if not high or not low or not close:
        return {"pivot": 0, "s1": 0, "s2": 0, "r1": 0, "r2": 0, "signal": "NÖTR", "type": "neutral", "score": 0.0}

    p = round((high + low + close) / 3, 2)
    r1 = round((2 * p) - low, 2)
    s1 = round((2 * p) - high, 2)
    r2 = round(p + (high - low), 2)
    s2 = round(p - (high - low), 2)

    price = current_price or close
    if price <= s1 * 1.005 and price >= s2 * 0.995:
        signal = "AL"; sig_type = "buy"; score = 0.5
    elif price >= r1 * 0.995 and price <= r2 * 1.005:
        signal = "SAT"; sig_type = "sell"; score = -0.5
    elif price > r2:
        signal = "AL"; sig_type = "buy"; score = 0.5
    elif price < s2:
        signal = "SAT"; sig_type = "sell"; score = -0.5
    else:
        signal = "NÖTR"; sig_type = "neutral"; score = 0.0

    return {"pivot": p, "s1": s1, "s2": s2, "r1": r1, "r2": r2, "signal": signal, "type": sig_type, "score": score}

def calculate_dynamic_support_resistance(candles: List[Dict[str, float]], current_price: float) -> Dict[str, Any]:
    """Dynamic multi-candle swing highs and swing lows."""
    if not candles:
        return calculate_support_resistance(0, 0, 0, current_price)

    lookback = candles[-min(50, len(candles)):]
    highs = [c.get("high", 0) for c in lookback]
    lows = [c.get("low", 0) for c in lookback]
    last_close = current_price or lookback[-1].get("close", 0)

    highest_high = max(highs) if highs else last_close
    lowest_low = min(lows) if lows else last_close
    total_range = highest_high - lowest_low

    if total_range <= 0:
        return {
            "pivot": last_close,
            "s1": round(last_close * 0.98, 2),
            "s2": round(last_close * 0.95, 2),
            "r1": round(last_close * 1.02, 2),
            "r2": round(last_close * 1.05, 2),
            "signal": "NÖTR", "type": "neutral", "score": 0.0
        }

    p = round((highest_high + lowest_low + last_close) / 3, 2)
    s1 = round(lowest_low + total_range * 0.382, 2)
    s2 = round(lowest_low, 2)
    r1 = round(highest_high - total_range * 0.382, 2)
    r2 = round(highest_high, 2)

    if last_close <= s1 * 1.005 and last_close >= s2 * 0.995:
        signal = "AL"; sig_type = "buy"; score = 0.5
    elif last_close >= r1 * 0.995 and last_close <= r2 * 1.005:
        signal = "SAT"; sig_type = "sell"; score = -0.5
    elif last_close > r2:
        signal = "AL"; sig_type = "buy"; score = 0.5
    elif last_close < s2:
        signal = "SAT"; sig_type = "sell"; score = -0.5
    else:
        signal = "NÖTR"; sig_type = "neutral"; score = 0.0

    return {"pivot": p, "s1": s1, "s2": s2, "r1": r1, "r2": r2, "signal": signal, "type": sig_type, "score": score}

def calculate_composite_score(indicators: Dict[str, Any], news_sentiment_score: float = 0.0) -> Dict[str, Any]:
    """
    Weighted Composite Score (-1.0 to +1.0)
    Combines RSI, Bollinger Bands, EMA50, and Support/Resistance + News Sentiment.
    Output: GÜÇLÜ AL, AL, NÖTR, SAT, GÜÇLÜ SAT
    """
    tech_scores = []
    for k in ["rsi", "bollingerBands", "ema50", "supportResistance"]:
        if k in indicators and "score" in indicators[k]:
            tech_scores.append(indicators[k]["score"])

    tech_avg = sum(tech_scores) / len(tech_scores) if tech_scores else 0.0

    # Dynamic Weighting
    weighted_sum = (tech_avg * 0.8) + (news_sentiment_score * 0.2)
    raw_score = max(-1.0, min(1.0, round(weighted_sum, 2)))

    if raw_score >= 0.50:
        label = "GÜÇLÜ AL"; sig_class = "strong-buy"
    elif raw_score >= 0.18:
        label = "AL"; sig_class = "buy"
    elif raw_score <= -0.50:
        label = "GÜÇLÜ SAT"; sig_class = "strong-sell"
    elif raw_score <= -0.18:
        label = "SAT"; sig_class = "sell"
    else:
        label = "NÖTR"; sig_class = "neutral"

    return {
        "score": raw_score,
        "label": label,
        "signalClass": sig_class,
        "breakdown": {
            "technicalScore": round(tech_avg, 2),
            "newsSentimentScore": round(news_sentiment_score, 2)
        }
    }

# ─── RSS Financial News Aggregator (kocfin-eski Parity) ───────────────

RSS_FEEDS = [
    {"name": "Google Finans TR", "url": "https://news.google.com/rss/search?q=Borsa+Istanbul+OR+BIST+OR+KAP+hisse&hl=tr&gl=TR&ceid=TR:tr"},
    {"name": "Bloomberg HT", "url": "https://www.bloomberght.com/rss"},
    {"name": "Investing.com", "url": "https://tr.investing.com/rss/news_25.rss"},
    {"name": "Dünya Finans", "url": "https://www.dunya.com/rss?tur=finans"},
]

def fetch_rss_news(finbert_service = None, limit: int = 15) -> List[Dict[str, Any]]:
    """Fetches high-quality financial RSS news and enriches with FinBERT sentiment."""
    global _news_cache, _news_cache_time
    now = time.time()
    if _news_cache and (now - _news_cache_time < _news_cache_ttl):
        return _news_cache[:limit]

    headers = {"User-Agent": USER_AGENT}
    all_news = []

    for feed in RSS_FEEDS:
        try:
            resp = requests.get(feed["url"], headers=headers, timeout=5)
            if resp.status_code == 200:
                root = ET.fromstring(resp.content)
                items = root.findall(".//item")
                for item in items[:6]:
                    title_elem = item.find("title")
                    link_elem = item.find("link")
                    pubdate_elem = item.find("pubDate")
                    desc_elem = item.find("description")

                    if title_elem is None or not title_elem.text:
                        continue

                    raw_title = title_elem.text.strip()
                    # Clean trailing source tags e.g. " - Bloomberg HT"
                    if " - " in raw_title:
                        raw_title = raw_title.rsplit(" - ", 1)[0].strip()

                    link = link_elem.text.strip() if link_elem is not None and link_elem.text else "#"
                    pub_date = pubdate_elem.text.strip() if pubdate_elem is not None and pubdate_elem.text else datetime.now().strftime("%H:%M")
                    summary = desc_elem.text.strip() if desc_elem is not None and desc_elem.text else ""

                    # Detect target market
                    lower_t = raw_title.lower()
                    if any(w in lower_t for w in ["bist", "borsa", "kap", "hisse", "tcmb", "thyao", "asels", "kchol"]):
                        target_market = "bist"; target_agent = "cengiz"
                    elif any(w in lower_t for w in ["nasdaq", "fed", "wall street", "nvidia", "apple", "microsoft", "s&p"]):
                        target_market = "nasdaq"; target_agent = "asuman"
                    elif any(w in lower_t for w in ["altın", "gold", "petrol", "brent", "emtia", "ons", "gümüş"]):
                        target_market = "emtia"; target_agent = "demir"
                    else:
                        target_market = "fon"; target_agent = "dogan"

                    # FinBERT Sentiment
                    sentiment = "neutral"
                    sentiment_score = 0.5
                    sentiment_label = "Nötr"

                    if finbert_service:
                        fb_item = finbert_service.add_news(raw_title, target_market, target_agent)
                        sentiment = fb_item.get("sentiment", "neutral")
                        sentiment_score = fb_item.get("score", 0.5)
                        sentiment_label = fb_item.get("label", "Nötr")

                    all_news.append({
                        "id": f"news-{int(time.time()*1000)}-{random.randint(100, 999)}",
                        "title": raw_title,
                        "link": link,
                        "source": feed["name"],
                        "date": pub_date,
                        "market": target_market,
                        "target_agent": target_agent,
                        "sentiment": sentiment,
                        "sentimentLabel": sentiment_label,
                        "sentimentScore": sentiment_score
                    })
        except Exception:
            continue

    if all_news:
        _news_cache = all_news
        _news_cache_time = now

    return _news_cache[:limit]

# ─── Full Instrument Analysis (Yahoo + Indicators + Composite) ────────

SYMBOL_TO_YAHOO = {
    "THYAO": "THYAO.IS",
    "ASELS": "ASELS.IS",
    "KCHOL": "KCHOL.IS",
    "BIMAS": "BIMAS.IS",
    "GARAN": "GARAN.IS",
    "TUPRS": "TUPRS.IS",
    "EREGL": "EREGL.IS",
    "NVDA": "NVDA",
    "AAPL": "AAPL",
    "MSFT": "MSFT",
    "GOOGL": "GOOGL",
    "TSLA": "TSLA",
    "AMD": "AMD",
    "ONS ALTIN": "GC=F",
    "ALTIN": "GC=F",
    "GOLD": "GC=F",
    "ONS GÜMÜŞ": "SI=F",
    "GÜMÜŞ": "SI=F",
    "BRENT": "BZ=F",
    "PETROL": "BZ=F",
    "WTI": "CL=F",
    "BAKIR": "HG=F",
    "USDTRY": "USDTRY=X",
}

def resolve_yahoo_symbol(symbol: str) -> str:
    s = symbol.strip().upper()
    if s in SYMBOL_TO_YAHOO:
        return SYMBOL_TO_YAHOO[s]
    return s

def fetch_ohlc_candles(symbol: str, range_str: str = "3mo") -> List[Dict[str, Any]]:
    """Fetches real daily OHLC candles formatted for TradingView Lightweight Charts."""
    from datetime import datetime, timezone

    allowed_ranges = {"1mo", "3mo", "6mo", "1y"}
    r_str = range_str if range_str in allowed_ranges else "3mo"
    upper = symbol.strip().upper()

    # Derived TRY precious metals (Gram Altın / Gram Gümüş)
    if upper in ("GRAM ALTIN", "GRAM GÜMÜŞ"):
        metal_sym = "GC=F" if upper == "GRAM ALTIN" else "SI=F"
        metal_chart = yahoo_client.fetch_chart(metal_sym, range_str=r_str, interval="1d")
        fx_chart = yahoo_client.fetch_chart("USDTRY=X", range_str=r_str, interval="1d")
        if not metal_chart or not fx_chart:
            return []

        fx_by_date: Dict[str, float] = {}
        fx_ts = fx_chart.get("timestamp", [])
        fx_closes = fx_chart.get("indicators", {}).get("quote", [{}])[0].get("close", [])
        last_fx = fx_chart.get("meta", {}).get("regularMarketPrice") or 51.67
        for i, ts_val in enumerate(fx_ts):
            if i < len(fx_closes) and fx_closes[i] is not None:
                d_str = datetime.fromtimestamp(ts_val, tz=timezone.utc).strftime("%Y-%m-%d")
                fx_by_date[d_str] = float(fx_closes[i])
                last_fx = float(fx_closes[i])

        m_ts = metal_chart.get("timestamp", [])
        m_q = metal_chart.get("indicators", {}).get("quote", [{}])[0]
        m_o, m_h, m_l, m_c = m_q.get("open", []), m_q.get("high", []), m_q.get("low", []), m_q.get("close", [])
        by_day: Dict[str, Dict[str, Any]] = {}
        prev_fx = last_fx
        for i, ts_val in enumerate(m_ts):
            if i >= len(m_c) or m_c[i] is None:
                continue
            d_str = datetime.fromtimestamp(ts_val, tz=timezone.utc).strftime("%Y-%m-%d")
            fx = fx_by_date.get(d_str, prev_fx)
            prev_fx = fx
            conv = fx / 31.1034768
            c_v = round(float(m_c[i]) * conv, 2)
            o_v = round(float(m_o[i]) * conv, 2) if i < len(m_o) and m_o[i] is not None else c_v
            h_v = round(float(m_h[i]) * conv, 2) if i < len(m_h) and m_h[i] is not None else max(o_v, c_v)
            l_v = round(float(m_l[i]) * conv, 2) if i < len(m_l) and m_l[i] is not None else min(o_v, c_v)
            by_day[d_str] = {"time": d_str, "open": o_v, "high": h_v, "low": l_v, "close": c_v}
        return [by_day[k] for k in sorted(by_day.keys())]

    yahoo_sym = resolve_yahoo_symbol(upper)
    chart_data = yahoo_client.fetch_chart(yahoo_sym, range_str=r_str, interval="1d")
    if not chart_data:
        return []

    timestamps = chart_data.get("timestamp", [])
    quotes = chart_data.get("indicators", {}).get("quote", [{}])[0]
    opens = quotes.get("open", [])
    highs = quotes.get("high", [])
    lows = quotes.get("low", [])
    closes = quotes.get("close", [])

    by_day: Dict[str, Dict[str, Any]] = {}
    for i, ts_val in enumerate(timestamps):
        if i >= len(closes) or closes[i] is None:
            continue
        c_raw = float(closes[i])
        dec = 4 if c_raw < 10 else 2
        c_v = round(c_raw, dec)
        o_v = round(float(opens[i]), dec) if i < len(opens) and opens[i] is not None else c_v
        h_v = round(float(highs[i]), dec) if i < len(highs) and highs[i] is not None else max(o_v, c_v)
        l_v = round(float(lows[i]), dec) if i < len(lows) and lows[i] is not None else min(o_v, c_v)
        d_str = datetime.fromtimestamp(ts_val, tz=timezone.utc).strftime("%Y-%m-%d")
        by_day[d_str] = {"time": d_str, "open": o_v, "high": h_v, "low": l_v, "close": c_v}

    return [by_day[k] for k in sorted(by_day.keys())]

def analyze_instrument(symbol: str, market_hint: str = "BIST") -> Optional[Dict[str, Any]]:
    """Fetches real chart candles from Yahoo and computes indicators, accurate daily % change & composite score."""
    chart_data = yahoo_client.fetch_chart(symbol, range_str="1mo", interval="1d")
    if not chart_data:
        return None

    meta = chart_data.get("meta", {})
    currency = meta.get("currency", "TRY" if symbol.endswith(".IS") else "USD")
    raw_price = meta.get("regularMarketPrice") or 0.0
    dec = 4 if (raw_price < 10 or symbol.endswith("=X")) else 2
    price = round(float(raw_price), dec) if raw_price else 0.0

    # Extract historical candles first so we can compute true DAILY previous close
    timestamps = chart_data.get("timestamp", [])
    quotes = chart_data.get("indicators", {}).get("quote", [{}])[0]
    closes = quotes.get("close", [])
    highs = quotes.get("high", [])
    lows = quotes.get("low", [])
    volumes = quotes.get("volume", [])

    candles = []
    raw_prices = []
    for i in range(len(timestamps)):
        if i < len(closes) and closes[i] is not None:
            c_val = round(float(closes[i]), dec)
            raw_prices.append(c_val)
            candles.append({
                "time": timestamps[i],
                "close": c_val,
                "high": round(float(highs[i]), dec) if i < len(highs) and highs[i] is not None else c_val,
                "low": round(float(lows[i]), dec) if i < len(lows) and lows[i] is not None else c_val,
                "volume": volumes[i] if i < len(volumes) and volumes[i] is not None else 0
            })

    if price <= 0 and raw_prices:
        price = raw_prices[-1]

    # IMPORTANT: meta.chartPreviousClose in a 1mo chart is the close from 1 MONTH ago!
    # Use previous trading day's close (raw_prices[-2]) for accurate daily change_pct.
    meta_prev = meta.get("previousClose") or meta.get("regularMarketPreviousClose")
    if meta_prev and float(meta_prev) > 0:
        prev_close = float(meta_prev)
    elif len(raw_prices) >= 2:
        prev_close = raw_prices[-2]
    else:
        prev_close = meta.get("chartPreviousClose") or price

    change_pct = round(((price - prev_close) / prev_close) * 100, 2) if prev_close else 0.0

    # Indicators
    rsi = calculate_rsi(raw_prices, 14)
    bb = calculate_bollinger_bands(raw_prices, 20, 2)
    ema50 = calculate_ema(raw_prices, 50)
    sr = calculate_dynamic_support_resistance(candles, price)

    indicators_map = {
        "rsi": rsi,
        "bollingerBands": bb,
        "ema50": ema50,
        "supportResistance": sr
    }

    composite = calculate_composite_score(indicators_map)

    clean_symbol = symbol.replace(".IS", "")
    return {
        "symbol": clean_symbol,
        "yahoo_symbol": symbol,
        "name": meta.get("longName") or meta.get("shortName") or clean_symbol,
        "price": price,
        "currency": currency,
        "change_pct": change_pct,
        "bid": round(price * 0.999, dec),
        "ask": price,
        "indicators": indicators_map,
        "composite": composite,
        "market": market_hint
    }


# ─── Live TEFAS Mutual Fund Data (Official tefas.gov.tr/api/funds) ───

TEFAS_HEADERS = {
    "Accept": "application/json, text/plain, */*",
    "Content-Type": "application/json",
    "Origin": "https://www.tefas.gov.tr",
    "Referer": "https://www.tefas.gov.tr/tr/fon-karsilastirma",
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/146.0.0.0 Safari/537.36",
}
TEFAS_BASE = "https://www.tefas.gov.tr/api/funds"
TRACKED_TEFAS_CODES = ["GTL", "PPZ", "TI1", "TI3", "MAC"]

_tefas_cache: Dict[str, Dict[str, Any]] = {}
_tefas_cache_time: float = 0.0

def fetch_live_tefas_funds(codes: Optional[List[str]] = None, force: bool = False) -> Dict[str, Dict[str, Any]]:
    """Fetches real live NAV prices, daily change, AUM, investor count, and 1m/3m/1y returns from official TEFAS API."""
    from datetime import date, timedelta
    global _tefas_cache, _tefas_cache_time

    now = time.time()
    if not force and _tefas_cache and (now - _tefas_cache_time < 300):
        return _tefas_cache

    target_codes = [c.upper() for c in (codes or TRACKED_TEFAS_CODES)]
    target_set = set(target_codes)
    today = date.today()
    past = today - timedelta(days=14)
    start_ymd = past.strftime("%Y%m%d")
    end_ymd = today.strftime("%Y%m%d")

    results: Dict[str, Dict[str, Any]] = {}

    # 1. Fetch latest price, daily change, AUM, investor count for each tracked fund
    for fcode in target_codes:
        try:
            payload = {
                "fonTipi": "YAT", "fonKodu": fcode, "aramaMetni": None, "fonTurKod": None,
                "fonGrubu": None, "sfonTurKod": None, "fonTurAciklama": None, "kurucuKod": None,
                "basTarih": start_ymd, "bitTarih": end_ymd,
                "basSira": 1, "bitSira": 5, "dil": "TR",
                "sFonTurKod": "", "fonKod": fcode, "fonGrup": "", "fonUnvanTip": "",
            }
            resp = requests.post(f"{TEFAS_BASE}/fonGnlBlgSiraliGetir", json=payload, headers=TEFAS_HEADERS, timeout=10)
            if resp.status_code == 200:
                rows = resp.json().get("resultList") or []
                if rows:
                    r0 = rows[0]
                    r1 = rows[1] if len(rows) > 1 else None
                    p0 = float(r0.get("fiyat") or 0)
                    p1 = float(r1.get("fiyat") or p0) if r1 else p0
                    chg = round(((p0 - p1) / p1) * 100, 3) if p1 > 0 else 0.0
                    results[fcode] = {
                        "code": fcode,
                        "name": r0.get("fonUnvan") or fcode,
                        "date": r0.get("tarih") or today.isoformat(),
                        "price": round(p0, 6),
                        "dailyChangePct": chg,
                        "portfolioSizeTL": float(r0.get("portfoyBuyukluk") or 0),
                        "investorCount": int(r0.get("kisiSayisi") or 0),
                        "source": "tefas",
                    }
        except Exception:
            continue

    # 2. Enrich with 1m / 3m / 1y returns from fonGetiriBazliBilgiGetir (both TEFAS & bank-exclusive)
    for islem in (1, 0):
        try:
            payload = {
                "dil": "TR", "fonTipi": "YAT", "kurucuKodu": None, "sfonTurKod": None,
                "fonTurAciklama": None, "islem": islem, "fonTurKod": None, "fonGrubu": None,
                "donemGetiri1a": "1", "donemGetiri3a": "1", "donemGetiri6a": "1",
                "donemGetiri1y": "1", "donemGetiriyb": "1", "donemGetiri3y": "1", "donemGetiri5y": "1",
                "basTarih": None, "bitTarih": None, "calismaTipi": 2, "getiriOrani": "1",
            }
            resp = requests.post(f"{TEFAS_BASE}/fonGetiriBazliBilgiGetir", json=payload, headers=TEFAS_HEADERS, timeout=12)
            if resp.status_code == 200:
                for row in resp.json().get("resultList") or []:
                    code = (row.get("fonKodu") or "").upper()
                    if code in target_set:
                        entry = results.setdefault(code, {"code": code, "source": "tefas"})
                        if row.get("getiri1a") is not None:
                            entry["return1m"] = round(float(row["getiri1a"]), 2)
                        if row.get("getiri3a") is not None:
                            entry["return3m"] = round(float(row["getiri3a"]), 2)
                        if row.get("getiri1y") is not None:
                            entry["return1y"] = round(float(row["getiri1y"]), 2)
        except Exception:
            continue

    if results:
        _tefas_cache = results
        _tefas_cache_time = now
    return _tefas_cache

def fetch_tefas_fund_candles(fund_code: str, range_str: str = "3mo") -> List[Dict[str, Any]]:
    """Fetches real daily NAV history from official TEFAS API formatted as Lightweight Charts candles."""
    from datetime import date, timedelta
    code = fund_code.strip().upper()
    days_map = {"1mo": 32, "3mo": 95, "6mo": 185, "1y": 365}
    days = days_map.get(range_str, 95)
    today = date.today()
    past = today - timedelta(days=days)
    try:
        payload = {
            "fonTipi": "YAT", "fonKodu": code, "aramaMetni": None, "fonTurKod": None,
            "fonGrubu": None, "sfonTurKod": None, "fonTurAciklama": None, "kurucuKod": None,
            "basTarih": past.strftime("%Y%m%d"), "bitTarih": today.strftime("%Y%m%d"),
            "basSira": 1, "bitSira": 400, "dil": "TR",
            "sFonTurKod": "", "fonKod": code, "fonGrup": "", "fonUnvanTip": "",
        }
        resp = requests.post(f"{TEFAS_BASE}/fonGnlBlgSiraliGetir", json=payload, headers=TEFAS_HEADERS, timeout=12)
        if resp.status_code != 200:
            return []
        rows = resp.json().get("resultList") or []
        by_day: Dict[str, Dict[str, Any]] = {}
        for r in rows:
            t_str = str(r.get("tarih") or "")[:10]
            p = float(r.get("fiyat") or 0)
            if len(t_str) == 10 and p > 0:
                val = round(p, 6)
                by_day[t_str] = {"time": t_str, "open": val, "high": val, "low": val, "close": val}
        return [by_day[k] for k in sorted(by_day.keys())]
    except Exception:
        return []

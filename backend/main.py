import os
import time
import json
import asyncio
import random
from datetime import datetime, timezone
from zoneinfo import ZoneInfo
from typing import Dict, Any, List, Optional

from fastapi import FastAPI, Request, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse, JSONResponse
from pydantic import BaseModel
from dotenv import load_dotenv

from nemotron import NemotronService, DEFAULT_MODEL
from finbert_service import finbert_service
from market_service import analyze_instrument, fetch_live_tefas_funds, fetch_ohlc_candles, fetch_rss_news, fetch_single_tefas_fund, fetch_tefas_fund_candles, calculate_composite_score, yahoo_client

load_dotenv()

app = FastAPI(title="KocFin AI Portfolio & Trading Floor API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

nemotron = NemotronService(
    api_key=os.getenv("NVIDIA_API_KEY", ""),
    model=os.getenv("NVIDIA_MODEL", DEFAULT_MODEL)
)

ISTANBUL_TZ = ZoneInfo("Europe/Istanbul")

# Persistent data directory for Office Layout & Character Profiles (Phase 3 & 4)
DATA_DIR = os.path.join(os.path.dirname(__file__), "data")
os.makedirs(DATA_DIR, exist_ok=True)
LAYOUT_FILE = os.path.join(DATA_DIR, "layout.json")
CHARACTERS_FILE = os.path.join(DATA_DIR, "characters.json")

# Simulation clock state (allows user to test different times of day)
clock_state = {
    "is_simulated": False,
    "simulated_hour": 14,
    "simulated_minute": 30,
}

def get_current_istanbul_time() -> datetime:
    now_real = datetime.now(ISTANBUL_TZ)
    if clock_state["is_simulated"]:
        return now_real.replace(
            hour=clock_state["simulated_hour"],
            minute=clock_state["simulated_minute"]
        )
    return now_real

# In-memory recent logs buffer
activity_logs: List[Dict[str, Any]] = []

def add_log(agent_id: str, agent_name: str, category: str, message: str, meta: Optional[Dict[str, Any]] = None):
    log_item = {
        "id": f"log-{int(time.time()*1000)}-{random.randint(100, 999)}",
        "timestamp": get_current_istanbul_time().strftime("%H:%M:%S"),
        "agent_id": agent_id,
        "agent_name": agent_name,
        "category": category,
        "message": message,
        "meta": meta or {}
    }
    activity_logs.append(log_item)
    if len(activity_logs) > 200:
        activity_logs.pop(0)
    return log_item


# Initial sample logs
add_log("volkan", "Volkan", "SİSTEM", "KocFin Baş Portföy Masası başlatıldı. Nemotron hazır.")
add_log("mujde", "Müjde", "HABER", "KAP ve Reuters veri terminalleri dinleniyor.")
add_log("cengiz", "Cengiz", "BIST", "Borsa İstanbul teknik indikatörleri taranıyor.")
add_log("asuman", "Asuman", "NASDAQ", "Wall Street teknoloji hisseleri takip ediliyor.")

# Real Market Prices Engine (Canlı Yahoo Finance verileriyle sürekli güncellenir)
REAL_MARKET_PRICES = {
    "THYAO": {"symbol": "THYAO", "name": "Türk Hava Yolları", "market": "BIST", "price": 335.75, "currency": "TRY", "change_pct": 0.67, "bid": 335.50, "ask": 335.75},
    "ASELS": {"symbol": "ASELS", "name": "Aselsan Elektronik", "market": "BIST", "price": 386.75, "currency": "TRY", "change_pct": 5.96, "bid": 386.50, "ask": 386.75},
    "KCHOL": {"symbol": "KCHOL", "name": "Koç Holding", "market": "BIST", "price": 181.80, "currency": "TRY", "change_pct": 2.42, "bid": 181.60, "ask": 181.80},
    "BIMAS": {"symbol": "BIMAS", "name": "BİM Birleşik Mağazalar", "market": "BIST", "price": 405.00, "currency": "TRY", "change_pct": 4.11, "bid": 404.50, "ask": 405.00},
    "GARAN": {"symbol": "GARAN", "name": "Garanti BBVA", "market": "BIST", "price": 142.90, "currency": "TRY", "change_pct": 3.33, "bid": 142.80, "ask": 142.90},
    "TUPRS": {"symbol": "TUPRS", "name": "Tüpraş Rafinerileri", "market": "BIST", "price": 356.00, "currency": "TRY", "change_pct": 1.42, "bid": 355.75, "ask": 356.00},
    "EREGL": {"symbol": "EREGL", "name": "Ereğli Demir Çelik", "market": "BIST", "price": 31.64, "currency": "TRY", "change_pct": 2.39, "bid": 31.60, "ask": 31.64},
    "NVDA": {"symbol": "NVDA", "name": "NVIDIA Corporation", "market": "NASDAQ", "price": 141.85, "currency": "USD", "change_pct": 0.01, "bid": 141.75, "ask": 141.85},
    "AAPL": {"symbol": "AAPL", "name": "Apple Inc.", "market": "NASDAQ", "price": 343.76, "currency": "USD", "change_pct": -0.55, "bid": 343.60, "ask": 343.76},
    "MSFT": {"symbol": "MSFT", "name": "Microsoft Corporation", "market": "NASDAQ", "price": 463.73, "currency": "USD", "change_pct": -0.62, "bid": 463.50, "ask": 463.73},
    "GOOGL": {"symbol": "GOOGL", "name": "Alphabet Inc.", "market": "NASDAQ", "price": 290.16, "currency": "USD", "change_pct": -0.94, "bid": 290.00, "ask": 290.16},
    "TSLA": {"symbol": "TSLA", "name": "Tesla, Inc.", "market": "NASDAQ", "price": 385.83, "currency": "USD", "change_pct": -1.95, "bid": 385.60, "ask": 385.83},
    "AMD": {"symbol": "AMD", "name": "Advanced Micro Devices", "market": "NASDAQ", "price": 484.13, "currency": "USD", "change_pct": 0.63, "bid": 484.00, "ask": 484.13},
    "ONS ALTIN": {"symbol": "ONS ALTIN", "name": "Altın Spot (XAU/USD)", "market": "EMTIA", "price": 3623.00, "currency": "USD", "change_pct": 0.55, "bid": 3622.50, "ask": 3623.00},
    "GRAM ALTIN": {"symbol": "GRAM ALTIN", "name": "Gram Altın (TL)", "market": "EMTIA", "price": 6018.50, "currency": "TRY", "change_pct": 0.60, "bid": 6012.00, "ask": 6018.50},
    "ONS GÜMÜŞ": {"symbol": "ONS GÜMÜŞ", "name": "Ons Gümüş (XAG/USD)", "market": "EMTIA", "price": 42.90, "currency": "USD", "change_pct": 3.24, "bid": 42.85, "ask": 42.90},
    "GRAM GÜMÜŞ": {"symbol": "GRAM GÜMÜŞ", "name": "Gram Gümüş (TL)", "market": "EMTIA", "price": 71.27, "currency": "TRY", "change_pct": 3.29, "bid": 71.10, "ask": 71.27},
    "BRENT": {"symbol": "BRENT", "name": "Brent Ham Petrol", "market": "EMTIA", "price": 88.83, "currency": "USD", "change_pct": -1.46, "bid": 88.75, "ask": 88.83},
    "WTI": {"symbol": "WTI", "name": "WTI Ham Petrol", "market": "EMTIA", "price": 80.88, "currency": "USD", "change_pct": 1.24, "bid": 80.80, "ask": 80.88},
    "BAKIR": {"symbol": "BAKIR", "name": "Bakır (COMEX)", "market": "EMTIA", "price": 5.4965, "currency": "USD", "change_pct": 1.88, "bid": 5.4900, "ask": 5.4965},
    "USDTRY": {"symbol": "USDTRY", "name": "Dolar / Türk Lirası", "market": "FX", "price": 51.6742, "currency": "TRY", "change_pct": 0.05, "bid": 51.6225, "ask": 51.6742},
    "GTL": {"symbol": "GTL", "name": "Garanti Portföy Birinci Para Piyasası Fonu", "market": "FON", "price": 0.152538, "currency": "TRY", "change_pct": 0.093, "bid": 0.152538, "ask": 0.152538},
    "PPZ": {"symbol": "PPZ", "name": "Azimut Portföy Para Piyasası Fonu", "market": "FON", "price": 7.470808, "currency": "TRY", "change_pct": 0.10, "bid": 7.470808, "ask": 7.470808},
    "TI1": {"symbol": "TI1", "name": "İş Portföy Para Piyasası (TL) Fonu", "market": "FON", "price": 1888.989799, "currency": "TRY", "change_pct": 0.093, "bid": 1888.989799, "ask": 1888.989799},
    "TI3": {"symbol": "TI3", "name": "İş Portföy İştirakleri Endeksi Hisse Fonu", "market": "FON", "price": 0.090239, "currency": "TRY", "change_pct": -0.127, "bid": 0.090239, "ask": 0.090239},
    "MAC": {"symbol": "MAC", "name": "Marmara Capital Hisse Senedi Fonu", "market": "FON", "price": 0.566611, "currency": "TRY", "change_pct": -0.90, "bid": 0.566611, "ask": 0.566611}
}

# Agent Real-time Thoughts Engine
agent_thoughts = {
    "volkan": {
        "current_focus": "100.000 TL portföy varlık dağılımı ve makro risk çarpanları.",
        "active_action": "BIST ve NASDAQ dengesi gözetiliyor. Seans bekleyen emirler ve 24 saat al-sat kuralları denetleniyor.",
        "market_sentiment": "TEMKİNLİ & STRATEJİK",
        "internal_monologue": "Türkiye enflasyon verileri ile ABD faiz rotasını kıyaslıyorum. 100k sermayeyi acele etmeden, risk-getiri dengesiyle büyüteceğiz.",
        "recent_activities": [
            "THYAO için 3.500 TL alım emri seans açılışı (10:00) için sıraya alındı.",
            "NVDA ve THYAO pozisyonlarında 24 saat kuralı koruması doğrulandı.",
            "Ons Altın güvenli liman ağırlığı %12 seviyesinde sabit tutuluyor."
        ]
    },
    "cengiz": {
        "current_focus": "BIST 100 9.800 direnci, havacılık (THYAO) ve savunma (ASELS) para girişleri.",
        "active_action": "Teknik göstergeler ve derinlik kademeleri taranıyor. Seans açılışı bekleniyor.",
        "market_sentiment": "POZİTİF (BOĞA)",
        "internal_monologue": "Yabancı takas oranında hafif artış var. Seans açılışında 312.25 TL seviyesi aşılırsa güçlü ralli başlayabilir.",
        "recent_activities": [
            "THYAO için 312.25 TL gerçek piyasa fiyat seviyesi analizi tamamlandı.",
            "Borsa İstanbul teknik indikatörleri taranıyor.",
            "Volkan'a havacılık çarpan raporu sunuldu."
        ]
    },
    "asuman": {
        "current_focus": "NASDAQ 100 vadeli kontratları, NVDA Blackwell çip talebi ve Apple Intelligence.",
        "active_action": "Wall Street seans akışı takip ediliyor. NVDA kâr realizasyonu 24s kuralı nedeniyle bekletiliyor.",
        "market_sentiment": "GÜÇLÜ BOĞA",
        "internal_monologue": "Yapay zeka altyapı talebi ivme kaybetmiyor. NVDA $138.45 seviyesinde ve portföyün en güçlü kalesi durumunda.",
        "recent_activities": [
            "NVDA $138.45 gerçek piyasa fiyatı doğrulandı.",
            "Fed faiz indirimi sonrasında büyüme hisseleri değerlemeleri güncellendi.",
            "Wall Street teknoloji hisseleri takip ediliyor."
        ]
    },
    "dogan": {
        "current_focus": "TCMB gecelik fonlama faizleri ve PPZ Para Piyasası Fonu bileşik getiri eğrisi.",
        "active_action": "Portföyün nakit ve likit rezervlerini risksiz %48+ faiz getirisiyle koruma planı yürütülüyor.",
        "market_sentiment": "NÖTR / GETİRİ ODAKLI",
        "internal_monologue": "Nakit tarafında duran 22.450 TL'nin atıl kalmaması gerek, PPZ fonu piyasa dalgalanmalarında mükemmel bir koruma.",
        "recent_activities": [
            "PPZ fonu 4.8215 TL birim pay fiyatı kaydedildi.",
            "Gecelik faiz getiri projeksiyonu Volkan'a aktarıldı."
        ]
    },
    "demir": {
        "current_focus": "Ons Altın (XAU/USD) 2.695$ seviyesi ve Brent Petrol jeopolitik risk primi.",
        "active_action": "Küresel merkez bankası altın rezervleri ve petrol stok raporları inceleniyor.",
        "market_sentiment": "BOĞA (GÜVENLİ LİMAN)",
        "internal_monologue": "Jeopolitik tansiyon düşmedikçe altındaki geri çekilmeler alım fırsatıdır. 100k portföyün %12'si altın zırhında.",
        "recent_activities": [
            "Ons Altın 2.695,50$ gerçek piyasa seviyesi teyit edildi.",
            "Brent petrol stok verisi etki analizi çıkarıldı."
        ]
    },
    "mujde": {
        "current_focus": "Bloomberg HT, KAP, Reuters ve Fed yetkili açıklamaları anlık veri akışı.",
        "active_action": "Piyasa terminallerinde 'faiz, bilanço, jeopolitik' anahtar kelimeleri taranıyor.",
        "market_sentiment": "HIZLI & DİKKATLİ",
        "internal_monologue": "Her an kritik bir haber düşebilir. Haberi ilk yakalayıp doğrudan Volkan ve uzman masasına teslim etmek benim işim!",
        "recent_activities": [
            "KAP ve Reuters veri terminalleri dinleniyor.",
            "Sıcak haber tarama filtreleri güncellendi."
        ]
    }
}

# Portfolio state with 100,000 TL capital, detailed holdings rationale, and rules
_TODAY = datetime.now(ISTANBUL_TZ).strftime("%d.%m.%Y")

# Asset beta values for portfolio beta calculation
ASSET_BETAS = {
    "THYAO": 1.05, "ASELS": 0.88, "KCHOL": 0.92, "BIMAS": 0.72, "GARAN": 1.15, "TUPRS": 0.95, "EREGL": 0.85,
    "NVDA": 1.62, "AAPL": 1.18, "MSFT": 1.10, "GOOGL": 1.12, "TSLA": 1.85, "AMD": 1.55,
    "ONS ALTIN": 0.12, "GRAM ALTIN": 0.14, "ONS GÜMÜŞ": 0.25, "GRAM GÜMÜŞ": 0.26, "BRENT": 0.45, "WTI": 0.48, "BAKIR": 0.60,
    "GTL": 0.02, "PPZ": 0.02, "TI3": 0.35
}

def recalculate_portfolio_beta() -> float:
    """Weighted average beta based on current holdings weights."""
    total_weight = 0.0
    weighted_beta = 0.0
    for h in portfolio_state.get("top_holdings", []):
        w = h.get("weight", 0) / 100.0
        beta = ASSET_BETAS.get(h["symbol"], 1.0)
        weighted_beta += w * beta
        total_weight += w
    if total_weight <= 0:
        return 0.02
    return round(weighted_beta / total_weight, 2)

portfolio_state = {
    "initial_capital": 100000, # 100,000 TL
    "total_value": 102450, # TL
    "cash": 22450, # TL
    "daily_pnl": 2.45, # %
    "cash_ratio": 21.9, # %
    "chart_history": [98400, 99100, 99600, 100000, 100450, 101100, 101850, 102450],
    "allocation": [
        {"name": "BIST Hisseleri", "code": "BIST", "ratio": 27.0, "target": 30.0, "agent": "Cengiz", "pnl": 3.8},
        {"name": "NASDAQ / ABD Teknoloji", "code": "NASDAQ", "ratio": 31.0, "target": 30.0, "agent": "Asuman", "pnl": 6.2},
        {"name": "Emtia & Değerli Maden", "code": "EMTIA", "ratio": 12.0, "target": 15.0, "agent": "Demir", "pnl": 1.4},
        {"name": "TEFAS / Para Piyasası Fonları", "code": "FON", "ratio": 7.5, "target": 10.0, "agent": "Doğan", "pnl": 0.9},
    ],
    "top_holdings": [
        {
            "symbol": "NVDA",
            "name": "NVIDIA Corp",
            "market": "NASDAQ",
            "weight": 21.0,
            "amount": 21500,
            "shares": 2.933,
            "currency": "USD",
            "entry_price": 141.85,
            "current_price": 141.85,
            "return": 0.0,
            "approval_date": _TODAY,
            "lock_status": "Serbest",
            "volkan_approval_reason": "Volkan'ın Onay Kararı: Yeni nesil Blackwell GPU mimarisinin bulut devlerinden aldığı rekor siparişler ve yapay zeka altyapı pazarındaki %85+ pazar payı. ABD teknoloji rotasyonunda portföyün amiral gemisi olarak onaylandı."
        },
        {
            "symbol": "THYAO",
            "name": "Türk Hava Yolları",
            "market": "BIST",
            "weight": 17.5,
            "amount": 17900,
            "shares": 53.31,
            "currency": "TRY",
            "entry_price": 335.75,
            "current_price": 335.75,
            "return": 0.0,
            "approval_date": _TODAY,
            "lock_status": "Serbest",
            "volkan_approval_reason": "Volkan'ın Onay Kararı: Güçlü yolcu doluluk oranları, kargo gelirlerindeki çift haneli büyüme ve iskontolu F/K çarpanı. BIST 100 genelinde yabancı sermaye girişinin ilk adresi."
        },
        {
            "symbol": "ONS ALTIN",
            "name": "Altın (XAU/USD)",
            "market": "EMTIA",
            "weight": 12.0,
            "amount": 12300,
            "shares": 0.0657,
            "currency": "USD",
            "entry_price": 3623.00,
            "current_price": 3623.00,
            "return": 0.0,
            "approval_date": _TODAY,
            "lock_status": "Serbest",
            "volkan_approval_reason": "Volkan'ın Onay Kararı: Küresel jeopolitik riskler ve merkez bankalarının kesintisiz fiziksel altın talebi karşısında güvenli liman sigortası."
        },
        {
            "symbol": "AAPL",
            "name": "Apple Inc",
            "market": "NASDAQ",
            "weight": 10.0,
            "amount": 10250,
            "shares": 0.577,
            "currency": "USD",
            "entry_price": 343.76,
            "current_price": 343.76,
            "return": 0.0,
            "approval_date": _TODAY,
            "lock_status": "Serbest",
            "volkan_approval_reason": "Volkan'ın Onay Kararı: Apple Intelligence ekosistemi, güçlü servis gelirleri ve istikrarlı küresel büyüme çıpası."
        },
        {
            "symbol": "ASELS",
            "name": "Aselsan Elektronik",
            "market": "BIST",
            "weight": 9.5,
            "amount": 9700,
            "shares": 25.08,
            "currency": "TRY",
            "entry_price": 386.75,
            "current_price": 386.75,
            "return": 0.0,
            "approval_date": _TODAY,
            "lock_status": "Serbest",
            "volkan_approval_reason": "Volkan'ın Onay Kararı: Rekor sipariş bakiye defteri (backlog), savunma sanayiinde yüksek yerlilik oranı ve döviz bazlı ihracat gelirleri."
        },
        {
            "symbol": "PPZ",
            "name": "Azimut Para Piyasası Fonu",
            "market": "FON",
            "weight": 7.5,
            "amount": 7700,
            "shares": 1597.0,
            "currency": "TRY",
            "entry_price": 4.8215,
            "current_price": 4.8215,
            "return": 0.0,
            "approval_date": _TODAY,
            "lock_status": "Serbest (Likit Fon)",
            "volkan_approval_reason": "Volkan'ın Onay Kararı: TCMB yüksek politika faizinin gecelik bileşik getirisiyle nakit rezervini risksiz nemalandırma ve T+0 likidite."
        }
    ],
    "pending_orders": [],
    "cooldowns": {},
    "portfolio_beta": 1.18
}



def calculate_market_and_agent_status(ist_dt: datetime) -> Dict[str, Any]:
    hour = ist_dt.hour
    minute = ist_dt.minute
    total_minutes = hour * 60 + minute

    # BIST: 10:00 - 18:00 (600 - 1080)
    bist_open = 600 <= total_minutes < 1080
    # NASDAQ: 16:30 - 23:00 (990 - 1380)
    nasdaq_open = 990 <= total_minutes < 1380
    # FON: 09:30 - 17:30 (570 - 1050)
    fon_open = 570 <= total_minutes < 1050
    # EMTIA: 09:30 - 20:00 (570 - 1200)
    emtia_open = 570 <= total_minutes < 1200

    def get_agent_shift(arr_min: int, dep_min: int, mkt_open: bool, mkt_start: int):
        if total_minutes < arr_min or total_minutes >= dep_min:
            return "OUT_OF_OFFICE" # henüz gelmedi veya çıktı
        elif arr_min <= total_minutes < mkt_start:
            return "PRE_MARKET" # hazırlık yapıyor
        elif mkt_open:
            return "ACTIVE_TRADING" # seans açık
        else:
            return "POST_MARKET" # seans bitti, kapanış bülteni hazırlıyor

    # Schedules:
    # Volkan: 09:00 - 23:30 (540 - 1410)
    volkan_status = "ACTIVE_TRADING" if 540 <= total_minutes < 1410 else "OUT_OF_OFFICE"
    
    # Cengiz (BIST): 09:30 - 18:30 (570 - 1110, market 600)
    cengiz_status = get_agent_shift(570, 1110, bist_open, 600)
    
    # Asuman (NASDAQ): 16:00 - 23:30 (960 - 1410, market 990)
    asuman_status = get_agent_shift(960, 1410, nasdaq_open, 990)
    
    # Doğan (Fon): 09:00 - 18:00 (540 - 1080, market 570)
    dogan_status = get_agent_shift(540, 1080, fon_open, 570)
    
    # Demir (Emtia): 09:00 - 20:30 (540 - 1230, market 570)
    demir_status = get_agent_shift(540, 1230, emtia_open, 570)
    
    # Müjde (Haber): 08:30 - 23:30
    mujde_status = "ACTIVE_TRADING" if 510 <= total_minutes < 1410 else "OUT_OF_OFFICE"

    # Lighting mode
    if 9 <= hour < 17:
        lighting = "DAY"
    elif 17 <= hour < 20:
        lighting = "SUNSET"
    else:
        lighting = "NIGHT"

    return {
        "time_str": ist_dt.strftime("%H:%M:%S"),
        "date_str": ist_dt.strftime("%d.%m.%Y"),
        "hour": hour,
        "minute": minute,
        "lighting": lighting,
        "markets": {
            "bist": {"name": "Borsa İstanbul", "is_open": bist_open, "hours": "10:00 - 18:00"},
            "nasdaq": {"name": "NASDAQ / NYSE", "is_open": nasdaq_open, "hours": "16:30 - 23:00"},
            "fon": {"name": "TEFAS / Fonlar", "is_open": fon_open, "hours": "09:30 - 17:30"},
            "emtia": {"name": "Emtia Piyasaları", "is_open": emtia_open, "hours": "09:30 - 20:00"},
        },
        "agents": {
            "volkan": {"name": "Volkan", "role": "Portföy Yöneticisi", "status": volkan_status, "market": "Portföy"},
            "cengiz": {"name": "Cengiz", "role": "BIST Analisti", "status": cengiz_status, "market": "BIST"},
            "asuman": {"name": "Asuman", "role": "NASDAQ Analisti", "status": asuman_status, "market": "NASDAQ"},
            "dogan": {"name": "Doğan", "role": "Fon Analisti", "status": dogan_status, "market": "TEFAS"},
            "demir": {"name": "Demir", "role": "Emtia Analisti", "status": demir_status, "market": "Emtia"},
            "mujde": {"name": "Müjde", "role": "Haberci & İstihbarat", "status": mujde_status, "market": "Genel Haber"},
        }
    }

# Pydantic models
class SettingsPayload(BaseModel):
    api_key: str
    model: Optional[str] = DEFAULT_MODEL

class ClockPayload(BaseModel):
    is_simulated: bool
    simulated_hour: Optional[int] = 14
    simulated_minute: Optional[int] = 30

class AnalyzePayload(BaseModel):
    agent_id: str
    symbol: Optional[str] = None
    custom_prompt: Optional[str] = None
    is_held: Optional[bool] = None

class NewsDispatchPayload(BaseModel):
    headline: str
    target_market: str # bist, nasdaq, emtia, fon
    impact: str # pozitif, negatif, kritik

class ArcadePayload(BaseModel):
    agent_id: str

class OfficeVisitPayload(BaseModel):
    from_agent: str
    to_agent: Optional[str] = "volkan"
    gist: str
    category: Optional[str] = "analysis"
    linger_sec: Optional[float] = 4.5

@app.get("/api/layout")
def get_office_layout():
    if os.path.exists(LAYOUT_FILE):
        try:
            with open(LAYOUT_FILE, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception:
            pass
    return {"default": True}

@app.put("/api/layout")
async def save_office_layout(request: Request):
    data = await request.json()
    with open(LAYOUT_FILE, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
    add_log("volkan", "Volkan", "OFİS DÜZENİ", "Ofis düzeni (JSON layout) güncellendi ve kaydedildi.")
    return {"success": True}

@app.post("/api/layout/reset")
def reset_office_layout():
    if os.path.exists(LAYOUT_FILE):
        os.remove(LAYOUT_FILE)
    add_log("volkan", "Volkan", "OFİS DÜZENİ", "Ofis düzeni varsayılan şablona sıfırlandı.")
    return {"success": True}

@app.get("/api/characters")
def get_character_profiles():
    if os.path.exists(CHARACTERS_FILE):
        try:
            with open(CHARACTERS_FILE, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception:
            pass
    return {"profiles": []}

@app.put("/api/characters")
async def save_character_profiles(request: Request):
    data = await request.json()
    with open(CHARACTERS_FILE, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
    add_log("volkan", "Volkan", "KADRO", "Analist karakter görünümleri ve kadro kaydedildi.")
    return {"success": True}

@app.post("/api/characters/reset")
def reset_character_profiles():
    if os.path.exists(CHARACTERS_FILE):
        os.remove(CHARACTERS_FILE)
    return {"success": True}

@app.post("/api/office/visit")
async def trigger_office_visit(payload: OfficeVisitPayload):
    ist_dt = get_current_istanbul_time()
    ev = {
        "type": "AGENT_VISIT",
        "action": {
            "kind": "visit_volkan",
            "from_agent": payload.from_agent,
            "to_agent": payload.to_agent or "volkan",
            "gist": payload.gist,
            "category": payload.category or "analysis",
            "linger_sec": payload.linger_sec or 4.5,
        },
        "thoughts": agent_thoughts,
        "timestamp": ist_dt.strftime("%H:%M:%S")
    }
    await event_queue.put(ev)
    return {"success": True}

@app.get("/api/status")
def get_status():
    ist_dt = get_current_istanbul_time()
    schedule_info = calculate_market_and_agent_status(ist_dt)
    return {
        "status": "online",
        "api_key_configured": nemotron.is_configured(),
        "model": nemotron.model,
        "clock": schedule_info,
        "is_simulated_clock": clock_state["is_simulated"],
        "thoughts": agent_thoughts,
        "prices": REAL_MARKET_PRICES
    }

@app.get("/api/prices")
def get_prices():
    return REAL_MARKET_PRICES

@app.get("/api/funds")
def get_tefas_funds():
    """Returns real live TEFAS fund NAV prices, daily %, and 1m/3m/1y returns."""
    funds = fetch_live_tefas_funds()
    return {"source": "tefas" if funds else "fallback", "funds": funds}

@app.get("/api/funds/{code}")
def get_single_tefas_fund(code: str):
    """On-demand live official TEFAS lookup for ANY 3-letter fund code (e.g. YAY, KPC, TTE, GTL)."""
    item = fetch_single_tefas_fund(code)
    if not item:
        return JSONResponse(status_code=404, content={"error": f"TEFAS fonu bulunamadı: {code.upper()}"})
    return {"source": "tefas", "fund": item}

@app.get("/api/candles/{symbol}")
def get_candles(symbol: str, range: str = "3mo"):
    """Returns real daily OHLC candles from Yahoo Finance or official TEFAS API for Lightweight Charts."""
    upper = symbol.strip().upper()
    is_tefas_code = upper in ("GTL", "PPZ", "TI1", "TTE", "AFT", "IIH", "TI3", "MAC") or (
        len(upper) == 3 and upper.isalnum() and upper not in ("AMD", "WTI")
    )
    if is_tefas_code:
        candles = fetch_tefas_fund_candles(upper, range_str=range)
        if candles:
            return {
                "symbol": upper,
                "range": range,
                "source": "tefas",
                "candles": candles,
            }
    candles = fetch_ohlc_candles(upper, range_str=range)
    return {
        "symbol": upper,
        "range": range,
        "source": "yahoo" if candles else "none",
        "candles": candles,
    }

@app.get("/api/indicators/{symbol}")
def get_indicators(symbol: str):
    """Returns technical indicators, support/resistance, and composite score for a symbol."""
    sym = symbol.upper()
    if not sym.endswith(".IS") and sym in ["THYAO", "ASELS", "KCHOL", "BIMAS", "GARAN", "EREGL", "TUPRS"]:
        sym = f"{sym}.IS"
    elif sym in ["ALTIN", "ONS", "GOLD"]:
        sym = "GC=F"
    elif sym in ["PETROL", "BRENT"]:
        sym = "BZ=F"
    
    data = analyze_instrument(sym)
    if data:
        return data
    return {"error": f"Göstergeler hesaplanamadı: {symbol}"}

@app.get("/api/agents")
def get_agents():
    return agent_thoughts

@app.get("/api/agent/{agent_id}")
def get_agent_detail(agent_id: str):
    aid = agent_id.lower()
    return {
        "agent_id": aid,
        "thoughts": agent_thoughts.get(aid, {}),
        "shift": calculate_market_and_agent_status(get_current_istanbul_time())["agents"].get(aid, {})
    }

@app.post("/api/settings")
def update_settings(payload: SettingsPayload):
    nemotron.set_api_key(payload.api_key)
    if payload.model:
        nemotron.set_model(payload.model)
    
    # Save to backend/.env
    env_path = os.path.join(os.path.dirname(__file__), ".env")
    with open(env_path, "w") as f:
        f.write(f"NVIDIA_API_KEY={payload.api_key}\n")
        f.write(f"NVIDIA_MODEL={payload.model or DEFAULT_MODEL}\n")


    test_res = nemotron.test_connection()
    add_log(
        "volkan", "Volkan", "AYARLAR",
        "NVIDIA NIM API Anahtarı güncellendi." if test_res["success"] else "API Anahtarı kaydedildi (Demo moduna geri dönebilir)."
    )
    return {
        "success": True,
        "is_configured": nemotron.is_configured(),
        "test": test_res
    }

class TestKeyPayload(BaseModel):
    api_key: Optional[str] = None
    model: Optional[str] = None

@app.post("/api/test-key")
def test_key(payload: Optional[TestKeyPayload] = None):
    key = payload.api_key if payload else None
    model = payload.model if payload else None
    return nemotron.test_connection(key_to_test=key, model_to_test=model)


@app.post("/api/clock")
def update_clock(payload: ClockPayload):
    clock_state["is_simulated"] = payload.is_simulated
    if payload.simulated_hour is not None:
        clock_state["simulated_hour"] = payload.simulated_hour
    if payload.simulated_minute is not None:
        clock_state["simulated_minute"] = payload.simulated_minute
    
    ist_dt = get_current_istanbul_time()
    info = calculate_market_and_agent_status(ist_dt)
    add_log(
        "volkan", "Volkan", "ZAMAN",
        f"Ofis saati ayarlandı: {info['time_str']} ({'Simülasyon' if clock_state['is_simulated'] else 'Gerçek TR Saati'})"
    )
    return {"success": True, "clock": info}

class PortfolioResetPayload(BaseModel):
    initial_capital: Optional[float] = 100000.0

@app.get("/api/portfolio")
def get_portfolio():
    return portfolio_state

@app.post("/api/portfolio/reset")
async def reset_portfolio(payload: Optional[PortfolioResetPayload] = None):
    cap = float(payload.initial_capital) if (payload and payload.initial_capital and payload.initial_capital >= 1000) else 100000.0
    portfolio_state["initial_capital"] = cap
    portfolio_state["total_value"] = cap
    portfolio_state["cash"] = cap
    portfolio_state["daily_pnl"] = 0.0
    portfolio_state["cash_ratio"] = 100.0
    portfolio_state["chart_history"] = [cap]
    portfolio_state["top_holdings"] = []
    portfolio_state["pending_orders"] = []
    portfolio_state["cooldowns"] = {}
    portfolio_state["portfolio_beta"] = 0.02
    portfolio_state["allocation"] = [
        {"name": "BIST Hisseleri", "code": "BIST", "ratio": 0.0, "target": 30.0, "agent": "Cengiz", "pnl": 0.0},
        {"name": "NASDAQ / ABD Teknoloji", "code": "NASDAQ", "ratio": 0.0, "target": 30.0, "agent": "Asuman", "pnl": 0.0},
        {"name": "Emtia & Değerli Maden", "code": "EMTIA", "ratio": 0.0, "target": 15.0, "agent": "Demir", "pnl": 0.0},
        {"name": "TEFAS / Para Piyasası Fonları", "code": "FON", "ratio": 0.0, "target": 10.0, "agent": "Doğan", "pnl": 0.0},
    ]
    add_log("volkan", "Volkan", "PORTFÖY SIFIRLANDI", f"Portföy ₺{cap:,.0f} GTL nakit rezervine sıfırlandı. Tüm pozisyonlar kapatıldı.")
    await event_queue.put({
        "type": "PORTFOLIO_UPDATE",
        "portfolio": portfolio_state,
        "timestamp": get_current_istanbul_time().strftime("%H:%M:%S")
    })
    return {"success": True, "portfolio": portfolio_state}

@app.get("/api/logs")
def get_logs():
    return {"logs": list(reversed(activity_logs))}

@app.post("/api/analyze")
def trigger_analysis(payload: AnalyzePayload):
    agent_id = payload.agent_id.lower()
    held_syms = {h["symbol"].upper() for h in portfolio_state.get("top_holdings", [])}
    sym_upper = payload.symbol.strip().upper() if payload.symbol else None
    is_held_flag = payload.is_held if payload.is_held is not None else (
        (sym_upper in held_syms) if sym_upper and sym_upper != "PORTFÖY" else None
    )
    res = nemotron.generate_analysis(
        agent_id=agent_id,
        context=f"Sembol: {payload.symbol}" if payload.symbol else "Genel piyasa değerlendirmesi",
        user_prompt=payload.custom_prompt,
        is_held=is_held_flag
    )
    
    agent_names = {
        "volkan": "Volkan", "cengiz": "Cengiz", "asuman": "Asuman",
        "dogan": "Doğan", "demir": "Demir", "mujde": "Müjde"
    }
    name = agent_names.get(agent_id, "Ajan")
    cat = "ANALİZ" if res.get("mode") == "live" else "SİMÜLE ANALİZ"
    add_log(agent_id, name, cat, res.get("analysis", ""), meta=res)
    return res

class ChatPayload(BaseModel):
    agent_id: str
    message: str

@app.post("/api/chat")
def agent_chat(payload: ChatPayload):
    """Direct conversation endpoint: user asks a question to a specific agent via Nemotron."""
    agent_id = payload.agent_id.lower()
    agent_names = {
        "volkan": "Volkan", "cengiz": "Cengiz", "asuman": "Asuman",
        "dogan": "Doğan", "demir": "Demir", "mujde": "Müjde"
    }
    name = agent_names.get(agent_id, "Ajan")
    
    # Build agent-specific system context
    thought = agent_thoughts.get(agent_id, {})
    context_str = (
        f"Kullanıcı sorusu: {payload.message}\n"
        f"Güncel odak: {thought.get('current_focus', '')}\n"
        f"Piyasa görüşü: {thought.get('market_sentiment', '')}"
    )
    
    res = nemotron.generate_analysis(
        agent_id=agent_id,
        context=context_str,
        user_prompt=payload.message
    )
    
    reply = res.get("analysis", "Şu an yanıt üretemiyorum, lütfen tekrar deneyin.")
    add_log(agent_id, name, "SOHBET", f"[Kullanıcı]: {payload.message[:60]} → [{name}]: {reply[:60]}")
    return {"reply": reply, "mode": res.get("mode", "demo"), "confidence": res.get("confidence", 0)}

@app.get("/api/portfolio/beta")
def get_portfolio_beta():
    beta = recalculate_portfolio_beta()
    portfolio_state["portfolio_beta"] = beta
    return {"portfolio_beta": beta, "breakdown": [
        {"symbol": h["symbol"], "weight": h["weight"], "beta": ASSET_BETAS.get(h["symbol"], 1.0)}
        for h in portfolio_state.get("top_holdings", [])
    ]}

@app.get("/api/news/feed")
def get_news_feed():
    # Ensure live RSS news (with full summaries & source links) are fetched into the feed
    try:
        fetch_rss_news(finbert_service, limit=20)
    except Exception:
        pass
    return {"feed": finbert_service.news_feed}

@app.post("/api/news/dispatch")
def dispatch_news(payload: NewsDispatchPayload):
    finbert_item = finbert_service.add_news(payload.headline, payload.target_market, "volkan")
    msg = f"[{payload.target_market.upper()}] {payload.headline} (FinBERT: {finbert_item['sentiment'].upper()} %{int(finbert_item['score']*100)})"
    log = add_log("mujde", "Müjde", "SICAK HABER", msg, meta=finbert_item)
    return {"success": True, "log": log, "finbert": finbert_item}

# Background simulation event generator for SSE
event_queue = asyncio.Queue()

SIM_NEWS_ITEMS = [
    ("Fed, faiz patikasında 25 baz puanlık indirim sinyali verdi.", "nasdaq", "asuman", "Fed signals 25 bps rate cut on monetary easing path."),
    ("BIST 100 bankacılık endeksi yabancı para girişiyle %2.8 yükseldi.", "bist", "cengiz", "BIST 100 banking index surges 2.8% driven by foreign capital inflows."),
    ("Ons Altın, küresel güvenli liman talebiyle 2.745$ direncini kırdı.", "emtia", "demir", "Gold breaks $2,745 resistance powered by global safe-haven demand."),
    ("TCMB gecelik fonlama faizinde sıkı duruşun süreceğini bildirdi.", "fon", "dogan", "CBRT affirms tight monetary policy stance on overnight lending rate."),
    ("NVIDIA, yeni nesil süperçip sevkiyatlarının başladığını açıkladı.", "nasdaq", "asuman", "NVIDIA announces kickoff of next-gen superchip deliveries and record orders."),
    ("Brent petrol stoklarında beklenmedik 3 milyon varil artış yaşandı.", "emtia", "demir", "Unexpected 3 million barrel build in crude oil stockpiles causes pullback."),
    ("THYAO yeni uçak siparişleri için anlaşma tamamlandığını duyurdu.", "bist", "cengiz", "THYAO finalizes major fleet expansion deal with new aircraft orders.")
]

async def simulation_loop():
    while True:
        await asyncio.sleep(12)
        try:
            ist_dt = get_current_istanbul_time()
            schedule = calculate_market_and_agent_status(ist_dt)

            # Strictly determine which agents are currently present in the office
            active_agents = [
                aid for aid, ainfo in schedule["agents"].items()
                if ainfo["status"] != "OUT_OF_OFFICE"
            ]

            action_type = random.choice(["news", "arcade", "analysis", "review"])
            
            if action_type == "news" and "mujde" in active_agents:
                # Pick candidates who are currently in the office
                candidates = [item for item in SIM_NEWS_ITEMS if item[2] in active_agents]
                if not candidates:
                    candidates = SIM_NEWS_ITEMS
                headline, market, target_agent, headline_en = random.choice(candidates)

                # FinBERT Turkish -> English sentiment pipeline
                finbert_item = finbert_service.add_news(headline, market, target_agent, headline_en)

                # Update thoughts
                agent_thoughts["mujde"]["current_focus"] = f"KAP/Reuters: '{headline[:38]}...' (FinBERT: {finbert_item['sentiment'].upper()})"
                agent_thoughts["mujde"]["active_action"] = f"Haber FinBERT'ten geçirildi ({finbert_item['sentiment']}). {target_agent.capitalize()} masasına iletiliyor."
                agent_thoughts["mujde"]["internal_monologue"] = f"'{headline[:30]} haberi {finbert_item['sentiment']} puanlandı. Masaya hemen yetiştirmeliyim.'"

                if target_agent in active_agents:
                    agent_thoughts[target_agent]["current_focus"] = f"Müjde'nin FinBERT bülteni: {headline[:36]}"
                    agent_thoughts[target_agent]["active_action"] = f"Haberin ({finbert_item['sentiment']}) piyasa seviyelerine etkisi hesaplanıyor."
                    agent_thoughts[target_agent]["internal_monologue"] = f"'Bu gelişmeyle {market.upper()} yön tayini netleşiyor.'"

                news_event = {
                    "type": "NEWS_DISPATCH",
                    "sender": "mujde",
                    "sender_name": "Müjde",
                    "target": target_agent if target_agent in active_agents else "volkan",
                    "target_market": market,
                    "headline": headline,
                    "finbert": finbert_item,
                    "bubble": f"Haber: {headline[:30]}... ({finbert_item['sentiment'].upper()})",
                    "thoughts": agent_thoughts,
                    "timestamp": ist_dt.strftime("%H:%M:%S")
                }
                add_log("mujde", "Müjde", "HABER İLETİMİ", f"{target_agent.capitalize()} masasına iletildi: {headline} [FinBERT: {finbert_item['sentiment'].upper()} %{int(finbert_item['score']*100)}]", meta=finbert_item)
                await event_queue.put(news_event)

            elif action_type == "arcade":
                # ONLY agents currently in office can take an arcade break!
                in_office_arcade = [aid for aid in ["mujde", "asuman", "cengiz", "dogan", "demir", "volkan"] if aid in active_agents]
                if not in_office_arcade:
                    continue
                agent_id = random.choice(in_office_arcade)
                agent_thoughts[agent_id]["current_focus"] = "KF-84 Arcade Oyun Kabini (Uzay İstilacıları modu)."
                agent_thoughts[agent_id]["active_action"] = "Mola alanında oyun oynuyor, yüksek skoru kırmaya çalışıyor 👾"
                agent_thoughts[agent_id]["internal_monologue"] = "'Biraz oyun molası zihnimi açacak, sonra tekrar seans başına döneceğim.'"

                arcade_event = {
                    "type": "ARCADE_PLAY",
                    "agent_id": agent_id,
                    "bubble": "🕹️ Mola vakti! Yüksek skor benim!",
                    "thoughts": agent_thoughts,
                    "timestamp": ist_dt.strftime("%H:%M:%S")
                }
                agent_names = {"volkan": "Volkan", "cengiz": "Cengiz", "asuman": "Asuman", "dogan": "Doğan", "demir": "Demir", "mujde": "Müjde"}
                add_log(agent_id, agent_names.get(agent_id, agent_id), "MOLA", "Arcade makinesinde mola verdi 🕹️")
                await event_queue.put(arcade_event)

            elif action_type == "analysis":
                # ONLY analysts currently in office can run analysis!
                in_office_analysts = [aid for aid in ["cengiz", "asuman", "demir", "dogan"] if aid in active_agents]
                if not in_office_analysts:
                    continue
                agent_id = random.choice(in_office_analysts)
                agent_names = {"cengiz": "Cengiz", "asuman": "Asuman", "dogan": "Doğan", "demir": "Demir"}
                name = agent_names[agent_id]
                analysis_res = nemotron.generate_analysis(agent_id, f"{name} uzmanlık alanı tarandı.")

                agent_thoughts[agent_id]["current_focus"] = f"Nemotron destekli {name} derinlik ve değerleme analizi."
                agent_thoughts[agent_id]["active_action"] = f"Rapor tamamlandı: {analysis_res.get('analysis', '')[:45]}..."
                agent_thoughts[agent_id]["internal_monologue"] = "'Hazırladığım analiz Volkan'ın portföy kararları için kilit rol oynayacak.'"

                analysis_event = {
                    "type": "ANALYSIS_UPDATE",
                    "agent_id": agent_id,
                    "agent_name": name,
                    "bubble": f"Analiz bitti: {analysis_res.get('analysis', '')[:35]}...",
                    "analysis": analysis_res,
                    "office_action": analysis_res.get("office_action"),
                    "thoughts": agent_thoughts,
                    "timestamp": ist_dt.strftime("%H:%M:%S")
                }
                add_log(agent_id, name, "ANALİZ", analysis_res.get("analysis", ""), meta=analysis_res)
                await event_queue.put(analysis_event)


            elif action_type == "review":
                now_ts = time.time()
                bist_open = schedule["markets"]["bist"]["is_open"]
                nasdaq_open = schedule["markets"]["nasdaq"]["is_open"]

                # Update remaining cooldowns
                for sym, cd in portfolio_state.get("cooldowns", {}).items():
                    elapsed = now_ts - cd["timestamp"]
                    cd["expires_in_hours"] = max(0, 24 - int(elapsed / 3600))

                # 1. Execute any pending orders whose market has now opened
                executed_orders = []
                remaining_orders = []
                for order in portfolio_state.get("pending_orders", []):
                    mkt = order["market"].lower()
                    is_mkt_open = schedule["markets"].get(mkt, {}).get("is_open", False)
                    if is_mkt_open:
                        executed_orders.append(order)
                        sym = order["symbol"]
                        portfolio_state["cooldowns"][sym] = {
                            "action": order["action"],
                            "timestamp": now_ts,
                            "expires_in_hours": 24
                        }
                        real_p = REAL_MARKET_PRICES.get(sym, {}).get("price", order.get("price", 312.25))
                        add_log("volkan", "Volkan", "EMİR GERÇEKLEŞTİ", f"{order['market']} seansı açık! Bekleyen {order['symbol']} {order['action']} emri gerçek piyasa fiyatından ({real_p} TL) uygulandı. 24 saat kuralı devreye alındı.")
                    else:
                        remaining_orders.append(order)
                portfolio_state["pending_orders"] = remaining_orders

                # Micro-tick on chart history only when holdings exist (keep flat at initial_capital after reset)
                if portfolio_state.get("top_holdings"):
                    last_val = portfolio_state["chart_history"][-1]
                    pct = (random.random() - 0.48) * 0.002
                    new_val = round(last_val * (1 + pct), 2)
                    portfolio_state["total_value"] = new_val
                    portfolio_state["chart_history"].append(new_val)
                    if len(portfolio_state["chart_history"]) > 30:
                        portfolio_state["chart_history"].pop(0)
                    init_cap = portfolio_state.get("initial_capital", 100000)
                    portfolio_state["daily_pnl"] = round(((new_val - init_cap) / init_cap) * 100, 2)

                scenarios = ["check_cooldown", "macro_rotation", "pending_order_flow", "general_rebalance"]
                sc = random.choice(scenarios)

                if executed_orders:
                    msg = f"Seans açılışıyla bekleyen emir gerçek piyasa fiyatından piyasaya iletildi: {executed_orders[0]['symbol']} işlemi tamamlandı."
                    bubble = f"Emir Onaylandı: {executed_orders[0]['symbol']} 🎯"
                    is_approved = True
                    badge_sym = executed_orders[0]["symbol"]
                    badge_reason = f"Gerçek piyasa fiyatından ({REAL_MARKET_PRICES.get(badge_sym, {}).get('price', 312.25)} TL) seans alımı yapıldı."
                elif sc == "check_cooldown":
                    msg = "24 Saat Kuralı: Son 24 saat içinde işlem gören enstrümanlar (NVDA, THYAO) için al-sat kilitli, satış talebi reddedildi."
                    bubble = "24h Kuralı: Pozisyon kilitli 🛡️"
                    is_approved = False
                    badge_sym = "NVDA"
                    badge_reason = "24 saat satış yasağı aktif (16 saat kaldı). Kural gereği ret."
                    add_log("volkan", "Volkan", "RİSK KONTROL", msg)
                elif sc == "pending_order_flow" and not bist_open:
                    has_bist_pending = any(o["market"] == "BIST" for o in portfolio_state["pending_orders"])
                    if not has_bist_pending:
                        real_p = REAL_MARKET_PRICES.get("THYAO", {}).get("price", 312.25)
                        new_ord = {
                            "id": f"ord-{random.randint(102, 999)}",
                            "symbol": "THYAO",
                            "market": "BIST",
                            "action": "AL",
                            "amount_tl": 3500,
                            "price": real_p,
                            "status": "BEKLEMEDE",
                            "reason": f"BIST seansı (10:00 - 18:00) kapalı olduğu için emir beklemede. Gerçek piyasa fiyatı: {real_p} TL.",
                            "created_at": ist_dt.strftime("%H:%M:%S")
                        }
                        portfolio_state["pending_orders"].append(new_ord)
                        msg = f"Volkan alım kararı aldı: [{new_ord['market']}] {new_ord['symbol']} ₺{new_ord['amount_tl']:,} - Seans kapalı olduğundan emir bekletiliyor."
                        bubble = f"BIST Kapalı: {new_ord['symbol']} seans bekliyor ⏳"
                        is_approved = False
                        badge_sym = "THYAO"
                        badge_reason = "Seans kapalı olduğundan anlık işlem reddedildi, seans açılışı için sıraya alındı."
                        add_log("volkan", "Volkan", "BEKLEYEN EMİR", msg)
                    else:
                        msg = "Volkan seans açılışını bekleyen emirleri ve fiyat seviyelerini kontrol etti. Beklemede kalmaya karar verildi."
                        bubble = "Bekleyen emirler kontrol edildi 📋"
                        is_approved = True
                        badge_sym = "PORTFÖY"
                        badge_reason = "Seans bekleyen emir seviyeleri doğrulandı."
                        add_log("volkan", "Volkan", "STRATEJİ", msg)
                elif sc == "macro_rotation":
                    msg = "Makro Rotasyon: TR/ABD piyasa verileri ve risk primlerine göre 100.000 TL portföy varlık dağılımı onaylandı."
                    bubble = "Portföy riski optimize edildi! 📊"
                    is_approved = True
                    badge_sym = "NASDAQ / BIST"
                    badge_reason = "Makro varlık rotasyon kararı onaylandı."
                    add_log("volkan", "Volkan", "PORTFÖY DENGESİ", msg)
                else:
                    msg = "Nemotron ile tüm masaların son raporları denetlendi ve portföy dengelendi."
                    bubble = "Portföy risk dağılımı onaylandı! 📈"
                    is_approved = True
                    badge_sym = "100K PORTFÖY"
                    badge_reason = "Tüm masaların risk limitleri ve sermaye dağılımı onaylandı."
                    add_log("volkan", "Volkan", "PORTFÖY ONAY", msg)

                decision_badge = {
                    "type": "APPROVED" if is_approved else "REJECTED",
                    "text": "ONAYLANDI ✓" if is_approved else "REDDEDİLDİ ✗",
                    "symbol": badge_sym,
                    "price": REAL_MARKET_PRICES.get(badge_sym, {}).get("price"),
                    "reason": badge_reason,
                    "expires_at": time.time() + 6.0
                }

                if is_approved:
                    agent_thoughts["volkan"]["current_focus"] = f"{badge_sym} pozisyonu ve sermaye dağılım onayı."
                    agent_thoughts["volkan"]["active_action"] = f"İşlem Volkan tarafından onaylandı ✓ ({badge_reason})"
                    agent_thoughts["volkan"]["internal_monologue"] = f"'{badge_sym} kararı 100k sermaye hedeflerimize uyumlu. Disiplinli ilerliyoruz.'"
                else:
                    agent_thoughts["volkan"]["current_focus"] = f"{badge_sym} kural denetimi."
                    agent_thoughts["volkan"]["active_action"] = f"İşlem kural gereği reddedildi / bekletildi ✗ ({badge_reason})"
                    agent_thoughts["volkan"]["internal_monologue"] = f"'{badge_reason}. Disiplinden taviz vermeyeceğiz.'"

                review_event = {
                    "type": "VOLKAN_DECISION",
                    "agent_id": "volkan",
                    "agent_name": "Volkan",
                    "bubble": bubble,
                    "message": msg,
                    "decision_badge": decision_badge,
                    "portfolio": portfolio_state,
                    "thoughts": agent_thoughts,
                    "timestamp": ist_dt.strftime("%H:%M:%S")
                }
                await event_queue.put(review_event)

        except Exception as e:
            print("Simulation loop error:", e)

async def market_sync_loop():
    """
    Periodically fetches real market prices, indicators, and live RSS news.
    Matches the full analytical capabilities of kocfin-eski.
    """
    await asyncio.sleep(2)
    while True:
        try:
            # 1. Fetch live RSS news into FinBERT
            real_news = fetch_rss_news(finbert_service, limit=8)
            if real_news:
                agent_thoughts["mujde"]["current_focus"] = f"Canlı Haber Akışı: {len(real_news)} yeni bülten tarandı."
                agent_thoughts["mujde"]["recent_activities"] = [
                    f"[{n.get('source', 'RSS')}] {n.get('title', '')[:50]} ({n.get('sentimentLabel', 'Nötr')})"
                    for n in real_news[:3]
                ]

            # 2. Fetch real market prices & indicators for ALL catalog instruments
            instruments = [
                ("THYAO.IS", "BIST", "THYAO"),
                ("ASELS.IS", "BIST", "ASELS"),
                ("KCHOL.IS", "BIST", "KCHOL"),
                ("BIMAS.IS", "BIST", "BIMAS"),
                ("GARAN.IS", "BIST", "GARAN"),
                ("TUPRS.IS", "BIST", "TUPRS"),
                ("EREGL.IS", "BIST", "EREGL"),
                ("NVDA", "NASDAQ", "NVDA"),
                ("AAPL", "NASDAQ", "AAPL"),
                ("MSFT", "NASDAQ", "MSFT"),
                ("GOOGL", "NASDAQ", "GOOGL"),
                ("TSLA", "NASDAQ", "TSLA"),
                ("AMD", "NASDAQ", "AMD"),
                ("GC=F", "EMTIA", "ONS ALTIN"),
                ("SI=F", "EMTIA", "ONS GÜMÜŞ"),
                ("BZ=F", "EMTIA", "BRENT"),
                ("CL=F", "EMTIA", "WTI"),
                ("HG=F", "EMTIA", "BAKIR"),
                ("USDTRY=X", "FX", "USDTRY"),
            ]

            usd_try = REAL_MARKET_PRICES.get("USDTRY", {}).get("price", 51.6742)

            for yahoo_sym, market, local_sym in instruments:
                try:
                    res = analyze_instrument(yahoo_sym, market)
                    if res and res.get("price", 0) > 0:
                        p = res["price"]
                        chg = res["change_pct"]
                        if local_sym == "USDTRY":
                            usd_try = p
                            REAL_MARKET_PRICES["USDTRY"] = {"symbol": "USDTRY", "name": "Dolar / Türk Lirası", "market": "FX", "price": p, "currency": "TRY", "change_pct": chg, "bid": round(p*0.999, 4), "ask": p}
                        else:
                            REAL_MARKET_PRICES[local_sym] = {
                                "symbol": local_sym,
                                "name": REAL_MARKET_PRICES.get(local_sym, {}).get("name") or res["name"],
                                "market": market,
                                "price": p,
                                "currency": res["currency"],
                                "change_pct": chg,
                                "bid": res["bid"],
                                "ask": res["ask"],
                                "composite": res.get("composite", {}),
                                "indicators": res.get("indicators", {})
                            }

                            if local_sym == "THYAO" and "cengiz" in agent_thoughts:
                                rsi = res["indicators"].get("rsi", {}).get("value", 50)
                                sig = res["composite"].get("label", "NÖTR")
                                agent_thoughts["cengiz"]["current_focus"] = f"THYAO ₺{p} (RSI: {rsi}, Kompozit: {sig})"
                                agent_thoughts["cengiz"]["recent_activities"] = [
                                    f"THYAO gerçek piyasa fiyatı ₺{p} teyit edildi.",
                                    f"RSI: {rsi} | EMA50: ₺{res['indicators'].get('ema50', {}).get('value')} | Sinyal: {sig}",
                                    "Borsa İstanbul derinlik ve yabancı takası taranıyor."
                                ]
                            elif local_sym == "NVDA" and "asuman" in agent_thoughts:
                                rsi = res["indicators"].get("rsi", {}).get("value", 50)
                                sig = res["composite"].get("label", "NÖTR")
                                agent_thoughts["asuman"]["current_focus"] = f"NVDA ${p} (RSI: {rsi}, Kompozit: {sig})"
                                agent_thoughts["asuman"]["recent_activities"] = [
                                    f"NVDA ${p} gerçek piyasa fiyatı doğrulandı.",
                                    f"RSI: {rsi} | BB Üst: ${res['indicators'].get('bollingerBands', {}).get('upper')} | Sinyal: {sig}",
                                    "Wall Street seans akışı takip ediliyor."
                                ]
                            elif local_sym == "ONS ALTIN" and "demir" in agent_thoughts:
                                agent_thoughts["demir"]["current_focus"] = f"Ons Altın ${p} (Jeopolitik prim ve güvenli liman)"
                                agent_thoughts["demir"]["recent_activities"] = [
                                    f"Ons Altın ${p} piyasa kotasyonu güncellendi.",
                                    f"Brent Petrol ${REAL_MARKET_PRICES.get('BRENT', {}).get('price', 88.83)} seviyesi takip ediliyor."
                                ]

                except Exception:
                    continue

            # Update Gram Altın & Gram Gümüş using live USDTRY
            fx_chg = REAL_MARKET_PRICES.get("USDTRY", {}).get("change_pct", 0.0)
            gold_usd = REAL_MARKET_PRICES.get("ONS ALTIN", {}).get("price", 3623.00)
            if gold_usd and usd_try:
                gram_altin = round((gold_usd / 31.1034768) * usd_try, 2)
                gold_chg = REAL_MARKET_PRICES.get("ONS ALTIN", {}).get("change_pct", 0.0)
                REAL_MARKET_PRICES["GRAM ALTIN"] = {
                    "symbol": "GRAM ALTIN",
                    "name": "Gram Altın (TL)",
                    "market": "EMTIA",
                    "price": gram_altin,
                    "currency": "TRY",
                    "change_pct": round(gold_chg + fx_chg, 2),
                    "bid": round(gram_altin * 0.998, 2),
                    "ask": gram_altin
                }

            silver_usd = REAL_MARKET_PRICES.get("ONS GÜMÜŞ", {}).get("price", 42.90)
            if silver_usd and usd_try:
                gram_gumus = round((silver_usd / 31.1034768) * usd_try, 2)
                silver_chg = REAL_MARKET_PRICES.get("ONS GÜMÜŞ", {}).get("change_pct", 0.0)
                REAL_MARKET_PRICES["GRAM GÜMÜŞ"] = {
                    "symbol": "GRAM GÜMÜŞ",
                    "name": "Gram Gümüş (TL)",
                    "market": "EMTIA",
                    "price": gram_gumus,
                    "currency": "TRY",
                    "change_pct": round(silver_chg + fx_chg, 2),
                    "bid": round(gram_gumus * 0.997, 2),
                    "ask": gram_gumus
                }

            # 3. Sync real live TEFAS fund prices into REAL_MARKET_PRICES
            try:
                live_funds = fetch_live_tefas_funds()
                for fcode, fdata in live_funds.items():
                    fp = fdata.get("price")
                    if fp and fp > 0:
                        REAL_MARKET_PRICES[fcode] = {
                            "symbol": fcode,
                            "name": fdata.get("name") or REAL_MARKET_PRICES.get(fcode, {}).get("name") or fcode,
                            "market": "FON",
                            "price": fp,
                            "currency": "TRY",
                            "change_pct": fdata.get("dailyChangePct", 0.0),
                            "bid": fp,
                            "ask": fp,
                        }
            except Exception:
                pass

            # Update Portfolio Holdings Valuation based on live prices
            holdings_total = 0.0
            for h in portfolio_state.get("top_holdings", []):
                sym = h["symbol"]
                if sym in REAL_MARKET_PRICES:
                    live_p = REAL_MARKET_PRICES[sym]["price"]
                    h["current_price"] = live_p
                    entry = h.get("entry_price", live_p)
                    h["return"] = round(((live_p - entry) / entry) * 100, 2) if entry else 0.0
                    multiplier = usd_try if h.get("currency") == "USD" else 1.0
                    val_tl = round(h["shares"] * live_p * multiplier, 2)
                    h["amount"] = val_tl
                    holdings_total += val_tl
                else:
                    holdings_total += h.get("amount", 0)

            cash_val = float(portfolio_state.get("cash", 22450))
            new_tot = round(cash_val + holdings_total, 2)
            portfolio_state["total_value"] = new_tot
            portfolio_state["cash_ratio"] = round((cash_val / new_tot) * 100, 1) if new_tot > 0 else 100.0
            init_cap = portfolio_state.get("initial_capital", 100000)
            portfolio_state["daily_pnl"] = round(((new_tot - init_cap) / init_cap) * 100, 2)
            portfolio_state["portfolio_beta"] = recalculate_portfolio_beta()

        except Exception as e:
            print("Market sync loop error:", e)

        await asyncio.sleep(60)

@app.on_event("startup")
async def startup_event():
    asyncio.create_task(simulation_loop())
    asyncio.create_task(market_sync_loop())

@app.get("/api/events")
async def sse_events(request: Request):
    async def event_generator():
        # First send initial status
        ist_dt = get_current_istanbul_time()
        initial_data = {
            "type": "INIT",
            "clock": calculate_market_and_agent_status(ist_dt),
            "portfolio": portfolio_state,
            "logs": list(reversed(activity_logs[-20:])),
            "thoughts": agent_thoughts,
            "prices": REAL_MARKET_PRICES,
            "is_configured": nemotron.is_configured()
        }
        yield f"data: {json.dumps(initial_data)}\n\n"

        while True:
            if await request.is_disconnected():
                break

            # Send heartbeat tick every 2 seconds with clock
            try:
                # Wait for queue event with 2.0s timeout
                try:
                    event = await asyncio.wait_for(event_queue.get(), timeout=2.0)
                    yield f"data: {json.dumps(event)}\n\n"
                except asyncio.TimeoutError:
                    # Heartbeat
                    curr_dt = get_current_istanbul_time()
                    hb = {
                        "type": "HEARTBEAT",
                        "clock": calculate_market_and_agent_status(curr_dt),
                        "timestamp": curr_dt.strftime("%H:%M:%S")
                    }
                    yield f"data: {json.dumps(hb)}\n\n"
            except Exception as e:
                break

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no"
        }
    )

# Mount compiled frontend dist if available
from fastapi.staticfiles import StaticFiles
frontend_dist = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "frontend", "dist"))
if os.path.exists(frontend_dist):
    app.mount("/", StaticFiles(directory=frontend_dist, html=True), name="frontend")

if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("PORT", "8001"))
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=True)


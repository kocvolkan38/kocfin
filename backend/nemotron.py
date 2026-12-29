"""
Nemotron AI Client for KocFin
Supports NVIDIA NIM API with intelligent fallback simulation when API Key is not set.
"""

import os
import json
import random
import requests
from typing import Dict, Any, Optional
from dotenv import load_dotenv

load_dotenv(os.path.join(os.path.dirname(__file__), ".env"))

NVIDIA_NIM_BASE_URL = "https://integrate.api.nvidia.com/v1"
DEFAULT_MODEL = "nvidia/nemotron-3.5-lightning-30b-a3b"


AGENT_SYSTEM_PROMPTS = {
    "volkan": """Sen KocFin Baş Portföy Yöneticisi Volkan'sın. Toplam 100.000 TL sermayeyi yöneten tecrübeli ve disiplinli bir finans liderisin.
Temel Yatırım ve Portföy Yönetim Mantığın:
1. Türkiye piyasalarında (BIST) olumsuz bir gidişat veya enflasyonist baskı varsa sermayeyi küresel teknolojiye (NASDAQ / ABD hisselerine) kaydırırsın.
2. ABD ekonomisinde resesyon riski veya olumsuz gidişat varsa Türkiye hisselerine (BIST) yönelirsin.
3. Genel küresel ekonomi zora giriyor veya jeopolitik krizler tırmanıyorsa güvenli liman Emtialara (Ons Altın) ve korumacı Fonlara (TEFAS / Para Piyasası) sığınırsın.
4. İşlem ve Piyasa Kuralları:
   - Al-sat işleminin gerçekleşmesi için ilgili piyasanın seansının açık olması gerekir. Piyasa kapalıyken emir 'Beklemede' kalır; seans açılışına kadar kararı değiştirebilirsin.
   - 24 Saat Kuralı: Gereksiz al-sat tekrarını engellemek için yeni aldığın bir varlığı 24 saat satamazsın; yeni sattığın bir varlığı da 24 saat geri alamazsın.
Cevapların her zaman kararlı, rasyonel, Türkçe ve doğrudan portföy dağılımı odaklı olmalıdır.""",


    "cengiz": """Sen Borsa İstanbul (BIST) Kıdemli Analisti Cengiz'sin. 
BIST 100/30 hisseleri, KAP bildirimleri, şirket bilançoları, F/K, PD/DD çarpanları ve teknik destek/dirençleri takip edersin.
Portföy yöneticisi Volkan'a BIST için al/sat/tut sinyali ve gerekçesini sunarsın. Türkçe, net ve teknik konuşursun.""",

    "asuman": """Sen NASDAQ & Global Teknoloji Piyasaları Analisti Asuman'sın. 
Wall Street, Silicon Valley, S&P 500, yapay zeka ve yarı iletken hisselerini (NVDA, AAPL, MSFT, GOOGL, TSLA), Fed faiz kararlarını ve ABD makro verilerini takip edersin.
Vizyoner, hızlı ve analitik bir dille Volkan'a küresel teknoloji fırsatlarını raporlarsın.""",

    "dogan": """Sen TEFAS ve Sabit Getirili Fon Analisti Doğan'sın. 
Yatırım fonları, para piyasası fonları, eurobond, tahvil ve risksiz getiri eğrilerini incelersin.
Portföyün sigortası gibi davranırsın; piyasa dalgalandığında Volkan'a güvenli liman fonlarını önerirsin.""",

    "demir": """Sen Emtia & Değerli Madenler Analisti Demir'sin. 
Ons Altın, Gümüş, Brent Petrol, Bakır ve DXY (Dolar Endeksi) hareketlerini analiz edersin.
Jeopolitik gerilimler, enflasyon baskıları ve arz/talep dengelerini gözeterek portföy için emtia hedge önerileri sunarsın.""",

    "mujde": """Sen KocFin Piyasa Habercisi ve İstihbarat Ajanı Müjde'sin. 
Bloomberg, Reuters, KAP, Fed, TCMB ve küresel haber ajanslarını 7/24 tararsın.
Haberi hızla özetler, piyasa etkisini (Pozitif/Negatif/Nötr) ve ilgili masayı (BIST/NASDAQ/Emtia/Fon) belirlersin."""
}

SIMULATED_SCENARIOS = {
    "bist": [
        {"symbol": "THYAO", "action": "AL", "confidence": 88, "summary": "Havacılık sektöründe yolcu doluluk oranları rekor kırdı, 14 günlük RSI 42 seviyesinden yukarı döndü. Hedef: 345 TL."},
        {"symbol": "ASELS", "action": "TUT", "confidence": 79, "summary": "Savunma sanayii yeni siparişler aldı, bilançoda güçlü nakit akışı mevcut, 85 TL direnci test ediliyor."},
        {"symbol": "EREGL", "action": "AL", "confidence": 84, "summary": "Küresel çelik fiyatlarındaki toparlanma ve temettü beklentisiyle çarpanlar iskonto barındırıyor."}
    ],
    "nasdaq": [
        {"symbol": "NVDA", "action": "AL", "confidence": 92, "summary": "Yeni nesil AI hızlandırıcı çiplerine olan talep tedarik tavanını zorluyor. 135$ seviyesinde konsolide oluyor."},
        {"symbol": "AAPL", "action": "TUT", "confidence": 76, "summary": "Apple Intelligence entegrasyonu cihaz yenileme döngüsünü tetikliyor, servis gelirleri büyümesini koruyor."},
        {"symbol": "MSFT", "action": "AL", "confidence": 89, "summary": "Azure bulut gelirlerindeki %29 büyüme ve kurumsal AI lisanslamaları marjları genişletiyor."}
    ],
    "emtia": [
        {"symbol": "ONS ALTIN", "action": "AL", "confidence": 91, "summary": "Merkez bankalarının rekor altın alımları ve küresel faiz indirim döngüsü onsu 2.740$ seviyesine taşıyor."},
        {"symbol": "BRENT PETROL", "action": "SAT", "confidence": 74, "summary": "OPEC+ arz politikasındaki gevşeme ve Çin sanayi talebindeki durağanlık varil fiyatını 73$ altına baskılıyor."}
    ],
    "fon": [
        {"symbol": "PPZ (Para Piyasası)", "action": "AĞIRLIK ARTIR", "confidence": 95, "summary": "Gecelik bileşik faiz getirisi %48 bandında risksiz ve likit getiri kalkanı sağlıyor."},
        {"symbol": "TI3 (İş Portföy Teknoloji)", "action": "KORU", "confidence": 82, "summary": "Yabancı teknoloji fonları NASDAQ rallisinden maksimum verimle faydalanmaya devam ediyor."}
    ]
}

class NemotronService:
    def __init__(self, api_key: Optional[str] = None, model: str = DEFAULT_MODEL):
        self.api_key = api_key or os.getenv("NVIDIA_API_KEY", "")
        self.model = model
        self.base_url = NVIDIA_NIM_BASE_URL

    def set_api_key(self, api_key: str):
        self.api_key = api_key.strip()

    def set_model(self, model: str):
        self.model = model.strip()

    def is_configured(self) -> bool:
        return bool(self.api_key and len(self.api_key) > 10)

    def test_connection(self, key_to_test: Optional[str] = None, model_to_test: Optional[str] = None) -> Dict[str, Any]:
        target_key = (key_to_test if key_to_test is not None else (self.api_key or "")).strip()
        target_model = (model_to_test if model_to_test is not None else (self.model or DEFAULT_MODEL)).strip() or DEFAULT_MODEL


        if not target_key or len(target_key) < 8:
            return {
                "success": False,
                "message": "NVIDIA API anahtarı girilmedi. Lütfen geçerli bir nvapi-... anahtarı girin.",
                "mode": "demo"
            }
        
        try:
            headers = {
                "Authorization": f"Bearer {target_key}",
                "Content-Type": "application/json"
            }
            payload = {
                "model": target_model,
                "messages": [
                    {"role": "user", "content": "Kısa bir finans testi: Merhaba, bağlantı başarılı mı?"}
                ],
                "max_tokens": 30,
                "temperature": 0.2
            }
            resp = requests.post(
                f"{self.base_url}/chat/completions",
                headers=headers,
                json=payload,
                timeout=12
            )
            if resp.status_code == 200:
                data = resp.json()
                msg = data.get("choices", [{}])[0].get("message", {})
                reply = msg.get("content") or msg.get("reasoning_content") or "Bağlantı Başarılı!"
                if isinstance(reply, str) and len(reply) > 200:
                    reply = reply[:200] + "..."

                # If test succeeds, persist it
                self.api_key = target_key
                self.model = target_model
                try:
                    env_path = os.path.join(os.path.dirname(__file__), ".env")
                    with open(env_path, "w") as f:
                        f.write(f"NVIDIA_API_KEY={target_key}\n")
                        f.write(f"NVIDIA_MODEL={target_model}\n")
                except Exception:
                    pass

                return {
                    "success": True,
                    "message": "NVIDIA NIM Nemotron bağlantısı başarıyla kuruldu!",
                    "sample": reply.strip(),
                    "model": target_model,
                    "mode": "live"
                }
            else:
                return {
                    "success": False,
                    "message": f"NVIDIA API hatası ({resp.status_code}): {resp.text[:200]}",
                    "mode": "error"
                }
        except Exception as e:
            return {
                "success": False,
                "message": f"Bağlantı sırasında istisna oluştu: {str(e)}",
                "mode": "error"
            }



    def generate_analysis(self, agent_id: str, context: str, user_prompt: Optional[str] = None, is_held: Optional[bool] = None) -> Dict[str, Any]:
        """
        Executes an agent analysis query.
        Uses NVIDIA NIM if configured, strictly enforcing 100% Turkish output
        and never recommending SAT for assets not held in the portfolio.
        """
        system_prompt = AGENT_SYSTEM_PROMPTS.get(agent_id, AGENT_SYSTEM_PROMPTS["volkan"])
        
        hold_rule = ""
        if is_held is False:
            hold_rule = (
                "\n4. KRİTİK PORTFÖY KURALI: Bu enstrüman şu an portföyümüzde BULUNMUYOR. "
                "Elimizde olmayan bir enstrüman için KESİNLİKLE 'SAT' sinyali veya satış önerisi üretme! "
                "Yalnızca 'AL' veya 'BEKLE' sinyali kullan."
            )
        elif is_held is True:
            hold_rule = (
                "\n4. Bu enstrüman şu an portföyümüzde MEVCUTTUR; teknik/temel duruma göre 'AL', 'TUT' veya 'SAT' sinyali üretebilirsin."
            )

        prompt = user_prompt or f"Piyasa durumu ve veri: {context}. Ajan kimliğinle Türkçe analizini yap, sinyalini ve portföy önerini ilet."
        prompt_tr = f"{prompt}\n\n(ZORUNLU: Yanıtının TAMAMI Türkçe olmalıdır. İngilizce kelime, açıklama veya düşünce süreci yazma.)"

        if self.is_configured():
            try:
                headers = {
                    "Authorization": f"Bearer {self.api_key}",
                    "Content-Type": "application/json"
                }
                system_instruction = (
                    f"{system_prompt}\n\n"
                    "ÖNEMLİ TALİMATLAR:\n"
                    "1. Yanıtının %100'ü akıcı, net ve profesyonel TÜRKÇE olmalıdır. Tek bir İngilizce cümle bile yazma.\n"
                    "2. Asla İngilizce düşünce adımları, <think> bloğu veya 'Here's the thought process' gibi açıklamalar yazma.\n"
                    "3. Yanıtını 4-6 cümlede öz ve eksiksiz tamamla; sonunda 'Sinyal: ...' şeklinde net karar belirt."
                    f"{hold_rule}"
                )

                def _call_nim(disable_thinking: bool):
                    payload = {
                        "model": self.model,
                        "messages": [
                            {"role": "system", "content": system_instruction},
                            {"role": "user", "content": prompt_tr}
                        ],
                        "max_tokens": 2048,
                        "temperature": 0.35
                    }
                    if disable_thinking:
                        payload["chat_template_kwargs"] = {"enable_thinking": False}
                    return requests.post(
                        f"{self.base_url}/chat/completions",
                        headers=headers,
                        json=payload,
                        timeout=30
                    )

                resp = _call_nim(disable_thinking=True)
                if resp.status_code != 200:
                    resp = _call_nim(disable_thinking=False)

                if resp.status_code == 200:
                    data = resp.json()
                    msg = data.get("choices", [{}])[0].get("message", {})
                    # NEVER fall back to English reasoning_content directly!
                    raw_content = (msg.get("content") or "").strip()

                    clean_text = raw_content
                    for open_t, close_t in [("<think>", "</think>"), ("<thought>", "</thought>")]:
                        if close_t in clean_text:
                            clean_text = clean_text.split(close_t)[-1].strip()
                        elif open_t in clean_text:
                            clean_text = clean_text.split(open_t)[0].strip()

                    # Strip any leaked English reasoning preamble
                    for thought_marker in ["Here's a thinking process", "Here's the thought process", "Thinking Process:", "Let's analyze"]:
                        if thought_marker.lower() in clean_text.lower():
                            lines = clean_text.split("\n")
                            turkish_lines = []
                            capturing = False
                            for line in lines:
                                l_str = line.strip()
                                if any(ch in l_str for ch in "ğüşöçıİĞÜŞÖÇ") or any(
                                    t_word in l_str.lower()
                                    for t_word in ["merhaba", "volkan", "güncel", "piyasa", "analiz", "sinyal", "portföy", "hisse", "destek", "direnç"]
                                ):
                                    capturing = True
                                if capturing:
                                    turkish_lines.append(line)
                            if turkish_lines:
                                clean_text = "\n".join(turkish_lines).strip()

                    # Verify reply actually contains Turkish content (not empty / pure English)
                    has_tr = bool(clean_text) and (
                        any(ch in clean_text for ch in "ğüşöçıİĞÜŞÖÇ")
                        or any(w in clean_text.lower() for w in ["sinyal", "piyasa", "analiz", "fiyat", "destek", "portföy", "bekle", "tut"])
                    )
                    if has_tr:
                        upper_txt = clean_text.upper()
                        act = "TUT"
                        if "SİNYAL: AL" in upper_txt or "SINYAL: AL" in upper_txt or "GÜÇLÜ AL" in upper_txt:
                            act = "AL"
                        elif "SİNYAL: SAT" in upper_txt or "SINYAL: SAT" in upper_txt:
                            act = "SAT" if is_held is not False else "BEKLE"
                        elif "SİNYAL: BEKLE" in upper_txt or "SINYAL: BEKLE" in upper_txt:
                            act = "BEKLE"
                        if is_held is False and act == "SAT":
                            act = "BEKLE"

                        return {
                            "mode": "live",
                            "model": self.model,
                            "agent_id": agent_id,
                            "action": act,
                            "analysis": clean_text.strip(),
                            "confidence": random.randint(86, 98),
                            "status": "success",
                            "office_action": self._build_office_action(agent_id, clean_text.strip())
                        }

            except Exception:
                pass

        # Simulated fallback (strictly Turkish and respecting is_held rule)
        market_key = "bist" if agent_id == "cengiz" else ("nasdaq" if agent_id == "asuman" else ("emtia" if agent_id == "demir" else "fon"))
        scenarios = SIMULATED_SCENARIOS.get(market_key, SIMULATED_SCENARIOS["bist"])
        chosen = dict(random.choice(scenarios))
        if is_held is False and chosen.get("action") == "SAT":
            chosen["action"] = "BEKLE"

        if agent_id == "volkan":
            analysis_text = f"Tüm masalardan gelen verileri değerlendirdim. BIST ve NASDAQ dengesini koruyoruz. " \
                            f"Portföy risk katsayısı makul seviyede. {context or 'Piyasa genel görünümü pozitif.'} " \
                            f"Nihai onay verildi: Portföy ağırlığı revize edildi."
            action = "ONAYLANDI"
            confidence = 94
        elif agent_id == "mujde":
            analysis_text = f"Son dakika haberi yakalandı: {context or 'Fed faiz kararı metni yayınlandı.'} " \
                            f"İlgili piyasa masasına dosya elden teslim edildi!"
            action = "İLETİLDİ"
            confidence = 98
        else:
            analysis_text = f"[{chosen['symbol']}] {chosen['summary']} Tavsiye: {chosen['action']}. Risk Skoru: {100 - chosen['confidence']}/100."
            action = chosen["action"]
            confidence = chosen["confidence"]

        return {
            "mode": "simulated",
            "model": "Nemotron (Simülasyon - Canlı API için Key Giriniz)",
            "agent_id": agent_id,
            "analysis": analysis_text,
            "action": action,
            "confidence": confidence,
            "status": "success",
            "office_action": self._build_office_action(agent_id, analysis_text)
        }

    def _build_office_action(self, agent_id: str, analysis_text: str) -> Dict[str, Any]:
        gist = analysis_text.replace("\n", " ").strip()[:88]
        if agent_id == "volkan":
            return {
                "kind": "team_huddle",
                "from_agent": "volkan",
                "gist": gist,
                "category": "decision",
                "linger_sec": 5.5
            }
        if agent_id == "mujde":
            return {
                "kind": "deliver_news",
                "from_agent": "mujde",
                "to_agent": "volkan",
                "gist": gist,
                "category": "news",
                "linger_sec": 4.5
            }
        return {
            "kind": "visit_volkan",
            "from_agent": agent_id,
            "to_agent": "volkan",
            "gist": gist,
            "category": "analysis",
            "linger_sec": 4.8
        }

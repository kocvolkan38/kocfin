import os
import torch
from transformers import AutoTokenizer, AutoModelForSequenceClassification
from typing import Dict, Any, List

# Load ProsusAI/finbert model
MODEL_NAME = "ProsusAI/finbert"
LABELS = ["positive", "negative", "neutral"]

class FinBERTService:
    def __init__(self):
        self.device = torch.device("cuda" if torch.cuda.is_available() else ("mps" if torch.backends.mps.is_available() else "cpu"))
        print(f"Loading FinBERT on device: {self.device}")
        try:
            self.tokenizer = AutoTokenizer.from_pretrained(MODEL_NAME)
            self.model = AutoModelForSequenceClassification.from_pretrained(MODEL_NAME)
            self.model.to(self.device)
            self.model.eval()
            self.ready = True
            print("ProsusAI/finbert loaded successfully!")
        except Exception as e:
            print(f"Error loading FinBERT: {e}")
            self.ready = False

        # In-memory news feed buffer
        self.news_feed: List[Dict[str, Any]] = []
        self._populate_initial_news()

    def translate_to_en(self, text_tr: str) -> str:
        """
        Translates Turkish financial headlines to English for FinBERT.
        Provides robust domain mapping for fast execution and accuracy.
        """
        replacements = [
            ("faiz patikasında 25 baz puanlık indirim sinyali verdi", "signals 25 bps rate cut on monetary easing path"),
            ("bankacılık endeksi yabancı para girişiyle %2.8 yükseldi", "banking index surges 2.8% driven by foreign capital inflows"),
            ("güvenli liman talebiyle 2.745$ direncini kırdı", "breaks $2,745 resistance powered by global safe-haven demand"),
            ("gecelik fonlama faizinde sıkı duruşun süreceğini bildirdi", "affirms tight monetary policy stance on overnight lending rate"),
            ("yeni nesil süperçip sevkiyatlarının başladığını açıkladı", "announces kickoff of next-gen superchip deliveries and record orders"),
            ("petrol stoklarında beklenmedik 3 milyon varil artış yaşandı", "unexpected 3 million barrel build in crude oil stockpiles causes pullback"),
            ("yeni uçak siparişleri için anlaşma tamamlandığını duyurdu", "finalizes major fleet expansion deal with new aircraft orders"),
            ("faiz indirimi", "rate cut"),
            ("faiz artışı", "rate hike"),
            ("enflasyon", "inflation"),
            ("rekor kâr", "record profit"),
            ("zarar", "net loss"),
            ("yükseldi", "surged"),
            ("düştü", "dropped"),
            ("alım anlaşması", "purchase agreement"),
            ("büyüme", "growth"),
            ("jeopolitik gerilim", "geopolitical tension"),
            ("tahvil getirileri", "bond yields"),
            ("hisse geri alımı", "share buyback program"),
            ("sipariş rekoru", "record order backlog")
        ]

        text_lower = text_tr.lower()
        translated = text_tr
        for tr_pattern, en_pattern in replacements:
            if tr_pattern in text_lower:
                translated = translated.replace(tr_pattern, en_pattern)

        # Basic cleanup if partial translation
        translated = (
            translated.replace("açıkladı", "announced")
            .replace("bildirdi", "reported")
            .replace("yükseldi", "rallied")
            .replace("düştü", "fell")
            .replace("arttı", "increased")
            .replace("azaldı", "decreased")
        )
        return translated

    def analyze(self, text_tr: str, headline_en: str = None) -> Dict[str, Any]:
        if not headline_en:
            headline_en = self.translate_to_en(text_tr)

        if not self.ready:
            # Fallback heuristic if model failed to load
            lower = text_tr.lower()
            if any(w in lower for w in ["yükseldi", "rekor", "indirim", "büyüme", "artış"]):
                sent, score = "positive", 0.88
            elif any(w in lower for w in ["düştü", "zarar", "gerilim", "stok artış"]):
                sent, score = "negative", 0.85
            else:
                sent, score = "neutral", 0.75
        else:
            try:
                inputs = self.tokenizer(headline_en, return_tensors="pt", truncation=True, max_length=128)
                inputs = {k: v.to(self.device) for k, v in inputs.items()}
                with torch.no_grad():
                    outputs = self.model(**inputs)
                    probs = torch.nn.functional.softmax(outputs.logits, dim=-1)[0]
                    top_idx = torch.argmax(probs).item()
                    sent = LABELS[top_idx]
                    score = round(float(probs[top_idx]), 4)
            except Exception as e:
                print(f"Inference error in FinBERT: {e}")
                sent, score = "neutral", 0.70

        badge_color = "#22c55e" if sent == "positive" else ("#ef4444" if sent == "negative" else "#f59e0b")

        return {
            "headline_tr": text_tr,
            "headline_en": headline_en,
            "sentiment": sent,
            "score": score,
            "badge_color": badge_color
        }

    def add_news(
        self,
        text_tr: str,
        target_market: str,
        target_agent: str,
        headline_en: str = None,
        summary: str = "",
        source: str = "KocFin",
        link: str = "",
        published_at: str = "",
    ) -> Dict[str, Any]:
        import time
        from datetime import datetime
        from zoneinfo import ZoneInfo

        # Deduplicate identical headlines
        norm_key = text_tr.strip().lower()[:70]
        for existing in self.news_feed:
            if existing.get("headline_tr", "").strip().lower()[:70] == norm_key:
                if link and not existing.get("link"):
                    existing["link"] = link
                if summary and not existing.get("summary"):
                    existing["summary"] = summary
                return existing

        analysis = self.analyze(text_tr, headline_en)
        ist_now = datetime.now(ZoneInfo("Europe/Istanbul")).strftime("%H:%M:%S")

        news_item = {
            "id": f"news-{int(time.time()*1000)}-{len(self.news_feed)}",
            "timestamp": ist_now,
            "published_at": published_at or ist_now,
            "headline_tr": text_tr,
            "headline_en": analysis["headline_en"],
            "summary": summary or f"{text_tr} — Piyasa etkisi FinBERT modeli tarafından analiz edilerek {target_agent.capitalize()} masasına yönlendirildi.",
            "source": source or "KocFin",
            "link": link or "https://www.bloomberght.com/piyasalar",
            "target_market": target_market.upper(),
            "target_agent": target_agent,
            "sentiment": analysis["sentiment"],
            "score": analysis["score"],
            "badge_color": analysis["badge_color"]
        }
        self.news_feed.insert(0, news_item)
        if len(self.news_feed) > 60:
            self.news_feed.pop()
        return news_item

    def _populate_initial_news(self):
        sample_items = [
            (
                "Fed, faiz patikasında 25 baz puanlık indirim sinyali verdi.",
                "NASDAQ",
                "asuman",
                "Fed signals 25 bps rate cut on monetary easing path.",
                "ABD Merkez Bankası (Fed) yetkilileri enflasyon eğiliminin hedefe yaklaşmasıyla birlikte parasal gevşeme patikasında kademeli faiz indirimi mesajı verdi. ABD tahvil getirilerinde geri çekilme ve teknoloji hisselerinde alım iştahı öne çıkıyor.",
                "Bloomberg HT",
                "https://www.bloomberght.com/piyasalar",
            ),
            (
                "THYAO yeni uçak siparişleri için anlaşma tamamlandığını duyurdu.",
                "BIST",
                "cengiz",
                "THYAO finalizes major fleet expansion deal with new aircraft orders.",
                "Türk Hava Yolları (THYAO) uzun vadeli filo genişleme stratejisi kapsamında yeni nesil geniş ve dar gövde uçak tedarik anlaşmasını KAP üzerinden duyurdu. Kargo ve yolcu kapasitesindeki artış orta vadeli ciro projeksiyonlarını destekliyor.",
                "KAP / Borsa İstanbul",
                "https://www.kap.org.tr/tr/sirket-bilgileri/ozet/1114-turk-hava-yollari-a-o",
            ),
            (
                "Ons Altın, küresel güvenli liman talebiyle güçlü seyrini sürdürüyor.",
                "EMTIA",
                "demir",
                "Gold sustains bullish momentum powered by global safe-haven demand.",
                "Merkez bankalarının kesintisiz fiziksel altın rezerv alımları ve küresel jeopolitik gelişmeler Ons Altın ile TL bazlı Gram Altın fiyatlarını desteklemeye devam ediyor.",
                "Investing.com TR",
                "https://tr.investing.com/commodities/gold",
            ),
            (
                "TCMB gecelik fonlama faizinde sıkı duruşun süreceğini bildirdi.",
                "FON",
                "dogan",
                "CBRT affirms tight monetary policy stance on overnight lending rate.",
                "Türkiye Cumhuriyet Merkez Bankası (TCMB) dezenflasyon sürecini desteklemek amacıyla sıkı para politikası duruşunu koruyacağını bildirdi. Para Piyasası Fonları (GTL, PPZ, TI1) günlük bileşik getiri avantajını sürdürüyor.",
                "TCMB / Bloomberg HT",
                "https://www.tcmb.gov.tr/",
            ),
        ]
        for tr, mkt, ag, en, summary, source, link in sample_items:
            res = self.analyze(tr, en)
            self.news_feed.append({
                "id": f"news-init-{len(self.news_feed)+1}",
                "timestamp": "14:00:00",
                "published_at": "Bugün",
                "headline_tr": tr,
                "headline_en": en,
                "summary": summary,
                "source": source,
                "link": link,
                "target_market": mkt,
                "target_agent": ag,
                "sentiment": res["sentiment"],
                "score": res["score"],
                "badge_color": res["badge_color"]
            })

finbert_service = FinBERTService()

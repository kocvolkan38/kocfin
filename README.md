# 🚀 KocFin — Canlı AI Çoklu-Ajan Portföy & İşlem Odası (Trading Floor)

<p align="center">
  <a href="https://kocvolkan38.github.io/kocfin/" target="_blank" rel="noopener noreferrer">
    <img src="docs/assets/open_browser_button.svg" alt="KocFin — Tarayıcıda Aç (Canlı Demo)" width="380" />
  </a>
</p>

<p align="center">
  <strong>Kurulumsuz dene:</strong> Yukarıdaki butona tıklayarak veya <a href="https://kocvolkan38.github.io/kocfin/">kocvolkan38.github.io/kocfin</a> adresinden KocFin 2D Pixel-Art İşlem Odasını doğrudan tarayıcında çalıştırabilirsin.
</p>

---

KocFin; **NVIDIA NIM Nemotron** ve **ProsusAI/FinBERT** ile güçlendirilmiş, **React 19 + TypeScript + HTML5 Canvas + FastAPI** tabanlı **2D Pixel-Art Canlı Finans ve Çoklu-Ajan Portföy Simülasyonu**dur.

## ✨ Öne Çıkan Özellikler

* **Pixel-Perfect Kamera & Takip:** 1×–5× tam piksel yakınlaştırma (zoom), sürükle-kaydır (pan), dokunmatik pinch-zoom ve seçili ajanı otomatik takip eden kamera (`cameraFollow`).
* **Grid Tabanlı BFS Pathfinding & Y-Sort:** 44×20 ofis haritasında ajanlar duvarlara ve mobilyalara çarpmadan gerçek en kısa yoldan yürür; Volkan'ın fotoselli cam kapısı yaklaşan ajana otomatik açılır.
* **Ajanlar Arası Ziyaret & RPG Diyalog Bandı:** Analistler raporlarını Volkan'ın masasına yürüyerek götürür, Müjde sıcak haberleri ilgili masaya taşır, ekip toplantı masasında bir araya gelir ve ekranın altında RPG tarzı diyalog kutusu açılır.
* **Karakter Gardırobu & Yeni Analist Ekleme:** LimeZu 16×16 karakterler için ten rengini koruyan gerçek piksel palet renklendirme, piksel aksesuarlar (taç, kulaklık, gözlük, kravat, yıldız) ve ofise yeni özel analist ekleme.
* **Görsel Ofis Düzen Editörü (JSON Layout):** Mobilya yerleştirme/taşıma/silme, zemin boyama, Geri Al (Undo), JSON İçe/Dışa Aktar ve otomatik güncellenen BFS yol haritası.
* **Pixel UI, Ses Efektleri & 8-Bit Ofis Radyosu:** Crisp 3×5 piksel sayı göstergesi, opsiyonel bildirim sesleri ve açılıp kapatılabilir 8-bit ambient ofis radyosu.
* **Türkiye Saati Senkronizasyonu & Zaman Simülatörü:** BIST, NASDAQ, TEFAS ve Emtia seans saatlerine göre mesai takibi; gündüz / gün batımı / gece aydınlatması ve KF-84 retro arcade molaları.
* **Güvenli Tarayıcı Demo Modu:** GitHub Pages üzerinde hiçbir backend veya API anahtarı gerektirmeden tarayıcı içi simülasyon motoruyla eksiksiz çalışır.

---

## 👥 Ajan Kadrosu ve Rolleri

| Karakter | Rol | Takip Ettiği Piyasa | Mesai Saatleri (TR) | Davranış & Özellik |
| :--- | :--- | :--- | :--- | :--- |
| **Volkan** | **Baş Portföy Yöneticisi** | Tüm Portföy | 09:00 - 23:30 | Merkez ofisinde ekibi yönetir, Nemotron ile nihai kararları onaylar/reddeder. |
| **Cengiz** | **BIST Kıdemli Analisti** | Borsa İstanbul | 09:30 - 18:30 | 10:00 seansı öncesi gelir, KAP ve hisse çarpanlarını inceler. |
| **Asuman** | **NASDAQ Analisti** | ABD Borsaları | 16:00 - 23:30 | Wall Street açılışında masasında olur; teknoloji hisselerini analiz eder. |
| **Doğan** | **Fon Analisti** | TEFAS / Tahvil | 09:00 - 18:00 | Para piyasası, eurobond ve getiri eğrilerini takip eder. |
| **Demir** | **Emtia Analisti** | Ons Altın / Petrol | 09:00 - 20:30 | Değerli metaller ve küresel emtia dengesini izler. |
| **Müjde** | **Haberci & İstihbarat** | Global Haberler | 09:00 - 23:30 | Sıcak haberleri FinBERT ile puanlayıp ilgili uzmanın masasına koşarak taşır. |

---

## 🔒 Güvenlik ve API Anahtarı Politikası

* Bu repoda **asla** gerçek API anahtarı veya `.env` dosyası tutulmaz (`.gitignore` ile korunmaktadır).
* Canlı NVIDIA NIM bağlantısı yalnızca kendi sunucunuzda oluşturacağınız `backend/.env` dosyası üzerinden çalışır (`backend/.env.example` şablonunu kopyalayın).
* API anahtarı girilmediğinde hem sunucu hem de GitHub Pages sürümü otomatik olarak yerleşik finansal simülasyon modunda çalışır.

---

## 🛠️ Kendi Sunucunda Çalıştırma

### Docker Compose ile (Önerilen — Port `8001`)

```bash
cp backend/.env.example backend/.env
# İsteğe bağlı: backend/.env içine kendi NVIDIA_API_KEY anahtarınızı ekleyin
docker compose up -d --build
```

Tarayıcınızda **[http://localhost:8001](http://localhost:8001)** adresini açın.

### Manuel Başlatma

```bash
./start.sh
```

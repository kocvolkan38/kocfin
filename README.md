# 🚀 KocFin — Canlı AI Çoklu-Ajan Finans Platformu & 2D Pixel-Art Trading Floor

<p align="center">
  <a href="https://kocvolkan38.github.io/kocfin/" target="_blank" rel="noopener noreferrer">
    <img src="docs/assets/open_browser_button.svg" alt="KocFin — Tarayıcıda Aç (Canlı Demo)" width="380" />
  </a>
</p>

<p align="center">
  <strong>Tarayıcıda Dene:</strong> <a href="https://kocvolkan38.github.io/kocfin/">kocvolkan38.github.io/kocfin</a> &nbsp;•&nbsp;
  <strong>Android (APK):</strong> <a href="https://github.com/kocvolkan38/kocfin/releases/latest">En Güncel KocFin APK İndir</a>
</p>

---

KocFin; **modern web finans analiz platformu** ile **2D Pixel-Art AI Çoklu-Ajan İşlem Odası (Trading Floor)** görünümünü tek çatı altında birleştiren, **NVIDIA NIM Nemotron** ve **ProsusAI/FinBERT** destekli canlı portföy ve piyasa platformudur.

Web panelindeki **Model Portföy**, 6 AI ajan (**Volkan, Cengiz, Asuman, Doğan, Demir, Müjde**) tarafından canlı olarak yönetilir. Üst bardaki **"Ajanları İzle"** butonuna tıklayarak arkaplanda ofiste neler olup bittiğini tam ekran 2D pixel-art olarak izleyebilir, ajanları takip edebilirsiniz.

## ✨ Öne Çıkan Özellikler

* **Tam Klasik KocFin Web Arayüzü + Arkaplan Pixel-Art Ofis (v3.0.0):**
  * Resmi KocFin logosu, üstte çift şerit akan **BİST & NASDAQ Ticker** bandı.
  * **Genel Bakış, AI Model Portföy (GTL Sıfır-Nakit Kalkanı + 24s Anti-Churn + İşlem Geçmişi), BIST & NASDAQ Hisseleri + TradingView Lightweight Charts Mum Grafikleri + Teknik İndikatörler, TEFAS & Banka Fonları + Eylül 2026 SPK Fon Risk Analizi, Emtialar, İzleme Listesi, FinBERT Haberler, İndikatörler Rehberi, Bildirimler Merkezi, Sürüm Geçmişi ve Ayarlar**.
  * Tek tıkla **"Ajanları İzle"** ile tam ekran 2D Pixel-Art Trading Floor'a geçiş ve **"← Finans Paneli"** ile anında geri dönüş.
* **Bildirim Deep-Link Yönlendirmesi:** Android durum çubuğu bildirimi, tarayıcı bildirimi, uygulama içi toast veya Bildirimler Merkezi'nden herhangi bir bildirime dokununca doğrudan ilgili **Hisse Detay, TEFAS Fon, Emtia, Model Portföy veya Haber** sayfası açılır.
* **Mobil & APK Öncelikli Tam Ekran Deneyimi:**
  * Dikey (portrait) ekranda pixel-art ofis tam ekran çalışır; parmakla kaydırarak (pan) ve pinch-zoom ile gezinebilirsiniz.
  * Herhangi bir ajana dokunduğunuzda kamera yürürken ajanı otomatik takip eder (`cameraFollow`).
  * Telefon yan çevrildiğinde (landscape) hem Finans Paneli hem de Pixel-Art Ofis sorunsuz şekilde yan döner.
* **Doğrudan NVIDIA NIM Bağlantısı (Sunucusuz APK):** Ekstra sunucu adresi gerekmez; **Ayarlar** ekranından kendi NVIDIA NIM API anahtarınızı yazdığınızda Android APK doğrudan modele bağlanarak canlı analiz ve sohbet çalıştırır.
* **Özelleştirilebilir Bildirim Sistemi:** **Ayarlar → Bildirim Ayarları** üzerinden **Yeni Haberler (FinBERT)**, **Sinyal Değişimleri (AL ↔ SAT)**, **Portföye Eklenen / Çıkarılan Enstrümanlar**, **Volkan Kararları** ve **Sert Fiyat Hareketleri** için her kategoriyi ayrı ayrı açıp kapatabilirsiniz.
* **Uygulama İçi GitHub Otomatik Güncelleyici (Android APK):**
  * **Ayarlar → Güncellemeleri Denetle** ile GitHub Releases üzerinden yeni sürüm kontrolü.
  * Yeni sürüm varsa buton **"Güncelle"** olarak değişir, APK'yı uygulama arayüzünde **% ilerleme çubuğuyla** indirir ve indirme bitince doğrudan Android kurulum ekranını açar.
* **Gelişmiş Pixel-Art Ofis Motoru:**
  * Grid tabanlı **BFS Pathfinding**, Y-sorted derinlik çizimi, fotoselli cam kapı, ajanlar arası masa ziyareti + alt **RPG Diyalog Bandı**.
  * LimeZu 16×16 **Karakter Gardırobu** (ten rengini koruyan gerçek piksel palet renklendirme + yeni analist ekleme).
  * **JSON Ofis Düzen Editörü** (16 mobilya, zemin boyama, Undo, JSON İçe/Dışa Aktar).
  * Crisp 3×5 piksel sayı fontu, opsiyonel bildirim sesleri ve **8-Bit Ofis Radyosu**.

---

## 👥 Portföyü Yöneten AI Ajan Kadrosu

| Karakter | Rol | Takip Ettiği Piyasa | Mesai Saatleri (TR) | Davranış & Özellik |
| :--- | :--- | :--- | :--- | :--- |
| **Volkan** | **Baş Portföy Yöneticisi** | Tüm Portföy | 09:00 - 23:30 | Merkez ofisinde ekibi yönetir, 24 saat kuralı ve seans kontrolüyle kararları onaylar/reddeder. |
| **Cengiz** | **BIST Kıdemli Analisti** | Borsa İstanbul | 09:30 - 18:30 | 10:00 seansı öncesi gelir, KAP ve hisse çarpanlarını inceler, raporunu Volkan'a taşır. |
| **Asuman** | **NASDAQ Analisti** | ABD Borsaları | 16:00 - 23:30 | Wall Street açılışında masasında olur; AI ve teknoloji hisselerini analiz eder. |
| **Doğan** | **Fon Analisti** | TEFAS / Tahvil | 09:00 - 18:00 | Para piyasası, eurobond ve getiri eğrilerini takip eder. |
| **Demir** | **Emtia Analisti** | Ons Altın / Petrol | 09:00 - 20:30 | Değerli metaller ve küresel emtia dengesini izler. |
| **Müjde** | **Haberci & İstihbarat** | Global Haberler | 09:00 - 23:30 | Sıcak haberleri FinBERT ile puanlayıp ilgili uzmanın masasına koşarak taşır. |

---

## 🔒 Güvenlik ve API Anahtarı Politikası

* Bu repoda **asla** gerçek API anahtarı, `.env` dosyası veya imzalama keystore'u tutulmaz (`.gitignore` ile korunmaktadır).
* Canlı NVIDIA NIM bağlantısı yalnızca kendi sunucunuzda oluşturacağınız `backend/.env` dosyası üzerinden çalışır (`backend/.env.example` şablonunu kopyalayın).
* GitHub Pages web demosu ve Android APK, sunucu bağlantısı olmadan yerleşik canlı simülasyon motoruyla güvenli şekilde çalışır; Android APK'da **Ayarlar** ekranından kendi NVIDIA NIM API anahtarınızı girerek doğrudan modele bağlanabilirsiniz (anahtarınız yalnızca cihazınızda saklanır).

---

## 🛠️ Kendi Sunucunda Çalıştırma

### Docker Compose ile (Önerilen — Port `8001`)

```bash
cp backend/.env.example backend/.env
# İsteğe bağlı: backend/.env içine kendi NVIDIA_API_KEY anahtarınızı ekleyin
docker compose up -d --build
```

Tarayıcınızda **[http://localhost:8001](http://localhost:8001)** adresini açın.

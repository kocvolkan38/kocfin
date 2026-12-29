# 🚀 KocFin - Canlı AI Çoklu-Ajan Portföy & İşlem Odası (Trading Floor)

KocFin, Kantan (`kantan.news/game`) konseptinden ilham alınarak geliştirilmiş; **NVIDIA NIM Nemotron** modeli ile güçlendirilmiş **2D Pixel-Art Canlı Finans ve Portföy Simülasyonu**dur.

---

## 👥 Ajan Kadrosu ve Rolleri

| Karakter | Rol | Takip Ettiği Piyasa | Mesai Saatleri (TR) | Davranış & Özellik |
| :--- | :--- | :--- | :--- | :--- |
| **Volkan** | **Baş Portföy Yöneticisi** | Tüm Portföy | 09:00 - 23:30 | Tüm piyasalar kapanana kadar merkez masasında ekibi yönetir, Nemotron ile nihai kararları onaylar. |
| **Cengiz** | **BIST Kıdemli Analisti** | Borsa İstanbul | 09:30 - 18:30 | 10:00 seansı öncesi gelir, KAP ve hisse çarpanlarını inceler. |
| **Asuman** | **NASDAQ Analisti** | ABD Borsaları | 16:00 - 23:30 | Wall Street açılışında masasında olur; teknoloji hisselerini analiz eder. |
| **Doğan** | **Fon Analisti** | TEFAS / Tahvil | 09:00 - 18:00 | Para piyasası, eurobond ve getiri eğrilerini takip eder. |
| **Demir** | **Emtia Analisti** | Ons Altın / Petrol | 09:00 - 20:30 | Değerli metaller ve küresel emtia dengesini izler. |
| **Müjde** | **Haberci & İstihbarat** | Global Haberler | Dinamik | Haber terminalinden gelen sıcak haberleri koşarak ilgili uzmanın masasına taşır. |

---

## 🕹️ Özel Özellikler

1. **Retro Arcade Oyun Makinesi (KF-84):** Mola alanında yer alır. Ajanlar piyasanın sakin olduğu anlarda veya molada arcade makinesinin başına giderek oyun oynar ve yüksek skor baloncukları çıkarır.
2. **Türkiye Saati ile Senkron Duvar Saati:** Ofisin duvarında İstanbul saati (UTC+3) anlık işler. Ajanlar piyasalar açılmadan 30 dk önce gelir, piyasa kapanışından 30 dk sonra çıkar.
3. **Zaman Simülatörü:** Üst bardaki saate tıklayarak istediğin saati (09:30 BIST açılışı, 16:30 NASDAQ açılışı, 21:00 Akşam seansı vb.) simüle edebilirsin.
4. **Gece / Gündüz Aydınlatması:** Saat 17:00'de gün batımı altın tonuna, 19:30'dan sonra ise koyu gece moduna geçer; monitörler, arcade makinesi ve lambalar neon parıldar.
5. **Kantan Tarzı Canlı Log Akışı:** Ekranın altında akan kartlar ve genişletilebilir terminal paneli.
6. **NVIDIA NIM API Kutusu:** Sağ üstteki butona tıklayarak API anahtarını girebilir, anında test edebilirsin. Anahtar girilmediğinde sistem otomatik olarak zengin finansal simülasyon modunda çalışır.

---

## 🚀 Başlatma

Terminalde tek bir komutla başlatabilirsin:

```bash
./start.sh
```

Ardından tarayıcında **[http://127.0.0.1:8000](http://127.0.0.1:8000)** adresine gitmen yeterlidir!

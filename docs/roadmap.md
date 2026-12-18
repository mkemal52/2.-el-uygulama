# MaküPazar — Web ve Mobil Dönüşüm Yol Haritası

Bu belge, **WinForms + MSSQL** tabanlı MaküPazar uygulamasını kademeli, güvenli ve sürdürülebilir biçimde önce **Web**'e, ardından **Mobil (iOS & Android)** platformlara taşıma yol haritasını takip eder.

## Temel Çalışma İlkeleri
1. **API-First + Kademeli Geçiş:** Mevcut `MakuPazar.Core` iş mantığı ve `MakuPazarDB` korunur; WinForms bozulmadan Web API ve React arayüzü üzerine kurulur.
2. **Küçük Çalışan Dilimler:** Her kilometre taşı kendi içinde derlenir, test edilir ve doğrulanır.
3. **Güvenlik Varsayılan:** Parolalar, cookie/token, yetki (IDOR/RBAC) ve dosya yükleme kontrolleri sonradan değil ilk günden uygulanır.

---

## Kilometre Taşları

### M0 — Keşif ve Analiz ✅
- Mevcut mimari, 10 tablo, 38 Stored Procedure, 2 Trigger ve 6 WinForms ekranı incelendi.
- Web ve mobil öncesi düzeltilmesi gereken 10 kritik/orta bulgu belirlendi.

### M1 — Sertleştirme ve İskelet Kurulumu 🔄
- [x] Repo ve `MakuPazarDB` tam yedeği alındı (`MakuPazar_Backup_20261218`).
- [x] `docs/` altında yol haritası, mimari ve güvenlik kontrol listesi oluşturuldu.
- [ ] `Database/Migrations/001_WebVeGuvenlikTemeli.sql` (yeni güvenlik tabloları, aktif sipariş tekillik indeksi, `@Basarili` SP güncellemeleri, `sp_EnCokSatanOgrenciler` ciro düzeltmesi, sayfalı `sp_IlanlariFiltreleSayfali`).
- [ ] `Core` sertleştirmesi (`IGorselDeposu`, `Decimal(12,2)`, PBKDF2 600k + lazy upgrade, hesap kilitleme, `SayfaliSonuc<T>`).
- [ ] `Api/` (`MakuPazar.Api`) ve `Web/` (`React + TypeScript + Vite + Tailwind`) proje iskeletleri.

### M2 — Yürüyen İskelet (Giriş + Vitrin + İlan CRUD) 🔄
- [ ] Cookie Auth (`HttpOnly`, `SameSite=Lax`), CSRF koruması (`X-MakuPazar-Client`), Rate Limiting, Global ProblemDetails, Güvenlik Başlıkları.
- [ ] Güvenli medya yükleme/sunma (`/api/v1/media/upload`, magic-byte doğrulama).
- [ ] Vitrin (arama, kategori, tür, durum, fiyat, sıralama, sayfalama), İlan Detay, İlan Ekle/Düzenle/Sil, Favoriler, Kayıt/Giriş.
- [ ] 3 tema desteği (`Koyu`, `Açık`, `Pembe-Yeşil`).

### M3 — Web MVP v1.0 (Tüm Çekirdek Modüller) ⏳
- **M3A:** Profilim & Satıcı Profili + çoklu fotoğraf yönetimi.
- **M3B:** Teklifler, karşı teklif pazarlığı ve akıllı `SATIS ↔ IHTIYAC` eşleşme ekranı.
- **M3C:** Siparişler (karşılıklı onay, 15 günlük otomatik onay `BackgroundService`), 1–5 yıldız değerlendirme.
- **M3D:** Mesajlaşma ve Bildirimler (REST + isteğe bağlı SignalR anlık bildirim).
- **M3E:** Satıcı Sıralaması, Yönetici Paneli (`[Authorize(Roles = "Yonetici")]`), opsiyonel `@mehmetakif.edu.tr` e-posta doğrulama & şifre sıfırlama.
- **M3F:** Mobil responsive iyileştirmeler + **PWA** desteği.

### M4 — Pilot Canlı Yayın ⏳
- Güvenlik kontrol listesi tam doğrulama ve kritik IDOR/fiyat manipülasyonu testleri.
- VPS (Docker + Caddy otomatik HTTPS) veya Azure yayını, medya depolama, günlük şifreli yedek + geri yükleme tatbikatı, Sentry hata izleme.

### M5 — WinForms Emekliliği ⏳
- Web tam olgunlaştığında canlıda yalnızca API erişiminin açık bırakılması.

### M6 — Mobil Uygulama (React Native / Expo) ⏳
- API'ye kısa ömürlü JWT Access Token + Refresh Token Rotation eklenmesi.
- Expo ile iOS & Android uygulaması: Vitrin, İlan Detay, Kamera ile Hızlı İlan, Mesajlar/Push Bildirimleri, Siparişler/Profil, SecureStore + biyometrik giriş.

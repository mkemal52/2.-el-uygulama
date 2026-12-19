# Öğrencidenn — Web ve Mobil Dönüşüm Yol Haritası

Bu belge, **WinForms + MSSQL** tabanlı uygulamanın kademeli, güvenli ve sürdürülebilir biçimde önce **Öğrencidenn Web**'e, ardından **Mobil (iOS & Android)** platformlara taşınma yol haritasını takip eder.

## Temel Çalışma İlkeleri
1. **API-First + Kademeli Geçiş:** Mevcut `MakuPazar.Core` iş mantığı ve `MakuPazarDB` korunur; WinForms bozulmadan Web API ve React arayüzü üzerine kurulur.
2. **Küçük Çalışan Dilimler:** Her kilometre taşı kendi içinde derlenir, test edilir ve doğrulanır.
3. **Güvenlik Varsayılan:** Parolalar, cookie/token, yetki (IDOR/RBAC), `.edu.tr` e-posta doğrulama ve dosya yükleme kontrolleri ilk günden uygulanır.

---

## Kilometre Taşları

### M0 — Keşif ve Analiz ✅
- Mevcut mimari, 10 tablo, 38 Stored Procedure, 2 Trigger ve 6 WinForms ekranı incelendi.
- Web ve mobil öncesi düzeltilmesi gereken 10 kritik/orta bulgu belirlendi.

### M1 — Sertleştirme ve İskelet Kurulumu ✅
- [x] Repo ve `MakuPazarDB` tam yedeği alındı (`MakuPazar_Backup_20261218`).
- [x] `docs/` altında yol haritası, mimari ve güvenlik kontrol listesi oluşturuldu.
- [x] `Database/Migrations/001_WebVeGuvenlikTemeli.sql` ve `002_OgrencidennVeEpostaDogrulama.sql` uygulandı.
- [x] `Core` sertleştirmesi (`IGorselDeposu`, `Decimal(12,2)`, PBKDF2 600k + lazy upgrade, hesap kilitleme, `.edu.tr` uzantı politikası, `SayfaliSonuc<T>`).
- [x] `Api/` (`MakuPazar.Api`) ve `Web/` (`React + TypeScript + Vite + Tailwind`) proje iskeletleri kuruldu.

### M2 — Yürüyen İskelet (Giriş + Vitrin + İlan CRUD) ✅
- [x] Cookie Auth (`Ogrencidenn.Auth`, `HttpOnly`, `SameSite=Lax`), CSRF koruması (`X-MakuPazar-Client`), Rate Limiting, Global ProblemDetails, Güvenlik Başlıkları.
- [x] Güvenli medya yükleme/sunma (`/api/v1/media/upload`, magic-byte doğrulama).
- [x] Vitrin (arama, kategori, tür, durum, fiyat, sıralama, sayfalama), İlan Detay, İlan Ekle/Düzenle/Sil, Favoriler, Kayıt/Giriş.
- [x] 3 tema desteği (`Koyu`, `Açık`, `Pembe & Yeşil`).

### M3 — Web MVP v1.0 (Tüm Çekirdek Modüller + Öğrencidenn + PWA) ✅
- [x] **M3A:** Profilim & Satıcı Profili (`OgrenciNo` KVKK gizliliğiyle).
- [x] **M3B:** Teklifler, karşı teklif pazarlığı ve akıllı `SATIS ↔ IHTIYAC` eşleşme ekranı.
- [x] **M3C:** Siparişler (karşılıklı onay, `BackgroundService` ile 15 günlük otomatik onay), 1–5 yıldız değerlendirme.
- [x] **M3D:** Mesajlaşma ve sağ üstte zil bildirim paneli.
- [x] **M3E:** Satıcı Sıralaması, Yönetici Paneli (`[Authorize(Roles = "Yonetici")]`), tüm üniversiteler (`.edu.tr`) için e-posta doğrulamalı kayıt.
- [x] **M3F:** **Öğrencidenn** marka dönüşümü, modern özel seçim kutuları, **PWA** (`manifest.webmanifest`, `sw.js`, `icon.svg`).

### M3.5 — Yayın Öncesi Sertleştirme ✅
- [x] **Seviye 1 Sahte Hesap Koruması:** `.edu.tr` alan adından otomatik üniversite tespiti, sayısal e-postadan öğrenci no çıkarımı, ad-soyad filtresi ve kayıt sonrası okul/kimlik kilidi.
- [x] **Gelişmiş Yönetici Paneli:** Kullanıcı arama/filtreleme, bilgi düzenleme, aktif/pasif yapma, rol değiştirme, manuel e-posta onayı ve ilan durumu yönetimi.
- [x] **Şifre & Üniversite Filtresi:** E-posta ile **Şifremi Unuttum / Şifre Sıfırla** (30 dk, tek kullanımlık token), **Profilim → Şifre Değiştir**, vitrinde **Üniversiteye Göre Filtreleme** ve **Sadece Kendi Üniversitem** kısayolu.

### M4 — Pilot Canlı Yayın 🔄
- [x] Çok aşamalı üretim `Dockerfile` (React + Vite `wwwroot` + .NET 10 API, non-root kullanıcı).
- [x] `docker-compose.yml` (`mssql` + `api` + `caddy` otomatik Let's Encrypt HTTPS) ve ters vekil (`ForwardedHeaders`, `HSTS`) ayarları.
- [x] Tek komut migrasyon (`deploy/migrate.sh`), günlük veritabanı yedekleme (`deploy/backup-db.sh`) ve adım adım kurulum rehberi (`docs/deploy-guide.md`).
- [ ] Domain + VPS / Azure for Students üzerinde ilk canlı kurulum ve Brevo/Resend DNS (SPF/DKIM) bağlantısı.

### M5 — WinForms Emekliliği ⏳
- Web tam olgunlaştığında canlıda yalnızca API erişiminin açık bırakılması.

### M6 — Mobil Uygulama (React Native / Expo) 🔄
- [x] **M6A:** API'ye çift kimlik doğrulama (`SmartAuth`: Web Cookie + Mobil **JWT Access Token** & **Refresh Token Rotation** + reuse detection).
- [x] **M6B:** `Mobile/` Expo TypeScript uygulaması (SecureStore, otomatik token yenileme, yeni pembe kep/yeşil rozet logosu, 3 tema, 2 sütun Vitrin, İlan Detay, Kamera/Galeri ile İlan Ver, Favoriler, Mesajlar/Sohbet, Siparişler, Teklifler/Akıllı Eşleşmeler, Bildirimler, Profil).
- [ ] Expo Go saha testi, Push Bildirimleri (Expo/FCM) ve Google Play (\$25) / App Store (\$99/yıl) yayını.

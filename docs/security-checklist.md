# Öğrencidenn — Güvenlik Kontrol Listesi

## 8 Tavizsiz Güvenlik Kuralı
1. **MSSQL internete kapalı:** Veritabanı portları dış dünyaya açılmaz; yalnızca API sunucusu bağlanır.
2. **Parolalar güçlü ve yükseltilebilir:** PBKDF2-SHA256 (**600.000 tur** + 16-byte tuz + `FixedTimeEquals`); eski 100.000 turlu hash'ler başarılı girişte sessizce 600.000 tura yükseltilir.
3. **Parametreli SQL ve açık DTO:** Dinamik SQL yok; DB varlıkları doğrudan API'den alınmaz/dönülmez.
4. **Sunucu taraflı yetki ve sahiplik (IDOR koruması):** `KullaniciId` / `IslemYapanId` her zaman sunucudaki oturum (`ClaimTypes.NameIdentifier`) üzerinden alınır; istemciden gelen ID'ye güvenilmez.
5. **Güvenli oturum saklama:** Web'de `HttpOnly` + `SameSite=Lax` (+ canlıda `Secure`) cookie (`Ogrencidenn.Auth`) kullanılır; token `localStorage` içine konmaz.
6. **Brute-force, e-posta doğrulama ve CSRF koruması:** `/api/v1/auth/*` için rate limiting, başarısız denemede hesap kilitleme (`KilitBitisTarihiUtc`), `.edu.tr` alan adı + SHA-256 hashli token ile e-posta doğrulama ve yazma uçlarında özel istemci başlığı (`X-MakuPazar-Client`) kontrolü.
7. **Sırlar ve canlı veri izolasyonu:** `appsettings.json`, `appsettings.*.json`, `dev-emails.log` ve `.bak` dosyaları Git'e gönderilmez.
8. **İzleme ve yedekleme:** Kritik işlemlerde `AuditLoglar` kaydı, standart `ProblemDetails` hata yanıtları (stack trace sızdırmadan) ve düzenli yedekleme.

---

## M0 Keşif Bulgularının Durumu

| # | Bulgu | Durum (M1–M3) |
| :--- | :--- | :--- |
| 1 | Yerel disk görsel yolu (`C:\Users\...`) sızıntısı ve yükleme güvenliği | ✅ `IGorselDeposu` + `WebGorselServisi` (magic-byte doğrulama, `/media/...`) |
| 2 | `sp_TeklifYanitla`, `sp_TeklifKarsiTeklif`, `sp_SiparisOnayla` hatalı durumda `Basarili=true` dönmesi | ✅ `@Basarili BIT OUTPUT` eklendi; servis ve API doğru hata kodunu döner |
| 3 | `sp_SiparisOlustur` çift sipariş riski ve fiyat manipülasyonu | ✅ `WITH (UPDLOCK, HOLDLOCK)` + `UQ_Siparisler_AktifIlan`; fiyat API'de istemciden alınmaz |
| 4 | KVKK (`OgrenciNo` sızıntısı), yetki, lockout, `.edu.tr` doğrulama ve şifre sertleştirme | ✅ `OgrenciNo` halka açık DTO'lardan çıkarıldı; 600k PBKDF2 + lockout + `.edu.tr` e-posta doğrulama + `AuditLoglar` aktif |
| 5 | Listelerde sayfalama eksikliği ve `NEWID()` sıralaması | ✅ `sp_IlanlariFiltreleSayfali` (`OFFSET/FETCH`, varsayılan `EnYeni`) eklendi |
| 6 | GET isteklerinde yazma yan etkileri | ✅ 15 günlük otomatik onay `OtomatikSiparisOnayServisi` (`BackgroundService`) içine taşındı |
| 7 | `sp_EnCokSatanOgrenciler` ciro katlanma hatası | ✅ CTE ile `SatisOzeti` ve `PuanOzeti` ayrılarak düzeltildi |
| 8 | `SqlDbType.Decimal` için `Precision/Scale` eksikliği | ✅ `VeritabaniBaglantisi.DecimalParametreEkle(12, 2)` tüm depolara uygulandı |
| 9 | Saat dilimi (UTC) ve eşzamanlılık | ✅ Güvenlik/token tablolarında `SYSUTCDATETIME()` kullanıldı; siparişlerde `UPDLOCK/HOLDLOCK` aktif |
| 10 | Yapısal loglama ve hata gizleme | ✅ API'de `ILogger` + `ProblemDetails` aktif |

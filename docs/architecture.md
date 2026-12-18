# Öğrencidenn — Sistem Mimarisi

## Genel Bakış

**Öğrencidenn**, mevcut **`.NET 10` `MakuPazar.Core`** iş ve veri katmanını koruyarak WinForms masaüstü uygulamasının yanına **ASP.NET Core Web API (`MakuPazar.Api`)** ve **React + TypeScript (`Web/`)** katmanlarını ekleyen modüler bir yapı kullanır.

```text
[ React + TS Web / PWA ]         [ WinForms (Mevcut) ]        [ Expo Mobil (M6) ]
            |                              |                           |
      Cookie + CSRF                 Doğrudan Core               JWT + Refresh (M6)
            v                              |                           v
+-----------------------------------------------------------------------------+
|                    ASP.NET Core 10 Web API (MakuPazar.Api)                  |
|  Rate Limit | Security Headers | E-posta Doğrulama | BackgroundService      |
+-----------------------------------------------------------------------------+
            |                              |
            +--------------+---------------+
                           v
+-----------------------------------------------------------------------------+
|                   MakuPazar.Core (.NET 10 Sınıf Kitaplığı)                  |
|  Models | Services (Kullanici, Ilan, Teklif, Sosyal, Rapor) | DataAccess    |
+-----------------------------------------------------------------------------+
                           |
                           v
+-----------------------------------------------------------------------------+
|                Microsoft SQL Server / LocalDB (MakuPazarDB)                 |
|       10 Ana Tablo + 4 Güvenlik Tablosu | Stored Procedures | Triggers      |
+-----------------------------------------------------------------------------+
```

## Katman Sorumlulukları

- **`Models/`, `DataAccess/`, `Services/` (`MakuPazar.Core`):** UI bağımsız alan modelleri, ADO.NET Stored Procedure depoları, PBKDF2-SHA256 parola hashleme (`SifreHashleyici`), `.edu.tr` alan adı politikası (`AuthPolitikasi`), görsel depolama soyutlaması (`IGorselDeposu`) ve iş kuralları.
- **`Api/` (`MakuPazar.Api`):**
  - `Endpoints/`: Minimal API uç noktaları (`AuthEndpoints`, `CatalogEndpoints`, `MarketplaceEndpoints`, `MediaEndpoints`).
  - `Contracts/`: İstemciye dönülen güvenli DTO'lar (`OgrenciNo` gibi KVKK verileri yalnızca kullanıcının kendisine ve yöneticiye döner; `SifreHash` asla dönmez).
  - `Services/`: `WebGorselServisi` (magic-byte doğrulama), `EpostaGonderici` (SMTP / Dev log), `OtomatikSiparisOnayServisi` (15 günlük arka plan onayı).
- **`Web/`:** React 19 + TypeScript + Vite + Tailwind CSS v4 + TanStack Query + PWA (`manifest.webmanifest`, `sw.js`).
  - Geliştirmede Vite proxy (`/api` ve `/media` → `http://localhost:5080`) ile aynı origin cookie akışı sağlanır.
  - 3 tema (`Koyu`, `Açık`, `Pembe & Yeşil`) CSS değişkenleriyle sunulur.
- **`Database/Migrations/`:** Geriye dönük uyumlu, idempotent T-SQL şema ve SP güncellemeleri.

# Öğrencidenn — Azure for Students (0 TL) Canlı Yayın Rehberi

Bu rehberle **Öğrencidenn** uygulamasını kredi kartı girmeden, kalıcı HTTPS adresiyle (`https://<uygulama-adin>.azurewebsites.net`) 7/24 canlıya alabilirsin.

---

## 1. Azure for Students Hesabını Aç
1. [https://azure.microsoft.com/free/students](https://azure.microsoft.com/free/students) adresine git.
2. **Start free** butonuna bas.
3. Okul e-postanla (`@ogr.mehmetakif.edu.tr`) öğrenci doğrulamasını tamamla.
   - Kredi kartı istenmez.
   - 100$ ücretsiz kredi + sürekli ücretsiz katmanlar (F1 App Service ve Azure SQL Free Offer) açılır.

---

## 2. Azure SQL Database Oluştur (0 TL — Auto-Pause Açık)
1. Azure Portal üst arama kutusuna **SQL databases** yaz ve **+ Create** tıkla.
2. **Subscription:** `Azure for Students`
3. **Resource group:** Create new → `rg-ogrencidenn`
4. **Database name:** `OgrencidennDB`
5. **Server:** Create new →
   - **Server name:** benzersiz bir isim (örn. `ogrencidenn-sql-52`)
   - **Location:** `(Europe) West Europe` *(veya Türkiye'ye yakın `Italy North` / `Germany West Central`)*
   - **Authentication method:** `Use SQL authentication`
   - **Server admin login:** `sqladmin` *(hatırlayacağın güçlü bir kullanıcı adı)*
   - **Password:** güçlü bir şifre belirle ve güvenli bir yere not al.
6. **Want to use SQL elastic pool?** `No`
7. **Compute + storage:** `Configure database` tıkla →
   - **Apply offer: Free** *(Ücretsiz Teklif — en önemli adım!)*
   - **When free limit is reached:** **`Auto-pause the database until next month`** seç *(bu sayede asla ücret yazmaz!)*
8. **Networking** sekmesi:
   - **Connectivity method:** `Public endpoint`
   - **Allow Azure services and resources to access this server:** **`Yes`**
   - **Add current client IP address:** **`Yes`** *(kendi bilgisayarından şema kurmak için)*
9. **Review + create** → **Create**.

Oluşunca veritabanının **Connection strings** kısmından bağlantı bilgisini not al. Şu biçimdedir:
```
Server=tcp:<sunucu-adin>.database.windows.net,1433;Initial Catalog=OgrencidennDB;Persist Security Info=False;User ID=sqladmin;Password=<SIFREN>;MultipleActiveResultSets=False;Encrypt=True;TrustServerCertificate=False;Connection Timeout=30;
```

---

## 3. Veritabanı Tablolarını ve SP'leri Tek Komutla Kur
Kendi bilgisayarında PowerShell aç ve proje klasöründe şu komutu çalıştır:
```powershell
cd "C:\Users\Mustafa Kemal\Projects\MakuPazar"
.\Scripts\Deploy-AzureSql.ps1 `
  -Server "<sunucu-adin>.database.windows.net" `
  -Database "OgrencidennDB" `
  -Username "sqladmin" `
  -Password "<SIFREN>"
```
Sonunda şu özeti görmelisin:
- `TabloSayisi`: **14**
- `KategoriSayisi`: **12**
- `HataliSpSayisi`: **0**

---

## 4. Azure App Service Oluştur (F1 Free — Linux / .NET 10)
1. Azure Portal üst arama kutusuna **App Services** yaz ve **+ Create → Web App** tıkla.
2. **Subscription:** `Azure for Students`
3. **Resource Group:** `rg-ogrencidenn`
4. **Name:** benzersiz isim (örn. `ogrencidenn` → adresin `https://ogrencidenn.azurewebsites.net` olur)
5. **Publish:** `Code`
6. **Runtime stack:** `.NET 10 (LTS)`
7. **Operating System:** `Linux`
8. **Region:** SQL veritabanınla **aynı bölgeyi** seç *(daha hızlı çalışır!)*
9. **Pricing plan:** **`Free F1`** (`0 TL / ay`)
10. **Review + create** → **Create**.

---

## 5. Ortam Değişkenlerini (Environment Variables) Gir
App Service sayfasında sol menüden **Settings → Environment variables → App settings** bölümüne girip aşağıdakileri **+ Add** ile ekle ve **Apply** butonuna bas:

| Name | Value |
| :--- | :--- |
| `ASPNETCORE_ENVIRONMENT` | `Production` |
| `Veritabani__BaglantiCumlesi` | 2. adımdaki Azure SQL connection string |
| `Jwt__SigningKey` | En az 40 karakterlik rastgele güçlü anahtar *(aşağıdaki PowerShell komutuyla üret)* |
| `Medya__YuklemeKlasoru` | `/home/site/uploads` *(kalıcı disk)* |
| `Auth__EpostaDogrulamaZorunlu` | `true` |
| `Eposta__WebTabanUrl` | `https://<uygulama-adin>.azurewebsites.net` |
| `Cors__AllowedOrigins__0` | `https://<uygulama-adin>.azurewebsites.net` |
| `Eposta__SmtpHost` | `smtp.gmail.com` |
| `Eposta__SmtpPort` | `587` |
| `Eposta__SmtpKullanici` | proje Gmail adresin |
| `Eposta__SmtpSifre` | 16 haneli Google Uygulama Şifresi |
| `Eposta__GonderenAd` | `Öğrencidenn` |
| `Eposta__GonderenEposta` | proje Gmail adresin |

Güçlü `Jwt__SigningKey` üretmek için PowerShell komutu:
```powershell
[Convert]::ToBase64String((1..48 | ForEach-Object { Get-Random -Minimum 0 -Maximum 256 }))
```

---

## 6. GitHub Actions ile Canlıya Gönder
1. Azure App Service sayfasında üstten **Download publish profile** tıkla (indirdiğin `.PublishSettings` dosyasının içeriğini not defteriyle açıp kopyala).
2. GitHub reponda **Settings → Secrets and variables → Actions** yolunu aç:
   - **Secrets → New repository secret:**
     - Name: `AZURE_WEBAPP_PUBLISH_PROFILE`
     - Value: `.PublishSettings` dosyasının tüm içeriği
   - **Variables → New repository variable:**
     - Name: `AZURE_WEBAPP_NAME`
     - Value: App Service adın (örn. `ogrencidenn`)
3. GitHub reponda **Actions** sekmesini aç → **Deploy Ogrencidenn to Azure App Service** → **Run workflow** (dal: `feat/web-and-api` veya `main`).
4. 2–3 dakika içinde yeşil tik çıkacak ve siten yayına geçecek!

---

## 7. İlk Canlı Doğrulama & Güvenlik Kontrolü
1. `https://<uygulama-adin>.azurewebsites.net/health` → `{"status":"ok"}`
2. `https://<uygulama-adin>.azurewebsites.net/api/v1/categories` → 12 kategori JSON
3. Ana sayfayı aç, kayıt/doğrulama e-postasını dene (Gmail'den canlı adresli doğrulama linki gelmeli).
4. **Önemli güvenlik notu:** Canlı ortamda bir yönetici hesabı oluşturup güçlü ve benzersiz bir şifre belirle; yerel geliştirme şifrelerini canlıda kullanma.
5. **Bilgi:** Ücretsiz F1 planda ~20 dk ziyaretçi gelmezse uyku moduna geçer, ilk giren kişide 5–10 sn içinde uyanır.

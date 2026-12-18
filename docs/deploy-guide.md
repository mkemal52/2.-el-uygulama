# Öğrencidenn — Canlı Yayın (Deployment) Rehberi

Bu rehber, **Öğrencidenn** web uygulamasını ve API'sini tek bir Linux sunucuda (**Docker + Caddy otomatik HTTPS + SQL Server Express**) güvenli ve düşük maliyetle yayına almak için hazırlanmıştır.

---

## 1. Gereksinimler
- **Alan adı (Domain):** Örneğin `ogrencidenn.com` (.com / .com.tr / .app).
- **Sunucu (VPS):** Ubuntu 22.04 veya 24.04 LTS.
  - **En az 2 GB RAM** (SQL Server 2022 Linux için zorunlu alt sınır), **4 GB RAM** önerilir.
  - Uygun öğrenci seçenekleri: **Azure for Students** (ücretsiz \$100 kredi ile B2s sanal makine) veya **Hetzner CX22**.
- **Açık Portlar:** Güvenlik duvarında (Firewall / Cloud NSG) yalnızca `22` (SSH), `80` (HTTP → HTTPS yönlendirmesi) ve `443` (HTTPS) açık olmalıdır. `1433` (SQL) portu **dışarıya kesinlikle açılmaz**.

---

## 2. DNS Ayarları
Alan adı panelinden aşağıdaki kayıtları ekle (`<SUNUCU_IP>` yerine VPS IP adresini yaz):

| Tür | Ad | Değer |
| --- | --- | --- |
| `A` | `@` | `<SUNUCU_IP>` |
| `CNAME` veya `A` | `www` | `<SUNUCU_IP>` |

---

## 3. Sunucuya Docker Kurulumu
Sunucuya SSH ile bağlanıp Docker ve Compose eklentisini kur:

```bash
sudo apt-get update
sudo apt-get install -y ca-certificates curl git
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker "$USER"
```

*(Oturumu kapatıp tekrar bağlandıktan sonra `docker compose version` ile doğrula.)*

---

## 4. Projeyi Çekme ve `.env` Hazırlama

```bash
git clone -b feat/web-and-api https://github.com/mkemal52/2.-el-uygulama.git ogrencidenn
cd ogrencidenn
cp deploy/.env.example .env
nano .env
```

`.env` içine kendi değerlerini yaz:
- `DOMAIN=ogrencidenn.com`
- `MSSQL_SA_PASSWORD=...` *(en az 8 karakter; büyük harf, küçük harf, rakam ve sembol içermeli)*
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` *(aşağıdaki 6. adıma bak)*

> [!IMPORTANT]
> `.env` dosyası `.gitignore` içindedir; sunucu dışında kimseyle paylaşma ve repoya yükleme.

---

## 5. Uygulamayı Ayağa Kaldırma ve Veritabanı Kurulumu

### A) Konteynerleri Başlat
```bash
docker compose up -d --build
```
İlk derleme 2–4 dakika sürer. Caddy, alan adına gelen ilk istekte Let's Encrypt üzerinden ücretsiz **HTTPS sertifikasını** otomatik alır.

### B) Veritabanını Oluştur ve Migrasyonları Uygula
Çalıştırılabilir izni verip betiği başlat:

```bash
chmod +x deploy/migrate.sh deploy/backup-db.sh
./deploy/migrate.sh --init
```

*(Yerel bilgisayardan mevcut bir `.bak` yedeğini taşıdıysan `--init` yerine yedeği restore ettikten sonra yalnızca `./deploy/migrate.sh` çalıştırman yeterlidir.)*

### C) Sağlık Kontrolü
```bash
curl -fsS https://ogrencidenn.com/health
```
`{"status":"ok"}` yanıtını görüyorsan site canlıdır.

---

## 6. Canlı E-posta Ayarları (Brevo / Resend)
Gmail Uygulama Şifresi yalnızca geliştirme testi içindir. Canlıda `.edu.tr` üniversite sunucularının mailleri spama atmaması için profesyonel bir sağlayıcı kullan:

1. **Brevo** (ücretsiz günde ~300 e-posta) veya **Resend** (ücretsiz ayda ~3.000 e-posta) hesabı aç.
2. Alan adını (`ogrencidenn.com`) doğrula; panelin verdiği **SPF (`TXT`)** ve **DKIM (`TXT`/`CNAME`)** kayıtlarını DNS paneline ekle.
3. Aldığın SMTP bilgilerini sunucudaki `.env` dosyasına yazıp API'yi yenile:
   ```bash
   docker compose up -d api
   ```

---

## 7. Yönetici Hesabı ve Güvenlik Kontrolü
- İlk yönetici girişi sonrası **Profilim → Güvenlik ve Şifre Değiştir** bölümünden varsayılan şifreyi hemen güçlü bir şifreyle değiştir (yereldeki `5252` şifresi **canlıda kullanılmamalıdır**).
- `Production` ortamında API:
  - Çerezleri `Secure` (`Only HTTPS`), `HttpOnly` ve `SameSite=Lax` olarak gönderir.
  - HSTS (`Strict-Transport-Security`), `nosniff`, `X-Frame-Options: DENY` başlıklarını uygular.
  - `/api/v1` için dakika başına hız sınırı (`120` genel, `15` auth) ve `X-MakuPazar-Client: web` kontrolü uygular.

---

## 8. Günlük Otomatik Yedekleme ve Geri Yükleme

### Günlük Cron Ayarı (her gece UTC 03:00)
```bash
crontab -e
```
En alta şu satırı ekle (kullanıcı yolunu kendi klasörüne göre düzenle):
```cron
0 3 * * * cd /home/ubuntu/ogrencidenn && ./deploy/backup-db.sh >> /var/log/ogrencidenn-backup.log 2>&1
```
Betik son 7 günün `.bak.gz` yedeğini `./backups/` altında tutar. Yüklenen ilan/profil fotoğrafları da `ogrencidenn_uploads` Docker volume içinde saklanır.

### Yedekten Geri Yükleme (Restore Tatbikatı)
```bash
gzip -dk backups/MakuPazarDB_YYYYMMDD_HHMMSS.bak.gz
MSSQL_CID="$(docker compose ps -q mssql)"
docker cp backups/MakuPazarDB_YYYYMMDD_HHMMSS.bak "${MSSQL_CID}:/var/opt/mssql/restore.bak"
docker compose exec -T mssql /opt/mssql-tools18/bin/sqlcmd \
  -S localhost -U sa -P "$MSSQL_SA_PASSWORD" -C -b \
  -Q "RESTORE DATABASE [MakuPazarDB] FROM DISK = N'/var/opt/mssql/restore.bak' WITH REPLACE;"
```

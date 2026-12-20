using System.Data;
using MakuPazar.Core.Models;
using Microsoft.Data.SqlClient;

namespace MakuPazar.Core.DataAccess;

/// <summary>
/// Brute-force hesap kilitleme, PBKDF2 hash yükseltme ve güvenlik denetim izi (AuditLoglar)
/// işlemlerini yöneten veri erişim sınıfı.
/// </summary>
public sealed class GuvenlikDeposu
{
    private readonly VeritabaniBaglantisi _veritabani;

    public GuvenlikDeposu(VeritabaniBaglantisi veritabani)
    {
        _veritabani = veritabani;
    }

    public async Task<KullaniciGuvenlikDurumu?> DurumGetirAsync(int kullaniciId, CancellationToken iptal = default)
    {
        await using var baglanti = await _veritabani.AcikBaglantiAlAsync(iptal);
        await using var komut = VeritabaniBaglantisi.ProsedurKomutuOlustur(
            baglanti, "dbo.sp_KullaniciGuvenlikDurumuGetir");

        komut.Parameters.Add("@KullaniciId", SqlDbType.Int).Value = kullaniciId;

        await using var r = await komut.ExecuteReaderAsync(iptal);
        if (!await r.ReadAsync(iptal))
            return null;

        return new KullaniciGuvenlikDurumu(
            EpostaDogrulandiMi: r.GetBoolean(r.GetOrdinal("EpostaDogrulandiMi")),
            BasarisizGirisSayisi: r.GetInt32(r.GetOrdinal("BasarisizGirisSayisi")),
            KilitBitisTarihiUtc: r.IsDBNull(r.GetOrdinal("KilitBitisTarihiUtc"))
                ? null
                : DateTime.SpecifyKind(r.GetDateTime(r.GetOrdinal("KilitBitisTarihiUtc")), DateTimeKind.Utc));
    }

    public async Task GirisBasarisizKaydetAsync(
        int kullaniciId,
        int maksimumDeneme,
        int kilitDakika,
        CancellationToken iptal = default)
    {
        await using var baglanti = await _veritabani.AcikBaglantiAlAsync(iptal);
        await using var komut = VeritabaniBaglantisi.ProsedurKomutuOlustur(
            baglanti, "dbo.sp_GirisBasarisizKaydet");

        komut.Parameters.Add("@KullaniciId", SqlDbType.Int).Value = kullaniciId;
        komut.Parameters.Add("@MaksimumDeneme", SqlDbType.Int).Value = maksimumDeneme;
        komut.Parameters.Add("@KilitDakika", SqlDbType.Int).Value = kilitDakika;
        await komut.ExecuteNonQueryAsync(iptal);
    }

    public async Task GirisBasariliKaydetAsync(int kullaniciId, CancellationToken iptal = default)
    {
        await using var baglanti = await _veritabani.AcikBaglantiAlAsync(iptal);
        await using var komut = VeritabaniBaglantisi.ProsedurKomutuOlustur(
            baglanti, "dbo.sp_GirisBasariliKaydet");

        komut.Parameters.Add("@KullaniciId", SqlDbType.Int).Value = kullaniciId;
        await komut.ExecuteNonQueryAsync(iptal);
    }

    public async Task SifreHashGuncelleAsync(int kullaniciId, string yeniSifreHash, CancellationToken iptal = default)
    {
        await using var baglanti = await _veritabani.AcikBaglantiAlAsync(iptal);
        await using var komut = VeritabaniBaglantisi.ProsedurKomutuOlustur(
            baglanti, "dbo.sp_KullaniciSifreHashGuncelle");

        komut.Parameters.Add("@KullaniciId", SqlDbType.Int).Value = kullaniciId;
        komut.Parameters.Add("@YeniSifreHash", SqlDbType.NVarChar, 256).Value = yeniSifreHash;
        await komut.ExecuteNonQueryAsync(iptal);
    }

    public async Task AuditLogEkleAsync(
        int? kullaniciId,
        string islem,
        string? varlikTuru,
        string? varlikId,
        bool basariliMi,
        string? ipAdresi,
        string? detay = null,
        CancellationToken iptal = default)
    {
        await using var baglanti = await _veritabani.AcikBaglantiAlAsync(iptal);
        await using var komut = VeritabaniBaglantisi.ProsedurKomutuOlustur(
            baglanti, "dbo.sp_AuditLogEkle");

        komut.Parameters.Add("@KullaniciId", SqlDbType.Int).Value = (object?)kullaniciId ?? DBNull.Value;
        komut.Parameters.Add("@Islem", SqlDbType.NVarChar, 100).Value = islem;
        komut.Parameters.Add("@VarlikTuru", SqlDbType.NVarChar, 60).Value = (object?)varlikTuru ?? DBNull.Value;
        komut.Parameters.Add("@VarlikId", SqlDbType.NVarChar, 60).Value = (object?)varlikId ?? DBNull.Value;
        komut.Parameters.Add("@BasariliMi", SqlDbType.Bit).Value = basariliMi;
        komut.Parameters.Add("@IpAdresi", SqlDbType.NVarChar, 64).Value = (object?)ipAdresi ?? DBNull.Value;
        komut.Parameters.Add("@Detay", SqlDbType.NVarChar, 500).Value = (object?)detay ?? DBNull.Value;
        await komut.ExecuteNonQueryAsync(iptal);
    }

    public async Task EpostaDogrulamaTokeniOlusturAsync(
        int kullaniciId,
        string tokenHash,
        int gecerlilikSaat = 24,
        CancellationToken iptal = default)
    {
        await using var baglanti = await _veritabani.AcikBaglantiAlAsync(iptal);
        await using var komut = VeritabaniBaglantisi.ProsedurKomutuOlustur(
            baglanti, "dbo.sp_EpostaDogrulamaTokeniOlustur");

        komut.Parameters.Add("@KullaniciId", SqlDbType.Int).Value = kullaniciId;
        komut.Parameters.Add("@TokenHash", SqlDbType.NVarChar, 128).Value = tokenHash;
        komut.Parameters.Add("@GecerlilikSaat", SqlDbType.Int).Value = gecerlilikSaat;
        await komut.ExecuteNonQueryAsync(iptal);
    }

    public async Task<(bool Basarili, string Mesaj)> EpostaDogrulaAsync(
        string tokenHash,
        CancellationToken iptal = default)
    {
        await using var baglanti = await _veritabani.AcikBaglantiAlAsync(iptal);
        await using var komut = VeritabaniBaglantisi.ProsedurKomutuOlustur(
            baglanti, "dbo.sp_EpostaDogrula");

        komut.Parameters.Add("@TokenHash", SqlDbType.NVarChar, 128).Value = tokenHash;
        var basariliParam = new SqlParameter("@Basarili", SqlDbType.Bit) { Direction = ParameterDirection.Output };
        var mesajParam = new SqlParameter("@SonucMesaji", SqlDbType.NVarChar, 300) { Direction = ParameterDirection.Output };
        komut.Parameters.Add(basariliParam);
        komut.Parameters.Add(mesajParam);

        await komut.ExecuteNonQueryAsync(iptal);
        bool basarili = basariliParam.Value is true or 1;
        string mesaj = mesajParam.Value as string ?? string.Empty;
        return (basarili, mesaj);
    }

    public async Task SifreSifirlamaTokeniOlusturAsync(
        int kullaniciId,
        string tokenHash,
        int gecerlilikDakika = 30,
        CancellationToken iptal = default)
    {
        await using var baglanti = await _veritabani.AcikBaglantiAlAsync(iptal);
        await using var komut = VeritabaniBaglantisi.ProsedurKomutuOlustur(
            baglanti, "dbo.sp_SifreSifirlamaTokeniOlustur");

        komut.Parameters.Add("@KullaniciId", SqlDbType.Int).Value = kullaniciId;
        komut.Parameters.Add("@TokenHash", SqlDbType.NVarChar, 128).Value = tokenHash;
        komut.Parameters.Add("@GecerlilikDakika", SqlDbType.Int).Value = gecerlilikDakika;
        await komut.ExecuteNonQueryAsync(iptal);
    }

    public async Task<(bool Basarili, string Mesaj)> SifreSifirlaAsync(
        string tokenHash,
        string yeniSifreHash,
        CancellationToken iptal = default)
    {
        await using var baglanti = await _veritabani.AcikBaglantiAlAsync(iptal);
        await using var komut = VeritabaniBaglantisi.ProsedurKomutuOlustur(
            baglanti, "dbo.sp_SifreSifirla");

        komut.Parameters.Add("@TokenHash", SqlDbType.NVarChar, 128).Value = tokenHash;
        komut.Parameters.Add("@YeniSifreHash", SqlDbType.NVarChar, 256).Value = yeniSifreHash;
        var basariliParam = new SqlParameter("@Basarili", SqlDbType.Bit) { Direction = ParameterDirection.Output };
        var mesajParam = new SqlParameter("@SonucMesaji", SqlDbType.NVarChar, 300) { Direction = ParameterDirection.Output };
        komut.Parameters.Add(basariliParam);
        komut.Parameters.Add(mesajParam);

        await komut.ExecuteNonQueryAsync(iptal);
        bool basarili = basariliParam.Value is true or 1;
        string mesaj = mesajParam.Value as string ?? string.Empty;
        return (basarili, mesaj);
    }

    public async Task<int> OtomatikSiparisOnaylariniCalistirAsync(CancellationToken iptal = default)
    {
        await using var baglanti = await _veritabani.AcikBaglantiAlAsync(iptal);
        await using var komut = VeritabaniBaglantisi.ProsedurKomutuOlustur(
            baglanti, "dbo.sp_OtomatikSiparisOnaylariniCalistir");

        var sonuc = await komut.ExecuteScalarAsync(iptal);
        return sonuc is null or DBNull ? 0 : Convert.ToInt32(sonuc);
    }

    public async Task RefreshTokenOlusturAsync(
        int kullaniciId,
        string tokenHash,
        string? cihazBilgisi = null,
        int gecerlilikGun = 30,
        CancellationToken iptal = default)
    {
        await using var baglanti = await _veritabani.AcikBaglantiAlAsync(iptal);
        await using var komut = VeritabaniBaglantisi.ProsedurKomutuOlustur(
            baglanti, "dbo.sp_RefreshTokenOlustur");

        komut.Parameters.Add("@KullaniciId", SqlDbType.Int).Value = kullaniciId;
        komut.Parameters.Add("@TokenHash", SqlDbType.NVarChar, 128).Value = tokenHash;
        komut.Parameters.Add("@CihazBilgisi", SqlDbType.NVarChar, 200).Value =
            string.IsNullOrWhiteSpace(cihazBilgisi) ? DBNull.Value : cihazBilgisi.Trim();
        komut.Parameters.Add("@GecerlilikGun", SqlDbType.Int).Value = gecerlilikGun;
        await komut.ExecuteNonQueryAsync(iptal);
    }

    public async Task<(bool Basarili, int? KullaniciId, string Mesaj)> RefreshTokenDondurAsync(
        string eskiTokenHash,
        string yeniTokenHash,
        string? cihazBilgisi = null,
        int gecerlilikGun = 30,
        CancellationToken iptal = default)
    {
        await using var baglanti = await _veritabani.AcikBaglantiAlAsync(iptal);
        await using var komut = VeritabaniBaglantisi.ProsedurKomutuOlustur(
            baglanti, "dbo.sp_RefreshTokenDondur");

        komut.Parameters.Add("@EskiTokenHash", SqlDbType.NVarChar, 128).Value = eskiTokenHash;
        komut.Parameters.Add("@YeniTokenHash", SqlDbType.NVarChar, 128).Value = yeniTokenHash;
        komut.Parameters.Add("@CihazBilgisi", SqlDbType.NVarChar, 200).Value =
            string.IsNullOrWhiteSpace(cihazBilgisi) ? DBNull.Value : cihazBilgisi.Trim();
        komut.Parameters.Add("@GecerlilikGun", SqlDbType.Int).Value = gecerlilikGun;

        var idParam = new SqlParameter("@KullaniciId", SqlDbType.Int) { Direction = ParameterDirection.Output };
        var basariliParam = new SqlParameter("@Basarili", SqlDbType.Bit) { Direction = ParameterDirection.Output };
        var mesajParam = new SqlParameter("@SonucMesaji", SqlDbType.NVarChar, 300) { Direction = ParameterDirection.Output };
        komut.Parameters.Add(idParam);
        komut.Parameters.Add(basariliParam);
        komut.Parameters.Add(mesajParam);

        await komut.ExecuteNonQueryAsync(iptal);
        bool basarili = basariliParam.Value is true or 1;
        int? kullaniciId = idParam.Value is int id ? id : null;
        string mesaj = mesajParam.Value as string ?? string.Empty;
        return (basarili, kullaniciId, mesaj);
    }

    public async Task RefreshTokenIptalEtAsync(string tokenHash, CancellationToken iptal = default)
    {
        await using var baglanti = await _veritabani.AcikBaglantiAlAsync(iptal);
        await using var komut = VeritabaniBaglantisi.ProsedurKomutuOlustur(
            baglanti, "dbo.sp_RefreshTokenIptalEt");

        komut.Parameters.Add("@TokenHash", SqlDbType.NVarChar, 128).Value = tokenHash;
        await komut.ExecuteNonQueryAsync(iptal);
    }

    public async Task TumRefreshTokenleriIptalEtAsync(int kullaniciId, CancellationToken iptal = default)
    {
        await using var baglanti = await _veritabani.AcikBaglantiAlAsync(iptal);
        await using var komut = VeritabaniBaglantisi.ProsedurKomutuOlustur(
            baglanti, "dbo.sp_KullaniciRefreshTokenleriniIptalEt");

        komut.Parameters.Add("@KullaniciId", SqlDbType.Int).Value = kullaniciId;
        await komut.ExecuteNonQueryAsync(iptal);
    }

    public async Task SozlesmeOnayKaydetAsync(
        int kullaniciId,
        string sozlesmeVersiyonu,
        string? ipAdresi,
        CancellationToken iptal = default)
    {
        await using var baglanti = await _veritabani.AcikBaglantiAlAsync(iptal);
        await using var komut = VeritabaniBaglantisi.ProsedurKomutuOlustur(
            baglanti, "dbo.sp_KullaniciSozlesmeOnayKaydet");

        komut.Parameters.Add("@KullaniciId", SqlDbType.Int).Value = kullaniciId;
        komut.Parameters.Add("@SozlesmeVersiyonu", SqlDbType.NVarChar, 20).Value = sozlesmeVersiyonu;
        komut.Parameters.Add("@IpAdresi", SqlDbType.NVarChar, 64).Value =
            string.IsNullOrWhiteSpace(ipAdresi) ? DBNull.Value : ipAdresi.Trim();
        await komut.ExecuteNonQueryAsync(iptal);
    }
}

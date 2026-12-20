using MakuPazar.Core.DataAccess;
using MakuPazar.Core.Models;
using MakuPazar.Core.Services;
using Xunit;

namespace MakuPazar.Tests;

/// <summary>
/// M1-M2 güvenlik sertleştirmesi, görsel yolu doğrulama ve Stored Procedure
/// @Basarili dönüş davranışını doğrulayan testler.
/// </summary>
public sealed class GuvenlikVeMigrasyonTestleri
{
    private static VeritabaniBaglantisi BaglantiOlustur()
    {
        var ayarlar = YapilandirmaServisi.AyarlariYukle();
        return new VeritabaniBaglantisi(ayarlar.Veritabani.BaglantiCumlesi);
    }

    [Fact]
    public void SifreHashleyici_600kVarsayilanVeEskiHashYukseltmeKontrolu()
    {
        const string sifre = "MakuPazar2026!Guvenli";
        string yeniHash = SifreHashleyici.HashOlustur(sifre);

        Assert.StartsWith("PBKDF2$600000$", yeniHash);
        Assert.False(SifreHashleyici.GuncellenmeliMi(yeniHash));
        Assert.True(SifreHashleyici.Dogrula(sifre, yeniHash));

        // 100.000 turlu eski format örneği üret (aynı salt/tuz yapısıyla PBKDF2$100000$...)
        byte[] tuz = new byte[16];
        System.Security.Cryptography.RandomNumberGenerator.Fill(tuz);
        byte[] eskiBytes = System.Security.Cryptography.Rfc2898DeriveBytes.Pbkdf2(
            sifre, tuz, 100_000, System.Security.Cryptography.HashAlgorithmName.SHA256, 32);
        string eskiHash = $"PBKDF2$100000${Convert.ToBase64String(tuz)}${Convert.ToBase64String(eskiBytes)}";

        Assert.True(SifreHashleyici.GuncellenmeliMi(eskiHash));
        Assert.True(SifreHashleyici.Dogrula(sifre, eskiHash));
    }

    [Fact]
    public void DogrudanYolGorselDeposu_YalnizcaGuvenliMediaYollariniKabulEder()
    {
        IGorselDeposu depo = new DogrudanYolGorselDeposu();

        Assert.Equal("/media/uploads/abc.jpg", depo.Kaydet("/media/uploads/abc.jpg"));
        Assert.Null(depo.Kaydet(@"C:\Windows\win.ini"));
        Assert.Null(depo.Kaydet("/media/../secret.txt"));
        Assert.Null(depo.Kaydet(""));
    }

    [Fact]
    public async Task TeklifYanitla_VarOlmayanTeklif_BasarisizDonmeli()
    {
        var depo = new TeklifDeposu(BaglantiOlustur());
        var (basarili, mesaj) = await depo.YanitlaAsync(-999, 1, TeklifDurumlari.KabulEdildi);

        Assert.False(basarili);
        Assert.False(string.IsNullOrWhiteSpace(mesaj));
    }

    [Fact]
    public async Task SiparisOnayla_VarOlmayanSiparis_BasarisizDonmeli()
    {
        var depo = new SiparisVeMesajDeposu(BaglantiOlustur());
        var (basarili, mesaj) = await depo.SiparisOnaylaAsync(-999, 1);

        Assert.False(basarili);
        Assert.False(string.IsNullOrWhiteSpace(mesaj));
    }

    [Theory]
    [InlineData("ali@gmail.com")]
    [InlineData("ali@fakeedu.tr")]
    [InlineData("ali@edu.tr")]
    public async Task KayitOl_EduTrDisiEposta_Reddedilmeli(string gecersizEposta)
    {
        var db = BaglantiOlustur();
        var politika = new AuthPolitikasi
        {
            MinimumSifreUzunlugu = 8,
            IzinVerilenEpostaAlanAdlari = [".edu.tr"]
        };
        var servis = new KullaniciServisi(new KullaniciDeposu(db), politika, new GuvenlikDeposu(db));

        var sonuc = await servis.KayitOlAsync(new KullaniciKayitIstegi
        {
            OgrenciNo = "221101999",
            AdSoyad = "Test Öğrenci",
            Eposta = gecersizEposta,
            Sifre = "GucluSifre2026!",
            Universite = "İstanbul Teknik Üniversitesi (İTÜ)",
            Bolum = "Bilgisayar Mühendisliği"
        });

        Assert.False(sonuc.Basarili);
        Assert.Contains(".edu.tr", sonuc.Mesaj);
    }

    [Fact]
    public void RastgeleTokenVeHash_DeterministikVeFarkliOlmali()
    {
        string token1 = SifreHashleyici.RastgeleTokenUret();
        string token2 = SifreHashleyici.RastgeleTokenUret();

        Assert.NotEqual(token1, token2);

        string hash1a = SifreHashleyici.TokenHashle(token1);
        string hash1b = SifreHashleyici.TokenHashle(token1);
        string hash2 = SifreHashleyici.TokenHashle(token2);

        Assert.Equal(64, hash1a.Length);
        Assert.Equal(hash1a, hash1b);
        Assert.NotEqual(hash1a, hash2);
    }

    [Fact]
    public async Task EpostaDogrula_GecersizToken_BasarisizDonmeli()
    {
        var depo = new GuvenlikDeposu(BaglantiOlustur());
        var (basarili, mesaj) = await depo.EpostaDogrulaAsync("gecersiz-hash");

        Assert.False(basarili);
        Assert.False(string.IsNullOrWhiteSpace(mesaj));
    }

    [Theory]
    [InlineData("2412503022@ogr.mehmetakif.edu.tr", "Mehmet Akif Ersoy")]
    [InlineData("tavli26@itu.edu.tr", "İstanbul Teknik")]
    [InlineData("ali@metu.edu.tr", "Orta Doğu Teknik")]
    public void UniversiteDizini_BilinenAlanAdlariniCozumlemeli(string eposta, string beklenenParca)
    {
        string? univ = UniversiteDizini.EpostadanUniversiteBul(eposta);

        Assert.NotNull(univ);
        Assert.Contains(beklenenParca, univ!);
    }

    [Fact]
    public void UniversiteDizini_BilinmeyenEduTrVeEduDisiNullDonmeli()
    {
        string? bilinmeyenEdu = UniversiteDizini.EpostadanUniversiteBul("user@bilinmeyenokul.edu.tr");
        string? gmail = UniversiteDizini.EpostadanUniversiteBul("user@gmail.com");

        Assert.Null(bilinmeyenEdu);
        Assert.Null(gmail);
        Assert.False(UniversiteDizini.OnayliUniversiteEpostasiMi("user@bilinmeyenokul.edu.tr"));
        Assert.True(UniversiteDizini.OnayliUniversiteEpostasiMi("2412503022@ogr.mehmetakif.edu.tr"));
    }

    [Theory]
    [InlineData("Burdur Mehmet Akif Ersoy Üniversitesi (MAKÜ)", "Burdur")]
    [InlineData("İstanbul Teknik Üniversitesi (İTÜ)", "İstanbul")]
    [InlineData("Orta Doğu Teknik Üniversitesi (ODTÜ)", "Ankara")]
    [InlineData("Abdullah Gül Üniversitesi", "Kayseri")]
    public void UniversiteDizini_SehirEslestirmesiDogruOlmali(string universite, string beklenenSehir)
    {
        Assert.Equal(beklenenSehir, UniversiteDizini.UniversitedenSehirBul(universite));
    }

    [Fact]
    public async Task KayitOl_BilinmeyenEduTr_Reddedilmeli()
    {
        var db = BaglantiOlustur();
        var politika = new AuthPolitikasi
        {
            MinimumSifreUzunlugu = 8,
            IzinVerilenEpostaAlanAdlari = [".edu.tr"]
        };
        var servis = new KullaniciServisi(new KullaniciDeposu(db), politika, new GuvenlikDeposu(db));

        var sonuc = await servis.KayitOlAsync(new KullaniciKayitIstegi
        {
            OgrenciNo = "221101999",
            AdSoyad = "Test Öğrenci",
            Eposta = "ali@sahteokul123.edu.tr",
            Sifre = "GucluSifre2026!",
            Universite = "Sahte Okul",
            Bolum = "Bilgisayar Mühendisliği"
        });

        Assert.False(sonuc.Basarili);
        Assert.Contains("onaylı Türkiye üniversiteleri", sonuc.Mesaj);
    }

    [Theory]
    [InlineData("2412503022@ogr.mehmetakif.edu.tr", "2412503022")]
    [InlineData("tavli26@itu.edu.tr", null)]
    [InlineData("123@itu.edu.tr", null)]
    public void UniversiteDizini_SayisalEpostaOgrenciNoCikarimi(string eposta, string? beklenenOgrNo)
    {
        Assert.Equal(beklenenOgrNo, UniversiteDizini.EpostadanOgrenciNoCikar(eposta));
    }

    [Theory]
    [InlineData("Ahmet Yılmaz", true)]
    [InlineData("Şeyma Çağrı Öztürk", true)]
    [InlineData("Mustafa Kemal Bayramoğlu", true)]
    [InlineData("test123", false)]
    [InlineData("asdfg", false)]
    [InlineData("A B", false)]
    [InlineData("aaaa bbbb", false)]
    [InlineData("Ahmet_Yılmaz", false)]
    [InlineData("", false)]
    public void UniversiteDizini_AdSoyadGecerlilikKontrolu(string adSoyad, bool beklenen)
    {
        Assert.Equal(beklenen, UniversiteDizini.GecerliAdSoyadMi(adSoyad));
    }

    [Fact]
    public async Task SifreSifirla_GecersizToken_BasarisizDonmeli()
    {
        var depo = new GuvenlikDeposu(BaglantiOlustur());
        string yeniHash = SifreHashleyici.HashOlustur("YeniGucluSifre2026!");
        var (basarili, mesaj) = await depo.SifreSifirlaAsync("gecersiz-sifirlama-hash", yeniHash);

        Assert.False(basarili);
        Assert.False(string.IsNullOrWhiteSpace(mesaj));
    }

    [Fact]
    public async Task RefreshToken_GecersizTokenDondurme_BasarisizDonmeli()
    {
        var depo = new GuvenlikDeposu(BaglantiOlustur());
        var (basarili, kullaniciId, mesaj) = await depo.RefreshTokenDondurAsync(
            "gecersiz-eski-hash",
            "yeni-hash-123",
            "TestDevice");

        Assert.False(basarili);
        Assert.Null(kullaniciId);
        Assert.False(string.IsNullOrWhiteSpace(mesaj));
    }

    [Fact]
    public void UniversiteDizini_TumTurkiyeUniversiteleriniIcerir()
    {
        var liste = UniversiteDizini.TumUniversitelerVeSehirler();
        var sehirler = UniversiteDizini.TumSehirler();

        Assert.True(liste.Count >= 180, $"Beklenen >= 180 üniversite, bulunan: {liste.Count}");
        Assert.Equal(81, sehirler.Count);
    }

    [Fact]
    public async Task IlanGuncelle_KisaAciklama_Reddedilmeli()
    {
        var servis = new IlanServisi(new IlanDeposu(BaglantiOlustur()));
        var sonuc = await servis.IlanGuncelleAsync(new IlanGuncelleIstegi
        {
            IlanId = 1,
            IslemYapanId = 1,
            KategoriId = 1,
            Baslik = "Geçerli Başlık",
            Aciklama = "abc",
            Fiyat = 100,
            IlanDurumu = IlanDurumlari.Aktif
        });

        Assert.False(sonuc.Basarili);
        Assert.Contains("Açıklama", sonuc.Mesaj);
    }

    [Fact]
    public async Task TumRefreshTokenleriIptalEt_VarOlmayanKullanici_GuvenliCalismali()
    {
        var depo = new GuvenlikDeposu(BaglantiOlustur());
        await depo.TumRefreshTokenleriIptalEtAsync(-999);
    }
}

using System.Text.RegularExpressions;
using MakuPazar.Core.DataAccess;
using MakuPazar.Core.Models;
using Microsoft.Data.SqlClient;

namespace MakuPazar.Core.Services;

/// <summary>
/// Masaüstü oturumunda aktif kullanıcı durumunu (Session State) tutar;
/// Web API senaryolarında ise durumsuz (Stateless) servisler doğrudan kullanılabilir.
/// </summary>
public sealed class OturumBaglami
{
    // { get; private set; }: Aktif kullanıcı her ekrandan okunabilir (get), ama yalnızca OturumAc/OturumuKapat değiştirebilir (private set)
    public Kullanici? AktifKullanici { get; private set; }
    // '=>' Sadece okunabilen hesaplanan özellikler: her çağrıldığında anlık durumu hesaplar
    public bool OturumAcikMi => AktifKullanici is not null;
    public bool YoneticiMi => string.Equals(AktifKullanici?.Rol, KullaniciRolleri.Yonetici, StringComparison.OrdinalIgnoreCase);

    public void OturumAc(Kullanici kullanici)
    {
        AktifKullanici = kullanici;
    }

    public void OturumuKapat()
    {
        AktifKullanici = null;
    }
}

/// <summary>
/// Kullanıcı kayıt, giriş, profil güncelleme ve rol bazlı yetkilendirme iş kurallarını yönetir.
/// Arayüz (UI) bağımlılığı yoktur; WinForms, gömülü UserControl ve olası bir ASP.NET Core API tarafından ortak kullanılabilir.
/// </summary>
public sealed class KullaniciServisi
{
    private static readonly Regex EpostaDeseni =
        new(@"^[^@\s]+@[^@\s]+\.[^@\s]+$", RegexOptions.Compiled);

    private readonly KullaniciDeposu _kullaniciDeposu;
    private readonly AuthPolitikasi _politika;
    private readonly GuvenlikDeposu? _guvenlikDeposu;

    public KullaniciServisi(
        KullaniciDeposu kullaniciDeposu,
        AuthPolitikasi? politika = null,
        GuvenlikDeposu? guvenlikDeposu = null)
    {
        _kullaniciDeposu = kullaniciDeposu;
        _politika = politika ?? new AuthPolitikasi();
        _guvenlikDeposu = guvenlikDeposu;
    }

    public async Task<IslemSonucu<Kullanici>> KayitOlAsync(KullaniciKayitIstegi istek, CancellationToken iptal = default)
    {
        string temizEposta = istek.Eposta?.Trim().ToLowerInvariant() ?? string.Empty;
        if (string.IsNullOrWhiteSpace(temizEposta) || !EpostaDeseni.IsMatch(temizEposta))
            return IslemSonucu<Kullanici>.Hata("Lütfen geçerli bir e-posta adresi giriniz.");

        bool okulPolitikasiAktif = _politika.IzinVerilenEpostaAlanAdlari.Count > 0;
        if (okulPolitikasiAktif)
        {
            int atIndex = temizEposta.IndexOf('@');
            string domain = atIndex >= 0 ? temizEposta[(atIndex + 1)..] : string.Empty;

            bool izinliAlan = _politika.IzinVerilenEpostaAlanAdlari.Any(alan =>
            {
                string kural = alan.Trim().ToLowerInvariant();
                if (string.IsNullOrEmpty(kural)) return false;

                if (kural.StartsWith('.'))
                    return domain.EndsWith(kural, StringComparison.Ordinal) && domain.Length > kural.Length;

                return string.Equals(domain, kural.TrimStart('@'), StringComparison.Ordinal);
            });

            if (!izinliAlan)
            {
                return IslemSonucu<Kullanici>.Hata(
                    "Yalnızca üniversite öğrenci e-posta adresleri kabul edilmektedir (ör. ad.soyad@universite.edu.tr).");
            }
        }

        string? epostaOgrNo = okulPolitikasiAktif ? UniversiteDizini.EpostadanOgrenciNoCikar(temizEposta) : null;
        string nihaiOgrenciNo = epostaOgrNo ?? (istek.OgrenciNo?.Trim() ?? string.Empty);
        if (string.IsNullOrWhiteSpace(nihaiOgrenciNo) || nihaiOgrenciNo.Length < 4)
            return IslemSonucu<Kullanici>.Hata("Öğrenci numarası zorunludur (en az 4 karakter).");

        if (!UniversiteDizini.GecerliAdSoyadMi(istek.AdSoyad))
            return IslemSonucu<Kullanici>.Hata("Lütfen geçerli bir ad ve soyad giriniz (yalnızca harf, en az iki kelime).");

        if (string.IsNullOrWhiteSpace(istek.Sifre) || istek.Sifre.Length < _politika.MinimumSifreUzunlugu)
            return IslemSonucu<Kullanici>.Hata($"Şifre en az {_politika.MinimumSifreUzunlugu} karakter olmalıdır.");

        string? epostaUniv = okulPolitikasiAktif ? UniversiteDizini.EpostadanUniversiteBul(temizEposta) : null;
        if (okulPolitikasiAktif && epostaUniv is null)
        {
            return IslemSonucu<Kullanici>.Hata(
                "Bu e-posta alan adı onaylı Türkiye üniversiteleri listesinde bulunamadı. Lütfen resmi üniversite öğrenci e-posta adresinizi giriniz (ör. ad.soyad@universite.edu.tr).");
        }
        string nihaiUniversite = epostaUniv ?? (istek.Universite?.Trim() ?? string.Empty);
        if (string.IsNullOrWhiteSpace(nihaiUniversite))
            return IslemSonucu<Kullanici>.Hata("Üniversite bilgisi zorunludur.");

        if (string.IsNullOrWhiteSpace(istek.Bolum))
            return IslemSonucu<Kullanici>.Hata("Bölüm bilgisi zorunludur.");

        var yeniKullanici = new Kullanici
        {
            OgrenciNo = nihaiOgrenciNo,
            DisSistemId = string.IsNullOrWhiteSpace(istek.DisSistemId) ? nihaiOgrenciNo : istek.DisSistemId.Trim(),
            AdSoyad = UniversiteDizini.AdSoyadNormalizeEt(istek.AdSoyad),
            Eposta = temizEposta,
            SifreHash = SifreHashleyici.HashOlustur(istek.Sifre),
            Universite = nihaiUniversite,
            Bolum = istek.Bolum.Trim(),
            Rol = KullaniciRolleri.Ogrenci,
            ProfilFotoYolu = istek.ProfilFotoYolu,
            AktifMi = true
        };

        try
        {
            int yeniId = await _kullaniciDeposu.KayitEkleAsync(yeniKullanici, iptal);
            var kayitli = await _kullaniciDeposu.ProfilGetirAsync(yeniId, iptal);
            return kayitli is not null
                ? IslemSonucu<Kullanici>.Tamam(kayitli, "Kayıt işlemi başarıyla tamamlandı.")
                : IslemSonucu<Kullanici>.Hata("Kayıt oluşturuldu ancak profil okunamadı.");
        }
        catch (SqlException ex)
        {
            return IslemSonucu<Kullanici>.Hata(HataGunlugu.VeritabaniMesaji(ex));
        }
    }

    public async Task<IslemSonucu<Kullanici>> GirisYapAsync(string epostaVeyaOgrenciNo, string sifre, CancellationToken iptal = default)
    {
        if (string.IsNullOrWhiteSpace(epostaVeyaOgrenciNo) || string.IsNullOrWhiteSpace(sifre))
            return IslemSonucu<Kullanici>.Hata("E-posta/öğrenci no ve şifre alanları zorunludur.");

        var kullanici = await _kullaniciDeposu.GirisBilgisiGetirAsync(epostaVeyaOgrenciNo.Trim(), iptal);
        if (kullanici is null)
        {
            SifreHashleyici.SahteDogrula(sifre);
            return IslemSonucu<Kullanici>.Hata("E-posta/öğrenci no veya şifre hatalı.");
        }

        KullaniciGuvenlikDurumu? durum = _guvenlikDeposu is not null
            ? await _guvenlikDeposu.DurumGetirAsync(kullanici.KullaniciId, iptal)
            : null;

        if (durum?.KilitBitisTarihiUtc is DateTime kilitBitis && kilitBitis > DateTime.UtcNow)
        {
            return IslemSonucu<Kullanici>.Hata(
                "Çok fazla hatalı giriş denemesi. Lütfen birkaç dakika sonra tekrar deneyin.");
        }

        if (!SifreHashleyici.Dogrula(sifre, kullanici.SifreHash))
        {
            if (_guvenlikDeposu is not null)
            {
                await _guvenlikDeposu.GirisBasarisizKaydetAsync(
                    kullanici.KullaniciId,
                    _politika.MaksimumBasarisizGiris,
                    _politika.KilitDakika,
                    iptal);
            }
            return IslemSonucu<Kullanici>.Hata("E-posta/öğrenci no veya şifre hatalı.");
        }

        if (_guvenlikDeposu is not null)
        {
            await _guvenlikDeposu.GirisBasariliKaydetAsync(kullanici.KullaniciId, iptal);

            if (SifreHashleyici.GuncellenmeliMi(kullanici.SifreHash))
            {
                string yeniHash = SifreHashleyici.HashOlustur(sifre);
                await _guvenlikDeposu.SifreHashGuncelleAsync(kullanici.KullaniciId, yeniHash, iptal);
            }
        }

        if (_politika.EpostaDogrulamaZorunlu && durum is { EpostaDogrulandiMi: false })
            return IslemSonucu<Kullanici>.Hata("Lütfen önce e-posta adresinizi doğrulayın.");

        kullanici.SifreHash = string.Empty;
        return IslemSonucu<Kullanici>.Tamam(kullanici, $"Hoş geldin, {kullanici.AdSoyad}!");
    }

    public async Task<IslemSonucu<Kullanici>> ProfilGuncelleAsync(
        int islemYapanKullaniciId,
        string islemYapanRol,
        ProfilGuncellemeIstegi istek,
        CancellationToken iptal = default)
    {
        if (islemYapanKullaniciId != istek.KullaniciId &&
            !string.Equals(islemYapanRol, KullaniciRolleri.Yonetici, StringComparison.OrdinalIgnoreCase))
        {
            return IslemSonucu<Kullanici>.Hata("Yalnızca kendi profilinizi güncelleyebilirsiniz.");
        }

        if (string.IsNullOrWhiteSpace(istek.AdSoyad) || istek.AdSoyad.Trim().Length < 2)
            return IslemSonucu<Kullanici>.Hata("Ad soyad en az 2 karakter olmalıdır.");

        try
        {
            await _kullaniciDeposu.ProfilGuncelleAsync(istek, iptal);
            var guncel = await _kullaniciDeposu.ProfilGetirAsync(istek.KullaniciId, iptal);
            return guncel is not null
                ? IslemSonucu<Kullanici>.Tamam(guncel, "Profil bilgileri güncellendi.")
                : IslemSonucu<Kullanici>.Hata("Güncellenen profil okunamadı.");
        }
        catch (SqlException ex)
        {
            return IslemSonucu<Kullanici>.Hata(HataGunlugu.VeritabaniMesaji(ex));
        }
    }

    public async Task<IslemSonucu> HesabiPasifeAlAsync(
        int islemYapanKullaniciId,
        string islemYapanRol,
        int hedefKullaniciId,
        CancellationToken iptal = default)
    {
        if (islemYapanKullaniciId != hedefKullaniciId &&
            !string.Equals(islemYapanRol, KullaniciRolleri.Yonetici, StringComparison.OrdinalIgnoreCase))
        {
            return IslemSonucu.Hata("Bu işlem için yetkiniz bulunmuyor.");
        }

        await _kullaniciDeposu.PasifeAlAsync(hedefKullaniciId, iptal);
        return IslemSonucu.Tamam("Hesap pasif duruma alındı.");
    }
}

/// <summary>
/// Ürün kategorilerinin okunması ve listelenmesi için iş katmanı servisi.
/// </summary>
public sealed class KategoriServisi
{
    private readonly KategoriDeposu _kategoriDeposu;

    public KategoriServisi(KategoriDeposu kategoriDeposu)
    {
        _kategoriDeposu = kategoriDeposu;
    }

    public Task<IReadOnlyList<Kategori>> AktifKategorileriGetirAsync(CancellationToken iptal = default) =>
        _kategoriDeposu.ListeleAsync(sadeceAktifler: true, iptal);
}

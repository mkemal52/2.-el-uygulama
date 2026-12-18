namespace MakuPazar.Core.Models;

/// <summary>
/// Sayfalanmış API ve liste sorguları için standart sonuç kapsayıcısı.
/// </summary>
public sealed class SayfaliSonuc<T>
{
    public IReadOnlyList<T> Ogeler { get; init; } = Array.Empty<T>();
    public int ToplamKayit { get; init; }
    public int Sayfa { get; init; }
    public int SayfaBoyutu { get; init; }

    public int ToplamSayfa =>
        SayfaBoyutu <= 0 ? 0 : (int)Math.Ceiling((double)ToplamKayit / SayfaBoyutu);
}

/// <summary>
/// Kimlik doğrulama, şifre karmaşıklığı ve hesap kilitleme politikası ayarları.
/// </summary>
public sealed class AuthPolitikasi
{
    public int MinimumSifreUzunlugu { get; init; } = 6;
    public bool EpostaDogrulamaZorunlu { get; init; } = false;
    public IReadOnlyList<string> IzinVerilenEpostaAlanAdlari { get; init; } = Array.Empty<string>();
    public int MaksimumBasarisizGiris { get; init; } = 5;
    public int KilitDakika { get; init; } = 15;
}

/// <summary>
/// Kullanıcının e-posta doğrulama ve brute-force hesap kilitleme durumunu taşır.
/// </summary>
public sealed record KullaniciGuvenlikDurumu(
    bool EpostaDogrulandiMi,
    int BasarisizGirisSayisi,
    DateTime? KilitBitisTarihiUtc);

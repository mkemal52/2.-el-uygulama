using System.Security.Cryptography;

namespace MakuPazar.Core.Services;

/// <summary>
/// Kullanıcı şifrelerini rastgele tuzlanmış (salted) PBKDF2-SHA256 algoritmasıyla
/// tek yönlü özetler (hash) ve sabit zamanlı karşılaştırmayla doğrular.
/// Böylece şifreler veritabanında hiçbir zaman düz metin olarak saklanmaz.
/// </summary>
public static class SifreHashleyici
{
    private const int TuzBoyutu = 16;
    private const int AnahtarBoyutu = 32;
    private const int IterasyonSayisi = 600_000;
    private const string OnEk = "PBKDF2";

    private static readonly Lazy<string> SahteHash =
        new(() => HashOlustur("MakuPazar_Timing_Guard_Not_A_Password!"));

    /// <summary>Verilen düz metin şifre için rastgele tuz üreterek PBKDF2-SHA256 özeti oluşturur.</summary>
    public static string HashOlustur(string sifre)
    {
        if (string.IsNullOrWhiteSpace(sifre))
            throw new ArgumentException("Şifre boş olamaz.", nameof(sifre));

        // Her kullanıcı için 16 byte rastgele tuz (salt) üretip şifreyi 100.000 tur PBKDF2-SHA256 ile hash'ler
        byte[] tuz = RandomNumberGenerator.GetBytes(TuzBoyutu);
        byte[] hash = Rfc2898DeriveBytes.Pbkdf2(
            sifre,
            tuz,
            IterasyonSayisi,
            HashAlgorithmName.SHA256,
            AnahtarBoyutu);

        return $"{OnEk}${IterasyonSayisi}${Convert.ToBase64String(tuz)}${Convert.ToBase64String(hash)}";
    }

    /// <summary>Girilen şifreyi kayıtlı tuz ve iterasyon bilgisiyle yeniden özetleyerek doğrular.</summary>
    public static bool Dogrula(string sifre, string kayitliHash)
    {
        if (string.IsNullOrEmpty(sifre) || string.IsNullOrWhiteSpace(kayitliHash))
            return false;

        var parcalar = kayitliHash.Split('$');
        if (parcalar.Length != 4 || parcalar[0] != OnEk)
            return false;

        if (!int.TryParse(parcalar[1], out int iterasyon) || iterasyon <= 0)
            return false;

        byte[] tuz;
        byte[] beklenenHash;
        try
        {
            tuz = Convert.FromBase64String(parcalar[2]);
            beklenenHash = Convert.FromBase64String(parcalar[3]);
        }
        catch (FormatException)
        {
            return false;
        }

        byte[] hesaplananHash = Rfc2898DeriveBytes.Pbkdf2(
            sifre,
            tuz,
            iterasyon,
            HashAlgorithmName.SHA256,
            beklenenHash.Length);

        return CryptographicOperations.FixedTimeEquals(hesaplananHash, beklenenHash);
    }

    /// <summary>Kayıtlı hash güncel iterasyon sayısının altındaysa başarılı giriş sonrası yükseltme gerektiğini belirtir.</summary>
    public static bool GuncellenmeliMi(string? kayitliHash)
    {
        if (string.IsNullOrWhiteSpace(kayitliHash))
            return false;

        var parcalar = kayitliHash.Split('$');
        if (parcalar.Length != 4 || parcalar[0] != OnEk)
            return false;

        return int.TryParse(parcalar[1], out int iterasyon) && iterasyon < IterasyonSayisi;
    }

    /// <summary>Kullanıcı bulunamadığında zamanlama farkını azaltmak için sahte doğrulama çalıştırır.</summary>
    public static void SahteDogrula(string sifre)
    {
        if (!string.IsNullOrEmpty(sifre))
            _ = Dogrula(sifre, SahteHash.Value);
    }

    /// <summary>URL dostu kriptografik olarak rastgele doğrulama tokeni üretir.</summary>
    public static string RastgeleTokenUret(int byteUzunlugu = 32)
    {
        byte[] bytes = RandomNumberGenerator.GetBytes(byteUzunlugu);
        return Convert.ToBase64String(bytes)
            .Replace('+', '-')
            .Replace('/', '_')
            .TrimEnd('=');
    }

    /// <summary>Doğrulama tokenini veritabanında saklamak üzere SHA-256 ile tek yönlü özetler.</summary>
    public static string TokenHashle(string token)
    {
        byte[] hash = SHA256.HashData(System.Text.Encoding.UTF8.GetBytes(token));
        return Convert.ToHexStringLower(hash);
    }
}

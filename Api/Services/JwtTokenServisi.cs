using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using MakuPazar.Core.Models;
using Microsoft.IdentityModel.Tokens;

namespace MakuPazar.Api.Services;

public sealed class JwtAyarlari
{
    public string Issuer { get; init; } = "Ogrencidenn.Api";
    public string Audience { get; init; } = "Ogrencidenn.Mobile";
    public string SigningKey { get; init; } = string.Empty;
    public int AccessTokenDakika { get; init; } = 30;
    public int RefreshTokenGun { get; init; } = 30;
}

/// <summary>
/// Mobil istemciler için kısa ömürlü HS256 JWT access token üretimi ve doğrulama ayarlarını yönetir.
/// Geliştirme ortamında anahtar tanımlı değilse gitignore'daki AppData/dev-jwt.key dosyasını kullanır;
/// üretim ortamında en az 32 karakterli anahtar zorunludur.
/// </summary>
public sealed class JwtTokenServisi
{
    private readonly JwtAyarlari _ayarlar;
    private readonly SymmetricSecurityKey _guvenlikAnahtari;

    public JwtTokenServisi(JwtAyarlari ayarlar, IWebHostEnvironment env)
    {
        _ayarlar = ayarlar;
        string anahtar = AnahtarCoz(ayarlar.SigningKey, env);
        _guvenlikAnahtari = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(anahtar));
    }

    public int RefreshTokenGun => Math.Clamp(_ayarlar.RefreshTokenGun, 1, 90);

    public (string Token, DateTime BitisUtc) AccessTokenUret(Kullanici kullanici)
    {
        DateTime simdi = DateTime.UtcNow;
        DateTime bitis = simdi.AddMinutes(Math.Clamp(_ayarlar.AccessTokenDakika, 5, 120));

        var claims = new List<Claim>
        {
            new(JwtRegisteredClaimNames.Sub, kullanici.KullaniciId.ToString()),
            new(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString("N")),
            new(ClaimTypes.NameIdentifier, kullanici.KullaniciId.ToString()),
            new(ClaimTypes.Name, kullanici.AdSoyad),
            new(ClaimTypes.Email, kullanici.Eposta),
            new(ClaimTypes.Role, kullanici.Rol)
        };

        var kimlik = new SigningCredentials(_guvenlikAnahtari, SecurityAlgorithms.HmacSha256);
        var token = new JwtSecurityToken(
            issuer: _ayarlar.Issuer,
            audience: _ayarlar.Audience,
            claims: claims,
            notBefore: simdi,
            expires: bitis,
            signingCredentials: kimlik);

        string yaziliToken = new JwtSecurityTokenHandler().WriteToken(token);
        return (yaziliToken, bitis);
    }

    public TokenValidationParameters DogrulamaParametreleriOlustur() => new()
    {
        ValidateIssuerSigningKey = true,
        IssuerSigningKey = _guvenlikAnahtari,
        ValidateIssuer = true,
        ValidIssuer = _ayarlar.Issuer,
        ValidateAudience = true,
        ValidAudience = _ayarlar.Audience,
        ValidateLifetime = true,
        ClockSkew = TimeSpan.FromMinutes(1)
    };

    private static string AnahtarCoz(string ayarAnahtari, IWebHostEnvironment env)
    {
        string aday = !string.IsNullOrWhiteSpace(ayarAnahtari)
            ? ayarAnahtari.Trim()
            : (Environment.GetEnvironmentVariable("JWT_SIGNING_KEY")?.Trim() ?? string.Empty);

        if (aday.Length >= 32)
            return aday;

        if (!env.IsDevelopment())
        {
            throw new InvalidOperationException(
                "Production ortamında Jwt:SigningKey (en az 32 karakter) tanımlı olmalıdır.");
        }

        string appData = Path.Combine(env.ContentRootPath, "AppData");
        Directory.CreateDirectory(appData);
        string dosya = Path.Combine(appData, "dev-jwt.key");

        if (File.Exists(dosya))
        {
            string kayitli = File.ReadAllText(dosya).Trim();
            if (kayitli.Length >= 32)
                return kayitli;
        }

        byte[] rastgele = new byte[48];
        RandomNumberGenerator.Fill(rastgele);
        string yeni = Convert.ToBase64String(rastgele);
        File.WriteAllText(dosya, yeni);
        return yeni;
    }
}

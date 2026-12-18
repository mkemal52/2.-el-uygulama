namespace MakuPazar.Api.Services;

/// <summary>
/// Web API için görsel yükleme (uzantı, boyut ve magic-byte doğrulaması) ve
/// yerel disk yollarını sızdırmadan güvenli /media/... URL'lerine çevirme servisi.
/// </summary>
public sealed class WebGorselServisi
{
    private static readonly Dictionary<string, string> IzinliUzantilar = new(StringComparer.OrdinalIgnoreCase)
    {
        [".jpg"] = "image/jpeg",
        [".jpeg"] = "image/jpeg",
        [".png"] = "image/png",
        [".webp"] = "image/webp",
        [".gif"] = "image/gif"
    };

    private readonly string _yuklemeKlasoru;
    private readonly string? _demoKlasoru;
    private readonly long _maksimumByte;
    private readonly bool _isDevelopment;

    public WebGorselServisi(IConfiguration config, IWebHostEnvironment env)
    {
        _isDevelopment = env.IsDevelopment();
        _maksimumByte = config.GetValue<long?>("Medya:MaksimumByte") ?? 5 * 1024 * 1024;

        string yuklemeAyar = config["Medya:YuklemeKlasoru"] ?? "AppData/uploads";
        _yuklemeKlasoru = Path.GetFullPath(
            Path.IsPathRooted(yuklemeAyar)
                ? yuklemeAyar
                : Path.Combine(env.ContentRootPath, yuklemeAyar));
        Directory.CreateDirectory(_yuklemeKlasoru);

        string? demoAyar = config["Medya:DemoKlasoru"];
        if (_isDevelopment && !string.IsNullOrWhiteSpace(demoAyar))
        {
            _demoKlasoru = Path.GetFullPath(
                Path.IsPathRooted(demoAyar)
                    ? demoAyar
                    : Path.Combine(env.ContentRootPath, demoAyar));
        }
    }

    public string YuklemeKlasoru => _yuklemeKlasoru;
    public string? DemoKlasoru => _demoKlasoru;

    public string? UrlCevir(string? dosyaYolu)
    {
        if (string.IsNullOrWhiteSpace(dosyaYolu))
            return null;

        string temiz = dosyaYolu.Trim();
        if (temiz.StartsWith("/media/", StringComparison.OrdinalIgnoreCase) &&
            !temiz.Contains("..", StringComparison.Ordinal) &&
            !temiz.Contains('\\'))
        {
            return temiz;
        }

        if (_isDevelopment && !string.IsNullOrWhiteSpace(_demoKlasoru))
        {
            string dosyaAdi = Path.GetFileName(temiz);
            if (!string.IsNullOrWhiteSpace(dosyaAdi) &&
                TryResolveFile(_demoKlasoru, dosyaAdi, out _, out _))
            {
                return $"/media/demo/{Uri.EscapeDataString(dosyaAdi)}";
            }
        }

        return null;
    }

    public async Task<(bool Basarili, string? Url, string? Hata)> YukleAsync(
        IFormFile? dosya,
        CancellationToken iptal = default)
    {
        if (dosya is null || dosya.Length <= 0)
            return (false, null, "Lütfen geçerli bir görsel dosyası seçin.");

        if (dosya.Length > _maksimumByte)
        {
            long mb = Math.Max(1, _maksimumByte / (1024 * 1024));
            return (false, null, $"Dosya boyutu en fazla {mb} MB olabilir.");
        }

        string uzanti = Path.GetExtension(dosya.FileName).ToLowerInvariant();
        if (!IzinliUzantilar.ContainsKey(uzanti))
            return (false, null, "Yalnızca JPG, PNG, WebP ve GIF görseller desteklenir.");

        byte[] baslik = new byte[12];
        await using (var okumaAkisi = dosya.OpenReadStream())
        {
            int okunan = await okumaAkisi.ReadAsync(baslik.AsMemory(0, baslik.Length), iptal);
            if (!GecerliGorselImzasiMi(uzanti, baslik.AsSpan(0, okunan)))
                return (false, null, "Dosya içeriği seçilen görsel formatıyla uyuşmuyor.");
        }

        Directory.CreateDirectory(_yuklemeKlasoru);
        string yeniAd = $"{Guid.NewGuid():N}{uzanti}";
        string hedefYol = Path.Combine(_yuklemeKlasoru, yeniAd);

        await using (var hedefAkis = File.Create(hedefYol))
        {
            await dosya.CopyToAsync(hedefAkis, iptal);
        }

        return (true, $"/media/uploads/{yeniAd}", null);
    }

    public bool TryResolveFile(string? klasor, string fileName, out string fullPath, out string contentType)
    {
        fullPath = string.Empty;
        contentType = string.Empty;

        if (string.IsNullOrWhiteSpace(klasor) ||
            string.IsNullOrWhiteSpace(fileName) ||
            fileName.Contains("..", StringComparison.Ordinal) ||
            Path.GetFileName(fileName) != fileName)
        {
            return false;
        }

        string uzanti = Path.GetExtension(fileName);
        if (!IzinliUzantilar.TryGetValue(uzanti, out string? mime))
            return false;

        string kok = Path.GetFullPath(klasor);
        if (!kok.EndsWith(Path.DirectorySeparatorChar))
            kok += Path.DirectorySeparatorChar;

        string aday = Path.GetFullPath(Path.Combine(kok, fileName));
        if (!aday.StartsWith(kok, StringComparison.OrdinalIgnoreCase) || !File.Exists(aday))
            return false;

        fullPath = aday;
        contentType = mime;
        return true;
    }

    private static bool GecerliGorselImzasiMi(string uzanti, ReadOnlySpan<byte> bas)
    {
        return uzanti switch
        {
            ".jpg" or ".jpeg" => bas.Length >= 3 && bas[0] == 0xFF && bas[1] == 0xD8 && bas[2] == 0xFF,
            ".png" => bas.Length >= 8 && bas[0] == 0x89 && bas[1] == 0x50 && bas[2] == 0x4E && bas[3] == 0x47
                                      && bas[4] == 0x0D && bas[5] == 0x0A && bas[6] == 0x1A && bas[7] == 0x0A,
            ".gif" => bas.Length >= 4 && bas[0] == (byte)'G' && bas[1] == (byte)'I' && bas[2] == (byte)'F' && bas[3] == (byte)'8',
            ".webp" => bas.Length >= 12 && bas[0] == (byte)'R' && bas[1] == (byte)'I' && bas[2] == (byte)'F' && bas[3] == (byte)'F'
                                        && bas[8] == (byte)'W' && bas[9] == (byte)'E' && bas[10] == (byte)'B' && bas[11] == (byte)'P',
            _ => false
        };
    }
}

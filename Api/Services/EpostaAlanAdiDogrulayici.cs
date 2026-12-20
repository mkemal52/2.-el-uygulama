using System.Collections.Concurrent;
using System.Text.Json;

namespace MakuPazar.Api.Services;

/// <summary>
/// E-posta alan adının aktif bir posta sunucusuna (DNS MX kaydı veya yedek A kaydı)
/// sahip olup olmadığını Cloudflare DNS-over-HTTPS üzerinden kontrol eder.
/// Geçici ağ hatalarında geçerli öğrencileri engellememek için fail-open davranır.
/// </summary>
public sealed class EpostaAlanAdiDogrulayici
{
    private static readonly TimeSpan OnbellekSuresi = TimeSpan.FromHours(1);
    private readonly HttpClient _http;
    private readonly ConcurrentDictionary<string, (bool Gecerli, DateTime BitisUtc)> _cache =
        new(StringComparer.OrdinalIgnoreCase);

    public EpostaAlanAdiDogrulayici()
    {
        _http = new HttpClient
        {
            Timeout = TimeSpan.FromMilliseconds(2500)
        };
        _http.DefaultRequestHeaders.TryAddWithoutValidation("Accept", "application/dns-json");
    }

    public async Task<bool> PostaSunucusuVarMiAsync(string? eposta, CancellationToken iptal = default)
    {
        if (string.IsNullOrWhiteSpace(eposta))
            return false;

        int atIndex = eposta.IndexOf('@');
        if (atIndex <= 0 || atIndex >= eposta.Length - 1)
            return false;

        string domain = eposta[(atIndex + 1)..].Trim().ToLowerInvariant();
        if (string.IsNullOrWhiteSpace(domain) || !domain.Contains('.'))
            return false;

        if (_cache.TryGetValue(domain, out var entry) && entry.BitisUtc > DateTime.UtcNow)
            return entry.Gecerli;

        try
        {
            var mxSonuc = await KayitSorgulaAsync(domain, "MX", iptal);
            bool gecerli;

            if (mxSonuc == DnsSonucu.Bulundu)
            {
                gecerli = true;
            }
            else if (mxSonuc == DnsSonucu.AlanYok)
            {
                gecerli = false;
            }
            else if (mxSonuc == DnsSonucu.KayitYok)
            {
                // Bazı küçük/kurumsal sunucular MX yerine doğrudan A kaydı üzerinden posta alabilir
                var aSonuc = await KayitSorgulaAsync(domain, "A", iptal);
                gecerli = aSonuc == DnsSonucu.Bulundu || aSonuc == DnsSonucu.AgHatasi;
            }
            else
            {
                // Ağ hatası: geçerli öğrencileri engelleme, önbelleğe alma
                return true;
            }

            _cache[domain] = (gecerli, DateTime.UtcNow.Add(OnbellekSuresi));
            return gecerli;
        }
        catch
        {
            return true;
        }
    }

    private async Task<DnsSonucu> KayitSorgulaAsync(string domain, string tip, CancellationToken iptal)
    {
        try
        {
            string url = $"https://cloudflare-dns.com/dns-query?name={Uri.EscapeDataString(domain)}&type={tip}";
            using var response = await _http.GetAsync(url, iptal);
            if (!response.IsSuccessStatusCode)
                return DnsSonucu.AgHatasi;

            await using var stream = await response.Content.ReadAsStreamAsync(iptal);
            using var doc = await JsonDocument.ParseAsync(stream, cancellationToken: iptal);

            if (!doc.RootElement.TryGetProperty("Status", out var statusEl) || statusEl.ValueKind != JsonValueKind.Number)
                return DnsSonucu.AgHatasi;

            int status = statusEl.GetInt32();
            if (status == 3) // NXDOMAIN
                return DnsSonucu.AlanYok;
            if (status != 0)
                return DnsSonucu.AgHatasi;

            if (doc.RootElement.TryGetProperty("Answer", out var answerEl)
                && answerEl.ValueKind == JsonValueKind.Array
                && answerEl.GetArrayLength() > 0)
            {
                return DnsSonucu.Bulundu;
            }

            return DnsSonucu.KayitYok;
        }
        catch
        {
            return DnsSonucu.AgHatasi;
        }
    }

    private enum DnsSonucu
    {
        Bulundu,
        KayitYok,
        AlanYok,
        AgHatasi
    }
}

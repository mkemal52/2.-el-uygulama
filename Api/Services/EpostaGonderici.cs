using System.Net;
using System.Net.Mail;
using System.Net.Mime;
using System.Text;

namespace MakuPazar.Api.Services;

public sealed class EpostaAyarlari
{
    public string SmtpHost { get; init; } = string.Empty;
    public int SmtpPort { get; init; } = 587;
    public string KullaniciAdi { get; init; } = string.Empty;
    public string Sifre { get; init; } = string.Empty;
    public string GonderenEposta { get; init; } = "noreply@ogrencidenn.com";
    public string GonderenAd { get; init; } = "Öğrencidenn";
    public bool SslKullan { get; init; } = true;
    public string WebTabanUrl { get; init; } = "http://localhost:5173";
}

public interface IEpostaGonderici
{
    bool SmtpAktifMi { get; }
    Task GonderAsync(
        string aliciEposta,
        string konu,
        string htmlIcerik,
        string duzMetin,
        CancellationToken iptal = default);
}

public sealed class SmtpEpostaGonderici : IEpostaGonderici
{
    private readonly EpostaAyarlari _ayarlar;
    private readonly ILogger<SmtpEpostaGonderici> _logger;

    public SmtpEpostaGonderici(EpostaAyarlari ayarlar, ILogger<SmtpEpostaGonderici> logger)
    {
        _ayarlar = ayarlar;
        _logger = logger;
    }

    public bool SmtpAktifMi => true;

    public async Task GonderAsync(
        string aliciEposta,
        string konu,
        string htmlIcerik,
        string duzMetin,
        CancellationToken iptal = default)
    {
        using var mesaj = new MailMessage
        {
            From = new MailAddress(_ayarlar.GonderenEposta, _ayarlar.GonderenAd, Encoding.UTF8),
            Subject = konu,
            SubjectEncoding = Encoding.UTF8
        };
        mesaj.To.Add(aliciEposta);

        var duzGorunum = AlternateView.CreateAlternateViewFromString(duzMetin, Encoding.UTF8, MediaTypeNames.Text.Plain);
        duzGorunum.TransferEncoding = TransferEncoding.Base64;
        var htmlGorunum = AlternateView.CreateAlternateViewFromString(htmlIcerik, Encoding.UTF8, MediaTypeNames.Text.Html);
        htmlGorunum.TransferEncoding = TransferEncoding.Base64;
        mesaj.AlternateViews.Add(duzGorunum);
        mesaj.AlternateViews.Add(htmlGorunum);

        using var istemci = new SmtpClient(_ayarlar.SmtpHost, _ayarlar.SmtpPort)
        {
            DeliveryMethod = SmtpDeliveryMethod.Network,
            UseDefaultCredentials = false,
            EnableSsl = _ayarlar.SslKullan
        };

        if (!string.IsNullOrWhiteSpace(_ayarlar.KullaniciAdi))
        {
            string temizSifre = string.Concat((_ayarlar.Sifre ?? string.Empty).Where(c => !char.IsWhiteSpace(c)));
            istemci.Credentials = new NetworkCredential(_ayarlar.KullaniciAdi.Trim(), temizSifre);
        }

        await istemci.SendMailAsync(mesaj, iptal);
        _logger.LogInformation("E-posta gönderildi -> {Alici} | {Konu}", aliciEposta, konu);
    }
}

public sealed class GelismeEpostaGonderici : IEpostaGonderici
{
    private static readonly object Kilit = new();
    private readonly ILogger<GelismeEpostaGonderici> _logger;
    private readonly string _logDosyasi;

    public GelismeEpostaGonderici(IWebHostEnvironment env, ILogger<GelismeEpostaGonderici> logger)
    {
        _logger = logger;
        string appData = Path.Combine(env.ContentRootPath, "AppData");
        Directory.CreateDirectory(appData);
        _logDosyasi = Path.Combine(appData, "dev-emails.log");
    }

    public bool SmtpAktifMi => false;

    public Task GonderAsync(
        string aliciEposta,
        string konu,
        string htmlIcerik,
        string duzMetin,
        CancellationToken iptal = default)
    {
        _logger.LogInformation(
            "[DEV E-POSTA] Alıcı: {Alici} | Konu: {Konu}\n{Icerik}",
            aliciEposta,
            konu,
            duzMetin);

        lock (Kilit)
        {
            File.AppendAllText(
                _logDosyasi,
                $"=== [{DateTime.UtcNow:yyyy-MM-dd HH:mm:ss} UTC] ==={Environment.NewLine}" +
                $"To: {aliciEposta}{Environment.NewLine}" +
                $"Subject: {konu}{Environment.NewLine}" +
                $"{duzMetin}{Environment.NewLine}{Environment.NewLine}");
        }

        return Task.CompletedTask;
    }
}

using MakuPazar.Core.DataAccess;

namespace MakuPazar.Api.Services;

/// <summary>
/// Alıcısı tarafından onaylandıktan sonra satıcının 15 gün içinde yanıt vermediği
/// siparişleri periyodik olarak otomatik onaylar (GET isteğinden yazma yan etkisini ayırır).
/// </summary>
public sealed class OtomatikSiparisOnayServisi : BackgroundService
{
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly ILogger<OtomatikSiparisOnayServisi> _logger;

    public OtomatikSiparisOnayServisi(
        IServiceScopeFactory scopeFactory,
        ILogger<OtomatikSiparisOnayServisi> logger)
    {
        _scopeFactory = scopeFactory;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        try
        {
            await Task.Delay(TimeSpan.FromSeconds(5), stoppingToken);
            await CalistirBirKezAsync(stoppingToken);

            using var timer = new PeriodicTimer(TimeSpan.FromHours(1));
            while (await timer.WaitForNextTickAsync(stoppingToken))
            {
                await CalistirBirKezAsync(stoppingToken);
            }
        }
        catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
        {
            // Uygulama kapanıyor.
        }
    }

    private async Task CalistirBirKezAsync(CancellationToken iptal)
    {
        try
        {
            using var scope = _scopeFactory.CreateScope();
            var guvenlikDeposu = scope.ServiceProvider.GetRequiredService<GuvenlikDeposu>();
            int sayi = await guvenlikDeposu.OtomatikSiparisOnaylariniCalistirAsync(iptal);
            if (sayi > 0)
            {
                _logger.LogInformation("{Sayi} sipariş 15 günlük süre dolduğu için otomatik onaylandı.", sayi);
            }
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            _logger.LogError(ex, "Otomatik sipariş onay görevi çalışırken hata oluştu.");
        }
    }
}

using System.Net;
using System.Security.Claims;
using MakuPazar.Api.Contracts;
using MakuPazar.Api.Services;
using MakuPazar.Core.DataAccess;
using MakuPazar.Core.Models;
using MakuPazar.Core.Services;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;

namespace MakuPazar.Api.Endpoints;

public static class AuthEndpoints
{
    public static RouteGroupBuilder MapAuthEndpoints(this RouteGroupBuilder apiV1)
    {
        var group = apiV1.MapGroup("/auth");

        group.MapGet("/resolve-email", (
            string? eposta,
            AuthPolitikasi politika) =>
        {
            string temiz = eposta?.Trim().ToLowerInvariant() ?? string.Empty;
            int atIndex = temiz.IndexOf('@');
            string domain = atIndex > 0 && atIndex < temiz.Length - 1 ? temiz[(atIndex + 1)..] : string.Empty;

            bool alanKuraliUygun = !string.IsNullOrEmpty(domain) && (
                politika.IzinVerilenEpostaAlanAdlari.Count == 0
                    ? domain.EndsWith(".edu.tr", StringComparison.Ordinal) && domain.Length > ".edu.tr".Length
                    : politika.IzinVerilenEpostaAlanAdlari.Any(alan =>
                    {
                        string kural = alan.Trim().ToLowerInvariant();
                        if (string.IsNullOrEmpty(kural)) return false;
                        return kural.StartsWith('.')
                            ? domain.EndsWith(kural, StringComparison.Ordinal) && domain.Length > kural.Length
                            : string.Equals(domain, kural.TrimStart('@'), StringComparison.Ordinal);
                    }));

            string? univ = alanKuraliUygun ? UniversiteDizini.EpostadanUniversiteBul(temiz) : null;
            bool gecerliEduTr = univ is not null;

            return Results.Ok(new EpostaCozumleResponse(
                GecerliEduTr: gecerliEduTr,
                Universite: univ,
                OgrenciNo: gecerliEduTr ? UniversiteDizini.EpostadanOgrenciNoCikar(temiz) : null));
        });

        group.MapPost("/register", async (
            KayitRequest request,
            KullaniciServisi kullaniciServisi,
            GuvenlikDeposu guvenlikDeposu,
            AuthPolitikasi politika,
            EpostaAyarlari epostaAyarlari,
            IEpostaGonderici epostaGonderici,
            EpostaAlanAdiDogrulayici alanAdiDogrulayici,
            IWebHostEnvironment env,
            WebGorselServisi gorselServisi,
            HttpContext http,
            CancellationToken iptal) =>
        {
            if (!request.SozlesmeOnaylandi)
            {
                return Results.Problem(
                    detail: "Kayıt olabilmek için Kullanıcı Sözleşmesi ve KVKK Aydınlatma Metni'ni onaylamanız gerekmektedir.",
                    statusCode: StatusCodes.Status400BadRequest);
            }

            bool okulPolitikasiAktif = politika.IzinVerilenEpostaAlanAdlari.Count > 0;
            if (okulPolitikasiAktif)
            {
                if (!UniversiteDizini.OnayliUniversiteEpostasiMi(request.Eposta))
                {
                    return Results.Problem(
                        detail: "Bu e-posta alan adı onaylı Türkiye üniversiteleri listesinde bulunamadı. Lütfen resmi üniversite öğrenci e-posta adresinizi giriniz (ör. ad.soyad@universite.edu.tr).",
                        statusCode: StatusCodes.Status400BadRequest);
                }

                bool mxVar = await alanAdiDogrulayici.PostaSunucusuVarMiAsync(request.Eposta, iptal);
                if (!mxVar)
                {
                    return Results.Problem(
                        detail: "Bu üniversite e-posta alan adının aktif bir posta sunucusu bulunamadı. Lütfen okulunuzun gerçek öğrenci e-posta uzantısını kontrol ediniz.",
                        statusCode: StatusCodes.Status400BadRequest);
                }
            }

            var sonuc = await kullaniciServisi.KayitOlAsync(new KullaniciKayitIstegi
            {
                OgrenciNo = request.OgrenciNo?.Trim() ?? string.Empty,
                AdSoyad = request.AdSoyad,
                Eposta = request.Eposta,
                Sifre = request.Sifre,
                Bolum = request.Bolum,
                Universite = request.Universite?.Trim() ?? string.Empty
            }, iptal);

            string sozlesmeVersiyonu = string.IsNullOrWhiteSpace(request.SozlesmeVersiyonu)
                ? "v1.0"
                : request.SozlesmeVersiyonu.Trim();
            string? clientIp = ApiHelpers.GetClientIp(http);

            if (sonuc.Basarili && sonuc.Veri is not null)
            {
                await guvenlikDeposu.SozlesmeOnayKaydetAsync(
                    sonuc.Veri.KullaniciId,
                    sozlesmeVersiyonu,
                    clientIp,
                    iptal);
            }

            await SafeAuditAsync(
                guvenlikDeposu,
                sonuc.Veri?.KullaniciId,
                "Kayit",
                "Kullanici",
                sonuc.Veri?.KullaniciId.ToString(),
                sonuc.Basarili,
                clientIp,
                sonuc.Basarili ? $"sozlesme={sozlesmeVersiyonu}" : sonuc.Mesaj,
                iptal);

            if (!sonuc.Basarili || sonuc.Veri is null)
                return Results.Problem(detail: sonuc.Mesaj, statusCode: StatusCodes.Status400BadRequest);

            if (politika.EpostaDogrulamaZorunlu)
            {
                string link = await OlusturVeDogrulamaEpostasiGonderAsync(
                    sonuc.Veri,
                    guvenlikDeposu,
                    epostaAyarlari,
                    epostaGonderici,
                    http,
                    env,
                    iptal);

                string? devLink = env.IsDevelopment() && !epostaGonderici.SmtpAktifMi ? link : null;
                return Results.Created(
                    "/api/v1/auth/me",
                    new KayitResponse(
                        DogrulamaGerekli: true,
                        Mesaj: "Kayıt başarılı! Giriş yapmadan önce üniversite e-posta adresine gönderilen doğrulama bağlantısına tıkla.",
                        Kullanici: null,
                        DevDogrulamaUrl: devLink));
            }

            await SignInCookieAsync(http, sonuc.Veri);
            return Results.Created(
                "/api/v1/auth/me",
                new KayitResponse(
                    DogrulamaGerekli: false,
                    Mesaj: sonuc.Mesaj,
                    Kullanici: ApiHelpers.MapMe(sonuc.Veri, gorselServisi),
                    DevDogrulamaUrl: null));
        }).RequireRateLimiting("auth");

        group.MapPost("/verify-email", async (
            EpostaDogrulaRequest request,
            GuvenlikDeposu guvenlikDeposu,
            HttpContext http,
            CancellationToken iptal) =>
        {
            if (http.User.Identity?.IsAuthenticated == true)
                await http.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);

            if (string.IsNullOrWhiteSpace(request.Token))
                return Results.Problem(detail: "Doğrulama kodu eksik.", statusCode: StatusCodes.Status400BadRequest);

            string tokenHash = SifreHashleyici.TokenHashle(request.Token.Trim());
            var (basarili, mesaj) = await guvenlikDeposu.EpostaDogrulaAsync(tokenHash, iptal);

            await SafeAuditAsync(
                guvenlikDeposu,
                null,
                "EpostaDogrulama",
                "Kullanici",
                null,
                basarili,
                ApiHelpers.GetClientIp(http),
                basarili ? null : mesaj,
                iptal);

            if (!basarili)
                return Results.Problem(detail: mesaj, statusCode: StatusCodes.Status400BadRequest);

            return Results.Ok(new MesajResponse(mesaj));
        }).RequireRateLimiting("auth");

        group.MapPost("/resend-verification", async (
            DogrulamaTekrarGonderRequest request,
            KullaniciDeposu kullaniciDeposu,
            GuvenlikDeposu guvenlikDeposu,
            EpostaAyarlari epostaAyarlari,
            IEpostaGonderici epostaGonderici,
            IWebHostEnvironment env,
            HttpContext http,
            CancellationToken iptal) =>
        {
            const string genelMesaj =
                "Eğer bu e-posta adresi doğrulanmamış bir hesaba aitse yeni doğrulama bağlantısı gönderildi.";

            string? devLink = null;
            if (!string.IsNullOrWhiteSpace(request.Eposta))
            {
                var kullanici = await kullaniciDeposu.GirisBilgisiGetirAsync(request.Eposta.Trim(), iptal);
                if (kullanici is not null && kullanici.AktifMi)
                {
                    var durum = await guvenlikDeposu.DurumGetirAsync(kullanici.KullaniciId, iptal);
                    if (durum is null || !durum.EpostaDogrulandiMi)
                    {
                        string link = await OlusturVeDogrulamaEpostasiGonderAsync(
                            kullanici,
                            guvenlikDeposu,
                            epostaAyarlari,
                            epostaGonderici,
                            http,
                            env,
                            iptal);

                        if (env.IsDevelopment() && !epostaGonderici.SmtpAktifMi)
                            devLink = link;
                    }
                }
            }

            return Results.Ok(new { mesaj = genelMesaj, devDogrulamaUrl = devLink });
        }).RequireRateLimiting("auth");

        group.MapPost("/login", async (
            GirisRequest request,
            KullaniciServisi kullaniciServisi,
            GuvenlikDeposu guvenlikDeposu,
            WebGorselServisi gorselServisi,
            HttpContext http,
            CancellationToken iptal) =>
        {
            var sonuc = await kullaniciServisi.GirisYapAsync(
                request.EpostaVeyaOgrenciNo,
                request.Sifre,
                iptal);

            await SafeAuditAsync(
                guvenlikDeposu,
                sonuc.Veri?.KullaniciId,
                "Giris",
                "Kullanici",
                sonuc.Veri?.KullaniciId.ToString(),
                sonuc.Basarili,
                ApiHelpers.GetClientIp(http),
                sonuc.Basarili ? null : sonuc.Mesaj,
                iptal);

            if (!sonuc.Basarili || sonuc.Veri is null)
            {
                int status = sonuc.Mesaj.Contains("Çok fazla hatalı", StringComparison.OrdinalIgnoreCase)
                    ? StatusCodes.Status423Locked
                    : sonuc.Mesaj.Contains("doğrulayın", StringComparison.OrdinalIgnoreCase)
                        ? StatusCodes.Status403Forbidden
                        : StatusCodes.Status401Unauthorized;

                return Results.Problem(detail: sonuc.Mesaj, statusCode: status);
            }

            await SignInCookieAsync(http, sonuc.Veri);
            return Results.Ok(ApiHelpers.MapMe(sonuc.Veri, gorselServisi));
        }).RequireRateLimiting("auth");

        group.MapPost("/logout", async (HttpContext http) =>
        {
            await http.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);
            return Results.Ok(new MesajResponse("Oturum kapatıldı."));
        });

        // --- Mobil JWT + Refresh Token Rotation ---
        var mobile = group.MapGroup("/mobile");

        mobile.MapPost("/login", async (
            MobilGirisRequest request,
            KullaniciServisi kullaniciServisi,
            GuvenlikDeposu guvenlikDeposu,
            JwtTokenServisi jwtServisi,
            WebGorselServisi gorselServisi,
            HttpContext http,
            CancellationToken iptal) =>
        {
            var sonuc = await kullaniciServisi.GirisYapAsync(
                request.EpostaVeyaOgrenciNo,
                request.Sifre,
                iptal);

            await SafeAuditAsync(
                guvenlikDeposu,
                sonuc.Veri?.KullaniciId,
                "MobilGiris",
                "Kullanici",
                sonuc.Veri?.KullaniciId.ToString(),
                sonuc.Basarili,
                ApiHelpers.GetClientIp(http),
                sonuc.Basarili ? request.CihazBilgisi : sonuc.Mesaj,
                iptal);

            if (!sonuc.Basarili || sonuc.Veri is null)
            {
                int status = sonuc.Mesaj.Contains("Çok fazla hatalı", StringComparison.OrdinalIgnoreCase)
                    ? StatusCodes.Status423Locked
                    : sonuc.Mesaj.Contains("doğrulayın", StringComparison.OrdinalIgnoreCase)
                        ? StatusCodes.Status403Forbidden
                        : StatusCodes.Status401Unauthorized;

                return Results.Problem(detail: sonuc.Mesaj, statusCode: status);
            }

            var (accessToken, bitisUtc) = jwtServisi.AccessTokenUret(sonuc.Veri);
            string refreshToken = SifreHashleyici.RastgeleTokenUret(48);
            string refreshHash = SifreHashleyici.TokenHashle(refreshToken);

            await guvenlikDeposu.RefreshTokenOlusturAsync(
                sonuc.Veri.KullaniciId,
                refreshHash,
                request.CihazBilgisi,
                jwtServisi.RefreshTokenGun,
                iptal);

            return Results.Ok(new MobilTokenResponse(
                accessToken,
                refreshToken,
                bitisUtc,
                ApiHelpers.MapMe(sonuc.Veri, gorselServisi)));
        }).RequireRateLimiting("auth");

        mobile.MapPost("/refresh", async (
            MobilRefreshRequest request,
            KullaniciDeposu kullaniciDeposu,
            GuvenlikDeposu guvenlikDeposu,
            JwtTokenServisi jwtServisi,
            WebGorselServisi gorselServisi,
            HttpContext http,
            CancellationToken iptal) =>
        {
            if (string.IsNullOrWhiteSpace(request.RefreshToken))
                return Results.Problem(detail: "Yenileme anahtarı eksik.", statusCode: StatusCodes.Status401Unauthorized);

            string eskiHash = SifreHashleyici.TokenHashle(request.RefreshToken.Trim());
            string yeniRefresh = SifreHashleyici.RastgeleTokenUret(48);
            string yeniHash = SifreHashleyici.TokenHashle(yeniRefresh);

            var (basarili, kullaniciId, mesaj) = await guvenlikDeposu.RefreshTokenDondurAsync(
                eskiHash,
                yeniHash,
                request.CihazBilgisi,
                jwtServisi.RefreshTokenGun,
                iptal);

            await SafeAuditAsync(
                guvenlikDeposu,
                kullaniciId,
                "MobilTokenYenile",
                "Kullanici",
                kullaniciId?.ToString(),
                basarili,
                ApiHelpers.GetClientIp(http),
                basarili ? request.CihazBilgisi : mesaj,
                iptal);

            if (!basarili || kullaniciId is null)
                return Results.Problem(detail: mesaj, statusCode: StatusCodes.Status401Unauthorized);

            var kullanici = await kullaniciDeposu.ProfilGetirAsync(kullaniciId.Value, iptal);
            if (kullanici is null || !kullanici.AktifMi)
                return Results.Problem(detail: "Hesap aktif değil.", statusCode: StatusCodes.Status401Unauthorized);

            var (accessToken, bitisUtc) = jwtServisi.AccessTokenUret(kullanici);
            return Results.Ok(new MobilTokenResponse(
                accessToken,
                yeniRefresh,
                bitisUtc,
                ApiHelpers.MapMe(kullanici, gorselServisi)));
        }).RequireRateLimiting("auth");

        mobile.MapPost("/logout", async (
            MobilCikisRequest request,
            GuvenlikDeposu guvenlikDeposu,
            CancellationToken iptal) =>
        {
            if (!string.IsNullOrWhiteSpace(request.RefreshToken))
            {
                string hash = SifreHashleyici.TokenHashle(request.RefreshToken.Trim());
                await guvenlikDeposu.RefreshTokenIptalEtAsync(hash, iptal);
            }

            return Results.Ok(new MesajResponse("Mobil oturum kapatıldı."));
        }).RequireRateLimiting("auth");

        group.MapPost("/forgot-password", async (
            SifreSifirlamaIstegiRequest request,
            KullaniciDeposu kullaniciDeposu,
            GuvenlikDeposu guvenlikDeposu,
            EpostaAyarlari epostaAyarlari,
            IEpostaGonderici epostaGonderici,
            IWebHostEnvironment env,
            HttpContext http,
            CancellationToken iptal) =>
        {
            const string genelMesaj =
                "Eğer bu e-posta adresiyle kayıtlı aktif bir hesap varsa şifre sıfırlama bağlantısı gönderildi.";

            string? devLink = null;
            int? hedefKullaniciId = null;

            if (!string.IsNullOrWhiteSpace(request.Eposta))
            {
                var kullanici = await kullaniciDeposu.GirisBilgisiGetirAsync(request.Eposta.Trim(), iptal);
                if (kullanici is not null && kullanici.AktifMi)
                {
                    hedefKullaniciId = kullanici.KullaniciId;
                    string link = await OlusturVeSifreSifirlamaEpostasiGonderAsync(
                        kullanici,
                        guvenlikDeposu,
                        epostaAyarlari,
                        epostaGonderici,
                        http,
                        env,
                        iptal);

                    if (env.IsDevelopment() && !epostaGonderici.SmtpAktifMi)
                        devLink = link;
                }
            }

            await SafeAuditAsync(
                guvenlikDeposu,
                hedefKullaniciId,
                "SifreSifirlamaIstegi",
                "Kullanici",
                hedefKullaniciId?.ToString(),
                true,
                ApiHelpers.GetClientIp(http),
                null,
                iptal);

            return Results.Ok(new { mesaj = genelMesaj, devSifirlamaUrl = devLink });
        }).RequireRateLimiting("auth");

        group.MapPost("/reset-password", async (
            SifreSifirlaRequest request,
            AuthPolitikasi politika,
            GuvenlikDeposu guvenlikDeposu,
            HttpContext http,
            CancellationToken iptal) =>
        {
            if (http.User.Identity?.IsAuthenticated == true)
                await http.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);

            if (string.IsNullOrWhiteSpace(request.Token))
                return Results.Problem(detail: "Şifre sıfırlama kodu eksik.", statusCode: StatusCodes.Status400BadRequest);

            if (string.IsNullOrWhiteSpace(request.YeniSifre) || request.YeniSifre.Length < politika.MinimumSifreUzunlugu)
            {
                return Results.Problem(
                    detail: $"Yeni şifre en az {politika.MinimumSifreUzunlugu} karakter olmalıdır.",
                    statusCode: StatusCodes.Status400BadRequest);
            }

            string tokenHash = SifreHashleyici.TokenHashle(request.Token.Trim());
            string yeniHash = SifreHashleyici.HashOlustur(request.YeniSifre);
            var (basarili, mesaj) = await guvenlikDeposu.SifreSifirlaAsync(tokenHash, yeniHash, iptal);

            await SafeAuditAsync(
                guvenlikDeposu,
                null,
                "SifreSifirlama",
                "Kullanici",
                null,
                basarili,
                ApiHelpers.GetClientIp(http),
                basarili ? null : mesaj,
                iptal);

            if (!basarili)
                return Results.Problem(detail: mesaj, statusCode: StatusCodes.Status400BadRequest);

            return Results.Ok(new MesajResponse(mesaj));
        }).RequireRateLimiting("auth");

        group.MapPost("/change-password", async (
            SifreDegistirRequest request,
            ClaimsPrincipal user,
            AuthPolitikasi politika,
            KullaniciDeposu kullaniciDeposu,
            GuvenlikDeposu guvenlikDeposu,
            HttpContext http,
            CancellationToken iptal) =>
        {
            int? kullaniciId = user.GetKullaniciId();
            if (kullaniciId is null)
                return Results.Unauthorized();

            if (string.IsNullOrWhiteSpace(request.MevcutSifre))
                return Results.Problem(detail: "Mevcut şifrenizi giriniz.", statusCode: StatusCodes.Status400BadRequest);

            if (string.IsNullOrWhiteSpace(request.YeniSifre) || request.YeniSifre.Length < politika.MinimumSifreUzunlugu)
            {
                return Results.Problem(
                    detail: $"Yeni şifre en az {politika.MinimumSifreUzunlugu} karakter olmalıdır.",
                    statusCode: StatusCodes.Status400BadRequest);
            }

            if (string.Equals(request.MevcutSifre, request.YeniSifre, StringComparison.Ordinal))
            {
                return Results.Problem(
                    detail: "Yeni şifre mevcut şifrenizle aynı olamaz.",
                    statusCode: StatusCodes.Status400BadRequest);
            }

            var profil = await kullaniciDeposu.ProfilGetirAsync(kullaniciId.Value, iptal);
            var girisRow = profil is not null
                ? await kullaniciDeposu.GirisBilgisiGetirAsync(profil.Eposta, iptal)
                : null;

            if (girisRow is null || !girisRow.AktifMi)
                return Results.Unauthorized();

            if (!SifreHashleyici.Dogrula(request.MevcutSifre, girisRow.SifreHash))
            {
                await SafeAuditAsync(
                    guvenlikDeposu,
                    kullaniciId,
                    "SifreDegistirme",
                    "Kullanici",
                    kullaniciId.Value.ToString(),
                    false,
                    ApiHelpers.GetClientIp(http),
                    "Mevcut şifre hatalı.",
                    iptal);

                return Results.Problem(detail: "Mevcut şifre hatalı.", statusCode: StatusCodes.Status400BadRequest);
            }

            string yeniHash = SifreHashleyici.HashOlustur(request.YeniSifre);
            await guvenlikDeposu.SifreHashGuncelleAsync(kullaniciId.Value, yeniHash, iptal);
            await guvenlikDeposu.TumRefreshTokenleriIptalEtAsync(kullaniciId.Value, iptal);

            await SafeAuditAsync(
                guvenlikDeposu,
                kullaniciId,
                "SifreDegistirme",
                "Kullanici",
                kullaniciId.Value.ToString(),
                true,
                ApiHelpers.GetClientIp(http),
                null,
                iptal);

            return Results.Ok(new MesajResponse("Şifren başarıyla değiştirildi."));
        }).RequireAuthorization().RequireRateLimiting("auth");

        group.MapGet("/me", async (
            ClaimsPrincipal user,
            KullaniciDeposu kullaniciDeposu,
            WebGorselServisi gorselServisi,
            HttpContext http,
            CancellationToken iptal) =>
        {
            int? kullaniciId = user.GetKullaniciId();
            if (kullaniciId is null)
                return Results.Unauthorized();

            var kullanici = await kullaniciDeposu.ProfilGetirAsync(kullaniciId.Value, iptal);
            if (kullanici is null || !kullanici.AktifMi)
            {
                await http.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);
                return Results.Unauthorized();
            }

            return Results.Ok(ApiHelpers.MapMe(kullanici, gorselServisi));
        }).RequireAuthorization();

        return group;
    }

    private static string WebTabanUrlCoz(
        EpostaAyarlari epostaAyarlari,
        HttpContext http,
        IWebHostEnvironment env)
    {
        if (env.IsDevelopment())
        {
            string host = http.Request.Host.Host;
            if (host.EndsWith(".trycloudflare.com", StringComparison.OrdinalIgnoreCase))
                return $"https://{http.Request.Host.Value}";

            string? origin = http.Request.Headers.Origin.ToString();
            if (!string.IsNullOrWhiteSpace(origin) &&
                Uri.TryCreate(origin, UriKind.Absolute, out var uri) &&
                string.Equals(uri.Scheme, "https", StringComparison.OrdinalIgnoreCase) &&
                uri.Host.EndsWith(".trycloudflare.com", StringComparison.OrdinalIgnoreCase))
            {
                return uri.GetLeftPart(UriPartial.Authority).TrimEnd('/');
            }
        }

        return epostaAyarlari.WebTabanUrl.TrimEnd('/');
    }

    private static async Task<string> OlusturVeDogrulamaEpostasiGonderAsync(
        Kullanici kullanici,
        GuvenlikDeposu guvenlikDeposu,
        EpostaAyarlari epostaAyarlari,
        IEpostaGonderici epostaGonderici,
        HttpContext http,
        IWebHostEnvironment env,
        CancellationToken iptal)
    {
        string token = SifreHashleyici.RastgeleTokenUret();
        string tokenHash = SifreHashleyici.TokenHashle(token);
        await guvenlikDeposu.EpostaDogrulamaTokeniOlusturAsync(kullanici.KullaniciId, tokenHash, 24, iptal);

        string tabanUrl = WebTabanUrlCoz(epostaAyarlari, http, env);
        string link = $"{tabanUrl}/eposta-dogrula?token={Uri.EscapeDataString(token)}";
        string guvenliAd = WebUtility.HtmlEncode(kullanici.AdSoyad);

        string html = $"""
            <div style="font-family:Segoe UI,Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;border:1px solid #e5e7eb;border-radius:16px;">
              <h2 style="color:#7c3aed;margin:0 0 12px;">Öğrencidenn — E-posta Doğrulama</h2>
              <p>Merhaba <strong>{guvenliAd}</strong>,</p>
              <p>Öğrencidenn hesabını aktifleştirmek için aşağıdaki düğmeye tıkla:</p>
              <p style="margin:24px 0;">
                <a href="{link}" target="_blank" rel="noopener noreferrer" style="background:#7c3aed;color:#ffffff;padding:12px 22px;border-radius:999px;text-decoration:none;font-weight:600;display:inline-block;">
                  E-posta Adresimi Doğrula
                </a>
              </p>
              <p style="font-size:12px;color:#6b7280;">Bu bağlantı 24 saat geçerlidir. Eğer bu işlemi sen yapmadıysan bu e-postayı görmezden gelebilirsin.</p>
            </div>
            """;

        string metin =
            $"Merhaba {kullanici.AdSoyad},{Environment.NewLine}{Environment.NewLine}" +
            $"Öğrencidenn hesabını doğrulamak için şu bağlantıyı aç:{Environment.NewLine}{link}{Environment.NewLine}{Environment.NewLine}" +
            "Bu bağlantı 24 saat geçerlidir.";

        await epostaGonderici.GonderAsync(
            kullanici.Eposta,
            "Öğrencidenn — Öğrenci E-postanı Doğrula",
            html,
            metin,
            iptal);

        return link;
    }

    private static async Task<string> OlusturVeSifreSifirlamaEpostasiGonderAsync(
        Kullanici kullanici,
        GuvenlikDeposu guvenlikDeposu,
        EpostaAyarlari epostaAyarlari,
        IEpostaGonderici epostaGonderici,
        HttpContext http,
        IWebHostEnvironment env,
        CancellationToken iptal)
    {
        string token = SifreHashleyici.RastgeleTokenUret();
        string tokenHash = SifreHashleyici.TokenHashle(token);
        await guvenlikDeposu.SifreSifirlamaTokeniOlusturAsync(kullanici.KullaniciId, tokenHash, 30, iptal);

        string tabanUrl = WebTabanUrlCoz(epostaAyarlari, http, env);
        string link = $"{tabanUrl}/sifre-sifirla?token={Uri.EscapeDataString(token)}";
        string guvenliAd = WebUtility.HtmlEncode(kullanici.AdSoyad);

        string html = $"""
            <div style="font-family:Segoe UI,Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;border:1px solid #e5e7eb;border-radius:16px;">
              <h2 style="color:#7c3aed;margin:0 0 12px;">Öğrencidenn — Şifre Sıfırlama</h2>
              <p>Merhaba <strong>{guvenliAd}</strong>,</p>
              <p>Öğrencidenn hesabın için şifre sıfırlama talebi aldık. Yeni şifre belirlemek için aşağıdaki düğmeye tıkla:</p>
              <p style="margin:24px 0;">
                <a href="{link}" target="_blank" rel="noopener noreferrer" style="background:#7c3aed;color:#ffffff;padding:12px 22px;border-radius:999px;text-decoration:none;font-weight:600;display:inline-block;">
                  Şifremi Sıfırla
                </a>
              </p>
              <p style="font-size:12px;color:#6b7280;">Bu bağlantı 30 dakika geçerlidir ve tek kullanımlıktır. Talebi sen yapmadıysan bu e-postayı görmezden gelebilirsin.</p>
            </div>
            """;

        string metin =
            $"Merhaba {kullanici.AdSoyad},{Environment.NewLine}{Environment.NewLine}" +
            $"Öğrencidenn şifreni sıfırlamak için şu bağlantıyı aç:{Environment.NewLine}{link}{Environment.NewLine}{Environment.NewLine}" +
            "Bu bağlantı 30 dakika geçerlidir.";

        await epostaGonderici.GonderAsync(
            kullanici.Eposta,
            "Öğrencidenn — Şifre Sıfırlama Bağlantısı",
            html,
            metin,
            iptal);

        return link;
    }

    private static async Task SignInCookieAsync(HttpContext http, Kullanici kullanici)
    {
        var claims = new List<Claim>
        {
            new(ClaimTypes.NameIdentifier, kullanici.KullaniciId.ToString()),
            new(ClaimTypes.Name, kullanici.AdSoyad),
            new(ClaimTypes.Email, kullanici.Eposta),
            new(ClaimTypes.Role, kullanici.Rol)
        };

        var identity = new ClaimsIdentity(claims, CookieAuthenticationDefaults.AuthenticationScheme);
        var principal = new ClaimsPrincipal(identity);
        await http.SignInAsync(CookieAuthenticationDefaults.AuthenticationScheme, principal);
    }

    private static async Task SafeAuditAsync(
        GuvenlikDeposu depo,
        int? kullaniciId,
        string islem,
        string? varlikTuru,
        string? varlikId,
        bool basariliMi,
        string? ip,
        string? detay,
        CancellationToken iptal)
    {
        try
        {
            await depo.AuditLogEkleAsync(kullaniciId, islem, varlikTuru, varlikId, basariliMi, ip, detay, iptal);
        }
        catch
        {
            // Audit kaydı başarısız olursa kimlik doğrulama akışını kesme.
        }
    }
}

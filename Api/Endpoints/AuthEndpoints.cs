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

        group.MapPost("/register", async (
            KayitRequest request,
            KullaniciServisi kullaniciServisi,
            GuvenlikDeposu guvenlikDeposu,
            AuthPolitikasi politika,
            WebGorselServisi gorselServisi,
            HttpContext http,
            CancellationToken iptal) =>
        {
            var sonuc = await kullaniciServisi.KayitOlAsync(new KullaniciKayitIstegi
            {
                OgrenciNo = request.OgrenciNo,
                AdSoyad = request.AdSoyad,
                Eposta = request.Eposta,
                Sifre = request.Sifre,
                Bolum = request.Bolum,
                Universite = string.IsNullOrWhiteSpace(request.Universite)
                    ? "Burdur Mehmet Akif Ersoy Üniversitesi (MAKÜ)"
                    : request.Universite.Trim()
            }, iptal);

            await SafeAuditAsync(
                guvenlikDeposu,
                sonuc.Veri?.KullaniciId,
                "Kayit",
                "Kullanici",
                sonuc.Veri?.KullaniciId.ToString(),
                sonuc.Basarili,
                ApiHelpers.GetClientIp(http),
                sonuc.Basarili ? null : sonuc.Mesaj,
                iptal);

            if (!sonuc.Basarili || sonuc.Veri is null)
                return Results.Problem(detail: sonuc.Mesaj, statusCode: StatusCodes.Status400BadRequest);

            if (!politika.EpostaDogrulamaZorunlu)
                await SignInCookieAsync(http, sonuc.Veri);

            return Results.Created(
                "/api/v1/auth/me",
                ApiHelpers.MapMe(sonuc.Veri, gorselServisi));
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

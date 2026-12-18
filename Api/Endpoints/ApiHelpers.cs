using System.Security.Claims;
using MakuPazar.Api.Contracts;
using MakuPazar.Api.Services;
using MakuPazar.Core.Models;

namespace MakuPazar.Api.Endpoints;

internal static class ApiHelpers
{
    public static int? GetKullaniciId(this ClaimsPrincipal user)
    {
        string? raw = user.FindFirstValue(ClaimTypes.NameIdentifier);
        return int.TryParse(raw, out int id) ? id : null;
    }

    public static string GetRol(this ClaimsPrincipal user) =>
        user.FindFirstValue(ClaimTypes.Role) ?? KullaniciRolleri.Ogrenci;

    public static string? GetClientIp(HttpContext http) =>
        http.Connection.RemoteIpAddress?.ToString();

    public static KullaniciMeDto MapMe(Kullanici u, WebGorselServisi gorsel) => new(
        u.KullaniciId,
        u.OgrenciNo,
        u.AdSoyad,
        u.Eposta,
        u.Universite,
        u.Bolum,
        u.Rol,
        gorsel.UrlCevir(u.ProfilFotoYolu),
        u.KayitTarihi);

    public static IlanOzetDto MapIlanOzet(Ilan i, WebGorselServisi gorsel) => new(
        i.IlanId,
        i.KullaniciId,
        i.SaticiAdSoyad,
        i.SaticiBolum,
        i.KategoriId,
        i.KategoriAdi,
        i.IlanTuru,
        i.Baslik,
        i.Aciklama,
        i.Fiyat,
        i.MaksimumButce,
        i.UrunDurumu,
        i.IlanDurumu,
        i.GoruntulenmeSayisi,
        i.OlusturmaTarihi,
        i.GuncellemeTarihi,
        gorsel.UrlCevir(i.KapakFotoYolu),
        i.FavorideMi);
}

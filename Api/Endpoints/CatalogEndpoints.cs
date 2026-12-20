using System.Security.Claims;
using MakuPazar.Api.Contracts;
using MakuPazar.Api.Services;
using MakuPazar.Core.DataAccess;
using MakuPazar.Core.Models;
using MakuPazar.Core.Services;
using Microsoft.Extensions.Caching.Memory;

namespace MakuPazar.Api.Endpoints;

public static class CatalogEndpoints
{
    public static void MapCatalogEndpoints(this RouteGroupBuilder apiV1)
    {
        apiV1.MapGet("/categories", async (
            KategoriServisi kategoriServisi,
            IMemoryCache cache,
            CancellationToken iptal) =>
        {
            var dto = await cache.GetOrCreateAsync("cache:categories:active", async entry =>
            {
                entry.AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(5);
                var kategoriler = await kategoriServisi.AktifKategorileriGetirAsync(iptal);
                return kategoriler.Select(k => new KategoriDto(
                    k.KategoriId,
                    k.KategoriAdi,
                    k.Aciklama,
                    k.IkonKodu)).ToList();
            });
            return Results.Ok(dto ?? []);
        });

        apiV1.MapGet("/universities", async (
            IlanServisi ilanServisi,
            CancellationToken iptal) =>
        {
            var universiteler = await ilanServisi.AktifUniversiteleriGetirAsync(iptal);
            return Results.Ok(universiteler);
        });

        apiV1.MapGet("/universities/directory", async (
            IlanServisi ilanServisi,
            IMemoryCache cache,
            CancellationToken iptal) =>
        {
            var dto = await cache.GetOrCreateAsync("cache:universities:directory", async entry =>
            {
                entry.AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(2);
                var aktifler = await ilanServisi.AktifUniversiteleriGetirAsync(iptal);
                var uniMap = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);

                foreach (var (ad, sehir) in UniversiteDizini.TumUniversitelerVeSehirler())
                {
                    uniMap[ad] = sehir;
                }

                foreach (string u in aktifler)
                {
                    if (!string.IsNullOrWhiteSpace(u) && !uniMap.ContainsKey(u))
                    {
                        string sehir = UniversiteDizini.UniversitedenSehirBul(u) ?? "Diğer";
                        uniMap[u] = sehir;
                    }
                }

                var trComparer = StringComparer.Create(System.Globalization.CultureInfo.GetCultureInfo("tr-TR"), ignoreCase: true);
                var universiteler = uniMap
                    .Select(kv => new UniversiteDizinOgesiDto(kv.Key, kv.Value))
                    .OrderBy(x => x.Ad, trComparer)
                    .ToList();

                return new UniversiteDiziniDto(UniversiteDizini.TumSehirler(), universiteler);
            });

            return Results.Ok(dto);
        });

        var listings = apiV1.MapGroup("/listings");

        listings.MapGet("/", async (
            string? q,
            int? kategoriId,
            string? kategoriIdler,
            string? tur,
            string? durum,
            decimal? minFiyat,
            decimal? maxFiyat,
            string? universite,
            string? sehirler,
            string? siralama,
            int? sayfa,
            int? sayfaBoyutu,
            ClaimsPrincipal user,
            IlanServisi ilanServisi,
            WebGorselServisi gorselServisi,
            CancellationToken iptal) =>
        {
            IReadOnlyList<string>? seciliSehirler = string.IsNullOrWhiteSpace(sehirler)
                ? null
                : sehirler.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
                    .Distinct(StringComparer.OrdinalIgnoreCase)
                    .ToList();

            IReadOnlyList<int>? seciliKategoriler = string.IsNullOrWhiteSpace(kategoriIdler)
                ? null
                : kategoriIdler.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
                    .Select(s => int.TryParse(s, out int val) ? val : 0)
                    .Where(val => val > 0)
                    .Distinct()
                    .ToList();

            var filtre = new IlanFiltreIstegi
            {
                AramaMetni = string.IsNullOrWhiteSpace(q) ? null : q.Trim(),
                KategoriId = kategoriId,
                KategoriIdler = seciliKategoriler is { Count: > 0 } ? seciliKategoriler : null,
                IlanTuru = string.IsNullOrWhiteSpace(tur) ? null : tur.Trim(),
                UrunDurumu = string.IsNullOrWhiteSpace(durum) ? null : durum.Trim(),
                MinFiyat = minFiyat,
                MaxFiyat = maxFiyat,
                Universite = string.IsNullOrWhiteSpace(universite) ? null : universite.Trim(),
                Sehirler = seciliSehirler,
                Siralama = string.IsNullOrWhiteSpace(siralama) ? IlanSiralamalari.EnYeni : siralama.Trim(),
                AktifKullaniciId = user.GetKullaniciId()
            };

            var sonuc = await ilanServisi.FiltreleSayfaliAsync(
                filtre,
                sayfa ?? 1,
                sayfaBoyutu ?? 12,
                iptal);

            var dto = new SayfaliResponse<IlanOzetDto>(
                sonuc.Ogeler.Select(i => ApiHelpers.MapIlanOzet(i, gorselServisi)).ToList(),
                sonuc.ToplamKayit,
                sonuc.Sayfa,
                sonuc.SayfaBoyutu,
                sonuc.ToplamSayfa);

            return Results.Ok(dto);
        });

        listings.MapGet("/{id:int}", async (
            int id,
            ClaimsPrincipal user,
            IlanServisi ilanServisi,
            WebGorselServisi gorselServisi,
            CancellationToken iptal) =>
        {
            int? aktifKullaniciId = user.GetKullaniciId();
            var ilan = await ilanServisi.DetayGetirAsync(
                id,
                goruntulenmeArtir: true,
                aktifKullaniciId: aktifKullaniciId,
                iptal: iptal);

            if (ilan is null)
                return Results.Problem(detail: "İlan bulunamadı.", statusCode: StatusCodes.Status404NotFound);

            bool gizliDurum = string.Equals(ilan.IlanDurumu, IlanDurumlari.Pasif, StringComparison.OrdinalIgnoreCase)
                || string.Equals(ilan.IlanDurumu, IlanDurumlari.Kaldirildi, StringComparison.OrdinalIgnoreCase);

            if (gizliDurum)
            {
                bool sahibi = aktifKullaniciId == ilan.KullaniciId;
                bool yonetici = string.Equals(user.GetRol(), KullaniciRolleri.Yonetici, StringComparison.OrdinalIgnoreCase);
                if (!sahibi && !yonetici)
                    return Results.Problem(detail: "İlan bulunamadı.", statusCode: StatusCodes.Status404NotFound);
            }

            var fotograflar = ilan.Fotograflar
                .Select(f => new { f.FotoId, Url = gorselServisi.UrlCevir(f.DosyaYolu), f.KapakMi })
                .Where(f => !string.IsNullOrWhiteSpace(f.Url))
                .Select(f => new IlanFotoDto(f.FotoId, f.Url!, f.KapakMi))
                .ToList();

            var dto = new IlanDetayDto(
                ilan.IlanId,
                ilan.KullaniciId,
                ilan.SaticiAdSoyad,
                ilan.SaticiUniversite,
                ilan.SaticiBolum,
                ilan.KategoriId,
                ilan.KategoriAdi,
                ilan.IlanTuru,
                ilan.Baslik,
                ilan.Aciklama,
                ilan.Fiyat,
                ilan.MaksimumButce,
                ilan.UrunDurumu,
                ilan.IlanDurumu,
                ilan.GoruntulenmeSayisi,
                ilan.OlusturmaTarihi,
                ilan.GuncellemeTarihi,
                gorselServisi.UrlCevir(ilan.KapakFotoYolu),
                ilan.FavorideMi,
                fotograflar,
                gorselServisi.UrlCevir(ilan.SaticiProfilFotoYolu),
                !string.IsNullOrWhiteSpace(ilan.Sehir)
                    ? ilan.Sehir
                    : UniversiteDizini.UniversitedenSehirBul(ilan.SaticiUniversite));

            return Results.Ok(dto);
        });

        listings.MapPost("/", async (
            IlanOlusturRequest request,
            ClaimsPrincipal user,
            IlanServisi ilanServisi,
            KullaniciDeposu kullaniciDeposu,
            CancellationToken iptal) =>
        {
            int? kullaniciId = user.GetKullaniciId();
            if (kullaniciId is null)
                return Results.Unauthorized();

            string? nihaiSehir = string.IsNullOrWhiteSpace(request.Sehir) ? null : request.Sehir.Trim();
            if (nihaiSehir is null)
            {
                var kullanici = await kullaniciDeposu.ProfilGetirAsync(kullaniciId.Value, iptal);
                nihaiSehir = UniversiteDizini.UniversitedenSehirBul(kullanici?.Universite);
            }

            var sonuc = await ilanServisi.IlanOlusturAsync(new IlanOlusturIstegi
            {
                KullaniciId = kullaniciId.Value,
                KategoriId = request.KategoriId,
                IlanTuru = request.IlanTuru,
                Baslik = request.Baslik,
                Aciklama = request.Aciklama,
                Fiyat = request.Fiyat,
                MaksimumButce = request.MaksimumButce,
                UrunDurumu = request.UrunDurumu,
                FotoYolu = request.FotoUrl,
                Sehir = nihaiSehir
            }, iptal);

            if (!sonuc.Basarili)
                return Results.Problem(detail: sonuc.Mesaj, statusCode: StatusCodes.Status400BadRequest);

            return Results.Created(
                $"/api/v1/listings/{sonuc.Veri}",
                new IlanOlusturResponse(sonuc.Veri, sonuc.Mesaj));
        }).RequireAuthorization();

        listings.MapPut("/{id:int}", async (
            int id,
            IlanGuncelleRequest request,
            ClaimsPrincipal user,
            IlanServisi ilanServisi,
            CancellationToken iptal) =>
        {
            int? kullaniciId = user.GetKullaniciId();
            if (kullaniciId is null)
                return Results.Unauthorized();

            var sonuc = await ilanServisi.IlanGuncelleAsync(new IlanGuncelleIstegi
            {
                IlanId = id,
                IslemYapanId = kullaniciId.Value,
                KategoriId = request.KategoriId,
                Baslik = request.Baslik,
                Aciklama = request.Aciklama,
                Fiyat = request.Fiyat,
                MaksimumButce = request.MaksimumButce,
                UrunDurumu = request.UrunDurumu,
                IlanDurumu = request.IlanDurumu,
                FotoYolu = request.FotoUrl,
                FotografiKaldir = request.FotografiKaldir,
                YoneticiMi = string.Equals(user.GetRol(), KullaniciRolleri.Yonetici, StringComparison.OrdinalIgnoreCase),
                Sehir = string.IsNullOrWhiteSpace(request.Sehir) ? null : request.Sehir.Trim()
            }, iptal);

            if (!sonuc.Basarili)
                return Results.Problem(detail: sonuc.Mesaj, statusCode: ApiHelpers.HatadanStatusKodu(sonuc.Mesaj));

            return Results.Ok(new MesajResponse(sonuc.Mesaj));
        }).RequireAuthorization();

        listings.MapDelete("/{id:int}", async (
            int id,
            ClaimsPrincipal user,
            IlanServisi ilanServisi,
            CancellationToken iptal) =>
        {
            int? kullaniciId = user.GetKullaniciId();
            if (kullaniciId is null)
                return Results.Unauthorized();

            var sonuc = await ilanServisi.IlanSilAsync(id, kullaniciId.Value, user.GetRol(), iptal);
            if (!sonuc.Basarili)
                return Results.Problem(detail: sonuc.Mesaj, statusCode: ApiHelpers.HatadanStatusKodu(sonuc.Mesaj));

            return Results.Ok(new MesajResponse(sonuc.Mesaj));
        }).RequireAuthorization();

        var favorites = apiV1.MapGroup("/favorites").RequireAuthorization();

        favorites.MapGet("/", async (
            ClaimsPrincipal user,
            SiparisVeMesajServisi sosyalServisi,
            WebGorselServisi gorselServisi,
            CancellationToken iptal) =>
        {
            int? kullaniciId = user.GetKullaniciId();
            if (kullaniciId is null)
                return Results.Unauthorized();

            var liste = await sosyalServisi.FavorileriListeleAsync(kullaniciId.Value, iptal);
            var dto = liste.Select(i => ApiHelpers.MapIlanOzet(i, gorselServisi)).ToList();
            return Results.Ok(dto);
        });

        favorites.MapPost("/{ilanId:int}/toggle", async (
            int ilanId,
            ClaimsPrincipal user,
            SiparisVeMesajServisi sosyalServisi,
            CancellationToken iptal) =>
        {
            int? kullaniciId = user.GetKullaniciId();
            if (kullaniciId is null)
                return Results.Unauthorized();

            try
            {
                bool favorideMi = await sosyalServisi.FavoriEkleCikarAsync(kullaniciId.Value, ilanId, iptal);
                return Results.Ok(new FavoriToggleResponse(favorideMi));
            }
            catch (Microsoft.Data.SqlClient.SqlException ex)
            {
                return Results.Problem(
                    detail: HataGunlugu.VeritabaniMesaji(ex),
                    statusCode: StatusCodes.Status400BadRequest);
            }
        });
    }
}

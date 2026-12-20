using System.Security.Claims;
using MakuPazar.Api.Contracts;
using MakuPazar.Api.Services;
using MakuPazar.Core.DataAccess;
using MakuPazar.Core.Models;
using MakuPazar.Core.Services;
using Microsoft.Extensions.Caching.Memory;

namespace MakuPazar.Api.Endpoints;

public static class MarketplaceEndpoints
{
    public static void MapMarketplaceEndpoints(this RouteGroupBuilder apiV1)
    {
        // ------------------------------------------------------------ Profilim
        var profile = apiV1.MapGroup("/profile").RequireAuthorization();

        profile.MapPut("/", async (
            ProfilGuncelleRequest req,
            ClaimsPrincipal user,
            KullaniciDeposu kullaniciDeposu,
            KullaniciServisi kullaniciServisi,
            IGorselDeposu gorselDeposu,
            WebGorselServisi webGorselServisi,
            CancellationToken iptal) =>
        {
            int? kullaniciId = user.GetKullaniciId();
            if (kullaniciId is null)
                return Results.Unauthorized();

            string? temizFoto = string.IsNullOrWhiteSpace(req.ProfilFotoUrl)
                ? null
                : gorselDeposu.Kaydet(req.ProfilFotoUrl);

            string rol = user.GetRol();
            bool yoneticiMi = string.Equals(rol, KullaniciRolleri.Yonetici, StringComparison.OrdinalIgnoreCase);

            ProfilGuncellemeIstegi istek;
            if (yoneticiMi)
            {
                istek = new ProfilGuncellemeIstegi
                {
                    KullaniciId = kullaniciId.Value,
                    AdSoyad = req.AdSoyad,
                    OgrenciNo = req.OgrenciNo,
                    Universite = req.Universite,
                    Bolum = req.Bolum,
                    ProfilFotoYolu = temizFoto
                };
            }
            else
            {
                var mevcut = await kullaniciDeposu.ProfilGetirAsync(kullaniciId.Value, iptal);
                if (mevcut is null)
                    return Results.Unauthorized();

                // Seviye 1 koruma: Öğrenciler kayıt sonrası kimlik ve okul bilgilerini değiştiremez, yalnızca fotoğraf güncelleyebilir.
                istek = new ProfilGuncellemeIstegi
                {
                    KullaniciId = kullaniciId.Value,
                    AdSoyad = mevcut.AdSoyad,
                    OgrenciNo = mevcut.OgrenciNo,
                    Universite = mevcut.Universite,
                    Bolum = mevcut.Bolum,
                    ProfilFotoYolu = temizFoto
                };
            }

            var sonuc = await kullaniciServisi.ProfilGuncelleAsync(
                kullaniciId.Value,
                rol,
                istek,
                iptal);

            if (!sonuc.Basarili || sonuc.Veri is null)
            {
                return Results.Problem(
                    detail: sonuc.Mesaj,
                    statusCode: ApiHelpers.HatadanStatusKodu(sonuc.Mesaj));
            }

            return Results.Ok(ApiHelpers.MapMe(sonuc.Veri, webGorselServisi));
        });

        profile.MapGet("/listings", async (
            string? durumGrubu,
            ClaimsPrincipal user,
            IlanServisi ilanServisi,
            WebGorselServisi gorselServisi,
            CancellationToken iptal) =>
        {
            int? kullaniciId = user.GetKullaniciId();
            if (kullaniciId is null)
                return Results.Unauthorized();

            string grup = durumGrubu is "Aktif" or "Gecmis" or "Tumu" ? durumGrubu : "Tumu";
            var liste = await ilanServisi.KullaniciIlanlariniListeleAsync(kullaniciId.Value, grup, iptal);
            return Results.Ok(liste.Select(i => ApiHelpers.MapIlanOzet(i, gorselServisi)).ToList());
        });

        profile.MapGet("/summary", async (
            ClaimsPrincipal user,
            RaporVeYonetimServisi raporServisi,
            WebGorselServisi gorselServisi,
            CancellationToken iptal) =>
        {
            int? kullaniciId = user.GetKullaniciId();
            if (kullaniciId is null)
                return Results.Unauthorized();

            var ozet = await raporServisi.SaticiProfilOzetiGetirAsync(kullaniciId.Value, iptal);
            if (ozet is null)
                return Results.Problem(detail: "Profil özeti bulunamadı.", statusCode: StatusCodes.Status404NotFound);

            return Results.Ok(MapSaticiOzet(ozet, gorselServisi));
        });

        // ----------------------------------------------- Satıcı Sıralaması & Profiller
        apiV1.MapGet("/leaderboard", async (
            string? sehir,
            string? universite,
            RaporVeYonetimServisi raporServisi,
            WebGorselServisi gorselServisi,
            CancellationToken iptal) =>
        {
            var liste = await raporServisi.EnCokSatanOgrencileriGetirAsync(iptal);
            var trCompare = System.Globalization.CultureInfo.GetCultureInfo("tr-TR").CompareInfo;

            var dto = liste
                .Select(s => new SaticiSiralamasiDto(
                    s.KullaniciId,
                    s.AdSoyad,
                    s.Universite,
                    UniversiteDizini.UniversitedenSehirBul(s.Universite),
                    s.Bolum,
                    gorselServisi.UrlCevir(s.ProfilFotoYolu),
                    s.ToplamSatisSayisi,
                    s.ToplamSatisCirosu,
                    s.OrtalamaPuan,
                    s.DegerlendirmeSayisi))
                .Where(s =>
                {
                    if (!string.IsNullOrWhiteSpace(sehir))
                    {
                        if (string.IsNullOrWhiteSpace(s.Sehir)) return false;
                        if (trCompare.Compare(s.Sehir.Trim(), sehir.Trim(), System.Globalization.CompareOptions.IgnoreCase) != 0)
                            return false;
                    }
                    if (!string.IsNullOrWhiteSpace(universite))
                    {
                        if (trCompare.Compare(s.Universite.Trim(), universite.Trim(), System.Globalization.CompareOptions.IgnoreCase) != 0)
                            return false;
                    }
                    return true;
                })
                .ToList();

            return Results.Ok(dto);
        });

        var sellers = apiV1.MapGroup("/sellers");

        sellers.MapGet("/{id:int}", async (
            int id,
            RaporVeYonetimServisi raporServisi,
            WebGorselServisi gorselServisi,
            CancellationToken iptal) =>
        {
            var ozet = await raporServisi.SaticiProfilOzetiGetirAsync(id, iptal);
            if (ozet is null)
                return Results.Problem(detail: "Satıcı bulunamadı.", statusCode: StatusCodes.Status404NotFound);

            return Results.Ok(MapSaticiOzet(ozet, gorselServisi));
        });

        sellers.MapGet("/{id:int}/listings", async (
            int id,
            IlanServisi ilanServisi,
            WebGorselServisi gorselServisi,
            CancellationToken iptal) =>
        {
            var liste = await ilanServisi.KullaniciIlanlariniListeleAsync(id, "Aktif", iptal);
            return Results.Ok(liste.Select(i => ApiHelpers.MapIlanOzet(i, gorselServisi)).ToList());
        });

        sellers.MapGet("/{id:int}/reviews", async (
            int id,
            SiparisVeMesajServisi sosyalServisi,
            WebGorselServisi gorselServisi,
            CancellationToken iptal) =>
        {
            var liste = await sosyalServisi.KullaniciDegerlendirmeleriniGetirAsync(id, iptal);
            var dto = liste.Select(d => new DegerlendirmeDto(
                d.DegerlendirmeId,
                d.SiparisId,
                d.DegerlendirenId,
                d.DegerlendirenAdSoyad,
                d.Puan,
                d.Yorum,
                d.OlusturmaTarihi,
                d.IlanId,
                d.IlanBaslik,
                d.IlanTutar,
                gorselServisi.UrlCevir(d.IlanKapakFotoYolu))).ToList();
            return Results.Ok(dto);
        });

        // ----------------------------------------------- Teklifler ve Eşleşmeler
        var offers = apiV1.MapGroup("/offers").RequireAuthorization();

        offers.MapGet("/", async (
            ClaimsPrincipal user,
            TeklifVeEslesmeServisi teklifServisi,
            CancellationToken iptal) =>
        {
            int? kullaniciId = user.GetKullaniciId();
            if (kullaniciId is null)
                return Results.Unauthorized();

            var liste = await teklifServisi.KullaniciTeklifleriniGetirAsync(kullaniciId.Value, iptal);
            var dto = liste.Select(t => new TeklifDto(
                t.TeklifId,
                t.IlanId,
                t.IlanBaslik,
                t.IlanSahibiId,
                t.IlanSahibiAdSoyad,
                t.TeklifVerenId,
                t.TeklifVerenAdSoyad,
                t.SunulanIlanId,
                t.SunulanIlanBaslik,
                t.TeklifTutari,
                t.Aciklama,
                t.Durum,
                t.OlusturmaTarihi,
                t.YanitTarihi,
                t.SonTeklifVerenId,
                t.SonTeklifVerenAdSoyad,
                t.TeslimNoktasi,
                t.KarsiTeklifSayisi,
                t.OlusturulanSiparisId)).ToList();
            return Results.Ok(dto);
        });

        offers.MapPost("/", async (
            TeklifGonderRequest req,
            ClaimsPrincipal user,
            TeklifVeEslesmeServisi teklifServisi,
            CancellationToken iptal) =>
        {
            int? kullaniciId = user.GetKullaniciId();
            if (kullaniciId is null)
                return Results.Unauthorized();

            var sonuc = await teklifServisi.TeklifGonderAsync(new TeklifGonderIstegi
            {
                IlanId = req.IlanId,
                TeklifVerenId = kullaniciId.Value,
                SunulanIlanId = req.SunulanIlanId,
                TeklifTutari = req.TeklifTutari,
                Aciklama = req.Aciklama,
                TeslimNoktasi = req.TeslimNoktasi
            }, iptal);

            if (!sonuc.Basarili)
                return Results.Problem(detail: sonuc.Mesaj, statusCode: StatusCodes.Status400BadRequest);

            return Results.Created("/api/v1/offers", new TeklifOlusturResponse(sonuc.Veri, sonuc.Mesaj));
        });

        offers.MapPost("/{id:int}/respond", async (
            int id,
            TeklifYanitlaRequest req,
            ClaimsPrincipal user,
            TeklifVeEslesmeServisi teklifServisi,
            CancellationToken iptal) =>
        {
            int? kullaniciId = user.GetKullaniciId();
            if (kullaniciId is null)
                return Results.Unauthorized();

            var sonuc = await teklifServisi.TeklifYanitlaAsync(id, kullaniciId.Value, req.KabulEt, iptal);
            if (!sonuc.Basarili)
            {
                return Results.Problem(
                    detail: sonuc.Mesaj,
                    statusCode: ApiHelpers.HatadanStatusKodu(sonuc.Mesaj));
            }

            return Results.Ok(new MesajResponse(sonuc.Mesaj));
        });

        offers.MapPost("/{id:int}/counter", async (
            int id,
            KarsiTeklifRequest req,
            ClaimsPrincipal user,
            TeklifVeEslesmeServisi teklifServisi,
            CancellationToken iptal) =>
        {
            int? kullaniciId = user.GetKullaniciId();
            if (kullaniciId is null)
                return Results.Unauthorized();

            var sonuc = await teklifServisi.TeklifKarsiTeklifGonderAsync(
                id,
                kullaniciId.Value,
                req.YeniTutar,
                req.Aciklama,
                iptal);

            if (!sonuc.Basarili)
            {
                return Results.Problem(
                    detail: sonuc.Mesaj,
                    statusCode: ApiHelpers.HatadanStatusKodu(sonuc.Mesaj));
            }

            return Results.Ok(new MesajResponse(sonuc.Mesaj));
        });

        apiV1.MapGet("/matches", async (
            ClaimsPrincipal user,
            TeklifVeEslesmeServisi teklifServisi,
            CancellationToken iptal) =>
        {
            int? kullaniciId = user.GetKullaniciId();
            if (kullaniciId is null)
                return Results.Unauthorized();

            var liste = await teklifServisi.EslesmeleriBulAsync(kullaniciId.Value, iptal);
            var dto = liste.Select(e => new IlanEslesmeDto(
                e.IhtiyacIlanId,
                e.IhtiyacBaslik,
                e.MaksimumButce,
                e.ArayanKullaniciId,
                e.ArayanAdSoyad,
                e.SatisIlanId,
                e.SatisBaslik,
                e.SatisFiyat,
                e.SaticiKullaniciId,
                e.SaticiAdSoyad,
                e.KategoriAdi)).ToList();
            return Results.Ok(dto);
        }).RequireAuthorization();

        // ----------------------------------------------- Siparişler ve Puanlama
        var orders = apiV1.MapGroup("/orders").RequireAuthorization();

        orders.MapGet("/", async (
            ClaimsPrincipal user,
            SiparisVeMesajServisi sosyalServisi,
            CancellationToken iptal) =>
        {
            int? kullaniciId = user.GetKullaniciId();
            if (kullaniciId is null)
                return Results.Unauthorized();

            var liste = await sosyalServisi.KullaniciSiparisleriniGetirAsync(kullaniciId.Value, iptal);
            var dto = liste.Select(s => new SiparisDto(
                s.SiparisId,
                s.IlanId,
                s.IlanBaslik,
                s.AliciId,
                s.AliciAdSoyad,
                s.SaticiId,
                s.SaticiAdSoyad,
                s.AnlasilanTutar,
                s.TeslimNoktasi,
                s.Durum,
                s.OlusturmaTarihi,
                s.TamamlanmaTarihi,
                s.DegerlendirildiMi,
                s.AliciOnayladiMi,
                s.SaticiOnayladiMi,
                s.OtomatikOnaylandiMi,
                s.AliciOnayTarihi,
                s.SaticiOnayTarihi,
                s.OnaySonTarihi)).ToList();
            return Results.Ok(dto);
        });

        orders.MapPost("/", async (
            SiparisOlusturRequest req,
            ClaimsPrincipal user,
            SiparisVeMesajServisi sosyalServisi,
            CancellationToken iptal) =>
        {
            int? kullaniciId = user.GetKullaniciId();
            if (kullaniciId is null)
                return Results.Unauthorized();

            var sonuc = await sosyalServisi.SiparisOlusturAsync(
                req.IlanId,
                kullaniciId.Value,
                req.TeslimNoktasi ?? string.Empty,
                anlasilanTutar: null,
                iptal);

            if (!sonuc.Basarili)
                return Results.Problem(detail: sonuc.Mesaj, statusCode: StatusCodes.Status400BadRequest);

            return Results.Created("/api/v1/orders", new SiparisOlusturResponse(sonuc.Veri, sonuc.Mesaj));
        });

        orders.MapPost("/{id:int}/approve", async (
            int id,
            ClaimsPrincipal user,
            SiparisVeMesajServisi sosyalServisi,
            CancellationToken iptal) =>
        {
            int? kullaniciId = user.GetKullaniciId();
            if (kullaniciId is null)
                return Results.Unauthorized();

            var sonuc = await sosyalServisi.SiparisOnaylaAsync(id, kullaniciId.Value, iptal);
            if (!sonuc.Basarili)
            {
                return Results.Problem(
                    detail: sonuc.Mesaj,
                    statusCode: ApiHelpers.HatadanStatusKodu(sonuc.Mesaj));
            }

            return Results.Ok(new MesajResponse(sonuc.Mesaj));
        });

        orders.MapPost("/{id:int}/status", async (
            int id,
            SiparisDurumRequest req,
            ClaimsPrincipal user,
            SiparisVeMesajServisi sosyalServisi,
            CancellationToken iptal) =>
        {
            int? kullaniciId = user.GetKullaniciId();
            if (kullaniciId is null)
                return Results.Unauthorized();

            if (req.YeniDurum is not (SiparisDurumlari.Tamamlandi or SiparisDurumlari.IptalEdildi))
            {
                return Results.Problem(
                    detail: "Yalnızca Tamamlandi veya IptalEdildi durumuna geçilebilir.",
                    statusCode: StatusCodes.Status400BadRequest);
            }

            var sonuc = await sosyalServisi.SiparisDurumGuncelleAsync(id, kullaniciId.Value, req.YeniDurum, iptal);
            if (!sonuc.Basarili)
            {
                return Results.Problem(
                    detail: sonuc.Mesaj,
                    statusCode: ApiHelpers.HatadanStatusKodu(sonuc.Mesaj));
            }

            return Results.Ok(new MesajResponse(sonuc.Mesaj));
        });

        orders.MapPost("/{id:int}/review", async (
            int id,
            DegerlendirmeEkleRequest req,
            ClaimsPrincipal user,
            SiparisVeMesajServisi sosyalServisi,
            CancellationToken iptal) =>
        {
            int? kullaniciId = user.GetKullaniciId();
            if (kullaniciId is null)
                return Results.Unauthorized();

            var sonuc = await sosyalServisi.DegerlendirmeEkleAsync(
                id,
                kullaniciId.Value,
                req.Puan,
                req.Yorum,
                iptal);

            if (!sonuc.Basarili)
                return Results.Problem(detail: sonuc.Mesaj, statusCode: StatusCodes.Status400BadRequest);

            return Results.Ok(new MesajResponse(sonuc.Mesaj));
        });

        // ----------------------------------------------- Mesajlar ve Bildirimler
        var messages = apiV1.MapGroup("/messages").RequireAuthorization();

        messages.MapGet("/conversations", async (
            ClaimsPrincipal user,
            SiparisVeMesajServisi sosyalServisi,
            WebGorselServisi gorselServisi,
            CancellationToken iptal) =>
        {
            int? kullaniciId = user.GetKullaniciId();
            if (kullaniciId is null)
                return Results.Unauthorized();

            var liste = await sosyalServisi.SohbetKisileriniGetirAsync(kullaniciId.Value, iptal);
            var dto = liste.Select(k => new SohbetKisisiDto(
                k.KarsiTarafId,
                k.KarsiTarafAdSoyad,
                k.KarsiTarafBolum,
                gorselServisi.UrlCevir(k.KarsiTarafProfilFotoYolu),
                k.SonMesajTarihi,
                k.OkunmamisSayisi,
                k.SonMesajIcerik)).ToList();
            return Results.Ok(dto);
        });

        messages.MapGet("/{otherUserId:int}", async (
            int otherUserId,
            ClaimsPrincipal user,
            SiparisVeMesajServisi sosyalServisi,
            CancellationToken iptal) =>
        {
            int? kullaniciId = user.GetKullaniciId();
            if (kullaniciId is null)
                return Results.Unauthorized();

            var liste = await sosyalServisi.MesajGecmisiniGetirAsync(kullaniciId.Value, otherUserId, iptal);
            var dto = liste.Select(m => new MesajDto(
                m.MesajId,
                m.GonderenId,
                m.GonderenAdSoyad,
                m.AliciId,
                m.AliciAdSoyad,
                m.IlanId,
                m.IlanBaslik,
                m.Icerik,
                m.OkunduMu,
                m.GonderimTarihi)).ToList();
            return Results.Ok(dto);
        });

        messages.MapPost("/", async (
            MesajGonderRequest req,
            ClaimsPrincipal user,
            SiparisVeMesajServisi sosyalServisi,
            CancellationToken iptal) =>
        {
            int? kullaniciId = user.GetKullaniciId();
            if (kullaniciId is null)
                return Results.Unauthorized();

            var sonuc = await sosyalServisi.MesajGonderAsync(
                kullaniciId.Value,
                req.AliciId,
                req.IlanId,
                req.Icerik,
                iptal);

            if (!sonuc.Basarili)
                return Results.Problem(detail: sonuc.Mesaj, statusCode: StatusCodes.Status400BadRequest);

            return Results.Created("/api/v1/messages", new MesajOlusturResponse(sonuc.Veri, sonuc.Mesaj));
        });

        messages.MapDelete("/{mesajId:int}", async (
            int mesajId,
            ClaimsPrincipal user,
            SiparisVeMesajServisi sosyalServisi,
            CancellationToken iptal) =>
        {
            int? kullaniciId = user.GetKullaniciId();
            if (kullaniciId is null)
                return Results.Unauthorized();

            var sonuc = await sosyalServisi.MesajSilAsync(mesajId, kullaniciId.Value, iptal);
            if (!sonuc.Basarili)
            {
                return Results.Problem(
                    detail: sonuc.Mesaj,
                    statusCode: ApiHelpers.HatadanStatusKodu(sonuc.Mesaj));
            }

            return Results.Ok(new MesajResponse(sonuc.Mesaj));
        });

        messages.MapDelete("/conversations/{otherUserId:int}", async (
            int otherUserId,
            ClaimsPrincipal user,
            SiparisVeMesajServisi sosyalServisi,
            CancellationToken iptal) =>
        {
            int? kullaniciId = user.GetKullaniciId();
            if (kullaniciId is null)
                return Results.Unauthorized();

            var sonuc = await sosyalServisi.SohbetSilAsync(kullaniciId.Value, otherUserId, iptal);
            if (!sonuc.Basarili)
            {
                return Results.Problem(
                    detail: sonuc.Mesaj,
                    statusCode: ApiHelpers.HatadanStatusKodu(sonuc.Mesaj));
            }

            return Results.Ok(new MesajResponse(sonuc.Mesaj));
        });

        var notifications = apiV1.MapGroup("/notifications").RequireAuthorization();

        notifications.MapGet("/", async (
            ClaimsPrincipal user,
            SiparisVeMesajServisi sosyalServisi,
            CancellationToken iptal) =>
        {
            int? kullaniciId = user.GetKullaniciId();
            if (kullaniciId is null)
                return Results.Unauthorized();

            var liste = await sosyalServisi.BildirimleriGetirAsync(kullaniciId.Value, iptal);
            var dto = liste.Select(b => new BildirimDto(
                b.BildirimId,
                b.Baslik,
                b.Mesaj,
                b.BildirimTuru,
                b.OkunduMu,
                b.OlusturmaTarihi)).ToList();
            return Results.Ok(dto);
        });

        notifications.MapPost("/read", async (
            int? id,
            ClaimsPrincipal user,
            SiparisVeMesajServisi sosyalServisi,
            CancellationToken iptal) =>
        {
            int? kullaniciId = user.GetKullaniciId();
            if (kullaniciId is null)
                return Results.Unauthorized();

            await sosyalServisi.BildirimleriOkunduYapAsync(kullaniciId.Value, id, iptal);
            return Results.Ok(new MesajResponse("Bildirimler okundu olarak işaretlendi."));
        });

        // ----------------------------------------------- Yönetici Paneli
        var admin = apiV1.MapGroup("/admin")
            .RequireAuthorization(p => p.RequireRole(KullaniciRolleri.Yonetici));

        admin.MapGet("/stats", async (
            RaporVeYonetimServisi raporServisi,
            CancellationToken iptal) =>
        {
            var s = await raporServisi.GenelIstatistikleriGetirAsync(iptal);
            return Results.Ok(new YoneticiGenelIstatistigiDto(
                s.ToplamKullanici,
                s.AktifIlanSayisi,
                s.SatilanIlanSayisi,
                s.TamamlananSiparisSayisi,
                s.ToplamIslemHacmi,
                s.OrtalamaSatisFiyati,
                s.EnYuksekSatisFiyati,
                s.EnDusukSatisFiyati));
        });

        admin.MapGet("/categories/stats", async (
            RaporVeYonetimServisi raporServisi,
            CancellationToken iptal) =>
        {
            var liste = await raporServisi.KategoriBazliIstatistikleriGetirAsync(sadeceIlaniOlanlar: false, iptal);
            var dto = liste.Select(k => new KategoriIstatistigiDto(
                k.KategoriId,
                k.KategoriAdi,
                k.ToplamIlanSayisi,
                k.AktifSatisSayisi,
                k.AktifIhtiyacSayisi,
                k.OrtalamaSatisFiyati,
                k.EnDusukSatisFiyati,
                k.EnYuksekSatisFiyati)).ToList();
            return Results.Ok(dto);
        });

        admin.MapPost("/categories", async (
            KategoriEkleRequest req,
            ClaimsPrincipal user,
            RaporVeYonetimServisi raporServisi,
            IMemoryCache cache,
            CancellationToken iptal) =>
        {
            var sonuc = await raporServisi.KategoriEkleAsync(
                user.GetRol(),
                req.KategoriAdi,
                req.Aciklama,
                iptal);

            if (!sonuc.Basarili)
            {
                return Results.Problem(
                    detail: sonuc.Mesaj,
                    statusCode: ApiHelpers.HatadanStatusKodu(sonuc.Mesaj));
            }

            cache.Remove("cache:categories:active");
            return Results.Created("/api/v1/categories", new KategoriOlusturResponse(sonuc.Veri, sonuc.Mesaj));
        });

        admin.MapGet("/listings", async (
            RaporVeYonetimServisi raporServisi,
            CancellationToken iptal) =>
        {
            var liste = await raporServisi.TumIlanlariGetirAsync(iptal);
            var dto = liste.Select(i => new YoneticiIlanOzetiDto(
                i.IlanId,
                i.Baslik,
                i.IlanTuru,
                i.IlanDurumu,
                i.Tutar,
                i.GoruntulenmeSayisi,
                i.KategoriAdi,
                i.SaticiAdSoyad,
                i.SaticiOgrenciNo,
                i.OlusturmaTarihi)).ToList();
            return Results.Ok(dto);
        });

        admin.MapPost("/listings/{id:int}/status", async (
            int id,
            IlanDurumRequest req,
            ClaimsPrincipal user,
            RaporVeYonetimServisi raporServisi,
            CancellationToken iptal) =>
        {
            var sonuc = await raporServisi.IlanDurumGuncelleAsync(user.GetRol(), id, req.IlanDurumu, iptal);
            if (!sonuc.Basarili)
            {
                return Results.Problem(
                    detail: sonuc.Mesaj,
                    statusCode: ApiHelpers.HatadanStatusKodu(sonuc.Mesaj));
            }

            return Results.Ok(new MesajResponse(sonuc.Mesaj));
        });

        admin.MapGet("/users", async (
            RaporVeYonetimServisi raporServisi,
            WebGorselServisi gorselServisi,
            CancellationToken iptal) =>
        {
            var liste = await raporServisi.TumKullanicilariGetirAsync(iptal);
            var dto = liste.Select(u => new YoneticiKullaniciDto(
                u.KullaniciId,
                u.OgrenciNo,
                u.AdSoyad,
                u.Eposta,
                u.Universite,
                u.Bolum,
                u.Rol,
                gorselServisi.UrlCevir(u.ProfilFotoYolu),
                u.AktifMi,
                u.EpostaDogrulandiMi,
                u.KayitTarihi,
                u.KilitBitisTarihiUtc,
                u.IlanSayisi)).ToList();
            return Results.Ok(dto);
        });

        admin.MapPut("/users/{id:int}", async (
            int id,
            YoneticiKullaniciGuncelleRequest req,
            ClaimsPrincipal user,
            KullaniciDeposu kullaniciDeposu,
            KullaniciServisi kullaniciServisi,
            CancellationToken iptal) =>
        {
            int? adminId = user.GetKullaniciId();
            if (adminId is null)
                return Results.Unauthorized();

            var mevcut = await kullaniciDeposu.ProfilGetirAsync(id, iptal);
            if (mevcut is null)
                return Results.Problem(detail: "Kullanıcı bulunamadı.", statusCode: StatusCodes.Status404NotFound);

            var sonuc = await kullaniciServisi.ProfilGuncelleAsync(
                adminId.Value,
                user.GetRol(),
                new ProfilGuncellemeIstegi
                {
                    KullaniciId = id,
                    AdSoyad = req.AdSoyad,
                    OgrenciNo = req.OgrenciNo,
                    Universite = req.Universite,
                    Bolum = req.Bolum,
                    ProfilFotoYolu = mevcut.ProfilFotoYolu
                },
                iptal);

            if (!sonuc.Basarili)
            {
                return Results.Problem(
                    detail: sonuc.Mesaj,
                    statusCode: ApiHelpers.HatadanStatusKodu(sonuc.Mesaj));
            }

            return Results.Ok(new MesajResponse("Kullanıcı bilgileri güncellendi."));
        });

        admin.MapPost("/users/{id:int}/status", async (
            int id,
            KullaniciDurumRequest req,
            ClaimsPrincipal user,
            RaporVeYonetimServisi raporServisi,
            GuvenlikDeposu guvenlikDeposu,
            CancellationToken iptal) =>
        {
            int? adminId = user.GetKullaniciId();
            if (adminId is null)
                return Results.Unauthorized();

            var sonuc = await raporServisi.KullaniciDurumGuncelleAsync(
                adminId.Value,
                user.GetRol(),
                id,
                req.AktifMi,
                iptal);

            if (!sonuc.Basarili)
            {
                return Results.Problem(
                    detail: sonuc.Mesaj,
                    statusCode: ApiHelpers.HatadanStatusKodu(sonuc.Mesaj));
            }

            if (!req.AktifMi)
            {
                await guvenlikDeposu.TumRefreshTokenleriIptalEtAsync(id, iptal);
            }

            return Results.Ok(new MesajResponse(sonuc.Mesaj));
        });

        admin.MapPost("/users/{id:int}/role", async (
            int id,
            KullaniciRolRequest req,
            ClaimsPrincipal user,
            RaporVeYonetimServisi raporServisi,
            CancellationToken iptal) =>
        {
            int? adminId = user.GetKullaniciId();
            if (adminId is null)
                return Results.Unauthorized();

            var sonuc = await raporServisi.KullaniciRolGuncelleAsync(
                adminId.Value,
                user.GetRol(),
                id,
                req.Rol,
                iptal);

            if (!sonuc.Basarili)
            {
                return Results.Problem(
                    detail: sonuc.Mesaj,
                    statusCode: ApiHelpers.HatadanStatusKodu(sonuc.Mesaj));
            }

            return Results.Ok(new MesajResponse(sonuc.Mesaj));
        });

        admin.MapPost("/users/{id:int}/verify-email", async (
            int id,
            KullaniciEpostaOnayRequest req,
            ClaimsPrincipal user,
            RaporVeYonetimServisi raporServisi,
            CancellationToken iptal) =>
        {
            var sonuc = await raporServisi.KullaniciEpostaOnaylaAsync(
                user.GetRol(),
                id,
                req.EpostaDogrulandiMi,
                iptal);

            if (!sonuc.Basarili)
            {
                return Results.Problem(
                    detail: sonuc.Mesaj,
                    statusCode: ApiHelpers.HatadanStatusKodu(sonuc.Mesaj));
            }

            return Results.Ok(new MesajResponse(sonuc.Mesaj));
        });
    }

    private static SaticiProfilOzetiDto MapSaticiOzet(SaticiProfilOzeti o, WebGorselServisi gorsel) => new(
        o.KullaniciId,
        o.AdSoyad,
        o.Universite,
        o.Bolum,
        gorsel.UrlCevir(o.ProfilFotoYolu),
        o.KayitTarihi,
        o.TamamlananSatisSayisi,
        o.OrtalamaPuan,
        o.DegerlendirmeSayisi);
}

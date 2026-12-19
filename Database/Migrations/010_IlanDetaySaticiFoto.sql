SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO

-- İlan detayı sorgusuna satıcı üniversitesi ve profil fotoğrafı yolunu ekle
CREATE OR ALTER PROCEDURE dbo.sp_IlanDetayGetir
    @IlanId            INT,
    @GoruntulenmeArtir BIT = 1,
    @AktifKullaniciId  INT = NULL
AS
BEGIN
    SET NOCOUNT ON;

    IF @GoruntulenmeArtir = 1
    BEGIN
        UPDATE dbo.Ilanlar
        SET GoruntulenmeSayisi = GoruntulenmeSayisi + 1
        WHERE IlanId = @IlanId;
    END

    SELECT
        i.IlanId,
        i.KullaniciId,
        u.AdSoyad        AS SaticiAdSoyad,
        u.OgrenciNo      AS SaticiOgrenciNo,
        u.Universite     AS SaticiUniversite,
        u.Bolum          AS SaticiBolum,
        u.ProfilFotoYolu AS SaticiProfilFotoYolu,
        i.KategoriId,
        k.KategoriAdi,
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
        f.DosyaYolu      AS KapakFotoYolu,
        CAST(CASE WHEN fav.FavoriId IS NOT NULL THEN 1 ELSE 0 END AS BIT) AS FavorideMi
    FROM dbo.Ilanlar i
    INNER JOIN dbo.Kullanicilar u ON u.KullaniciId = i.KullaniciId
    INNER JOIN dbo.Kategoriler k  ON k.KategoriId  = i.KategoriId
    OUTER APPLY
    (
        SELECT TOP 1 DosyaYolu
        FROM dbo.IlanFotograflari
        WHERE IlanId = i.IlanId
        ORDER BY KapakMi DESC, FotoId ASC
    ) f
    LEFT JOIN dbo.Favoriler fav
        ON fav.IlanId = i.IlanId
       AND fav.KullaniciId = @AktifKullaniciId
    WHERE i.IlanId = @IlanId;

    SELECT FotoId, IlanId, DosyaYolu, KapakMi, YuklenmeTarihi
    FROM dbo.IlanFotograflari
    WHERE IlanId = @IlanId
    ORDER BY KapakMi DESC, FotoId ASC;
END
GO

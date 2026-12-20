SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO

-- ============================================================================
-- 014_CokluKategoriFiltre.sql
-- sp_IlanlariFiltreleSayfali prosedürüne geriye dönük uyumlu @KategoriIdler
-- (virgülle ayrılmış çoklu kategori ID) desteği ekler.
-- ============================================================================

CREATE OR ALTER PROCEDURE dbo.sp_IlanlariFiltreleSayfali
    @AramaMetni       NVARCHAR(150) = NULL,
    @KategoriId       INT = NULL,
    @IlanTuru         NVARCHAR(20) = NULL,
    @UrunDurumu       NVARCHAR(20) = NULL,
    @MinFiyat         DECIMAL(12, 2) = NULL,
    @MaxFiyat         DECIMAL(12, 2) = NULL,
    @Siralama         NVARCHAR(30) = N'EnYeni',
    @AktifKullaniciId INT = NULL,
    @Sayfa            INT = 1,
    @SayfaBoyutu      INT = 20,
    @Universite       NVARCHAR(150) = NULL,
    @Sehirler         NVARCHAR(1000) = NULL,
    @KategoriIdler    NVARCHAR(500) = NULL
AS
BEGIN
    SET NOCOUNT ON;

    SET @Sayfa = CASE WHEN @Sayfa < 1 THEN 1 ELSE @Sayfa END;
    SET @SayfaBoyutu = CASE
        WHEN @SayfaBoyutu < 1 THEN 20
        WHEN @SayfaBoyutu > 50 THEN 50
        ELSE @SayfaBoyutu
    END;

    DECLARE @SadeceAktifSatis BIT = CASE WHEN @Siralama IN (N'EnPahali', N'EnUcuz') THEN 1 ELSE 0 END;

    SELECT
        i.IlanId,
        i.KullaniciId,
        u.AdSoyad       AS SaticiAdSoyad,
        u.OgrenciNo     AS SaticiOgrenciNo,
        u.Universite    AS SaticiUniversite,
        u.Bolum         AS SaticiBolum,
        i.KategoriId,
        k.KategoriAdi,
        i.IlanTuru,
        i.Baslik,
        i.Aciklama,
        i.Fiyat,
        i.MaksimumButce,
        i.UrunDurumu,
        i.IlanDurumu,
        i.Sehir,
        i.GoruntulenmeSayisi,
        i.OlusturmaTarihi,
        i.GuncellemeTarihi,
        f.DosyaYolu     AS KapakFotoYolu,
        CAST(CASE WHEN fav.FavoriId IS NOT NULL THEN 1 ELSE 0 END AS BIT) AS FavorideMi,
        COUNT(*) OVER() AS ToplamKayit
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
    WHERE i.IlanDurumu = N'Aktif'
      AND u.AktifMi = 1
      AND (@SadeceAktifSatis = 0 OR i.IlanTuru = N'SATIS')
      AND (
          (
              @KategoriIdler IS NOT NULL
              AND LTRIM(RTRIM(@KategoriIdler)) <> N''
              AND EXISTS (
                  SELECT 1
                  FROM STRING_SPLIT(@KategoriIdler, N',') ksplit
                  WHERE TRY_CAST(LTRIM(RTRIM(ksplit.value)) AS INT) = i.KategoriId
              )
          )
          OR (
              (@KategoriIdler IS NULL OR LTRIM(RTRIM(@KategoriIdler)) = N'')
              AND (@KategoriId IS NULL OR i.KategoriId = @KategoriId)
          )
      )
      AND (@IlanTuru IS NULL OR i.IlanTuru = @IlanTuru)
      AND (@UrunDurumu IS NULL OR i.UrunDurumu = @UrunDurumu)
      AND (@Universite IS NULL OR LTRIM(RTRIM(@Universite)) = N'' OR u.Universite = LTRIM(RTRIM(@Universite)))
      AND (
          @Sehirler IS NULL
          OR LTRIM(RTRIM(@Sehirler)) = N''
          OR EXISTS (
              SELECT 1
              FROM STRING_SPLIT(@Sehirler, N',') s
              WHERE LTRIM(RTRIM(s.value)) <> N''
                AND i.Sehir = LTRIM(RTRIM(s.value))
          )
      )
      AND (@AramaMetni IS NULL OR LTRIM(RTRIM(@AramaMetni)) = N''
           OR i.Baslik LIKE N'%' + LTRIM(RTRIM(@AramaMetni)) + N'%'
           OR i.Aciklama LIKE N'%' + LTRIM(RTRIM(@AramaMetni)) + N'%'
           OR k.KategoriAdi LIKE N'%' + LTRIM(RTRIM(@AramaMetni)) + N'%'
           OR (i.Sehir IS NOT NULL AND i.Sehir LIKE N'%' + LTRIM(RTRIM(@AramaMetni)) + N'%'))
      AND (@MinFiyat IS NULL OR COALESCE(i.Fiyat, i.MaksimumButce) >= @MinFiyat)
      AND (@MaxFiyat IS NULL OR COALESCE(i.Fiyat, i.MaksimumButce) <= @MaxFiyat)
    ORDER BY
        CASE WHEN @Siralama = N'EnPahali'          THEN i.Fiyat END DESC,
        CASE WHEN @Siralama = N'EnUcuz'            THEN i.Fiyat END ASC,
        CASE WHEN @Siralama = N'EnYeni'            THEN i.OlusturmaTarihi END DESC,
        CASE WHEN @Siralama = N'EnEski'            THEN i.OlusturmaTarihi END ASC,
        CASE WHEN @Siralama = N'EnCokGoruntulenen' THEN i.GoruntulenmeSayisi END DESC,
        i.OlusturmaTarihi DESC,
        i.IlanId DESC
    OFFSET (@Sayfa - 1) * @SayfaBoyutu ROWS
    FETCH NEXT @SayfaBoyutu ROWS ONLY;
END
GO

USE MakuPazarDB;
GO

SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO

-- 1. Şifre sıfırlama tokeni oluşturma (önceki kullanılmamış tokenleri geçersiz kılar)
CREATE OR ALTER PROCEDURE dbo.sp_SifreSifirlamaTokeniOlustur
    @KullaniciId      INT,
    @TokenHash        NVARCHAR(128),
    @GecerlilikDakika INT = 30
AS
BEGIN
    SET NOCOUNT ON;

    UPDATE dbo.SifreSifirlamaTokenlari
    SET KullanilmaTarihiUtc = SYSUTCDATETIME()
    WHERE KullaniciId = @KullaniciId
      AND KullanilmaTarihiUtc IS NULL;

    INSERT INTO dbo.SifreSifirlamaTokenlari (KullaniciId, TokenHash, BitisTarihiUtc)
    VALUES (@KullaniciId, @TokenHash, DATEADD(MINUTE, @GecerlilikDakika, SYSUTCDATETIME()));
END;
GO

-- 2. Şifre sıfırlama SP'si (tek kullanımlık, süreli, hesap kilidini de sıfırlar)
CREATE OR ALTER PROCEDURE dbo.sp_SifreSifirla
    @TokenHash     NVARCHAR(128),
    @YeniSifreHash NVARCHAR(256),
    @Basarili      BIT = 0 OUTPUT,
    @SonucMesaji   NVARCHAR(300) OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    SET @Basarili = 0;

    DECLARE
        @TokenId          INT,
        @KullaniciId      INT,
        @BitisTarihiUtc   DATETIME2(0),
        @KullanilmaTarihi DATETIME2(0);

    SELECT
        @TokenId          = TokenId,
        @KullaniciId      = KullaniciId,
        @BitisTarihiUtc   = BitisTarihiUtc,
        @KullanilmaTarihi = KullanilmaTarihiUtc
    FROM dbo.SifreSifirlamaTokenlari
    WHERE TokenHash = @TokenHash;

    IF @TokenId IS NULL
    BEGIN
        SET @SonucMesaji = N'Geçersiz şifre sıfırlama bağlantısı.';
        RETURN;
    END;

    IF @KullanilmaTarihi IS NOT NULL
    BEGIN
        SET @SonucMesaji = N'Bu şifre sıfırlama bağlantısı daha önce kullanılmış.';
        RETURN;
    END;

    IF @BitisTarihiUtc < SYSUTCDATETIME()
    BEGIN
        SET @SonucMesaji = N'Şifre sıfırlama bağlantısının süresi dolmuş. Lütfen yeni bağlantı isteyin.';
        RETURN;
    END;

    BEGIN TRY
        BEGIN TRANSACTION;

        UPDATE dbo.SifreSifirlamaTokenlari
        SET KullanilmaTarihiUtc = SYSUTCDATETIME()
        WHERE TokenId = @TokenId
          AND KullanilmaTarihiUtc IS NULL;

        IF @@ROWCOUNT <> 1
        BEGIN
            ROLLBACK TRANSACTION;
            SET @SonucMesaji = N'Bu şifre sıfırlama bağlantısı daha önce kullanılmış.';
            RETURN;
        END;

        UPDATE dbo.Kullanicilar
        SET SifreHash                = @YeniSifreHash,
            BasarisizGirisSayisi     = 0,
            KilitBitisTarihiUtc      = NULL,
            SifreGuncellemeTarihiUtc = SYSUTCDATETIME()
        WHERE KullaniciId = @KullaniciId;

        COMMIT TRANSACTION;

        SET @Basarili = 1;
        SET @SonucMesaji = N'Şifren başarıyla güncellendi! Şimdi yeni şifrenle giriş yapabilirsin.';
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;

        SET @Basarili = 0;
        SET @SonucMesaji = N'Şifre güncellenirken bir hata oluştu.';
    END CATCH;
END;
GO

-- 3. Sayfalı filtreleme SP'sine @Universite filtresi ve SaticiUniversite sütunu eklenir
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
    @Universite       NVARCHAR(150) = NULL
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
      AND (@KategoriId IS NULL OR i.KategoriId = @KategoriId)
      AND (@IlanTuru IS NULL OR i.IlanTuru = @IlanTuru)
      AND (@UrunDurumu IS NULL OR i.UrunDurumu = @UrunDurumu)
      AND (@Universite IS NULL OR LTRIM(RTRIM(@Universite)) = N'' OR u.Universite = LTRIM(RTRIM(@Universite)))
      AND (@AramaMetni IS NULL OR LTRIM(RTRIM(@AramaMetni)) = N''
           OR i.Baslik LIKE N'%' + LTRIM(RTRIM(@AramaMetni)) + N'%'
           OR i.Aciklama LIKE N'%' + LTRIM(RTRIM(@AramaMetni)) + N'%'
           OR k.KategoriAdi LIKE N'%' + LTRIM(RTRIM(@AramaMetni)) + N'%')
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
END;
GO

-- 4. Aktif ilanı bulunan üniversiteleri listeleme SP'si
CREATE OR ALTER PROCEDURE dbo.sp_AktifUniversiteleriGetir
AS
BEGIN
    SET NOCOUNT ON;

    SELECT DISTINCT u.Universite
    FROM dbo.Ilanlar i
    INNER JOIN dbo.Kullanicilar u ON u.KullaniciId = i.KullaniciId
    WHERE i.IlanDurumu = N'Aktif'
      AND u.AktifMi = 1
      AND LTRIM(RTRIM(u.Universite)) <> N''
    ORDER BY u.Universite ASC;
END;
GO

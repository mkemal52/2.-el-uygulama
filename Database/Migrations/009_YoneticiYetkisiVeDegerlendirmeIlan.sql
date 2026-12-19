SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO

-- 1. İlan güncelleme prosedürüne yönetici sınırsız yetkisi ekle (WinForms geriye dönük uyumlu)
CREATE OR ALTER PROCEDURE dbo.sp_IlanGuncelle
    @IlanId          INT,
    @IslemYapanId    INT,
    @KategoriId      INT,
    @Baslik          NVARCHAR(150),
    @Aciklama        NVARCHAR(2000),
    @Fiyat           DECIMAL(12, 2) = NULL,
    @MaksimumButce   DECIMAL(12, 2) = NULL,
    @UrunDurumu      NVARCHAR(20) = NULL,
    @IlanDurumu      NVARCHAR(20),
    @FotoYolu        NVARCHAR(500) = NULL,
    @FotografiKaldir BIT = 0,
    @YoneticiMi      BIT = 0
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @SahipId INT, @IlanTuru NVARCHAR(20);
    SELECT @SahipId = KullaniciId, @IlanTuru = IlanTuru
    FROM dbo.Ilanlar
    WHERE IlanId = @IlanId;

    IF @SahipId IS NULL
    BEGIN
        RAISERROR(N'İlan bulunamadı.', 16, 1);
        RETURN;
    END

    IF @SahipId <> @IslemYapanId AND @YoneticiMi = 0
    BEGIN
        RAISERROR(N'Yalnızca kendi ilanınızı güncelleyebilirsiniz.', 16, 1);
        RETURN;
    END

    UPDATE dbo.Ilanlar
    SET
        KategoriId       = @KategoriId,
        Baslik           = LTRIM(RTRIM(@Baslik)),
        Aciklama         = LTRIM(RTRIM(@Aciklama)),
        Fiyat            = CASE WHEN @IlanTuru = N'SATIS' THEN @Fiyat ELSE NULL END,
        MaksimumButce    = CASE WHEN @IlanTuru = N'IHTIYAC' THEN @MaksimumButce ELSE NULL END,
        UrunDurumu       = CASE WHEN @IlanTuru = N'SATIS' THEN COALESCE(@UrunDurumu, UrunDurumu) ELSE @UrunDurumu END,
        IlanDurumu       = @IlanDurumu,
        GuncellemeTarihi = SYSDATETIME()
    WHERE IlanId = @IlanId;

    IF @FotografiKaldir = 1
    BEGIN
        DELETE FROM dbo.IlanFotograflari
        WHERE IlanId = @IlanId;
    END
    ELSE IF @FotoYolu IS NOT NULL AND LTRIM(RTRIM(@FotoYolu)) <> N''
    BEGIN
        DECLARE @TemizFoto NVARCHAR(500) = LTRIM(RTRIM(@FotoYolu));
        DECLARE @AyniKapakVar BIT = 0;

        IF EXISTS (
            SELECT 1
            FROM dbo.IlanFotograflari
            WHERE IlanId = @IlanId
              AND KapakMi = 1
              AND DosyaYolu = @TemizFoto
        )
           AND (SELECT COUNT(*) FROM dbo.IlanFotograflari WHERE IlanId = @IlanId) = 1
        BEGIN
            SET @AyniKapakVar = 1;
        END

        IF @AyniKapakVar = 0
        BEGIN
            DELETE FROM dbo.IlanFotograflari
            WHERE IlanId = @IlanId;

            INSERT INTO dbo.IlanFotograflari (IlanId, DosyaYolu, KapakMi)
            VALUES (@IlanId, @TemizFoto, 1);
        END
    END
END
GO

-- 2. Yönetici tüm ilanların durumunu (Satildi dahil) güncelleyebilsin
CREATE OR ALTER PROCEDURE dbo.sp_YoneticiIlanDurumGuncelle
    @IlanId     INT,
    @IlanDurumu NVARCHAR(20)
AS
BEGIN
    SET NOCOUNT ON;

    IF @IlanDurumu NOT IN (N'Aktif', N'Pasif', N'Satildi', N'Kaldirildi')
    BEGIN
        RAISERROR(N'Geçersiz ilan durumu.', 16, 1);
        RETURN;
    END;

    UPDATE dbo.Ilanlar
    SET IlanDurumu       = @IlanDurumu,
        GuncellemeTarihi = SYSUTCDATETIME()
    WHERE IlanId = @IlanId;

    SELECT @@ROWCOUNT AS EtkilenenSatir;
END;
GO

-- 3. Satıcı değerlendirmeleriyle birlikte satılan ilanın bilgisini de döndür
CREATE OR ALTER PROCEDURE dbo.sp_KullaniciDegerlendirmeleriniGetir
    @KullaniciId INT
AS
BEGIN
    SET NOCOUNT ON;

    SELECT
        d.DegerlendirmeId,
        d.SiparisId,
        d.DegerlendirenId,
        u.AdSoyad AS DegerlendirenAdSoyad,
        d.Puan,
        d.Yorum,
        d.OlusturmaTarihi,
        s.IlanId,
        i.Baslik AS IlanBaslik,
        s.AnlasilanTutar AS IlanTutar,
        (
            SELECT TOP 1 f.DosyaYolu
            FROM dbo.IlanFotograflari f
            WHERE f.IlanId = i.IlanId
            ORDER BY f.KapakMi DESC, f.FotoId ASC
        ) AS IlanKapakFotoYolu
    FROM dbo.Degerlendirmeler d
    INNER JOIN dbo.Kullanicilar u ON u.KullaniciId = d.DegerlendirenId
    LEFT JOIN dbo.Siparisler s    ON s.SiparisId = d.SiparisId
    LEFT JOIN dbo.Ilanlar i       ON i.IlanId = s.IlanId
    WHERE d.DegerlendirilenId = @KullaniciId
    ORDER BY d.OlusturmaTarihi DESC;
END
GO

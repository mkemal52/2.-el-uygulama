SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO

-- 1. İlan güncelleme prosedürüne fotoğraf kaldırma / değiştirme desteği ekle (WinForms geriye dönük uyumlu)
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
    @FotografiKaldir BIT = 0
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

    IF @SahipId <> @IslemYapanId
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

-- 2. Mesajlar tablosuna kullanıcı bazlı yumuşak silme (soft delete) kolonları ekle
IF COL_LENGTH(N'dbo.Mesajlar', N'GonderenSildiMi') IS NULL
BEGIN
    ALTER TABLE dbo.Mesajlar
    ADD GonderenSildiMi BIT NOT NULL CONSTRAINT DF_Mesajlar_GonderenSildiMi DEFAULT (0);
END
GO

IF COL_LENGTH(N'dbo.Mesajlar', N'AliciSildiMi') IS NULL
BEGIN
    ALTER TABLE dbo.Mesajlar
    ADD AliciSildiMi BIT NOT NULL CONSTRAINT DF_Mesajlar_AliciSildiMi DEFAULT (0);
END
GO

-- 3. Mesaj geçmişini sadece kullanıcının silmediği satırlardan getir
CREATE OR ALTER PROCEDURE dbo.sp_MesajGecmisiniGetir
    @KullaniciId    INT,
    @KarsiTarafId   INT
AS
BEGIN
    SET NOCOUNT ON;

    UPDATE dbo.Mesajlar
    SET OkunduMu = 1
    WHERE GonderenId = @KarsiTarafId
      AND AliciId = @KullaniciId
      AND OkunduMu = 0
      AND AliciSildiMi = 0;

    SELECT
        m.MesajId,
        m.GonderenId,
        g.AdSoyad AS GonderenAdSoyad,
        m.AliciId,
        a.AdSoyad AS AliciAdSoyad,
        m.IlanId,
        i.Baslik  AS IlanBaslik,
        m.Icerik,
        m.OkunduMu,
        m.GonderimTarihi
    FROM dbo.Mesajlar m
    INNER JOIN dbo.Kullanicilar g ON g.KullaniciId = m.GonderenId
    INNER JOIN dbo.Kullanicilar a ON a.KullaniciId = m.AliciId
    LEFT JOIN dbo.Ilanlar i       ON i.IlanId = m.IlanId
    WHERE (m.GonderenId = @KullaniciId AND m.AliciId = @KarsiTarafId AND m.GonderenSildiMi = 0)
       OR (m.GonderenId = @KarsiTarafId AND m.AliciId = @KullaniciId AND m.AliciSildiMi = 0)
    ORDER BY m.GonderimTarihi ASC, m.MesajId ASC;
END
GO

-- 4. Sohbet kişilerini sadece kullanıcının silmediği mesajlardan hesapla
CREATE OR ALTER PROCEDURE dbo.sp_SohbetKisileriniGetir
    @KullaniciId INT
AS
BEGIN
    SET NOCOUNT ON;

    WITH MesajTaraflari AS
    (
        SELECT
            CASE WHEN GonderenId = @KullaniciId THEN AliciId ELSE GonderenId END AS KarsiTarafId,
            IlanId,
            Icerik,
            GonderimTarihi,
            CASE WHEN AliciId = @KullaniciId AND OkunduMu = 0 THEN 1 ELSE 0 END AS Okunmamis
        FROM dbo.Mesajlar
        WHERE (GonderenId = @KullaniciId AND GonderenSildiMi = 0)
           OR (AliciId = @KullaniciId AND AliciSildiMi = 0)
    )
    SELECT
        u.KullaniciId   AS KarsiTarafId,
        u.AdSoyad       AS KarsiTarafAdSoyad,
        u.Bolum         AS KarsiTarafBolum,
        MAX(m.GonderimTarihi) AS SonMesajTarihi,
        SUM(m.Okunmamis)      AS OkunmamisSayisi,
        (
            SELECT TOP 1 m2.Icerik
            FROM dbo.Mesajlar m2
            WHERE (m2.GonderenId = @KullaniciId AND m2.AliciId = u.KullaniciId AND m2.GonderenSildiMi = 0)
               OR (m2.GonderenId = u.KullaniciId AND m2.AliciId = @KullaniciId AND m2.AliciSildiMi = 0)
            ORDER BY m2.GonderimTarihi DESC, m2.MesajId DESC
        ) AS SonMesajIcerik
    FROM MesajTaraflari m
    INNER JOIN dbo.Kullanicilar u ON u.KullaniciId = m.KarsiTarafId
    GROUP BY u.KullaniciId, u.AdSoyad, u.Bolum
    ORDER BY SonMesajTarihi DESC;
END
GO

-- 5. Tek mesaj silme (kullanıcı bazlı soft delete, iki taraf da sildiyse fiziksel silme)
CREATE OR ALTER PROCEDURE dbo.sp_MesajSil
    @MesajId     INT,
    @KullaniciId INT
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @GonderenId INT, @AliciId INT;
    SELECT @GonderenId = GonderenId, @AliciId = AliciId
    FROM dbo.Mesajlar
    WHERE MesajId = @MesajId;

    IF @GonderenId IS NULL OR (@GonderenId <> @KullaniciId AND @AliciId <> @KullaniciId)
    BEGIN
        RAISERROR(N'Bu mesajı silme yetkiniz yok veya mesaj bulunamadı.', 16, 1);
        RETURN;
    END

    IF @GonderenId = @KullaniciId
    BEGIN
        UPDATE dbo.Mesajlar
        SET GonderenSildiMi = 1
        WHERE MesajId = @MesajId;
    END

    IF @AliciId = @KullaniciId
    BEGIN
        UPDATE dbo.Mesajlar
        SET AliciSildiMi = 1
        WHERE MesajId = @MesajId;
    END

    DELETE FROM dbo.Mesajlar
    WHERE MesajId = @MesajId
      AND GonderenSildiMi = 1
      AND AliciSildiMi = 1;
END
GO

-- 6. Tüm sohbeti kullanıcı için silme
CREATE OR ALTER PROCEDURE dbo.sp_SohbetSil
    @KullaniciId  INT,
    @KarsiTarafId INT
AS
BEGIN
    SET NOCOUNT ON;

    UPDATE dbo.Mesajlar
    SET GonderenSildiMi = 1
    WHERE GonderenId = @KullaniciId
      AND AliciId = @KarsiTarafId;

    UPDATE dbo.Mesajlar
    SET AliciSildiMi = 1
    WHERE AliciId = @KullaniciId
      AND GonderenId = @KarsiTarafId;

    DELETE FROM dbo.Mesajlar
    WHERE ((GonderenId = @KullaniciId AND AliciId = @KarsiTarafId)
        OR (GonderenId = @KarsiTarafId AND AliciId = @KullaniciId))
      AND GonderenSildiMi = 1
      AND AliciSildiMi = 1;
END
GO

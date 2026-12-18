-- ============================================================================
-- Öğrencidenn - Migration 002: E-posta Doğrulama ve Arka Plan Otomatik Onay
-- İdempotent Yapı: Birden fazla kez güvenle çalıştırılabilir.
-- ============================================================================

SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO

USE MakuPazarDB;
GO

-- 1. Mevcut kayıtlı kullanıcıları tek seferlik doğrulanmış işaretle
--    (Yeni kayıt olan kullanıcılar varsayılan EpostaDogrulandiMi = 0 ile başlar)
IF NOT EXISTS (
    SELECT 1
    FROM sys.extended_properties
    WHERE name = N'MakuPazar_Migration_002_Applied'
)
BEGIN
    UPDATE dbo.Kullanicilar
    SET EpostaDogrulandiMi = 1
    WHERE EpostaDogrulandiMi = 0;

    EXEC sys.sp_addextendedproperty
        @name = N'MakuPazar_Migration_002_Applied',
        @value = N'1';
END
GO

-- 2. E-posta doğrulama tokeni oluşturma SP'si
CREATE OR ALTER PROCEDURE dbo.sp_EpostaDogrulamaTokeniOlustur
    @KullaniciId    INT,
    @TokenHash      NVARCHAR(128),
    @GecerlilikSaat INT = 24
AS
BEGIN
    SET NOCOUNT ON;

    UPDATE dbo.EpostaDogrulamaTokenlari
    SET KullanilmaTarihiUtc = SYSUTCDATETIME()
    WHERE KullaniciId = @KullaniciId
      AND KullanilmaTarihiUtc IS NULL;

    INSERT INTO dbo.EpostaDogrulamaTokenlari (KullaniciId, TokenHash, BitisTarihiUtc)
    VALUES (@KullaniciId, @TokenHash, DATEADD(HOUR, @GecerlilikSaat, SYSUTCDATETIME()));
END
GO

-- 3. E-posta doğrulama SP'si
CREATE OR ALTER PROCEDURE dbo.sp_EpostaDogrula
    @TokenHash    NVARCHAR(128),
    @Basarili     BIT = 0 OUTPUT,
    @SonucMesaji  NVARCHAR(300) OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    SET @Basarili = 0;

    DECLARE
        @TokenId            INT,
        @KullaniciId        INT,
        @BitisTarihiUtc     DATETIME2(0),
        @KullanilmaTarihi   DATETIME2(0);

    SELECT
        @TokenId          = TokenId,
        @KullaniciId      = KullaniciId,
        @BitisTarihiUtc   = BitisTarihiUtc,
        @KullanilmaTarihi = KullanilmaTarihiUtc
    FROM dbo.EpostaDogrulamaTokenlari
    WHERE TokenHash = @TokenHash;

    IF @TokenId IS NULL
    BEGIN
        SET @SonucMesaji = N'Geçersiz doğrulama bağlantısı.';
        RETURN;
    END

    IF @KullanilmaTarihi IS NOT NULL
    BEGIN
        SET @SonucMesaji = N'Bu doğrulama bağlantısı daha önce kullanılmış.';
        RETURN;
    END

    IF @BitisTarihiUtc < SYSUTCDATETIME()
    BEGIN
        SET @SonucMesaji = N'Doğrulama bağlantısının süresi dolmuş. Lütfen yeni bağlantı isteyin.';
        RETURN;
    END

    UPDATE dbo.EpostaDogrulamaTokenlari
    SET KullanilmaTarihiUtc = SYSUTCDATETIME()
    WHERE TokenId = @TokenId;

    UPDATE dbo.Kullanicilar
    SET EpostaDogrulandiMi = 1
    WHERE KullaniciId = @KullaniciId;

    SET @Basarili = 1;
    SET @SonucMesaji = N'E-posta adresin başarıyla doğrulandı! Artık giriş yapabilirsin.';
END
GO

-- 4. 15 Günlük Otomatik Sipariş Onayı (Arka Plan Görevi için)
CREATE OR ALTER PROCEDURE dbo.sp_OtomatikSiparisOnaylariniCalistir
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @Otomatik TABLE
    (
        SiparisId INT,
        AliciId   INT,
        SaticiId  INT,
        IlanId    INT
    );

    UPDATE s
    SET SaticiOnayladiMi    = 1,
        SaticiOnayTarihi    = SYSDATETIME(),
        OtomatikOnaylandiMi = 1,
        Durum               = N'Onaylandi'
    OUTPUT inserted.SiparisId, inserted.AliciId, inserted.SaticiId, inserted.IlanId
        INTO @Otomatik (SiparisId, AliciId, SaticiId, IlanId)
    FROM dbo.Siparisler s
    WHERE s.AliciOnayladiMi = 1
      AND s.SaticiOnayladiMi = 0
      AND s.Durum = N'Beklemede'
      AND DATEADD(DAY, 15, COALESCE(s.AliciOnayTarihi, s.OlusturmaTarihi)) <= SYSDATETIME();

    IF EXISTS (SELECT 1 FROM @Otomatik)
    BEGIN
        INSERT INTO dbo.Bildirimler (KullaniciId, Baslik, Mesaj, BildirimTuru)
        SELECT
            o.SaticiId,
            N'Sipariş Otomatik Onaylandı',
            N'"' + i.Baslik + N'" siparişinde 15 gün içinde onay vermediğiniz için sipariş otomatik onaylandı.',
            N'Siparis'
        FROM @Otomatik o
        INNER JOIN dbo.Ilanlar i ON i.IlanId = o.IlanId;

        INSERT INTO dbo.Bildirimler (KullaniciId, Baslik, Mesaj, BildirimTuru)
        SELECT
            o.AliciId,
            N'Sipariş Otomatik Onaylandı',
            N'"' + i.Baslik + N'" siparişinde satıcı 15 gün içinde onay vermediği için sipariş otomatik onaylandı.',
            N'Siparis'
        FROM @Otomatik o
        INNER JOIN dbo.Ilanlar i ON i.IlanId = o.IlanId;
    END

    SELECT COUNT(*) AS OnaylananSayisi FROM @Otomatik;
END
GO

-- 5. sp_KullaniciSiparisleriniGetir: Pure Read (GET isteğinde yazma yan etkisi kaldırıldı)
CREATE OR ALTER PROCEDURE dbo.sp_KullaniciSiparisleriniGetir
    @KullaniciId INT
AS
BEGIN
    SET NOCOUNT ON;

    SELECT
        s.SiparisId,
        s.IlanId,
        i.Baslik        AS IlanBaslik,
        s.AliciId,
        alici.AdSoyad   AS AliciAdSoyad,
        s.SaticiId,
        satici.AdSoyad  AS SaticiAdSoyad,
        s.AnlasilanTutar,
        s.TeslimNoktasi,
        s.Durum,
        s.OlusturmaTarihi,
        s.TamamlanmaTarihi,
        CAST(CASE WHEN d.DegerlendirmeId IS NOT NULL THEN 1 ELSE 0 END AS BIT) AS DegerlendirildiMi,
        s.AliciOnayladiMi,
        s.SaticiOnayladiMi,
        s.OtomatikOnaylandiMi,
        s.AliciOnayTarihi,
        s.SaticiOnayTarihi,
        DATEADD(DAY, 15, COALESCE(s.AliciOnayTarihi, s.OlusturmaTarihi)) AS OnaySonTarihi
    FROM dbo.Siparisler s
    INNER JOIN dbo.Ilanlar i           ON i.IlanId = s.IlanId
    INNER JOIN dbo.Kullanicilar alici  ON alici.KullaniciId = s.AliciId
    INNER JOIN dbo.Kullanicilar satici ON satici.KullaniciId = s.SaticiId
    LEFT JOIN dbo.Degerlendirmeler d   ON d.SiparisId = s.SiparisId AND d.DegerlendirenId = @KullaniciId
    WHERE s.AliciId = @KullaniciId OR s.SaticiId = @KullaniciId
    ORDER BY s.OlusturmaTarihi DESC;
END
GO

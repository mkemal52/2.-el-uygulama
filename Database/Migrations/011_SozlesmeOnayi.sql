SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO

-- 1. Kullanıcılar tablosuna sözleşme onay izi (versiyon, tarih, IP) kolonları ekle
IF COL_LENGTH(N'dbo.Kullanicilar', N'SozlesmeVersiyonu') IS NULL
BEGIN
    ALTER TABLE dbo.Kullanicilar
    ADD SozlesmeVersiyonu NVARCHAR(20) NULL;
END
GO

IF COL_LENGTH(N'dbo.Kullanicilar', N'SozlesmeOnayTarihiUtc') IS NULL
BEGIN
    ALTER TABLE dbo.Kullanicilar
    ADD SozlesmeOnayTarihiUtc DATETIME2(0) NULL;
END
GO

IF COL_LENGTH(N'dbo.Kullanicilar', N'SozlesmeOnayIp') IS NULL
BEGIN
    ALTER TABLE dbo.Kullanicilar
    ADD SozlesmeOnayIp NVARCHAR(64) NULL;
END
GO

-- 2. Kayıt anındaki sözleşme onay kaydını saklayan prosedür
CREATE OR ALTER PROCEDURE dbo.sp_KullaniciSozlesmeOnayKaydet
    @KullaniciId       INT,
    @SozlesmeVersiyonu NVARCHAR(20),
    @IpAdresi          NVARCHAR(64) = NULL
AS
BEGIN
    SET NOCOUNT ON;

    UPDATE dbo.Kullanicilar
    SET
        SozlesmeVersiyonu     = LEFT(LTRIM(RTRIM(@SozlesmeVersiyonu)), 20),
        SozlesmeOnayTarihiUtc = SYSUTCDATETIME(),
        SozlesmeOnayIp        = CASE WHEN @IpAdresi IS NULL OR LTRIM(RTRIM(@IpAdresi)) = N'' THEN NULL ELSE LEFT(LTRIM(RTRIM(@IpAdresi)), 64) END
    WHERE KullaniciId = @KullaniciId;
END
GO

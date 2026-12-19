USE MakuPazarDB;
GO

SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO

-- 1. Mobil giriş sonrası hashed refresh token kaydet
CREATE OR ALTER PROCEDURE dbo.sp_RefreshTokenOlustur
    @KullaniciId   INT,
    @TokenHash     NVARCHAR(128),
    @CihazBilgisi  NVARCHAR(200) = NULL,
    @GecerlilikGun INT = 30
AS
BEGIN
    SET NOCOUNT ON;

    INSERT INTO dbo.RefreshTokens (KullaniciId, TokenHash, CihazBilgisi, BitisTarihiUtc)
    VALUES (@KullaniciId, @TokenHash, @CihazBilgisi, DATEADD(DAY, @GecerlilikGun, SYSUTCDATETIME()));
END;
GO

-- 2. Refresh token rotasyonu + reuse (yeniden kullanım) tespiti
CREATE OR ALTER PROCEDURE dbo.sp_RefreshTokenDondur
    @EskiTokenHash NVARCHAR(128),
    @YeniTokenHash NVARCHAR(128),
    @CihazBilgisi  NVARCHAR(200) = NULL,
    @GecerlilikGun INT = 30,
    @KullaniciId   INT = NULL OUTPUT,
    @Basarili      BIT = 0 OUTPUT,
    @SonucMesaji   NVARCHAR(300) OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    SET @Basarili = 0;
    SET @KullaniciId = NULL;

    DECLARE
        @TokenId INT,
        @KId     INT,
        @Bitis   DATETIME2,
        @Iptal   DATETIME2,
        @AktifMi BIT;

    SELECT
        @TokenId = r.TokenId,
        @KId     = r.KullaniciId,
        @Bitis   = r.BitisTarihiUtc,
        @Iptal   = r.IptalTarihiUtc,
        @AktifMi = k.AktifMi
    FROM dbo.RefreshTokens r
    INNER JOIN dbo.Kullanicilar k ON k.KullaniciId = r.KullaniciId
    WHERE r.TokenHash = @EskiTokenHash;

    IF @TokenId IS NULL
    BEGIN
        SET @SonucMesaji = N'Geçersiz yenileme anahtarı.';
        RETURN;
    END;

    -- Güvenlik: İptal edilmiş bir refresh token tekrar kullanılırsa tüm aktif oturumları düşür
    IF @Iptal IS NOT NULL
    BEGIN
        UPDATE dbo.RefreshTokens
        SET IptalTarihiUtc = SYSUTCDATETIME()
        WHERE KullaniciId = @KId
          AND IptalTarihiUtc IS NULL;

        SET @SonucMesaji = N'Oturum güvenliği nedeniyle çıkış yapıldı. Lütfen tekrar giriş yapın.';
        RETURN;
    END;

    IF @Bitis < SYSUTCDATETIME()
    BEGIN
        UPDATE dbo.RefreshTokens
        SET IptalTarihiUtc = SYSUTCDATETIME()
        WHERE TokenId = @TokenId
          AND IptalTarihiUtc IS NULL;

        SET @SonucMesaji = N'Oturum süresi dolmuş. Lütfen tekrar giriş yapın.';
        RETURN;
    END;

    IF @AktifMi = 0
    BEGIN
        UPDATE dbo.RefreshTokens
        SET IptalTarihiUtc = SYSUTCDATETIME()
        WHERE KullaniciId = @KId
          AND IptalTarihiUtc IS NULL;

        SET @SonucMesaji = N'Hesabınız pasif durumda.';
        RETURN;
    END;

    BEGIN TRY
        BEGIN TRANSACTION;

        UPDATE dbo.RefreshTokens
        SET IptalTarihiUtc       = SYSUTCDATETIME(),
            YerineGecenTokenHash = @YeniTokenHash
        WHERE TokenId = @TokenId
          AND IptalTarihiUtc IS NULL;

        IF @@ROWCOUNT <> 1
        BEGIN
            ROLLBACK TRANSACTION;
            SET @SonucMesaji = N'Oturum güvenliği nedeniyle çıkış yapıldı. Lütfen tekrar giriş yapın.';
            RETURN;
        END;

        INSERT INTO dbo.RefreshTokens (KullaniciId, TokenHash, CihazBilgisi, BitisTarihiUtc)
        VALUES (@KId, @YeniTokenHash, @CihazBilgisi, DATEADD(DAY, @GecerlilikGun, SYSUTCDATETIME()));

        COMMIT TRANSACTION;

        SET @KullaniciId = @KId;
        SET @Basarili = 1;
        SET @SonucMesaji = N'Oturum yenilendi.';
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;

        SET @Basarili = 0;
        SET @KullaniciId = NULL;
        SET @SonucMesaji = N'Oturum yenilenirken bir hata oluştu.';
    END CATCH;
END;
GO

-- 3. Mobil çıkışta refresh token iptal et
CREATE OR ALTER PROCEDURE dbo.sp_RefreshTokenIptalEt
    @TokenHash NVARCHAR(128)
AS
BEGIN
    SET NOCOUNT ON;

    UPDATE dbo.RefreshTokens
    SET IptalTarihiUtc = SYSUTCDATETIME()
    WHERE TokenHash = @TokenHash
      AND IptalTarihiUtc IS NULL;
END;
GO

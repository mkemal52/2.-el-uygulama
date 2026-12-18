-- ============================================================================
-- MaküPazar - Migration 001: Web ve Güvenlik Temeli
-- İdempotent Yapı: Birden fazla kez güvenle çalıştırılabilir; WinForms ile %100 uyumludur.
-- ============================================================================

SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO

USE MakuPazarDB;
GO

-- ============================================================================
-- 1. dbo.Kullanicilar Güvenlik Kolonları
-- ============================================================================
IF COL_LENGTH(N'dbo.Kullanicilar', N'EpostaDogrulandiMi') IS NULL
BEGIN
    ALTER TABLE dbo.Kullanicilar
        ADD EpostaDogrulandiMi BIT NOT NULL
            CONSTRAINT DF_Kullanicilar_EpostaDogrulandiMi DEFAULT (0);
END
GO

IF COL_LENGTH(N'dbo.Kullanicilar', N'BasarisizGirisSayisi') IS NULL
BEGIN
    ALTER TABLE dbo.Kullanicilar
        ADD BasarisizGirisSayisi INT NOT NULL
            CONSTRAINT DF_Kullanicilar_BasarisizGirisSayisi DEFAULT (0);
END
GO

IF COL_LENGTH(N'dbo.Kullanicilar', N'KilitBitisTarihiUtc') IS NULL
BEGIN
    ALTER TABLE dbo.Kullanicilar
        ADD KilitBitisTarihiUtc DATETIME2(0) NULL;
END
GO

IF COL_LENGTH(N'dbo.Kullanicilar', N'SifreGuncellemeTarihiUtc') IS NULL
BEGIN
    ALTER TABLE dbo.Kullanicilar
        ADD SifreGuncellemeTarihiUtc DATETIME2(0) NULL;
END
GO

-- ============================================================================
-- 2. Yeni Güvenlik ve Denetim Tabloları
-- ============================================================================
IF OBJECT_ID(N'dbo.RefreshTokens', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.RefreshTokens
    (
        TokenId               INT IDENTITY(1,1) NOT NULL,
        KullaniciId           INT               NOT NULL,
        TokenHash             NVARCHAR(128)     NOT NULL,
        CihazBilgisi          NVARCHAR(200)     NULL,
        OlusturmaTarihiUtc    DATETIME2(0)      NOT NULL CONSTRAINT DF_RefreshTokens_Olusturma DEFAULT SYSUTCDATETIME(),
        BitisTarihiUtc        DATETIME2(0)      NOT NULL,
        IptalTarihiUtc        DATETIME2(0)      NULL,
        YerineGecenTokenHash  NVARCHAR(128)     NULL,

        CONSTRAINT PK_RefreshTokens PRIMARY KEY CLUSTERED (TokenId),
        CONSTRAINT FK_RefreshTokens_Kullanicilar FOREIGN KEY (KullaniciId) REFERENCES dbo.Kullanicilar (KullaniciId) ON DELETE CASCADE,
        CONSTRAINT UQ_RefreshTokens_TokenHash UNIQUE (TokenHash)
    );
END
GO

IF OBJECT_ID(N'dbo.EpostaDogrulamaTokenlari', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.EpostaDogrulamaTokenlari
    (
        TokenId             INT IDENTITY(1,1) NOT NULL,
        KullaniciId         INT               NOT NULL,
        TokenHash           NVARCHAR(128)     NOT NULL,
        OlusturmaTarihiUtc  DATETIME2(0)      NOT NULL CONSTRAINT DF_EpostaDogrulama_Olusturma DEFAULT SYSUTCDATETIME(),
        BitisTarihiUtc      DATETIME2(0)      NOT NULL,
        KullanilmaTarihiUtc DATETIME2(0)      NULL,

        CONSTRAINT PK_EpostaDogrulamaTokenlari PRIMARY KEY CLUSTERED (TokenId),
        CONSTRAINT FK_EpostaDogrulama_Kullanicilar FOREIGN KEY (KullaniciId) REFERENCES dbo.Kullanicilar (KullaniciId) ON DELETE CASCADE,
        CONSTRAINT UQ_EpostaDogrulama_TokenHash UNIQUE (TokenHash)
    );
END
GO

IF OBJECT_ID(N'dbo.SifreSifirlamaTokenlari', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.SifreSifirlamaTokenlari
    (
        TokenId             INT IDENTITY(1,1) NOT NULL,
        KullaniciId         INT               NOT NULL,
        TokenHash           NVARCHAR(128)     NOT NULL,
        OlusturmaTarihiUtc  DATETIME2(0)      NOT NULL CONSTRAINT DF_SifreSifirlama_Olusturma DEFAULT SYSUTCDATETIME(),
        BitisTarihiUtc      DATETIME2(0)      NOT NULL,
        KullanilmaTarihiUtc DATETIME2(0)      NULL,

        CONSTRAINT PK_SifreSifirlamaTokenlari PRIMARY KEY CLUSTERED (TokenId),
        CONSTRAINT FK_SifreSifirlama_Kullanicilar FOREIGN KEY (KullaniciId) REFERENCES dbo.Kullanicilar (KullaniciId) ON DELETE CASCADE,
        CONSTRAINT UQ_SifreSifirlama_TokenHash UNIQUE (TokenHash)
    );
END
GO

IF OBJECT_ID(N'dbo.AuditLoglar', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.AuditLoglar
    (
        LogId               BIGINT IDENTITY(1,1) NOT NULL,
        KullaniciId         INT                  NULL,
        Islem               NVARCHAR(100)        NOT NULL,
        VarlikTuru          NVARCHAR(60)         NULL,
        VarlikId            NVARCHAR(60)         NULL,
        BasariliMi          BIT                  NOT NULL,
        IpAdresi            NVARCHAR(64)         NULL,
        Detay               NVARCHAR(500)        NULL,
        OlusturmaTarihiUtc  DATETIME2(0)         NOT NULL CONSTRAINT DF_AuditLoglar_Olusturma DEFAULT SYSUTCDATETIME(),

        CONSTRAINT PK_AuditLoglar PRIMARY KEY CLUSTERED (LogId),
        CONSTRAINT FK_AuditLoglar_Kullanicilar FOREIGN KEY (KullaniciId) REFERENCES dbo.Kullanicilar (KullaniciId) ON DELETE SET NULL
    );
END
GO

-- ============================================================================
-- 3. Aktif Sipariş Tekillik İndeksi (Güvenli Oluşturma)
-- ============================================================================
IF NOT EXISTS (
    SELECT 1 FROM sys.indexes
    WHERE name = N'UQ_Siparisler_AktifIlan'
      AND object_id = OBJECT_ID(N'dbo.Siparisler')
)
BEGIN
    IF EXISTS (
        SELECT IlanId
        FROM dbo.Siparisler
        WHERE Durum IN (N'Beklemede', N'Onaylandi')
        GROUP BY IlanId
        HAVING COUNT(*) > 1
    )
    BEGIN
        PRINT N'UYARI: Mevcut mukerrer aktif siparisler nedeniyle UQ_Siparisler_AktifIlan atlandi.';
    END
    ELSE
    BEGIN
        CREATE UNIQUE NONCLUSTERED INDEX UQ_Siparisler_AktifIlan
            ON dbo.Siparisler (IlanId)
            WHERE Durum IN (N'Beklemede', N'Onaylandi');
    END
END
GO

-- ============================================================================
-- 4. Güncellenen Stored Procedure'ler (@Basarili, Kilitleme, Ciro Düzeltmesi)
-- ============================================================================

-- 4a. sp_TeklifYanitla: @Basarili OUTPUT + UPDLOCK/HOLDLOCK
CREATE OR ALTER PROCEDURE dbo.sp_TeklifYanitla
    @TeklifId     INT,
    @IslemYapanId INT,
    @YeniDurum    NVARCHAR(20), -- 'KabulEdildi' veya 'Reddedildi'
    @SonucMesaji  NVARCHAR(300) OUTPUT,
    @Basarili     BIT = 0 OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    SET @Basarili = 0;

    IF @YeniDurum NOT IN (N'KabulEdildi', N'Reddedildi')
    BEGIN
        SET @SonucMesaji = N'Geçersiz teklif yanıtı.';
        RETURN;
    END

    DECLARE
        @IlanId             INT,
        @IlanSahibiId       INT,
        @TeklifVerenId      INT,
        @IlanBaslik         NVARCHAR(150),
        @IlanTuru           NVARCHAR(20),
        @IlanDurumu         NVARCHAR(20),
        @TeklifTutari       DECIMAL(12, 2),
        @Durum              NVARCHAR(20),
        @SonTeklifVerenId   INT,
        @TeslimNoktasi      NVARCHAR(150),
        @SiparisId          INT = NULL;

    SELECT
        @IlanId           = t.IlanId,
        @IlanSahibiId     = i.KullaniciId,
        @TeklifVerenId    = t.TeklifVerenId,
        @IlanBaslik       = i.Baslik,
        @IlanTuru         = i.IlanTuru,
        @IlanDurumu       = i.IlanDurumu,
        @TeklifTutari     = t.TeklifTutari,
        @Durum            = t.Durum,
        @SonTeklifVerenId = COALESCE(t.SonTeklifVerenId, t.TeklifVerenId),
        @TeslimNoktasi    = t.TeslimNoktasi
    FROM dbo.Teklifler t
    INNER JOIN dbo.Ilanlar i ON i.IlanId = t.IlanId
    WHERE t.TeklifId = @TeklifId;

    IF @IlanId IS NULL
    BEGIN
        SET @SonucMesaji = N'Teklif bulunamadı.';
        RETURN;
    END

    IF @IlanDurumu <> N'Aktif'
    BEGIN
        SET @SonucMesaji = N'Bu ilan artık aktif değil.';
        RETURN;
    END

    IF @Durum <> N'Beklemede'
    BEGIN
        SET @SonucMesaji = N'Bu teklif zaten yanıtlanmış.';
        RETURN;
    END

    IF @IslemYapanId NOT IN (@IlanSahibiId, @TeklifVerenId)
    BEGIN
        SET @SonucMesaji = N'Bu teklifi yanıtlama yetkiniz yok.';
        RETURN;
    END

    IF @IslemYapanId = @SonTeklifVerenId
    BEGIN
        SET @SonucMesaji = N'Sıra karşı tarafta; kendi teklifinizi yanıtlayamazsınız.';
        RETURN;
    END

    IF @YeniDurum = N'KabulEdildi'
       AND EXISTS
       (
           SELECT 1
           FROM dbo.Siparisler WITH (UPDLOCK, HOLDLOCK)
           WHERE IlanId = @IlanId
             AND Durum IN (N'Beklemede', N'Onaylandi')
       )
    BEGIN
        SET @SonucMesaji = N'Bu ilan için zaten aktif bir sipariş var.';
        RETURN;
    END

    UPDATE dbo.Teklifler
    SET Durum = @YeniDurum, YanitTarihi = SYSDATETIME()
    WHERE TeklifId = @TeklifId;

    IF @YeniDurum = N'KabulEdildi'
    BEGIN
        UPDATE dbo.Teklifler
        SET Durum = N'Reddedildi', YanitTarihi = SYSDATETIME()
        WHERE IlanId = @IlanId AND TeklifId <> @TeklifId AND Durum = N'Beklemede';

        DECLARE @AliciId  INT = CASE WHEN @IlanTuru = N'SATIS' THEN @TeklifVerenId ELSE @IlanSahibiId END;
        DECLARE @SaticiId INT = CASE WHEN @IlanTuru = N'SATIS' THEN @IlanSahibiId ELSE @TeklifVerenId END;

        DECLARE @Teslim NVARCHAR(150) =
            COALESCE(NULLIF(LTRIM(RTRIM(@TeslimNoktasi)), N''), N'MAKÜ İstiklal Yerleşkesi');

        INSERT INTO dbo.Siparisler
        (
            IlanId, AliciId, SaticiId, AnlasilanTutar, TeslimNoktasi, Durum,
            AliciOnayladiMi, SaticiOnayladiMi, AliciOnayTarihi, SaticiOnayTarihi
        )
        VALUES
        (
            @IlanId, @AliciId, @SaticiId, @TeklifTutari, @Teslim, N'Onaylandi',
            1, 1, SYSDATETIME(), SYSDATETIME()
        );

        SET @SiparisId = CAST(SCOPE_IDENTITY() AS INT);

        UPDATE dbo.Teklifler
        SET OlusturulanSiparisId = @SiparisId
        WHERE TeklifId = @TeklifId;

        INSERT INTO dbo.Bildirimler (KullaniciId, Baslik, Mesaj, BildirimTuru)
        VALUES
        (
            @IlanSahibiId,
            CASE WHEN @IlanTuru = N'SATIS' THEN N'Satış Onaylandı' ELSE N'İhtiyaç İlanınız İçin Anlaşma Sağlandı' END,
            N'"' + @IlanBaslik + N'" için ' + FORMAT(@TeklifTutari, N'N2') +
            N' TL tutarındaki teklif kabul edildi ve sipariş oluşturuldu. Teslim sonrası siparişi tamamlayabilirsiniz.',
            N'Siparis'
        ),
        (
            @TeklifVerenId,
            CASE WHEN @IlanTuru = N'SATIS' THEN N'Satın Alma Talebiniz Onaylandı' ELSE N'Teklifin Kabul Edildi!' END,
            N'"' + @IlanBaslik + N'" ilanına verdiğiniz ' + FORMAT(@TeklifTutari, N'N2') +
            N' TL tutarındaki teklif kabul edildi ve sipariş oluşturuldu. Siparişlerim ekranından teslim sürecini takip edebilirsiniz.',
            N'Siparis'
        );

        SET @SonucMesaji = N'Teklif kabul edildi ve sipariş oluşturuldu. Siparişlerim ekranından takip edebilirsiniz.';
        SET @Basarili = 1;
    END
    ELSE
    BEGIN
        DECLARE @BildirimKullaniciId INT =
            CASE WHEN @IslemYapanId = @IlanSahibiId THEN @TeklifVerenId ELSE @IlanSahibiId END;

        INSERT INTO dbo.Bildirimler (KullaniciId, Baslik, Mesaj, BildirimTuru)
        VALUES
        (
            @BildirimKullaniciId,
            N'Teklif Reddedildi',
            N'"' + @IlanBaslik + N'" ilanına yapılan ' + FORMAT(@TeklifTutari, N'N2') + N' TL tutarındaki teklif reddedildi.',
            N'Teklif'
        );

        SET @SonucMesaji = N'Teklif reddedildi.';
        SET @Basarili = 1;
    END
END
GO

-- 4b. sp_TeklifKarsiTeklif: @Basarili OUTPUT
CREATE OR ALTER PROCEDURE dbo.sp_TeklifKarsiTeklif
    @TeklifId     INT,
    @IslemYapanId INT,
    @YeniTutar    DECIMAL(12, 2),
    @Aciklama     NVARCHAR(500) = NULL,
    @SonucMesaji  NVARCHAR(300) OUTPUT,
    @Basarili     BIT = 0 OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    SET @Basarili = 0;

    IF @YeniTutar IS NULL OR @YeniTutar <= 0
    BEGIN
        SET @SonucMesaji = N'Karşı teklif tutarı 0''dan büyük olmalıdır.';
        RETURN;
    END

    DECLARE
        @IlanId           INT,
        @IlanSahibiId     INT,
        @TeklifVerenId    INT,
        @IlanBaslik       NVARCHAR(150),
        @MevcutTutar      DECIMAL(12, 2),
        @Durum            NVARCHAR(20),
        @SonTeklifVerenId INT;

    SELECT
        @IlanId           = t.IlanId,
        @IlanSahibiId     = i.KullaniciId,
        @TeklifVerenId    = t.TeklifVerenId,
        @IlanBaslik       = i.Baslik,
        @MevcutTutar      = t.TeklifTutari,
        @Durum            = t.Durum,
        @SonTeklifVerenId = COALESCE(t.SonTeklifVerenId, t.TeklifVerenId)
    FROM dbo.Teklifler t
    INNER JOIN dbo.Ilanlar i ON i.IlanId = t.IlanId
    WHERE t.TeklifId = @TeklifId;

    IF @IlanId IS NULL
    BEGIN
        SET @SonucMesaji = N'Teklif bulunamadı.';
        RETURN;
    END

    IF @Durum <> N'Beklemede'
    BEGIN
        SET @SonucMesaji = N'Bu teklif zaten yanıtlanmış.';
        RETURN;
    END

    IF @IslemYapanId NOT IN (@IlanSahibiId, @TeklifVerenId)
    BEGIN
        SET @SonucMesaji = N'Bu teklife karşı teklif verme yetkiniz yok.';
        RETURN;
    END

    IF @IslemYapanId = @SonTeklifVerenId
    BEGIN
        SET @SonucMesaji = N'Sıra karşı tarafta; kendi teklifinize karşı teklif veremezsiniz.';
        RETURN;
    END

    IF @YeniTutar = @MevcutTutar
    BEGIN
        SET @SonucMesaji = N'Karşı teklif tutarı mevcut teklifle aynı olamaz.';
        RETURN;
    END

    UPDATE dbo.Teklifler
    SET
        TeklifTutari       = @YeniTutar,
        SonTeklifVerenId   = @IslemYapanId,
        KarsiTeklifSayisi  = KarsiTeklifSayisi + 1,
        Aciklama           = COALESCE(NULLIF(LTRIM(RTRIM(@Aciklama)), N''), Aciklama),
        YanitTarihi        = NULL
    WHERE TeklifId = @TeklifId;

    DECLARE @BildirimKullaniciId INT =
        CASE WHEN @IslemYapanId = @IlanSahibiId THEN @TeklifVerenId ELSE @IlanSahibiId END;

    INSERT INTO dbo.Mesajlar (GonderenId, AliciId, IlanId, Icerik)
    VALUES
    (
        @IslemYapanId,
        @BildirimKullaniciId,
        @IlanId,
        N'[Karşı Teklif: ' + FORMAT(@YeniTutar, N'N2', N'tr-TR') + N' TL] ' +
        COALESCE(NULLIF(LTRIM(RTRIM(@Aciklama)), N''),
                 N'"' + @IlanBaslik + N'" için karşı teklif gönderildi.')
    );

    INSERT INTO dbo.Bildirimler (KullaniciId, Baslik, Mesaj, BildirimTuru)
    VALUES
    (
        @BildirimKullaniciId,
        N'Yeni Karşı Teklif',
        N'"' + @IlanBaslik + N'" için ' + FORMAT(@YeniTutar, N'N2') +
        N' TL tutarında karşı teklif geldi. Teklifler ekranından kabul edebilir, reddedebilir veya yeni bir karşı teklif verebilirsiniz.',
        N'Teklif'
    );

    SET @SonucMesaji = N'Karşı teklifiniz karşı tarafa iletildi.';
    SET @Basarili = 1;
END
GO

-- 4c. sp_SiparisOnayla: @Basarili OUTPUT
CREATE OR ALTER PROCEDURE dbo.sp_SiparisOnayla
    @SiparisId   INT,
    @KullaniciId INT,
    @Sonuc       NVARCHAR(300) OUTPUT,
    @Basarili    BIT = 0 OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    SET @Basarili = 0;

    DECLARE
        @AliciId    INT,
        @SaticiId   INT,
        @Durum      NVARCHAR(20),
        @AliciOnay  BIT,
        @SaticiOnay BIT,
        @IlanBaslik NVARCHAR(150);

    SELECT
        @AliciId    = s.AliciId,
        @SaticiId   = s.SaticiId,
        @Durum      = s.Durum,
        @AliciOnay  = s.AliciOnayladiMi,
        @SaticiOnay = s.SaticiOnayladiMi,
        @IlanBaslik = i.Baslik
    FROM dbo.Siparisler s
    INNER JOIN dbo.Ilanlar i ON i.IlanId = s.IlanId
    WHERE s.SiparisId = @SiparisId;

    IF @AliciId IS NULL
    BEGIN
        SET @Sonuc = N'Sipariş bulunamadı.';
        RETURN;
    END

    IF @Durum = N'IptalEdildi'
    BEGIN
        SET @Sonuc = N'İptal edilmiş sipariş onaylanamaz.';
        RETURN;
    END

    IF @Durum = N'Tamamlandi'
    BEGIN
        SET @Sonuc = N'Tamamlanmış sipariş yeniden onaylanamaz.';
        RETURN;
    END

    IF @KullaniciId NOT IN (@AliciId, @SaticiId)
    BEGIN
        SET @Sonuc = N'Bu siparişi onaylama yetkiniz yok.';
        RETURN;
    END

    IF @KullaniciId = @AliciId
    BEGIN
        IF @AliciOnay = 1
        BEGIN
            SET @Sonuc = N'Alıcı onayınız zaten kayıtlı. Satıcının onayı bekleniyor.';
            RETURN;
        END

        UPDATE dbo.Siparisler
        SET AliciOnayladiMi = 1,
            AliciOnayTarihi = SYSDATETIME()
        WHERE SiparisId = @SiparisId;

        SET @AliciOnay = 1;
    END
    ELSE
    BEGIN
        IF @SaticiOnay = 1
        BEGIN
            SET @Sonuc = N'Satıcı onayınız zaten kayıtlı. Alıcının onayı bekleniyor.';
            RETURN;
        END

        UPDATE dbo.Siparisler
        SET SaticiOnayladiMi = 1,
            SaticiOnayTarihi = SYSDATETIME(),
            OtomatikOnaylandiMi = 0
        WHERE SiparisId = @SiparisId;

        SET @SaticiOnay = 1;
    END

    IF @AliciOnay = 1 AND @SaticiOnay = 1
    BEGIN
        UPDATE dbo.Siparisler
        SET Durum = N'Onaylandi'
        WHERE SiparisId = @SiparisId;

        INSERT INTO dbo.Bildirimler (KullaniciId, Baslik, Mesaj, BildirimTuru)
        VALUES
        (
            @AliciId,
            N'Sipariş Karşılıklı Onaylandı',
            N'"' + @IlanBaslik + N'" siparişi alıcı ve satıcı tarafından onaylandı. Teslim aldıktan sonra satıcıyı puanlayabilirsiniz.',
            N'Siparis'
        ),
        (
            @SaticiId,
            N'Sipariş Karşılıklı Onaylandı',
            N'"' + @IlanBaslik + N'" siparişi alıcı ve satıcı tarafından onaylandı. Teslim sonrası alıcı sizi puanlayabilir.',
            N'Siparis'
        );

        SET @Sonuc = N'Sipariş karşılıklı onaylandı. Teslim sonrası alıcı satıcıyı puanlayabilir.';
        SET @Basarili = 1;
    END
    ELSE IF @KullaniciId = @AliciId
    BEGIN
        INSERT INTO dbo.Bildirimler (KullaniciId, Baslik, Mesaj, BildirimTuru)
        VALUES
        (
            @SaticiId,
            N'Alıcı Siparişi Onayladı',
            N'"' + @IlanBaslik + N'" siparişinde alıcı onay verdi. 15 gün içinde onaylamazsanız sipariş otomatik onaylanacaktır.',
            N'Siparis'
        );

        SET @Sonuc = N'Onayınız kaydedildi. Satıcının onayı bekleniyor.';
        SET @Basarili = 1;
    END
    ELSE
    BEGIN
        INSERT INTO dbo.Bildirimler (KullaniciId, Baslik, Mesaj, BildirimTuru)
        VALUES
        (
            @AliciId,
            N'Satıcı Siparişi Onayladı',
            N'"' + @IlanBaslik + N'" siparişinde satıcı onay verdi. Siz de onayladığınızda satış kesinleşir.',
            N'Siparis'
        );

        SET @Sonuc = N'Onayınız kaydedildi. Alıcının onayı bekleniyor.';
        SET @Basarili = 1;
    END
END
GO

-- 4d. sp_SiparisOlustur: Çift aktif sipariş kilitleme kontrolü
CREATE OR ALTER PROCEDURE dbo.sp_SiparisOlustur
    @IlanId         INT,
    @AliciId        INT,
    @TeslimNoktasi  NVARCHAR(150) = N'MAKÜ İstiklal Yerleşkesi',
    @AnlasilanTutar DECIMAL(12, 2) = NULL,
    @YeniSiparisId  INT OUTPUT
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @SaticiId INT, @IlanBaslik NVARCHAR(150), @IlanTuru NVARCHAR(20), @IlanDurumu NVARCHAR(20), @ListeFiyat DECIMAL(12, 2);
    SELECT
        @SaticiId   = KullaniciId,
        @IlanBaslik = Baslik,
        @IlanTuru   = IlanTuru,
        @IlanDurumu = IlanDurumu,
        @ListeFiyat = COALESCE(Fiyat, MaksimumButce)
    FROM dbo.Ilanlar
    WHERE IlanId = @IlanId;

    IF @SaticiId IS NULL
    BEGIN
        RAISERROR(N'İlan bulunamadı.', 16, 1);
        RETURN;
    END

    IF @IlanDurumu <> N'Aktif'
    BEGIN
        RAISERROR(N'Bu ilan artık aktif değil.', 16, 1);
        RETURN;
    END

    IF @SaticiId = @AliciId
    BEGIN
        RAISERROR(N'Kendi ilanınız için sipariş oluşturamazsınız.', 16, 1);
        RETURN;
    END

    IF EXISTS (
        SELECT 1
        FROM dbo.Siparisler WITH (UPDLOCK, HOLDLOCK)
        WHERE IlanId = @IlanId
          AND Durum IN (N'Beklemede', N'Onaylandi')
    )
    BEGIN
        RAISERROR(N'Bu ilan için zaten aktif bir sipariş var.', 16, 1);
        RETURN;
    END

    DECLARE @SonTutar DECIMAL(12, 2) = COALESCE(@AnlasilanTutar, @ListeFiyat);

    INSERT INTO dbo.Siparisler (IlanId, AliciId, SaticiId, AnlasilanTutar, TeslimNoktasi, Durum)
    VALUES (@IlanId, @AliciId, @SaticiId, @SonTutar, LTRIM(RTRIM(@TeslimNoktasi)), N'Beklemede');

    SET @YeniSiparisId = CAST(SCOPE_IDENTITY() AS INT);

    INSERT INTO dbo.Bildirimler (KullaniciId, Baslik, Mesaj, BildirimTuru)
    VALUES
    (
        @SaticiId,
        N'Yeni Satın Alma Talebi',
        N'"' + @IlanBaslik + N'" ilanınız için yeni bir elden teslim sipariş talebi oluşturuldu. Satışın geçerli olması için alıcı ile karşılıklı onay gerekir. 15 gün içinde onaylamazsanız sipariş otomatik onaylanacaktır.',
        N'Siparis'
    ),
    (
        @AliciId,
        N'Sipariş Talebiniz Oluşturuldu',
        N'"' + @IlanBaslik + N'" için sipariş talebiniz oluşturuldu. Satışın geçerli olması için satıcı ile karşılıklı onay vermelisiniz.',
        N'Siparis'
    );
END
GO

-- 4e. sp_EnCokSatanOgrenciler: Değerlendirme fan-out nedeniyle ciro katlanması düzeltildi
CREATE OR ALTER PROCEDURE dbo.sp_EnCokSatanOgrenciler
AS
BEGIN
    SET NOCOUNT ON;

    WITH SatisOzeti AS
    (
        SELECT
            s.SaticiId,
            COUNT(*) AS ToplamSatisSayisi,
            COALESCE(SUM(s.AnlasilanTutar), 0) AS ToplamSatisCirosu
        FROM dbo.Siparisler s
        WHERE s.Durum = N'Tamamlandi'
        GROUP BY s.SaticiId
    ),
    PuanOzeti AS
    (
        SELECT
            d.DegerlendirilenId,
            COALESCE(AVG(CAST(d.Puan AS DECIMAL(4, 2))), 0) AS OrtalamaPuan,
            COUNT(*) AS DegerlendirmeSayisi
        FROM dbo.Degerlendirmeler d
        GROUP BY d.DegerlendirilenId
    )
    SELECT
        u.KullaniciId,
        u.AdSoyad,
        u.OgrenciNo,
        u.Universite,
        u.Bolum,
        u.ProfilFotoYolu,
        so.ToplamSatisSayisi,
        so.ToplamSatisCirosu,
        COALESCE(po.OrtalamaPuan, 0) AS OrtalamaPuan,
        COALESCE(po.DegerlendirmeSayisi, 0) AS DegerlendirmeSayisi
    FROM dbo.Kullanicilar u
    INNER JOIN SatisOzeti so ON so.SaticiId = u.KullaniciId
    LEFT JOIN PuanOzeti po   ON po.DegerlendirilenId = u.KullaniciId
    WHERE u.AktifMi = 1
      AND so.ToplamSatisSayisi >= 1
    ORDER BY so.ToplamSatisSayisi DESC, OrtalamaPuan DESC, so.ToplamSatisCirosu DESC;
END
GO

-- ============================================================================
-- 5. Yeni Stored Procedure'ler (Sayfalı Filtreleme ve Güvenlik/Audit)
-- ============================================================================

CREATE OR ALTER PROCEDURE dbo.sp_IlanlariFiltreleSayfali
    @AramaMetni         NVARCHAR(150) = NULL,
    @KategoriId         INT = NULL,
    @IlanTuru           NVARCHAR(20) = NULL,
    @UrunDurumu         NVARCHAR(20) = NULL,
    @MinFiyat           DECIMAL(12, 2) = NULL,
    @MaxFiyat           DECIMAL(12, 2) = NULL,
    @Siralama           NVARCHAR(30) = N'EnYeni',
    @AktifKullaniciId   INT = NULL,
    @Sayfa              INT = 1,
    @SayfaBoyutu        INT = 20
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
END
GO

CREATE OR ALTER PROCEDURE dbo.sp_KullaniciGuvenlikDurumuGetir
    @KullaniciId INT
AS
BEGIN
    SET NOCOUNT ON;

    SELECT
        EpostaDogrulandiMi,
        BasarisizGirisSayisi,
        KilitBitisTarihiUtc
    FROM dbo.Kullanicilar
    WHERE KullaniciId = @KullaniciId;
END
GO

CREATE OR ALTER PROCEDURE dbo.sp_GirisBasarisizKaydet
    @KullaniciId    INT,
    @MaksimumDeneme INT = 5,
    @KilitDakika    INT = 15
AS
BEGIN
    SET NOCOUNT ON;

    UPDATE dbo.Kullanicilar
    SET
        BasarisizGirisSayisi = BasarisizGirisSayisi + 1,
        KilitBitisTarihiUtc = CASE
            WHEN BasarisizGirisSayisi + 1 >= @MaksimumDeneme
                THEN DATEADD(MINUTE, @KilitDakika, SYSUTCDATETIME())
            ELSE KilitBitisTarihiUtc
        END
    WHERE KullaniciId = @KullaniciId;
END
GO

CREATE OR ALTER PROCEDURE dbo.sp_GirisBasariliKaydet
    @KullaniciId INT
AS
BEGIN
    SET NOCOUNT ON;

    UPDATE dbo.Kullanicilar
    SET
        BasarisizGirisSayisi = 0,
        KilitBitisTarihiUtc = NULL
    WHERE KullaniciId = @KullaniciId;
END
GO

CREATE OR ALTER PROCEDURE dbo.sp_KullaniciSifreHashGuncelle
    @KullaniciId   INT,
    @YeniSifreHash NVARCHAR(256)
AS
BEGIN
    SET NOCOUNT ON;

    UPDATE dbo.Kullanicilar
    SET
        SifreHash = @YeniSifreHash,
        SifreGuncellemeTarihiUtc = SYSUTCDATETIME()
    WHERE KullaniciId = @KullaniciId;
END
GO

CREATE OR ALTER PROCEDURE dbo.sp_AuditLogEkle
    @KullaniciId INT = NULL,
    @Islem       NVARCHAR(100),
    @VarlikTuru  NVARCHAR(60) = NULL,
    @VarlikId    NVARCHAR(60) = NULL,
    @BasariliMi  BIT,
    @IpAdresi    NVARCHAR(64) = NULL,
    @Detay       NVARCHAR(500) = NULL
AS
BEGIN
    SET NOCOUNT ON;

    INSERT INTO dbo.AuditLoglar
    (
        KullaniciId, Islem, VarlikTuru, VarlikId, BasariliMi, IpAdresi, Detay
    )
    VALUES
    (
        @KullaniciId, @Islem, @VarlikTuru, @VarlikId, @BasariliMi, @IpAdresi, @Detay
    );
END
GO

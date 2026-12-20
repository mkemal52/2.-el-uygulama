SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO

-- ============================================================================
-- 013_MantikHatalariDuzeltme.sql
-- Mantık tabanlı kapsamlı hata taramasında tespit edilen iş kuralı, tutarlılık
-- ve güvenlik düzeltmeleri (tüm SP/trigger imzaları geriye dönük uyumlu).
-- ============================================================================

-- 1. sp_SiparisOlustur:
--    - İhtiyaç (IHTIYAC) ilanlarına doğrudan "Satın Al" ile ters sipariş açılmasını engelle.
--    - Pasif satıcının ilanına sipariş oluşturulmasını engelle.
--    - Boş/varsayılan teslim noktasını 'Kampüs İçi Elden Teslim' yap.
--    - Tutar > 0 kontrolü ekle.
CREATE OR ALTER PROCEDURE dbo.sp_SiparisOlustur
    @IlanId         INT,
    @AliciId        INT,
    @TeslimNoktasi  NVARCHAR(150) = N'Kampüs İçi Elden Teslim',
    @AnlasilanTutar DECIMAL(12, 2) = NULL,
    @YeniSiparisId  INT OUTPUT
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE
        @SaticiId      INT,
        @SaticiAktifMi BIT,
        @IlanBaslik    NVARCHAR(150),
        @IlanTuru      NVARCHAR(20),
        @IlanDurumu    NVARCHAR(20),
        @ListeFiyat    DECIMAL(12, 2);

    SELECT
        @SaticiId      = i.KullaniciId,
        @SaticiAktifMi = s.AktifMi,
        @IlanBaslik    = i.Baslik,
        @IlanTuru      = i.IlanTuru,
        @IlanDurumu    = i.IlanDurumu,
        @ListeFiyat    = COALESCE(i.Fiyat, i.MaksimumButce)
    FROM dbo.Ilanlar i
    INNER JOIN dbo.Kullanicilar s ON s.KullaniciId = i.KullaniciId
    WHERE i.IlanId = @IlanId;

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

    IF @IlanTuru <> N'SATIS'
    BEGIN
        RAISERROR(N'İhtiyaç ilanları doğrudan satın alınamaz; teklif göndererek ürün önerebilirsiniz.', 16, 1);
        RETURN;
    END

    IF @SaticiAktifMi = 0
    BEGIN
        RAISERROR(N'Bu ilanın satıcısı şu an aktif değil.', 16, 1);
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
    IF @SonTutar IS NULL OR @SonTutar <= 0
    BEGIN
        RAISERROR(N'Geçerli bir sipariş tutarı belirlenemedi.', 16, 1);
        RETURN;
    END

    DECLARE @TemizTeslim NVARCHAR(150) =
        COALESCE(NULLIF(LTRIM(RTRIM(@TeslimNoktasi)), N''), N'Kampüs İçi Elden Teslim');

    INSERT INTO dbo.Siparisler (IlanId, AliciId, SaticiId, AnlasilanTutar, TeslimNoktasi, Durum)
    VALUES (@IlanId, @AliciId, @SaticiId, @SonTutar, @TemizTeslim, N'Beklemede');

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

-- 2. sp_TeklifKarsiTeklif:
--    - Satılmış/pasif/kaldırılmış ilanlarda ve aktif siparişi olan ilanlarda karşı teklifi engelle.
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
        @IlanDurumu       NVARCHAR(20),
        @MevcutTutar      DECIMAL(12, 2),
        @Durum            NVARCHAR(20),
        @SonTeklifVerenId INT;

    SELECT
        @IlanId           = t.IlanId,
        @IlanSahibiId     = i.KullaniciId,
        @TeklifVerenId    = t.TeklifVerenId,
        @IlanBaslik       = i.Baslik,
        @IlanDurumu       = i.IlanDurumu,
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

    IF EXISTS (
        SELECT 1
        FROM dbo.Siparisler
        WHERE IlanId = @IlanId
          AND Durum IN (N'Beklemede', N'Onaylandi')
    )
    BEGIN
        SET @SonucMesaji = N'Bu ilan için zaten aktif bir sipariş var.';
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

-- 3. sp_TeklifYanitla:
--    - Varsayılan teslim noktası 'Kampüs İçi Elden Teslim'.
--    - Kabulde her iki tarafın AktifMi = 1 olduğunu doğrula.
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
        @IlanSahibiAktifMi  BIT,
        @TeklifVerenId      INT,
        @TeklifVerenAktifMi BIT,
        @IlanBaslik         NVARCHAR(150),
        @IlanTuru           NVARCHAR(20),
        @IlanDurumu         NVARCHAR(20),
        @TeklifTutari       DECIMAL(12, 2),
        @Durum              NVARCHAR(20),
        @SonTeklifVerenId   INT,
        @TeslimNoktasi      NVARCHAR(150),
        @SiparisId          INT = NULL;

    SELECT
        @IlanId             = t.IlanId,
        @IlanSahibiId       = i.KullaniciId,
        @IlanSahibiAktifMi  = s.AktifMi,
        @TeklifVerenId      = t.TeklifVerenId,
        @TeklifVerenAktifMi = tv.AktifMi,
        @IlanBaslik         = i.Baslik,
        @IlanTuru           = i.IlanTuru,
        @IlanDurumu         = i.IlanDurumu,
        @TeklifTutari       = t.TeklifTutari,
        @Durum              = t.Durum,
        @SonTeklifVerenId   = COALESCE(t.SonTeklifVerenId, t.TeklifVerenId),
        @TeslimNoktasi      = t.TeslimNoktasi
    FROM dbo.Teklifler t
    INNER JOIN dbo.Ilanlar i       ON i.IlanId = t.IlanId
    INNER JOIN dbo.Kullanicilar s  ON s.KullaniciId = i.KullaniciId
    INNER JOIN dbo.Kullanicilar tv ON tv.KullaniciId = t.TeklifVerenId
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
       AND (@IlanSahibiAktifMi = 0 OR @TeklifVerenAktifMi = 0)
    BEGIN
        SET @SonucMesaji = N'Taraflardan birinin hesabı pasif olduğu için sipariş oluşturulamadı.';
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
            COALESCE(NULLIF(LTRIM(RTRIM(@TeslimNoktasi)), N''), N'Kampüs İçi Elden Teslim');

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

-- 4. sp_TeklifGonder:
--    - Tutar > 0 kontrolü.
--    - İlan sahibinin AktifMi = 1 kontrolü.
--    - @SunulanIlanId verilmişse kendi aktif ilanı olduğunu doğrula.
CREATE OR ALTER PROCEDURE dbo.sp_TeklifGonder
    @IlanId         INT,
    @TeklifVerenId  INT,
    @SunulanIlanId  INT = NULL,
    @TeklifTutari   DECIMAL(12, 2),
    @Aciklama       NVARCHAR(500) = NULL,
    @TeslimNoktasi  NVARCHAR(150) = NULL,
    @YeniTeklifId   INT OUTPUT
AS
BEGIN
    SET NOCOUNT ON;

    IF @TeklifTutari IS NULL OR @TeklifTutari <= 0
    BEGIN
        RAISERROR(N'Teklif tutarı 0''dan büyük olmalıdır.', 16, 1);
        RETURN;
    END

    DECLARE
        @HedefSahipId      INT,
        @HedefSahipAktifMi BIT,
        @IlanBaslik        NVARCHAR(150),
        @IlanTuru          NVARCHAR(20),
        @IlanDurumu        NVARCHAR(20);

    SELECT
        @HedefSahipId      = i.KullaniciId,
        @HedefSahipAktifMi = k.AktifMi,
        @IlanBaslik        = i.Baslik,
        @IlanTuru          = i.IlanTuru,
        @IlanDurumu        = i.IlanDurumu
    FROM dbo.Ilanlar i
    INNER JOIN dbo.Kullanicilar k ON k.KullaniciId = i.KullaniciId
    WHERE i.IlanId = @IlanId;

    IF @HedefSahipId IS NULL
    BEGIN
        RAISERROR(N'Teklif gönderilecek ilan bulunamadı.', 16, 1);
        RETURN;
    END

    IF @IlanDurumu <> N'Aktif'
    BEGIN
        RAISERROR(N'Yalnızca aktif ilanlara teklif gönderilebilir.', 16, 1);
        RETURN;
    END

    IF @HedefSahipAktifMi = 0
    BEGIN
        RAISERROR(N'Bu ilanın sahibi şu an aktif değil.', 16, 1);
        RETURN;
    END

    IF @HedefSahipId = @TeklifVerenId
    BEGIN
        RAISERROR(N'Kendi ilanınıza teklif gönderemezsiniz.', 16, 1);
        RETURN;
    END

    IF @SunulanIlanId IS NOT NULL
       AND NOT EXISTS (
           SELECT 1
           FROM dbo.Ilanlar
           WHERE IlanId = @SunulanIlanId
             AND KullaniciId = @TeklifVerenId
             AND IlanDurumu = N'Aktif'
       )
    BEGIN
        RAISERROR(N'Sunulan ilan geçersiz veya aktif değil.', 16, 1);
        RETURN;
    END

    IF EXISTS
       (
           SELECT 1
           FROM dbo.Siparisler
           WHERE IlanId = @IlanId
             AND Durum IN (N'Beklemede', N'Onaylandi')
       )
    BEGIN
        RAISERROR(N'Bu ilan için zaten aktif bir satın alma süreci var.', 16, 1);
        RETURN;
    END

    IF EXISTS
    (
        SELECT 1
        FROM dbo.Teklifler
        WHERE IlanId = @IlanId
          AND TeklifVerenId = @TeklifVerenId
          AND Durum = N'Beklemede'
    )
    BEGIN
        RAISERROR(N'Bu ilan için zaten yanıt bekleyen bir teklifiniz var.', 16, 1);
        RETURN;
    END

    INSERT INTO dbo.Teklifler
    (
        IlanId, TeklifVerenId, SunulanIlanId, TeklifTutari, Aciklama,
        Durum, SonTeklifVerenId, TeslimNoktasi
    )
    VALUES
    (
        @IlanId, @TeklifVerenId, @SunulanIlanId, @TeklifTutari, @Aciklama,
        N'Beklemede', @TeklifVerenId, NULLIF(LTRIM(RTRIM(@TeslimNoktasi)), N'')
    );

    SET @YeniTeklifId = CAST(SCOPE_IDENTITY() AS INT);

    INSERT INTO dbo.Mesajlar (GonderenId, AliciId, IlanId, Icerik)
    VALUES
    (
        @TeklifVerenId,
        @HedefSahipId,
        @IlanId,
        N'[Teklif: ' + FORMAT(@TeklifTutari, N'N2', N'tr-TR') + N' TL] ' +
        COALESCE(NULLIF(LTRIM(RTRIM(@Aciklama)), N''), N'Fiyat teklifi gönderildi.')
    );

    IF @IlanTuru = N'SATIS'
    BEGIN
        INSERT INTO dbo.Bildirimler (KullaniciId, Baslik, Mesaj, BildirimTuru)
        VALUES
        (
            @HedefSahipId,
            N'Yeni Satın Alma Talebi',
            N'"' + @IlanBaslik + N'" ilanınız için ' + FORMAT(@TeklifTutari, N'N2') +
            N' TL tutarında satın alma talebi geldi. Teklifler ekranından kabul edebilir, reddedebilir veya karşı teklif verebilirsiniz.',
            N'Teklif'
        );
    END
    ELSE
    BEGIN
        INSERT INTO dbo.Bildirimler (KullaniciId, Baslik, Mesaj, BildirimTuru)
        VALUES
        (
            @HedefSahipId,
            N'Yeni Teklif Geldi',
            N'"' + @IlanBaslik + N'" ilanınız için ' + FORMAT(@TeklifTutari, N'N2') + N' TL tutarında yeni bir teklif var.',
            N'Teklif'
        );
    END
END
GO

-- 5. sp_IlanSil:
--    - Normal kullanıcı aktif siparişi olan ilanı kaldıramaz.
--    - Yumuşak silmede yanıt bekleyen teklifleri 'Reddedildi' olarak kapat.
CREATE OR ALTER PROCEDURE dbo.sp_IlanSil
    @IlanId       INT,
    @IslemYapanId INT,
    @YoneticiMi   BIT = 0
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @SahipId INT;
    SELECT @SahipId = KullaniciId FROM dbo.Ilanlar WHERE IlanId = @IlanId;

    IF @SahipId IS NULL
    BEGIN
        RAISERROR(N'Silinecek ilan bulunamadı.', 16, 1);
        RETURN;
    END

    IF @SahipId <> @IslemYapanId AND @YoneticiMi = 0
    BEGIN
        RAISERROR(N'Bu ilanı silme yetkiniz yok.', 16, 1);
        RETURN;
    END

    IF @YoneticiMi = 0
       AND EXISTS (
           SELECT 1
           FROM dbo.Siparisler
           WHERE IlanId = @IlanId
             AND Durum IN (N'Beklemede', N'Onaylandi')
       )
    BEGIN
        RAISERROR(N'Aktif siparişi olan bir ilan kaldırılamaz. Önce siparişi sonuçlandırın veya iptal edin.', 16, 1);
        RETURN;
    END

    IF EXISTS (SELECT 1 FROM dbo.Siparisler WHERE IlanId = @IlanId)
       OR EXISTS (SELECT 1 FROM dbo.Teklifler WHERE IlanId = @IlanId OR SunulanIlanId = @IlanId)
       OR EXISTS (SELECT 1 FROM dbo.Mesajlar WHERE IlanId = @IlanId)
    BEGIN
        UPDATE dbo.Ilanlar
        SET IlanDurumu = N'Kaldirildi', GuncellemeTarihi = SYSDATETIME()
        WHERE IlanId = @IlanId;

        UPDATE dbo.Teklifler
        SET Durum = N'Reddedildi', YanitTarihi = SYSDATETIME()
        WHERE IlanId = @IlanId
          AND Durum = N'Beklemede';
    END
    ELSE
    BEGIN
        DELETE FROM dbo.Favoriler WHERE IlanId = @IlanId;
        DELETE FROM dbo.IlanFotograflari WHERE IlanId = @IlanId;
        DELETE FROM dbo.Ilanlar WHERE IlanId = @IlanId;
    END
END
GO

-- 6. sp_IlanGuncelle:
--    - Geçerli durum kontrolü, normal kullanıcı için Satildi/Kaldirildi düzenleme engeli.
--    - Fiyat / MaksimumButce > 0 kontrolü.
--    - Aktif dışı duruma geçince bekleyen teklifleri kapat.
--    - @FotografiKaldir, @YoneticiMi ve @Sehir korunur.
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
    @YoneticiMi      BIT = 0,
    @Sehir           NVARCHAR(60) = NULL
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @SahipId INT, @IlanTuru NVARCHAR(20), @MevcutDurum NVARCHAR(20);
    SELECT
        @SahipId     = KullaniciId,
        @IlanTuru    = IlanTuru,
        @MevcutDurum = IlanDurumu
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

    IF @IlanDurumu NOT IN (N'Aktif', N'Pasif', N'Satildi', N'Kaldirildi')
    BEGIN
        RAISERROR(N'Geçersiz ilan durumu.', 16, 1);
        RETURN;
    END

    IF @YoneticiMi = 0 AND @MevcutDurum IN (N'Satildi', N'Kaldirildi')
    BEGIN
        RAISERROR(N'Satılmış veya kaldırılmış ilanlar düzenlenemez.', 16, 1);
        RETURN;
    END

    IF @IlanTuru = N'SATIS' AND (@Fiyat IS NULL OR @Fiyat <= 0)
    BEGIN
        RAISERROR(N'Satış ilanlarında geçerli bir fiyat girilmelidir.', 16, 1);
        RETURN;
    END

    IF @IlanTuru = N'IHTIYAC' AND (@MaksimumButce IS NULL OR @MaksimumButce <= 0)
    BEGIN
        RAISERROR(N'İhtiyaç ilanlarında geçerli bir maksimum bütçe girilmelidir.', 16, 1);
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
        Sehir            = COALESCE(NULLIF(LTRIM(RTRIM(@Sehir)), N''), Sehir),
        GuncellemeTarihi = SYSDATETIME()
    WHERE IlanId = @IlanId;

    IF @IlanDurumu <> N'Aktif'
    BEGIN
        UPDATE dbo.Teklifler
        SET Durum = N'Reddedildi', YanitTarihi = SYSDATETIME()
        WHERE IlanId = @IlanId
          AND Durum = N'Beklemede';
    END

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

-- 7. sp_MesajGonder:
--    - Boş içerik ve pasif/olmayan alıcı kontrolü.
CREATE OR ALTER PROCEDURE dbo.sp_MesajGonder
    @GonderenId   INT,
    @AliciId      INT,
    @IlanId       INT = NULL,
    @Icerik       NVARCHAR(1000),
    @YeniMesajId  INT OUTPUT
AS
BEGIN
    SET NOCOUNT ON;

    IF @GonderenId = @AliciId
    BEGIN
        RAISERROR(N'Kendinize mesaj gönderemezsiniz.', 16, 1);
        RETURN;
    END

    IF NULLIF(LTRIM(RTRIM(@Icerik)), N'') IS NULL
    BEGIN
        RAISERROR(N'Mesaj içeriği boş olamaz.', 16, 1);
        RETURN;
    END

    IF NOT EXISTS (SELECT 1 FROM dbo.Kullanicilar WHERE KullaniciId = @AliciId AND AktifMi = 1)
    BEGIN
        RAISERROR(N'Mesaj gönderilecek kullanıcı bulunamadı veya hesap aktif değil.', 16, 1);
        RETURN;
    END

    INSERT INTO dbo.Mesajlar (GonderenId, AliciId, IlanId, Icerik)
    VALUES (@GonderenId, @AliciId, @IlanId, LTRIM(RTRIM(@Icerik)));

    SET @YeniMesajId = CAST(SCOPE_IDENTITY() AS INT);

    DECLARE @GonderenAd NVARCHAR(120);
    SELECT @GonderenAd = AdSoyad FROM dbo.Kullanicilar WHERE KullaniciId = @GonderenId;

    INSERT INTO dbo.Bildirimler (KullaniciId, Baslik, Mesaj, BildirimTuru)
    VALUES
    (
        @AliciId,
        N'Yeni Mesaj',
        COALESCE(@GonderenAd, N'Bir öğrenci') + N' size mesaj gönderdi.',
        N'Mesaj'
    );
END
GO

-- 8. sp_IlanEslesmeleriniBul & trg_IlanEklendi_OtomatikEslesmeBildirimi:
--    - Yalnızca aktif kullanıcıların ilanlarını eşleştir / bildirim gönder.
CREATE OR ALTER PROCEDURE dbo.sp_IlanEslesmeleriniBul
    @KullaniciId INT = NULL
AS
BEGIN
    SET NOCOUNT ON;

    SELECT
        ihtiyac.IlanId          AS IhtiyacIlanId,
        ihtiyac.Baslik          AS IhtiyacBaslik,
        ihtiyac.MaksimumButce,
        ihtiyac.KullaniciId     AS ArayanKullaniciId,
        arayan.AdSoyad          AS ArayanAdSoyad,
        satis.IlanId            AS SatisIlanId,
        satis.Baslik            AS SatisBaslik,
        satis.Fiyat             AS SatisFiyat,
        satis.KullaniciId       AS SaticiKullaniciId,
        satici.AdSoyad          AS SaticiAdSoyad,
        k.KategoriAdi
    FROM dbo.Ilanlar ihtiyac
    INNER JOIN dbo.Ilanlar satis
        ON satis.KategoriId = ihtiyac.KategoriId
       AND satis.IlanTuru = N'SATIS'
       AND satis.IlanDurumu = N'Aktif'
       AND satis.KullaniciId <> ihtiyac.KullaniciId
       AND satis.Fiyat <= ihtiyac.MaksimumButce
    INNER JOIN dbo.Kullanicilar arayan ON arayan.KullaniciId = ihtiyac.KullaniciId
    INNER JOIN dbo.Kullanicilar satici ON satici.KullaniciId = satis.KullaniciId
    INNER JOIN dbo.Kategoriler k       ON k.KategoriId = ihtiyac.KategoriId
    WHERE ihtiyac.IlanTuru = N'IHTIYAC'
      AND ihtiyac.IlanDurumu = N'Aktif'
      AND arayan.AktifMi = 1
      AND satici.AktifMi = 1
      AND (
            @KullaniciId IS NULL
            OR ihtiyac.KullaniciId = @KullaniciId
            OR satis.KullaniciId = @KullaniciId
          )
      AND (
            satis.Baslik LIKE N'%' + LEFT(LTRIM(RTRIM(ihtiyac.Baslik)), 4) + N'%'
            OR ihtiyac.Baslik LIKE N'%' + LEFT(LTRIM(RTRIM(satis.Baslik)), 4) + N'%'
            OR EXISTS (
                SELECT 1
                FROM STRING_SPLIT(LOWER(ihtiyac.Baslik), N' ') s1
                WHERE LEN(s1.value) >= 3
                  AND LOWER(satis.Baslik) LIKE N'%' + s1.value + N'%'
            )
          )
    ORDER BY (ihtiyac.MaksimumButce - satis.Fiyat) DESC, satis.OlusturmaTarihi DESC;
END
GO

CREATE OR ALTER TRIGGER dbo.trg_IlanEklendi_OtomatikEslesmeBildirimi
ON dbo.Ilanlar
AFTER INSERT
AS
BEGIN
    SET NOCOUNT ON;

    INSERT INTO dbo.Bildirimler (KullaniciId, Baslik, Mesaj, BildirimTuru)
    SELECT DISTINCT
        ihtiyac.KullaniciId,
        N'Aradığın Ürün Bulundu!',
        N'"' + ins.Baslik + N'" (' + FORMAT(ins.Fiyat, N'N2') + N' TL) ilanı bütçenizle eşleşti.',
        N'Eslesme'
    FROM inserted ins
    INNER JOIN dbo.Kullanicilar insKullanici
        ON insKullanici.KullaniciId = ins.KullaniciId
       AND insKullanici.AktifMi = 1
    INNER JOIN dbo.Ilanlar ihtiyac
        ON ihtiyac.KategoriId = ins.KategoriId
       AND ihtiyac.IlanTuru = N'IHTIYAC'
       AND ihtiyac.IlanDurumu = N'Aktif'
       AND ihtiyac.KullaniciId <> ins.KullaniciId
       AND ins.Fiyat <= ihtiyac.MaksimumButce
    INNER JOIN dbo.Kullanicilar ihtiyacKullanici
        ON ihtiyacKullanici.KullaniciId = ihtiyac.KullaniciId
       AND ihtiyacKullanici.AktifMi = 1
    WHERE ins.IlanTuru = N'SATIS'
      AND ins.IlanDurumu = N'Aktif';

    INSERT INTO dbo.Bildirimler (KullaniciId, Baslik, Mesaj, BildirimTuru)
    SELECT DISTINCT
        satis.KullaniciId,
        N'Ürününe Alıcı Olabilir!',
        N'"' + ins.Baslik + N'" ihtiyaç ilanı, "' + satis.Baslik + N'" ürününüzle eşleşiyor.',
        N'Eslesme'
    FROM inserted ins
    INNER JOIN dbo.Kullanicilar insKullanici
        ON insKullanici.KullaniciId = ins.KullaniciId
       AND insKullanici.AktifMi = 1
    INNER JOIN dbo.Ilanlar satis
        ON satis.KategoriId = ins.KategoriId
       AND satis.IlanTuru = N'SATIS'
       AND satis.IlanDurumu = N'Aktif'
       AND satis.KullaniciId <> ins.KullaniciId
       AND satis.Fiyat <= ins.MaksimumButce
    INNER JOIN dbo.Kullanicilar satisKullanici
        ON satisKullanici.KullaniciId = satis.KullaniciId
       AND satisKullanici.AktifMi = 1
    WHERE ins.IlanTuru = N'IHTIYAC'
      AND ins.IlanDurumu = N'Aktif';
END
GO

-- 9. sp_OtomatikSiparisOnaylariniCalistir:
--    - Yalnızca ilanı hâlâ 'Aktif' olan bekleyen siparişleri otomatik onayla.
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
    INNER JOIN dbo.Ilanlar i ON i.IlanId = s.IlanId
    WHERE s.AliciOnayladiMi = 1
      AND s.SaticiOnayladiMi = 0
      AND s.Durum = N'Beklemede'
      AND i.IlanDurumu = N'Aktif'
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

-- 10. sp_FavoriEkleCikar:
--     - Favoriden çıkarma her zaman çalışsın; favoriye ekleme yalnızca aktif ilanlar için izin verilsin.
CREATE OR ALTER PROCEDURE dbo.sp_FavoriEkleCikar
    @KullaniciId INT,
    @IlanId      INT,
    @FavorideMi  BIT OUTPUT
AS
BEGIN
    SET NOCOUNT ON;

    IF EXISTS (SELECT 1 FROM dbo.Favoriler WHERE KullaniciId = @KullaniciId AND IlanId = @IlanId)
    BEGIN
        DELETE FROM dbo.Favoriler WHERE KullaniciId = @KullaniciId AND IlanId = @IlanId;
        SET @FavorideMi = 0;
    END
    ELSE
    BEGIN
        IF NOT EXISTS (SELECT 1 FROM dbo.Ilanlar WHERE IlanId = @IlanId AND IlanDurumu = N'Aktif')
        BEGIN
            RAISERROR(N'Yalnızca aktif ilanlar favorilere eklenebilir.', 16, 1);
            RETURN;
        END

        INSERT INTO dbo.Favoriler (KullaniciId, IlanId) VALUES (@KullaniciId, @IlanId);
        SET @FavorideMi = 1;
    END
END
GO

-- 11. Güvenlik: sp_SifreSifirla (eski mobil refresh tokenları da iptal et)
--     ve yeni sp_KullaniciRefreshTokenleriniIptalEt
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

        UPDATE dbo.RefreshTokens
        SET IptalTarihiUtc = SYSUTCDATETIME()
        WHERE KullaniciId = @KullaniciId
          AND IptalTarihiUtc IS NULL;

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

CREATE OR ALTER PROCEDURE dbo.sp_KullaniciRefreshTokenleriniIptalEt
    @KullaniciId INT
AS
BEGIN
    SET NOCOUNT ON;

    UPDATE dbo.RefreshTokens
    SET IptalTarihiUtc = SYSUTCDATETIME()
    WHERE KullaniciId = @KullaniciId
      AND IptalTarihiUtc IS NULL;
END;
GO

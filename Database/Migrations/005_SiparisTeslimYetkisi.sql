USE MakuPazarDB;
GO

SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO

-- Sipariş Durumu Güncelle: Teslim alındı (Tamamlandi) işlemini yalnızca alıcı yapabilir
CREATE OR ALTER PROCEDURE dbo.sp_SiparisDurumGuncelle
    @SiparisId    INT,
    @IslemYapanId INT,
    @YeniDurum    NVARCHAR(20)
AS
BEGIN
    SET NOCOUNT ON;

    IF @YeniDurum NOT IN (N'Onaylandi', N'Tamamlandi', N'IptalEdildi')
    BEGIN
        RAISERROR(N'Geçersiz sipariş durumu.', 16, 1);
        RETURN;
    END

    DECLARE
        @AliciId    INT,
        @SaticiId   INT,
        @Durum      NVARCHAR(20),
        @AliciOnay  BIT,
        @SaticiOnay BIT,
        @IlanId     INT;

    SELECT
        @AliciId    = AliciId,
        @SaticiId   = SaticiId,
        @Durum      = Durum,
        @AliciOnay  = AliciOnayladiMi,
        @SaticiOnay = SaticiOnayladiMi,
        @IlanId     = IlanId
    FROM dbo.Siparisler
    WHERE SiparisId = @SiparisId;

    IF @AliciId IS NULL
    BEGIN
        RAISERROR(N'Sipariş bulunamadı.', 16, 1);
        RETURN;
    END

    IF @IslemYapanId NOT IN (@AliciId, @SaticiId)
    BEGIN
        RAISERROR(N'Yalnızca kendi siparişinizi yönetebilirsiniz.', 16, 1);
        RETURN;
    END

    IF @Durum = N'Tamamlandi' AND @YeniDurum <> N'Tamamlandi'
    BEGIN
        RAISERROR(N'Tamamlanmış siparişin durumu değiştirilemez.', 16, 1);
        RETURN;
    END

    IF @YeniDurum = N'Onaylandi' AND (@AliciOnay = 0 OR @SaticiOnay = 0)
    BEGIN
        RAISERROR(N'Satışın onaylanması için alıcı ve satıcı karşılıklı onay vermelidir.', 16, 1);
        RETURN;
    END

    IF @YeniDurum = N'Tamamlandi' AND @IslemYapanId <> @AliciId
    BEGIN
        RAISERROR(N'Siparişi yalnızca alıcı teslim aldım olarak tamamlayabilir.', 16, 1);
        RETURN;
    END

    IF @YeniDurum = N'Tamamlandi' AND @Durum <> N'Onaylandi'
    BEGIN
        RAISERROR(N'Teslim alınmadan önce alıcı ve satıcı siparişi karşılıklı onaylamalıdır.', 16, 1);
        RETURN;
    END

    IF @YeniDurum = N'IptalEdildi' AND @Durum = N'IptalEdildi'
    BEGIN
        RAISERROR(N'Bu sipariş zaten iptal edilmiş.', 16, 1);
        RETURN;
    END

    UPDATE dbo.Siparisler
    SET
        Durum            = @YeniDurum,
        TamamlanmaTarihi = CASE WHEN @YeniDurum = N'Tamamlandi' THEN SYSDATETIME() ELSE TamamlanmaTarihi END
    WHERE SiparisId = @SiparisId;

    DECLARE @IlanBaslik NVARCHAR(150);
    SELECT @IlanBaslik = Baslik FROM dbo.Ilanlar WHERE IlanId = @IlanId;

    IF @YeniDurum = N'Tamamlandi'
    BEGIN
        INSERT INTO dbo.Bildirimler (KullaniciId, Baslik, Mesaj, BildirimTuru)
        VALUES
        (
            @SaticiId,
            N'Sipariş Teslim Alındı',
            N'"' + COALESCE(@IlanBaslik, N'Sipariş') + N'" siparişi alıcı tarafından teslim alındı ve tamamlandı.',
            N'Siparis'
        );
    END
    ELSE IF @YeniDurum = N'IptalEdildi'
    BEGIN
        DECLARE @KarsiTarafId INT = CASE WHEN @IslemYapanId = @AliciId THEN @SaticiId ELSE @AliciId END;

        INSERT INTO dbo.Bildirimler (KullaniciId, Baslik, Mesaj, BildirimTuru)
        VALUES
        (
            @KarsiTarafId,
            N'Sipariş İptal Edildi',
            N'"' + COALESCE(@IlanBaslik, N'Sipariş') + N'" siparişi karşı taraf tarafından iptal edildi.',
            N'Siparis'
        );
    END
END;
GO

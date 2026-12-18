USE MakuPazarDB;
GO

SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO

-- 1. Yönetici kullanıcı listesi (SifreHash HARİÇ)
CREATE OR ALTER PROCEDURE dbo.sp_YoneticiKullaniciListesi
AS
BEGIN
    SET NOCOUNT ON;

    SELECT
        k.KullaniciId,
        k.OgrenciNo,
        k.AdSoyad,
        k.Eposta,
        k.Universite,
        k.Bolum,
        k.Rol,
        k.ProfilFotoYolu,
        k.AktifMi,
        k.EpostaDogrulandiMi,
        k.KayitTarihi,
        k.KilitBitisTarihiUtc,
        ISNULL(il.IlanSayisi, 0) AS IlanSayisi
    FROM dbo.Kullanicilar k
    LEFT JOIN (
        SELECT KullaniciId, COUNT(*) AS IlanSayisi
        FROM dbo.Ilanlar
        GROUP BY KullaniciId
    ) il ON il.KullaniciId = k.KullaniciId
    ORDER BY k.KayitTarihi DESC, k.KullaniciId DESC;
END;
GO

-- 2. Kullanıcı aktif/pasif durumunu güncelleme (aktif edildiğinde kilidi de sıfırlar)
CREATE OR ALTER PROCEDURE dbo.sp_YoneticiKullaniciDurumGuncelle
    @KullaniciId INT,
    @AktifMi     BIT
AS
BEGIN
    SET NOCOUNT ON;

    UPDATE dbo.Kullanicilar
    SET AktifMi              = @AktifMi,
        BasarisizGirisSayisi = CASE WHEN @AktifMi = 1 THEN 0 ELSE BasarisizGirisSayisi END,
        KilitBitisTarihiUtc  = CASE WHEN @AktifMi = 1 THEN NULL ELSE KilitBitisTarihiUtc END
    WHERE KullaniciId = @KullaniciId;
END;
GO

-- 3. Kullanıcı rolünü güncelleme (Ogrenci / Yonetici)
CREATE OR ALTER PROCEDURE dbo.sp_YoneticiKullaniciRolGuncelle
    @KullaniciId INT,
    @Rol         NVARCHAR(20)
AS
BEGIN
    SET NOCOUNT ON;

    IF @Rol NOT IN (N'Ogrenci', N'Yonetici')
    BEGIN
        RAISERROR(N'Geçersiz rol.', 16, 1);
        RETURN;
    END;

    UPDATE dbo.Kullanicilar
    SET Rol = @Rol
    WHERE KullaniciId = @KullaniciId;
END;
GO

-- 4. Kullanıcı e-posta doğrulama durumunu manuel güncelleme
CREATE OR ALTER PROCEDURE dbo.sp_YoneticiKullaniciEpostaOnayla
    @KullaniciId        INT,
    @EpostaDogrulandiMi BIT
AS
BEGIN
    SET NOCOUNT ON;

    UPDATE dbo.Kullanicilar
    SET EpostaDogrulandiMi = @EpostaDogrulandiMi
    WHERE KullaniciId = @KullaniciId;
END;
GO

-- 5. İlan durumunu yönetici tarafından güncelleme (Satildi hariç)
CREATE OR ALTER PROCEDURE dbo.sp_YoneticiIlanDurumGuncelle
    @IlanId     INT,
    @IlanDurumu NVARCHAR(20)
AS
BEGIN
    SET NOCOUNT ON;

    IF @IlanDurumu NOT IN (N'Aktif', N'Pasif', N'Kaldirildi')
    BEGIN
        RAISERROR(N'Geçersiz ilan durumu.', 16, 1);
        RETURN;
    END;

    UPDATE dbo.Ilanlar
    SET IlanDurumu        = @IlanDurumu,
        GuncellemeTarihi  = SYSUTCDATETIME()
    WHERE IlanId = @IlanId
      AND IlanDurumu <> N'Satildi';

    SELECT @@ROWCOUNT AS EtkilenenSatir;
END;
GO

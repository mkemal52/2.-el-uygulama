SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO

-- Sohbet listesine karşı tarafın profil fotoğrafı yolunu ekle (silinmiş mesaj filtresi korunur)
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
        u.KullaniciId    AS KarsiTarafId,
        u.AdSoyad        AS KarsiTarafAdSoyad,
        u.Bolum          AS KarsiTarafBolum,
        u.ProfilFotoYolu AS KarsiTarafProfilFotoYolu,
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
    GROUP BY u.KullaniciId, u.AdSoyad, u.Bolum, u.ProfilFotoYolu
    ORDER BY SonMesajTarihi DESC;
END
GO

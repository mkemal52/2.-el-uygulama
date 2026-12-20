SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO

-- ============================================================================
-- 015_PerformansIndeksleri.sql
-- Vitrin, detay, teklif, mesaj, değerlendirme ve sipariş sorgularındaki
-- tablo taramalarını ortadan kaldıran kapsayıcı (covering) indeksler.
-- ============================================================================

IF NOT EXISTS (
    SELECT 1 FROM sys.indexes
    WHERE object_id = OBJECT_ID(N'dbo.IlanFotograflari')
      AND name = N'IX_IlanFotograflari_IlanId_Kapak'
)
BEGIN
    CREATE INDEX IX_IlanFotograflari_IlanId_Kapak
        ON dbo.IlanFotograflari (IlanId, KapakMi DESC, FotoId ASC)
        INCLUDE (DosyaYolu);
END
GO

IF NOT EXISTS (
    SELECT 1 FROM sys.indexes
    WHERE object_id = OBJECT_ID(N'dbo.Teklifler')
      AND name = N'IX_Teklifler_IlanId_Durum'
)
BEGIN
    CREATE INDEX IX_Teklifler_IlanId_Durum
        ON dbo.Teklifler (IlanId, Durum);
END
GO

IF NOT EXISTS (
    SELECT 1 FROM sys.indexes
    WHERE object_id = OBJECT_ID(N'dbo.Teklifler')
      AND name = N'IX_Teklifler_TeklifVerenId_Durum'
)
BEGIN
    CREATE INDEX IX_Teklifler_TeklifVerenId_Durum
        ON dbo.Teklifler (TeklifVerenId, Durum);
END
GO

IF NOT EXISTS (
    SELECT 1 FROM sys.indexes
    WHERE object_id = OBJECT_ID(N'dbo.Mesajlar')
      AND name = N'IX_Mesajlar_GonderenId_Tarih'
)
BEGIN
    CREATE INDEX IX_Mesajlar_GonderenId_Tarih
        ON dbo.Mesajlar (GonderenId, GonderimTarihi DESC);
END
GO

IF NOT EXISTS (
    SELECT 1 FROM sys.indexes
    WHERE object_id = OBJECT_ID(N'dbo.Degerlendirmeler')
      AND name = N'IX_Degerlendirmeler_DegerlendirilenId'
)
BEGIN
    CREATE INDEX IX_Degerlendirmeler_DegerlendirilenId
        ON dbo.Degerlendirmeler (DegerlendirilenId, OlusturmaTarihi DESC)
        INCLUDE (Puan, SiparisId);
END
GO

IF NOT EXISTS (
    SELECT 1 FROM sys.indexes
    WHERE object_id = OBJECT_ID(N'dbo.Siparisler')
      AND name = N'IX_Siparisler_AliciId_Durum'
)
BEGIN
    CREATE INDEX IX_Siparisler_AliciId_Durum
        ON dbo.Siparisler (AliciId, Durum);
END
GO

IF NOT EXISTS (
    SELECT 1 FROM sys.indexes
    WHERE object_id = OBJECT_ID(N'dbo.Ilanlar')
      AND name = N'IX_Ilanlar_Aktif_OlusturmaTarihi'
)
BEGIN
    CREATE INDEX IX_Ilanlar_Aktif_OlusturmaTarihi
        ON dbo.Ilanlar (IlanDurumu, OlusturmaTarihi DESC, IlanId DESC)
        INCLUDE (KategoriId, IlanTuru, UrunDurumu, Fiyat, MaksimumButce, Sehir, KullaniciId, GoruntulenmeSayisi);
END
GO

SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO

-- 1. dbo.Ilanlar tablosuna Sehir kolonu ve indeks ekle
IF COL_LENGTH(N'dbo.Ilanlar', N'Sehir') IS NULL
BEGIN
    ALTER TABLE dbo.Ilanlar
    ADD Sehir NVARCHAR(60) NULL;
END
GO

IF NOT EXISTS (
    SELECT 1 FROM sys.indexes
    WHERE object_id = OBJECT_ID(N'dbo.Ilanlar')
      AND name = N'IX_Ilanlar_Durum_Sehir'
)
BEGIN
    CREATE INDEX IX_Ilanlar_Durum_Sehir ON dbo.Ilanlar (IlanDurumu, Sehir);
END
GO

-- 2. Mevcut ilanların şehir bilgisini satıcının üniversitesinden doldur
UPDATE i
SET i.Sehir = CASE
    WHEN u.Universite LIKE N'%MAKÜ%' OR u.Universite LIKE N'%Mehmet Akif Ersoy%' OR u.Universite LIKE N'%Burdur%' THEN N'Burdur'
    WHEN u.Universite LIKE N'%İTÜ%' OR u.Universite LIKE N'%YTÜ%' OR u.Universite LIKE N'%İstanbul%' OR u.Universite LIKE N'%Boğaziçi%' OR u.Universite LIKE N'%Marmara%' OR u.Universite LIKE N'%Koç%' OR u.Universite LIKE N'%Sabancı%' THEN N'İstanbul'
    WHEN u.Universite LIKE N'%ODTÜ%' OR u.Universite LIKE N'%Ankara%' OR u.Universite LIKE N'%Hacettepe%' OR u.Universite LIKE N'%Gazi%' OR u.Universite LIKE N'%Bilkent%' THEN N'Ankara'
    WHEN u.Universite LIKE N'%Ege%' OR u.Universite LIKE N'%Dokuz Eylül%' OR u.Universite LIKE N'%İzmir%' THEN N'İzmir'
    WHEN u.Universite LIKE N'%Akdeniz%' OR u.Universite LIKE N'%Antalya%' OR u.Universite LIKE N'%Alanya%' THEN N'Antalya'
    WHEN u.Universite LIKE N'%Ordu%' THEN N'Ordu'
    WHEN u.Universite LIKE N'%Süleyman Demirel%' OR u.Universite LIKE N'%Isparta%' THEN N'Isparta'
    WHEN u.Universite LIKE N'%Pamukkale%' OR u.Universite LIKE N'%Denizli%' THEN N'Denizli'
    WHEN u.Universite LIKE N'%Uludağ%' OR u.Universite LIKE N'%Bursa%' THEN N'Bursa'
    WHEN u.Universite LIKE N'%Anadolu%' OR u.Universite LIKE N'%Osmangazi%' OR u.Universite LIKE N'%Eskişehir%' THEN N'Eskişehir'
    WHEN u.Universite LIKE N'%Selçuk%' OR u.Universite LIKE N'%Konya%' THEN N'Konya'
    WHEN u.Universite LIKE N'%Çukurova%' OR u.Universite LIKE N'%Adana%' THEN N'Adana'
    WHEN u.Universite LIKE N'%Erciyes%' OR u.Universite LIKE N'%Kayseri%' THEN N'Kayseri'
    WHEN u.Universite LIKE N'%Sakarya%' THEN N'Sakarya'
    WHEN u.Universite LIKE N'%Kocaeli%' OR u.Universite LIKE N'%Gebze%' THEN N'Kocaeli'
    WHEN u.Universite LIKE N'%Karadeniz Teknik%' OR u.Universite LIKE N'%Trabzon%' THEN N'Trabzon'
    WHEN u.Universite LIKE N'%Atatürk%' OR u.Universite LIKE N'%Erzurum%' THEN N'Erzurum'
    WHEN u.Universite LIKE N'%Ondokuz Mayıs%' OR u.Universite LIKE N'%Samsun%' THEN N'Samsun'
    WHEN u.Universite LIKE N'%Mersin%' OR u.Universite LIKE N'%Tarsus%' THEN N'Mersin'
    WHEN u.Universite LIKE N'%Gaziantep%' THEN N'Gaziantep'
    WHEN u.Universite LIKE N'%Muğla%' THEN N'Muğla'
    ELSE NULL
END
FROM dbo.Ilanlar i
INNER JOIN dbo.Kullanicilar u ON u.KullaniciId = i.KullaniciId
WHERE i.Sehir IS NULL;
GO

-- 3. sp_IlanOlustur (@Sehir opsiyonel, WinForms geriye dönük uyumlu)
CREATE OR ALTER PROCEDURE dbo.sp_IlanOlustur
    @KullaniciId    INT,
    @KategoriId     INT,
    @IlanTuru       NVARCHAR(20),
    @Baslik         NVARCHAR(150),
    @Aciklama       NVARCHAR(2000),
    @Fiyat          DECIMAL(12, 2) = NULL,
    @MaksimumButce  DECIMAL(12, 2) = NULL,
    @UrunDurumu     NVARCHAR(20) = NULL,
    @FotoYolu       NVARCHAR(500) = NULL,
    @YeniIlanId     INT OUTPUT,
    @Sehir          NVARCHAR(60) = NULL
AS
BEGIN
    SET NOCOUNT ON;

    IF @IlanTuru = N'SATIS'
    BEGIN
        SET @MaksimumButce = NULL;
        IF @Fiyat IS NULL OR @Fiyat <= 0
        BEGIN
            RAISERROR(N'Satış ilanlarında geçerli bir fiyat girilmelidir.', 16, 1);
            RETURN;
        END
        IF @UrunDurumu IS NULL
            SET @UrunDurumu = N'Iyi';
    END
    ELSE IF @IlanTuru = N'IHTIYAC'
    BEGIN
        SET @Fiyat = NULL;
        IF @MaksimumButce IS NULL OR @MaksimumButce <= 0
        BEGIN
            RAISERROR(N'İhtiyaç ilanlarında geçerli bir maksimum bütçe girilmelidir.', 16, 1);
            RETURN;
        END
    END
    ELSE
    BEGIN
        RAISERROR(N'Geçersiz ilan türü. SATIS veya IHTIYAC olmalıdır.', 16, 1);
        RETURN;
    END

    INSERT INTO dbo.Ilanlar
    (
        KullaniciId, KategoriId, IlanTuru, Baslik, Aciklama,
        Fiyat, MaksimumButce, UrunDurumu, IlanDurumu, Sehir
    )
    VALUES
    (
        @KullaniciId, @KategoriId, @IlanTuru, LTRIM(RTRIM(@Baslik)), LTRIM(RTRIM(@Aciklama)),
        @Fiyat, @MaksimumButce, @UrunDurumu, N'Aktif', NULLIF(LTRIM(RTRIM(@Sehir)), N'')
    );

    SET @YeniIlanId = CAST(SCOPE_IDENTITY() AS INT);

    IF @FotoYolu IS NOT NULL AND LTRIM(RTRIM(@FotoYolu)) <> N''
    BEGIN
        INSERT INTO dbo.IlanFotograflari (IlanId, DosyaYolu, KapakMi)
        VALUES (@YeniIlanId, LTRIM(RTRIM(@FotoYolu)), 1);
    END
END
GO

-- 4. sp_IlanGuncelle (@FotografiKaldir, @YoneticiMi korunur + @Sehir eklendi)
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

    DECLARE @SahipId INT, @IlanTuru NVARCHAR(20);
    SELECT @SahipId = KullaniciId, @IlanTuru = IlanTuru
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

-- 5. sp_IlanlariFiltreleSayfali (çoklu şehir filtresi + Sehir kolonu)
CREATE OR ALTER PROCEDURE dbo.sp_IlanlariFiltreleSayfali
    @AramaMetni       NVARCHAR(150) = NULL,
    @KategoriId       INT = NULL,
    @IlanTuru         NVARCHAR(20) = NULL,
    @UrunDurumu       NVARCHAR(20) = NULL,
    @MinFiyat         DECIMAL(12, 2) = NULL,
    @MaxFiyat         DECIMAL(12, 2) = NULL,
    @Siralama         NVARCHAR(30) = N'EnYeni',
    @AktifKullaniciId INT = NULL,
    @Sayfa            INT = 1,
    @SayfaBoyutu      INT = 20,
    @Universite       NVARCHAR(150) = NULL,
    @Sehirler         NVARCHAR(1000) = NULL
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
        u.Universite    AS SaticiUniversite,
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
        i.Sehir,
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
      AND (@Universite IS NULL OR LTRIM(RTRIM(@Universite)) = N'' OR u.Universite = LTRIM(RTRIM(@Universite)))
      AND (
          @Sehirler IS NULL
          OR LTRIM(RTRIM(@Sehirler)) = N''
          OR EXISTS (
              SELECT 1
              FROM STRING_SPLIT(@Sehirler, N',') s
              WHERE LTRIM(RTRIM(s.value)) <> N''
                AND i.Sehir = LTRIM(RTRIM(s.value))
          )
      )
      AND (@AramaMetni IS NULL OR LTRIM(RTRIM(@AramaMetni)) = N''
           OR i.Baslik LIKE N'%' + LTRIM(RTRIM(@AramaMetni)) + N'%'
           OR i.Aciklama LIKE N'%' + LTRIM(RTRIM(@AramaMetni)) + N'%'
           OR k.KategoriAdi LIKE N'%' + LTRIM(RTRIM(@AramaMetni)) + N'%'
           OR (i.Sehir IS NOT NULL AND i.Sehir LIKE N'%' + LTRIM(RTRIM(@AramaMetni)) + N'%'))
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

-- 6. sp_IlanDetayGetir (Sehir eklendi, SaticiUniversite ve SaticiProfilFotoYolu korunur)
CREATE OR ALTER PROCEDURE dbo.sp_IlanDetayGetir
    @IlanId            INT,
    @GoruntulenmeArtir BIT = 1,
    @AktifKullaniciId  INT = NULL
AS
BEGIN
    SET NOCOUNT ON;

    IF @GoruntulenmeArtir = 1
    BEGIN
        UPDATE dbo.Ilanlar
        SET GoruntulenmeSayisi = GoruntulenmeSayisi + 1
        WHERE IlanId = @IlanId;
    END

    SELECT
        i.IlanId,
        i.KullaniciId,
        u.AdSoyad        AS SaticiAdSoyad,
        u.OgrenciNo      AS SaticiOgrenciNo,
        u.Universite     AS SaticiUniversite,
        u.Bolum          AS SaticiBolum,
        u.ProfilFotoYolu AS SaticiProfilFotoYolu,
        i.KategoriId,
        k.KategoriAdi,
        i.IlanTuru,
        i.Baslik,
        i.Aciklama,
        i.Fiyat,
        i.MaksimumButce,
        i.UrunDurumu,
        i.IlanDurumu,
        i.Sehir,
        i.GoruntulenmeSayisi,
        i.OlusturmaTarihi,
        i.GuncellemeTarihi,
        f.DosyaYolu      AS KapakFotoYolu,
        CAST(CASE WHEN fav.FavoriId IS NOT NULL THEN 1 ELSE 0 END AS BIT) AS FavorideMi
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
    WHERE i.IlanId = @IlanId;

    SELECT FotoId, IlanId, DosyaYolu, KapakMi, YuklenmeTarihi
    FROM dbo.IlanFotograflari
    WHERE IlanId = @IlanId
    ORDER BY KapakMi DESC, FotoId ASC;
END
GO

-- 7. sp_KullaniciIlanlariniListele (Sehir ve SaticiUniversite eklendi)
CREATE OR ALTER PROCEDURE dbo.sp_KullaniciIlanlariniListele
    @KullaniciId INT,
    @DurumGrubu  NVARCHAR(20) = N'Tumu'
AS
BEGIN
    SET NOCOUNT ON;

    SELECT
        i.IlanId,
        i.KullaniciId,
        u.AdSoyad       AS SaticiAdSoyad,
        u.OgrenciNo     AS SaticiOgrenciNo,
        u.Universite    AS SaticiUniversite,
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
        i.Sehir,
        i.GoruntulenmeSayisi,
        i.OlusturmaTarihi,
        i.GuncellemeTarihi,
        f.DosyaYolu     AS KapakFotoYolu,
        CAST(0 AS BIT)  AS FavorideMi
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
    WHERE i.KullaniciId = @KullaniciId
      AND (
          (@DurumGrubu = N'Aktif'  AND i.IlanDurumu = N'Aktif')
          OR (@DurumGrubu = N'Gecmis' AND i.IlanDurumu IN (N'Satildi', N'Pasif', N'Kaldirildi'))
          OR (@DurumGrubu = N'Tumu'   AND i.IlanDurumu <> N'Kaldirildi')
      )
    ORDER BY i.OlusturmaTarihi DESC;
END
GO

-- 8. sp_FavorileriListele (Sehir ve SaticiUniversite eklendi)
CREATE OR ALTER PROCEDURE dbo.sp_FavorileriListele
    @KullaniciId INT
AS
BEGIN
    SET NOCOUNT ON;

    SELECT
        i.IlanId,
        i.KullaniciId,
        u.AdSoyad       AS SaticiAdSoyad,
        u.OgrenciNo     AS SaticiOgrenciNo,
        u.Universite    AS SaticiUniversite,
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
        i.Sehir,
        i.GoruntulenmeSayisi,
        i.OlusturmaTarihi,
        i.GuncellemeTarihi,
        f.DosyaYolu     AS KapakFotoYolu,
        CAST(1 AS BIT)  AS FavorideMi
    FROM dbo.Favoriler fav
    INNER JOIN dbo.Ilanlar i      ON i.IlanId = fav.IlanId
    INNER JOIN dbo.Kullanicilar u ON u.KullaniciId = i.KullaniciId
    INNER JOIN dbo.Kategoriler k  ON k.KategoriId  = i.KategoriId
    OUTER APPLY
    (
        SELECT TOP 1 DosyaYolu
        FROM dbo.IlanFotograflari
        WHERE IlanId = i.IlanId
        ORDER BY KapakMi DESC, FotoId ASC
    ) f
    WHERE fav.KullaniciId = @KullaniciId
      AND i.IlanDurumu <> N'Kaldirildi'
    ORDER BY fav.EklenmeTarihi DESC;
END
GO

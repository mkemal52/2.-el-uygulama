using MakuPazar.Core.DataAccess;
using MakuPazar.Core.Models;
using Microsoft.Data.SqlClient;

namespace MakuPazar.Core.Services;

/// <summary>
/// İlan oluşturma, güncelleme, yetki kontrollü silme, arama/filtreleme ve fotoğraf saklama
/// iş kurallarını yürüten servis sınıfı.
/// </summary>
public sealed class IlanServisi
{
    private readonly IlanDeposu _ilanDeposu;
    private readonly IGorselDeposu _gorselDeposu;

    public IlanServisi(IlanDeposu ilanDeposu, IGorselDeposu? gorselDeposu = null)
    {
        _ilanDeposu = ilanDeposu;
        _gorselDeposu = gorselDeposu ?? new YerelDiskGorselDeposu();
    }

    public async Task<IslemSonucu<int>> IlanOlusturAsync(IlanOlusturIstegi istek, CancellationToken iptal = default)
    {
        if (string.IsNullOrWhiteSpace(istek.Baslik) || istek.Baslik.Trim().Length < 3)
            return IslemSonucu<int>.Hata("İlan başlığı en az 3 karakter olmalıdır.");

        if (string.IsNullOrWhiteSpace(istek.Aciklama) || istek.Aciklama.Trim().Length < 5)
            return IslemSonucu<int>.Hata("Açıklama en az 5 karakter olmalıdır.");

        if (istek.IlanTuru == IlanTurleri.Satis)
        {
            if (istek.Fiyat is null or <= 0)
                return IslemSonucu<int>.Hata("Satış ilanı için 0'dan büyük bir fiyat giriniz.");
            istek.MaksimumButce = null;
            istek.UrunDurumu ??= UrunDurumlari.Iyi;
        }
        else if (istek.IlanTuru == IlanTurleri.Ihtiyac)
        {
            if (istek.MaksimumButce is null or <= 0)
                return IslemSonucu<int>.Hata("İhtiyaç ilanı için 0'dan büyük bir maksimum bütçe giriniz.");
            istek.Fiyat = null;
        }
        else
        {
            return IslemSonucu<int>.Hata("Geçersiz ilan türü.");
        }

        try
        {
            string? kopyaFotoYolu = _gorselDeposu.Kaydet(istek.FotoYolu);
            istek.FotoYolu = kopyaFotoYolu;
            int id = await _ilanDeposu.OlusturAsync(istek, iptal);
            return IslemSonucu<int>.Tamam(id, "İlan başarıyla yayınlandı.");
        }
        catch (SqlException ex)
        {
            return IslemSonucu<int>.Hata(HataGunlugu.VeritabaniMesaji(ex));
        }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException)
        {
            HataGunlugu.Kaydet(ex);
            return IslemSonucu<int>.Hata(
                "Fotoğraf kaydedilemedi. Lütfen dosyanın başka bir uygulamada açık olmadığından emin olup tekrar deneyin.");
        }
    }

    public async Task<IslemSonucu> IlanGuncelleAsync(IlanGuncelleIstegi istek, CancellationToken iptal = default)
    {
        if (string.IsNullOrWhiteSpace(istek.Baslik) || istek.Baslik.Trim().Length < 3)
            return IslemSonucu.Hata("İlan başlığı en az 3 karakter olmalıdır.");

        if (string.IsNullOrWhiteSpace(istek.Aciklama) || istek.Aciklama.Trim().Length < 5)
            return IslemSonucu.Hata("Açıklama en az 5 karakter olmalıdır.");

        try
        {
            if (!string.IsNullOrWhiteSpace(istek.FotoYolu))
                istek.FotoYolu = _gorselDeposu.Kaydet(istek.FotoYolu);

            await _ilanDeposu.GuncelleAsync(istek, iptal);
            return IslemSonucu.Tamam("İlan güncellendi.");
        }
        catch (SqlException ex)
        {
            return IslemSonucu.Hata(HataGunlugu.VeritabaniMesaji(ex));
        }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException)
        {
            HataGunlugu.Kaydet(ex);
            return IslemSonucu.Hata(
                "Fotoğraf kaydedilemedi. Lütfen dosyanın başka bir uygulamada açık olmadığından emin olup tekrar deneyin.");
        }
    }

    public async Task<IslemSonucu> IlanSilAsync(int ilanId, int islemYapanId, string islemYapanRol, CancellationToken iptal = default)
    {
        bool yoneticiMi = string.Equals(islemYapanRol, KullaniciRolleri.Yonetici, StringComparison.OrdinalIgnoreCase);
        try
        {
            await _ilanDeposu.SilAsync(ilanId, islemYapanId, yoneticiMi, iptal);
            return IslemSonucu.Tamam("İlan kaldırıldı.");
        }
        catch (SqlException ex)
        {
            return IslemSonucu.Hata(HataGunlugu.VeritabaniMesaji(ex));
        }
    }

    public Task<IReadOnlyList<Ilan>> FiltreleAsync(IlanFiltreIstegi filtre, CancellationToken iptal = default) =>
        _ilanDeposu.FiltreleAsync(filtre, iptal);

    public Task<SayfaliSonuc<Ilan>> FiltreleSayfaliAsync(
        IlanFiltreIstegi filtre,
        int sayfa = 1,
        int sayfaBoyutu = 20,
        CancellationToken iptal = default) =>
        _ilanDeposu.FiltreleSayfaliAsync(filtre, sayfa, sayfaBoyutu, iptal);

    public Task<Ilan?> DetayGetirAsync(int ilanId, bool goruntulenmeArtir = true, int? aktifKullaniciId = null, CancellationToken iptal = default) =>
        _ilanDeposu.DetayGetirAsync(ilanId, goruntulenmeArtir, aktifKullaniciId, iptal);

    public Task<IReadOnlyList<Ilan>> KullaniciIlanlariniListeleAsync(int kullaniciId, string durumGrubu = "Tumu", CancellationToken iptal = default) =>
        _ilanDeposu.KullaniciIlanlariniListeleAsync(kullaniciId, durumGrubu, iptal);

    public Task<IReadOnlyList<string>> AktifUniversiteleriGetirAsync(CancellationToken iptal = default) =>
        _ilanDeposu.AktifUniversiteleriGetirAsync(iptal);
}

/// <summary>
/// İlanlara gelen teklifleri, karşılıklı pazarlık (karşı teklif) adımlarını ve
/// ihtiyaç–satış eşleşme önerilerini yöneten iş katmanı servisi.
/// </summary>
public sealed class TeklifVeEslesmeServisi
{
    private readonly TeklifDeposu _depo;

    public TeklifVeEslesmeServisi(TeklifDeposu depo)
    {
        _depo = depo;
    }

    public async Task<IslemSonucu<int>> TeklifGonderAsync(TeklifGonderIstegi istek, CancellationToken iptal = default)
    {
        if (istek.TeklifTutari <= 0)
            return IslemSonucu<int>.Hata("Teklif tutarı 0'dan büyük olmalıdır.");

        try
        {
            int id = await _depo.GonderAsync(istek, iptal);
            return IslemSonucu<int>.Tamam(id, "Teklifiniz ilan sahibine iletildi.");
        }
        catch (SqlException ex)
        {
            return IslemSonucu<int>.Hata(HataGunlugu.VeritabaniMesaji(ex));
        }
    }

    public async Task<IReadOnlyList<Teklif>> KullaniciTeklifleriniGetirAsync(int kullaniciId, CancellationToken iptal = default)
    {
        var teklifler = await _depo.KullaniciTeklifleriniGetirAsync(kullaniciId, iptal);

        // Savunma amaçlı filtre: yalnızca bu kullanıcının taraf olduğu teklifler gösterilir.
        return teklifler
            .Where(t => t.IlanSahibiId == kullaniciId || t.TeklifVerenId == kullaniciId)
            .ToList();
    }

    public async Task<IslemSonucu> TeklifYanitlaAsync(int teklifId, int islemYapanId, bool kabulEt, CancellationToken iptal = default)
    {
        try
        {
            var (basarili, mesaj) = await _depo.YanitlaAsync(
                teklifId,
                islemYapanId,
                kabulEt ? TeklifDurumlari.KabulEdildi : TeklifDurumlari.Reddedildi,
                iptal);

            return basarili ? IslemSonucu.Tamam(mesaj) : IslemSonucu.Hata(mesaj);
        }
        catch (SqlException ex)
        {
            return IslemSonucu.Hata(HataGunlugu.VeritabaniMesaji(ex));
        }
    }

    public async Task<IslemSonucu> TeklifKarsiTeklifGonderAsync(
        int teklifId,
        int islemYapanId,
        decimal yeniTutar,
        string? aciklama = null,
        CancellationToken iptal = default)
    {
        if (yeniTutar <= 0)
            return IslemSonucu.Hata("Karşı teklif tutarı 0'dan büyük olmalıdır.");

        try
        {
            var (basarili, mesaj) = await _depo.KarsiTeklifAsync(teklifId, islemYapanId, yeniTutar, aciklama, iptal);
            return basarili ? IslemSonucu.Tamam(mesaj) : IslemSonucu.Hata(mesaj);
        }
        catch (SqlException ex)
        {
            return IslemSonucu.Hata(HataGunlugu.VeritabaniMesaji(ex));
        }
    }

    public Task<IReadOnlyList<IlanEslesme>> EslesmeleriBulAsync(int? kullaniciId = null, CancellationToken iptal = default) =>
        _depo.EslesmeleriBulAsync(kullaniciId, iptal);
}

/// <summary>
/// Kampüs içi elden teslim siparişlerini, karşılıklı onay sürecini, mesajlaşmayı,
/// favorileri, 1–5 yıldızlı satıcı değerlendirmelerini ve bildirimleri yöneten servis sınıfı.
/// </summary>
public sealed class SiparisVeMesajServisi
{
    private readonly SiparisVeMesajDeposu _depo;

    public SiparisVeMesajServisi(SiparisVeMesajDeposu depo)
    {
        _depo = depo;
    }

    public async Task<IslemSonucu<int>> SiparisOlusturAsync(int ilanId, int aliciId, string teslimNoktasi, decimal? anlasilanTutar = null, CancellationToken iptal = default)
    {
        if (string.IsNullOrWhiteSpace(teslimNoktasi))
            teslimNoktasi = "Kampüs İçi Elden Teslim";

        try
        {
            int id = await _depo.SiparisOlusturAsync(ilanId, aliciId, teslimNoktasi, anlasilanTutar, iptal);
            return IslemSonucu<int>.Tamam(id, "Satın alma talebiniz oluşturuldu.");
        }
        catch (SqlException ex)
        {
            return IslemSonucu<int>.Hata(HataGunlugu.VeritabaniMesaji(ex));
        }
    }

    public async Task<IslemSonucu> SiparisOnaylaAsync(int siparisId, int kullaniciId, CancellationToken iptal = default)
    {
        try
        {
            var (basarili, mesaj) = await _depo.SiparisOnaylaAsync(siparisId, kullaniciId, iptal);
            if (!basarili)
                return IslemSonucu.Hata(string.IsNullOrWhiteSpace(mesaj) ? "Sipariş onaylanamadı." : mesaj);

            return IslemSonucu.Tamam(string.IsNullOrWhiteSpace(mesaj)
                ? "Sipariş onayınız kaydedildi."
                : mesaj);
        }
        catch (SqlException ex)
        {
            return IslemSonucu.Hata(HataGunlugu.VeritabaniMesaji(ex));
        }
    }

    public async Task<IslemSonucu> SiparisDurumGuncelleAsync(int siparisId, int islemYapanId, string yeniDurum, CancellationToken iptal = default)
    {
        try
        {
            await _depo.SiparisDurumGuncelleAsync(siparisId, islemYapanId, yeniDurum, iptal);
            string mesaj = yeniDurum == SiparisDurumlari.Tamamlandi
                ? "Teslim alındı. Sipariş tamamlandı ve ilan otomatik olarak 'Satıldı' durumuna geçti."
                : yeniDurum == SiparisDurumlari.IptalEdildi
                    ? "Sipariş iptal edildi."
                    : $"Sipariş durumu '{yeniDurum}' olarak güncellendi.";
            return IslemSonucu.Tamam(mesaj);
        }
        catch (SqlException ex)
        {
            return IslemSonucu.Hata(HataGunlugu.VeritabaniMesaji(ex));
        }
    }

    public async Task<IReadOnlyList<Siparis>> KullaniciSiparisleriniGetirAsync(int kullaniciId, CancellationToken iptal = default)
    {
        var siparisler = await _depo.KullaniciSiparisleriniGetirAsync(kullaniciId, iptal);

        // Savunma amaçlı filtre: yalnızca bu kullanıcının alıcı veya satıcı olduğu işlemler gösterilir.
        return siparisler
            .Where(s => s.AliciId == kullaniciId || s.SaticiId == kullaniciId)
            .ToList();
    }

    public async Task<IslemSonucu<int>> MesajGonderAsync(int gonderenId, int aliciId, int? ilanId, string icerik, CancellationToken iptal = default)
    {
        if (string.IsNullOrWhiteSpace(icerik))
            return IslemSonucu<int>.Hata("Mesaj içeriği boş olamaz.");

        try
        {
            int id = await _depo.MesajGonderAsync(gonderenId, aliciId, ilanId, icerik.Trim(), iptal);
            return IslemSonucu<int>.Tamam(id, "Mesaj gönderildi.");
        }
        catch (SqlException ex)
        {
            return IslemSonucu<int>.Hata(HataGunlugu.VeritabaniMesaji(ex));
        }
    }

    public Task<IReadOnlyList<SohbetKisisi>> SohbetKisileriniGetirAsync(int kullaniciId, CancellationToken iptal = default) =>
        _depo.SohbetKisileriniGetirAsync(kullaniciId, iptal);

    public Task<IReadOnlyList<Mesaj>> MesajGecmisiniGetirAsync(int kullaniciId, int karsiTarafId, CancellationToken iptal = default) =>
        _depo.MesajGecmisiniGetirAsync(kullaniciId, karsiTarafId, iptal);

    public async Task<IslemSonucu> MesajSilAsync(int mesajId, int kullaniciId, CancellationToken iptal = default)
    {
        try
        {
            await _depo.MesajSilAsync(mesajId, kullaniciId, iptal);
            return IslemSonucu.Tamam("Mesaj silindi.");
        }
        catch (SqlException ex)
        {
            return IslemSonucu.Hata(HataGunlugu.VeritabaniMesaji(ex));
        }
    }

    public async Task<IslemSonucu> SohbetSilAsync(int kullaniciId, int karsiTarafId, CancellationToken iptal = default)
    {
        try
        {
            await _depo.SohbetSilAsync(kullaniciId, karsiTarafId, iptal);
            return IslemSonucu.Tamam("Sohbet silindi.");
        }
        catch (SqlException ex)
        {
            return IslemSonucu.Hata(HataGunlugu.VeritabaniMesaji(ex));
        }
    }

    public Task<bool> FavoriEkleCikarAsync(int kullaniciId, int ilanId, CancellationToken iptal = default) =>
        _depo.FavoriEkleCikarAsync(kullaniciId, ilanId, iptal);

    public Task<IReadOnlyList<Ilan>> FavorileriListeleAsync(int kullaniciId, CancellationToken iptal = default) =>
        _depo.FavorileriListeleAsync(kullaniciId, iptal);

    public async Task<IslemSonucu> DegerlendirmeEkleAsync(int siparisId, int degerlendirenId, byte puan, string? yorum, CancellationToken iptal = default)
    {
        if (puan < 1 || puan > 5)
            return IslemSonucu.Hata("Puan 1 ile 5 arasında olmalıdır.");

        try
        {
            await _depo.DegerlendirmeEkleAsync(siparisId, degerlendirenId, puan, yorum, iptal);
            return IslemSonucu.Tamam("Değerlendirmeniz kaydedildi.");
        }
        catch (SqlException ex)
        {
            return IslemSonucu.Hata(HataGunlugu.VeritabaniMesaji(ex));
        }
    }

    public Task<IReadOnlyList<Degerlendirme>> KullaniciDegerlendirmeleriniGetirAsync(int kullaniciId, CancellationToken iptal = default) =>
        _depo.KullaniciDegerlendirmeleriniGetirAsync(kullaniciId, iptal);

    public Task<IReadOnlyList<Bildirim>> BildirimleriGetirAsync(int kullaniciId, CancellationToken iptal = default) =>
        _depo.BildirimleriGetirAsync(kullaniciId, iptal);

    public Task BildirimleriOkunduYapAsync(int kullaniciId, int? bildirimId = null, CancellationToken iptal = default) =>
        _depo.BildirimleriOkunduYapAsync(kullaniciId, bildirimId, iptal);
}

/// <summary>
/// Satıcı liderlik tablosu, kategori analizleri ve yönetici paneli işlemlerini
/// (rol doğrulamalı kategori ekleme dahil) yürüten iş katmanı servisi.
/// </summary>
public sealed class RaporVeYonetimServisi
{
    private readonly RaporVeYonetimDeposu _raporDeposu;
    private readonly KategoriDeposu _kategoriDeposu;

    public RaporVeYonetimServisi(RaporVeYonetimDeposu raporDeposu, KategoriDeposu kategoriDeposu)
    {
        _raporDeposu = raporDeposu;
        _kategoriDeposu = kategoriDeposu;
    }

    public Task<IReadOnlyList<SaticiSiralamasiOgesi>> EnCokSatanOgrencileriGetirAsync(CancellationToken iptal = default) =>
        _raporDeposu.EnCokSatanOgrencileriGetirAsync(iptal);

    public Task<SaticiProfilOzeti?> SaticiProfilOzetiGetirAsync(int kullaniciId, CancellationToken iptal = default) =>
        _raporDeposu.SaticiProfilOzetiGetirAsync(kullaniciId, iptal);

    public Task<IReadOnlyList<KategoriIstatistigi>> KategoriBazliIstatistikleriGetirAsync(bool sadeceIlaniOlanlar = false, CancellationToken iptal = default) =>
        _raporDeposu.KategoriBazliIstatistikleriGetirAsync(sadeceIlaniOlanlar, iptal);

    public Task<YoneticiGenelIstatistigi> GenelIstatistikleriGetirAsync(CancellationToken iptal = default) =>
        _raporDeposu.GenelIstatistikleriGetirAsync(iptal);

    public Task<IReadOnlyList<YoneticiIlanOzeti>> TumIlanlariGetirAsync(CancellationToken iptal = default) =>
        _raporDeposu.TumIlanlariGetirAsync(iptal);

    public Task<IReadOnlyList<YoneticiKullaniciOzeti>> TumKullanicilariGetirAsync(CancellationToken iptal = default) =>
        _raporDeposu.TumKullanicilariGetirAsync(iptal);

    public async Task<IslemSonucu> KullaniciDurumGuncelleAsync(
        int islemYapanKullaniciId,
        string islemYapanRol,
        int hedefKullaniciId,
        bool aktifMi,
        CancellationToken iptal = default)
    {
        if (!string.Equals(islemYapanRol, KullaniciRolleri.Yonetici, StringComparison.OrdinalIgnoreCase))
            return IslemSonucu.Hata("Bu işlem için yönetici yetkisi gerekir.");

        if (islemYapanKullaniciId == hedefKullaniciId && !aktifMi)
            return IslemSonucu.Hata("Kendi yönetici hesabınızı pasife alamazsınız.");

        try
        {
            await _raporDeposu.KullaniciDurumGuncelleAsync(hedefKullaniciId, aktifMi, iptal);
            return IslemSonucu.Tamam(aktifMi ? "Kullanıcı hesabı aktifleştirildi." : "Kullanıcı hesabı pasife alındı.");
        }
        catch (SqlException ex)
        {
            return IslemSonucu.Hata(HataGunlugu.VeritabaniMesaji(ex));
        }
    }

    public async Task<IslemSonucu> KullaniciRolGuncelleAsync(
        int islemYapanKullaniciId,
        string islemYapanRol,
        int hedefKullaniciId,
        string yeniRol,
        CancellationToken iptal = default)
    {
        if (!string.Equals(islemYapanRol, KullaniciRolleri.Yonetici, StringComparison.OrdinalIgnoreCase))
            return IslemSonucu.Hata("Bu işlem için yönetici yetkisi gerekir.");

        string temizRol = string.Equals(yeniRol?.Trim(), KullaniciRolleri.Yonetici, StringComparison.OrdinalIgnoreCase)
            ? KullaniciRolleri.Yonetici
            : string.Equals(yeniRol?.Trim(), KullaniciRolleri.Ogrenci, StringComparison.OrdinalIgnoreCase)
                ? KullaniciRolleri.Ogrenci
                : string.Empty;

        if (string.IsNullOrEmpty(temizRol))
            return IslemSonucu.Hata("Geçersiz kullanıcı rolü.");

        if (islemYapanKullaniciId == hedefKullaniciId && !string.Equals(temizRol, KullaniciRolleri.Yonetici, StringComparison.Ordinal))
            return IslemSonucu.Hata("Kendi yönetici yetkinizi kaldıramazsınız.");

        try
        {
            await _raporDeposu.KullaniciRolGuncelleAsync(hedefKullaniciId, temizRol, iptal);
            return IslemSonucu.Tamam(temizRol == KullaniciRolleri.Yonetici
                ? "Kullanıcı yönetici yapıldı."
                : "Kullanıcı öğrenci rolüne çekildi.");
        }
        catch (SqlException ex)
        {
            return IslemSonucu.Hata(HataGunlugu.VeritabaniMesaji(ex));
        }
    }

    public async Task<IslemSonucu> KullaniciEpostaOnaylaAsync(
        string islemYapanRol,
        int hedefKullaniciId,
        bool dogrulandiMi,
        CancellationToken iptal = default)
    {
        if (!string.Equals(islemYapanRol, KullaniciRolleri.Yonetici, StringComparison.OrdinalIgnoreCase))
            return IslemSonucu.Hata("Bu işlem için yönetici yetkisi gerekir.");

        try
        {
            await _raporDeposu.KullaniciEpostaOnaylaAsync(hedefKullaniciId, dogrulandiMi, iptal);
            return IslemSonucu.Tamam(dogrulandiMi ? "Kullanıcı e-postası onaylandı." : "E-posta onayı kaldırıldı.");
        }
        catch (SqlException ex)
        {
            return IslemSonucu.Hata(HataGunlugu.VeritabaniMesaji(ex));
        }
    }

    public async Task<IslemSonucu> IlanDurumGuncelleAsync(
        string islemYapanRol,
        int ilanId,
        string yeniDurum,
        CancellationToken iptal = default)
    {
        if (!string.Equals(islemYapanRol, KullaniciRolleri.Yonetici, StringComparison.OrdinalIgnoreCase))
            return IslemSonucu.Hata("Bu işlem için yönetici yetkisi gerekir.");

        string temizDurum = yeniDurum?.Trim() ?? string.Empty;
        if (temizDurum is not (IlanDurumlari.Aktif or IlanDurumlari.Pasif or IlanDurumlari.Satildi or IlanDurumlari.Kaldirildi))
            return IslemSonucu.Hata("Geçersiz ilan durumu.");

        try
        {
            bool guncellendi = await _raporDeposu.IlanDurumGuncelleAsync(ilanId, temizDurum, iptal);
            return guncellendi
                ? IslemSonucu.Tamam($"İlan durumu '{temizDurum}' olarak güncellendi.")
                : IslemSonucu.Hata("İlan bulunamadı.");
        }
        catch (SqlException ex)
        {
            return IslemSonucu.Hata(HataGunlugu.VeritabaniMesaji(ex));
        }
    }

    public async Task<IslemSonucu<int>> KategoriEkleAsync(string rol, string kategoriAdi, string? aciklama, CancellationToken iptal = default)
    {
        if (!string.Equals(rol, KullaniciRolleri.Yonetici, StringComparison.OrdinalIgnoreCase))
            return IslemSonucu<int>.Hata("Bu işlem için yönetici yetkisi gerekir.");

        if (string.IsNullOrWhiteSpace(kategoriAdi))
            return IslemSonucu<int>.Hata("Kategori adı boş olamaz.");

        try
        {
            int id = await _kategoriDeposu.EkleAsync(kategoriAdi.Trim(), aciklama?.Trim(), "tag", iptal);
            return IslemSonucu<int>.Tamam(id, "Yeni kategori eklendi.");
        }
        catch (SqlException ex)
        {
            return IslemSonucu<int>.Hata(HataGunlugu.VeritabaniMesaji(ex));
        }
    }
}

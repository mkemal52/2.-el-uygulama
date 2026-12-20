namespace MakuPazar.Api.Contracts;

public sealed record KayitRequest(
    string? OgrenciNo,
    string AdSoyad,
    string Eposta,
    string Sifre,
    string Bolum,
    string? Universite,
    bool SozlesmeOnaylandi = false,
    string? SozlesmeVersiyonu = null);

public sealed record EpostaCozumleResponse(
    bool GecerliEduTr,
    string? Universite,
    string? OgrenciNo);

public sealed record KayitResponse(
    bool DogrulamaGerekli,
    string Mesaj,
    KullaniciMeDto? Kullanici,
    string? DevDogrulamaUrl);

public sealed record EpostaDogrulaRequest(string Token);

public sealed record DogrulamaTekrarGonderRequest(string Eposta);

public sealed record SifreSifirlamaIstegiRequest(string Eposta);

public sealed record SifreSifirlaRequest(string Token, string YeniSifre);

public sealed record SifreDegistirRequest(string MevcutSifre, string YeniSifre);

public sealed record GirisRequest(
    string EpostaVeyaOgrenciNo,
    string Sifre);

public sealed record MobilGirisRequest(
    string EpostaVeyaOgrenciNo,
    string Sifre,
    string? CihazBilgisi);

public sealed record MobilRefreshRequest(
    string RefreshToken,
    string? CihazBilgisi);

public sealed record MobilCikisRequest(string RefreshToken);

public sealed record MobilTokenResponse(
    string AccessToken,
    string RefreshToken,
    DateTime AccessTokenBitisUtc,
    KullaniciMeDto Kullanici);

public sealed record IlanOlusturRequest(
    int KategoriId,
    string IlanTuru,
    string Baslik,
    string Aciklama,
    decimal? Fiyat,
    decimal? MaksimumButce,
    string? UrunDurumu,
    string? FotoUrl,
    string? Sehir = null);

public sealed record IlanGuncelleRequest(
    int KategoriId,
    string Baslik,
    string Aciklama,
    decimal? Fiyat,
    decimal? MaksimumButce,
    string? UrunDurumu,
    string IlanDurumu,
    string? FotoUrl,
    bool FotografiKaldir = false,
    string? Sehir = null);

public sealed record KullaniciMeDto(
    int KullaniciId,
    string? OgrenciNo,
    string AdSoyad,
    string Eposta,
    string Universite,
    string Bolum,
    string Rol,
    string? ProfilFotoUrl,
    DateTime KayitTarihi);

public sealed record KategoriDto(
    int KategoriId,
    string KategoriAdi,
    string? Aciklama,
    string? IkonKodu);

public sealed record IlanFotoDto(
    int FotoId,
    string Url,
    bool KapakMi);

public sealed record IlanOzetDto(
    int IlanId,
    int KullaniciId,
    string SaticiAdSoyad,
    string SaticiUniversite,
    string SaticiBolum,
    int KategoriId,
    string KategoriAdi,
    string IlanTuru,
    string Baslik,
    string Aciklama,
    decimal? Fiyat,
    decimal? MaksimumButce,
    string? UrunDurumu,
    string IlanDurumu,
    int GoruntulenmeSayisi,
    DateTime OlusturmaTarihi,
    DateTime? GuncellemeTarihi,
    string? KapakFotoUrl,
    bool FavorideMi,
    string? Sehir = null);

public sealed record IlanDetayDto(
    int IlanId,
    int KullaniciId,
    string SaticiAdSoyad,
    string SaticiUniversite,
    string SaticiBolum,
    int KategoriId,
    string KategoriAdi,
    string IlanTuru,
    string Baslik,
    string Aciklama,
    decimal? Fiyat,
    decimal? MaksimumButce,
    string? UrunDurumu,
    string IlanDurumu,
    int GoruntulenmeSayisi,
    DateTime OlusturmaTarihi,
    DateTime? GuncellemeTarihi,
    string? KapakFotoUrl,
    bool FavorideMi,
    IReadOnlyList<IlanFotoDto> Fotograflar,
    string? SaticiProfilFotoUrl = null,
    string? Sehir = null);

public sealed record SayfaliResponse<T>(
    IReadOnlyList<T> Ogeler,
    int ToplamKayit,
    int Sayfa,
    int SayfaBoyutu,
    int ToplamSayfa);

public sealed record MesajResponse(string Mesaj);

public sealed record IlanOlusturResponse(int IlanId, string Mesaj);

public sealed record FavoriToggleResponse(bool FavorideMi);

public sealed record MedyaYukleResponse(string Url);

// --- Profil ve Satıcı ---

public sealed record ProfilGuncelleRequest(
    string AdSoyad,
    string? OgrenciNo,
    string Universite,
    string Bolum,
    string? ProfilFotoUrl);

public sealed record SaticiProfilOzetiDto(
    int KullaniciId,
    string AdSoyad,
    string Universite,
    string Bolum,
    string? ProfilFotoUrl,
    DateTime KayitTarihi,
    int TamamlananSatisSayisi,
    decimal OrtalamaPuan,
    int DegerlendirmeSayisi);

public sealed record SaticiSiralamasiDto(
    int KullaniciId,
    string AdSoyad,
    string Universite,
    string? Sehir,
    string Bolum,
    string? ProfilFotoUrl,
    int ToplamSatisSayisi,
    decimal ToplamSatisCirosu,
    decimal OrtalamaPuan,
    int DegerlendirmeSayisi);

public sealed record DegerlendirmeDto(
    int DegerlendirmeId,
    int SiparisId,
    int DegerlendirenId,
    string DegerlendirenAdSoyad,
    byte Puan,
    string? Yorum,
    DateTime OlusturmaTarihi,
    int? IlanId,
    string? IlanBaslik,
    decimal? IlanTutar,
    string? IlanKapakFotoUrl);

public sealed record UniversiteDizinOgesiDto(string Ad, string Sehir);

public sealed record UniversiteDiziniDto(
    IReadOnlyList<string> Sehirler,
    IReadOnlyList<UniversiteDizinOgesiDto> Universiteler);

// --- Teklifler ve Akıllı Eşleşmeler ---

public sealed record TeklifGonderRequest(
    int IlanId,
    int? SunulanIlanId,
    decimal TeklifTutari,
    string? Aciklama,
    string? TeslimNoktasi);

public sealed record TeklifYanitlaRequest(bool KabulEt);

public sealed record KarsiTeklifRequest(decimal YeniTutar, string? Aciklama);

public sealed record TeklifOlusturResponse(int TeklifId, string Mesaj);

public sealed record TeklifDto(
    int TeklifId,
    int IlanId,
    string IlanBaslik,
    int IlanSahibiId,
    string IlanSahibiAdSoyad,
    int TeklifVerenId,
    string TeklifVerenAdSoyad,
    int? SunulanIlanId,
    string? SunulanIlanBaslik,
    decimal TeklifTutari,
    string? Aciklama,
    string Durum,
    DateTime OlusturmaTarihi,
    DateTime? YanitTarihi,
    int? SonTeklifVerenId,
    string? SonTeklifVerenAdSoyad,
    string? TeslimNoktasi,
    int KarsiTeklifSayisi,
    int? OlusturulanSiparisId);

public sealed record IlanEslesmeDto(
    int IhtiyacIlanId,
    string IhtiyacBaslik,
    decimal MaksimumButce,
    int ArayanKullaniciId,
    string ArayanAdSoyad,
    int SatisIlanId,
    string SatisBaslik,
    decimal SatisFiyat,
    int SaticiKullaniciId,
    string SaticiAdSoyad,
    string KategoriAdi);

// --- Siparişler ve Değerlendirmeler ---

public sealed record SiparisOlusturRequest(int IlanId, string? TeslimNoktasi);

public sealed record SiparisOlusturResponse(int SiparisId, string Mesaj);

public sealed record SiparisDurumRequest(string YeniDurum);

public sealed record DegerlendirmeEkleRequest(byte Puan, string? Yorum);

public sealed record SiparisDto(
    int SiparisId,
    int IlanId,
    string IlanBaslik,
    int AliciId,
    string AliciAdSoyad,
    int SaticiId,
    string SaticiAdSoyad,
    decimal AnlasilanTutar,
    string TeslimNoktasi,
    string Durum,
    DateTime OlusturmaTarihi,
    DateTime? TamamlanmaTarihi,
    bool DegerlendirildiMi,
    bool AliciOnayladiMi,
    bool SaticiOnayladiMi,
    bool OtomatikOnaylandiMi,
    DateTime? AliciOnayTarihi,
    DateTime? SaticiOnayTarihi,
    DateTime? OnaySonTarihi);

// --- Mesajlar ve Bildirimler ---

public sealed record MesajGonderRequest(int AliciId, int? IlanId, string Icerik);

public sealed record MesajOlusturResponse(int MesajId, string Mesaj);

public sealed record SohbetKisisiDto(
    int KarsiTarafId,
    string KarsiTarafAdSoyad,
    string KarsiTarafBolum,
    string? KarsiTarafProfilFotoUrl,
    DateTime SonMesajTarihi,
    int OkunmamisSayisi,
    string SonMesajIcerik);

public sealed record MesajDto(
    int MesajId,
    int GonderenId,
    string GonderenAdSoyad,
    int AliciId,
    string AliciAdSoyad,
    int? IlanId,
    string? IlanBaslik,
    string Icerik,
    bool OkunduMu,
    DateTime GonderimTarihi);

public sealed record BildirimDto(
    int BildirimId,
    string Baslik,
    string Mesaj,
    string BildirimTuru,
    bool OkunduMu,
    DateTime OlusturmaTarihi);

// --- Yönetici Paneli ---

public sealed record KategoriEkleRequest(string KategoriAdi, string? Aciklama);

public sealed record KategoriOlusturResponse(int KategoriId, string Mesaj);

public sealed record YoneticiGenelIstatistigiDto(
    int ToplamKullanici,
    int AktifIlanSayisi,
    int SatilanIlanSayisi,
    int TamamlananSiparisSayisi,
    decimal ToplamIslemHacmi,
    decimal OrtalamaSatisFiyati,
    decimal EnYuksekSatisFiyati,
    decimal EnDusukSatisFiyati);

public sealed record KategoriIstatistigiDto(
    int KategoriId,
    string KategoriAdi,
    int ToplamIlanSayisi,
    int AktifSatisSayisi,
    int AktifIhtiyacSayisi,
    decimal OrtalamaSatisFiyati,
    decimal EnDusukSatisFiyati,
    decimal EnYuksekSatisFiyati);

public sealed record YoneticiIlanOzetiDto(
    int IlanId,
    string Baslik,
    string IlanTuru,
    string IlanDurumu,
    decimal Tutar,
    int GoruntulenmeSayisi,
    string KategoriAdi,
    string SaticiAdSoyad,
    string? SaticiOgrenciNo,
    DateTime OlusturmaTarihi);

public sealed record YoneticiKullaniciDto(
    int KullaniciId,
    string? OgrenciNo,
    string AdSoyad,
    string Eposta,
    string Universite,
    string Bolum,
    string Rol,
    string? ProfilFotoUrl,
    bool AktifMi,
    bool EpostaDogrulandiMi,
    DateTime KayitTarihi,
    DateTime? KilitBitisTarihiUtc,
    int IlanSayisi);

public sealed record KullaniciDurumRequest(bool AktifMi);

public sealed record KullaniciRolRequest(string Rol);

public sealed record KullaniciEpostaOnayRequest(bool EpostaDogrulandiMi);

public sealed record YoneticiKullaniciGuncelleRequest(
    string AdSoyad,
    string? OgrenciNo,
    string Universite,
    string Bolum);

public sealed record IlanDurumRequest(string IlanDurumu);

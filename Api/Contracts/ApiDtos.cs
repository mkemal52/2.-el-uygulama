namespace MakuPazar.Api.Contracts;

public sealed record KayitRequest(
    string OgrenciNo,
    string AdSoyad,
    string Eposta,
    string Sifre,
    string Bolum,
    string? Universite);

public sealed record GirisRequest(
    string EpostaVeyaOgrenciNo,
    string Sifre);

public sealed record IlanOlusturRequest(
    int KategoriId,
    string IlanTuru,
    string Baslik,
    string Aciklama,
    decimal? Fiyat,
    decimal? MaksimumButce,
    string? UrunDurumu,
    string? FotoUrl);

public sealed record IlanGuncelleRequest(
    int KategoriId,
    string Baslik,
    string Aciklama,
    decimal? Fiyat,
    decimal? MaksimumButce,
    string? UrunDurumu,
    string IlanDurumu,
    string? FotoUrl);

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
    bool FavorideMi);

public sealed record IlanDetayDto(
    int IlanId,
    int KullaniciId,
    string SaticiAdSoyad,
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
    IReadOnlyList<IlanFotoDto> Fotograflar);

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

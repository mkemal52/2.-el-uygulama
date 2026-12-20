export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export interface KullaniciMeDto {
  kullaniciId: number;
  ogrenciNo: string | null;
  adSoyad: string;
  eposta: string;
  universite: string;
  bolum: string;
  rol: string;
  profilFotoUrl: string | null;
  kayitTarihi: string;
}

export interface KategoriDto {
  kategoriId: number;
  kategoriAdi: string;
  aciklama: string | null;
  ikonKodu: string | null;
}

export interface IlanFotoDto {
  fotoId: number;
  url: string;
  kapakMi: boolean;
}

export interface IlanOzetDto {
  ilanId: number;
  kullaniciId: number;
  saticiAdSoyad: string;
  saticiUniversite: string;
  saticiBolum: string;
  kategoriId: number;
  kategoriAdi: string;
  ilanTuru: 'SATIS' | 'IHTIYAC';
  baslik: string;
  aciklama: string;
  fiyat: number | null;
  maksimumButce: number | null;
  urunDurumu: string | null;
  ilanDurumu: string;
  goruntulenmeSayisi: number;
  olusturmaTarihi: string;
  guncellemeTarihi: string | null;
  kapakFotoUrl: string | null;
  favorideMi: boolean;
  sehir?: string | null;
}

export interface IlanDetayDto extends IlanOzetDto {
  fotograflar: IlanFotoDto[];
  saticiProfilFotoUrl?: string | null;
}

export interface SayfaliResponse<T> {
  ogeler: T[];
  toplamKayit: number;
  sayfa: number;
  sayfaBoyutu: number;
  toplamSayfa: number;
}

export interface KayitPayload {
  ogrenciNo: string;
  adSoyad: string;
  eposta: string;
  sifre: string;
  bolum: string;
  universite?: string;
  sozlesmeOnaylandi: boolean;
  sozlesmeVersiyonu: string;
}

export interface KayitResponse {
  dogrulamaGerekli: boolean;
  mesaj: string;
  kullanici: KullaniciMeDto | null;
  devDogrulamaUrl: string | null;
}

export interface EpostaCozumleResponse {
  gecerliEduTr: boolean;
  universite: string | null;
  ogrenciNo: string | null;
}

export interface GirisPayload {
  epostaVeyaOgrenciNo: string;
  sifre: string;
}

export interface IlanFiltreParams {
  q?: string;
  kategoriId?: number;
  kategoriIdler?: number[];
  tur?: string;
  durum?: string;
  minFiyat?: number;
  maxFiyat?: number;
  universite?: string;
  sehirler?: string[];
  siralama?: string;
  sayfa?: number;
  sayfaBoyutu?: number;
}

export interface IlanOlusturPayload {
  kategoriId: number;
  ilanTuru: 'SATIS' | 'IHTIYAC';
  baslik: string;
  aciklama: string;
  fiyat: number | null;
  maksimumButce: number | null;
  urunDurumu: string | null;
  fotoUrl: string | null;
  sehir?: string | null;
}

export interface IlanGuncellePayload {
  kategoriId: number;
  baslik: string;
  aciklama: string;
  fiyat: number | null;
  maksimumButce: number | null;
  urunDurumu: string | null;
  ilanDurumu: string;
  fotoUrl: string | null;
  fotografiKaldir?: boolean;
  sehir?: string | null;
}

export interface ProfilGuncellePayload {
  adSoyad: string;
  ogrenciNo: string | null;
  universite: string;
  bolum: string;
  profilFotoUrl: string | null;
}

export interface SaticiProfilOzetiDto {
  kullaniciId: number;
  adSoyad: string;
  universite: string;
  bolum: string;
  profilFotoUrl: string | null;
  kayitTarihi: string;
  tamamlananSatisSayisi: number;
  ortalamaPuan: number;
  degerlendirmeSayisi: number;
}

export interface SaticiSiralamasiDto {
  kullaniciId: number;
  adSoyad: string;
  universite: string;
  sehir: string | null;
  bolum: string;
  profilFotoUrl: string | null;
  toplamSatisSayisi: number;
  toplamSatisCirosu: number;
  ortalamaPuan: number;
  degerlendirmeSayisi: number;
}

export interface DegerlendirmeDto {
  degerlendirmeId: number;
  siparisId: number;
  degerlendirenId: number;
  degerlendirenAdSoyad: string;
  puan: number;
  yorum: string | null;
  olusturmaTarihi: string;
  ilanId: number | null;
  ilanBaslik: string | null;
  ilanTutar: number | null;
  ilanKapakFotoUrl: string | null;
}

export interface UniversiteDizinOgesiDto {
  ad: string;
  sehir: string;
}

export interface UniversiteDiziniDto {
  sehirler: string[];
  universiteler: UniversiteDizinOgesiDto[];
}

export interface TeklifGonderPayload {
  ilanId: number;
  sunulanIlanId?: number | null;
  teklifTutari: number;
  aciklama?: string | null;
  teslimNoktasi?: string | null;
}

export interface TeklifDto {
  teklifId: number;
  ilanId: number;
  ilanBaslik: string;
  ilanSahibiId: number;
  ilanSahibiAdSoyad: string;
  teklifVerenId: number;
  teklifVerenAdSoyad: string;
  sunulanIlanId: number | null;
  sunulanIlanBaslik: string | null;
  teklifTutari: number;
  aciklama: string | null;
  durum: string;
  olusturmaTarihi: string;
  yanitTarihi: string | null;
  sonTeklifVerenId: number | null;
  sonTeklifVerenAdSoyad: string | null;
  teslimNoktasi: string | null;
  karsiTeklifSayisi: number;
  olusturulanSiparisId: number | null;
}

export interface IlanEslesmeDto {
  ihtiyacIlanId: number;
  ihtiyacBaslik: string;
  maksimumButce: number;
  arayanKullaniciId: number;
  arayanAdSoyad: string;
  satisIlanId: number;
  satisBaslik: string;
  satisFiyat: number;
  saticiKullaniciId: number;
  saticiAdSoyad: string;
  kategoriAdi: string;
}

export interface SiparisDto {
  siparisId: number;
  ilanId: number;
  ilanBaslik: string;
  aliciId: number;
  aliciAdSoyad: string;
  saticiId: number;
  saticiAdSoyad: string;
  anlasilanTutar: number;
  teslimNoktasi: string;
  durum: string;
  olusturmaTarihi: string;
  tamamlanmaTarihi: string | null;
  degerlendirildiMi: boolean;
  aliciOnayladiMi: boolean;
  saticiOnayladiMi: boolean;
  otomatikOnaylandiMi: boolean;
  aliciOnayTarihi: string | null;
  saticiOnayTarihi: string | null;
  onaySonTarihi: string | null;
}

export interface SohbetKisisiDto {
  karsiTarafId: number;
  karsiTarafAdSoyad: string;
  karsiTarafBolum: string;
  karsiTarafProfilFotoUrl: string | null;
  sonMesajTarihi: string;
  okunmamisSayisi: number;
  sonMesajIcerik: string;
}

export interface MesajDto {
  mesajId: number;
  gonderenId: number;
  gonderenAdSoyad: string;
  aliciId: number;
  aliciAdSoyad: string;
  ilanId: number | null;
  ilanBaslik: string | null;
  icerik: string;
  okunduMu: boolean;
  gonderimTarihi: string;
}

export interface BildirimDto {
  bildirimId: number;
  baslik: string;
  mesaj: string;
  bildirimTuru: string;
  okunduMu: boolean;
  olusturmaTarihi: string;
}

export interface YoneticiGenelIstatistigiDto {
  toplamKullanici: number;
  aktifIlanSayisi: number;
  satilanIlanSayisi: number;
  tamamlananSiparisSayisi: number;
  toplamIslemHacmi: number;
  ortalamaSatisFiyati: number;
  enYuksekSatisFiyati: number;
  enDusukSatisFiyati: number;
}

export interface KategoriIstatistigiDto {
  kategoriId: number;
  kategoriAdi: string;
  toplamIlanSayisi: number;
  aktifSatisSayisi: number;
  aktifIhtiyacSayisi: number;
  ortalamaSatisFiyati: number;
  enDusukSatisFiyati: number;
  enYuksekSatisFiyati: number;
}

export interface YoneticiIlanOzetiDto {
  ilanId: number;
  baslik: string;
  ilanTuru: string;
  ilanDurumu: string;
  tutar: number;
  goruntulenmeSayisi: number;
  kategoriAdi: string;
  saticiAdSoyad: string;
  saticiOgrenciNo: string | null;
  olusturmaTarihi: string;
}

export interface YoneticiKullaniciDto {
  kullaniciId: number;
  ogrenciNo: string | null;
  adSoyad: string;
  eposta: string;
  universite: string;
  bolum: string;
  rol: 'Ogrenci' | 'Yonetici' | string;
  profilFotoUrl: string | null;
  aktifMi: boolean;
  epostaDogrulandiMi: boolean;
  kayitTarihi: string;
  kilitBitisTarihiUtc: string | null;
  ilanSayisi: number;
}

export interface YoneticiKullaniciGuncellePayload {
  adSoyad: string;
  ogrenciNo: string | null;
  universite: string;
  bolum: string;
}

async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set('X-MakuPazar-Client', 'web');

  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  if (!isFormData && options.body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(path, {
    ...options,
    headers,
    credentials: 'include',
  });

  if (!response.ok) {
    let message = `İstek başarısız (${response.status}).`;
    try {
      const data = await response.json();
      if (typeof data?.detail === 'string' && data.detail.trim()) {
        message = data.detail;
      } else if (typeof data?.mesaj === 'string' && data.mesaj.trim()) {
        message = data.mesaj;
      } else if (typeof data?.title === 'string' && data.title.trim()) {
        message = data.title;
      }
    } catch {
      // JSON gövdesi yoksa varsayılan durum mesajını koru.
    }
    throw new ApiError(message, response.status);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export const authApi = {
  me: () => apiFetch<KullaniciMeDto>('/api/v1/auth/me'),
  login: (payload: GirisPayload) =>
    apiFetch<KullaniciMeDto>('/api/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  register: (payload: KayitPayload) =>
    apiFetch<KayitResponse>('/api/v1/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  resolveEmail: (eposta: string) =>
    apiFetch<EpostaCozumleResponse>(
      `/api/v1/auth/resolve-email?eposta=${encodeURIComponent(eposta)}`
    ),
  verifyEmail: (token: string) =>
    apiFetch<{ mesaj: string }>('/api/v1/auth/verify-email', {
      method: 'POST',
      body: JSON.stringify({ token }),
    }),
  resendVerification: (eposta: string) =>
    apiFetch<{ mesaj: string; devDogrulamaUrl: string | null }>(
      '/api/v1/auth/resend-verification',
      {
        method: 'POST',
        body: JSON.stringify({ eposta }),
      }
    ),
  logout: () =>
    apiFetch<{ mesaj: string }>('/api/v1/auth/logout', {
      method: 'POST',
    }),
  forgotPassword: (eposta: string) =>
    apiFetch<{ mesaj: string; devSifirlamaUrl: string | null }>(
      '/api/v1/auth/forgot-password',
      {
        method: 'POST',
        body: JSON.stringify({ eposta }),
      }
    ),
  resetPassword: (token: string, yeniSifre: string) =>
    apiFetch<{ mesaj: string }>('/api/v1/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ token, yeniSifre }),
    }),
  changePassword: (mevcutSifre: string, yeniSifre: string) =>
    apiFetch<{ mesaj: string }>('/api/v1/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ mevcutSifre, yeniSifre }),
    }),
};

export const categoriesApi = {
  list: () => apiFetch<KategoriDto[]>('/api/v1/categories'),
};

export const universitiesApi = {
  list: () => apiFetch<string[]>('/api/v1/universities'),
  directory: () => apiFetch<UniversiteDiziniDto>('/api/v1/universities/directory'),
};

export const listingsApi = {
  list: (params: IlanFiltreParams) => {
    const sp = new URLSearchParams();
    if (params.q) sp.set('q', params.q);
    if (params.kategoriId) sp.set('kategoriId', String(params.kategoriId));
    if (params.kategoriIdler && params.kategoriIdler.length > 0) {
      sp.set('kategoriIdler', params.kategoriIdler.join(','));
    }
    if (params.tur) sp.set('tur', params.tur);
    if (params.durum) sp.set('durum', params.durum);
    if (params.minFiyat !== undefined) sp.set('minFiyat', String(params.minFiyat));
    if (params.maxFiyat !== undefined) sp.set('maxFiyat', String(params.maxFiyat));
    if (params.universite) sp.set('universite', params.universite);
    if (params.sehirler && params.sehirler.length > 0) sp.set('sehirler', params.sehirler.join(','));
    if (params.siralama) sp.set('siralama', params.siralama);
    if (params.sayfa) sp.set('sayfa', String(params.sayfa));
    if (params.sayfaBoyutu) sp.set('sayfaBoyutu', String(params.sayfaBoyutu));
    const qs = sp.toString();
    return apiFetch<SayfaliResponse<IlanOzetDto>>(`/api/v1/listings${qs ? `?${qs}` : ''}`);
  },
  get: (id: number) => apiFetch<IlanDetayDto>(`/api/v1/listings/${id}`),
  create: (payload: IlanOlusturPayload) =>
    apiFetch<{ ilanId: number; mesaj: string }>('/api/v1/listings', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  update: (id: number, payload: IlanGuncellePayload) =>
    apiFetch<{ mesaj: string }>(`/api/v1/listings/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  remove: (id: number) =>
    apiFetch<{ mesaj: string }>(`/api/v1/listings/${id}`, {
      method: 'DELETE',
    }),
};

export const favoritesApi = {
  list: () => apiFetch<IlanOzetDto[]>('/api/v1/favorites'),
  toggle: (ilanId: number) =>
    apiFetch<{ favorideMi: boolean }>(`/api/v1/favorites/${ilanId}/toggle`, {
      method: 'POST',
    }),
};

export const profileApi = {
  update: (payload: ProfilGuncellePayload) =>
    apiFetch<KullaniciMeDto>('/api/v1/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  listings: (durumGrubu: 'Aktif' | 'Gecmis' | 'Tumu' = 'Tumu') =>
    apiFetch<IlanOzetDto[]>(`/api/v1/profile/listings?durumGrubu=${durumGrubu}`),
  summary: () => apiFetch<SaticiProfilOzetiDto>('/api/v1/profile/summary'),
};

export const sellersApi = {
  leaderboard: () => apiFetch<SaticiSiralamasiDto[]>('/api/v1/leaderboard'),
  get: (id: number) => apiFetch<SaticiProfilOzetiDto>(`/api/v1/sellers/${id}`),
  listings: (id: number) => apiFetch<IlanOzetDto[]>(`/api/v1/sellers/${id}/listings`),
  reviews: (id: number) => apiFetch<DegerlendirmeDto[]>(`/api/v1/sellers/${id}/reviews`),
};

export const offersApi = {
  list: () => apiFetch<TeklifDto[]>('/api/v1/offers'),
  create: (payload: TeklifGonderPayload) =>
    apiFetch<{ teklifId: number; mesaj: string }>('/api/v1/offers', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  respond: (id: number, kabulEt: boolean) =>
    apiFetch<{ mesaj: string }>(`/api/v1/offers/${id}/respond`, {
      method: 'POST',
      body: JSON.stringify({ kabulEt }),
    }),
  counter: (id: number, yeniTutar: number, aciklama?: string) =>
    apiFetch<{ mesaj: string }>(`/api/v1/offers/${id}/counter`, {
      method: 'POST',
      body: JSON.stringify({ yeniTutar, aciklama: aciklama || null }),
    }),
};

export const matchesApi = {
  list: () => apiFetch<IlanEslesmeDto[]>('/api/v1/matches'),
};

export const ordersApi = {
  list: () => apiFetch<SiparisDto[]>('/api/v1/orders'),
  create: (ilanId: number, teslimNoktasi?: string) =>
    apiFetch<{ siparisId: number; mesaj: string }>('/api/v1/orders', {
      method: 'POST',
      body: JSON.stringify({ ilanId, teslimNoktasi: teslimNoktasi || null }),
    }),
  approve: (id: number) =>
    apiFetch<{ mesaj: string }>(`/api/v1/orders/${id}/approve`, {
      method: 'POST',
    }),
  updateStatus: (id: number, yeniDurum: 'Tamamlandi' | 'IptalEdildi') =>
    apiFetch<{ mesaj: string }>(`/api/v1/orders/${id}/status`, {
      method: 'POST',
      body: JSON.stringify({ yeniDurum }),
    }),
  review: (id: number, puan: number, yorum?: string) =>
    apiFetch<{ mesaj: string }>(`/api/v1/orders/${id}/review`, {
      method: 'POST',
      body: JSON.stringify({ puan, yorum: yorum || null }),
    }),
};

export const messagesApi = {
  conversations: () => apiFetch<SohbetKisisiDto[]>('/api/v1/messages/conversations'),
  history: (otherUserId: number) => apiFetch<MesajDto[]>(`/api/v1/messages/${otherUserId}`),
  send: (aliciId: number, icerik: string, ilanId?: number | null) =>
    apiFetch<{ mesajId: number; mesaj: string }>('/api/v1/messages', {
      method: 'POST',
      body: JSON.stringify({ aliciId, ilanId: ilanId ?? null, icerik }),
    }),
  deleteMessage: (mesajId: number) =>
    apiFetch<{ mesaj: string }>(`/api/v1/messages/${mesajId}`, {
      method: 'DELETE',
    }),
  deleteConversation: (otherUserId: number) =>
    apiFetch<{ mesaj: string }>(`/api/v1/messages/conversations/${otherUserId}`, {
      method: 'DELETE',
    }),
};

export const notificationsApi = {
  list: () => apiFetch<BildirimDto[]>('/api/v1/notifications'),
  markRead: (id?: number) =>
    apiFetch<{ mesaj: string }>(
      `/api/v1/notifications/read${id !== undefined ? `?id=${id}` : ''}`,
      { method: 'POST' }
    ),
};

export const adminApi = {
  stats: () => apiFetch<YoneticiGenelIstatistigiDto>('/api/v1/admin/stats'),
  categoryStats: () => apiFetch<KategoriIstatistigiDto[]>('/api/v1/admin/categories/stats'),
  createCategory: (kategoriAdi: string, aciklama?: string) =>
    apiFetch<{ kategoriId: number; mesaj: string }>('/api/v1/admin/categories', {
      method: 'POST',
      body: JSON.stringify({ kategoriAdi, aciklama: aciklama || null }),
    }),
  listings: () => apiFetch<YoneticiIlanOzetiDto[]>('/api/v1/admin/listings'),
  setListingStatus: (id: number, ilanDurumu: 'Aktif' | 'Pasif' | 'Kaldirildi') =>
    apiFetch<{ mesaj: string }>(`/api/v1/admin/listings/${id}/status`, {
      method: 'POST',
      body: JSON.stringify({ ilanDurumu }),
    }),
  users: () => apiFetch<YoneticiKullaniciDto[]>('/api/v1/admin/users'),
  updateUser: (id: number, payload: YoneticiKullaniciGuncellePayload) =>
    apiFetch<{ mesaj: string }>(`/api/v1/admin/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  setUserStatus: (id: number, aktifMi: boolean) =>
    apiFetch<{ mesaj: string }>(`/api/v1/admin/users/${id}/status`, {
      method: 'POST',
      body: JSON.stringify({ aktifMi }),
    }),
  setUserRole: (id: number, rol: 'Ogrenci' | 'Yonetici') =>
    apiFetch<{ mesaj: string }>(`/api/v1/admin/users/${id}/role`, {
      method: 'POST',
      body: JSON.stringify({ rol }),
    }),
  setUserEmailVerified: (id: number, epostaDogrulandiMi: boolean) =>
    apiFetch<{ mesaj: string }>(`/api/v1/admin/users/${id}/verify-email`, {
      method: 'POST',
      body: JSON.stringify({ epostaDogrulandiMi }),
    }),
};

export const mediaApi = {
  upload: (file: File) => {
    const fd = new FormData();
    fd.append('dosya', file);
    return apiFetch<{ url: string }>('/api/v1/media/upload', {
      method: 'POST',
      body: fd,
    });
  },
};

const tryFormatter = new Intl.NumberFormat('tr-TR', {
  style: 'currency',
  currency: 'TRY',
  maximumFractionDigits: 2,
});

export function formatTRY(value: number | null | undefined): string {
  if (value === null || value === undefined) return '—';
  return tryFormatter.format(value);
}

export function formatTurkishDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('tr-TR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatTurkishDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('tr-TR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function urunDurumuLabel(kod: string | null): string {
  switch (kod) {
    case 'Sifir':
      return 'Sıfır';
    case 'YeniGibi':
      return 'Yeni Gibi';
    case 'Iyi':
      return 'İyi';
    case 'Orta':
      return 'Orta';
    default:
      return 'Belirtilmedi';
  }
}

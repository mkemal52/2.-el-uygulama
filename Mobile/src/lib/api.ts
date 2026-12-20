import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { getApiBaseUrl } from './config';

const ACCESS_TOKEN_KEY = 'ogrencidenn_access_token';
const REFRESH_TOKEN_KEY = 'ogrencidenn_refresh_token';

let memAccessToken: string | null = null;
let memRefreshToken: string | null = null;
let refreshInFlight: Promise<boolean> | null = null;

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export async function loadTokens(): Promise<{ accessToken: string | null; refreshToken: string | null }> {
  if (memAccessToken && memRefreshToken) {
    return { accessToken: memAccessToken, refreshToken: memRefreshToken };
  }
  try {
    const [a, r] = await Promise.all([
      SecureStore.getItemAsync(ACCESS_TOKEN_KEY),
      SecureStore.getItemAsync(REFRESH_TOKEN_KEY),
    ]);
    memAccessToken = a;
    memRefreshToken = r;
    return { accessToken: a, refreshToken: r };
  } catch {
    return { accessToken: null, refreshToken: null };
  }
}

export async function saveTokens(accessToken: string, refreshToken: string): Promise<void> {
  memAccessToken = accessToken;
  memRefreshToken = refreshToken;
  try {
    await Promise.all([
      SecureStore.setItemAsync(ACCESS_TOKEN_KEY, accessToken),
      SecureStore.setItemAsync(REFRESH_TOKEN_KEY, refreshToken),
    ]);
  } catch {}
}

export async function clearTokens(): Promise<void> {
  memAccessToken = null;
  memRefreshToken = null;
  try {
    await Promise.all([
      SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY),
      SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY),
    ]);
  } catch {}
}

export function getDeviceLabel(): string {
  return `Ogrencidenn-${Platform.OS}`;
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

export interface MobilTokenResponse {
  accessToken: string;
  refreshToken: string;
  accessTokenBitisUtc: string;
  kullanici: KullaniciMeDto;
}

export interface KategoriDto {
  kategoriId: number;
  kategoriAdi: string;
  aciklama: string | null;
  ikonKodu: string | null;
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
  fotograflar: { fotoId: number; url: string; kapakMi: boolean }[];
  saticiProfilFotoUrl?: string | null;
}

export interface SayfaliResponse<T> {
  ogeler: T[];
  toplamKayit: number;
  sayfa: number;
  sayfaBoyutu: number;
  toplamSayfa: number;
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

export interface TeklifDto {
  teklifId: number;
  ilanId: number;
  ilanBaslik: string;
  ilanSahibiId: number;
  ilanSahibiAdSoyad: string;
  teklifVerenId: number;
  teklifVerenAdSoyad: string;
  teklifTutari: number;
  aciklama: string | null;
  teslimNoktasi: string | null;
  durum: string;
  olusturmaTarihi: string;
  sonTeklifVerenId: number | null;
  sonTeklifVerenAdSoyad: string | null;
  karsiTeklifSayisi: number;
  olusturulanSiparisId: number | null;
}

export interface IlanEslesmeDto {
  ihtiyacIlanId: number;
  ihtiyacBaslik: string;
  maksimumButce: number;
  arayanAdSoyad: string;
  satisIlanId: number;
  satisBaslik: string;
  satisFiyat: number;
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
  degerlendirildiMi: boolean;
  aliciOnayladiMi: boolean;
  saticiOnayladiMi: boolean;
  otomatikOnaylandiMi: boolean;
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

async function tryRefreshTokens(): Promise<boolean> {
  if (refreshInFlight) return refreshInFlight;

  refreshInFlight = (async () => {
    try {
      const { refreshToken } = await loadTokens();
      if (!refreshToken) return false;
      const base = await getApiBaseUrl();
      const resp = await fetch(`${base}/api/v1/auth/mobile/refresh`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-MakuPazar-Client': 'mobile',
        },
        body: JSON.stringify({
          refreshToken,
          cihazBilgisi: getDeviceLabel(),
        }),
      });
      if (!resp.ok) {
        await clearTokens();
        return false;
      }
      const data = (await resp.json()) as MobilTokenResponse;
      await saveTokens(data.accessToken, data.refreshToken);
      return true;
    } catch {
      return false;
    } finally {
      refreshInFlight = null;
    }
  })();

  return refreshInFlight;
}

async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  retryOn401 = true
): Promise<T> {
  const base = await getApiBaseUrl();
  const { accessToken } = await loadTokens();
  const headers = new Headers(options.headers);
  headers.set('X-MakuPazar-Client', 'mobile');
  if (accessToken) {
    headers.set('Authorization', `Bearer ${accessToken}`);
  }

  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  if (!isFormData && options.body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(`${base}${path}`, {
    ...options,
    headers,
  });

  if (response.status === 401 && retryOn401 && !path.startsWith('/api/v1/auth/mobile/')) {
    const refreshed = await tryRefreshTokens();
    if (refreshed) {
      return apiFetch<T>(path, options, false);
    }
  }

  if (!response.ok) {
    let message = `İstek başarısız (${response.status}).`;
    try {
      const data = await response.json();
      if (typeof data?.detail === 'string' && data.detail.trim()) message = data.detail;
      else if (typeof data?.mesaj === 'string' && data.mesaj.trim()) message = data.mesaj;
      else if (typeof data?.title === 'string' && data.title.trim()) message = data.title;
    } catch {}
    throw new ApiError(message, response.status);
  }

  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export const authApi = {
  me: () => apiFetch<KullaniciMeDto>('/api/v1/auth/me'),
  mobileLogin: (epostaVeyaOgrenciNo: string, sifre: string) =>
    apiFetch<MobilTokenResponse>(
      '/api/v1/auth/mobile/login',
      {
        method: 'POST',
        body: JSON.stringify({
          epostaVeyaOgrenciNo,
          sifre,
          cihazBilgisi: getDeviceLabel(),
        }),
      },
      false
    ),
  mobileLogout: async () => {
    const { refreshToken } = await loadTokens();
    if (!refreshToken) return;
    try {
      await apiFetch(
        '/api/v1/auth/mobile/logout',
        {
          method: 'POST',
          body: JSON.stringify({ refreshToken }),
        },
        false
      );
    } catch {}
  },
  register: (payload: {
    ogrenciNo: string;
    adSoyad: string;
    eposta: string;
    sifre: string;
    bolum: string;
    universite?: string;
    sozlesmeOnaylandi: boolean;
    sozlesmeVersiyonu: string;
  }) =>
    apiFetch<KayitResponse>(
      '/api/v1/auth/register',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      false
    ),
  resolveEmail: (eposta: string) =>
    apiFetch<EpostaCozumleResponse>(
      `/api/v1/auth/resolve-email?eposta=${encodeURIComponent(eposta)}`,
      {},
      false
    ),
  forgotPassword: (eposta: string) =>
    apiFetch<{ mesaj: string; devSifirlamaUrl: string | null }>(
      '/api/v1/auth/forgot-password',
      {
        method: 'POST',
        body: JSON.stringify({ eposta }),
      },
      false
    ),
};

export const categoriesApi = {
  list: () => apiFetch<KategoriDto[]>('/api/v1/categories'),
};

export interface UniversiteDiziniDto {
  sehirler: string[];
  universiteler: { ad: string; sehir: string }[];
}

export const universitiesApi = {
  list: () => apiFetch<string[]>('/api/v1/universities'),
  directory: () => apiFetch<UniversiteDiziniDto>('/api/v1/universities/directory'),
};

export const listingsApi = {
  list: (params: {
    q?: string;
    kategoriId?: number;
    kategoriIdler?: number[];
    tur?: string;
    universite?: string;
    sehirler?: string[];
    sayfa?: number;
    sayfaBoyutu?: number;
  }) => {
    const sp = new URLSearchParams();
    if (params.q) sp.set('q', params.q);
    if (params.kategoriId) sp.set('kategoriId', String(params.kategoriId));
    if (params.kategoriIdler && params.kategoriIdler.length > 0) {
      sp.set('kategoriIdler', params.kategoriIdler.join(','));
    }
    if (params.tur) sp.set('tur', params.tur);
    if (params.universite) sp.set('universite', params.universite);
    if (params.sehirler && params.sehirler.length > 0) sp.set('sehirler', params.sehirler.join(','));
    if (params.sayfa) sp.set('sayfa', String(params.sayfa));
    if (params.sayfaBoyutu) sp.set('sayfaBoyutu', String(params.sayfaBoyutu));
    const qs = sp.toString();
    return apiFetch<SayfaliResponse<IlanOzetDto>>(`/api/v1/listings${qs ? `?${qs}` : ''}`);
  },
  get: (id: number) => apiFetch<IlanDetayDto>(`/api/v1/listings/${id}`),
  create: (payload: {
    kategoriId: number;
    ilanTuru: 'SATIS' | 'IHTIYAC';
    baslik: string;
    aciklama: string;
    fiyat: number | null;
    maksimumButce: number | null;
    urunDurumu: string | null;
    fotoUrl: string | null;
    sehir?: string | null;
  }) =>
    apiFetch<{ ilanId: number; mesaj: string }>('/api/v1/listings', {
      method: 'POST',
      body: JSON.stringify(payload),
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
  summary: () => apiFetch<SaticiProfilOzetiDto>('/api/v1/profile/summary'),
  updatePhoto: (user: KullaniciMeDto, profilFotoUrl: string) =>
    apiFetch<KullaniciMeDto>('/api/v1/profile', {
      method: 'PUT',
      body: JSON.stringify({
        adSoyad: user.adSoyad,
        ogrenciNo: user.ogrenciNo,
        universite: user.universite,
        bolum: user.bolum,
        profilFotoUrl,
      }),
    }),
};

export const offersApi = {
  list: () => apiFetch<TeklifDto[]>('/api/v1/offers'),
  create: (payload: { ilanId: number; teklifTutari: number; aciklama?: string }) =>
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
    apiFetch<{ mesaj: string }>(`/api/v1/orders/${id}/approve`, { method: 'POST' }),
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

export const mediaApi = {
  upload: (uri: string, mimeType = 'image/jpeg', fileName = 'photo.jpg') => {
    const fd = new FormData();
    fd.append('dosya', { uri, name: fileName, type: mimeType } as unknown as Blob);
    return apiFetch<{ url: string }>('/api/v1/media/upload', {
      method: 'POST',
      body: fd,
    });
  },
};

export function formatTRY(value: number | null | undefined): string {
  if (value === null || value === undefined) return '—';
  return `${new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 2 }).format(value)} ₺`;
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
      return '';
  }
}

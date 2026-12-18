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
}

export interface IlanDetayDto extends IlanOzetDto {
  fotograflar: IlanFotoDto[];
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
}

export interface GirisPayload {
  epostaVeyaOgrenciNo: string;
  sifre: string;
}

export interface IlanFiltreParams {
  q?: string;
  kategoriId?: number;
  tur?: string;
  durum?: string;
  minFiyat?: number;
  maxFiyat?: number;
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
    apiFetch<KullaniciMeDto>('/api/v1/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  logout: () =>
    apiFetch<{ mesaj: string }>('/api/v1/auth/logout', {
      method: 'POST',
    }),
};

export const categoriesApi = {
  list: () => apiFetch<KategoriDto[]>('/api/v1/categories'),
};

export const listingsApi = {
  list: (params: IlanFiltreParams) => {
    const sp = new URLSearchParams();
    if (params.q) sp.set('q', params.q);
    if (params.kategoriId) sp.set('kategoriId', String(params.kategoriId));
    if (params.tur) sp.set('tur', params.tur);
    if (params.durum) sp.set('durum', params.durum);
    if (params.minFiyat !== undefined) sp.set('minFiyat', String(params.minFiyat));
    if (params.maxFiyat !== undefined) sp.set('maxFiyat', String(params.maxFiyat));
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

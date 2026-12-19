import * as SecureStore from 'expo-secure-store';

const API_URL_KEY = 'ogrencidenn_api_url';
export const DEFAULT_API_URL =
  process.env.EXPO_PUBLIC_API_URL || 'https://par-feel-suffering-confident.trycloudflare.com';

let cachedApiUrl: string | null = null;

export function normalizeApiUrl(raw: string): string {
  return raw.trim().replace(/\/+$/, '');
}

export async function getApiBaseUrl(): Promise<string> {
  if (cachedApiUrl) return cachedApiUrl;
  try {
    const saved = await SecureStore.getItemAsync(API_URL_KEY);
    if (saved && saved.trim()) {
      cachedApiUrl = normalizeApiUrl(saved);
      return cachedApiUrl;
    }
  } catch {}
  cachedApiUrl = normalizeApiUrl(DEFAULT_API_URL);
  return cachedApiUrl;
}

export async function setApiBaseUrl(url: string): Promise<string> {
  const clean = normalizeApiUrl(url) || normalizeApiUrl(DEFAULT_API_URL);
  cachedApiUrl = clean;
  try {
    await SecureStore.setItemAsync(API_URL_KEY, clean);
  } catch {}
  return clean;
}

export function getCachedApiBaseUrl(): string {
  return cachedApiUrl ?? normalizeApiUrl(DEFAULT_API_URL);
}

export function resolveMediaUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  const base = getCachedApiBaseUrl();
  return `${base}${path.startsWith('/') ? '' : '/'}${path}`;
}

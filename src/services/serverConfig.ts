import Constants from 'expo-constants';
import { safeStorage } from './safeStorage';
import axios from 'axios';
import { Platform } from 'react-native';
import type { ApiResponse, HealthResponseData } from '../types/contract';

const STORAGE_KEY_SERVER_URL = '@alada/server_base_url';
const LEGACY_STALE_DEFAULT = 'http://192.168.1.100:4000';
const FALLBACK_LAN_URL = 'http://192.168.0.176:4000';

/**
 * Extracts the laptop's LAN IP automatically from Expo Metro hostUri (in Expo Go)
 * or browser hostname (on Web), so the app connects even when Wi-Fi IP changes.
 */
function detectDefaultServerUrl(): string {
  if (Platform.OS === 'web') {
    const host =
      typeof window !== 'undefined' && window.location?.hostname
        ? window.location.hostname
        : 'localhost';
    return `http://${host}:4000`;
  }

  const hostUri =
    Constants.expoConfig?.hostUri ??
    (Constants as unknown as { manifest2?: { extra?: { expoGo?: { debuggerHost?: string } } } })
      .manifest2?.extra?.expoGo?.debuggerHost ??
    (Constants as unknown as { manifest?: { debuggerHost?: string } }).manifest?.debuggerHost;

  if (hostUri && typeof hostUri === 'string') {
    const host = hostUri.split(':')[0]?.trim();
    if (host && host !== 'localhost' && host !== '127.0.0.1') {
      return `http://${host}:4000`;
    }
  }

  return FALLBACK_LAN_URL;
}

/**
 * Auto-detected LAN IP for physical phones via Expo Go.
 * Editable anytime from Splash/Login gear button or Settings screen.
 */
export const DEFAULT_SERVER_BASE_URL = detectDefaultServerUrl();

export const SERVER_URL_PRESETS = [
  { label: `Wi-Fi LAN (Awto)`, url: DEFAULT_SERVER_BASE_URL },
  { label: 'Android Emulýator', url: 'http://10.0.2.2:4000' },
  { label: 'Ýerli serwer (Web / iOS Sim)', url: 'http://localhost:4000' },
] as const;

let cachedServerUrl: string = DEFAULT_SERVER_BASE_URL;
const listeners = new Set<(url: string) => void>();

export function normalizeServerUrl(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, '');
  if (!trimmed) return DEFAULT_SERVER_BASE_URL;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `http://${trimmed}`;
}

export function getServerBaseUrlSync(): string {
  return cachedServerUrl;
}

export async function loadServerBaseUrl(): Promise<string> {
  try {
    const saved = await safeStorage.getItem(STORAGE_KEY_SERVER_URL);
    if (saved && saved.trim().length > 0) {
      const normalized = normalizeServerUrl(saved);
      if (normalized === LEGACY_STALE_DEFAULT) {
        cachedServerUrl = DEFAULT_SERVER_BASE_URL;
        await safeStorage.setItem(STORAGE_KEY_SERVER_URL, cachedServerUrl);
      } else {
        cachedServerUrl = normalized;
      }
    }
  } catch {
    // Keep default URL if storage is unavailable
  }
  return cachedServerUrl;
}

export async function setServerBaseUrl(url: string): Promise<string> {
  const normalized = normalizeServerUrl(url);
  cachedServerUrl = normalized;
  try {
    await safeStorage.setItem(STORAGE_KEY_SERVER_URL, normalized);
  } catch {
    // Ignore storage failure
  }
  listeners.forEach((cb) => cb(normalized));
  return normalized;
}

export function subscribeServerUrl(listener: (url: string) => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export interface HealthPingResult {
  ok: boolean;
  latencyMs: number;
  url: string;
  data?: HealthResponseData;
  errorMessage?: string;
}

export async function pingServerHealth(customUrl?: string): Promise<HealthPingResult> {
  const targetUrl = normalizeServerUrl(customUrl ?? cachedServerUrl);
  const startedAt = Date.now();
  try {
    const res = await axios.get<ApiResponse<HealthResponseData>>(`${targetUrl}/api/health`, {
      timeout: 5500,
    });
    const latencyMs = Date.now() - startedAt;
    if (res.data?.success && res.data.data?.status === 'ok') {
      return { ok: true, latencyMs, url: targetUrl, data: res.data.data };
    }
    return {
      ok: false,
      latencyMs,
      url: targetUrl,
      errorMessage: 'Serwer jogap berdi, ýöne ýagdaýy näsaz.',
    };
  } catch (err) {
    const latencyMs = Date.now() - startedAt;
    const message =
      axios.isAxiosError(err) && err.code === 'ECONNABORTED'
        ? `Baglanyşyk wagty gutardy (${targetUrl}). Wi-Fi we IP salgysyny barlaň.`
        : `Serwere baglanyp bolmady (${targetUrl}). Backend-iň işleýändigini we IP salgysyny barlaň.`;
    return {
      ok: false,
      latencyMs,
      url: targetUrl,
      errorMessage: message,
    };
  }
}

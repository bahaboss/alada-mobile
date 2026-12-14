import axios, { AxiosError } from 'axios';
import { getServerBaseUrlSync } from './serverConfig';
import type { ApiFailure } from '../types/contract';

let authTokenMemory: string | null = null;

export function setApiClientToken(token: string | null): void {
  authTokenMemory = token;
}

export function getApiClientToken(): string | null {
  return authTokenMemory;
}

export const apiClient = axios.create({
  timeout: 12000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  config.baseURL = getServerBaseUrlSync();
  if (authTokenMemory) {
    config.headers.Authorization = `Bearer ${authTokenMemory}`;
  } else if (config.headers.Authorization) {
    delete config.headers.Authorization;
  }
  return config;
});

/** Extracts user-friendly Turkmen error message from backend ApiFailure or network error. */
export function extractApiErrorMessage(error: unknown, fallback = 'Ýalňyşlyk ýüze çykdy'): string {
  if (axios.isAxiosError(error)) {
    const axiosErr = error as AxiosError<ApiFailure>;
    const backendMsg = axiosErr.response?.data?.error?.message;
    if (backendMsg && typeof backendMsg === 'string') {
      return backendMsg;
    }
    if (axiosErr.code === 'ECONNABORTED') {
      return `Serwer jogap bermedi (${getServerBaseUrlSync()}). Wi-Fi we IP sazlamasyny barlaň.`;
    }
    if (!axiosErr.response) {
      return `Serwere baglanyp bolmady (${getServerBaseUrlSync()}). Dişli nyşan arkaly LAN IP-ni barlaň.`;
    }
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}

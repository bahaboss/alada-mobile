import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

const memoryFallback = new Map<string, string>();

function hasWebLocalStorage(): boolean {
  return (
    Platform.OS === 'web' &&
    typeof window !== 'undefined' &&
    typeof window.localStorage !== 'undefined'
  );
}

/**
 * Crash-proof key-value storage for Expo Go, Native builds, and Web/SSR.
 * Falls back gracefully to localStorage (web) or in-memory Map if the
 * AsyncStorage native module is unavailable.
 */
export const safeStorage = {
  async getItem(key: string): Promise<string | null> {
    if (hasWebLocalStorage()) {
      try {
        return window.localStorage.getItem(key);
      } catch {
        return memoryFallback.get(key) ?? null;
      }
    }
    try {
      return await AsyncStorage.getItem(key);
    } catch {
      return memoryFallback.get(key) ?? null;
    }
  },

  async setItem(key: string, value: string): Promise<void> {
    memoryFallback.set(key, value);
    if (hasWebLocalStorage()) {
      try {
        window.localStorage.setItem(key, value);
      } catch {
        // Keep memory fallback
      }
      return;
    }
    try {
      await AsyncStorage.setItem(key, value);
    } catch {
      // Keep memory fallback when native module is null
    }
  },

  async removeItem(key: string): Promise<void> {
    memoryFallback.delete(key);
    if (hasWebLocalStorage()) {
      try {
        window.localStorage.removeItem(key);
      } catch {
        // Ignore
      }
      return;
    }
    try {
      await AsyncStorage.removeItem(key);
    } catch {
      // Ignore when native module is null
    }
  },
};

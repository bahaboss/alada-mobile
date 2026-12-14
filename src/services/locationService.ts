import * as Location from 'expo-location';
import { Platform } from 'react-native';
import type { GeoPoint } from '../types/contract';

/**
 * Captures current foreground GPS coordinates via expo-location.
 * Falls back cleanly to provided profile coordinates if permission is denied or on Web.
 */
export async function getCurrentGpsOrFallback(
  fallbackLat?: number | null,
  fallbackLng?: number | null,
): Promise<{ coords: GeoPoint; source: 'gps' | 'profile' | 'default' }> {
  const defaultPoint: GeoPoint = {
    lat: fallbackLat ?? 37.95,
    lng: fallbackLng ?? 58.38,
  };

  if (Platform.OS === 'web') {
    return {
      coords: defaultPoint,
      source: fallbackLat != null && fallbackLng != null ? 'profile' : 'default',
    };
  }

  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      return {
        coords: defaultPoint,
        source: fallbackLat != null && fallbackLng != null ? 'profile' : 'default',
      };
    }

    const pos = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    return {
      coords: {
        lat: Number(pos.coords.latitude.toFixed(6)),
        lng: Number(pos.coords.longitude.toFixed(6)),
      },
      source: 'gps',
    };
  } catch {
    return {
      coords: defaultPoint,
      source: fallbackLat != null && fallbackLng != null ? 'profile' : 'default',
    };
  }
}

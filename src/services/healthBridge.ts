import { Platform } from 'react-native';
import { apiClient, extractApiErrorMessage } from './apiClient';
import { enqueueOfflineAction, isCurrentlyOffline } from './offlineSync';
import {
  TelemetrySource,
  type ApiResponse,
  type EmergencyCallPayload,
  type TelemetryPayload,
} from '../types/contract';

export interface HealthReadingInput {
  systolicBp?: number | null;
  diastolicBp?: number | null;
  heartRate?: number | null;
  spo2?: number | null;
  gpsLat?: number | null;
  gpsLng?: number | null;
  fallDetected?: boolean;
  recordedAt?: string;
}

export interface HealthSyncOutcome {
  syncedOnline: boolean;
  queuedOffline: boolean;
  autoSosTriggered: boolean;
  telemetry: TelemetryPayload | null;
  emergencyCall: EmergencyCallPayload | null;
  errorMessage?: string;
}

/**
 * Returns the canonical TelemetrySource for the current mobile OS:
 * - iOS -> APPLE_HEALTHKIT
 * - Android -> GOOGLE_HEALTH_CONNECT
 * - Fallback -> MANUAL_DEMO
 */
export function getPlatformHealthSource(): TelemetrySource {
  if (Platform.OS === 'ios') return TelemetrySource.APPLE_HEALTHKIT;
  if (Platform.OS === 'android') return TelemetrySource.GOOGLE_HEALTH_CONNECT;
  return TelemetrySource.MANUAL_DEMO;
}

export function getPlatformHealthProviderLabelTk(): string {
  if (Platform.OS === 'ios') return 'Apple HealthKit';
  if (Platform.OS === 'android') return 'Google Health Connect';
  return 'ALADA Saglyk Köprüsi';
}

/**
 * Syncs one or more HealthKit / Health Connect / Alada Watch readings to
 * `POST /api/integrations/health-sync` (persisting to central DB & evaluating 20s Auto-SOS).
 * Automatically queues to AsyncStorage when offline.
 */
export async function syncHealthReadings(params: {
  profileId?: string | null;
  watchDeviceId?: string | null;
  source?: TelemetrySource;
  readings: HealthReadingInput[];
}): Promise<HealthSyncOutcome> {
  const source = params.source ?? getPlatformHealthSource();
  const stampedReadings = params.readings.map((r) => ({
    ...r,
    recordedAt: r.recordedAt ?? new Date().toISOString(),
  }));

  if (isCurrentlyOffline()) {
    const latest = stampedReadings[stampedReadings.length - 1];
    await enqueueOfflineAction('TELEMETRY', {
      profileId: params.profileId ?? undefined,
      watchDeviceId: params.watchDeviceId ?? undefined,
      source,
      ...latest,
      evaluateAutoSos: true,
    });
    return {
      syncedOnline: false,
      queuedOffline: true,
      autoSosTriggered: false,
      telemetry: null,
      emergencyCall: null,
    };
  }

  try {
    const res = await apiClient.post<
      ApiResponse<{
        profileId: string;
        source: TelemetrySource;
        ingestedCount: number;
        latestEvaluation: {
          telemetry: TelemetryPayload;
          autoSosTriggered: boolean;
          emergencyCall: EmergencyCallPayload | null;
        } | null;
      }>
    >('/api/integrations/health-sync', {
      ...(params.profileId ? { profileId: params.profileId } : {}),
      ...(params.watchDeviceId ? { watchDeviceId: params.watchDeviceId } : {}),
      source,
      readings: stampedReadings,
    });

    if (!res.data.success) {
      return {
        syncedOnline: false,
        queuedOffline: false,
        autoSosTriggered: false,
        telemetry: null,
        emergencyCall: null,
        errorMessage: res.data.error.message,
      };
    }

    const evalData = res.data.data.latestEvaluation;
    return {
      syncedOnline: true,
      queuedOffline: false,
      autoSosTriggered: Boolean(evalData?.autoSosTriggered),
      telemetry: evalData?.telemetry ?? null,
      emergencyCall: evalData?.emergencyCall ?? null,
    };
  } catch (err) {
    // Fallback to offline queue if backend is unreachable
    const latest = stampedReadings[stampedReadings.length - 1];
    await enqueueOfflineAction('TELEMETRY', {
      profileId: params.profileId ?? undefined,
      watchDeviceId: params.watchDeviceId ?? undefined,
      source,
      ...latest,
      evaluateAutoSos: true,
    });
    return {
      syncedOnline: false,
      queuedOffline: true,
      autoSosTriggered: false,
      telemetry: null,
      emergencyCall: null,
      errorMessage: extractApiErrorMessage(err, 'Telemetriýa oflaýn nobata ýazyldy'),
    };
  }
}

/** Hackathon Demo Simulator: Normal BP (124/82 mmHg, 78 BPM, 98% SpO2) */
export function simulateNormalVitals(profileId?: string | null, watchDeviceId?: string | null) {
  return syncHealthReadings({
    profileId,
    watchDeviceId,
    source: getPlatformHealthSource(),
    readings: [
      {
        systolicBp: 124,
        diastolicBp: 82,
        heartRate: 78,
        spo2: 98,
        fallDetected: false,
      },
    ],
  });
}

/** Hackathon Demo Simulator: Critical BP (178/108 mmHg, 134 BPM) -> Triggers 20s Auto-SOS */
export function simulateCriticalBp(profileId?: string | null, watchDeviceId?: string | null) {
  return syncHealthReadings({
    profileId,
    watchDeviceId,
    source: getPlatformHealthSource(),
    readings: [
      {
        systolicBp: 178,
        diastolicBp: 108,
        heartRate: 134,
        spo2: 94,
        fallDetected: false,
      },
    ],
  });
}

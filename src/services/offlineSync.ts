import { safeStorage } from './safeStorage';
import NetInfo from '@react-native-community/netinfo';
import * as SMS from 'expo-sms';
import { apiClient } from './apiClient';
import type { ApiResponse } from '../types/contract';

const STORAGE_KEY_OFFLINE_QUEUE = '@alada/offline_sync_queue';
const STORAGE_KEY_MANUAL_OFFLINE = '@alada/manual_offline_demo';

export type OfflineActionType = 'SOS' | 'TELEMETRY' | 'REMINDER_TAKEN';

export interface OfflineQueuedAction {
  clientEventId: string;
  type: OfflineActionType;
  payload: Record<string, unknown>;
  capturedAt: string;
}

export interface OfflineSyncFlushResult {
  syncedCount: number;
  skippedDuplicateCount: number;
  remainingCount: number;
}

let manualOfflineDemo = false;
let networkConnected = true;
const statusListeners = new Set<(state: { isOffline: boolean; manualDemo: boolean; queueCount: number }) => void>();

export function generateClientEventId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Formats the exact compact SMS string required by `POST /api/sync/sms-fallback`:
 * `ALADA#SOS#<phone>#<lat>,<lng>#BP<sys>/<dia>#HR<bpm>`
 */
export function buildCompactEmergencySms(params: {
  phone: string;
  lat?: number | null;
  lng?: number | null;
  systolicBp?: number | null;
  diastolicBp?: number | null;
  heartRate?: number | null;
}): string {
  const cleanPhone = params.phone.replace(/\s+/g, '');
  const lat = (params.lat ?? 37.9512).toFixed(4);
  const lng = (params.lng ?? 58.3794).toFixed(4);
  const sys = Math.round(params.systolicBp ?? 124);
  const dia = Math.round(params.diastolicBp ?? 82);
  const hr = Math.round(params.heartRate ?? 78);
  return `ALADA#SOS#${cleanPhone}#${lat},${lng}#BP${sys}/${dia}#HR${hr}`;
}

/** Opens the native SMS composer via expo-sms with the compact ALADA emergency SMS. */
export async function launchOfflineSmsFallback(params: {
  phone: string;
  lat?: number | null;
  lng?: number | null;
  systolicBp?: number | null;
  diastolicBp?: number | null;
  heartRate?: number | null;
  recipient?: string;
}): Promise<{ opened: boolean; smsText: string; reason?: string }> {
  const smsText = buildCompactEmergencySms(params);
  try {
    const isAvailable = await SMS.isAvailableAsync();
    if (!isAvailable) {
      return {
        opened: false,
        smsText,
        reason: 'Bu enjamda SMS ibermek elýeterli däl (simulýator ýa-da SIM ýok).',
      };
    }
    await SMS.sendSMSAsync([params.recipient ?? '112'], smsText);
    return { opened: true, smsText };
  } catch {
    return {
      opened: false,
      smsText,
      reason: 'SMS programmasyny açyp bolmady.',
    };
  }
}

export async function getOfflineQueue(): Promise<OfflineQueuedAction[]> {
  try {
    const raw = await safeStorage.getItem(STORAGE_KEY_OFFLINE_QUEUE);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as OfflineQueuedAction[]) : [];
  } catch {
    return [];
  }
}

async function saveOfflineQueue(items: OfflineQueuedAction[]): Promise<void> {
  try {
    await safeStorage.setItem(STORAGE_KEY_OFFLINE_QUEUE, JSON.stringify(items));
  } catch {
    // Ignore storage failure
  }
  notifyStatusListeners(items.length);
}

export async function enqueueOfflineAction(
  type: OfflineActionType,
  payload: Record<string, unknown>,
): Promise<OfflineQueuedAction> {
  const action: OfflineQueuedAction = {
    clientEventId: generateClientEventId(type.toLowerCase()),
    type,
    payload,
    capturedAt: new Date().toISOString(),
  };
  const current = await getOfflineQueue();
  current.push(action);
  await saveOfflineQueue(current);
  return action;
}

export function isCurrentlyOffline(): boolean {
  return manualOfflineDemo || !networkConnected;
}

export function getManualOfflineDemo(): boolean {
  return manualOfflineDemo;
}

export async function setManualOfflineDemo(enabled: boolean): Promise<void> {
  manualOfflineDemo = enabled;
  try {
    await safeStorage.setItem(STORAGE_KEY_MANUAL_OFFLINE, enabled ? '1' : '0');
  } catch {
    // Ignore
  }
  const queue = await getOfflineQueue();
  notifyStatusListeners(queue.length);

  if (!enabled && networkConnected && queue.length > 0) {
    await flushOfflineQueue();
  }
}

function notifyStatusListeners(queueCount: number) {
  const snapshot = {
    isOffline: isCurrentlyOffline(),
    manualDemo: manualOfflineDemo,
    queueCount,
  };
  statusListeners.forEach((cb) => cb(snapshot));
}

export function subscribeOfflineStatus(
  cb: (state: { isOffline: boolean; manualDemo: boolean; queueCount: number }) => void,
): () => void {
  statusListeners.add(cb);
  return () => {
    statusListeners.delete(cb);
  };
}

/**
 * Flushes all queued offline events chronologically to `POST /api/sync/offline-queue`.
 * Backend guarantees idempotency via `clientEventId`.
 */
export async function flushOfflineQueue(): Promise<OfflineSyncFlushResult> {
  const queue = await getOfflineQueue();
  if (queue.length === 0 || isCurrentlyOffline()) {
    return { syncedCount: 0, skippedDuplicateCount: 0, remainingCount: queue.length };
  }

  try {
    const res = await apiClient.post<
      ApiResponse<{
        syncedCount: number;
        skippedDuplicateCount: number;
        results: Array<{ clientEventId: string; status: string }>;
      }>
    >('/api/sync/offline-queue', {
      actions: queue,
    });

    if (res.data.success) {
      const syncedIds = new Set(res.data.data.results.map((r) => r.clientEventId));
      const remaining = queue.filter((q) => !syncedIds.has(q.clientEventId));
      await saveOfflineQueue(remaining);
      return {
        syncedCount: res.data.data.syncedCount,
        skippedDuplicateCount: res.data.data.skippedDuplicateCount,
        remainingCount: remaining.length,
      };
    }
  } catch {
    // Keep queue intact until connectivity is stable
  }

  return { syncedCount: 0, skippedDuplicateCount: 0, remainingCount: queue.length };
}

let netInfoUnsubscribe: (() => void) | null = null;

/** Initializes NetInfo connectivity listener & restores manual offline demo toggle. */
export async function initOfflineSyncMonitor(): Promise<void> {
  try {
    const savedDemo = await safeStorage.getItem(STORAGE_KEY_MANUAL_OFFLINE);
    manualOfflineDemo = savedDemo === '1';
  } catch {
    manualOfflineDemo = false;
  }

  const queue = await getOfflineQueue();
  notifyStatusListeners(queue.length);

  if (netInfoUnsubscribe) return;
  netInfoUnsubscribe = NetInfo.addEventListener((state) => {
    const wasOffline = isCurrentlyOffline();
    networkConnected = Boolean(state.isConnected && state.isInternetReachable !== false);
    const nowOffline = isCurrentlyOffline();

    getOfflineQueue().then((q) => {
      notifyStatusListeners(q.length);
      if (wasOffline && !nowOffline && q.length > 0) {
        void flushOfflineQueue();
      }
    });
  });
}

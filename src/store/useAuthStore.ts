import { safeStorage } from '../services/safeStorage';
import { getCurrentGpsOrFallback } from '../services/locationService';
import { create } from 'zustand';
import { apiClient, extractApiErrorMessage, setApiClientToken } from '../services/apiClient';
import { loadServerBaseUrl, pingServerHealth } from '../services/serverConfig';
import { socketService } from '../services/socketService';
import {
  enqueueOfflineAction,
  flushOfflineQueue,
  initOfflineSyncMonitor,
  isCurrentlyOffline,
  launchOfflineSmsFallback,
  setManualOfflineDemo,
  subscribeOfflineStatus,
} from '../services/offlineSync';
import {
  EmergencyPriority,
  EmergencyStatus,
  EmergencyTrigger,
  UserRole,
  type ApiResponse,
  type AuthSessionData,
  type AutoAccessibilityFlags,
  type BrigadeLocationPayload,
  type EmergencyCallPayload,
  type LoginRequestPayload,
  type PatientProfileSummary,
  type PublicUser,
  type RegisterRequestPayload,
  type TelemetryPayload,
} from '../types/contract';
import { useAccessibilityStore } from './useAccessibilityStore';

const STORAGE_KEY_TOKEN = '@alada/auth_token';

interface AuthState {
  isHydrated: boolean;
  isLoading: boolean;
  isBackendReachable: boolean;
  isSocketConnected: boolean;
  isOffline: boolean;
  manualOfflineDemo: boolean;
  pendingQueueCount: number;
  token: string | null;
  user: PublicUser | null;
  profile: PatientProfileSummary | null;
  accessibility: AutoAccessibilityFlags | null;
  latestTelemetry: TelemetryPayload | null;
  telemetryHistory: TelemetryPayload[];
  activeEmergency: EmergencyCallPayload | null;
  brigadeLocation: BrigadeLocationPayload | null;
  lastSmsFallbackText: string | null;
  error: string | null;

  bootstrap: () => Promise<{ authenticated: boolean; backendOk: boolean }>;
  login: (payload: LoginRequestPayload) => Promise<boolean>;
  register: (payload: RegisterRequestPayload) => Promise<boolean>;
  refreshProfile: () => Promise<void>;
  triggerManualSos: (symptoms?: string) => Promise<{
    ok: boolean;
    usedOfflineSms?: boolean;
    smsText?: string;
    message?: string;
  }>;
  cancelActiveEmergency: () => Promise<boolean>;
  escalateActiveEmergency: () => Promise<boolean>;
  dismissActiveEmergency: () => void;
  applyTelemetryAndSos: (
    telemetry: TelemetryPayload | null,
    emergencyCall: EmergencyCallPayload | null,
  ) => void;
  recordVitalReading: (input: {
    systolicBp: number;
    diastolicBp: number;
    heartRate: number;
    spo2?: number;
  }) => Promise<{ ok: boolean; autoSosTriggered?: boolean; message?: string }>;
  setManualOffline: (enabled: boolean) => Promise<void>;
  flushQueueNow: () => Promise<{ syncedCount: number; remainingCount: number }>;
  logout: () => Promise<void>;
  clearError: () => void;
}

let offlineSubAttached = false;

function attachSocketForSession(
  token: string,
  profile: PatientProfileSummary | null,
  set: (partial: Partial<AuthState>) => void,
) {
  socketService.connect(token, profile?.watchDeviceId, {
    onConnect: () => set({ isSocketConnected: true, isBackendReachable: true }),
    onDisconnect: () => set({ isSocketConnected: false }),
    onTelemetryUpdate: (payload) =>
      set({
        latestTelemetry: payload,
        telemetryHistory: [payload, ...useAuthStore.getState().telemetryHistory.filter((t) => t.id !== payload.id)].slice(0, 20),
      }),
    onSosCountdownStarted: (call) => set({ activeEmergency: call }),
    onSosNewAlert: (call) => set({ activeEmergency: call }),
    onSosCancelled: () => set({ activeEmergency: null, brigadeLocation: null }),
    onSosStatusUpdated: (change) => {
      if (change.status === EmergencyStatus.COMPLETED || change.status === EmergencyStatus.CANCELLED) {
        set({ activeEmergency: null, brigadeLocation: null });
        return;
      }
      if (change.call) {
        set({ activeEmergency: change.call });
      }
    },
    onBrigadeLocationUpdate: (loc) => set({ brigadeLocation: loc }),
  });
}

export const useAuthStore = create<AuthState>((set, get) => ({
  isHydrated: false,
  isLoading: false,
  isBackendReachable: false,
  isSocketConnected: false,
  isOffline: false,
  manualOfflineDemo: false,
  pendingQueueCount: 0,
  token: null,
  user: null,
  profile: null,
  accessibility: null,
  latestTelemetry: null,
  telemetryHistory: [],
  activeEmergency: null,
  brigadeLocation: null,
  lastSmsFallbackText: null,
  error: null,

  bootstrap: async () => {
    set({ isLoading: true, error: null });
    await loadServerBaseUrl();

    if (!offlineSubAttached) {
      offlineSubAttached = true;
      subscribeOfflineStatus((status) => {
        set({
          isOffline: status.isOffline,
          manualOfflineDemo: status.manualDemo,
          pendingQueueCount: status.queueCount,
        });
      });
      await initOfflineSyncMonitor();
    }

    const health = await pingServerHealth();
    const backendOk = health.ok;
    set({ isBackendReachable: backendOk });

    try {
      const savedToken = await safeStorage.getItem(STORAGE_KEY_TOKEN);
      if (!savedToken) {
        set({ isHydrated: true, isLoading: false });
        return { authenticated: false, backendOk };
      }

      setApiClientToken(savedToken);
      const res = await apiClient.get<
        ApiResponse<{
          user: PublicUser;
          profile: PatientProfileSummary | null;
          accessibility: AutoAccessibilityFlags;
        }>
      >('/api/auth/me');

      if (!res.data.success) {
        throw new Error(res.data.error.message);
      }

      const { user, profile, accessibility } = res.data.data;

      if (user.role !== UserRole.CITIZEN) {
        await safeStorage.removeItem(STORAGE_KEY_TOKEN);
        setApiClientToken(null);
        set({ isHydrated: true, isLoading: false });
        return { authenticated: false, backendOk };
      }

      useAccessibilityStore.getState().syncFromBackend(accessibility, profile);
      attachSocketForSession(savedToken, profile, set);

      set({
        token: savedToken,
        user,
        profile,
        accessibility,
        isBackendReachable: true,
        isHydrated: true,
        isLoading: false,
      });

      // Also check if there is an active emergency already in progress
      try {
        const activeRes = await apiClient.get<ApiResponse<{ calls: EmergencyCallPayload[] }>>(
          '/api/emergency/active',
        );
        if (activeRes.data.success && activeRes.data.data.calls.length > 0) {
          set({ activeEmergency: activeRes.data.data.calls[0] });
        }
      } catch {
        // Ignore
      }

      return { authenticated: true, backendOk: true };
    } catch {
      await safeStorage.removeItem(STORAGE_KEY_TOKEN);
      setApiClientToken(null);
      set({
        token: null,
        user: null,
        profile: null,
        isHydrated: true,
        isLoading: false,
      });
      return { authenticated: false, backendOk };
    }
  },

  login: async (payload) => {
    set({ isLoading: true, error: null });
    try {
      const res = await apiClient.post<ApiResponse<AuthSessionData>>('/api/auth/login', payload);
      if (!res.data.success) {
        set({ isLoading: false, error: res.data.error.message });
        return false;
      }

      const { token, user, profile, accessibility } = res.data.data;

      if (user.role !== UserRole.CITIZEN) {
        set({
          isLoading: false,
          error:
            'ALADA Mobile diňe raýatlar we hossarlar üçin niýetlenendir. Işgär CRM panelleri üçin web platformany ulanyň.',
        });
        return false;
      }

      await safeStorage.setItem(STORAGE_KEY_TOKEN, token);
      setApiClientToken(token);
      useAccessibilityStore.getState().syncFromBackend(accessibility, profile);
      attachSocketForSession(token, profile, set);

      set({
        token,
        user,
        profile,
        accessibility,
        isBackendReachable: true,
        isLoading: false,
        error: null,
      });
      return true;
    } catch (err) {
      set({ isLoading: false, error: extractApiErrorMessage(err, 'Giriş amala aşyrylmady') });
      return false;
    }
  },

  register: async (payload) => {
    set({ isLoading: true, error: null });
    try {
      const res = await apiClient.post<ApiResponse<AuthSessionData>>('/api/auth/register', payload);
      if (!res.data.success) {
        set({ isLoading: false, error: res.data.error.message });
        return false;
      }

      const { token, user, profile, accessibility } = res.data.data;

      await safeStorage.setItem(STORAGE_KEY_TOKEN, token);
      setApiClientToken(token);
      useAccessibilityStore.getState().syncFromBackend(accessibility, profile);
      attachSocketForSession(token, profile, set);

      set({
        token,
        user,
        profile,
        accessibility,
        isBackendReachable: true,
        isLoading: false,
        error: null,
      });
      return true;
    } catch (err) {
      set({
        isLoading: false,
        error: extractApiErrorMessage(err, 'Hasaba durmak amala aşyrylmady'),
      });
      return false;
    }
  },

  refreshProfile: async () => {
    const token = get().token;
    if (!token || isCurrentlyOffline()) return;
    try {
      const res = await apiClient.get<
        ApiResponse<{
          profile: PatientProfileSummary & { telemetry?: TelemetryPayload[] };
          accessibility: AutoAccessibilityFlags;
        }>
      >('/api/citizen/profile');

      if (res.data.success) {
        const { profile, accessibility } = res.data.data;
        useAccessibilityStore.getState().syncFromBackend(accessibility, profile);
        const list = Array.isArray(profile.telemetry) ? profile.telemetry : [];
        const firstTel = list[0] ?? get().latestTelemetry;
        set({
          profile,
          accessibility,
          latestTelemetry: firstTel ?? null,
          telemetryHistory: list.length > 0 ? list : get().telemetryHistory,
        });
      }
    } catch {
      // Keep cached profile on transient offline state
    }
  },

  triggerManualSos: async (symptoms = 'ALADA Mobile gyssagly SOS çagyryşy') => {
    const { profile, user, latestTelemetry } = get();
    const sys = latestTelemetry?.systolicBp ?? 124;
    const dia = latestTelemetry?.diastolicBp ?? 82;
    const hr = latestTelemetry?.heartRate ?? 78;
    const liveGps =
      profile?.gpsConsent === false
        ? { lat: null as number | null, lng: null as number | null }
        : (await getCurrentGpsOrFallback(profile?.gpsLat, profile?.gpsLng)).coords;

    const handleOfflineFallback = async () => {
      await enqueueOfflineAction('SOS', {
        profileId: profile?.id,
        triggeredBy: EmergencyTrigger.MOBILE_SOS,
        immediate: true,
        symptoms,
        gpsLat: liveGps.lat ?? 37.9512,
        gpsLng: liveGps.lng ?? 58.3794,
        latestBp: `${sys}/${dia}`,
        latestHr: hr,
      });
      const sms = await launchOfflineSmsFallback({
        phone: user?.phone ?? '+99365300301',
        lat: liveGps.lat ?? 37.9512,
        lng: liveGps.lng ?? 58.3794,
        systolicBp: sys,
        diastolicBp: dia,
        heartRate: hr,
      });
      set({ lastSmsFallbackText: sms.smsText });
      return {
        ok: true,
        usedOfflineSms: true,
        smsText: sms.smsText,
        message: sms.opened
          ? 'Oflaýn ýagdaýda SOS nobata ýazyldy we SMS taýýarlandy.'
          : sms.reason ?? 'Oflaýn SOS nobata ýazyldy.',
      };
    };

    if (isCurrentlyOffline()) {
      return handleOfflineFallback();
    }

    try {
      const res = await apiClient.post<ApiResponse<{ call: EmergencyCallPayload }>>(
        '/api/emergency/trigger',
        {
          profileId: profile?.id,
          triggeredBy: EmergencyTrigger.MOBILE_SOS,
          priority: EmergencyPriority.HIGH,
          immediate: false,
          symptoms,
          gpsLat: liveGps.lat,
          gpsLng: liveGps.lng,
          latestBp: `${sys}/${dia}`,
          latestHr: hr,
        },
      );

      if (res.data.success) {
        set({ activeEmergency: res.data.data.call });
        return { ok: true };
      }
      return { ok: false, message: res.data.error.message };
    } catch {
      return handleOfflineFallback();
    }
  },

  cancelActiveEmergency: async () => {
    const active = get().activeEmergency;
    if (!active) return true;
    try {
      await apiClient.post(`/api/emergency/${active.id}/cancel`);
      set({ activeEmergency: null, brigadeLocation: null });
      return true;
    } catch {
      set({ activeEmergency: null, brigadeLocation: null });
      return false;
    }
  },

  escalateActiveEmergency: async () => {
    const active = get().activeEmergency;
    if (!active) return false;
    try {
      const res = await apiClient.post<
        ApiResponse<{ call?: EmergencyCallPayload } & Partial<EmergencyCallPayload>>
      >(`/api/emergency/${active.id}/escalate`);
      if (res.data.success) {
        const nextCall =
          res.data.data.call ??
          ({
            ...active,
            status: EmergencyStatus.PENDING,
          } as EmergencyCallPayload);
        set({ activeEmergency: nextCall });
        return true;
      }
    } catch {
      set({
        activeEmergency: {
          ...active,
          status: EmergencyStatus.PENDING,
        },
      });
    }
    return false;
  },

  dismissActiveEmergency: () => set({ activeEmergency: null, brigadeLocation: null }),

  applyTelemetryAndSos: (telemetry, emergencyCall) => {
    set((prev) => ({
      latestTelemetry: telemetry ?? prev.latestTelemetry,
      telemetryHistory: telemetry
        ? [telemetry, ...prev.telemetryHistory.filter((t) => t.id !== telemetry.id)].slice(0, 20)
        : prev.telemetryHistory,
      activeEmergency: emergencyCall ?? prev.activeEmergency,
    }));
  },

  recordVitalReading: async ({ systolicBp, diastolicBp, heartRate, spo2 = 98 }) => {
    const { profile } = get();
    try {
      const res = await apiClient.post<
        ApiResponse<{
          telemetry: TelemetryPayload;
          autoSosTriggered: boolean;
          emergencyCall: EmergencyCallPayload | null;
        }>
      >('/api/telemetry', {
        profileId: profile?.id,
        source: 'MANUAL_DEMO',
        systolicBp,
        diastolicBp,
        heartRate,
        spo2,
      });

      if (res.data.success) {
        const { telemetry, autoSosTriggered, emergencyCall } = res.data.data;
        get().applyTelemetryAndSos(telemetry, emergencyCall);
        return { ok: true, autoSosTriggered };
      }
      return { ok: false, message: res.data.error.message };
    } catch (err) {
      return { ok: false, message: extractApiErrorMessage(err) };
    }
  },

  setManualOffline: async (enabled) => {
    await setManualOfflineDemo(enabled);
  },

  flushQueueNow: async () => {
    const result = await flushOfflineQueue();
    return { syncedCount: result.syncedCount, remainingCount: result.remainingCount };
  },

  logout: async () => {
    socketService.disconnect();
    setApiClientToken(null);
    await safeStorage.removeItem(STORAGE_KEY_TOKEN);
    useAccessibilityStore.getState().setManualOverride(null);
    set({
      token: null,
      user: null,
      profile: null,
      accessibility: null,
      latestTelemetry: null,
      activeEmergency: null,
      brigadeLocation: null,
      isSocketConnected: false,
      error: null,
    });
  },

  clearError: () => set({ error: null }),
}));

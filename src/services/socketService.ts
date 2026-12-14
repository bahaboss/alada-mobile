import { io, type Socket } from 'socket.io-client';
import { getServerBaseUrlSync } from './serverConfig';
import {
  SocketEvents,
  type BrigadeLocationPayload,
  type ChatMessagePayload,
  type EmergencyCallPayload,
  type EmergencyStatusChangePayload,
  type ReminderDuePayload,
  type ReminderMissedGuardianPayload,
  type TelemetryPayload,
} from '../types/contract';

export interface SocketListeners {
  onConnect?: () => void;
  onDisconnect?: (reason: string) => void;
  onTelemetryUpdate?: (payload: TelemetryPayload) => void;
  onSosCountdownStarted?: (payload: EmergencyCallPayload) => void;
  onSosCancelled?: (payload: EmergencyStatusChangePayload) => void;
  onSosNewAlert?: (payload: EmergencyCallPayload) => void;
  onSosStatusUpdated?: (payload: EmergencyStatusChangePayload) => void;
  onBrigadeLocationUpdate?: (payload: BrigadeLocationPayload) => void;
  onReminderDue?: (payload: ReminderDuePayload) => void;
  onReminderMissedGuardian?: (payload: ReminderMissedGuardianPayload) => void;
  onChatNewMessage?: (payload: ChatMessagePayload) => void;
}

class AladaSocketService {
  private socket: Socket | null = null;
  private activeToken: string | null = null;
  private activeWatchId: string | null = null;
  private listeners: SocketListeners = {};
  private chatSubscribers = new Set<(payload: ChatMessagePayload) => void>();
  private reminderDueSubscribers = new Set<(payload: ReminderDuePayload) => void>();
  private reminderMissedSubscribers = new Set<(payload: ReminderMissedGuardianPayload) => void>();

  connect(token: string, watchDeviceId?: string | null, listeners?: SocketListeners): void {
    if (listeners) {
      this.listeners = { ...this.listeners, ...listeners };
    }

    const baseUrl = getServerBaseUrlSync();
    const shouldReconnect =
      !this.socket ||
      this.activeToken !== token ||
      this.activeWatchId !== (watchDeviceId ?? null);

    if (!shouldReconnect && this.socket?.connected) {
      return;
    }

    this.disconnect();
    this.activeToken = token;
    this.activeWatchId = watchDeviceId ?? null;

    this.socket = io(baseUrl, {
      transports: ['websocket', 'polling'],
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1500,
      reconnectionDelayMax: 8000,
      auth: {
        token,
        ...(watchDeviceId ? { watchDeviceId } : {}),
      },
    });

    this.socket.on('connect', () => {
      if (this.activeWatchId) {
        this.joinWatchRoom(this.activeWatchId);
      }
      this.listeners.onConnect?.();
    });

    this.socket.on('disconnect', (reason) => {
      this.listeners.onDisconnect?.(reason);
    });

    this.socket.on(SocketEvents.TELEMETRY_UPDATE, (payload: TelemetryPayload) => {
      this.listeners.onTelemetryUpdate?.(payload);
    });

    this.socket.on(SocketEvents.SOS_COUNTDOWN_STARTED, (payload: EmergencyCallPayload) => {
      this.listeners.onSosCountdownStarted?.(payload);
    });

    this.socket.on(SocketEvents.SOS_CANCELLED, (payload: EmergencyStatusChangePayload) => {
      this.listeners.onSosCancelled?.(payload);
    });

    this.socket.on(SocketEvents.SOS_NEW_ALERT, (payload: EmergencyCallPayload) => {
      this.listeners.onSosNewAlert?.(payload);
    });

    this.socket.on(SocketEvents.SOS_STATUS_UPDATED, (payload: EmergencyStatusChangePayload) => {
      this.listeners.onSosStatusUpdated?.(payload);
    });

    this.socket.on(SocketEvents.BRIGADE_LOCATION_UPDATE, (payload: BrigadeLocationPayload) => {
      this.listeners.onBrigadeLocationUpdate?.(payload);
    });

    this.socket.on(SocketEvents.REMINDER_DUE, (payload: ReminderDuePayload) => {
      this.listeners.onReminderDue?.(payload);
      this.reminderDueSubscribers.forEach((cb) => cb(payload));
    });

    this.socket.on(
      SocketEvents.REMINDER_MISSED_GUARDIAN_ALERT,
      (payload: ReminderMissedGuardianPayload) => {
        this.listeners.onReminderMissedGuardian?.(payload);
        this.reminderMissedSubscribers.forEach((cb) => cb(payload));
      },
    );

    this.socket.on(SocketEvents.CHAT_NEW_MESSAGE, (payload: ChatMessagePayload) => {
      this.listeners.onChatNewMessage?.(payload);
      this.chatSubscribers.forEach((cb) => cb(payload));
    });
  }

  subscribeChatMessage(cb: (payload: ChatMessagePayload) => void): () => void {
    this.chatSubscribers.add(cb);
    return () => this.chatSubscribers.delete(cb);
  }

  subscribeReminderDue(cb: (payload: ReminderDuePayload) => void): () => void {
    this.reminderDueSubscribers.add(cb);
    return () => this.reminderDueSubscribers.delete(cb);
  }

  subscribeReminderMissed(cb: (payload: ReminderMissedGuardianPayload) => void): () => void {
    this.reminderMissedSubscribers.add(cb);
    return () => this.reminderMissedSubscribers.delete(cb);
  }

  joinWatchRoom(watchDeviceId: string): void {
    const trimmed = watchDeviceId.trim();
    if (!trimmed) return;
    this.activeWatchId = trimmed;
    this.socket?.emit(SocketEvents.ROOM_JOIN_WATCH, { watchDeviceId: trimmed });
  }

  setListeners(listeners: SocketListeners): void {
    this.listeners = { ...this.listeners, ...listeners };
  }

  isConnected(): boolean {
    return Boolean(this.socket?.connected);
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.removeAllListeners();
      this.socket.disconnect();
      this.socket = null;
    }
    this.activeToken = null;
  }
}

export const socketService = new AladaSocketService();

import React, { useMemo, useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { getThemedColors, type ThemedColors } from '../src/theme/themedColors';
import { useNeoTheme } from '../src/store/useThemeStore';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import * as Notifications from 'expo-notifications';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AuroraBackground } from '../src/theme/AuroraBackground';
import { GlassCard } from '../src/theme/GlassCard';
import { Colors, Radii, Spacing, Typography } from '../src/theme/tokens';
import {
  AlertsIcon,
  CheckCircleIcon,
  SosBellIcon,
} from '../src/components/icons/AladaIcons';
import { useAccessibilityStore } from '../src/store/useAccessibilityStore';
import { useAuthStore } from '../src/store/useAuthStore';
import { apiClient, extractApiErrorMessage } from '../src/services/apiClient';
import { enqueueOfflineAction, isCurrentlyOffline } from '../src/services/offlineSync';
import { socketService } from '../src/services/socketService';
import type {
  ApiResponse,
  MedicationReminderItem,
  ReminderDuePayload,
  ReminderMissedGuardianPayload,
} from '../src/types/contract';

async function scheduleLocalReminderNotification(title: string, body: string, secondsFromNow: number) {
  try {
    const perm = await Notifications.requestPermissionsAsync();
    if (perm.status !== 'granted') return;
    await Notifications.scheduleNotificationAsync({
      content: { title, body, sound: true },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: Math.max(5, secondsFromNow),
      },
    });
  } catch {
    // Graceful no-op in environments without notification permissions
  }
}

export default function RemindersScreen() {
  const _isDarkMode = useNeoTheme().isDark;
  const theme = useNeoTheme();
  const styles = useMemo(() => createStyles(getThemedColors(_isDarkMode)), [_isDarkMode]);
  const scaled = useAccessibilityStore((s) => s.scaled);
  const profile = useAuthStore((s) => s.profile);

  const [reminders, setReminders] = useState<MedicationReminderItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [dueBanner, setDueBanner] = useState<ReminderDuePayload | null>(null);
  const [missedBanner, setMissedBanner] = useState<ReminderMissedGuardianPayload | null>(null);

  // Add Reminder Modal
  const [addOpen, setAddOpen] = useState(false);
  const [medName, setMedName] = useState('');
  const [dosage, setDosage] = useState('');
  const [timeSlot, setTimeSlot] = useState('09:00');
  const [saving, setSaving] = useState(false);

  const loadReminders = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await apiClient.get<ApiResponse<{ reminders: MedicationReminderItem[] }>>(
        '/api/citizen/reminders',
      );
      if (res.data.success) {
        setReminders(res.data.data.reminders);
      }
    } catch (err) {
      setLoadError(extractApiErrorMessage(err, 'Ýatlatmalary ýükläp bolmady.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadReminders();
  }, [loadReminders]);

  // Listen to live Socket.IO reminder:due & reminder:missed_guardian_alert
  useEffect(() => {
    const unsubDue = socketService.subscribeReminderDue((payload) => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      setDueBanner(payload);
    });
    const unsubMissed = socketService.subscribeReminderMissed((payload) => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setMissedBanner(payload);
    });
    return () => {
      unsubDue();
      unsubMissed();
    };
  }, []);

  const handleMarkTaken = async (reminderId: string, scheduledFor?: string) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    if (isCurrentlyOffline()) {
      await enqueueOfflineAction('REMINDER_TAKEN', {
        reminderId,
        scheduledFor: scheduledFor ?? new Date().toISOString().slice(11, 16),
      });
      setDueBanner(null);
      Alert.alert('Oflaýn bellenildi', 'Derman kabul edişi oflaýn nobata ýazyldy.');
      return;
    }
    try {
      const res = await apiClient.patch<ApiResponse<{ reminder: MedicationReminderItem }>>(
        `/api/citizen/reminders/${reminderId}`,
        {
          markTaken: {
            scheduledFor: scheduledFor ?? new Date().toISOString().slice(11, 16),
            takenAt: new Date().toISOString(),
          },
        },
      );
      if (res.data.success) {
        const updatedReminder = res.data.data.reminder;
        setDueBanner(null);
        setReminders((prev) =>
          prev.map((r) => (r.id === reminderId ? { ...r, ...updatedReminder } : r)),
        );
      }
    } catch (err) {
      Alert.alert('Ýalňyşlyk', extractApiErrorMessage(err));
    }
  };

  const handleSnooze = async (medicineName: string, dosageText: string) => {
    Haptics.selectionAsync();
    setDueBanner(null);
    await scheduleLocalReminderNotification(
      `ALADA Derman ýatlatmasy: ${medicineName}`,
      `${dosageText} (10 minut soňa goýlan ýatlatma).`,
      600,
    );
    Alert.alert('Soňa goýuldy', `${medicineName} 10 minutdan gaýtadan ýatladylar.`);
  };

  const handleCreateReminder = async () => {
    if (!medName.trim() || !dosage.trim()) {
      Alert.alert('Maglumat ýetmeýär', 'Dermanyň adyny we mukdaryny giriziň.');
      return;
    }
    const cleanTime = /^\d{2}:\d{2}$/.test(timeSlot.trim()) ? timeSlot.trim() : '09:00';
    setSaving(true);
    try {
      const res = await apiClient.post<ApiResponse<{ reminder: MedicationReminderItem }>>(
        '/api/citizen/reminders',
        {
          profileId: profile?.id,
          medicineName: medName.trim(),
          dosage: dosage.trim(),
          scheduleTimes: [cleanTime],
        },
      );
      if (res.data.success) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        await scheduleLocalReminderNotification(
          `ALADA Ýatlatma: ${medName.trim()}`,
          `Mukdary: ${dosage.trim()} (${cleanTime})`,
          60,
        );
        setAddOpen(false);
        setMedName('');
        setDosage('');
        await loadReminders();
      }
    } catch (err) {
      Alert.alert('Ýalňyşlyk', extractApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <AuroraBackground>
      <SafeAreaView style={styles.safe}>
        {/* Header */}
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backBtn}>
            <Text style={styles.backText}>‹ Yza</Text>
          </Pressable>
          <Text style={[Typography.sectionTitle, { fontSize: scaled(18), color: theme.textPrimary }]}>
            Derman ýatlatmalary
          </Text>
          <Pressable
            onPress={() => {
              Haptics.selectionAsync();
              setAddOpen(true);
            }}
            style={styles.addBtn}
          >
            <Text style={styles.addText}>+ Täze</Text>
          </Pressable>
        </View>

        <ScrollView
          contentContainerStyle={styles.scroll}
          refreshControl={<RefreshControl refreshing={loading} onRefresh={loadReminders} />}
          showsVerticalScrollIndicator={false}
        >
          {loadError ? (
            <GlassCard variant="danger" contentStyle={styles.dueCard}>
              <Text style={[styles.dueTitle, { color: Colors.sosRed }]}>{loadError}</Text>
              <Pressable
                onPress={() => void loadReminders()}
                accessibilityRole="button"
                accessibilityLabel="Ýatlatmalary gaýtadan ýükle"
                style={styles.retryBtn}
              >
                <Text style={styles.retryBtnText}>Gaýtadan synanyş</Text>
              </Pressable>
            </GlassCard>
          ) : null}

          {/* Live Socket.IO reminder:due Banner */}
          {dueBanner && (
            <GlassCard variant="strong" contentStyle={styles.dueCard}>
              <View style={styles.dueHeader}>
                <AlertsIcon size={22} color={Colors.skyBlue} active />
                <View style={{ flex: 1 }}>
                  <Text style={styles.dueTitle}>Derman içmegiň wagty geldi!</Text>
                  <Text style={styles.dueSub}>
                    {dueBanner.medicineName} ({dueBanner.dosage}) • {dueBanner.scheduledTime}
                  </Text>
                </View>
              </View>
              <View style={styles.actionRow}>
                <Pressable
                  onPress={() => handleMarkTaken(dueBanner.reminderId, dueBanner.scheduledTime)}
                  style={styles.takenBtn}
                >
                  <CheckCircleIcon size={18} color="#FFFFFF" />
                  <Text style={styles.takenBtnText}>Içdim</Text>
                </Pressable>
                <Pressable
                  onPress={() => handleSnooze(dueBanner.medicineName, dueBanner.dosage)}
                  style={styles.snoozeBtn}
                >
                  <Text style={styles.snoozeBtnText}>Soňa goý</Text>
                </Pressable>
              </View>
            </GlassCard>
          )}

          {/* Live Socket.IO reminder:missed_guardian_alert Banner */}
          {missedBanner && (
            <GlassCard variant="danger" contentStyle={styles.dueCard}>
              <View style={styles.dueHeader}>
                <SosBellIcon size={22} color={Colors.sosRed} />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.dueTitle, { color: Colors.sosRed }]}>
                    Hossar duýduryşy ({missedBanner.relation})
                  </Text>
                  <Text style={styles.dueSub}>{missedBanner.messageTk}</Text>
                </View>
              </View>
            </GlassCard>
          )}

          {reminders.length === 0 ? (
            <GlassCard variant="subtle" contentStyle={styles.emptyCard}>
              <AlertsIcon size={30} color={Colors.medicalBlue} active />
              <Text style={[styles.emptyTitle, { fontSize: scaled(15) }]}>
                Häzirki wagtda derman ýatlatmasy ýok
              </Text>
              <Text style={styles.emptyDesc}>
                "+ Täze" düwmesine basyp, gündelik derman tertibiňizi goşuň.
              </Text>
            </GlassCard>
          ) : (
            reminders.map((r) => (
              <GlassCard key={r.id} variant="default" contentStyle={styles.reminderCard}>
                <View style={styles.remTop}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.medName, { fontSize: scaled(16) }]}>{r.medicineName}</Text>
                    <Text style={[styles.medSub, { fontSize: scaled(13) }]}>
                      {r.dosage} • Wagt: {r.scheduleTimes.join(', ')}
                    </Text>
                    <Text style={styles.takenCount}>
                      Kabul edilen: {r.takenLogs.length} gezek
                    </Text>
                  </View>
                </View>

                <View style={styles.actionRow}>
                  <Pressable
                    onPress={() => handleMarkTaken(r.id, r.scheduleTimes[0])}
                    style={styles.takenBtn}
                  >
                    <CheckCircleIcon size={18} color="#FFFFFF" />
                    <Text style={styles.takenBtnText}>Içdim</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => handleSnooze(r.medicineName, r.dosage)}
                    style={styles.snoozeBtn}
                  >
                    <Text style={styles.snoozeBtnText}>Soňa goý</Text>
                  </Pressable>
                </View>
              </GlassCard>
            ))
          )}
        </ScrollView>

        {/* Add Reminder Modal */}
        <Modal
          visible={addOpen}
          transparent
          animationType="fade"
          onRequestClose={() => setAddOpen(false)}
        >
          <View style={styles.modalBackdrop}>
            <GlassCard variant="strong" contentStyle={styles.modalCard}>
              <Text style={styles.modalTitle}>Täze derman ýatlatmasy</Text>
              <TextInput
                value={medName}
                onChangeText={setMedName}
                placeholder="Dermanyň ady (meselem: Amlodipin)"
                placeholderTextColor={Colors.navySubtle}
                style={styles.input}
              />
              <TextInput
                value={dosage}
                onChangeText={setDosage}
                placeholder="Mukdary (meselem: 5 mg, 1 gerdejik)"
                placeholderTextColor={Colors.navySubtle}
                style={styles.input}
              />
              <TextInput
                value={timeSlot}
                onChangeText={setTimeSlot}
                placeholder="Wagt (HH:MM, meselem: 09:00)"
                placeholderTextColor={Colors.navySubtle}
                style={styles.input}
              />
              <View style={styles.actionRow}>
                <Pressable onPress={() => setAddOpen(false)} style={styles.snoozeBtn}>
                  <Text style={styles.snoozeBtnText}>Ýatyr</Text>
                </Pressable>
                <Pressable
                  onPress={handleCreateReminder}
                  disabled={saving}
                  style={styles.takenBtn}
                >
                  {saving ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.takenBtnText}>Ýatda sakla</Text>
                  )}
                </Pressable>
              </View>
            </GlassCard>
          </View>
        </Modal>
      </SafeAreaView>
    </AuroraBackground>
  );
}

const createStyles = (Colors: ThemedColors) =>
  StyleSheet.create({
  safe: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
  },
  backBtn: {
    backgroundColor: Colors.glassFillStrong,
    borderWidth: 1.2,
    borderColor: Colors.glassBorder,
    borderRadius: Radii.pill,
    paddingHorizontal: 16,
    minHeight: 44,
    justifyContent: 'center',
  },
  backText: { color: Colors.medicalBlue, fontWeight: '700', fontSize: 14 },
  addBtn: {
    backgroundColor: Colors.skyBlue,
    borderRadius: Radii.pill,
    paddingHorizontal: 16,
    minHeight: 44,
    justifyContent: 'center',
  },
  addText: { color: '#FFFFFF', fontWeight: '800', fontSize: 13 },
  retryBtn: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.sosRed,
    paddingHorizontal: 16,
    minHeight: 44,
    justifyContent: 'center',
    borderRadius: Radii.pill,
  },
  retryBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 13 },
  scroll: {
    paddingHorizontal: Spacing.md,
    paddingBottom: 40,
    gap: 12,
  },
  dueCard: { gap: 12 },
  dueHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  dueTitle: { fontSize: 15, fontWeight: '800', color: Colors.navy },
  dueSub: { fontSize: 13, color: Colors.navyMuted, marginTop: 2 },
  emptyCard: { alignItems: 'center', gap: 8, paddingVertical: 24 },
  emptyTitle: { fontWeight: '800', color: Colors.navy },
  emptyDesc: { fontSize: 13, color: Colors.navyMuted, textAlign: 'center' },
  reminderCard: { gap: 12 },
  remTop: { flexDirection: 'row', alignItems: 'center' },
  medName: { fontWeight: '800', color: Colors.navy },
  medSub: { color: Colors.navyMuted, marginTop: 2, fontWeight: '600' },
  takenCount: { fontSize: 12, color: Colors.vitalGreen, fontWeight: '700', marginTop: 4 },
  actionRow: { flexDirection: 'row', gap: 10 },
  takenBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: Colors.vitalGreen,
    borderRadius: Radii.pill,
    paddingVertical: 12,
  },
  takenBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 14 },
  snoozeBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.glassFillStrong,
    borderWidth: 1.2,
    borderColor: Colors.glassBorder,
    borderRadius: Radii.pill,
    paddingVertical: 12,
  },
  snoozeBtnText: { color: Colors.navy, fontWeight: '700', fontSize: 14 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(11, 31, 68, 0.38)',
    justifyContent: 'center',
    padding: Spacing.lg,
  },
  modalCard: { gap: 12 },
  modalTitle: { fontSize: 17, fontWeight: '800', color: Colors.navy },
  input: {
    backgroundColor: Colors.surfaceInput,
    borderWidth: 1.5,
    borderColor: Colors.inputBorder,
    borderRadius: Radii.sm,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 14,
    color: Colors.navy,
  },
});

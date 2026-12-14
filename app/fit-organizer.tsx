import React, { useMemo, useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { getThemedColors, type ThemedColors } from '../src/theme/themedColors';
import { useNeoTheme } from '../src/store/useThemeStore';
import { router, type Href } from 'expo-router';
import * as Haptics from 'expo-haptics';
import * as Notifications from 'expo-notifications';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AuroraBackground } from '../src/theme/AuroraBackground';
import { GlassCard } from '../src/theme/GlassCard';
import { Colors, Radii, Spacing, Typography } from '../src/theme/tokens';
import {
  CalendarCheckIcon,
  CheckCircleIcon,
  DumbbellPulseIcon,
  WatchSyncIcon,
} from '../src/components/icons/AladaIcons';
import { useAccessibilityStore } from '../src/store/useAccessibilityStore';
import { apiClient, extractApiErrorMessage } from '../src/services/apiClient';
import type { ApiResponse, WellnessCalendarEventItem } from '../src/types/contract';

type CalendarTab = 'daily' | 'checkups';

const CATEGORY_LABELS_TK: Record<WellnessCalendarEventItem['category'], string> = {
  WORKOUT: 'Trenirowka',
  NUTRITION: 'Iýmit',
  WATER: 'Suw',
  SLEEP: 'Uky',
  CHECKUP_MONTHLY: 'Aýlyk barlag',
  CHECKUP_YEARLY: 'Ýyllyk barlag',
};

export default function FitOrganizerScreen() {
  const _isDarkMode = useNeoTheme().isDark;
  const styles = useMemo(() => createStyles(getThemedColors(_isDarkMode)), [_isDarkMode]);
  const scaled = useAccessibilityStore((s) => s.scaled);
  const [tab, setTab] = useState<CalendarTab>('daily');
  const [events, setEvents] = useState<WellnessCalendarEventItem[]>([]);
  const [guidanceTk, setGuidanceTk] = useState<string>('');
  const [highBpCaution, setHighBpCaution] = useState(false);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadCalendar = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await apiClient.get<
        ApiResponse<{
          events: WellnessCalendarEventItem[];
          safetyAdaptation: { highBpCaution: boolean; watchGuidanceTk: string };
        }>
      >('/api/wellness/calendar');
      if (res.data.success) {
        setEvents(res.data.data.events);
        setHighBpCaution(res.data.data.safetyAdaptation.highBpCaution);
        setGuidanceTk(res.data.data.safetyAdaptation.watchGuidanceTk);
      }
    } catch (err) {
      setLoadError(extractApiErrorMessage(err, 'Fit kalendary ýükläp bolmady.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCalendar();
  }, [loadCalendar]);

  const handleGenerateAiPlan = async () => {
    setGenerating(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      const res = await apiClient.post<
        ApiResponse<{ generatedCount: number; highBpAdapted: boolean; events: WellnessCalendarEventItem[] }>
      >('/api/wellness/calendar/generate-ai-plan');
      if (res.data.success) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setEvents(res.data.data.events);
        setHighBpCaution(res.data.data.highBpAdapted);
        try {
          const perm = await Notifications.requestPermissionsAsync();
          if (perm.status === 'granted') {
            await Notifications.scheduleNotificationAsync({
              content: {
                title: 'ALADA Fit Organizer',
                body: 'Gündelik trenirowka we profilaktika meýilnamaňyz taýýar.',
              },
              trigger: {
                type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
                seconds: 60,
              },
            });
          }
        } catch {
          // Notification permission optional
        }
        Alert.alert(
          'AI Meýilnama taýýar!',
          `${res.data.data.generatedCount} sany gündelik fit we aýlyk/ýyllyk profilaktika ýatlatmasy döredildi.`,
        );
      }
    } catch (err) {
      Alert.alert('Ýalňyşlyk', extractApiErrorMessage(err));
    } finally {
      setGenerating(false);
    }
  };

  const handleToggleDone = async (item: WellnessCalendarEventItem) => {
    Haptics.selectionAsync();
    const next = !item.isCompleted;
    setEvents((prev) => prev.map((e) => (e.id === item.id ? { ...e, isCompleted: next } : e)));
    try {
      await apiClient.patch(`/api/wellness/calendar/${item.id}`, { isCompleted: next });
    } catch (err) {
      setEvents((prev) =>
        prev.map((e) => (e.id === item.id ? { ...e, isCompleted: item.isCompleted } : e)),
      );
      Alert.alert('Ýalňyşlyk', extractApiErrorMessage(err));
    }
  };

  const dailyEvents = events.filter(
    (e) => e.category !== 'CHECKUP_MONTHLY' && e.category !== 'CHECKUP_YEARLY',
  );
  const checkupEvents = events.filter(
    (e) => e.category === 'CHECKUP_MONTHLY' || e.category === 'CHECKUP_YEARLY',
  );
  const shown = tab === 'daily' ? dailyEvents : checkupEvents;

  return (
    <AuroraBackground>
      <SafeAreaView style={styles.safe}>
        <View style={styles.header}>
          <Pressable
            onPress={() => router.back()}
            accessibilityRole="button"
            accessibilityLabel="Yza gaýt"
            style={styles.backBtn}
          >
            <Text style={styles.backText}>‹ Yza</Text>
          </Pressable>
          <Text style={[Typography.sectionTitle, { fontSize: scaled(18) }]}>AI Fit Organizer</Text>
          <Pressable
            onPress={() => router.push('/lifestyle-profile')}
            accessibilityRole="button"
            style={styles.profileMiniBtn}
          >
            <Text style={styles.profileMiniText}>Anketa</Text>
          </Pressable>
        </View>

        <ScrollView
          contentContainerStyle={styles.scroll}
          refreshControl={<RefreshControl refreshing={loading} onRefresh={loadCalendar} />}
          showsVerticalScrollIndicator={false}
        >
          {/* GPS Watch & BP Adaptive Guidance Banner */}
          {guidanceTk ? (
            <GlassCard
              variant={highBpCaution ? 'danger' : 'strong'}
              contentStyle={styles.watchRow}
            >
              <WatchSyncIcon size={22} color={highBpCaution ? Colors.sosRed : Colors.vitalGreen} />
              <Text style={[styles.guidanceText, { fontSize: scaled(13) }]}>{guidanceTk}</Text>
            </GlassCard>
          ) : null}

          {/* 1-Tap AI Generate Fit + Checkup Plan CTA */}
          <Pressable
            onPress={handleGenerateAiPlan}
            disabled={generating}
            accessibilityRole="button"
            style={styles.generateBtn}
          >
            {generating ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <DumbbellPulseIcon size={20} color="#FFFFFF" />
                <Text style={[styles.generateBtnText, { fontSize: scaled(15) }]}>
                  AI Meýilnama düz (Sagat + Durmuş ýörelgäm)
                </Text>
              </>
            )}
          </Pressable>

          {/* Segmented Bar: Gündelik Fit | Aýlyk / Ýyllyk Profilaktika */}
          <View style={styles.segmentBar}>
            <Pressable
              onPress={() => {
                Haptics.selectionAsync();
                setTab('daily');
              }}
              style={[styles.segmentBtn, tab === 'daily' && styles.segmentBtnActive]}
            >
              <Text style={[styles.segmentText, tab === 'daily' && styles.segmentTextActive]}>
                Gündelik Fit ({dailyEvents.length})
              </Text>
            </Pressable>
            <Pressable
              onPress={() => {
                Haptics.selectionAsync();
                setTab('checkups');
              }}
              style={[styles.segmentBtn, tab === 'checkups' && styles.segmentBtnActive]}
            >
              <Text style={[styles.segmentText, tab === 'checkups' && styles.segmentTextActive]}>
                Profilaktika ({checkupEvents.length})
              </Text>
            </Pressable>
          </View>

          {loadError ? (
            <GlassCard variant="danger" contentStyle={styles.gap10}>
              <Text style={styles.errorText}>{loadError}</Text>
              <Pressable onPress={() => void loadCalendar()} style={styles.retryBtn}>
                <Text style={styles.retryBtnText}>Gaýtadan synanyş</Text>
              </Pressable>
            </GlassCard>
          ) : shown.length === 0 ? (
            <GlassCard variant="subtle" contentStyle={styles.emptyCard}>
              <CalendarCheckIcon size={30} color={Colors.skyBlue} />
              <Text style={[styles.emptyTitle, { fontSize: scaled(15) }]}>
                Entek meýilnama döredilmedik
              </Text>
              <Text style={styles.emptyDesc}>
                Ýokardaky "AI Meýilnama düz" düwmesine basyň, ulgam GPS sagadyňyza we durmuş
                ýörelgäňize görä kalendar düzer.
              </Text>
            </GlassCard>
          ) : (
            shown.map((item, idx) => {
              const pct = item.isCompleted ? 100 : Math.min(85, 25 + (idx % 4) * 18);
              return (
              <GlassCard key={item.id} variant="strong" radius={22} contentStyle={styles.eventCard}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <View
                    style={{
                      width: 46,
                      height: 46,
                      borderRadius: 15,
                      backgroundColor: '#B5F23D',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <DumbbellPulseIcon size={22} color="#0D1017" />
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text
                      style={[
                        styles.eventTitle,
                        { fontSize: scaled(15) },
                        item.isCompleted && styles.eventTitleDone,
                      ]}
                    >
                      {item.titleTk}
                    </Text>
                    <Text style={styles.eventDate}>
                      {CATEGORY_LABELS_TK[item.category]} · {new Date(item.scheduledAt).toTimeString().slice(0, 5)}
                    </Text>
                  </View>
                </View>

                <Text style={[styles.eventDesc, { fontSize: scaled(13) }]}>
                  {item.descriptionTk}
                </Text>

                {/* Vivid Lime Progress Bar (matching Screenshot 3: Challenges) */}
                <View
                  style={{
                    height: 18,
                    borderRadius: 99,
                    backgroundColor: 'rgba(148, 163, 184, 0.22)',
                    overflow: 'hidden',
                  }}
                >
                  <View
                    style={{
                      width: `${pct}%`,
                      height: '100%',
                      borderRadius: 99,
                      backgroundColor: '#B5F23D',
                      justifyContent: 'center',
                      alignItems: 'center',
                    }}
                  >
                    <Text style={{ fontSize: 10, fontWeight: '800', color: '#0D1017' }}>
                      {pct}%
                    </Text>
                  </View>
                </View>

                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <Pressable
                    onPress={() => void handleToggleDone(item)}
                    accessibilityRole="button"
                    style={[
                      styles.doneBtn,
                      {
                        flex: 1,
                        borderRadius: 99,
                        backgroundColor: item.isCompleted ? '#22C55E' : '#B5F23D',
                      },
                    ]}
                  >
                    <CheckCircleIcon
                      size={16}
                      color={item.isCompleted ? '#FFFFFF' : '#0D1017'}
                    />
                    <Text
                      style={[
                        styles.doneBtnText,
                        { color: item.isCompleted ? '#FFFFFF' : '#0D1017' },
                      ]}
                    >
                      {item.isCompleted ? 'Ýerine ýetirildi' : 'Ýerine ýetirdim'}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      Haptics.selectionAsync();
                      router.push('/book-appointment' as Href);
                    }}
                    style={[
                      styles.doneBtn,
                      {
                        flex: 1,
                        borderRadius: 99,
                        backgroundColor: 'rgba(148, 163, 184, 0.16)',
                      },
                    ]}
                  >
                    <Text style={{ color: Colors.medicalBlue, fontWeight: '700', fontSize: 13 }}>
                      Lukmana ýazyl
                    </Text>
                  </Pressable>
                </View>
              </GlassCard>
              );
            })
          )}
        </ScrollView>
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
  profileMiniBtn: {
    backgroundColor: Colors.skyBlueSoft,
    borderRadius: Radii.pill,
    paddingHorizontal: 14,
    minHeight: 44,
    justifyContent: 'center',
  },
  profileMiniText: { color: Colors.medicalBlue, fontWeight: '800', fontSize: 13 },
  scroll: {
    paddingHorizontal: Spacing.md,
    paddingBottom: 44,
    gap: 12,
  },
  watchRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  guidanceText: { flex: 1, color: Colors.navy, fontWeight: '600', lineHeight: 19 },
  generateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.skyBlue,
    borderRadius: Radii.pill,
    minHeight: 50,
    paddingHorizontal: 16,
  },
  generateBtnText: { color: '#FFFFFF', fontWeight: '800' },
  segmentBar: {
    flexDirection: 'row',
    backgroundColor: Colors.glassFillStrong,
    borderWidth: 1.5,
    borderColor: Colors.glassBorder,
    borderRadius: Radii.pill,
    padding: 4,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentBtnActive: { backgroundColor: Colors.skyBlue },
  segmentText: { fontSize: 13, fontWeight: '700', color: Colors.navyMuted },
  segmentTextActive: { color: '#FFFFFF' },
  gap10: { gap: 10 },
  emptyCard: { alignItems: 'center', gap: 8, paddingVertical: 24 },
  emptyTitle: { fontWeight: '800', color: Colors.navy },
  emptyDesc: { fontSize: 13, color: Colors.navyMuted, textAlign: 'center', lineHeight: 19 },
  eventCard: { gap: 8 },
  eventTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  catBadge: {
    backgroundColor: Colors.skyBlueSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.pill,
  },
  catBadgeText: { fontSize: 11, fontWeight: '800', color: Colors.medicalBlue },
  eventDate: { fontSize: 12, fontWeight: '600', color: Colors.navyMuted },
  eventTitle: { fontWeight: '800', color: Colors.navy },
  eventTitleDone: { textDecorationLine: 'line-through', opacity: 0.65 },
  eventDesc: { color: Colors.navyMuted, lineHeight: 18 },
  doneBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: Colors.vitalGreenSoft,
    borderRadius: Radii.pill,
    minHeight: 44,
    marginTop: 4,
  },
  doneBtnCompleted: { backgroundColor: Colors.vitalGreen },
  doneBtnText: { color: Colors.vitalGreen, fontWeight: '800', fontSize: 14 },
  errorText: { color: Colors.sosRed, fontSize: 13, fontWeight: '700' },
  retryBtn: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.sosRed,
    borderRadius: Radii.pill,
    paddingHorizontal: 16,
    minHeight: 44,
    justifyContent: 'center',
  },
  retryBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 13 },
});

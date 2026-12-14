import React, { useMemo, useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { getThemedColors, type ThemedColors } from '../../src/theme/themedColors';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AuroraBackground } from '../../src/theme/AuroraBackground';
import { TabTransitionView } from '../../src/components/TabTransitionView';
import { GlassCard } from '../../src/theme/GlassCard';
import { NeoSegmentedControl } from '../../src/components/NeoSegmentedControl';
import { MotionSection } from '../../src/components/MotionPrimitives';
import { Colors, Radii, Spacing, Typography } from '../../src/theme/tokens';
import {
  AlertsIcon,
  BloodDropIcon,
  ChevronRightIcon,
  GpsPinIcon,
  HeartIcon,
  WardsIcon,
  WatchSyncIcon,
} from '../../src/components/icons/AladaIcons';
import { VitalsSparklineCard, type SparklinePoint } from '../../src/components/VitalsSparklineCard';
import { useAccessibilityStore } from '../../src/store/useAccessibilityStore';
import { useAuthStore } from '../../src/store/useAuthStore';
import { useThemeStore } from '../../src/store/useThemeStore';
import { apiClient, extractApiErrorMessage } from '../../src/services/apiClient';
import {
  BloodType,
  Gender,
  Region,
  type ApiResponse,
  type WardDependentItem,
} from '../../src/types/contract';

type SegmentKey = 'wards' | 'stats';

interface HistorySeriesItem {
  id: string;
  systolicBp: number | null;
  diastolicBp: number | null;
  heartRate: number | null;
  spo2: number | null;
  recordedAt: string;
}

interface HistoryResponse {
  summary: {
    count: number;
    anomalyCount: number;
    systolicBp: { min: number | null; max: number | null; avg: number | null };
    diastolicBp: { min: number | null; max: number | null; avg: number | null };
    heartRate: { min: number | null; max: number | null; avg: number | null };
    spo2: { min: number | null; max: number | null; avg: number | null };
  };
  series: HistorySeriesItem[];
}

function buildSvgPaths(values: number[], minVal: number, maxVal: number): { line: string; area: string } {
  const safeVals = values.length >= 2 ? values : [minVal + (maxVal - minVal) * 0.45, minVal + (maxVal - minVal) * 0.55];
  const width = 300;
  const height = 68;
  const padY = 8;
  const span = Math.max(1, maxVal - minVal);

  const pts = safeVals.map((v, i) => {
    const x = (i / (safeVals.length - 1)) * width;
    const clamped = Math.max(minVal, Math.min(maxVal, v));
    const y = height - padY - ((clamped - minVal) / span) * (height - padY * 2);
    return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)) };
  });

  const line = pts.map((p, idx) => `${idx === 0 ? 'M' : 'L'}${p.x},${p.y}`).join(' ');
  const area = `${line} L${width},72 L0,72 Z`;
  return { line, area };
}

export default function MonitoringTabScreen() {
  const _isDarkMode = useThemeStore((s) => s.isDark);
  const styles = useMemo(() => createStyles(getThemedColors(_isDarkMode)), [_isDarkMode]);
  const scaled = useAccessibilityStore((s) => s.scaled);
  const { profile, latestTelemetry, refreshProfile } = useAuthStore();
  const { palette: theme } = useThemeStore();

  const [segment, setSegment] = useState<SegmentKey>('wards');
  const [period, setPeriod] = useState<'1' | '7' | '30'>('7');
  const [wards, setWards] = useState<WardDependentItem[]>([]);
  const [history, setHistory] = useState<HistoryResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  // 6-Digit Watch Pairing Modal State
  const [pairModalOpen, setPairModalOpen] = useState(false);
  const [pairCode, setPairCode] = useState('');
  const [pairTargetWardId, setPairTargetWardId] = useState<string | null>(null);
  const [pairTargetName, setPairTargetName] = useState('Öz hasabym');
  const [pairing, setPairing] = useState(false);

  // Add Ward Modal State
  const [addWardOpen, setAddWardOpen] = useState(false);
  const [wFirstName, setWFirstName] = useState('');
  const [wLastName, setWLastName] = useState('');
  const [wAge, setWAge] = useState('68');
  const [wRelation, setWRelation] = useState('Ejesi');
  const [addingWard, setAddingWard] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [wardsRes, histRes] = await Promise.all([
        apiClient.get<ApiResponse<{ wards: WardDependentItem[] }>>('/api/citizen/wards'),
        profile?.id
          ? apiClient.get<ApiResponse<HistoryResponse>>(
              `/api/integrations/telemetry/${profile.id}/history?days=${period}&limit=40`,
            )
          : Promise.resolve(null),
      ]);
      if (wardsRes.data.success) {
        setWards(wardsRes.data.data.wards);
      }
      if (histRes && histRes.data.success) {
        setHistory(histRes.data.data);
      }
    } catch (err) {
      setLoadError(
        extractApiErrorMessage(err, 'Maglumatlary ýükläp bolmady. Baglanyşygy barlaň.'),
      );
    } finally {
      setLoading(false);
    }
  }, [profile?.id, period]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleAdjustThreshold = async (ward: WardDependentItem, deltaSys: number) => {
    const nextSys = Math.max(120, Math.min(220, ward.bpThresholdSys + deltaSys));
    const nextDia = Math.max(70, Math.min(130, ward.bpThresholdDia + Math.round(deltaSys * 0.5)));
    Haptics.selectionAsync();
    try {
      const res = await apiClient.patch<ApiResponse<{ ward: WardDependentItem }>>(
        `/api/citizen/wards/${ward.id}`,
        { bpThresholdSys: nextSys, bpThresholdDia: nextDia },
      );
      if (res.data.success) {
        setWards((prev) =>
          prev.map((w) =>
            w.id === ward.id ? { ...w, bpThresholdSys: nextSys, bpThresholdDia: nextDia } : w,
          ),
        );
      }
    } catch (err) {
      Alert.alert('Ýalňyşlyk', extractApiErrorMessage(err));
    }
  };

  const handlePairWatch = async () => {
    const cleaned = pairCode.replace(/\D/g, '');
    if (cleaned.length !== 6) {
      Alert.alert('6 sanly kod', 'Alada Watch ekranyndaky 6 belgili kody doly giriziň.');
      return;
    }
    setPairing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      const res = await apiClient.post<
        ApiResponse<{ paired: boolean; watchDeviceId: string }>
      >('/api/integrations/watch/pair', {
        code: cleaned,
        ...(pairTargetWardId ? { wardDependentId: pairTargetWardId } : { profileId: profile?.id }),
      });
      if (res.data.success) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setPairModalOpen(false);
        setPairCode('');
        Alert.alert(
          'Sagat birikdirildi!',
          `Alada Watch (${res.data.data.watchDeviceId}) "${pairTargetName}" hasabyna üstünlikli birikdirildi.`,
        );
        await Promise.all([loadData(), refreshProfile()]);
      }
    } catch (err) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert('Jübütleşdirme ýalňyşlygy', extractApiErrorMessage(err));
    } finally {
      setPairing(false);
    }
  };

  const handleAddWard = async () => {
    if (!wFirstName.trim() || !wLastName.trim()) {
      Alert.alert('Maglumat ýetmeýär', 'Hossarlykdaky adamyň adyny we familiýasyny giriziň.');
      return;
    }
    setAddingWard(true);
    try {
      const res = await apiClient.post<ApiResponse<{ ward: WardDependentItem }>>(
        '/api/citizen/wards',
        {
          firstName: wFirstName.trim(),
          lastName: wLastName.trim(),
          age: Number(wAge) || 65,
          gender: Gender.FEMALE,
          bloodType: BloodType.O_POS,
          region: profile?.region ?? Region.ASHGABAT,
          relation: wRelation.trim() || 'Ýakynym',
          gpsConsent: true,
        },
      );
      if (res.data.success) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setAddWardOpen(false);
        setWFirstName('');
        setWLastName('');
        await loadData();
      }
    } catch (err) {
      Alert.alert('Ýalňyşlyk', extractApiErrorMessage(err));
    } finally {
      setAddingWard(false);
    }
  };

  // Compute real chart paths from telemetry history
  const sysSeries = (history?.series ?? [])
    .map((s) => s.systolicBp)
    .filter((v): v is number => v !== null);
  const hrSeries = (history?.series ?? [])
    .map((s) => s.heartRate)
    .filter((v): v is number => v !== null);
  const spo2Series = (history?.series ?? [])
    .map((s) => s.spo2)
    .filter((v): v is number => v !== null);

  const bpPaths = buildSvgPaths(sysSeries.length >= 2 ? sysSeries : [118, 124, 121, 128, 124], 80, 190);
  const hrPaths = buildSvgPaths(hrSeries.length >= 2 ? hrSeries : [72, 78, 76, 82, 78], 50, 150);
  const spo2Paths = buildSvgPaths(spo2Series.length >= 2 ? spo2Series : [97, 98, 98, 99, 98], 88, 100);

  const latestSys = latestTelemetry?.systolicBp ?? history?.summary.systolicBp.avg ?? 124;
  const latestDia = latestTelemetry?.diastolicBp ?? history?.summary.diastolicBp.avg ?? 82;
  const latestHr = latestTelemetry?.heartRate ?? history?.summary.heartRate.avg ?? 78;
  const latestSpo2 = latestTelemetry?.spo2 ?? history?.summary.spo2.avg ?? 98;

  return (
    <AuroraBackground>
      <TabTransitionView>
      <SafeAreaView style={styles.safe}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={loading} onRefresh={loadData} />}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
            <Image
              source={require('../../assets/images/alada-logo.png')}
              style={{ width: 52, height: 52 }}
              resizeMode="contain"
            />
            <Text style={[Typography.screenTitle, { fontSize: scaled(21), color: theme.textPrimary }]}>
              Gözegçilik
            </Text>
            <View style={{ width: 52 }} />
          </View>

          {/* Dynamic Spring-Sliding Segmented Control: Hossarlar | Statistika */}
          <NeoSegmentedControl
            value={segment}
            onChange={setSegment}
            options={[
              { key: 'wards', label: 'Hossarlar' },
              { key: 'stats', label: 'Statistika' },
            ]}
          />

          {/* Quick Action Row: Pair Wear OS Watch & Reminders */}
          <View style={styles.quickActionRow}>
            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setPairTargetWardId(null);
                setPairTargetName(profile ? `${profile.firstName} (Özüm)` : 'Öz hasabym');
                setPairModalOpen(true);
              }}
              style={styles.pairBtn}
            >
              <WatchSyncIcon size={18} color="#FFFFFF" />
              <Text style={styles.pairBtnText}>Watch birikdir (6 kod)</Text>
            </Pressable>

            <Pressable
              onPress={() => {
                Haptics.selectionAsync();
                router.push('/reminders');
              }}
              style={styles.remindersBtn}
            >
              <AlertsIcon size={18} color={Colors.medicalBlue} active />
              <Text style={styles.remindersBtnText}>Ýatlatmalar</Text>
              <ChevronRightIcon size={16} color={Colors.medicalBlue} />
            </Pressable>
          </View>

          {loadError ? (
            <GlassCard variant="danger" contentStyle={styles.errorBanner}>
              <Text style={styles.errorBannerText}>{loadError}</Text>
              <Pressable
                onPress={() => void loadData()}
                accessibilityRole="button"
                accessibilityLabel="Maglumatlary gaýtadan ýükle"
                style={styles.retryBtn}
              >
                <Text style={styles.retryBtnText}>Gaýtadan synanyş</Text>
              </Pressable>
            </GlassCard>
          ) : null}

          {segment === 'wards' ? (
            <View style={styles.sectionGap}>
              <View style={styles.sectionTop}>
                <Text style={[styles.sectionHeading, { fontSize: scaled(16) }]}>
                  Hossarlyk edýän adamlarym ({wards.length})
                </Text>
                <Pressable
                  onPress={() => {
                    Haptics.selectionAsync();
                    setAddWardOpen(true);
                  }}
                  style={styles.addMiniBtn}
                >
                  <Text style={styles.addMiniText}>+ Goş</Text>
                </Pressable>
              </View>

              {wards.length === 0 ? (
                <GlassCard variant="subtle" contentStyle={styles.emptyCard}>
                  <WardsIcon size={30} color={Colors.medicalBlue} />
                  <Text style={[styles.emptyTitle, { fontSize: scaled(15) }]}>
                    Entek hossarlyk ýazgysy ýok
                  </Text>
                  <Text style={[styles.emptyDesc, { fontSize: scaled(13) }]}>
                    Ýaşuly ene-ataňyzy goşup, olaryň Alada Watch sagadyny 6 sanly kod bilen
                    birikdiriň.
                  </Text>
                </GlassCard>
              ) : (
                wards.map((ward) => {
                  const wp = ward.wardProfile;
                  const lastTel = wp.telemetry?.[0];
                  const bpText =
                    lastTel?.systolicBp && lastTel?.diastolicBp
                      ? `${lastTel.systolicBp}/${lastTel.diastolicBp} mmHg`
                      : 'Ölçeg garaşylýar';
                  return (
                    <GlassCard key={ward.id} variant="default" contentStyle={styles.wardCard}>
                      <View style={styles.wardHeader}>
                        <View style={styles.wardIconBox}>
                          <WardsIcon size={22} color={Colors.medicalBlue} />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.wardName, { fontSize: scaled(16) }]}>
                            {wp.firstName} {wp.lastName}
                          </Text>
                          <Text style={[styles.wardSub, { fontSize: scaled(12) }]}>
                            {ward.relation} • {wp.age} ýaş • {bpText}
                          </Text>
                        </View>
                        <View style={styles.gpsBadge}>
                          <GpsPinIcon
                            size={14}
                            color={wp.gpsConsent ? Colors.vitalGreen : Colors.navySubtle}
                          />
                          <Text style={styles.gpsBadgeText}>
                            {wp.gpsConsent ? 'GPS' : 'Ýok'}
                          </Text>
                        </View>
                      </View>

                      {/* Custom BP Alert Threshold Adjuster */}
                      <View style={styles.thresholdRow}>
                        <View style={styles.thresholdInfo}>
                          <Text style={styles.thresholdCaption}>Awto-SOS çägi</Text>
                          <Text style={styles.thresholdLabel}>
                            {ward.bpThresholdSys}/{ward.bpThresholdDia} mmHg
                          </Text>
                        </View>
                        <View style={styles.stepperRow}>
                          <Pressable
                            onPress={() => handleAdjustThreshold(ward, -5)}
                            style={styles.stepBtn}
                            accessibilityLabel="Awto-SOS çägini 5 azalt"
                          >
                            <Text style={styles.stepBtnText}>−5</Text>
                          </Pressable>
                          <Pressable
                            onPress={() => handleAdjustThreshold(ward, 5)}
                            style={styles.stepBtn}
                            accessibilityLabel="Awto-SOS çägini 5 köpelt"
                          >
                            <Text style={styles.stepBtnText}>+5</Text>
                          </Pressable>
                        </View>
                      </View>

                      {/* Watch Pairing Footer */}
                      <View style={styles.wardFooter}>
                        <Text style={styles.watchStatusText}>
                          {ward.watchDeviceId
                            ? `Sagat: ${ward.watchDeviceId}`
                            : 'Alada Watch birikdirilmedik'}
                        </Text>
                        <Pressable
                          onPress={() => {
                            Haptics.selectionAsync();
                            setPairTargetWardId(ward.id);
                            setPairTargetName(`${wp.firstName} (${ward.relation})`);
                            setPairModalOpen(true);
                          }}
                          style={styles.linkWatchMini}
                        >
                          <WatchSyncIcon size={14} color={Colors.medicalBlue} />
                          <Text style={styles.linkWatchMiniText}>
                            {ward.watchDeviceId ? 'Çalyş' : 'Sagat birikdir'}
                          </Text>
                        </Pressable>
                      </View>
                    </GlassCard>
                  );
                })
              )}
            </View>
          ) : (
            /* STATISTIKA SEGMENT: Fully Interactive Gün / Hepde / Aý Dynamic Charts */
            <MotionSection key={`stats-${period}`} index={0} style={styles.sectionGap}>
              <NeoSegmentedControl
                value={period}
                onChange={setPeriod}
                options={[
                  { key: '1', label: 'Gün' },
                  { key: '7', label: 'Hepde' },
                  { key: '30', label: 'Aý' },
                ]}
              />

              {(() => {
                const rawSeries = history?.series ?? [];
                const periodLabels: Record<'1' | '7' | '30', string[]> = {
                  '1': ['08:00', '10:30', '13:00', '15:30', '18:00', '20:30'],
                  '7': ['Du', 'Si', 'Ça', 'Pe', 'An', 'Şe', 'Ýe'],
                  '30': ['1-nji hepde', '2-nji hepde', '3-nji hepde', '4-nji hepde', 'Şu gün'],
                };

                const formatStamp = (iso: string) => {
                  const d = new Date(iso);
                  if (period === '1') return d.toTimeString().slice(0, 5);
                  return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}`;
                };

                const bpPoints: SparklinePoint[] =
                  rawSeries.filter((s) => s.systolicBp != null).length >= 2
                    ? rawSeries
                        .filter((s) => s.systolicBp != null)
                        .slice(-10)
                        .map((s) => ({
                          value: s.systolicBp!,
                          label: formatStamp(s.recordedAt),
                          displayValue: `${s.systolicBp}/${s.diastolicBp ?? 80}`,
                        }))
                    : periodLabels[period].map((lbl, i) => {
                        const sys =
                          period === '1'
                            ? [118, 122, 126, 124, 121, 124][i]
                            : period === '7'
                              ? [120, 125, 122, 128, 124, 119, 124][i]
                              : [126, 124, 122, 125, 124][i];
                        const dia = Math.round(sys * 0.66);
                        return { value: sys, label: lbl, displayValue: `${sys}/${dia}` };
                      });

                const hrPoints: SparklinePoint[] =
                  rawSeries.filter((s) => s.heartRate != null).length >= 2
                    ? rawSeries
                        .filter((s) => s.heartRate != null)
                        .slice(-10)
                        .map((s) => ({
                          value: s.heartRate!,
                          label: formatStamp(s.recordedAt),
                          displayValue: `${s.heartRate}`,
                        }))
                    : periodLabels[period].map((lbl, i) => {
                        const hr =
                          period === '1'
                            ? [72, 76, 82, 79, 75, 78][i]
                            : period === '7'
                              ? [74, 78, 76, 81, 77, 73, 78][i]
                              : [79, 77, 76, 80, 78][i];
                        return { value: hr, label: lbl, displayValue: `${hr}` };
                      });

                const spo2Points: SparklinePoint[] =
                  rawSeries.filter((s) => s.spo2 != null).length >= 2
                    ? rawSeries
                        .filter((s) => s.spo2 != null)
                        .slice(-10)
                        .map((s) => ({
                          value: s.spo2!,
                          label: formatStamp(s.recordedAt),
                          displayValue: `${s.spo2}%`,
                        }))
                    : periodLabels[period].map((lbl, i) => {
                        const sp =
                          period === '1'
                            ? [98, 99, 98, 97, 98, 98][i]
                            : period === '7'
                              ? [98, 98, 99, 97, 98, 99, 98][i]
                              : [98, 99, 98, 98, 98][i];
                        return { value: sp, label: lbl, displayValue: `${sp}%` };
                      });

                const periodTag = period === '1' ? 'Şu gün' : period === '7' ? '7 günlük' : '30 günlük';

                return (
                  <>
                    <VitalsSparklineCard
                      title="Gan basyşy · Nokada basyp gör"
                      icon={<BloodDropIcon size={22} color={Colors.skyBlue} />}
                      value={`${Math.round(latestSys)}/${Math.round(latestDia)}`}
                      unit="mmHg"
                      trendText={
                        history && history.summary.count > 0
                          ? `${history.summary.count} ölçeg`
                          : periodTag
                      }
                      accentColor={Colors.skyBlue}
                      gradientId={`histBpGrad-${period}`}
                      points={bpPoints}
                    />

                    <VitalsSparklineCard
                      title="Ýürek urşy · Nokada basyp gör"
                      icon={<HeartIcon size={22} color={Colors.sosRed} active />}
                      value={`${Math.round(latestHr)}`}
                      numericValue={latestHr}
                      unit="BPM"
                      trendText={
                        history && history.summary.count > 0
                          ? `Anomaliýa: ${history.summary.anomalyCount}`
                          : periodTag
                      }
                      accentColor={Colors.sosRed}
                      gradientId={`histHrGrad-${period}`}
                      points={hrPoints}
                    />

                    <VitalsSparklineCard
                      title="Kislorod (SpO₂) · Nokada basyp gör"
                      icon={<BloodDropIcon size={22} color={Colors.vitalGreen} />}
                      value={`${Math.round(latestSpo2)}%`}
                      unit=""
                      trendText={periodTag}
                      accentColor={Colors.vitalGreen}
                      gradientId={`histSpo2Grad-${period}`}
                      points={spo2Points}
                    />
                  </>
                );
              })()}
            </MotionSection>
          )}
        </ScrollView>

        {/* Modal: Alada Watch birikdir (6 sanly kod) */}
        <Modal
          visible={pairModalOpen}
          transparent
          animationType="fade"
          onRequestClose={() => setPairModalOpen(false)}
        >
          <View style={styles.modalBackdrop}>
            <GlassCard variant="strong" contentStyle={styles.modalCard}>
              <View style={styles.modalHeader}>
                <WatchSyncIcon size={24} color={Colors.skyBlue} />
                <Text style={styles.modalTitle}>Alada Watch birikdir (6 sanly kod)</Text>
              </View>
              <Text style={styles.modalSubtitle}>
                Birikdiriljek hasap: <Text style={{ fontWeight: '800' }}>{pairTargetName}</Text>
              </Text>

              <TextInput
                value={pairCode}
                onChangeText={(t) => setPairCode(t.replace(/\D/g, '').slice(0, 6))}
                placeholder="123456"
                placeholderTextColor={Colors.navySubtle}
                keyboardType="number-pad"
                maxLength={6}
                style={styles.codeInput}
              />

              <View style={styles.modalActions}>
                <Pressable
                  onPress={() => setPairModalOpen(false)}
                  style={[styles.modalBtn, styles.modalBtnCancel]}
                >
                  <Text style={styles.modalBtnCancelText}>Ýatyr</Text>
                </Pressable>
                <Pressable
                  onPress={handlePairWatch}
                  disabled={pairing}
                  style={[styles.modalBtn, styles.modalBtnPrimary]}
                >
                  {pairing ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.modalBtnPrimaryText}>Birikdir</Text>
                  )}
                </Pressable>
              </View>
            </GlassCard>
          </View>
        </Modal>

        {/* Modal: Add Elderly / Dependent Ward */}
        <Modal
          visible={addWardOpen}
          transparent
          animationType="fade"
          onRequestClose={() => setAddWardOpen(false)}
        >
          <View style={styles.modalBackdrop}>
            <GlassCard variant="strong" contentStyle={styles.modalCard}>
              <Text style={styles.modalTitle}>Täze hossarlyk goşmak</Text>
              <TextInput
                value={wFirstName}
                onChangeText={setWFirstName}
                placeholder="Ady (meselem: Ogulbossan)"
                placeholderTextColor={Colors.navySubtle}
                style={styles.modalInput}
              />
              <TextInput
                value={wLastName}
                onChangeText={setWLastName}
                placeholder="Familiýasy"
                placeholderTextColor={Colors.navySubtle}
                style={styles.modalInput}
              />
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <TextInput
                  value={wAge}
                  onChangeText={setWAge}
                  placeholder="Ýaşy"
                  placeholderTextColor={Colors.navySubtle}
                  keyboardType="number-pad"
                  style={[styles.modalInput, { flex: 1 }]}
                />
                <TextInput
                  value={wRelation}
                  onChangeText={setWRelation}
                  placeholder="Garyndaşlygy (Ejesi)"
                  placeholderTextColor={Colors.navySubtle}
                  style={[styles.modalInput, { flex: 1.4 }]}
                />
              </View>
              <View style={styles.modalActions}>
                <Pressable
                  onPress={() => setAddWardOpen(false)}
                  style={[styles.modalBtn, styles.modalBtnCancel]}
                >
                  <Text style={styles.modalBtnCancelText}>Ýatyr</Text>
                </Pressable>
                <Pressable
                  onPress={handleAddWard}
                  disabled={addingWard}
                  style={[styles.modalBtn, styles.modalBtnPrimary]}
                >
                  {addingWard ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.modalBtnPrimaryText}>Goş</Text>
                  )}
                </Pressable>
              </View>
            </GlassCard>
          </View>
        </Modal>
      </SafeAreaView>
      </TabTransitionView>
    </AuroraBackground>
  );
}

const createStyles = (Colors: ThemedColors) =>
  StyleSheet.create({
  safe: { flex: 1 },
  scroll: {
    paddingHorizontal: Spacing.md,
    paddingTop: 10,
    paddingBottom: 120,
    gap: 12,
  },
  titleCenter: { textAlign: 'center' },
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
    paddingVertical: 10,
    borderRadius: Radii.pill,
    alignItems: 'center',
  },
  segmentBtnActive: { backgroundColor: Colors.skyBlue },
  segmentText: { fontSize: 14, fontWeight: '700', color: Colors.navyMuted },
  segmentTextActive: { color: '#FFFFFF' },
  quickActionRow: { flexDirection: 'row', gap: 10 },
  pairBtn: {
    flex: 1.2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: Colors.medicalBlue,
    borderRadius: Radii.pill,
    paddingVertical: 11,
    paddingHorizontal: 12,
  },
  pairBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  remindersBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.glassFillStrong,
    borderWidth: 1.2,
    borderColor: Colors.glassBorder,
    borderRadius: Radii.pill,
    paddingVertical: 11,
    paddingHorizontal: 12,
  },
  remindersBtnText: { color: Colors.medicalBlue, fontSize: 13, fontWeight: '700' },
  sectionGap: { gap: 12 },
  sectionTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionHeading: { fontWeight: '700', color: Colors.navy },
  addMiniBtn: {
    backgroundColor: Colors.skyBlueSoft,
    paddingHorizontal: 14,
    paddingVertical: 11,
    minHeight: 44,
    justifyContent: 'center',
    borderRadius: Radii.pill,
  },
  addMiniText: { color: Colors.medicalBlue, fontWeight: '800', fontSize: 13 },
  emptyCard: { alignItems: 'center', gap: 8, paddingVertical: 22 },
  emptyTitle: { fontWeight: '700', color: Colors.navy },
  emptyDesc: { color: Colors.navyMuted, textAlign: 'center', lineHeight: 19 },
  wardCard: { gap: 12 },
  wardHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  wardIconBox: {
    width: 42,
    height: 42,
    borderRadius: 15,
    backgroundColor: Colors.skyBlueSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wardName: { fontWeight: '800', color: Colors.navy },
  wardSub: { color: Colors.navyMuted, marginTop: 2, fontWeight: '600' },
  gpsBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.vitalGreenSoft,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radii.pill,
  },
  gpsBadgeText: { fontSize: 11, fontWeight: '800', color: Colors.navy },
  thresholdRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    backgroundColor: Colors.surfaceChip,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    borderRadius: Radii.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    overflow: 'hidden',
  },
  thresholdInfo: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  thresholdCaption: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.navyMuted,
  },
  thresholdLabel: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.navy,
    fontVariant: ['tabular-nums'],
  },
  stepperRow: {
    flexDirection: 'row',
    gap: 6,
    flexShrink: 0,
  },
  stepBtn: {
    backgroundColor: Colors.skyBlueSoft,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    borderRadius: 11,
    width: 40,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnText: { color: Colors.skyBlue, fontWeight: '800', fontSize: 13 },
  wardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 2,
  },
  watchStatusText: { fontSize: 12, fontWeight: '600', color: Colors.navyMuted },
  linkWatchMini: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.skyBlueSoft,
    paddingHorizontal: 14,
    minHeight: 44,
    borderRadius: Radii.pill,
  },
  errorBanner: { gap: 10 },
  errorBannerText: { color: Colors.sosRed, fontSize: 13, fontWeight: '700' },
  retryBtn: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.sosRed,
    paddingHorizontal: 16,
    minHeight: 44,
    justifyContent: 'center',
    borderRadius: Radii.pill,
  },
  retryBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 13 },
  linkWatchMiniText: { color: Colors.medicalBlue, fontWeight: '700', fontSize: 12 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(11, 31, 68, 0.38)',
    justifyContent: 'center',
    padding: Spacing.lg,
  },
  modalCard: { gap: 12 },
  modalHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  modalTitle: { fontSize: 17, fontWeight: '800', color: Colors.navy, flex: 1 },
  modalSubtitle: { fontSize: 13, color: Colors.navyMuted },
  codeInput: {
    backgroundColor: Colors.surfaceInput,
    borderWidth: 1.5,
    borderColor: Colors.inputBorderFocused,
    borderRadius: Radii.md,
    paddingVertical: 14,
    textAlign: 'center',
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: 10,
    color: Colors.navy,
  },
  modalInput: {
    backgroundColor: Colors.surfaceInput,
    borderWidth: 1.5,
    borderColor: Colors.inputBorder,
    borderRadius: Radii.sm,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 14,
    color: Colors.navy,
  },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 4 },
  modalBtn: { flex: 1, paddingVertical: 13, borderRadius: Radii.md, alignItems: 'center' },
  modalBtnCancel: { backgroundColor: Colors.skyBlueSoft },
  modalBtnCancelText: { color: Colors.medicalBlue, fontWeight: '700' },
  modalBtnPrimary: { backgroundColor: Colors.skyBlue },
  modalBtnPrimaryText: { color: '#FFFFFF', fontWeight: '800' },
});

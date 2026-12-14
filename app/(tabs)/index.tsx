import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import Svg, { Circle, Defs, LinearGradient as SvgLinearGradient, Path, Stop } from 'react-native-svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AuroraBackground } from '../../src/theme/AuroraBackground';
import { TabTransitionView } from '../../src/components/TabTransitionView';
import { GlassCard } from '../../src/theme/GlassCard';
import { ApplePressable } from '../../src/components/ApplePressable';
import { MotionNumber, MotionSection } from '../../src/components/MotionPrimitives';
import { Interactive3dCard } from '../../src/components/Interactive3dCard';
import { NeonLogoHalo } from '../../src/components/NeonLogoHalo';
import { ServicesBottomSheet } from '../../src/components/ServicesBottomSheet';
import { Radii, Spacing } from '../../src/theme/tokens';
import {
  AlertsIcon,
  CalendarCheckIcon,
  ChevronRightIcon,
  EcgPulseIcon,
  GpsPinIcon,
  HeartIcon,
  SleepMoonIcon,
  WardsIcon,
} from '../../src/components/icons/AladaIcons';
import { useAuthStore } from '../../src/store/useAuthStore';
import { useAccessibilityStore } from '../../src/store/useAccessibilityStore';
import { useThemeStore } from '../../src/store/useThemeStore';
import { REGION_LABELS_TK } from '../../src/types/contract';

function getGreetingTk(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Ertiriňiz haýyrly!';
  if (h < 18) return 'Günüňiz haýyrly!';
  return 'Agşamyňyz haýyrly!';
}

function NodeLineMiniChart({
  values,
  gradId,
  startColor,
  endColor,
  nodeFill,
}: {
  values: number[];
  gradId: string;
  startColor: string;
  endColor: string;
  nodeFill: string;
}) {
  const safe = values.length >= 2 ? values : [values[0] ?? 120, values[0] ?? 120];
  const min = Math.min(...safe);
  const max = Math.max(...safe);
  const span = Math.max(1, max - min);
  const pts = safe.map((v, i) => ({
    x: 8 + (i / (safe.length - 1)) * 124,
    y: 44 - ((v - min) / span) * 32,
  }));
  const d = pts
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');

  return (
    <Svg width="100%" height={54} viewBox="0 0 140 54" fill="none">
      <Defs>
        <SvgLinearGradient id={gradId} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0%" stopColor={startColor} />
          <Stop offset="100%" stopColor={endColor} />
        </SvgLinearGradient>
      </Defs>
      <Path
        d={d}
        stroke={`url(#${gradId})`}
        strokeWidth={2.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {pts.map((p, idx) => (
        <Circle
          key={idx}
          cx={p.x}
          cy={p.y}
          r={3.5}
          fill={nodeFill}
          stroke={idx === pts.length - 1 ? startColor : endColor}
          strokeWidth={2}
        />
      ))}
    </Svg>
  );
}

export default function HomeTabScreen() {
  const {
    profile,
    latestTelemetry,
    telemetryHistory,
    activeEmergency,
    brigadeLocation,
    refreshProfile,
    recordVitalReading,
  } = useAuthStore();
  const scaled = useAccessibilityStore((s) => s.scaled);
  const { palette: theme, isDark, setPreference } = useThemeStore();

  const [refreshing, setRefreshing] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);

  // Live +BP/BPM Modal State
  const [logOpen, setLogOpen] = useState(false);
  const [sysInput, setSysInput] = useState('124');
  const [diaInput, setDiaInput] = useState('82');
  const [hrInput, setHrInput] = useState('78');
  const [spo2Input, setSpo2Input] = useState('98');
  const [savingVital, setSavingVital] = useState(false);

  useEffect(() => {
    void refreshProfile();
  }, [refreshProfile]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    Haptics.selectionAsync();
    await refreshProfile();
    setRefreshing(false);
  }, [refreshProfile]);

  const systolic = latestTelemetry?.systolicBp ?? 124;
  const diastolic = latestTelemetry?.diastolicBp ?? 82;
  const heartRate = latestTelemetry?.heartRate ?? 78;
  const spo2 = latestTelemetry?.spo2 ?? 98;
  const thresholdSys = profile?.bpThresholdSys ?? 155;
  const etaMin = brigadeLocation?.remainingEtaMin ?? 2;

  // Derive live backend-driven series (chronological order, oldest -> newest)
  const bpSeries = useMemo(() => {
    const vals = [...telemetryHistory]
      .reverse()
      .map((t) => t.systolicBp)
      .filter((v): v is number => typeof v === 'number');
    if (vals.length >= 2) return vals.slice(-7);
    return [120, 122, 125, 121, 123, systolic];
  }, [telemetryHistory, systolic]);

  const hrSeries = useMemo(() => {
    const vals = [...telemetryHistory]
      .reverse()
      .map((t) => t.heartRate)
      .filter((v): v is number => typeof v === 'number');
    if (vals.length >= 2) return vals.slice(-7);
    return [73, 76, 80, 75, 77, heartRate];
  }, [telemetryHistory, heartRate]);

  // Circular ring math (r=68, C=427.25)
  const ringRadius = 68;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const bpRatio = Math.max(0.18, Math.min(1, systolic / Math.max(140, thresholdSys)));
  const ringDashOffset = ringCircumference * (1 - bpRatio);

  const todayDateLabel = `${new Date().toLocaleDateString('tk-TM')} · ${
    profile?.region ? REGION_LABELS_TK[profile.region] : 'Aşgabat'
  }`;

  const handleSaveVital = async () => {
    const s = Number(sysInput);
    const d = Number(diaInput);
    const h = Number(hrInput);
    const sp = Number(spo2Input) || 98;
    if (!Number.isFinite(s) || !Number.isFinite(d) || !Number.isFinite(h)) {
      Alert.alert('Nädogry baha', 'Gan basyşy we ýürek urşy üçin san giriziň.');
      return;
    }
    setSavingVital(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const res = await recordVitalReading({
      systolicBp: Math.round(s),
      diastolicBp: Math.round(d),
      heartRate: Math.round(h),
      spo2: Math.round(sp),
    });
    setSavingVital(false);
    if (res.ok) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setLogOpen(false);
    } else {
      Alert.alert('Ýalňyşlyk', res.message ?? 'Ölçegi ýazyp bolmady.');
    }
  };

  return (
    <AuroraBackground>
      <TabTransitionView>
      <SafeAreaView style={styles.safe}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={theme.accent}
            />
          }
        >
          {/* Top Bar: Large 72x72 Neon-Aura ALADA Logo + Theme Moon Toggle + Bell */}
          <View style={styles.topBar}>
            <NeonLogoHalo size={72} />
            <View style={styles.topActions}>
              <ApplePressable
                onPress={() => {
                  setSysInput(String(systolic));
                  setDiaInput(String(diastolic));
                  setHrInput(String(heartRate));
                  setSpo2Input(String(spo2));
                  setLogOpen(true);
                }}
                style={[
                  styles.addVitalBtn,
                  { backgroundColor: theme.accentSoft, borderColor: theme.glassBorder },
                ]}
              >
                <Text style={[styles.addVitalText, { color: theme.textPrimary }]}>+ Ölçeg</Text>
              </ApplePressable>
              <ApplePressable
                onPress={() => void setPreference(isDark ? 'light' : 'dark')}
                style={[
                  styles.iconCircleBtn,
                  { backgroundColor: theme.glassFill, borderColor: theme.glassBorder },
                ]}
                accessibilityLabel="Tema çalyş"
              >
                <SleepMoonIcon size={19} color={theme.textPrimary} />
              </ApplePressable>
              <ApplePressable
                onPress={() => router.push('/reminders')}
                style={[
                  styles.iconCircleBtn,
                  { backgroundColor: theme.glassFill, borderColor: theme.glassBorder },
                ]}
                accessibilityLabel="Ýatlatmalar"
              >
                <AlertsIcon size={19} color={theme.textPrimary} />
                <View style={styles.bellDot} />
              </ApplePressable>
            </View>
          </View>

          {/* Crisp White Greeting Block */}
          <MotionSection index={0} style={styles.greetingBlock}>
            <Text style={[styles.greetingTitle, { color: theme.textPrimary, fontSize: scaled(26) }]}>
              {getGreetingTk()}
            </Text>
            <Text style={[styles.greetingSub, { color: theme.textMuted, fontSize: scaled(13) }]}>
              {todayDateLabel}
            </Text>
          </MotionSection>

          {/* Center Hero Circular Ring Gauge with 3D Cursor/Touch Tilt & ALADA Neon Sweep */}
          <MotionSection index={1}>
            <Interactive3dCard maxTilt={9}>
            <GlassCard variant="strong" radius={28} contentStyle={styles.ringCard}>
              <ApplePressable
                onPress={() => router.push('/(tabs)/monitoring')}
                scaleTo={0.98}
                style={styles.ringWrap}
              >
                <Svg width={172} height={172} viewBox="0 0 172 172">
                  <Defs>
                    <SvgLinearGradient id="aladaNeonRing" x1="0" y1="0" x2="1" y2="1">
                      <Stop offset="0%" stopColor="#FF2A54" />
                      <Stop offset="100%" stopColor="#00B4FF" />
                    </SvgLinearGradient>
                  </Defs>
                  <Circle
                    cx={86}
                    cy={86}
                    r={ringRadius}
                    stroke={theme.isDark ? 'rgba(255,255,255,0.08)' : 'rgba(11,31,68,0.08)'}
                    strokeWidth={12}
                    fill="none"
                  />
                  <Circle
                    cx={86}
                    cy={86}
                    r={ringRadius}
                    stroke="url(#aladaNeonRing)"
                    strokeWidth={12}
                    strokeLinecap="round"
                    strokeDasharray={`${ringCircumference} ${ringCircumference}`}
                    strokeDashoffset={ringDashOffset}
                    rotation={-90}
                    origin="86, 86"
                    fill="none"
                  />
                </Svg>
                <View style={styles.ringCenter}>
                  <View style={styles.bpInline}>
                    <MotionNumber
                      value={systolic}
                      style={[styles.ringBigNum, { color: theme.textPrimary, fontSize: scaled(28) }]}
                    />
                    <Text style={[styles.ringBigNum, { color: theme.textPrimary, fontSize: scaled(26) }]}>
                      /
                    </Text>
                    <MotionNumber
                      value={diastolic}
                      style={[styles.ringBigNum, { color: theme.textPrimary, fontSize: scaled(28) }]}
                    />
                  </View>
                  <Text style={[styles.ringSub, { color: theme.textMuted }]}>
                    / {thresholdSys} mmHg
                  </Text>
                </View>
              </ApplePressable>

              <Text style={[styles.ringCaption, { color: theme.textPrimary, fontSize: scaled(15) }]}>
                Gan basyşy · Şu gün
              </Text>

              <View style={[styles.kpiDivider, { backgroundColor: theme.inputBorder }]} />

              {/* 3-Column KPI Strip */}
              <View style={styles.kpiRow}>
                <View style={styles.kpiCol}>
                  <Text style={[styles.kpiLabel, { color: theme.textMuted }]}>Ýürek urşy</Text>
                  <View style={styles.kpiValRow}>
                    <HeartIcon size={14} color="#FF2A54" active />
                    <MotionNumber
                      value={heartRate}
                      style={[styles.kpiVal, { color: theme.textPrimary }]}
                    />
                  </View>
                </View>
                <View style={styles.kpiCol}>
                  <Text style={[styles.kpiLabel, { color: theme.textMuted }]}>Kislorod</Text>
                  <View style={styles.kpiValRow}>
                    <EcgPulseIcon size={14} color="#00B4FF" />
                    <MotionNumber
                      value={spo2}
                      suffix="%"
                      style={[styles.kpiVal, { color: theme.textPrimary }]}
                    />
                  </View>
                </View>
                <View style={styles.kpiCol}>
                  <Text style={[styles.kpiLabel, { color: theme.textMuted }]}>GPS ulgam</Text>
                  <View style={styles.kpiValRow}>
                    <GpsPinIcon size={14} color={theme.vitalGreen} />
                    <Text style={[styles.kpiVal, { color: theme.vitalGreen }]}>
                      {profile?.gpsConsent !== false ? 'Işjeň' : 'Ýapyk'}
                    </Text>
                  </View>
                </View>
              </View>
            </GlassCard>
            </Interactive3dCard>
          </MotionSection>

          {/* Active Ambulance Banner */}
          {activeEmergency && (
            <MotionSection index={2}>
              <ApplePressable onPress={() => router.push('/ambulance')}>
                <GlassCard variant="danger" radius={20} contentStyle={styles.ambRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.ambTitle, { color: theme.sosRed }]}>
                      Tiz kömek ýolda · ~{etaMin} min
                    </Text>
                    <Text style={[styles.ambSub, { color: theme.textMuted }]}>
                      Kartada janly yzarlamak üçin basyň
                    </Text>
                  </View>
                  <ChevronRightIcon size={18} color={theme.sosRed} />
                </GlassCard>
              </ApplePressable>
            </MotionSection>
          )}

          {/* 2 Equal Side-by-Side Live Backend-Driven Neon Trend Cards */}
          <MotionSection index={2} style={styles.trendRow}>
            <ApplePressable
              onPress={() => router.push('/(tabs)/monitoring')}
              containerStyle={{ flex: 1 }}
            >
              <GlassCard variant="default" radius={22} compact contentStyle={styles.trendCard}>
                <Text style={[styles.trendTitle, { color: theme.textPrimary, fontSize: scaled(15) }]}>
                  Gan basyşy
                </Text>
                <Text style={[styles.trendSub, { color: theme.textMuted }]}>
                  {telemetryHistory.length > 0 ? `${telemetryHistory.length} ölçeg · Janly` : 'Soňky 7 gün'}
                </Text>
                <View style={styles.miniChartWrap}>
                  <NodeLineMiniChart
                    values={bpSeries}
                    gradId="bpNeonGrad"
                    startColor="#FF2A54"
                    endColor="#00B4FF"
                    nodeFill={theme.canvasTop}
                  />
                </View>
                <View style={[styles.trendFoot, { borderTopColor: theme.inputBorder }]}>
                  <Text style={[styles.trendMetric, { color: theme.textPrimary }]}>
                    {systolic}/{diastolic}{' '}
                    <Text style={[styles.trendUnit, { color: theme.textMuted }]}>mmHg</Text>
                  </Text>
                  <ChevronRightIcon size={15} color={theme.textMuted} />
                </View>
              </GlassCard>
            </ApplePressable>

            <ApplePressable
              onPress={() => router.push('/(tabs)/monitoring')}
              containerStyle={{ flex: 1 }}
            >
              <GlassCard variant="default" radius={22} compact contentStyle={styles.trendCard}>
                <Text style={[styles.trendTitle, { color: theme.textPrimary, fontSize: scaled(15) }]}>
                  Ýürek urşy
                </Text>
                <Text style={[styles.trendSub, { color: theme.textMuted }]}>
                  {telemetryHistory.length > 0 ? `${telemetryHistory.length} ölçeg · Janly` : 'Şu hepde'}
                </Text>
                <View style={styles.miniChartWrap}>
                  <NodeLineMiniChart
                    values={hrSeries}
                    gradId="hrNeonGrad"
                    startColor="#00B4FF"
                    endColor="#FF2A54"
                    nodeFill={theme.canvasTop}
                  />
                </View>
                <View style={[styles.trendFoot, { borderTopColor: theme.inputBorder }]}>
                  <Text style={[styles.trendMetric, { color: theme.textPrimary }]}>
                    {heartRate}{' '}
                    <Text style={[styles.trendUnit, { color: theme.textMuted }]}>BPM</Text>
                  </Text>
                  <ChevronRightIcon size={15} color={theme.textMuted} />
                </View>
              </GlassCard>
            </ApplePressable>
          </MotionSection>

          {/* Symmetric Quick Actions Row */}
          <MotionSection index={3} style={styles.trendRow}>
            <ApplePressable
              onPress={() => router.push('/fit-organizer')}
              containerStyle={{ flex: 1 }}
            >
              <GlassCard variant="default" radius={20} compact contentStyle={styles.quickBtnInner}>
                <CalendarCheckIcon size={18} color="#00B4FF" />
                <Text style={[styles.quickBtnText, { color: theme.textPrimary }]}>Fit Maksatlar</Text>
              </GlassCard>
            </ApplePressable>

            <ApplePressable
              onPress={() => setServicesOpen(true)}
              containerStyle={{ flex: 1 }}
            >
              <GlassCard variant="default" radius={20} compact contentStyle={styles.quickBtnInner}>
                <WardsIcon size={18} color="#FF2A54" />
                <Text style={[styles.quickBtnText, { color: theme.textPrimary }]}>Ähli hyzmatlar</Text>
              </GlassCard>
            </ApplePressable>
          </MotionSection>
        </ScrollView>

        <ServicesBottomSheet visible={servicesOpen} onClose={() => setServicesOpen(false)} />

        {/* Live +BP/BPM Backend Telemetry Modal (POST /api/telemetry) */}
        <Modal
          visible={logOpen}
          transparent
          animationType="fade"
          onRequestClose={() => setLogOpen(false)}
        >
          <KeyboardAvoidingView
            style={styles.modalBackdrop}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          >
            <GlassCard variant="strong" radius={24} contentStyle={{ gap: 12 }}>
              <Text style={[styles.modalTitle, { color: theme.textPrimary }]}>
                Täze ölçeg ýaz (BP / BPM)
              </Text>
              <View style={styles.inputRow}>
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={[styles.inputLabel, { color: theme.textMuted }]}>Ýokarky (SYS)</Text>
                  <TextInput
                    value={sysInput}
                    onChangeText={setSysInput}
                    keyboardType="number-pad"
                    style={[
                      styles.modalInput,
                      {
                        backgroundColor: theme.inputBg,
                        borderColor: theme.inputBorder,
                        color: theme.textPrimary,
                      },
                    ]}
                  />
                </View>
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={[styles.inputLabel, { color: theme.textMuted }]}>Aşaky (DIA)</Text>
                  <TextInput
                    value={diaInput}
                    onChangeText={setDiaInput}
                    keyboardType="number-pad"
                    style={[
                      styles.modalInput,
                      {
                        backgroundColor: theme.inputBg,
                        borderColor: theme.inputBorder,
                        color: theme.textPrimary,
                      },
                    ]}
                  />
                </View>
              </View>
              <View style={styles.inputRow}>
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={[styles.inputLabel, { color: theme.textMuted }]}>Ýürek urşy (BPM)</Text>
                  <TextInput
                    value={hrInput}
                    onChangeText={setHrInput}
                    keyboardType="number-pad"
                    style={[
                      styles.modalInput,
                      {
                        backgroundColor: theme.inputBg,
                        borderColor: theme.inputBorder,
                        color: theme.textPrimary,
                      },
                    ]}
                  />
                </View>
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={[styles.inputLabel, { color: theme.textMuted }]}>SpO₂ (%)</Text>
                  <TextInput
                    value={spo2Input}
                    onChangeText={setSpo2Input}
                    keyboardType="number-pad"
                    style={[
                      styles.modalInput,
                      {
                        backgroundColor: theme.inputBg,
                        borderColor: theme.inputBorder,
                        color: theme.textPrimary,
                      },
                    ]}
                  />
                </View>
              </View>
              <View style={styles.inputRow}>
                <Pressable
                  onPress={() => setLogOpen(false)}
                  style={[styles.modalBtn, { backgroundColor: theme.pillTrack }]}
                >
                  <Text style={[styles.modalBtnText, { color: theme.textPrimary }]}>Ýap</Text>
                </Pressable>
                <Pressable
                  onPress={handleSaveVital}
                  disabled={savingVital}
                  style={[styles.modalBtn, { backgroundColor: theme.accent }]}
                >
                  {savingVital ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={[styles.modalBtnText, { color: '#FFFFFF' }]}>Ýatda sakla</Text>
                  )}
                </Pressable>
              </View>
            </GlassCard>
          </KeyboardAvoidingView>
        </Modal>
      </SafeAreaView>
      </TabTransitionView>
    </AuroraBackground>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: {
    paddingHorizontal: Spacing.md,
    paddingTop: 6,
    paddingBottom: 112,
    gap: 14,
    maxWidth: 460,
    width: '100%',
    alignSelf: 'center',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  addVitalBtn: {
    paddingHorizontal: 14,
    minHeight: 42,
    borderRadius: Radii.pill,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addVitalText: {
    fontSize: 13,
    fontWeight: '800',
  },
  iconCircleBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  bellDot: {
    position: 'absolute',
    top: 9,
    right: 10,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FF2A54',
  },
  greetingBlock: {
    gap: 3,
  },
  greetingTitle: {
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  greetingSub: {
    fontWeight: '500',
  },
  ringCard: {
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 16,
    gap: 10,
  },
  ringWrap: {
    width: 172,
    height: 172,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  ringCenter: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bpInline: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  ringBigNum: {
    fontWeight: '800',
    letterSpacing: -0.6,
    fontVariant: ['tabular-nums'],
  },
  ringSub: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  ringCaption: {
    fontWeight: '700',
  },
  kpiDivider: {
    width: '100%',
    height: 1,
    marginVertical: 4,
  },
  kpiRow: {
    flexDirection: 'row',
    width: '100%',
    justifyContent: 'space-between',
  },
  kpiCol: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  kpiLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  kpiValRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  kpiVal: {
    fontSize: 14,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  ambRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  ambTitle: { fontSize: 14, fontWeight: '800' },
  ambSub: { fontSize: 12, fontWeight: '500' },
  trendRow: {
    flexDirection: 'row',
    gap: 12,
  },
  trendCard: {
    padding: 14,
    gap: 4,
  },
  trendTitle: {
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  trendSub: {
    fontSize: 11,
    fontWeight: '600',
  },
  miniChartWrap: {
    marginVertical: 8,
  },
  trendFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    paddingTop: 10,
  },
  trendMetric: {
    fontSize: 15,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  trendUnit: {
    fontSize: 11,
    fontWeight: '600',
  },
  quickBtnInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 48,
  },
  quickBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(8, 12, 22, 0.65)',
    justifyContent: 'center',
    padding: Spacing.lg,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
  },
  inputRow: {
    flexDirection: 'row',
    gap: 10,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
  },
  modalInput: {
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 16,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  modalBtn: {
    flex: 1,
    minHeight: 46,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  modalBtnText: {
    fontSize: 14,
    fontWeight: '800',
  },
});

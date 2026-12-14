import React, { useMemo, useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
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
import { SafeAreaView } from 'react-native-safe-area-context';
import { AuroraBackground } from '../src/theme/AuroraBackground';
import { GlassCard } from '../src/theme/GlassCard';
import { Colors, Radii, Spacing, Typography } from '../src/theme/tokens';
import {
  DumbbellPulseIcon,
  HerbalLeafIcon,
  SleepMoonIcon,
} from '../src/components/icons/AladaIcons';
import { useAccessibilityStore } from '../src/store/useAccessibilityStore';
import { apiClient, extractApiErrorMessage } from '../src/services/apiClient';
import type {
  ActivityLevel,
  ApiResponse,
  DietType,
  FitnessGoal,
  LifestyleProfileData,
  WorkType,
} from '../src/types/contract';

const WORK_TYPES: Array<{ key: WorkType; label: string }> = [
  { key: 'SEDENTARY_OFFICE', label: 'Ofis (oturyp)' },
  { key: 'PHYSICAL_LABOR', label: 'Fiziki iş' },
  { key: 'MIXED', label: 'Gatyşyk' },
  { key: 'NIGHT_SHIFT', label: 'Gijeki smena' },
  { key: 'REMOTE_HOME', label: 'Öýden işleýän' },
];

const DIET_TYPES: Array<{ key: DietType; label: string }> = [
  { key: 'BALANCED', label: 'Deňagramly' },
  { key: 'LOW_SALT_BP', label: 'Az duzly (BP)' },
  { key: 'LOW_SUGAR', label: 'Az şekerli' },
  { key: 'PLANT_RICH', label: 'Gök önüm agdyklyk' },
  { key: 'HIGH_PROTEIN', label: 'Ýokary belok' },
];

const ACTIVITY_LEVELS: Array<{ key: ActivityLevel; label: string }> = [
  { key: 'LOW', label: 'Pes' },
  { key: 'MODERATE', label: 'Ortaça' },
  { key: 'HIGH', label: 'Ýokary' },
];

const FITNESS_GOALS: Array<{ key: FitnessGoal; label: string }> = [
  { key: 'GENERAL_HEALTH', label: 'Umumy saglyk' },
  { key: 'CONTROL_BP', label: 'Gan basyşyny sazlamak' },
  { key: 'WEIGHT_BALANCE', label: 'Agramy sazlamak' },
  { key: 'HEART_ENDURANCE', label: 'Ýürek çydamlylygy' },
];

export default function LifestyleProfileScreen() {
  const _isDarkMode = useNeoTheme().isDark;
  const styles = useMemo(() => createStyles(getThemedColors(_isDarkMode)), [_isDarkMode]);
  const scaled = useAccessibilityStore((s) => s.scaled);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [bmi, setBmi] = useState<number | null>(null);
  const [bmiCategory, setBmiCategory] = useState<string | null>(null);

  const [workplace, setWorkplace] = useState('');
  const [workType, setWorkType] = useState<WorkType>('SEDENTARY_OFFICE');
  const [sleepHours, setSleepHours] = useState('7.5');
  const [bedtime, setBedtime] = useState('23:00');
  const [wakeTime, setWakeTime] = useState('06:30');
  const [dietType, setDietType] = useState<DietType>('BALANCED');
  const [mealsPerDay, setMealsPerDay] = useState('3');
  const [waterLiters, setWaterLiters] = useState('2.0');
  const [heightCm, setHeightCm] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>('MODERATE');
  const [fitnessGoal, setFitnessGoal] = useState<FitnessGoal>('GENERAL_HEALTH');
  const [dietNotes, setDietNotes] = useState('');

  const loadLifestyle = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await apiClient.get<
        ApiResponse<{
          lifestyle: LifestyleProfileData;
          bmi: number | null;
          bmiCategoryTk: string | null;
        }>
      >('/api/wellness/lifestyle');
      if (res.data.success) {
        const l = res.data.data.lifestyle;
        setWorkplace(l.workplace ?? '');
        setWorkType(l.workType);
        setSleepHours(String(l.sleepHours));
        setBedtime(l.bedtime);
        setWakeTime(l.wakeTime);
        setDietType(l.dietType);
        setMealsPerDay(String(l.mealsPerDay));
        setWaterLiters(String(l.waterLiters));
        setHeightCm(l.heightCm ? String(l.heightCm) : '');
        setWeightKg(l.weightKg ? String(l.weightKg) : '');
        setActivityLevel(l.activityLevel);
        setFitnessGoal(l.fitnessGoal);
        setDietNotes(l.dietNotes ?? '');
        setBmi(res.data.data.bmi);
        setBmiCategory(res.data.data.bmiCategoryTk);
      }
    } catch (err) {
      setLoadError(extractApiErrorMessage(err, 'Durmuş ýörelgesi maglumatlary ýüklenmedi.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadLifestyle();
  }, [loadLifestyle]);

  const handleSave = async () => {
    setSaving(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      const res = await apiClient.put<
        ApiResponse<{
          lifestyle: LifestyleProfileData;
          bmi: number | null;
          bmiCategoryTk: string | null;
        }>
      >('/api/wellness/lifestyle', {
        workplace: workplace.trim() || null,
        workType,
        sleepHours: Number(sleepHours) || 7.5,
        bedtime: /^\d{2}:\d{2}$/.test(bedtime.trim()) ? bedtime.trim() : '23:00',
        wakeTime: /^\d{2}:\d{2}$/.test(wakeTime.trim()) ? wakeTime.trim() : '06:30',
        dietType,
        mealsPerDay: Number(mealsPerDay) || 3,
        waterLiters: Number(waterLiters) || 2.0,
        heightCm: heightCm.trim() ? Number(heightCm) : null,
        weightKg: weightKg.trim() ? Number(weightKg) : null,
        activityLevel,
        fitnessGoal,
        dietNotes: dietNotes.trim() || null,
      });

      if (res.data.success) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setBmi(res.data.data.bmi);
        setBmiCategory(res.data.data.bmiCategoryTk);
        Alert.alert(
          'Ýatda saklandy',
          'Durmuş ýörelgäňiz täzelendi. Indi AI Fit Organizer size görä meýilnama düzüp biler.',
          [
            { text: 'Fit Kalendara geç', onPress: () => router.replace('/fit-organizer') },
            { text: 'Bolýar', style: 'cancel' },
          ],
        );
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
        <View style={styles.header}>
          <Pressable
            onPress={() => router.back()}
            accessibilityRole="button"
            accessibilityLabel="Yza gaýt"
            style={styles.backBtn}
          >
            <Text style={styles.backText}>‹ Yza</Text>
          </Pressable>
          <Text style={[Typography.sectionTitle, { fontSize: scaled(18) }]}>Durmuş ýörelgäm</Text>
          <View style={{ width: 64 }} />
        </View>

        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{ flex: 1 }}
        >
          <ScrollView
            contentContainerStyle={styles.scroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {loading ? (
              <ActivityIndicator color={Colors.skyBlue} style={{ marginVertical: 28 }} />
            ) : loadError ? (
              <GlassCard variant="danger" contentStyle={styles.gap10}>
                <Text style={styles.errorText}>{loadError}</Text>
                <Pressable onPress={() => void loadLifestyle()} style={styles.retryBtn}>
                  <Text style={styles.retryBtnText}>Gaýtadan synanyş</Text>
                </Pressable>
              </GlassCard>
            ) : (
              <>
                {/* 1. Work & Daily Routine */}
                <GlassCard variant="default" contentStyle={styles.gap10}>
                  <Text style={[styles.sectionTitle, { fontSize: scaled(16) }]}>
                    1. Iş ýeri we gündelik tertip
                  </Text>
                  <Text style={styles.label}>Nirede işleýärsiňiz? (islege görä)</Text>
                  <TextInput
                    value={workplace}
                    onChangeText={setWorkplace}
                    placeholder="Meselem: IT ofis, mekdep, gurluşyk"
                    placeholderTextColor={Colors.navySubtle}
                    style={styles.input}
                  />
                  <Text style={styles.label}>Iş görnüşi</Text>
                  <View style={styles.chipWrap}>
                    {WORK_TYPES.map((w) => (
                      <Pressable
                        key={w.key}
                        onPress={() => {
                          Haptics.selectionAsync();
                          setWorkType(w.key);
                        }}
                        accessibilityRole="button"
                        style={[styles.chip, workType === w.key && styles.chipActive]}
                      >
                        <Text style={[styles.chipText, workType === w.key && styles.chipTextActive]}>
                          {w.label}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </GlassCard>

                {/* 2. Sleep Schedule */}
                <GlassCard variant="default" contentStyle={styles.gap10}>
                  <View style={styles.rowTitle}>
                    <SleepMoonIcon size={20} color={Colors.medicalBlue} />
                    <Text style={[styles.sectionTitle, { fontSize: scaled(16) }]}>
                      2. Uky tertibi
                    </Text>
                  </View>
                  <View style={styles.row3}>
                    <View style={styles.col}>
                      <Text style={styles.label}>Sagat</Text>
                      <TextInput
                        value={sleepHours}
                        onChangeText={setSleepHours}
                        keyboardType="decimal-pad"
                        style={styles.input}
                      />
                    </View>
                    <View style={styles.col}>
                      <Text style={styles.label}>Ýatýan</Text>
                      <TextInput value={bedtime} onChangeText={setBedtime} style={styles.input} />
                    </View>
                    <View style={styles.col}>
                      <Text style={styles.label}>Turýan</Text>
                      <TextInput value={wakeTime} onChangeText={setWakeTime} style={styles.input} />
                    </View>
                  </View>
                </GlassCard>

                {/* 3. Diet & Nutrition */}
                <GlassCard variant="default" contentStyle={styles.gap10}>
                  <View style={styles.rowTitle}>
                    <HerbalLeafIcon size={20} color={Colors.vitalGreen} />
                    <Text style={[styles.sectionTitle, { fontSize: scaled(16) }]}>
                      3. Iýmit rasiony we suw
                    </Text>
                  </View>
                  <View style={styles.chipWrap}>
                    {DIET_TYPES.map((d) => (
                      <Pressable
                        key={d.key}
                        onPress={() => {
                          Haptics.selectionAsync();
                          setDietType(d.key);
                        }}
                        accessibilityRole="button"
                        style={[styles.chip, dietType === d.key && styles.chipActive]}
                      >
                        <Text style={[styles.chipText, dietType === d.key && styles.chipTextActive]}>
                          {d.label}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                  <View style={styles.row2}>
                    <View style={styles.col}>
                      <Text style={styles.label}>Günde nahar sany</Text>
                      <TextInput
                        value={mealsPerDay}
                        onChangeText={setMealsPerDay}
                        keyboardType="number-pad"
                        style={styles.input}
                      />
                    </View>
                    <View style={styles.col}>
                      <Text style={styles.label}>Suw maksady (L)</Text>
                      <TextInput
                        value={waterLiters}
                        onChangeText={setWaterLiters}
                        keyboardType="decimal-pad"
                        style={styles.input}
                      />
                    </View>
                  </View>
                  <TextInput
                    value={dietNotes}
                    onChangeText={setDietNotes}
                    placeholder="Goşmaça berhiz bellikleri (islege görä)"
                    placeholderTextColor={Colors.navySubtle}
                    style={styles.input}
                  />
                </GlassCard>

                {/* 4. Physical State & BMI */}
                <GlassCard variant="default" contentStyle={styles.gap10}>
                  <View style={styles.rowTitle}>
                    <DumbbellPulseIcon size={20} color={Colors.medicalBlue} />
                    <Text style={[styles.sectionTitle, { fontSize: scaled(16) }]}>
                      4. Fiziki ýagdaý we maksat
                    </Text>
                  </View>
                  <View style={styles.row2}>
                    <View style={styles.col}>
                      <Text style={styles.label}>Boýy (sm)</Text>
                      <TextInput
                        value={heightCm}
                        onChangeText={setHeightCm}
                        placeholder="175"
                        keyboardType="number-pad"
                        style={styles.input}
                      />
                    </View>
                    <View style={styles.col}>
                      <Text style={styles.label}>Agramy (kg)</Text>
                      <TextInput
                        value={weightKg}
                        onChangeText={setWeightKg}
                        placeholder="74"
                        keyboardType="decimal-pad"
                        style={styles.input}
                      />
                    </View>
                  </View>
                  {bmi !== null && (
                    <View style={styles.bmiPill}>
                      <Text style={styles.bmiText}>
                        BMI görkezijisi: {bmi} ({bmiCategory})
                      </Text>
                    </View>
                  )}

                  <Text style={styles.label}>Fiziki işjeňlik derejesi</Text>
                  <View style={styles.chipWrap}>
                    {ACTIVITY_LEVELS.map((a) => (
                      <Pressable
                        key={a.key}
                        onPress={() => {
                          Haptics.selectionAsync();
                          setActivityLevel(a.key);
                        }}
                        accessibilityRole="button"
                        style={[styles.chip, activityLevel === a.key && styles.chipActive]}
                      >
                        <Text
                          style={[styles.chipText, activityLevel === a.key && styles.chipTextActive]}
                        >
                          {a.label}
                        </Text>
                      </Pressable>
                    ))}
                  </View>

                  <Text style={styles.label}>Esasy maksat</Text>
                  <View style={styles.chipWrap}>
                    {FITNESS_GOALS.map((g) => (
                      <Pressable
                        key={g.key}
                        onPress={() => {
                          Haptics.selectionAsync();
                          setFitnessGoal(g.key);
                        }}
                        accessibilityRole="button"
                        style={[styles.chip, fitnessGoal === g.key && styles.chipActive]}
                      >
                        <Text
                          style={[styles.chipText, fitnessGoal === g.key && styles.chipTextActive]}
                        >
                          {g.label}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </GlassCard>

                <Pressable
                  onPress={handleSave}
                  disabled={saving}
                  accessibilityRole="button"
                  style={styles.saveBtn}
                >
                  {saving ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={[styles.saveBtnText, { fontSize: scaled(16) }]}>
                      Ýatda sakla we AI üçin taýýarla
                    </Text>
                  )}
                </Pressable>
              </>
            )}
          </ScrollView>
        </KeyboardAvoidingView>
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
  scroll: {
    paddingHorizontal: Spacing.md,
    paddingBottom: 32,
    gap: 10,
    maxWidth: 460,
    width: '100%',
    alignSelf: 'center',
  },
  gap10: { gap: 8 },
  rowTitle: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sectionTitle: { fontWeight: '800', color: Colors.navy },
  label: { fontSize: 12, fontWeight: '700', color: Colors.navyMuted },
  input: {
    backgroundColor: Colors.surfaceInput,
    borderWidth: 1.2,
    borderColor: Colors.inputBorder,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 48,
    fontSize: 15,
    color: Colors.navy,
    fontWeight: '600',
  },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    backgroundColor: Colors.glassFillStrong,
    borderWidth: 1.2,
    borderColor: Colors.inputBorder,
    borderRadius: Radii.pill,
    paddingHorizontal: 14,
    minHeight: 44,
    justifyContent: 'center',
  },
  chipActive: { backgroundColor: Colors.skyBlue, borderColor: Colors.skyBlue },
  chipText: { fontSize: 13, fontWeight: '700', color: Colors.navy },
  chipTextActive: { color: '#FFFFFF' },
  row2: { flexDirection: 'row', gap: 10 },
  row3: { flexDirection: 'row', gap: 8 },
  col: { flex: 1, gap: 6 },
  bmiPill: {
    backgroundColor: Colors.vitalGreenSoft,
    borderRadius: Radii.sm,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  bmiText: { color: Colors.vitalGreen, fontWeight: '800', fontSize: 13 },
  saveBtn: {
    backgroundColor: Colors.skyBlue,
    borderRadius: Radii.pill,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: { color: '#FFFFFF', fontWeight: '800' },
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

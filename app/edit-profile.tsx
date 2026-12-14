import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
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
import { Colors, Radii, Spacing } from '../src/theme/tokens';
import { useAuthStore } from '../src/store/useAuthStore';
import { useAccessibilityStore } from '../src/store/useAccessibilityStore';
import { apiClient, extractApiErrorMessage } from '../src/services/apiClient';
import {
  BLOOD_TYPE_LABELS,
  REGION_LABELS_TK,
  VISION_LEVEL_LABELS_TK,
  type BloodType,
  type DisabilityLevel,
  type Gender,
  type Region,
  type VisionLevel,
} from '../src/types/contract';

const BLOOD_TYPES: BloodType[] = ['O_POS', 'O_NEG', 'A_POS', 'A_NEG', 'B_POS', 'B_NEG', 'AB_POS', 'AB_NEG'];
const REGIONS: Region[] = ['ASHGABAT', 'ARKADAG', 'AHAL', 'BALKAN', 'DASHOGUZ', 'LEBAP', 'MARY'];
const VISIONS: VisionLevel[] = ['GOOD', 'MODERATE', 'LOW', 'BLIND'];
const DISABILITIES: Array<{ value: DisabilityLevel; label: string }> = [
  { value: 'NONE', label: 'Ýok' },
  { value: 'GROUP_1', label: '1-nji topar' },
  { value: 'GROUP_2', label: '2-nji topar' },
  { value: 'GROUP_3', label: '3-nji topar' },
];

export default function EditProfileScreen() {
  const _isDarkMode = useNeoTheme().isDark;
  const styles = useMemo(() => createStyles(getThemedColors(_isDarkMode)), [_isDarkMode]);
  const { profile, refreshProfile } = useAuthStore();
  const scaled = useAccessibilityStore((s) => s.scaled);

  const [firstName, setFirstName] = useState(profile?.firstName ?? '');
  const [lastName, setLastName] = useState(profile?.lastName ?? '');
  const [age, setAge] = useState(String(profile?.age ?? 30));
  const [gender, setGender] = useState<Gender>(profile?.gender ?? 'MALE');
  const [bloodType, setBloodType] = useState<BloodType>(profile?.bloodType ?? 'O_POS');
  const [region, setRegion] = useState<Region>(profile?.region ?? 'ASHGABAT');
  const [address, setAddress] = useState(profile?.address ?? '');
  const [allergies, setAllergies] = useState(profile?.allergies ?? '');
  const [chronicDiseases, setChronicDiseases] = useState(profile?.chronicDiseases ?? '');
  const [visionLevel, setVisionLevel] = useState<VisionLevel>(profile?.visionLevel ?? 'GOOD');
  const [disabilityLevel, setDisabilityLevel] = useState<DisabilityLevel>(
    profile?.disabilityLevel ?? 'NONE',
  );
  const [aladaEmergency, setAladaEmergency] = useState(
    profile?.isRegisteredInAladaEmergency ?? true,
  );
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!firstName.trim() || !lastName.trim()) {
      Alert.alert('Maglumat ýetmeýär', 'Adyňyzy we familiýaňyzy giriziň.');
      return;
    }
    const parsedAge = Number(age);
    if (!Number.isFinite(parsedAge) || parsedAge < 1 || parsedAge > 125) {
      Alert.alert('Ýaş nädogry', '1 bilen 125 aralygynda dogry ýaş giriziň.');
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setSaving(true);
    try {
      await apiClient.put('/api/citizen/profile', {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        age: Math.round(parsedAge),
        gender,
        bloodType,
        region,
        address: address.trim() || null,
        allergies: allergies.trim() || null,
        chronicDiseases: chronicDiseases.trim() || null,
        visionLevel,
        disabilityLevel,
        hasDisability: disabilityLevel !== 'NONE',
        isRegisteredInAladaEmergency: aladaEmergency,
      });
      await refreshProfile();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert('Ýatda saklandy', 'Lukmançylyk kartyňyz üstünlikli täzelendi.', [
        { text: 'Bolýar', onPress: () => router.back() },
      ]);
    } catch (err) {
      Alert.alert('Ýalňyşlyk', extractApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <AuroraBackground>
      <SafeAreaView style={styles.safe}>
        <View style={styles.topBar}>
          <Pressable onPress={() => router.back()} style={styles.backBtn}>
            <Text style={styles.backText}>Yza</Text>
          </Pressable>
          <Text style={[styles.title, { fontSize: scaled(19) }]}>Lukmançylyk Karty</Text>
          <View style={styles.topSpacer} />
        </View>

        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
            <GlassCard variant="strong" contentStyle={styles.cardGap}>
              <Text style={[styles.sectionTitle, { fontSize: scaled(16) }]}>Şahsy maglumatlar</Text>

              <View style={styles.twoCol}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>Ady</Text>
                  <TextInput
                    value={firstName}
                    onChangeText={setFirstName}
                    placeholder="Adyňyz"
                    placeholderTextColor={Colors.navySubtle}
                    style={styles.input}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>Familiýasy</Text>
                  <TextInput
                    value={lastName}
                    onChangeText={setLastName}
                    placeholder="Familiýaňyz"
                    placeholderTextColor={Colors.navySubtle}
                    style={styles.input}
                  />
                </View>
              </View>

              <View style={styles.twoCol}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>Ýaşy</Text>
                  <TextInput
                    value={age}
                    onChangeText={setAge}
                    keyboardType="number-pad"
                    placeholder="30"
                    placeholderTextColor={Colors.navySubtle}
                    style={styles.input}
                  />
                </View>
                <View style={{ flex: 1.4 }}>
                  <Text style={styles.label}>Jynsy</Text>
                  <View style={styles.rowGap}>
                    {(
                      [
                        { v: 'MALE', l: 'Erkek' },
                        { v: 'FEMALE', l: 'Aýal' },
                      ] as const
                    ).map((g) => (
                      <Pressable
                        key={g.v}
                        onPress={() => setGender(g.v)}
                        style={[styles.chipFlex, gender === g.v && styles.chipActiveBlue]}
                      >
                        <Text style={[styles.chipText, gender === g.v && styles.chipTextActive]}>
                          {g.l}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
              </View>

              <Text style={styles.label}>Welaýat / Şäher</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
                {REGIONS.map((r) => (
                  <Pressable
                    key={r}
                    onPress={() => setRegion(r)}
                    style={[styles.chip, region === r && styles.chipActiveBlue]}
                  >
                    <Text style={[styles.chipText, region === r && styles.chipTextActive]}>
                      {REGION_LABELS_TK[r]}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>

              <Text style={styles.label}>Öý salgysy</Text>
              <TextInput
                value={address}
                onChangeText={setAddress}
                placeholder="Köçe, jaý, öý belgisi"
                placeholderTextColor={Colors.navySubtle}
                style={styles.input}
              />
            </GlassCard>

            <GlassCard contentStyle={styles.cardGap}>
              <Text style={[styles.sectionTitle, { fontSize: scaled(16) }]}>
                Kliniki görkezijiler
              </Text>

              <Text style={styles.label}>Gan topary</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
                {BLOOD_TYPES.map((bt) => (
                  <Pressable
                    key={bt}
                    onPress={() => setBloodType(bt)}
                    style={[styles.chip, bloodType === bt && styles.chipActiveRed]}
                  >
                    <Text style={[styles.chipText, bloodType === bt && styles.chipTextActive]}>
                      {BLOOD_TYPE_LABELS[bt]}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>

              <Text style={styles.label}>Allergiýalar</Text>
              <TextInput
                value={allergies}
                onChangeText={setAllergies}
                placeholder="Penisillin, polen..."
                placeholderTextColor={Colors.navySubtle}
                style={styles.input}
              />

              <Text style={styles.label}>Hroniki keseller</Text>
              <TextInput
                value={chronicDiseases}
                onChangeText={setChronicDiseases}
                placeholder="Gipertoniýa, süýji keseli..."
                placeholderTextColor={Colors.navySubtle}
                style={styles.input}
              />
            </GlassCard>

            <GlassCard contentStyle={styles.cardGap}>
              <Text style={[styles.sectionTitle, { fontSize: scaled(16) }]}>
                Elýeterlilik we Tiz kömek
              </Text>
              <Text style={styles.hint}>
                Görüjilik pes (Pes / Görmeýär) ýa-da maýyplyk saýlananda uly şrift we ýokary kontrast awtomatik işlär.
              </Text>

              <Text style={styles.label}>Görüjilik derejesi (Zreniýa)</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
                {VISIONS.map((v) => (
                  <Pressable
                    key={v}
                    onPress={() => setVisionLevel(v)}
                    style={[styles.chip, visionLevel === v && styles.chipActiveBlue]}
                  >
                    <Text style={[styles.chipText, visionLevel === v && styles.chipTextActive]}>
                      {VISION_LEVEL_LABELS_TK[v]}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>

              <Text style={styles.label}>Maýyplyk derejesi</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
                {DISABILITIES.map((d) => (
                  <Pressable
                    key={d.value}
                    onPress={() => setDisabilityLevel(d.value)}
                    style={[styles.chip, disabilityLevel === d.value && styles.chipActiveBlue]}
                  >
                    <Text style={[styles.chipText, disabilityLevel === d.value && styles.chipTextActive]}>
                      {d.label}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>

              <View style={styles.switchRow}>
                <Text style={[styles.switchLabel, { fontSize: scaled(13) }]}>
                  Alada Tiz Kömek ulgamynda ileri tutma hasaby
                </Text>
                <Switch
                  value={aladaEmergency}
                  onValueChange={setAladaEmergency}
                  trackColor={{ true: Colors.vitalGreen, false: '#CBD5E1' }}
                />
              </View>
            </GlassCard>

            <Pressable onPress={handleSave} disabled={saving} style={styles.saveBtn}>
              {saving ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={[styles.saveBtnText, { fontSize: scaled(16) }]}>
                  Üýtgeşmeleri ýatda sakla
                </Text>
              )}
            </Pressable>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </AuroraBackground>
  );
}

const createStyles = (Colors: ThemedColors) =>
  StyleSheet.create({
  safe: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
  },
  backBtn: { minWidth: 56, minHeight: 44, justifyContent: 'center' },
  backText: { color: Colors.medicalBlue, fontSize: 15, fontWeight: '700' },
  title: { fontWeight: '800', color: Colors.navy },
  topSpacer: { width: 56 },
  scroll: {
    paddingHorizontal: Spacing.md,
    paddingBottom: 32,
    gap: 10,
    maxWidth: 460,
    width: '100%',
    alignSelf: 'center',
  },
  cardGap: { gap: 8 },
  sectionTitle: { fontWeight: '800', color: Colors.navy },
  hint: { fontSize: 12, color: Colors.navyMuted, lineHeight: 17 },
  label: { fontSize: 12, fontWeight: '700', color: Colors.navyMuted, marginTop: 2 },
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
  twoCol: { flexDirection: 'row', gap: 10 },
  rowGap: { flexDirection: 'row', gap: 8 },
  chipRow: { gap: 8, paddingVertical: 2 },
  chip: {
    paddingHorizontal: 13,
    minHeight: 38,
    justifyContent: 'center',
    borderRadius: Radii.pill,
    backgroundColor: Colors.surfaceInput,
    borderWidth: 1,
    borderColor: Colors.inputBorder,
  },
  chipFlex: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radii.sm,
    backgroundColor: Colors.surfaceInput,
    borderWidth: 1,
    borderColor: Colors.inputBorder,
  },
  chipActiveBlue: {
    backgroundColor: Colors.medicalBlue,
    borderColor: Colors.medicalBlue,
  },
  chipActiveRed: {
    backgroundColor: Colors.sosRed,
    borderColor: Colors.sosRed,
  },
  chipText: { fontSize: 13, fontWeight: '700', color: Colors.navy },
  chipTextActive: { color: '#FFFFFF' },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 4,
  },
  switchLabel: { flex: 1, color: Colors.navy, fontWeight: '600' },
  saveBtn: {
    backgroundColor: Colors.medicalBlue,
    minHeight: 52,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  saveBtnText: { color: '#FFFFFF', fontWeight: '800' },
});

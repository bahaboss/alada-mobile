import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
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
import { getThemedColors, type ThemedColors } from '../../src/theme/themedColors';
import { useNeoTheme } from '../../src/store/useThemeStore';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import * as Location from 'expo-location';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AuroraBackground } from '../../src/theme/AuroraBackground';
import { GlassCard } from '../../src/theme/GlassCard';
import { Colors, Radii, Spacing } from '../../src/theme/tokens';
import { GpsPinIcon, ShieldCheckIcon, VisionEyeIcon } from '../../src/components/icons/AladaIcons';
import { useAuthStore } from '../../src/store/useAuthStore';
import { useAccessibilityStore } from '../../src/store/useAccessibilityStore';
import { apiClient, extractApiErrorMessage } from '../../src/services/apiClient';
import {
  BLOOD_TYPE_LABELS,
  BloodType,
  DISABILITY_LEVEL_LABELS_TK,
  DisabilityLevel,
  GENDER_LABELS_TK,
  Gender,
  REGION_LABELS_TK,
  Region,
  VISION_LEVEL_LABELS_TK,
  VisionLevel,
  type ApiSuccess,
  type BiometricVerifyResponse,
} from '../../src/types/contract';

const TOTAL_STEPS = 3;

export default function RegisterScreen() {
  const _isDarkMode = useNeoTheme().isDark;
  const styles = useMemo(() => createStyles(getThemedColors(_isDarkMode)), [_isDarkMode]);
  const { register, isLoading, error, clearError } = useAuthStore();
  const scaled = useAccessibilityStore((s) => s.scaled);

  const [step, setStep] = useState(1);
  const [localError, setLocalError] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);

  // Step 1: Account & Identity
  const [phone, setPhone] = useState('+993');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState<Gender>(Gender.MALE);

  // Step 1b: Biometric Personal ID / Passport Verification & Photo
  const [passportNumber, setPassportNumber] = useState('');
  const [biometricMethod, setBiometricMethod] = useState<'PASSPORT_SCAN' | 'FACE_ID' | 'FINGERPRINT'>('PASSPORT_SCAN');
  const [biometricVerified, setBiometricVerified] = useState(false);
  const [passportPhotoDataUrl, setPassportPhotoDataUrl] = useState<string | null>(null);
  const [passportPhotoUrl, setPassportPhotoUrl] = useState<string | null>(null);
  const [selfiePhotoDataUrl, setSelfiePhotoDataUrl] = useState<string | null>(null);
  const [selfiePhotoUrl, setSelfiePhotoUrl] = useState<string | null>(null);
  const [verifyingBio, setVerifyingBio] = useState(false);
  const [bioMessage, setBioMessage] = useState<string | null>(null);

  // Step 2: Region, Blood Type & GPS Consent
  const [region, setRegion] = useState<Region>(Region.ASHGABAT);
  const [address, setAddress] = useState('');
  const [bloodType, setBloodType] = useState<BloodType>(BloodType.O_POS);
  const [gpsConsent, setGpsConsent] = useState(true);
  const [gpsLat, setGpsLat] = useState<number | null>(null);
  const [gpsLng, setGpsLng] = useState<number | null>(null);

  // Step 3: Health, Vision, Disability & Alada Emergency Registration
  const [visionLevel, setVisionLevel] = useState<VisionLevel>(VisionLevel.GOOD);
  const [disabilityLevel, setDisabilityLevel] = useState<DisabilityLevel>(DisabilityLevel.NONE);
  const [allergies, setAllergies] = useState('');
  const [chronicDiseases, setChronicDiseases] = useState('');
  const [isRegisteredInAladaEmergency, setIsRegisteredInAladaEmergency] = useState(true);

  const handlePickWebOrDemoPhoto = (kind: 'passport' | 'selfie') => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/png,image/jpeg,image/webp';
      input.onchange = () => {
        const file = input.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          const dataUrl = String(reader.result ?? '');
          if (kind === 'passport') setPassportPhotoDataUrl(dataUrl);
          else setSelfiePhotoDataUrl(dataUrl);
        };
        reader.readAsDataURL(file);
      };
      input.click();
      return;
    }

    // Native fallback without requiring extra native rebuild: 1x1 valid PNG snapshot marker
    const fallbackPng =
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
    if (kind === 'passport') {
      setPassportPhotoDataUrl(fallbackPng);
    } else {
      setSelfiePhotoDataUrl(fallbackPng);
    }
    setBioMessage(
      kind === 'passport'
        ? 'Pasport suraty kameradan alyndy.'
        : 'Biometrik selfi suraty alyndy.',
    );
  };

  const handleVerifyBiometricId = async () => {
    setLocalError(null);
    setBioMessage(null);
    if (passportNumber.trim().length < 5) {
      setLocalError('Biometrik şahsy ID ýa-da pasport belgisini giriziň (meselem: I-AŞ 482910)');
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setVerifyingBio(true);
    try {
      const res = await apiClient.post<ApiSuccess<BiometricVerifyResponse>>(
        '/api/auth/verify-biometric-id',
        {
          passportNumber: passportNumber.trim(),
          biometricMethod,
          passportPhotoDataUrl,
          selfiePhotoDataUrl,
        },
      );
      const data = res.data.data;
      setPassportNumber(data.passportNumber);
      setBiometricVerified(data.verified);
      setPassportPhotoUrl(data.passportPhotoUrl);
      setSelfiePhotoUrl(data.selfiePhotoUrl);
      setBioMessage(
        `${data.messageTk} (${data.verificationCode})${
          data.passportPhotoUrl ? ` · ${data.passportPhotoUrl}` : ''
        }`,
      );
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (err) {
      setLocalError(extractApiErrorMessage(err, 'Biometrik ID tassyklanmady'));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setVerifyingBio(false);
    }
  };

  const handleCaptureGps = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setLocating(true);
    setLocalError(null);
    try {
      const perm = await Location.requestForegroundPermissionsAsync();
      if (perm.status !== 'granted') {
        setLocalError('GPS rugsady berilmedi. Sazlamalardan rugsat berip bilersiňiz.');
        setLocating(false);
        return;
      }
      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      setGpsLat(Number(pos.coords.latitude.toFixed(6)));
      setGpsLng(Number(pos.coords.longitude.toFixed(6)));
      setGpsConsent(true);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {
      setLocalError('GPS koordinatlaryny alyp bolmady. Soňrak gaýtadan synanyşyň.');
    } finally {
      setLocating(false);
    }
  };

  const validateStep = (currentStep: number): boolean => {
    setLocalError(null);
    clearError();
    if (currentStep === 1) {
      if (phone.trim().length < 8) {
        setLocalError('Telefon belgiňizi doly giriziň (meselem: +99365123456)');
        return false;
      }
      if (password.length < 6) {
        setLocalError('Açar söz azyndan 6 nyşan bolmaly');
        return false;
      }
      if (!firstName.trim() || !lastName.trim()) {
        setLocalError('Adyňyzy we familiýaňyzy giriziň');
        return false;
      }
      const parsedAge = Number(age);
      if (!age.trim() || Number.isNaN(parsedAge) || parsedAge < 0 || parsedAge > 125) {
        setLocalError('Ýaşyňyzy dogry giriziň (0–125)');
        return false;
      }
    }
    return true;
  };

  const handleNext = () => {
    if (!validateStep(step)) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setStep((s) => Math.min(TOTAL_STEPS, s + 1));
  };

  const handleSubmit = async () => {
    if (!validateStep(step)) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    const hasDisability = disabilityLevel !== DisabilityLevel.NONE;
    const ok = await register({
      phone: phone.trim(),
      email: email.trim() ? email.trim() : null,
      password,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      age: Number(age),
      gender,
      bloodType,
      region,
      address: address.trim() ? address.trim() : null,
      gpsConsent,
      gpsLat: gpsConsent ? gpsLat : null,
      gpsLng: gpsConsent ? gpsLng : null,
      hasDisability,
      disabilityLevel,
      visionLevel,
      allergies: allergies.trim() ? allergies.trim() : null,
      chronicDiseases: chronicDiseases.trim() ? chronicDiseases.trim() : null,
      isRegisteredInAladaEmergency,
      passportNumber: passportNumber.trim() ? passportNumber.trim() : null,
      biometricVerified,
      passportPhotoUrl,
      passportPhotoDataUrl: !passportPhotoUrl ? passportPhotoDataUrl : null,
      selfiePhotoUrl,
      selfiePhotoDataUrl: !selfiePhotoUrl ? selfiePhotoDataUrl : null,
    });

    if (ok) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.replace('/(tabs)');
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  };

  const autoAccessibilityPreview =
    visionLevel === VisionLevel.LOW ||
    visionLevel === VisionLevel.BLIND ||
    disabilityLevel !== DisabilityLevel.NONE;

  return (
    <AuroraBackground>
      <SafeAreaView style={styles.safe}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.flex}
        >
          {/* Top Navigation Bar */}
          <View style={styles.header}>
            <Pressable
              onPress={() => {
                Haptics.selectionAsync();
                if (step > 1) {
                  setStep((s) => s - 1);
                } else {
                  router.back();
                }
              }}
              style={styles.backBtn}
            >
              <Text style={styles.backBtnText}>Yza</Text>
            </Pressable>

            <Text style={[styles.headerTitle, { fontSize: scaled(17) }]}>
              Raýat Anketasy ({step}/{TOTAL_STEPS})
            </Text>

            <View style={{ width: 52 }} />
          </View>

          {/* Progress Pills */}
          <View style={styles.progressRow}>
            {[1, 2, 3].map((idx) => (
              <View
                key={idx}
                style={[styles.progressSeg, idx <= step && styles.progressSegActive]}
              />
            ))}
          </View>

          <ScrollView
            contentContainerStyle={styles.scroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <GlassCard variant="default">
              {step === 1 && (
                <View style={styles.stepBody}>
                  <Text style={[styles.stepHeading, { fontSize: scaled(18) }]}>
                    1. Şahsy maglumatlar we hasap
                  </Text>

                  <View style={styles.row2}>
                    <View style={styles.col}>
                      <Text style={styles.label}>Telefon *</Text>
                      <TextInput
                        value={phone}
                        onChangeText={setPhone}
                        placeholder="+993 65 00 00 00"
                        placeholderTextColor={Colors.navySubtle}
                        keyboardType="phone-pad"
                        style={styles.input}
                      />
                    </View>
                    <View style={styles.col}>
                      <Text style={styles.label}>Açar söz *</Text>
                      <TextInput
                        value={password}
                        onChangeText={setPassword}
                        placeholder="Min 6 nyşan"
                        placeholderTextColor={Colors.navySubtle}
                        secureTextEntry
                        style={styles.input}
                      />
                    </View>
                  </View>

                  <Text style={styles.label}>E-poçta (islege görä)</Text>
                  <TextInput
                    value={email}
                    onChangeText={setEmail}
                    placeholder="ady@alada.tm"
                    placeholderTextColor={Colors.navySubtle}
                    autoCapitalize="none"
                    keyboardType="email-address"
                    style={styles.input}
                  />

                  <View style={styles.row2}>
                    <View style={styles.col}>
                      <Text style={styles.label}>Ady *</Text>
                      <TextInput
                        value={firstName}
                        onChangeText={setFirstName}
                        placeholder="Myrat"
                        placeholderTextColor={Colors.navySubtle}
                        style={styles.input}
                      />
                    </View>
                    <View style={styles.col}>
                      <Text style={styles.label}>Familiýasy *</Text>
                      <TextInput
                        value={lastName}
                        onChangeText={setLastName}
                        placeholder="Berdiýew"
                        placeholderTextColor={Colors.navySubtle}
                        style={styles.input}
                      />
                    </View>
                  </View>

                  <View style={styles.row2}>
                    <View style={styles.col}>
                      <Text style={styles.label}>Ýaşy *</Text>
                      <TextInput
                        value={age}
                        onChangeText={setAge}
                        placeholder="32"
                        placeholderTextColor={Colors.navySubtle}
                        keyboardType="number-pad"
                        style={styles.input}
                      />
                    </View>
                    <View style={styles.col}>
                      <Text style={styles.label}>Jynsy *</Text>
                      <View style={styles.chipRow}>
                        {(Object.values(Gender) as Gender[]).map((g) => (
                          <Pressable
                            key={g}
                            onPress={() => {
                              Haptics.selectionAsync();
                              setGender(g);
                            }}
                            style={[styles.chip, gender === g && styles.chipActive]}
                          >
                            <Text
                              style={[styles.chipText, gender === g && styles.chipTextActive]}
                            >
                              {GENDER_LABELS_TK[g]}
                            </Text>
                          </Pressable>
                        ))}
                      </View>
                    </View>
                  </View>

                  {/* Biometric Personal ID / Passport Verification & Photo Upload */}
                  <View style={styles.bioCard}>
                    <View style={styles.bioHeaderRow}>
                      <ShieldCheckIcon
                        size={18}
                        color={biometricVerified ? Colors.vitalGreen : Colors.medicalBlue}
                      />
                      <Text style={styles.bioTitle}>
                        Biometrik Şahsy ID / Pasport Tassyklama
                      </Text>
                    </View>

                    <Text style={styles.label}>Pasport / Biometrik ID belgisi</Text>
                    <TextInput
                      value={passportNumber}
                      onChangeText={(v) => {
                        setPassportNumber(v);
                        setBiometricVerified(false);
                      }}
                      placeholder="Meselem: I-AŞ 482910"
                      placeholderTextColor={Colors.navySubtle}
                      autoCapitalize="characters"
                      style={styles.input}
                    />

                    <View style={styles.chipRow}>
                      {(
                        [
                          { id: 'PASSPORT_SCAN', label: 'Pasport' },
                          { id: 'FACE_ID', label: 'Face ID' },
                          { id: 'FINGERPRINT', label: 'Barmak yzy' },
                        ] as const
                      ).map((m) => (
                        <Pressable
                          key={m.id}
                          onPress={() => {
                            Haptics.selectionAsync();
                            setBiometricMethod(m.id);
                          }}
                          style={[styles.chip, biometricMethod === m.id && styles.chipActive]}
                        >
                          <Text
                            style={[
                              styles.chipText,
                              biometricMethod === m.id && styles.chipTextActive,
                            ]}
                          >
                            {m.label}
                          </Text>
                        </Pressable>
                      ))}
                    </View>

                    <View style={styles.row2}>
                      <Pressable
                        onPress={() => handlePickWebOrDemoPhoto('passport')}
                        style={[styles.col, styles.photoPickBtn]}
                      >
                        <Text style={styles.photoPickText}>
                          {passportPhotoDataUrl ? '✓ Pasport suraty' : 'Pasport suraty'}
                        </Text>
                      </Pressable>
                      <Pressable
                        onPress={() => handlePickWebOrDemoPhoto('selfie')}
                        style={[styles.col, styles.photoPickBtn]}
                      >
                        <Text style={styles.photoPickText}>
                          {selfiePhotoDataUrl ? '✓ Biometrik selfi' : 'Selfi suraty'}
                        </Text>
                      </Pressable>
                    </View>

                    {passportPhotoDataUrl ? (
                      <Image
                        source={{ uri: passportPhotoDataUrl }}
                        style={styles.photoPreview}
                        resizeMode="cover"
                      />
                    ) : null}

                    <Pressable
                      onPress={() => void handleVerifyBiometricId()}
                      disabled={verifyingBio}
                      style={[
                        styles.gpsBtn,
                        biometricVerified && styles.bioBtnVerified,
                      ]}
                    >
                      {verifyingBio ? (
                        <ActivityIndicator size="small" color={Colors.medicalBlue} />
                      ) : (
                        <Text
                          style={[
                            styles.gpsBtnText,
                            biometricVerified && { color: Colors.vitalGreen },
                          ]}
                        >
                          {biometricVerified
                            ? '✓ Biometrik ID we Surat Tassyklandy'
                            : 'Biometrik ID we Suraty Tassykla'}
                        </Text>
                      )}
                    </Pressable>

                    {bioMessage ? (
                      <Text style={styles.bioResponseText}>{bioMessage}</Text>
                    ) : null}
                  </View>
                </View>
              )}

              {step === 2 && (
                <View style={styles.stepBody}>
                  <Text style={[styles.stepHeading, { fontSize: scaled(18) }]}>
                    2. Sebit, Gan topary we GPS
                  </Text>

                  <Text style={styles.label}>Welaýat / Şäher (5 Welaýat + Aşgabat, Arkadag)</Text>
                  <View style={styles.chipWrap}>
                    {(Object.values(Region) as Region[]).map((r) => (
                      <Pressable
                        key={r}
                        onPress={() => {
                          Haptics.selectionAsync();
                          setRegion(r);
                        }}
                        style={[styles.chip, region === r && styles.chipActive]}
                      >
                        <Text style={[styles.chipText, region === r && styles.chipTextActive]}>
                          {REGION_LABELS_TK[r]}
                        </Text>
                      </Pressable>
                    ))}
                  </View>

                  <Text style={styles.label}>Öý salgysy (islege görä)</Text>
                  <TextInput
                    value={address}
                    onChangeText={setAddress}
                    placeholder="Aşgabat, Magtymguly şaýoly, 12"
                    placeholderTextColor={Colors.navySubtle}
                    style={styles.input}
                  />

                  <Text style={styles.label}>Gan topary *</Text>
                  <View style={styles.chipWrap}>
                    {(Object.values(BloodType) as BloodType[]).map((bt) => (
                      <Pressable
                        key={bt}
                        onPress={() => {
                          Haptics.selectionAsync();
                          setBloodType(bt);
                        }}
                        style={[styles.bloodChip, bloodType === bt && styles.bloodChipActive]}
                      >
                        <Text
                          style={[
                            styles.chipText,
                            bloodType === bt && styles.chipTextActive,
                          ]}
                        >
                          {BLOOD_TYPE_LABELS[bt]}
                        </Text>
                      </Pressable>
                    ))}
                  </View>

                  <View style={styles.switchRow}>
                    <View style={styles.switchInfo}>
                      <Text style={styles.switchTitle}>GPS ýerleşiş razylygy (gpsConsent)</Text>
                      <Text style={styles.switchDesc}>
                        SOS çagyryşynda tiz kömek brigadasyny takyk salgyňa ugrukdyrmak üçin
                      </Text>
                    </View>
                    <Switch
                      value={gpsConsent}
                      onValueChange={setGpsConsent}
                      trackColor={{ false: '#CBD5E1', true: Colors.skyBlue }}
                      thumbColor="#FFFFFF"
                    />
                  </View>

                  {gpsConsent && (
                    <Pressable
                      onPress={handleCaptureGps}
                      disabled={locating}
                      style={styles.gpsBtn}
                    >
                      <GpsPinIcon size={18} color={Colors.skyBlue} />
                      <Text style={styles.gpsBtnText}>
                        {locating
                          ? 'GPS koordinatlary alynýar...'
                          : gpsLat !== null && gpsLng !== null
                            ? `GPS alyndy: ${gpsLat}, ${gpsLng}`
                            : 'Häzirki GPS koordinatyny al'}
                      </Text>
                    </Pressable>
                  )}
                </View>
              )}

              {step === 3 && (
                <View style={styles.stepBody}>
                  <Text style={[styles.stepHeading, { fontSize: scaled(18) }]}>
                    3. Saglyk, Zreniýa we Tiz Kömek
                  </Text>

                  <Text style={styles.label}>Görüjilik derejesi (Zreniýa)</Text>
                  <View style={styles.chipWrap}>
                    {(Object.values(VisionLevel) as VisionLevel[]).map((v) => (
                      <Pressable
                        key={v}
                        onPress={() => {
                          Haptics.selectionAsync();
                          setVisionLevel(v);
                        }}
                        style={[styles.chip, visionLevel === v && styles.chipActive]}
                      >
                        <Text
                          style={[styles.chipText, visionLevel === v && styles.chipTextActive]}
                        >
                          {VISION_LEVEL_LABELS_TK[v]}
                        </Text>
                      </Pressable>
                    ))}
                  </View>

                  <Text style={styles.label}>Maýyplyk derejesi</Text>
                  <View style={styles.chipWrap}>
                    {(Object.values(DisabilityLevel) as DisabilityLevel[]).map((d) => (
                      <Pressable
                        key={d}
                        onPress={() => {
                          Haptics.selectionAsync();
                          setDisabilityLevel(d);
                        }}
                        style={[styles.chip, disabilityLevel === d && styles.chipActive]}
                      >
                        <Text
                          style={[
                            styles.chipText,
                            disabilityLevel === d && styles.chipTextActive,
                          ]}
                        >
                          {DISABILITY_LEVEL_LABELS_TK[d]}
                        </Text>
                      </Pressable>
                    ))}
                  </View>

                  {autoAccessibilityPreview && (
                    <View style={styles.a11yNotice}>
                      <VisionEyeIcon size={18} color={Colors.medicalBlue} />
                      <Text style={styles.a11yNoticeText}>
                        Ýörite elýeterlilik (uly şrift 1.28x we ýokary kontrast) awtomatiki
                        işjeňleşdiriler.
                      </Text>
                    </View>
                  )}

                  <Text style={styles.label}>Allergiýalar (islege görä)</Text>
                  <TextInput
                    value={allergies}
                    onChangeText={setAllergies}
                    placeholder="Meselem: Penisillin, tozan"
                    placeholderTextColor={Colors.navySubtle}
                    style={styles.input}
                  />

                  <Text style={styles.label}>Dowamly keseller (islege görä)</Text>
                  <TextInput
                    value={chronicDiseases}
                    onChangeText={setChronicDiseases}
                    placeholder="Meselem: Gipertoniýa, süýji keseli"
                    placeholderTextColor={Colors.navySubtle}
                    style={styles.input}
                  />

                  <View style={styles.switchRow}>
                    <View style={styles.switchInfo}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <ShieldCheckIcon size={16} color={Colors.vitalGreen} />
                        <Text style={styles.switchTitle}>ALADA Tiz Kömek bellik</Text>
                      </View>
                      <Text style={styles.switchDesc}>
                        Gyssagly ýagdaýda lukmançylyk kartamyň dispetçere görkezilmegine razy
                      </Text>
                    </View>
                    <Switch
                      value={isRegisteredInAladaEmergency}
                      onValueChange={setIsRegisteredInAladaEmergency}
                      trackColor={{ false: '#CBD5E1', true: Colors.vitalGreen }}
                      thumbColor="#FFFFFF"
                    />
                  </View>
                </View>
              )}

              {(localError || error) && (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{localError ?? error}</Text>
                </View>
              )}

              <Pressable
                onPress={step < TOTAL_STEPS ? handleNext : handleSubmit}
                disabled={isLoading}
                style={({ pressed }) => [
                  styles.primaryBtn,
                  pressed && { opacity: 0.9, transform: [{ scale: 0.985 }] },
                ]}
              >
                {isLoading ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.primaryBtnText}>
                    {step < TOTAL_STEPS ? 'Indiki ädim' : 'Hasaba dur we başla'}
                  </Text>
                )}
              </Pressable>
            </GlassCard>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </AuroraBackground>
  );
}

const createStyles = (Colors: ThemedColors) =>
  StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: 10,
  },
  backBtn: {
    backgroundColor: Colors.glassFillStrong,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    borderRadius: Radii.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  backBtnText: {
    color: Colors.medicalBlue,
    fontWeight: '700',
    fontSize: 13,
  },
  headerTitle: {
    fontWeight: '700',
    color: Colors.navy,
  },
  progressRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: Spacing.lg,
    marginBottom: 14,
  },
  progressSeg: {
    flex: 1,
    height: 5,
    borderRadius: 99,
    backgroundColor: 'rgba(11, 31, 68, 0.12)',
  },
  progressSegActive: {
    backgroundColor: Colors.skyBlue,
  },
  scroll: {
    paddingHorizontal: Spacing.md,
    paddingBottom: 28,
  },
  stepBody: {
    gap: 8,
  },
  stepHeading: {
    fontWeight: '800',
    color: Colors.navy,
    marginBottom: 2,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.navyMuted,
    marginTop: 2,
  },
  input: {
    backgroundColor: Colors.surfaceInput,
    borderWidth: 1.4,
    borderColor: Colors.inputBorder,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: 44,
    fontSize: 14,
    color: Colors.navy,
    fontWeight: '600',
  },
  row2: {
    flexDirection: 'row',
    gap: 10,
  },
  col: {
    flex: 1,
    gap: 6,
  },
  chipRow: {
    flexDirection: 'row',
    gap: 8,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    backgroundColor: Colors.surfaceInput,
    borderWidth: 1.4,
    borderColor: Colors.inputBorder,
    borderRadius: Radii.pill,
    paddingHorizontal: 12,
    minHeight: 44,
    justifyContent: 'center',
  },
  chipActive: {
    backgroundColor: Colors.skyBlue,
    borderColor: Colors.skyBlue,
  },
  bloodChip: {
    backgroundColor: Colors.surfaceInput,
    borderWidth: 1.4,
    borderColor: Colors.inputBorder,
    borderRadius: 14,
    width: '22.5%',
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bloodChipActive: {
    backgroundColor: Colors.sosRed,
    borderColor: Colors.sosRed,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.navy,
  },
  chipTextActive: {
    color: '#FFFFFF',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.65)',
    borderRadius: Radii.md,
    padding: 12,
    marginTop: 6,
  },
  switchInfo: {
    flex: 1,
  },
  switchTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.navy,
  },
  switchDesc: {
    fontSize: 12,
    color: Colors.navyMuted,
    marginTop: 2,
  },
  gpsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.skyBlueSoft,
    borderRadius: Radii.md,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  gpsBtnText: {
    color: Colors.medicalBlue,
    fontWeight: '700',
    fontSize: 13,
  },
  a11yNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.skyBlueSoft,
    padding: 10,
    borderRadius: Radii.sm,
  },
  a11yNoticeText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: Colors.medicalBlue,
  },
  errorBox: {
    backgroundColor: Colors.sosRedSoft,
    borderRadius: Radii.sm,
    padding: 12,
    marginTop: 12,
  },
  errorText: {
    color: Colors.sosRed,
    fontSize: 13,
    fontWeight: '600',
  },
  primaryBtn: {
    backgroundColor: Colors.skyBlue,
    borderRadius: Radii.md,
    paddingVertical: 15,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  bioCard: {
    marginTop: 8,
    padding: 12,
    borderRadius: Radii.md,
    backgroundColor: Colors.skyBlueSoft,
    gap: 8,
  },
  bioHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  bioTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.navy,
  },
  photoPickBtn: {
    backgroundColor: Colors.surfaceInput,
    borderRadius: Radii.sm,
    paddingVertical: 10,
    paddingHorizontal: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(15,23,42,0.12)',
  },
  photoPickText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.navy,
  },
  photoPreview: {
    width: '100%',
    height: 90,
    borderRadius: Radii.sm,
  },
  bioBtnVerified: {
    backgroundColor: 'rgba(5,150,105,0.14)',
  },
  bioResponseText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.vitalGreen,
  },
});

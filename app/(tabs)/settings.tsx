import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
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
import { router, type Href } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AuroraBackground } from '../../src/theme/AuroraBackground';
import { TabTransitionView } from '../../src/components/TabTransitionView';
import { GlassCard } from '../../src/theme/GlassCard';
import { Colors, Radii, Spacing, Typography } from '../../src/theme/tokens';
import {
  ChevronRightIcon,
  DumbbellPulseIcon,
  EcgPulseIcon,
  GpsPinIcon,
  HeartIcon,
  ShieldCheckIcon,
  VisionEyeIcon,
  WifiPulseIcon,
} from '../../src/components/icons/AladaIcons';
import { ServerConfigModal } from '../../src/components/ServerConfigModal';
import { NeoSegmentedControl } from '../../src/components/NeoSegmentedControl';
import {
  MotionScrollBar,
  MotionSection,
  computeScrollProgress,
} from '../../src/components/MotionPrimitives';
import { useAuthStore } from '../../src/store/useAuthStore';
import { useAccessibilityStore } from '../../src/store/useAccessibilityStore';
import { useThemeStore } from '../../src/store/useThemeStore';
import { apiClient, extractApiErrorMessage } from '../../src/services/apiClient';
import {
  BLOOD_TYPE_LABELS,
  MEDICAL_DISCLAIMER,
  REGION_LABELS_TK,
  VISION_LEVEL_LABELS_TK,
  type ApiResponse,
} from '../../src/types/contract';
import { getServerBaseUrlSync } from '../../src/services/serverConfig';
import {
  getPlatformHealthProviderLabelTk,
  simulateCriticalBp,
  simulateNormalVitals,
} from '../../src/services/healthBridge';

interface SecuritySummaryData {
  titleTk: string;
  privacyAndDemoMode: { summaryTk: string; medicalDisclaimerTk: string };
  encryptionAndSecurityStandards: Array<{ code: string; nameTk: string; detailTk: string }>;
  openSourceAttributions: Array<{ name: string; license: string; purposeTk: string }>;
}

export default function SettingsTabScreen() {
  const _isDarkMode = useThemeStore((s) => s.isDark);
  const styles = useMemo(() => createStyles(getThemedColors(_isDarkMode)), [_isDarkMode]);
  const {
    user,
    profile,
    logout,
    refreshProfile,
    isSocketConnected,
    manualOfflineDemo,
    pendingQueueCount,
    setManualOffline,
    flushQueueNow,
    applyTelemetryAndSos,
  } = useAuthStore();
  const { isEnabled, setManualOverride, scaled } = useAccessibilityStore();
  const { preference: themePref, setPreference: setThemePref, palette: theme } = useThemeStore();

  const [serverModalOpen, setServerModalOpen] = useState(false);
  const [serverUrl, setServerUrl] = useState(getServerBaseUrlSync());
  const [simulating, setSimulating] = useState(false);
  const [gpsSaving, setGpsSaving] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoModalOpen, setPhotoModalOpen] = useState(false);
  const [photoUrlInput, setPhotoUrlInput] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);

  // "Howpsuzlyk we Açyk çeşmeler" Modal
  const [securityOpen, setSecurityOpen] = useState(false);
  const [securityLoading, setSecurityLoading] = useState(false);
  const [securityData, setSecurityData] = useState<SecuritySummaryData | null>(null);

  const handleToggleGpsConsent = async (nextVal: boolean) => {
    if (gpsSaving) return;
    Haptics.selectionAsync();
    setGpsSaving(true);
    try {
      await apiClient.put('/api/citizen/profile', { gpsConsent: nextVal });
      await refreshProfile();
    } catch (err) {
      Alert.alert('GPS sazlamasy', extractApiErrorMessage(err));
    } finally {
      setGpsSaving(false);
    }
  };

  const handleOpenSecurityModal = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSecurityOpen(true);
    if (securityData) return;
    setSecurityLoading(true);
    try {
      const res = await apiClient.get<ApiResponse<SecuritySummaryData>>(
        '/api/system/security-summary',
      );
      if (res.data.success) {
        setSecurityData(res.data.data);
      }
    } catch {
      // Fallback displayed cleanly inside modal
    } finally {
      setSecurityLoading(false);
    }
  };

  const handleSimulateNormal = async () => {
    if (simulating) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSimulating(true);
    const res = await simulateNormalVitals(profile?.id, profile?.watchDeviceId);
    setSimulating(false);
    applyTelemetryAndSos(res.telemetry, null);
    if (res.queuedOffline) {
      Alert.alert('Oflaýn nobat', 'Kadaly ölçeg (124/82) oflaýn nobata ýazyldy.');
    } else if (res.syncedOnline) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert('Sinhronlandy', 'Kadaly gan basyşy (124/82 mmHg, 78 BPM) baza ýazyldy.');
    }
  };

  const handleSimulateCritical = async () => {
    if (simulating) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    setSimulating(true);
    const res = await simulateCriticalBp(profile?.id, profile?.watchDeviceId);
    setSimulating(false);
    applyTelemetryAndSos(res.telemetry, res.emergencyCall);
    if (res.queuedOffline) {
      Alert.alert('Oflaýn nobat', 'Kritik dawleniýa (178/108) oflaýn nobata ýazyldy.');
    } else if (!res.autoSosTriggered && res.errorMessage) {
      Alert.alert('Synag ýalňyşlygy', res.errorMessage);
    }
  };

  const handleFlushQueue = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const res = await flushQueueNow();
    Alert.alert(
      'Oflaýn sinhron',
      `Iberildi: ${res.syncedCount} • Galan nobat: ${res.remainingCount}`,
    );
  };

  const handleLogout = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await logout();
    router.replace('/(auth)/login');
  };

  const saveProfilePhoto = async (photoData: string | null) => {
    setUploadingPhoto(true);
    try {
      await apiClient.put('/api/citizen/profile', { selfiePhotoUrl: photoData });
      await refreshProfile();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setPhotoModalOpen(false);
      setPhotoUrlInput('');
      Alert.alert('Surat ýatda saklandy', 'Profil suratyňyz serwerde üstünlikli täzelendi.');
    } catch (err) {
      Alert.alert('Ýalňyşlyk', extractApiErrorMessage(err));
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handlePickProfilePhoto = () => {
    Haptics.selectionAsync();
    router.push('/profile' as Href);
  };

  const handleDeleteAccount = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    Alert.alert(
      'Hasaby pozmak',
      'Hasabyňyzy hemişelik öçürmek isleýärsiňizmi? Bu hereketden soň ulgamdan çykylýar.',
      [
        { text: 'Ýok', style: 'cancel' },
        {
          text: 'Hawa, poz',
          style: 'destructive',
          onPress: async () => {
            setDeletingAccount(true);
            try {
              await apiClient.delete('/api/citizen/account');
              await logout();
              router.replace('/(auth)/login');
            } catch (err) {
              Alert.alert('Ýalňyşlyk', extractApiErrorMessage(err));
            } finally {
              setDeletingAccount(false);
            }
          },
        },
      ],
    );
  };

  const initials = profile
    ? `${profile.firstName.charAt(0)}${profile.lastName.charAt(0)}`.toUpperCase()
    : 'AL';

  return (
    <AuroraBackground>
      <TabTransitionView>
      <SafeAreaView style={styles.safe}>
        <MotionScrollBar progress={scrollProgress} />
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          scrollEventThrottle={16}
          onScroll={(e) => setScrollProgress(computeScrollProgress(e))}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
            <Image
              source={require('../../assets/images/alada-logo.png')}
              style={{ width: 52, height: 52 }}
              resizeMode="contain"
            />
            <Text style={[Typography.screenTitle, { fontSize: scaled(21), color: theme.textPrimary }]}>
              Sazlamalar
            </Text>
            <View style={{ width: 52 }} />
          </View>

          {/* 1. Profil, Avatar we Lukmançylyk karty */}
          <GlassCard variant="strong">
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 10 }}>
              <Pressable
                onPress={handlePickProfilePhoto}
                style={{
                  width: 68,
                  height: 68,
                  borderRadius: 34,
                  backgroundColor: theme.accentSoft,
                  borderWidth: 2,
                  borderColor: theme.accent,
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'hidden',
                }}
                accessibilityLabel="Profil suratyny üýtget"
              >
                {uploadingPhoto ? (
                  <ActivityIndicator color={theme.accent} />
                ) : profile?.selfiePhotoUrl ? (
                  <Image
                    source={{ uri: profile.selfiePhotoUrl }}
                    style={{ width: 68, height: 68 }}
                    resizeMode="cover"
                  />
                ) : (
                  <Text style={{ fontSize: 22, fontWeight: '800', color: theme.accent }}>
                    {initials}
                  </Text>
                )}
              </Pressable>
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={[styles.profileName, { fontSize: scaled(18), color: theme.textPrimary }]}>
                  {profile ? `${profile.firstName} ${profile.lastName}` : user?.phone ?? 'Raýat'}
                </Text>
                <Text style={[styles.profileMeta, { fontSize: scaled(13), color: theme.textMuted }]}>
                  {user?.phone} {user?.email ? `• ${user.email}` : ''}
                </Text>
                <Pressable
                  onPress={() => {
                    Haptics.selectionAsync();
                    router.push('/profile' as Href);
                  }}
                  style={{ alignSelf: 'flex-start', marginTop: 2 }}
                >
                  <Text style={{ fontSize: 12, fontWeight: '800', color: theme.accent }}>
                    Doly profili aç (Surat, Fon, Açar söz) ›
                  </Text>
                </Pressable>
              </View>
            </View>
            {profile && (
              <>
                <View style={styles.tagsRow}>
                  <View style={[styles.tag, { backgroundColor: theme.accentSoft }]}>
                    <Text style={[styles.tagText, { color: theme.textPrimary }]}>
                      {REGION_LABELS_TK[profile.region]}
                    </Text>
                  </View>
                  <View style={[styles.tag, { backgroundColor: theme.sosRedSoft }]}>
                    <Text style={[styles.tagText, { color: theme.textPrimary }]}>
                      Gan: {BLOOD_TYPE_LABELS[profile.bloodType]}
                    </Text>
                  </View>
                  <View style={[styles.tag, { backgroundColor: theme.accentSoft }]}>
                    <Text style={[styles.tagText, { color: theme.textPrimary }]}>
                      Zreniýa: {VISION_LEVEL_LABELS_TK[profile.visionLevel]}
                    </Text>
                  </View>
                </View>
                <Text style={[styles.medLine, { color: theme.textMuted }]}>
                  Allergiýa: {profile.allergies || 'Bellenmedik'} • Dowamly keseller:{' '}
                  {profile.chronicDiseases || 'Ýok'}
                </Text>
                <Pressable
                  onPress={() => {
                    Haptics.selectionAsync();
                    router.push('/edit-profile' as Href);
                  }}
                  style={{
                    marginTop: 4,
                    backgroundColor: Colors.skyBlueSoft,
                    minHeight: 42,
                    borderRadius: Radii.sm,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Text style={{ color: Colors.medicalBlue, fontWeight: '700', fontSize: 13 }}>
                    Lukmançylyk kartyny redaktirle
                  </Text>
                </Pressable>
              </>
            )}
          </GlassCard>

          {/* 1a. Web Portal Utgaşykly Hyzmatlar (Gan Donorlygy, 24/7 Ulgam, Gyssagly 112) */}
          <GlassCard variant="default" contentStyle={styles.groupCard}>
            <Pressable
              onPress={() => {
                Haptics.selectionAsync();
                router.push('/blood-donation' as Href);
              }}
              style={styles.rowBetween}
            >
              <View style={styles.rowLeft}>
                <View style={styles.iconBox}>
                  <HeartIcon size={20} color={Colors.sosRed} />
                </View>
                <View style={styles.rowText}>
                  <Text style={[styles.rowTitle, { fontSize: scaled(15), color: theme.textPrimary }]}>Gan Donorlygy</Text>
                  <Text style={[styles.rowDesc, { fontSize: scaled(12), color: theme.textMuted }]}>
                    Meýletin donor hasaby we welaýatlar boýunça gan gözlegi
                  </Text>
                </View>
              </View>
              <ChevronRightIcon size={18} color={Colors.navySubtle} />
            </Pressable>

            <View style={{ height: 1, backgroundColor: Colors.inputBorder, marginVertical: 4 }} />

            <Pressable
              onPress={() => {
                Haptics.selectionAsync();
                router.push('/regions-network' as Href);
              }}
              style={styles.rowBetween}
            >
              <View style={styles.rowLeft}>
                <View style={styles.iconBox}>
                  <GpsPinIcon size={20} color={Colors.vitalGreen} />
                </View>
                <View style={styles.rowText}>
                  <Text style={[styles.rowTitle, { fontSize: scaled(15), color: theme.textPrimary }]}>
                    24/7 Welaýatlar ulgamy
                  </Text>
                  <Text style={[styles.rowDesc, { fontSize: scaled(12), color: theme.textMuted }]}>
                    5 welaýat + Aşgabat/Arkadag hassahana, dermanhana we brigadalar
                  </Text>
                </View>
              </View>
              <ChevronRightIcon size={18} color={Colors.navySubtle} />
            </Pressable>

            <View style={{ height: 1, backgroundColor: Colors.inputBorder, marginVertical: 4 }} />

            <Pressable
              onPress={() => {
                Haptics.selectionAsync();
                router.push('/emergency-contacts' as Href);
              }}
              style={styles.rowBetween}
            >
              <View style={styles.rowLeft}>
                <View style={styles.iconBox}>
                  <ShieldCheckIcon size={20} color={Colors.sosRed} />
                </View>
                <View style={styles.rowText}>
                  <Text style={[styles.rowTitle, { fontSize: scaled(15), color: theme.textPrimary }]}>
                    Gyssagly kontaktlar (112) we Täzelikler
                  </Text>
                  <Text style={[styles.rowDesc, { fontSize: scaled(12), color: theme.textMuted }]}>
                    Gyzgyn çyzyk, 24/7 Operator we maşgala kontaktlary
                  </Text>
                </View>
              </View>
              <ChevronRightIcon size={18} color={Colors.navySubtle} />
            </Pressable>

            <View style={{ height: 1, backgroundColor: Colors.inputBorder, marginVertical: 4 }} />

            <Pressable
              onPress={() => {
                Haptics.selectionAsync();
                router.push('/trainings' as Href);
              }}
              style={styles.rowBetween}
            >
              <View style={styles.rowLeft}>
                <View style={styles.iconBox}>
                  <EcgPulseIcon size={20} color={Colors.medicalBlue} />
                </View>
                <View style={styles.rowText}>
                  <Text style={[styles.rowTitle, { fontSize: scaled(15), color: theme.textPrimary }]}>
                    Ilkinji kömek okuwlary
                  </Text>
                  <Text style={[styles.rowDesc, { fontSize: scaled(12), color: theme.textMuted }]}>
                    CPR, gan akmany duruzmak we gyssagly gollanmalar
                  </Text>
                </View>
              </View>
              <ChevronRightIcon size={18} color={Colors.navySubtle} />
            </Pressable>
          </GlassCard>

          {/* 1b. Durmuş ýörelgäm (Iş, Uky, Iýmit, BMI) */}
          <Pressable
            onPress={() => {
              Haptics.selectionAsync();
              router.push('/lifestyle-profile');
            }}
            accessibilityRole="button"
          >
            <GlassCard variant="default" contentStyle={styles.rowBetween}>
              <View style={styles.rowLeft}>
                <View style={styles.iconBox}>
                  <DumbbellPulseIcon size={21} color={Colors.medicalBlue} />
                </View>
                <View style={styles.rowText}>
                  <Text style={[styles.rowTitle, { fontSize: scaled(15), color: theme.textPrimary }]}>
                    Durmuş ýörelgäm we Fit Anketa
                  </Text>
                  <Text style={[styles.rowDesc, { fontSize: scaled(12), color: theme.textMuted }]}>
                    Iş ýeri, uky, iýmit rasiony, BMI we AI Fit meýilnama
                  </Text>
                </View>
              </View>
              <ChevronRightIcon size={18} color={Colors.navySubtle} />
            </GlassCard>
          </Pressable>

          {/* 3. Tema (Awto / Ýagty / Garaňky), Elýeterlilik & GPS razylyk */}
          <GlassCard variant="default" contentStyle={styles.groupCard}>
            <View style={{ gap: 8 }}>
              <Text style={[styles.rowTitle, { fontSize: scaled(15), color: theme.textPrimary }]}>
                Görünüş temasy (Neo-Glass)
              </Text>
              <NeoSegmentedControl
                value={themePref}
                onChange={(next) => void setThemePref(next)}
                options={[
                  { key: 'system', label: 'Awto' },
                  { key: 'light', label: 'Ýagty' },
                  { key: 'dark', label: 'Garaňky' },
                ]}
              />
            </View>

            <View style={styles.divider} />

            <View style={styles.rowBetween}>
              <View style={styles.rowLeft}>
                <View style={styles.iconBox}>
                  <VisionEyeIcon size={21} color={Colors.medicalBlue} />
                </View>
                <View style={styles.rowText}>
                  <Text style={[styles.rowTitle, { fontSize: scaled(15), color: theme.textPrimary }]}>
                    Elýeterlilik (1.28x / Kontrast)
                  </Text>
                  <Text style={[styles.rowDesc, { fontSize: scaled(12), color: theme.textMuted }]}>
                    Pes zreniýa we maýyplyk üçin awtomatiki uly şrift
                  </Text>
                </View>
              </View>
              <Switch
                value={isEnabled}
                onValueChange={(val) => {
                  Haptics.selectionAsync();
                  setManualOverride(val);
                }}
                trackColor={{ false: '#CBD5E1', true: Colors.skyBlue }}
                thumbColor="#FFFFFF"
              />
            </View>

            <View style={styles.divider} />

            <View style={styles.rowBetween}>
              <View style={styles.rowLeft}>
                <View style={styles.iconBox}>
                  <GpsPinIcon size={21} color={Colors.vitalGreen} />
                </View>
                <View style={styles.rowText}>
                  <Text style={[styles.rowTitle, { fontSize: scaled(15), color: theme.textPrimary }]}>
                    GPS ýerleşiş razylygy
                  </Text>
                  <Text style={[styles.rowDesc, { fontSize: scaled(12), color: theme.textMuted }]}>
                    SOS wagtynda takyk salgyňyzy dispetçere ibermek
                  </Text>
                </View>
              </View>
              <Switch
                value={Boolean(profile?.gpsConsent)}
                onValueChange={handleToggleGpsConsent}
                disabled={gpsSaving}
                trackColor={{ false: '#CBD5E1', true: Colors.vitalGreen }}
                thumbColor="#FFFFFF"
              />
            </View>
          </GlassCard>

          {/* 4. Collapsible Advanced / Demo Controls (hidden by default for clean Apple UI) */}
          <Pressable
            onPress={() => {
              Haptics.selectionAsync();
              setShowAdvanced((v) => !v);
            }}
          >
            <GlassCard variant="subtle" contentStyle={styles.rowBetween}>
              <View style={styles.rowLeft}>
                <View style={styles.iconBox}>
                  <WifiPulseIcon size={20} color={Colors.navyMuted} />
                </View>
                <View style={styles.rowText}>
                  <Text style={[styles.rowTitle, { fontSize: scaled(14), color: theme.textPrimary }]}>
                    Ösen sazlamalar
                  </Text>
                  <Text style={[styles.rowDesc, { fontSize: scaled(12), color: theme.textMuted }]}>
                    {showAdvanced ? 'Gizlemek üçin basyň' : 'Baglanyşyk we enjam synaglary'}
                  </Text>
                </View>
              </View>
              <ChevronRightIcon size={18} color={Colors.navySubtle} />
            </GlassCard>
          </Pressable>

          {showAdvanced && (
            <GlassCard variant="strong" contentStyle={styles.demoCard}>
              <Pressable
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setServerModalOpen(true);
                }}
                style={styles.rowBetween}
              >
                <View style={styles.rowText}>
                  <Text style={[styles.rowTitle, { fontSize: scaled(14), color: theme.textPrimary }]}>
                    Serwer salgysy
                  </Text>
                  <Text style={[styles.rowDesc, { fontSize: scaled(12), color: theme.textMuted }]} numberOfLines={1}>
                    {serverUrl}
                  </Text>
                </View>
                <ChevronRightIcon size={16} color={theme.textSubtle} />
              </Pressable>

              <View style={styles.divider} />

              <Text style={[styles.rowTitle, { fontSize: scaled(14), color: theme.textPrimary }]}>
                Gan basyşy synagy ({getPlatformHealthProviderLabelTk()})
              </Text>

              <View style={styles.demoBtnRow}>
                <Pressable
                  onPress={handleSimulateNormal}
                  disabled={simulating}
                  style={[styles.demoBtn, styles.demoBtnNormal]}
                >
                  <HeartIcon size={16} color={theme.vitalGreen} active={false} />
                  <Text style={[styles.demoBtnNormalText, { color: theme.vitalGreen }]}>
                    Kadaly (124/82)
                  </Text>
                </Pressable>

                <Pressable
                  onPress={handleSimulateCritical}
                  disabled={simulating}
                  style={[styles.demoBtn, styles.demoBtnCrit]}
                >
                  <HeartIcon size={16} color="#FFFFFF" active />
                  <Text style={styles.demoBtnCritText}>Kritik (178/108)</Text>
                </Pressable>
              </View>

              <View style={styles.divider} />

              <View style={styles.rowBetween}>
                <View style={styles.rowText}>
                  <Text style={[styles.rowTitle, { fontSize: scaled(14), color: theme.textPrimary }]}>
                    Oflaýn tertip synagy
                  </Text>
                  <Text style={[styles.rowDesc, { fontSize: scaled(12), color: theme.textMuted }]}>
                    Nobatdaky ýazgylar: {pendingQueueCount}
                  </Text>
                </View>
                <Switch
                  value={manualOfflineDemo}
                  onValueChange={(val) => {
                    Haptics.selectionAsync();
                    void setManualOffline(val);
                  }}
                  trackColor={{ false: '#CBD5E1', true: Colors.sosRed }}
                  thumbColor="#FFFFFF"
                />
              </View>

              {pendingQueueCount > 0 && !manualOfflineDemo && (
                <Pressable onPress={handleFlushQueue} style={styles.flushBtn}>
                  <Text style={styles.flushBtnText}>
                    Oflaýn nobaty ugrat ({pendingQueueCount})
                  </Text>
                </Pressable>
              )}
            </GlassCard>
          )}

          {/* 5. Howpsuzlyk we Açyk çeşmeler Modal Trigger */}
          <Pressable onPress={handleOpenSecurityModal}>
            <GlassCard variant="default" contentStyle={styles.rowBetween}>
              <View style={styles.rowLeft}>
                <View style={styles.iconBox}>
                  <ShieldCheckIcon size={21} color={Colors.vitalGreen} />
                </View>
                <View style={styles.rowText}>
                  <Text style={[styles.rowTitle, { fontSize: scaled(15), color: theme.textPrimary }]}>
                    Howpsuzlyk we Açyk çeşmeler
                  </Text>
                  <Text style={[styles.rowDesc, { fontSize: scaled(12), color: theme.textMuted }]}>
                    Şifrleme, sintetik demo goragy we açyk çeşme ygtyýarnamalary
                  </Text>
                </View>
              </View>
              <ChevronRightIcon size={18} color={Colors.navySubtle} />
            </GlassCard>
          </Pressable>

          {/* 6. Hasap Dolandyryşy: Çalyş / Täze hasap / Çyk / Poz */}
          <GlassCard variant="default" contentStyle={{ gap: 10 }}>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Pressable
                onPress={handleLogout}
                style={{
                  flex: 1,
                  minHeight: 46,
                  borderRadius: Radii.pill,
                  backgroundColor: theme.accentSoft,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text style={{ color: theme.accent, fontWeight: '800', fontSize: 13 }}>
                  Hasaby çalyş
                </Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  Haptics.selectionAsync();
                  router.push('/(auth)/register');
                }}
                style={{
                  flex: 1,
                  minHeight: 46,
                  borderRadius: Radii.pill,
                  backgroundColor: theme.vitalGreenSoft,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text style={{ color: theme.vitalGreen, fontWeight: '800', fontSize: 13 }}>
                  Täze hasap döret
                </Text>
              </Pressable>
            </View>

            <Pressable
              onPress={handleLogout}
              style={({ pressed }) => [
                styles.logoutBtn,
                pressed && { opacity: 0.85, transform: [{ scale: 0.985 }] },
              ]}
            >
              <Text style={[styles.logoutText, { fontSize: scaled(15) }]}>Çykmak</Text>
            </Pressable>

            <Pressable
              onPress={handleDeleteAccount}
              disabled={deletingAccount}
              style={{
                minHeight: 42,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text style={{ color: theme.sosRed, fontSize: 13, fontWeight: '700' }}>
                {deletingAccount ? 'Hasap pozulýar...' : 'Hasabymy hemişelik poz'}
              </Text>
            </Pressable>
          </GlassCard>
        </ScrollView>

        {/* Native Profile Photo URL / Preset Modal */}
        <Modal
          visible={photoModalOpen}
          transparent
          animationType="fade"
          onRequestClose={() => setPhotoModalOpen(false)}
        >
          <View style={styles.modalBackdrop}>
            <GlassCard variant="strong" contentStyle={{ gap: 12 }}>
              <Text style={[styles.rowTitle, { fontSize: scaled(17), color: theme.textPrimary }]}>
                Profil suratyny täzele
              </Text>
              <Text style={[styles.rowDesc, { fontSize: scaled(12), color: theme.textMuted }]}>
                Surat salgysyny (URL) giriziň ýa-da serwerde ýatda saklaň:
              </Text>
              <TextInput
                value={photoUrlInput}
                onChangeText={setPhotoUrlInput}
                placeholder="https://..."
                placeholderTextColor={theme.textSubtle}
                autoCapitalize="none"
                style={{
                  height: 46,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: theme.inputBorder,
                  backgroundColor: theme.inputBg,
                  color: theme.textPrimary,
                  paddingHorizontal: 12,
                  fontSize: 14,
                  fontWeight: '600',
                }}
              />
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Pressable
                  onPress={() => setPhotoModalOpen(false)}
                  style={{
                    flex: 1,
                    minHeight: 44,
                    borderRadius: Radii.pill,
                    backgroundColor: theme.pillTrack,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Text style={{ color: theme.textPrimary, fontWeight: '700' }}>Ýap</Text>
                </Pressable>
                <Pressable
                  onPress={() => void saveProfilePhoto(photoUrlInput.trim() || null)}
                  disabled={uploadingPhoto}
                  style={{
                    flex: 1,
                    minHeight: 44,
                    borderRadius: Radii.pill,
                    backgroundColor: theme.accent,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Text style={{ color: '#FFFFFF', fontWeight: '800' }}>Ýatda sakla</Text>
                </Pressable>
              </View>
            </GlassCard>
          </View>
        </Modal>

        <ServerConfigModal
          visible={serverModalOpen}
          onClose={() => setServerModalOpen(false)}
          onSaved={(url) => setServerUrl(url)}
        />

        {/* Howpsuzlyk we Açyk çeşmeler Modal */}
        <Modal
          visible={securityOpen}
          transparent
          animationType="fade"
          onRequestClose={() => setSecurityOpen(false)}
        >
          <View style={styles.modalBackdrop}>
            <GlassCard variant="strong" contentStyle={styles.securityModalCard}>
              <View style={styles.aboutHeader}>
                <ShieldCheckIcon size={22} color={Colors.vitalGreen} />
                <Text style={styles.modalTitle}>
                  {securityData?.titleTk ?? 'Howpsuzlyk we Açyk çeşmeler'}
                </Text>
              </View>

              {securityLoading ? (
                <ActivityIndicator color={Colors.skyBlue} style={{ marginVertical: 20 }} />
              ) : (
                <ScrollView style={{ maxHeight: 360 }} showsVerticalScrollIndicator={false}>
                  <Text style={styles.disclaimer}>
                    {securityData?.privacyAndDemoMode.medicalDisclaimerTk ?? MEDICAL_DISCLAIMER}
                  </Text>
                  {securityData?.privacyAndDemoMode.summaryTk ? (
                    <Text style={[styles.disclaimer, { marginTop: 8 }]}>
                      {securityData.privacyAndDemoMode.summaryTk}
                    </Text>
                  ) : null}

                  <Text style={styles.modalSubHeading}>Howpsuzlyk standartlary:</Text>
                  {(securityData?.encryptionAndSecurityStandards ?? []).map((std) => (
                    <Text key={std.code} style={styles.modalItem}>
                      • <Text style={{ fontWeight: '800' }}>{std.nameTk}:</Text> {std.detailTk}
                    </Text>
                  ))}

                  <Text style={styles.modalSubHeading}>Açyk çeşme tehnologiýalary:</Text>
                  {(
                    securityData?.openSourceAttributions ?? [
                      { name: 'React Native & Expo', license: 'MIT', purposeTk: 'Mobil klient' },
                      { name: 'Socket.IO & Express', license: 'MIT', purposeTk: 'Real-wagt sinhron' },
                      { name: 'OpenStreetMap & OSRM', license: 'ODbL / BSD', purposeTk: 'Karta we ugur' },
                    ]
                  ).map((oss, idx) => (
                    <Text key={idx} style={styles.modalItem}>
                      • <Text style={{ fontWeight: '800' }}>{oss.name}</Text> ({oss.license}):{' '}
                      {oss.purposeTk}
                    </Text>
                  ))}
                </ScrollView>
              )}

              <Pressable onPress={() => setSecurityOpen(false)} style={styles.closeModalBtn}>
                <Text style={styles.closeModalText}>Ýapmak</Text>
              </Pressable>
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
    paddingBottom: 104,
    gap: 10,
  },
  profileName: { fontWeight: '700', color: Colors.navy },
  profileMeta: { color: Colors.navyMuted, marginTop: 4 },
  tagsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  tag: {
    backgroundColor: Colors.skyBlueSoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.pill,
  },
  tagText: { fontSize: 12, fontWeight: '700', color: Colors.medicalBlue },
  medLine: { fontSize: 12, color: Colors.navyMuted, marginTop: 10, lineHeight: 17 },
  groupCard: { gap: 12 },
  divider: { height: 1, backgroundColor: Colors.divider },
  demoCard: { gap: 12 },
  demoHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  demoBtnRow: { flexDirection: 'row', gap: 10 },
  demoBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: Radii.md,
  },
  demoBtnNormal: { backgroundColor: Colors.vitalGreenSoft },
  demoBtnNormalText: { color: Colors.vitalGreen, fontWeight: '800', fontSize: 13 },
  demoBtnCrit: { backgroundColor: Colors.sosRed },
  demoBtnCritText: { color: '#FFFFFF', fontWeight: '800', fontSize: 13 },
  flushBtn: {
    backgroundColor: Colors.skyBlueSoft,
    borderRadius: Radii.md,
    paddingVertical: 10,
    alignItems: 'center',
  },
  flushBtnText: { color: Colors.medicalBlue, fontWeight: '700', fontSize: 13 },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  rowLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: Colors.skyBlueSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowText: { flex: 1 },
  rowTitle: { fontWeight: '700', color: Colors.navy },
  rowDesc: { color: Colors.navyMuted, marginTop: 2 },
  aboutHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  disclaimer: { color: Colors.navy, fontSize: 12, fontWeight: '600', lineHeight: 18 },
  logoutBtn: {
    backgroundColor: Colors.sosRedSoft,
    borderWidth: 1.5,
    borderColor: 'rgba(229, 25, 55, 0.25)',
    borderRadius: Radii.md,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 4,
  },
  logoutText: { color: Colors.sosRed, fontWeight: '700' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(11, 31, 68, 0.42)',
    justifyContent: 'center',
    padding: Spacing.lg,
  },
  securityModalCard: { gap: 12 },
  modalTitle: { fontSize: 16, fontWeight: '800', color: Colors.navy, flex: 1 },
  modalSubHeading: { fontSize: 13, fontWeight: '800', color: Colors.navy, marginTop: 12, marginBottom: 4 },
  modalItem: { fontSize: 12, color: Colors.navyMuted, lineHeight: 18, marginBottom: 4 },
  closeModalBtn: {
    backgroundColor: Colors.skyBlue,
    borderRadius: Radii.pill,
    paddingVertical: 12,
    alignItems: 'center',
  },
  closeModalText: { color: '#FFFFFF', fontWeight: '800', fontSize: 14 },
});

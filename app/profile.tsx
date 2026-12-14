import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router, type Href } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AuroraBackground } from '../src/theme/AuroraBackground';
import { GlassCard } from '../src/theme/GlassCard';
import { ApplePressable } from '../src/components/ApplePressable';
import { VitalsSparklineCard, type SparklinePoint } from '../src/components/VitalsSparklineCard';
import { Radii, Spacing } from '../src/theme/tokens';
import { getThemedColors, type ThemedColors } from '../src/theme/themedColors';
import { useNeoTheme } from '../src/store/useThemeStore';
import { useAuthStore } from '../src/store/useAuthStore';
import { useAccessibilityStore } from '../src/store/useAccessibilityStore';
import { apiClient, extractApiErrorMessage } from '../src/services/apiClient';
import {
  BLOOD_TYPE_LABELS,
  REGION_LABELS_TK,
} from '../src/types/contract';
import {
  BloodDropIcon,
  PersonCircleIcon,
  SettingsIcon,
  ShieldCheckIcon,
} from '../src/components/icons/AladaIcons';

/**
 * Picks an image directly from the user's device gallery (iOS/Android via expo-image-picker,
 * Web via native file input) and returns a compressed base64 data URI ready for backend storage.
 */
async function pickDeviceImageAsDataUrl(aspect: [number, number]): Promise<string | null> {
  if (Platform.OS === 'web' && typeof document !== 'undefined') {
    return new Promise((resolve) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/png,image/jpeg,image/webp';
      input.onchange = () => {
        const file = input.files?.[0];
        if (!file) {
          resolve(null);
          return;
        }
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result ?? '') || null);
        reader.onerror = () => resolve(null);
        reader.readAsDataURL(file);
      };
      input.click();
    });
  }

  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) {
    Alert.alert('Rugsat gerek', 'Enjamyňyzdan surat saýlamak üçin galereýa rugsadyny beriň.');
    return null;
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect,
    quality: 0.45,
    base64: true,
  });

  if (result.canceled || !result.assets?.[0]) return null;
  const asset = result.assets[0];
  if (asset.base64) {
    const mime = asset.mimeType || 'image/jpeg';
    return `data:${mime};base64,${asset.base64}`;
  }
  return asset.uri;
}

export default function ProfileScreen() {
  const { user, profile, latestTelemetry, telemetryHistory, refreshProfile, logout } =
    useAuthStore();
  const scaled = useAccessibilityStore((s) => s.scaled);
  const theme = useNeoTheme();
  const styles = useMemo(() => createStyles(getThemedColors(theme.isDark)), [theme.isDark]);

  const [uploadingKind, setUploadingKind] = useState<'avatar' | 'cover' | null>(null);
  const [pwdModalOpen, setPwdModalOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingPwd, setSavingPwd] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const initials = profile
    ? `${profile.firstName.charAt(0)}${profile.lastName.charAt(0)}`.toUpperCase()
    : 'AL';

  const systolic = latestTelemetry?.systolicBp ?? 124;
  const diastolic = latestTelemetry?.diastolicBp ?? 82;
  const heartRate = latestTelemetry?.heartRate ?? 78;

  const bpPoints: SparklinePoint[] = useMemo(() => {
    const raw = [...telemetryHistory]
      .reverse()
      .filter((t) => t.systolicBp != null)
      .slice(-8);
    if (raw.length >= 2) {
      return raw.map((t) => {
        const d = new Date(t.recordedAt);
        return {
          value: t.systolicBp!,
          label: `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}`,
          displayValue: `${t.systolicBp}/${t.diastolicBp ?? 80}`,
        };
      });
    }
    return [
      { value: 120, label: 'Du', displayValue: '120/78' },
      { value: 124, label: 'Si', displayValue: '124/82' },
      { value: 122, label: 'Ça', displayValue: '122/80' },
      { value: 126, label: 'Pe', displayValue: '126/83' },
      { value: systolic, label: 'Şu gün', displayValue: `${systolic}/${diastolic}` },
    ];
  }, [telemetryHistory, systolic, diastolic]);

  const handleUploadPhoto = async (kind: 'avatar' | 'cover') => {
    Haptics.selectionAsync();
    const dataUrl = await pickDeviceImageAsDataUrl(kind === 'avatar' ? [1, 1] : [16, 9]);
    if (!dataUrl) return;

    setUploadingKind(kind);
    try {
      const payload =
        kind === 'avatar' ? { selfiePhotoUrl: dataUrl } : { coverPhotoUrl: dataUrl };
      await apiClient.put('/api/citizen/profile', payload);
      await refreshProfile();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert(
        'Surat ýatda saklandy',
        kind === 'avatar'
          ? 'Profil suratyňyz serwerde täzelendi.'
          : 'Profil fon suratyňyz serwerde täzelendi.',
      );
    } catch (err) {
      Alert.alert('Ýalňyşlyk', extractApiErrorMessage(err));
    } finally {
      setUploadingKind(null);
    }
  };

  const handleChangePassword = async () => {
    if (!currentPassword || newPassword.length < 6) {
      Alert.alert('Maglumat ýetmeýär', 'Häzirki açar sözi we azyndan 6 nyşanly täze açar sözi giriziň.');
      return;
    }
    setSavingPwd(true);
    try {
      await apiClient.post('/api/citizen/change-password', {
        currentPassword,
        newPassword,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setPwdModalOpen(false);
      setCurrentPassword('');
      setNewPassword('');
      Alert.alert('Üstünlikli', 'Açar sözüňiz üstünlikli çalşyryldy.');
    } catch (err) {
      Alert.alert('Ýalňyşlyk', extractApiErrorMessage(err));
    } finally {
      setSavingPwd(false);
    }
  };

  const handleSwitchOrLogout = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await logout();
    router.replace('/(auth)/login');
  };

  const handleDeleteAccount = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    Alert.alert(
      'Hasaby pozmak',
      'Hasabyňyzy hemişelik pozmak isleýärsiňizmi?',
      [
        { text: 'Ýok', style: 'cancel' },
        {
          text: 'Hawa, poz',
          style: 'destructive',
          onPress: async () => {
            setDeleting(true);
            try {
              await apiClient.delete('/api/citizen/account');
              await logout();
              router.replace('/(auth)/login');
            } catch (err) {
              Alert.alert('Ýalňyşlyk', extractApiErrorMessage(err));
            } finally {
              setDeleting(false);
            }
          },
        },
      ],
    );
  };

  return (
    <AuroraBackground>
      <SafeAreaView style={styles.safe} edges={['bottom']}>
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          {/* Top Cover Background Banner (matching reference screenshot 1:1) */}
          <View style={styles.coverWrap}>
            {profile?.coverPhotoUrl ? (
              <Image
                source={{ uri: profile.coverPhotoUrl }}
                style={StyleSheet.absoluteFill}
                resizeMode="cover"
              />
            ) : (
              <LinearGradient
                colors={['#0F172A', '#1E3A8A', '#0EA5E9']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
            )}
            <View style={styles.coverOverlay} />

            {/* Floating Top Controls: Back Circle (left) & Change Cover Pill (right) */}
            <SafeAreaView edges={['top']} style={styles.coverTopBar}>
              <ApplePressable onPress={() => router.back()} style={styles.backCircle}>
                <Text style={styles.backArrow}>←</Text>
              </ApplePressable>
              <ApplePressable
                onPress={() => void handleUploadPhoto('cover')}
                disabled={uploadingKind !== null}
                style={styles.coverEditPill}
              >
                {uploadingKind === 'cover' ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.coverEditText}>Fon suratyny üýtget</Text>
                )}
              </ApplePressable>
            </SafeAreaView>
          </View>

          <View style={styles.body}>
            {/* Overlapping Centered Profile Card (avatar floats cleanly outside card top edge) */}
            <View style={styles.profileCardWrap}>
              <Pressable
                onPress={() => void handleUploadPhoto('avatar')}
                disabled={uploadingKind !== null}
                style={styles.avatarOuter}
                accessibilityLabel="Profil suratyny üýtget"
              >
                <View style={styles.avatarInner}>
                  {uploadingKind === 'avatar' ? (
                    <ActivityIndicator color={theme.accent} />
                  ) : profile?.selfiePhotoUrl ? (
                    <Image
                      source={{ uri: profile.selfiePhotoUrl }}
                      style={styles.avatarImg}
                      resizeMode="cover"
                    />
                  ) : (
                    <View style={styles.avatarPlaceholder}>
                      <Text style={styles.avatarInitials}>{initials}</Text>
                    </View>
                  )}
                </View>
                <View style={styles.avatarEditBadge}>
                  <Text style={styles.avatarEditBadgeText}>+</Text>
                </View>
              </Pressable>

              <GlassCard variant="strong" radius={26} contentStyle={styles.profileCard}>
                <Text style={[styles.fullName, { fontSize: scaled(21) }]}>
                  {profile ? `${profile.firstName} ${profile.lastName}` : 'ALADA Ulanyjy'}
                </Text>
                <Text style={[styles.handle, { fontSize: scaled(13) }]}>
                  {user?.email || user?.phone || '@alada'}
                </Text>
                <Text style={[styles.bio, { fontSize: scaled(13) }]}>
                  {profile
                    ? `${REGION_LABELS_TK[profile.region]} · Ýaş: ${profile.age} · Allergiýa: ${profile.allergies || 'Ýok'}`
                    : 'ALADA şahsy saglyk hasaby'}
                </Text>

                {/* 3 Centered Action Icon Circles (matching reference card icons) */}
                <View style={styles.iconRow}>
                  <ApplePressable
                    onPress={() => void handleUploadPhoto('avatar')}
                    style={styles.actionCircle}
                    accessibilityLabel="Profil suraty"
                  >
                    <PersonCircleIcon size={20} color="#FFFFFF" />
                  </ApplePressable>
                  <ApplePressable
                    onPress={() => router.push('/edit-profile' as Href)}
                    style={styles.actionCircle}
                    accessibilityLabel="Profili redaktirle"
                  >
                    <SettingsIcon size={20} color="#FFFFFF" />
                  </ApplePressable>
                  <ApplePressable
                    onPress={() => setPwdModalOpen(true)}
                    style={styles.actionCircle}
                    accessibilityLabel="Açar sözüni çalyş"
                  >
                    <ShieldCheckIcon size={20} color="#FFFFFF" />
                  </ApplePressable>
                </View>
              </GlassCard>
            </View>

            {/* 3-Column Health KPI Card (matching reference: Following | Followers | Reviews) */}
            <GlassCard variant="default" radius={22} contentStyle={styles.kpiCard}>
              <View style={styles.kpiCol}>
                <Text style={styles.kpiLabel}>Gan basyşy</Text>
                <Text style={styles.kpiVal}>
                  {systolic}/{diastolic}
                </Text>
              </View>
              <View style={styles.kpiDivider} />
              <View style={styles.kpiCol}>
                <Text style={styles.kpiLabel}>Ýürek urşy</Text>
                <Text style={styles.kpiVal}>{heartRate} BPM</Text>
              </View>
              <View style={styles.kpiDivider} />
              <View style={styles.kpiCol}>
                <Text style={styles.kpiLabel}>Gan topary</Text>
                <Text style={styles.kpiVal}>
                  {profile ? BLOOD_TYPE_LABELS[profile.bloodType] : 'O+'}
                </Text>
              </View>
            </GlassCard>

            {/* Live Health Chart ("Saglyk diagrammasy") */}
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { fontSize: scaled(16) }]}>
                Saglyk diagrammasy
              </Text>
              <Pressable onPress={() => router.push('/(tabs)/monitoring')}>
                <Text style={styles.seeMore}>Hemmesini gör</Text>
              </Pressable>
            </View>

            <VitalsSparklineCard
              title="Gan basyşy · Backend taryhy"
              icon={<BloodDropIcon size={20} color="#00B4FF" />}
              value={`${systolic}/${diastolic}`}
              unit="mmHg"
              trendText={`${telemetryHistory.length || 5} ölçeg`}
              accentColor="#00B4FF"
              gradientId="profileBpGrad"
              points={bpPoints}
            />

            {/* Account Management Controls: Change Password, Switch Account, Logout, Delete */}
            <Text style={[styles.sectionTitle, { fontSize: scaled(16), marginTop: 4 }]}>
              Hasap dolandyryşy
            </Text>
            <GlassCard variant="default" radius={22} contentStyle={styles.actionsCard}>
              <View style={styles.btnPair}>
                <ApplePressable
                  onPress={() => setPwdModalOpen(true)}
                  containerStyle={{ flex: 1 }}
                  style={styles.btnBlue}
                >
                  <Text style={styles.btnWhiteText}>Açar sözüni çalyş</Text>
                </ApplePressable>
                <ApplePressable
                  onPress={() => void handleSwitchOrLogout()}
                  containerStyle={{ flex: 1 }}
                  style={styles.btnSoft}
                >
                  <Text style={styles.btnSoftText}>Akkaunt üýtget</Text>
                </ApplePressable>
              </View>

              <View style={styles.btnPair}>
                <ApplePressable
                  onPress={() => void handleSwitchOrLogout()}
                  containerStyle={{ flex: 1 }}
                  style={styles.btnSoft}
                >
                  <Text style={styles.btnSoftText}>Akkauntdan çyk</Text>
                </ApplePressable>
                <ApplePressable
                  onPress={handleDeleteAccount}
                  disabled={deleting}
                  containerStyle={{ flex: 1 }}
                  style={styles.btnDanger}
                >
                  <Text style={styles.btnDangerText}>
                    {deleting ? 'Pozulýar...' : 'Akkaundy poz'}
                  </Text>
                </ApplePressable>
              </View>
            </GlassCard>
          </View>
        </ScrollView>

        {/* Change Password Modal */}
        <Modal
          visible={pwdModalOpen}
          transparent
          animationType="fade"
          onRequestClose={() => setPwdModalOpen(false)}
        >
          <KeyboardAvoidingView
            style={styles.modalBackdrop}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          >
            <GlassCard variant="strong" radius={24} contentStyle={{ gap: 12 }}>
              <Text style={styles.modalTitle}>Açar sözüni çalyşmak</Text>
              <TextInput
                value={currentPassword}
                onChangeText={setCurrentPassword}
                placeholder="Häzirki açar sözüňiz"
                placeholderTextColor={theme.textSubtle}
                secureTextEntry
                style={styles.modalInput}
              />
              <TextInput
                value={newPassword}
                onChangeText={setNewPassword}
                placeholder="Täze açar söz (min 6 nyşan)"
                placeholderTextColor={theme.textSubtle}
                secureTextEntry
                style={styles.modalInput}
              />
              <View style={styles.btnPair}>
                <Pressable onPress={() => setPwdModalOpen(false)} style={[styles.btnSoft, { flex: 1 }]}>
                  <Text style={styles.btnSoftText}>Ýap</Text>
                </Pressable>
                <Pressable
                  onPress={() => void handleChangePassword()}
                  disabled={savingPwd}
                  style={[styles.btnBlue, { flex: 1 }]}
                >
                  {savingPwd ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.btnWhiteText}>Ýatda sakla</Text>
                  )}
                </Pressable>
              </View>
            </GlassCard>
          </KeyboardAvoidingView>
        </Modal>
      </SafeAreaView>
    </AuroraBackground>
  );
}

const createStyles = (Colors: ThemedColors) =>
  StyleSheet.create({
    safe: { flex: 1 },
    scroll: { paddingBottom: 42 },
    coverWrap: {
      height: 190,
      width: '100%',
      position: 'relative',
      overflow: 'hidden',
    },
    coverOverlay: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(8, 12, 22, 0.28)',
    },
    coverTopBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: Spacing.md,
      paddingTop: 8,
    },
    backCircle: {
      width: 42,
      height: 42,
      borderRadius: 21,
      backgroundColor: 'rgba(255, 255, 255, 0.92)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    backArrow: {
      fontSize: 20,
      fontWeight: '800',
      color: '#0B1F44',
    },
    coverEditPill: {
      backgroundColor: 'rgba(13, 16, 23, 0.72)',
      borderWidth: 1,
      borderColor: 'rgba(255, 255, 255, 0.25)',
      paddingHorizontal: 14,
      minHeight: 38,
      borderRadius: Radii.pill,
      alignItems: 'center',
      justifyContent: 'center',
    },
    coverEditText: {
      color: '#FFFFFF',
      fontSize: 12,
      fontWeight: '700',
    },
    body: {
      paddingHorizontal: Spacing.md,
      marginTop: -64,
      gap: 14,
      maxWidth: 460,
      width: '100%',
      alignSelf: 'center',
    },
    profileCardWrap: {
      position: 'relative',
      alignItems: 'stretch',
    },
    profileCard: {
      alignItems: 'center',
      paddingTop: 60,
      paddingBottom: 18,
      paddingHorizontal: 18,
      gap: 6,
    },
    avatarOuter: {
      width: 104,
      height: 104,
      borderRadius: 52,
      alignSelf: 'center',
      marginBottom: -52,
      zIndex: 20,
      elevation: 12,
      borderWidth: 4,
      borderColor: Colors.surfaceWhite,
      backgroundColor: Colors.surfaceChip,
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.28,
      shadowRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarInner: {
      width: '100%',
      height: '100%',
      borderRadius: 48,
      overflow: 'hidden',
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarEditBadge: {
      position: 'absolute',
      right: -2,
      bottom: -2,
      width: 30,
      height: 30,
      borderRadius: 15,
      backgroundColor: Colors.skyBlue,
      borderWidth: 2.5,
      borderColor: Colors.surfaceWhite,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarEditBadgeText: {
      color: '#FFFFFF',
      fontSize: 17,
      fontWeight: '900',
      lineHeight: 20,
    },
    avatarImg: {
      width: '100%',
      height: '100%',
    },
    avatarPlaceholder: {
      width: '100%',
      height: '100%',
      backgroundColor: Colors.skyBlueSoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarInitials: {
      fontSize: 30,
      fontWeight: '800',
      color: Colors.skyBlue,
    },
    fullName: {
      fontWeight: '800',
      color: Colors.navy,
      textAlign: 'center',
    },
    handle: {
      color: Colors.navyMuted,
      fontWeight: '600',
    },
    bio: {
      color: Colors.navyMuted,
      textAlign: 'center',
      lineHeight: 19,
      marginTop: 2,
    },
    iconRow: {
      flexDirection: 'row',
      gap: 14,
      marginTop: 8,
    },
    actionCircle: {
      width: 42,
      height: 42,
      borderRadius: 21,
      backgroundColor: Colors.skyBlue,
      alignItems: 'center',
      justifyContent: 'center',
    },
    kpiCard: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-around',
      paddingVertical: 14,
    },
    kpiCol: {
      flex: 1,
      alignItems: 'center',
      gap: 4,
    },
    kpiLabel: {
      fontSize: 12,
      fontWeight: '600',
      color: Colors.navyMuted,
    },
    kpiVal: {
      fontSize: 17,
      fontWeight: '800',
      color: Colors.navy,
      fontVariant: ['tabular-nums'],
    },
    kpiDivider: {
      width: 1,
      height: 30,
      backgroundColor: Colors.divider,
    },
    sectionHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    sectionTitle: {
      fontWeight: '800',
      color: Colors.navy,
    },
    seeMore: {
      fontSize: 13,
      fontWeight: '700',
      color: Colors.skyBlue,
    },
    actionsCard: {
      gap: 10,
    },
    btnPair: {
      flexDirection: 'row',
      gap: 10,
    },
    btnBlue: {
      backgroundColor: Colors.skyBlue,
      minHeight: 46,
      borderRadius: Radii.pill,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 12,
    },
    btnWhiteText: {
      color: '#FFFFFF',
      fontSize: 13,
      fontWeight: '800',
    },
    btnSoft: {
      backgroundColor: Colors.skyBlueSoft,
      minHeight: 46,
      borderRadius: Radii.pill,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 12,
    },
    btnSoftText: {
      color: Colors.navy,
      fontSize: 13,
      fontWeight: '700',
    },
    btnDanger: {
      backgroundColor: Colors.sosRedSoft,
      minHeight: 46,
      borderRadius: Radii.pill,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 12,
    },
    btnDangerText: {
      color: Colors.sosRed,
      fontSize: 13,
      fontWeight: '800',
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
      color: Colors.navy,
    },
    modalInput: {
      height: 48,
      borderRadius: 14,
      borderWidth: 1.2,
      borderColor: Colors.inputBorder,
      backgroundColor: Colors.surfaceInput,
      color: Colors.navy,
      paddingHorizontal: 14,
      fontSize: 14,
      fontWeight: '600',
    },
  });

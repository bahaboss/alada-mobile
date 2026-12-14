import React, { useMemo, useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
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
import {
  GpsPinIcon,
  HeartIcon,
  PhoneCallIcon,
  ShieldCheckIcon,
} from '../src/components/icons/AladaIcons';
import { useAuthStore } from '../src/store/useAuthStore';
import { useAccessibilityStore } from '../src/store/useAccessibilityStore';
import { apiClient, extractApiErrorMessage } from '../src/services/apiClient';
import {
  BLOOD_TYPE_LABELS,
  REGION_LABELS_TK,
  type ApiResponse,
  type BloodCenterItem,
  type BloodDonationRecord,
  type BloodDonorNetworkItem,
  type BloodDonationsResponseData,
  type BloodType,
  type Region,
} from '../src/types/contract';

const ALL_BLOOD_TYPES: BloodType[] = [
  'O_POS',
  'O_NEG',
  'A_POS',
  'A_NEG',
  'B_POS',
  'B_NEG',
  'AB_POS',
  'AB_NEG',
];

const ALL_REGIONS: Region[] = [
  'ASHGABAT',
  'ARKADAG',
  'AHAL',
  'BALKAN',
  'DASHOGUZ',
  'LEBAP',
  'MARY',
];

export default function BloodDonationScreen() {
  const _isDarkMode = useNeoTheme().isDark;
  const styles = useMemo(() => createStyles(getThemedColors(_isDarkMode)), [_isDarkMode]);
  const profile = useAuthStore((s) => s.profile);
  const scaled = useAccessibilityStore((s) => s.scaled);

  const [myDonation, setMyDonation] = useState<BloodDonationRecord | null>(null);
  const [donors, setDonors] = useState<BloodDonorNetworkItem[]>([]);
  const [centers, setCenters] = useState<BloodCenterItem[]>([]);
  const [filterRegion, setFilterRegion] = useState<Region | 'ALL'>('ALL');
  const [filterBlood, setFilterBlood] = useState<BloodType | 'ALL'>('ALL');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [donorBlood, setDonorBlood] = useState<BloodType>(profile?.bloodType ?? 'O_POS');
  const [donorRegion, setDonorRegion] = useState<Region>(profile?.region ?? 'ASHGABAT');
  const [urgentAvailable, setUrgentAvailable] = useState(true);
  const [activeStatus, setActiveStatus] = useState<'ACTIVE' | 'PAUSED'>('ACTIVE');

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const params: Record<string, string> = {};
      if (filterRegion !== 'ALL') params.region = filterRegion;
      if (filterBlood !== 'ALL') params.bloodType = filterBlood;

      const res = await apiClient.get<ApiResponse<BloodDonationsResponseData>>(
        '/api/citizen/blood-donations',
        { params },
      );
      if (res.data.success) {
        const d = res.data.data;
        setMyDonation(d.myDonation);
        setDonors(d.donorNetwork);
        setCenters(d.bloodCenters);
        if (d.myDonation) {
          setDonorBlood(d.myDonation.bloodType);
          setDonorRegion(d.myDonation.region);
          setUrgentAvailable(d.myDonation.isAvailableUrgent);
          setActiveStatus(d.myDonation.status);
        }
      }
    } catch (err) {
      setLoadError(extractApiErrorMessage(err, 'Gan donorlygy maglumatlaryny ýükläp bolmady.'));
    } finally {
      setLoading(false);
    }
  }, [filterRegion, filterBlood]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSaveDonation = async () => {
    if (saving) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setSaving(true);
    try {
      const res = await apiClient.post<ApiResponse<{ donation: BloodDonationRecord }>>(
        '/api/citizen/blood-donations',
        {
          bloodType: donorBlood,
          region: donorRegion,
          isAvailableUrgent: urgentAvailable,
          status: activeStatus,
        },
      );
      if (res.data.success) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setMyDonation(res.data.data.donation);
        Alert.alert(
          'Donor hasaby täzelendi',
          activeStatus === 'ACTIVE'
            ? 'Siz ALADA meýletin gan donorlygy ulgamynda işjeňleşdirildiňiz.'
            : 'Donor ýagdaýyňyz wagtlaýyn togtadyldy.',
        );
        void loadData();
      }
    } catch (err) {
      Alert.alert('Ýalňyşlyk', extractApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleCall = (phone: string | null) => {
    if (!phone) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Linking.openURL(`tel:${phone.replace(/\s+/g, '')}`);
  };

  return (
    <AuroraBackground>
      <SafeAreaView style={styles.safe}>
        <View style={styles.topBar}>
          <Pressable
            onPress={() => router.back()}
            style={styles.backBtn}
            accessibilityRole="button"
            accessibilityLabel="Yza"
          >
            <Text style={styles.backText}>Yza</Text>
          </Pressable>
          <Text style={[styles.title, { fontSize: scaled(20) }]}>Gan Donorlygy</Text>
          <View style={styles.topSpacer} />
        </View>

        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={loading}
              onRefresh={loadData}
              tintColor={Colors.sosRed}
            />
          }
        >
          {/* My Donor Status Card */}
          <GlassCard variant="strong" contentStyle={styles.cardGap}>
            <View style={styles.rowBetween}>
              <View style={styles.rowCenter}>
                <View style={styles.heartBadge}>
                  <HeartIcon size={20} color={Colors.sosRed} />
                </View>
                <View>
                  <Text style={[styles.sectionTitle, { fontSize: scaled(16) }]}>
                    Meniň donor ýagdaýym
                  </Text>
                  <Text style={[styles.subtext, { fontSize: scaled(12) }]}>
                    {myDonation
                      ? `Hasaba alnan (${BLOOD_TYPE_LABELS[myDonation.bloodType]})`
                      : 'Meýletin gan donory hökmünde goşulyň'}
                  </Text>
                </View>
              </View>
              <View
                style={[
                  styles.statusPill,
                  {
                    backgroundColor:
                      activeStatus === 'ACTIVE' ? Colors.vitalGreenSoft : Colors.sosRedSoft,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.statusPillText,
                    { color: activeStatus === 'ACTIVE' ? Colors.vitalGreen : Colors.sosRed },
                  ]}
                >
                  {activeStatus === 'ACTIVE' ? 'Işjeň' : 'Wagtlaýyn'}
                </Text>
              </View>
            </View>

            <Text style={[styles.label, { fontSize: scaled(12) }]}>Gan toparyňyz</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
              {ALL_BLOOD_TYPES.map((bt) => {
                const selected = donorBlood === bt;
                return (
                  <Pressable
                    key={bt}
                    onPress={() => {
                      Haptics.selectionAsync();
                      setDonorBlood(bt);
                    }}
                    style={[styles.chip, selected && styles.chipActiveRed]}
                  >
                    <Text style={[styles.chipText, selected && styles.chipTextActive]}>
                      {BLOOD_TYPE_LABELS[bt]}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <Text style={[styles.label, { fontSize: scaled(12) }]}>Welaýat / Şäher</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
              {ALL_REGIONS.map((reg) => {
                const selected = donorRegion === reg;
                return (
                  <Pressable
                    key={reg}
                    onPress={() => {
                      Haptics.selectionAsync();
                      setDonorRegion(reg);
                    }}
                    style={[styles.chip, selected && styles.chipActiveBlue]}
                  >
                    <Text style={[styles.chipText, selected && styles.chipTextActive]}>
                      {REGION_LABELS_TK[reg]}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <View style={styles.switchRow}>
              <Text style={[styles.switchLabel, { fontSize: scaled(13) }]}>
                Gyssagly ýagdaýda gan bermäge taýýar
              </Text>
              <Switch
                value={urgentAvailable}
                onValueChange={setUrgentAvailable}
                trackColor={{ true: Colors.vitalGreen, false: '#CBD5E1' }}
              />
            </View>

            <View style={styles.switchRow}>
              <Text style={[styles.switchLabel, { fontSize: scaled(13) }]}>
                Donor ulgamynda işjeň görkezilsin
              </Text>
              <Switch
                value={activeStatus === 'ACTIVE'}
                onValueChange={(v) => setActiveStatus(v ? 'ACTIVE' : 'PAUSED')}
                trackColor={{ true: Colors.medicalBlue, false: '#CBD5E1' }}
              />
            </View>

            <Pressable
              onPress={handleSaveDonation}
              disabled={saving}
              style={styles.primaryBtn}
            >
              {saving ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={[styles.primaryBtnText, { fontSize: scaled(15) }]}>
                  {myDonation ? 'Donor maglumatymy täzele' : 'Donor hökmünde hasaba dur'}
                </Text>
              )}
            </Pressable>
          </GlassCard>

          {/* Filters */}
          <View style={styles.filterBlock}>
            <Text style={[styles.sectionHeader, { fontSize: scaled(16) }]}>
              Işjeň donorlar ulgamy ({donors.length})
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
              <Pressable
                onPress={() => setFilterBlood('ALL')}
                style={[styles.chip, filterBlood === 'ALL' && styles.chipActiveRed]}
              >
                <Text style={[styles.chipText, filterBlood === 'ALL' && styles.chipTextActive]}>
                  Ähli toparlar
                </Text>
              </Pressable>
              {ALL_BLOOD_TYPES.map((bt) => (
                <Pressable
                  key={`f-${bt}`}
                  onPress={() => setFilterBlood(bt)}
                  style={[styles.chip, filterBlood === bt && styles.chipActiveRed]}
                >
                  <Text style={[styles.chipText, filterBlood === bt && styles.chipTextActive]}>
                    {BLOOD_TYPE_LABELS[bt]}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
              <Pressable
                onPress={() => setFilterRegion('ALL')}
                style={[styles.chip, filterRegion === 'ALL' && styles.chipActiveBlue]}
              >
                <Text style={[styles.chipText, filterRegion === 'ALL' && styles.chipTextActive]}>
                  Ähli welaýatlar
                </Text>
              </Pressable>
              {ALL_REGIONS.map((reg) => (
                <Pressable
                  key={`r-${reg}`}
                  onPress={() => setFilterRegion(reg)}
                  style={[styles.chip, filterRegion === reg && styles.chipActiveBlue]}
                >
                  <Text style={[styles.chipText, filterRegion === reg && styles.chipTextActive]}>
                    {REGION_LABELS_TK[reg]}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>

          {loadError ? (
            <GlassCard contentStyle={styles.cardGap}>
              <Text style={[styles.errorText, { fontSize: scaled(13) }]}>{loadError}</Text>
              <Pressable onPress={loadData} style={styles.retryBtn}>
                <Text style={styles.retryBtnText}>Gaýtadan synanyş</Text>
              </Pressable>
            </GlassCard>
          ) : loading && donors.length === 0 ? (
            <ActivityIndicator color={Colors.sosRed} style={{ marginVertical: 24 }} />
          ) : donors.length === 0 ? (
            <GlassCard contentStyle={styles.cardGap}>
              <Text style={[styles.subtext, { fontSize: scaled(13) }]}>
                Saýlanan süzgüç boýunça işjeň donor tapylmady.
              </Text>
            </GlassCard>
          ) : (
            donors.map((d) => (
              <GlassCard key={d.id} contentStyle={styles.donorCard}>
                <View style={styles.rowBetween}>
                  <View style={styles.rowCenter}>
                    <View style={styles.bloodBadge}>
                      <Text style={styles.bloodBadgeText}>{BLOOD_TYPE_LABELS[d.bloodType]}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.donorName, { fontSize: scaled(15) }]}>
                        {d.donorDisplayName}
                      </Text>
                      <Text style={[styles.subtext, { fontSize: scaled(12) }]}>
                        {REGION_LABELS_TK[d.region]} · {d.healthCardStatus}
                      </Text>
                    </View>
                  </View>
                  <Pressable
                    onPress={() => handleCall(d.phone)}
                    style={styles.callBtn}
                    accessibilityLabel={`${d.donorDisplayName} jaň etmek`}
                  >
                    <PhoneCallIcon size={18} color="#FFFFFF" />
                  </Pressable>
                </View>
                <View style={styles.metaRow}>
                  <View style={styles.metaPill}>
                    <ShieldCheckIcon size={14} color={Colors.vitalGreen} />
                    <Text style={styles.metaText}>
                      {d.biometricVerified ? 'Tassyklanan' : 'Meýletin'}
                    </Text>
                  </View>
                  <View style={styles.metaPill}>
                    <Text style={styles.metaText}>Basyş: {d.lastBp}</Text>
                  </View>
                  {d.isAvailableUrgent && (
                    <View style={[styles.metaPill, { backgroundColor: Colors.sosRedSoft }]}>
                      <Text style={[styles.metaText, { color: Colors.sosRed }]}>Gyssagly taýýar</Text>
                    </View>
                  )}
                </View>
              </GlassCard>
            ))
          )}

          {/* Blood Centers */}
          {centers.length > 0 && (
            <View style={styles.filterBlock}>
              <Text style={[styles.sectionHeader, { fontSize: scaled(16) }]}>
                Gan tabşyryş merkezleri ({centers.length})
              </Text>
              {centers.map((c) => (
                <GlassCard key={c.id} contentStyle={styles.centerCard}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={[styles.donorName, { fontSize: scaled(14) }]}>{c.name}</Text>
                    <View style={styles.rowCenter}>
                      <GpsPinIcon size={13} color={Colors.medicalBlue} />
                      <Text style={[styles.subtext, { fontSize: scaled(12), flex: 1 }]}>
                        {REGION_LABELS_TK[c.region]} · {c.address}
                      </Text>
                    </View>
                  </View>
                  {c.phone && (
                    <Pressable onPress={() => handleCall(c.phone)} style={styles.callBtnBlue}>
                      <PhoneCallIcon size={16} color="#FFFFFF" />
                    </Pressable>
                  )}
                </GlassCard>
              ))}
            </View>
          )}
        </ScrollView>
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
  backBtn: {
    minWidth: 56,
    minHeight: 44,
    justifyContent: 'center',
  },
  backText: {
    color: Colors.medicalBlue,
    fontSize: 15,
    fontWeight: '700',
  },
  title: {
    fontWeight: '800',
    color: Colors.navy,
  },
  topSpacer: { width: 56 },
  scroll: {
    paddingHorizontal: Spacing.md,
    paddingBottom: 40,
    gap: 14,
  },
  cardGap: { gap: 10 },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  rowCenter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  heartBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.sosRedSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: {
    fontWeight: '700',
    color: Colors.navy,
  },
  sectionHeader: {
    fontWeight: '800',
    color: Colors.navy,
    marginBottom: 4,
  },
  subtext: {
    color: Colors.navyMuted,
    fontWeight: '500',
  },
  statusPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.pill,
  },
  statusPillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  label: {
    fontWeight: '700',
    color: Colors.navyMuted,
    marginTop: 2,
  },
  chipRow: {
    gap: 8,
    paddingVertical: 2,
  },
  chip: {
    paddingHorizontal: 13,
    minHeight: 38,
    justifyContent: 'center',
    borderRadius: Radii.pill,
    backgroundColor: Colors.surfaceInput,
    borderWidth: 1,
    borderColor: Colors.inputBorder,
  },
  chipActiveRed: {
    backgroundColor: Colors.sosRed,
    borderColor: Colors.sosRed,
  },
  chipActiveBlue: {
    backgroundColor: Colors.medicalBlue,
    borderColor: Colors.medicalBlue,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '700',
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
  },
  switchLabel: {
    flex: 1,
    color: Colors.navy,
    fontWeight: '600',
  },
  primaryBtn: {
    backgroundColor: Colors.sosRed,
    minHeight: 48,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  filterBlock: {
    gap: 8,
  },
  donorCard: {
    gap: 10,
  },
  bloodBadge: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: Colors.sosRedSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bloodBadgeText: {
    color: Colors.sosRed,
    fontWeight: '800',
    fontSize: 14,
    fontVariant: ['tabular-nums'],
  },
  donorName: {
    fontWeight: '700',
    color: Colors.navy,
  },
  callBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.vitalGreen,
    alignItems: 'center',
    justifyContent: 'center',
  },
  callBtnBlue: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: Colors.medicalBlue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  metaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radii.pill,
    backgroundColor: Colors.skyBlueSoft,
  },
  metaText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.navy,
  },
  centerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  errorText: {
    color: Colors.sosRed,
    fontWeight: '600',
  },
  retryBtn: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.skyBlueSoft,
    paddingHorizontal: 14,
    minHeight: 40,
    justifyContent: 'center',
    borderRadius: Radii.pill,
  },
  retryBtnText: {
    color: Colors.medicalBlue,
    fontWeight: '700',
    fontSize: 13,
  },
});

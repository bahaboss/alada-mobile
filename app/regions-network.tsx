import React, { useMemo, useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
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
  PharmacyCrossIcon,
  PhoneCallIcon,
  ShieldCheckIcon,
} from '../src/components/icons/AladaIcons';
import { useAuthStore } from '../src/store/useAuthStore';
import { useAccessibilityStore } from '../src/store/useAccessibilityStore';
import { apiClient, extractApiErrorMessage } from '../src/services/apiClient';
import type {
  ApiResponse,
  Region,
  RegionFacilityItem,
  RegionNetworkItem,
} from '../src/types/contract';

type FacilityFilter = 'hospitals' | 'pharmacies24x7' | 'brigades';

export default function RegionsNetworkScreen() {
  const _isDarkMode = useNeoTheme().isDark;
  const styles = useMemo(() => createStyles(getThemedColors(_isDarkMode)), [_isDarkMode]);
  const profile = useAuthStore((s) => s.profile);
  const scaled = useAccessibilityStore((s) => s.scaled);

  const [regions, setRegions] = useState<RegionNetworkItem[]>([]);
  const [selectedRegion, setSelectedRegion] = useState<Region>(profile?.region ?? 'ASHGABAT');
  const [tab, setTab] = useState<FacilityFilter>('hospitals');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadNetwork = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await apiClient.get<ApiResponse<{ regions: RegionNetworkItem[] }>>(
        '/api/public/regions-network',
      );
      if (res.data.success) {
        setRegions(res.data.data.regions);
      }
    } catch (err) {
      setLoadError(extractApiErrorMessage(err, 'Welaýatlar ulgamyny ýükläp bolmady.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadNetwork();
  }, [loadNetwork]);

  const activeRegion = regions.find((r) => r.region === selectedRegion) ?? regions[0] ?? null;

  const openMaps = (item: RegionFacilityItem) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const label = encodeURIComponent(item.name);
    const url =
      Platform.OS === 'ios'
        ? `maps:0,0?q=${label}@${item.gpsLat},${item.gpsLng}`
        : `geo:${item.gpsLat},${item.gpsLng}?q=${item.gpsLat},${item.gpsLng}(${label})`;
    Linking.openURL(url).catch(() => {
      Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${item.gpsLat},${item.gpsLng}`);
    });
  };

  const callPhone = (phone: string | null) => {
    if (!phone) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Linking.openURL(`tel:${phone.replace(/\s+/g, '')}`);
  };

  const listItems =
    tab === 'hospitals'
      ? activeRegion?.hospitals ?? []
      : tab === 'pharmacies24x7'
        ? activeRegion?.pharmacies24x7 ?? []
        : [];

  return (
    <AuroraBackground>
      <SafeAreaView style={styles.safe}>
        <View style={styles.topBar}>
          <Pressable
            onPress={() => router.back()}
            style={styles.backBtn}
            accessibilityRole="button"
          >
            <Text style={styles.backText}>Yza</Text>
          </Pressable>
          <Text style={[styles.title, { fontSize: scaled(19) }]}>24/7 Welaýatlar Ulgamy</Text>
          <View style={styles.topSpacer} />
        </View>

        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={loading}
              onRefresh={loadNetwork}
              tintColor={Colors.medicalBlue}
            />
          }
        >
          {/* Region selector pills */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipRow}
          >
            {regions.map((r) => {
              const isSelected = activeRegion?.region === r.region;
              return (
                <Pressable
                  key={r.region}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setSelectedRegion(r.region);
                  }}
                  style={[styles.regionChip, isSelected && styles.regionChipActive]}
                >
                  <Text style={[styles.regionChipText, isSelected && styles.regionChipTextActive]}>
                    {r.labelTk}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {/* Summary KPI strip */}
          {activeRegion && (
            <GlassCard variant="strong" contentStyle={styles.kpiRow}>
              <View style={styles.kpiBox}>
                <Text style={[styles.kpiValue, { fontSize: scaled(20) }]}>
                  {activeRegion.hospitals.length}
                </Text>
                <Text style={[styles.kpiLabel, { fontSize: scaled(11) }]}>Hassahana</Text>
              </View>
              <View style={styles.kpiDivider} />
              <View style={styles.kpiBox}>
                <Text style={[styles.kpiValue, { fontSize: scaled(20), color: Colors.vitalGreen }]}>
                  {activeRegion.pharmacies24x7.length}
                </Text>
                <Text style={[styles.kpiLabel, { fontSize: scaled(11) }]}>24/7 Dermanhana</Text>
              </View>
              <View style={styles.kpiDivider} />
              <View style={styles.kpiBox}>
                <Text style={[styles.kpiValue, { fontSize: scaled(20), color: Colors.sosRed }]}>
                  {activeRegion.brigades.available}/{activeRegion.brigades.total}
                </Text>
                <Text style={[styles.kpiLabel, { fontSize: scaled(11) }]}>Boş brigada</Text>
              </View>
            </GlassCard>
          )}

          {/* Segmented control */}
          <View style={styles.segmentWrap}>
            {(
              [
                { key: 'hospitals', label: 'Hassahanalar' },
                { key: 'pharmacies24x7', label: '24/7 Dermanhana' },
                { key: 'brigades', label: 'Brigadalar' },
              ] as const
            ).map((item) => {
              const active = tab === item.key;
              return (
                <Pressable
                  key={item.key}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setTab(item.key);
                  }}
                  style={[styles.segmentBtn, active && styles.segmentBtnActive]}
                >
                  <Text style={[styles.segmentText, active && styles.segmentTextActive]}>
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {loadError ? (
            <GlassCard contentStyle={styles.cardGap}>
              <Text style={styles.errorText}>{loadError}</Text>
              <Pressable onPress={loadNetwork} style={styles.retryBtn}>
                <Text style={styles.retryBtnText}>Gaýtadan synanyş</Text>
              </Pressable>
            </GlassCard>
          ) : loading && !activeRegion ? (
            <ActivityIndicator color={Colors.medicalBlue} style={{ marginVertical: 28 }} />
          ) : tab === 'brigades' ? (
            (activeRegion?.brigades.items ?? []).map((b) => (
              <GlassCard key={b.id} contentStyle={styles.rowBetween}>
                <View style={{ flex: 1, gap: 3 }}>
                  <Text style={[styles.itemTitle, { fontSize: scaled(15) }]}>
                    Brigada {b.code}
                  </Text>
                  <Text style={[styles.subtext, { fontSize: scaled(12) }]}>
                    Ugry: {b.specialization}
                  </Text>
                </View>
                <View
                  style={[
                    styles.statusPill,
                    {
                      backgroundColor:
                        b.status === 'AVAILABLE' ? Colors.vitalGreenSoft : Colors.sosRedSoft,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.statusText,
                      { color: b.status === 'AVAILABLE' ? Colors.vitalGreen : Colors.sosRed },
                    ]}
                  >
                    {b.status === 'AVAILABLE' ? 'Boş (Taýýar)' : b.status === 'BUSY' ? 'Ýolda' : 'Oflaýn'}
                  </Text>
                </View>
              </GlassCard>
            ))
          ) : listItems.length === 0 ? (
            <GlassCard contentStyle={styles.cardGap}>
              <Text style={styles.subtext}>Bu bölümde maglumat tapylmady.</Text>
            </GlassCard>
          ) : (
            listItems.map((f) => (
              <GlassCard key={f.id} contentStyle={styles.cardGap}>
                <View style={styles.rowBetween}>
                  <View style={styles.rowCenter}>
                    <View
                      style={[
                        styles.iconCircle,
                        {
                          backgroundColor:
                            tab === 'hospitals' ? Colors.sosRedSoft : Colors.vitalGreenSoft,
                        },
                      ]}
                    >
                      <PharmacyCrossIcon
                        size={18}
                        color={tab === 'hospitals' ? Colors.sosRed : Colors.vitalGreen}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.itemTitle, { fontSize: scaled(15) }]}>{f.name}</Text>
                      <Text style={[styles.subtext, { fontSize: scaled(12) }]}>{f.address}</Text>
                    </View>
                  </View>
                  {f.is24x7 && (
                    <View style={styles.badge24}>
                      <ShieldCheckIcon size={12} color={Colors.vitalGreen} />
                      <Text style={styles.badge24Text}>24/7</Text>
                    </View>
                  )}
                </View>

                <View style={styles.actionRow}>
                  {f.phone && (
                    <Pressable onPress={() => callPhone(f.phone)} style={styles.actionBtnGreen}>
                      <PhoneCallIcon size={15} color="#FFFFFF" />
                      <Text style={styles.actionBtnText}>{f.phone}</Text>
                    </Pressable>
                  )}
                  <Pressable onPress={() => openMaps(f)} style={styles.actionBtnBlue}>
                    <GpsPinIcon size={15} color={Colors.medicalBlue} />
                    <Text style={styles.actionBtnBlueText}>Kartada gör</Text>
                  </Pressable>
                </View>
              </GlassCard>
            ))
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
  backBtn: { minWidth: 56, minHeight: 44, justifyContent: 'center' },
  backText: { color: Colors.medicalBlue, fontSize: 15, fontWeight: '700' },
  title: { fontWeight: '800', color: Colors.navy },
  topSpacer: { width: 56 },
  scroll: {
    paddingHorizontal: Spacing.md,
    paddingBottom: 40,
    gap: 12,
  },
  chipRow: { gap: 8, paddingVertical: 2 },
  regionChip: {
    paddingHorizontal: 14,
    minHeight: 40,
    justifyContent: 'center',
    borderRadius: Radii.pill,
    backgroundColor: Colors.surfaceInput,
    borderWidth: 1,
    borderColor: Colors.inputBorder,
  },
  regionChipActive: {
    backgroundColor: Colors.medicalBlue,
    borderColor: Colors.medicalBlue,
  },
  regionChipText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.navy,
  },
  regionChipTextActive: { color: '#FFFFFF' },
  kpiRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingVertical: 4,
  },
  kpiBox: { alignItems: 'center', flex: 1 },
  kpiValue: {
    fontWeight: '800',
    color: Colors.medicalBlue,
    fontVariant: ['tabular-nums'],
  },
  kpiLabel: { color: Colors.navyMuted, fontWeight: '600', marginTop: 2 },
  kpiDivider: { width: 1, height: 32, backgroundColor: Colors.inputBorder },
  segmentWrap: {
    flexDirection: 'row',
    backgroundColor: Colors.surfaceInput,
    borderRadius: Radii.md,
    padding: 4,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    minHeight: 40,
    borderRadius: Radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentBtnActive: {
    backgroundColor: Colors.medicalBlue,
  },
  segmentText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.navyMuted,
  },
  segmentTextActive: { color: '#FFFFFF' },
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
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemTitle: { fontWeight: '700', color: Colors.navy },
  subtext: { color: Colors.navyMuted, fontWeight: '500' },
  badge24: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.vitalGreenSoft,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radii.pill,
  },
  badge24Text: { fontSize: 11, fontWeight: '800', color: Colors.vitalGreen },
  statusPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.pill,
  },
  statusText: { fontSize: 12, fontWeight: '700' },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
  },
  actionBtnGreen: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 42,
    borderRadius: Radii.sm,
    backgroundColor: Colors.vitalGreen,
    paddingHorizontal: 12,
  },
  actionBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  actionBtnBlue: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 42,
    borderRadius: Radii.sm,
    backgroundColor: Colors.skyBlueSoft,
    paddingHorizontal: 12,
  },
  actionBtnBlueText: { color: Colors.medicalBlue, fontSize: 13, fontWeight: '700' },
  errorText: { color: Colors.sosRed, fontWeight: '600' },
  retryBtn: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.skyBlueSoft,
    paddingHorizontal: 14,
    minHeight: 40,
    justifyContent: 'center',
    borderRadius: Radii.pill,
  },
  retryBtnText: { color: Colors.medicalBlue, fontWeight: '700', fontSize: 13 },
});

import React, { useMemo } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { getThemedColors, type ThemedColors } from '../src/theme/themedColors';
import { useNeoTheme } from '../src/store/useThemeStore';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AuroraBackground } from '../src/theme/AuroraBackground';
import { GlassCard } from '../src/theme/GlassCard';
import { Colors, Radii, Spacing, Typography } from '../src/theme/tokens';
import {
  AlertsIcon,
  CheckCircleIcon,
  ChevronRightIcon,
} from '../src/components/icons/AladaIcons';
import { AmbulanceRouteMap } from '../src/components/AmbulanceRouteMap';
import { Ambulance3dVector } from '../src/components/Ambulance3dVector';
import { useAuthStore } from '../src/store/useAuthStore';
import { useAccessibilityStore } from '../src/store/useAccessibilityStore';

export default function AmbulanceTrackingScreen() {
  const _isDarkMode = useNeoTheme().isDark;
  const styles = useMemo(() => createStyles(getThemedColors(_isDarkMode)), [_isDarkMode]);
  const activeEmergency = useAuthStore((s) => s.activeEmergency);
  const scaled = useAccessibilityStore((s) => s.scaled);

  const isLiveDispatch = Boolean(activeEmergency);
  const brigadeCode = activeEmergency?.assignedBrigadeCode ?? 'TM-102';

  const handleOpenDirections = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const lat = activeEmergency?.location?.lat ?? 37.9512;
    const lng = activeEmergency?.location?.lng ?? 58.3794;
    Linking.openURL(`https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=15/${lat}/${lng}`);
  };

  return (
    <AuroraBackground>
      <SafeAreaView style={styles.safe}>
        {/* Header Bar */}
        <View style={styles.header}>
          <Pressable
            onPress={() => {
              Haptics.selectionAsync();
              router.back();
            }}
            style={styles.navBtn}
          >
            <Text style={styles.backText}>‹ Yza</Text>
          </Pressable>
          <Text style={[Typography.sectionTitle, { fontSize: scaled(18) }]}>
            Tiz kömek ulagy
          </Text>
          <View style={styles.navIconBtn}>
            <AlertsIcon size={20} color={Colors.navy} />
          </View>
        </View>

        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          {!isLiveDispatch && (
            <GlassCard variant="subtle" contentStyle={styles.demoNotice}>
              <Text style={styles.demoNoticeText}>
                Synag nusgasy (işjeň SOS ýok): hakyky çagyryşda janly brigada GPS görkeziler.
              </Text>
            </GlassCard>
          )}

          {/* Full Live Route Map Preview */}
          <AmbulanceRouteMap etaLabel={isLiveDispatch ? '2 min' : 'Demo 2 min'} height={230} />

          {/* Frosted Ambulance Unit Card (TM-102 + 2 minut) */}
          <GlassCard variant="strong" contentStyle={styles.unitCardInner}>
            <View style={styles.unitTopRow}>
              <View style={styles.vanWrap}>
                <Ambulance3dVector width={96} height={62} />
              </View>
              <View style={styles.unitMeta}>
                <Text style={[styles.unitTitle, { fontSize: scaled(16) }]}>Tiz kömek ulagy</Text>
                <Text style={[styles.unitCode, { fontSize: scaled(15) }]}>{brigadeCode}</Text>
                <Text style={[styles.etaLabel, { fontSize: scaled(12) }]}>Gelýän wagty</Text>
                <Text style={[styles.etaValue, { fontSize: scaled(18) }]}>2 minut</Text>
              </View>
            </View>

            <Pressable
              onPress={handleOpenDirections}
              style={({ pressed }) => [
                styles.routeBtn,
                pressed && { opacity: 0.9, transform: [{ scale: 0.985 }] },
              ]}
            >
              <Text style={[styles.routeBtnText, { fontSize: scaled(15) }]}>
                Ýol görkezijini açmak
              </Text>
            </Pressable>
          </GlassCard>

          {/* Habarlar Status Card */}
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { fontSize: scaled(17) }]}>Habarlar</Text>
            <View style={styles.unreadBadge}>
              <Text style={styles.unreadText}>1</Text>
            </View>
          </View>

          <GlassCard variant="default" contentStyle={styles.newsRow}>
            <CheckCircleIcon size={24} color={Colors.vitalGreen} />
            <View style={styles.newsBody}>
              <Text style={[styles.newsTitle, { fontSize: scaled(14) }]}>
                Ýardam talaby kabul edildi
              </Text>
              <Text style={styles.newsTime}>09:41 • {brigadeCode} ýola düşdi</Text>
            </View>
            <ChevronRightIcon size={18} color={Colors.navySubtle} />
          </GlassCard>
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
  navBtn: {
    backgroundColor: Colors.glassFillStrong,
    borderWidth: 1.2,
    borderColor: Colors.glassBorder,
    borderRadius: Radii.pill,
    paddingHorizontal: 16,
    minHeight: 44,
    justifyContent: 'center',
  },
  backText: {
    color: Colors.medicalBlue,
    fontWeight: '700',
    fontSize: 14,
  },
  navIconBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.glassFillStrong,
    borderWidth: 1.2,
    borderColor: Colors.glassBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  demoNotice: {
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  demoNoticeText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.navyMuted,
  },
  scroll: {
    paddingHorizontal: Spacing.md,
    paddingBottom: 40,
    gap: 14,
  },
  unitCardInner: {
    gap: 16,
  },
  unitTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  vanWrap: {
    width: 108,
    height: 76,
    borderRadius: 18,
    backgroundColor: 'rgba(244, 247, 252, 0.9)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  unitMeta: {
    flex: 1,
  },
  unitTitle: {
    fontWeight: '800',
    color: Colors.navy,
  },
  unitCode: {
    fontWeight: '700',
    color: Colors.navyMuted,
    marginTop: 1,
  },
  etaLabel: {
    color: Colors.navySubtle,
    marginTop: 6,
  },
  etaValue: {
    fontWeight: '800',
    color: Colors.vitalGreen,
  },
  routeBtn: {
    backgroundColor: Colors.medicalBlue,
    borderRadius: Radii.pill,
    paddingVertical: 14,
    alignItems: 'center',
  },
  routeBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  sectionTitle: {
    fontWeight: '700',
    color: Colors.navy,
  },
  unreadBadge: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Colors.sosRed,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  unreadText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  newsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
  },
  newsBody: { flex: 1 },
  newsTitle: {
    fontWeight: '700',
    color: Colors.navy,
  },
  newsTime: {
    fontSize: 12,
    color: Colors.navyMuted,
    marginTop: 2,
  },
});

import React, { useMemo, useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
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
import {
  MotionScrollBar,
  MotionSection,
  computeScrollProgress,
} from '../src/components/MotionPrimitives';
import { Colors, Radii, Spacing } from '../src/theme/tokens';
import {
  CheckCircleIcon,
  HeartIcon,
  ShieldCheckIcon,
} from '../src/components/icons/AladaIcons';
import { useAccessibilityStore } from '../src/store/useAccessibilityStore';
import { apiClient } from '../src/services/apiClient';
import type { ApiResponse } from '../src/types/contract';

interface TrainingItem {
  id?: string;
  titleTk: string;
  categoryTk: string;
  summaryTk: string;
  steps: string[];
  durationLabel?: string;
}

const OFFLINE_STARTER_TRAININGS: TrainingItem[] = [
  {
    id: 'local-cpr',
    titleTk: 'Ýürek duranda göni döş massažy (CPR)',
    categoryTk: 'Gyssagly Reanimasiýa',
    summaryTk:
      'Huşuny ýitiren we dem almaýan adama tiz kömek gelýänçä janyny halas ediji döş basyşlarynyň dogry tehnikasy.',
    steps: [
      'Howpsuzlygy barlaň, näsagyň egninden silkip sesleniň we derrew 03 / ALADA SOS çagyryň.',
      'Näsagy gaty tekiz ýerde arkan ýatyryň, döş süňküniň ortasyna iki eliňizi üst-üste goýuň.',
      'Tirsekleriňizi epmän minutda 100-120 tizlikde, 5-6 sm çuňlukda yzygiderli basyň.',
      'Tiz kömek brigadasy gelýänçä ýa-da näsag özbaşdak dem alýança bes etmäň.',
    ],
    durationLabel: '3 min',
  },
  {
    id: 'local-bleed',
    titleTk: 'Güýçli gan akmany tiz duruzmak',
    categoryTk: 'Şikes we Ýara',
    summaryTk:
      'Kesik ýa-da şikes netijesinde güýçli gan akýan ýagdaýda basyşly daňy goýmagyň düzgünleri.',
    steps: [
      'Arassa steril hasa ýa-da arassa mata bilen gönüden-göni ýaranyň üstünden güýçli basyň.',
      'Ýaralanan eli ýa-da aýagy ýürek derejesinden ýokary galdyryň.',
      'Ilkinji hasa gan bilen öl bolsa, ony aýyrman üstünden täze gatlak goýup daňyň.',
    ],
    durationLabel: '2 min',
  },
  {
    id: 'local-bp',
    titleTk: 'Gan basyşy birden ýokarlananda ilkinji kömek',
    categoryTk: 'Ýürek-damar',
    summaryTk:
      'Gipertoniýa krizinde (160/100 mmHg we ýokary) näsagy rahatlandyrmak we tiz kömek gelýänçä goramak.',
    steps: [
      'Näsagy ýarym oturan ýagdaýda ýerleşdiriň, ýakasyny boşadyň we arassa howa beriň.',
      'Çuňňur we haýal dem almagyna kömek ediň, gyssagly dermanlaryny lukman maslahaty boýunça barlaň.',
      'Döşde agyry, baş aýlanma ýa-da dil çolaşmagy bar bolsa derrew ALADA SOS basyň.',
    ],
    durationLabel: '2 min',
  },
];

export default function TrainingsScreen() {
  const _isDarkMode = useNeoTheme().isDark;
  const styles = useMemo(() => createStyles(getThemedColors(_isDarkMode)), [_isDarkMode]);
  const scaled = useAccessibilityStore((s) => s.scaled);
  const [items, setItems] = useState<TrainingItem[]>(OFFLINE_STARTER_TRAININGS);
  const [expandedIdx, setExpandedIdx] = useState<number | null>(0);
  const [loading, setLoading] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);

  const loadTrainings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.get<ApiResponse<{ trainings: TrainingItem[] }>>(
        '/api/public/trainings',
      );
      if (res.data.success && Array.isArray(res.data.data.trainings) && res.data.data.trainings.length > 0) {
        setItems(res.data.data.trainings);
      }
    } catch {
      // Keep offline starter trainings cleanly
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTrainings();
  }, [loadTrainings]);

  return (
    <AuroraBackground>
      <SafeAreaView style={styles.safe}>
        <MotionScrollBar progress={scrollProgress} />
        <View style={styles.topBar}>
          <Pressable onPress={() => router.back()} style={styles.backBtn}>
            <Text style={styles.backText}>Yza</Text>
          </Pressable>
          <Text style={[styles.title, { fontSize: scaled(19) }]}>Ilkinji Kömek</Text>
          <View style={styles.topSpacer} />
        </View>

        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          scrollEventThrottle={16}
          onScroll={(e) => setScrollProgress(computeScrollProgress(e))}
          refreshControl={
            <RefreshControl
              refreshing={loading}
              onRefresh={loadTrainings}
              tintColor={Colors.medicalBlue}
            />
          }
        >
          <GlassCard variant="subtle" contentStyle={styles.introRow}>
            <ShieldCheckIcon size={20} color={Colors.medicalBlue} />
            <Text style={[styles.introText, { fontSize: scaled(13) }]}>
              Tiz kömek gelýänçä jany halas ediji gysga we anyk ädimler (oflaýn hem elýeterli).
            </Text>
          </GlassCard>

          {loading && items.length === 0 ? (
            <ActivityIndicator color={Colors.medicalBlue} style={{ marginVertical: 28 }} />
          ) : (
            items.map((item, idx) => {
              const isOpen = expandedIdx === idx;
              return (
                <MotionSection key={item.id ?? String(idx)} index={idx}>
                <GlassCard variant="strong" contentStyle={styles.cardGap}>
                  <Pressable
                    onPress={() => {
                      Haptics.selectionAsync();
                      setExpandedIdx(isOpen ? null : idx);
                    }}
                    style={styles.cardHeader}
                  >
                    <View style={styles.iconCircle}>
                      <HeartIcon size={18} color={Colors.sosRed} />
                    </View>
                    <View style={{ flex: 1, gap: 2 }}>
                      <View style={styles.metaRow}>
                        <Text style={styles.category}>{item.categoryTk}</Text>
                        {item.durationLabel ? (
                          <Text style={styles.duration}>{item.durationLabel}</Text>
                        ) : null}
                      </View>
                      <Text style={[styles.cardTitle, { fontSize: scaled(15) }]}>
                        {item.titleTk}
                      </Text>
                    </View>
                  </Pressable>

                  <Text style={[styles.summary, { fontSize: scaled(13) }]}>{item.summaryTk}</Text>

                  {isOpen && (
                    <View style={styles.stepsWrap}>
                      {item.steps.map((step, sIdx) => (
                        <View key={sIdx} style={styles.stepRow}>
                          <View style={styles.stepNum}>
                            <CheckCircleIcon size={15} color={Colors.vitalGreen} />
                          </View>
                          <Text style={[styles.stepText, { fontSize: scaled(13) }]}>
                            {sIdx + 1}. {step}
                          </Text>
                        </View>
                      ))}
                    </View>
                  )}
                </GlassCard>
                </MotionSection>
              );
            })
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
  title: { fontWeight: '800', color: Colors.navy, letterSpacing: -0.3 },
  topSpacer: { width: 56 },
  scroll: {
    paddingHorizontal: Spacing.md,
    paddingBottom: 44,
    gap: 12,
  },
  introRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  introText: {
    flex: 1,
    color: Colors.navyMuted,
    fontWeight: '500',
    lineHeight: 19,
  },
  cardGap: { gap: 10 },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.sosRedSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  category: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.medicalBlue,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  duration: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.navySubtle,
  },
  cardTitle: {
    fontWeight: '700',
    color: Colors.navy,
    letterSpacing: -0.2,
  },
  summary: {
    color: Colors.navyMuted,
    lineHeight: 19,
  },
  stepsWrap: {
    gap: 8,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: Colors.inputBorder,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  stepNum: {
    marginTop: 2,
  },
  stepText: {
    flex: 1,
    color: Colors.navy,
    lineHeight: 19,
    fontWeight: '500',
  },
});

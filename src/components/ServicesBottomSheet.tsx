import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router, type Href } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { GlassCard } from '../theme/GlassCard';
import { ApplePressable } from './ApplePressable';
import { Colors, Radii, Spacing } from '../theme/tokens';
import { useNeoTheme } from '../store/useThemeStore';
import { useAccessibilityStore } from '../store/useAccessibilityStore';
import {
  AlertsIcon,
  DoctorIcon,
  DumbbellPulseIcon,
  GpsPinIcon,
  HeartIcon,
  SosBellIcon,
} from './icons/AladaIcons';

interface ServicesBottomSheetProps {
  visible: boolean;
  onClose: () => void;
}

export function ServicesBottomSheet({ visible, onClose }: ServicesBottomSheetProps) {
  const theme = useNeoTheme();
  const scaled = useAccessibilityStore((s) => s.scaled);
  const slideY = useRef(new Animated.Value(320)).current;

  useEffect(() => {
    if (visible) {
      slideY.setValue(260);
      Animated.spring(slideY, {
        toValue: 0,
        stiffness: 320,
        damping: 30,
        mass: 1,
        useNativeDriver: true,
      }).start();
    }
  }, [visible, slideY]);

  const go = (href: Href) => {
    Haptics.selectionAsync();
    onClose();
    setTimeout(() => router.push(href), 120);
  };

  const items = [
    {
      title: '24/7 Welaýatlar ulgamy',
      sub: 'Hassahanalar, dermanhanalar',
      href: '/regions-network' as Href,
      icon: <GpsPinIcon size={20} color={theme.vitalGreen} />,
      bg: theme.vitalGreenSoft,
    },
    {
      title: 'Gan Donorlygy',
      sub: 'Donor bolmak we gözleg',
      href: '/blood-donation' as Href,
      icon: <HeartIcon size={20} color={theme.sosRed} />,
      bg: theme.sosRedSoft,
    },
    {
      title: 'Ilkinji kömek okuwlary',
      sub: 'CPR we gyssagly gollanma',
      href: '/trainings' as Href,
      icon: <DoctorIcon size={20} color={theme.accent} />,
      bg: theme.accentSoft,
    },
    {
      title: 'Gyssagly 112 / Kontaktlar',
      sub: 'Gyzgyn çyzyk we maşgala',
      href: '/emergency-contacts' as Href,
      icon: <SosBellIcon size={20} color={theme.sosRed} />,
      bg: theme.sosRedSoft,
    },
    {
      title: 'Durmuş ýörelgäm',
      sub: 'Iş, uky, iýmit we BMI',
      href: '/lifestyle-profile' as Href,
      icon: <DumbbellPulseIcon size={20} color={Colors.periwinkleDeep} />,
      bg: Colors.periwinkleSoft,
    },
    {
      title: 'Derman ýatlatmalary',
      sub: 'Gündelik kabul ediş tertibi',
      href: '/reminders' as Href,
      icon: <AlertsIcon size={20} color={theme.accent} />,
      bg: theme.accentSoft,
    },
  ];

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <Animated.View style={[styles.sheetWrap, { transform: [{ translateY: slideY }] }]}>
          <GlassCard variant="strong" radius={28} contentStyle={styles.sheetInner}>
            <View style={[styles.handle, { backgroundColor: theme.textSubtle }]} />
            <Text style={[styles.title, { color: theme.textPrimary, fontSize: scaled(18) }]}>
              Ähli hyzmatlar
            </Text>

            <View style={styles.gridRows}>
              {[items.slice(0, 2), items.slice(2, 4), items.slice(4, 6)].map((pair, rIdx) => (
                <View key={`sheet-row-${rIdx}`} style={styles.gridRow}>
                  {pair.map((item) => (
                    <ApplePressable
                      key={item.title}
                      onPress={() => go(item.href)}
                      containerStyle={{ flex: 1 }}
                      style={[
                        styles.tile,
                        {
                          backgroundColor: theme.isDark
                            ? 'rgba(15, 23, 42, 0.72)'
                            : 'rgba(244, 247, 252, 0.92)',
                          borderColor: theme.glassBorder,
                        },
                      ]}
                    >
                      <View style={[styles.iconBox, { backgroundColor: item.bg }]}>{item.icon}</View>
                      <Text
                        style={[styles.tileTitle, { color: theme.textPrimary, fontSize: scaled(13) }]}
                        numberOfLines={1}
                      >
                        {item.title}
                      </Text>
                      <Text
                        style={[styles.tileSub, { color: theme.textMuted, fontSize: scaled(11) }]}
                        numberOfLines={1}
                      >
                        {item.sub}
                      </Text>
                    </ApplePressable>
                  ))}
                </View>
              ))}
            </View>
          </GlassCard>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(8, 14, 26, 0.45)',
    justifyContent: 'flex-end',
  },
  sheetWrap: {
    paddingHorizontal: Spacing.sm,
    paddingBottom: 16,
    maxWidth: 480,
    width: '100%',
    alignSelf: 'center',
  },
  sheetInner: {
    gap: 14,
    paddingTop: 10,
    paddingBottom: 18,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    opacity: 0.35,
  },
  title: {
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: -0.2,
  },
  gridRows: {
    gap: 10,
  },
  gridRow: {
    flexDirection: 'row',
    gap: 10,
  },
  tile: {
    borderRadius: 18,
    padding: 13,
    minHeight: 104,
    borderWidth: 1,
    gap: 6,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileTitle: {
    fontWeight: '700',
  },
  tileSub: {
    fontWeight: '500',
  },
});

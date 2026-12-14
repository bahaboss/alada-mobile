import React, { useEffect } from 'react';
import { Alert, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Tabs, router, type Href } from 'expo-router';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  HomeIcon,
  MediKitIcon,
  SettingsIcon,
  SosBellIcon,
  StatisticsIcon,
} from '../../src/components/icons/AladaIcons';
import { Shadows } from '../../src/theme/tokens';
import { useAccessibilityStore } from '../../src/store/useAccessibilityStore';
import { useNeoTheme } from '../../src/store/useThemeStore';
import { useAuthStore } from '../../src/store/useAuthStore';

const TAB_META: Record<
  string,
  {
    label: string;
    href: Href;
    renderIcon: (active: boolean, activeColor: string, inactiveColor: string) => React.ReactNode;
  }
> = {
  index: {
    label: 'Baş sahypa',
    href: '/(tabs)' as Href,
    renderIcon: (active, activeColor, inactiveColor) => (
      <HomeIcon size={23} active={active} color={active ? activeColor : inactiveColor} />
    ),
  },
  monitoring: {
    label: 'Gözegçilik',
    href: '/(tabs)/monitoring' as Href,
    renderIcon: (active, activeColor, inactiveColor) => (
      <StatisticsIcon size={23} active={active} color={active ? activeColor : inactiveColor} />
    ),
  },
  help: {
    label: 'Kömek',
    href: '/(tabs)/help' as Href,
    renderIcon: (active, activeColor, inactiveColor) => (
      <MediKitIcon size={23} active={active} color={active ? activeColor : inactiveColor} />
    ),
  },
  settings: {
    label: 'Sazlamalar',
    href: '/(tabs)/settings' as Href,
    renderIcon: (active, activeColor, inactiveColor) => (
      <SettingsIcon size={23} active={active} color={active ? activeColor : inactiveColor} />
    ),
  },
};

function AnimatedTabButton({
  label,
  isFocused,
  accentColor,
  inactiveColor,
  icon,
  onPress,
}: {
  label: string;
  isFocused: boolean;
  accentColor: string;
  inactiveColor: string;
  icon: React.ReactNode;
  onPress: () => void;
}) {
  const lift = useSharedValue(isFocused ? 1 : 0);

  useEffect(() => {
    lift.value = withSpring(isFocused ? 1 : 0, {
      damping: 15,
      stiffness: 300,
      mass: 0.8,
    });
  }, [isFocused, lift]);

  const iconAnimStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: -lift.value * 4 },
      { scale: 1 + lift.value * 0.14 },
    ],
  }));

  const dotAnimStyle = useAnimatedStyle(() => ({
    opacity: lift.value,
    transform: [{ scaleX: 0.3 + lift.value * 0.7 }],
  }));

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.tabItem, pressed && styles.tabItemPressed]}
      accessibilityRole="button"
      accessibilityState={isFocused ? { selected: true } : {}}
      accessibilityLabel={label}
    >
      <Animated.View style={iconAnimStyle}>{icon}</Animated.View>
      <Text
        style={[
          styles.tabLabel,
          {
            color: isFocused ? accentColor : inactiveColor,
            fontWeight: isFocused ? '800' : '600',
          },
        ]}
        numberOfLines={1}
      >
        {label}
      </Text>
      <Animated.View
        style={[
          styles.activeNeonDot,
          { backgroundColor: accentColor, shadowColor: accentColor },
          dotAnimStyle,
        ]}
      />
    </Pressable>
  );
}

interface CustomTabBarProps {
  state?: {
    index: number;
    routes: Array<{ key: string; name: string }>;
  };
  navigation?: {
    emit?: (event: { type: 'tabPress'; target: string; canPreventDefault: boolean }) => {
      defaultPrevented?: boolean;
    };
    navigate?: (name: string) => void;
  };
}

function FloatingGlassTabBar({ state, navigation }: CustomTabBarProps) {
  const insets = useSafeAreaInsets();
  const highContrast = useAccessibilityStore((s) => s.highContrast);
  const theme = useNeoTheme();
  const triggerManualSos = useAuthStore((s) => s.triggerManualSos);

  const routes = (state?.routes ?? [
    { key: 'index', name: 'index' },
    { key: 'monitoring', name: 'monitoring' },
    { key: 'help', name: 'help' },
    { key: 'settings', name: 'settings' },
  ]).filter((r) => Boolean(TAB_META[r.name]));

  const activeIndex = Math.min(state?.index ?? 0, Math.max(0, routes.length - 1));
  const leftRoutes = routes.slice(0, 2);
  const rightRoutes = routes.slice(2, 4);

  const handleTabPress = (route: { key: string; name: string }, isFocused: boolean) => {
    const meta = TAB_META[route.name];
    if (!meta) return;
    Haptics.selectionAsync();
    if (typeof navigation?.emit === 'function') {
      const event = navigation.emit({
        type: 'tabPress',
        target: route.key,
        canPreventDefault: true,
      });
      if (!isFocused && !event?.defaultPrevented) {
        if (typeof navigation?.navigate === 'function') {
          navigation.navigate(route.name);
        } else {
          router.navigate(meta.href);
        }
      }
    } else if (!isFocused) {
      router.navigate(meta.href);
    }
  };

  const handleCenterSos = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    const result = await triggerManualSos();
    if (result.usedOfflineSms) {
      Alert.alert('Oflaýn SOS we SMS', `${result.message ?? ''}\n\nSMS: ${result.smsText ?? ''}`);
    } else if (!result.ok && result.message) {
      Alert.alert('SOS duýduryşy', result.message);
    }
  };

  const renderTab = (route: { key: string; name: string }, idx: number) => {
    const meta = TAB_META[route.name];
    if (!meta) return null;
    const isFocused = activeIndex === idx;
    return (
      <AnimatedTabButton
        key={route.key}
        label={meta.label}
        isFocused={isFocused}
        accentColor={theme.accent}
        inactiveColor={theme.textMuted}
        icon={meta.renderIcon(isFocused, theme.accent, theme.textMuted)}
        onPress={() => handleTabPress(route, isFocused)}
      />
    );
  };

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.barOuter,
        {
          paddingBottom: Math.max(insets.bottom, 10),
          backgroundColor: theme.isDark ? 'rgba(13, 16, 23, 0.94)' : 'rgba(255, 255, 255, 0.94)',
          borderTopColor: highContrast ? theme.textPrimary : theme.glassBorder,
        },
      ]}
    >
      <BlurView
        intensity={Platform.OS === 'android' ? 28 : 48}
        tint={theme.isDark ? 'dark' : 'light'}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.barInner}>
        {leftRoutes.map((r, i) => renderTab(r, i))}

        {/* Elevated Center Floating Crimson SOS Circle */}
        <View style={styles.centerSlot}>
          <Pressable
            onPress={handleCenterSos}
            style={({ pressed }) => [
              Shadows.sosGlow,
              styles.sosCircleWrap,
              pressed && { transform: [{ scale: 0.91 }] },
            ]}
            accessibilityRole="button"
            accessibilityLabel="SOS Tiz kömek"
          >
            <LinearGradient
              colors={['#FF2A54', '#E51937', '#BE123C']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.sosCircle}
            >
              <SosBellIcon size={25} color="#FFFFFF" />
            </LinearGradient>
          </Pressable>
        </View>

        {rightRoutes.map((r, i) => renderTab(r, i + 2))}
      </View>
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <FloatingGlassTabBar {...(props as unknown as CustomTabBarProps)} />}
      screenOptions={{
        headerShown: false,
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Baş sahypa' }} />
      <Tabs.Screen name="monitoring" options={{ title: 'Gözegçilik' }} />
      <Tabs.Screen name="help" options={{ title: 'Kömek' }} />
      <Tabs.Screen name="settings" options={{ title: 'Sazlamalar' }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  barOuter: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderTopWidth: 1,
  },
  barInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingTop: 7,
    paddingHorizontal: 8,
    maxWidth: 480,
    width: '100%',
    alignSelf: 'center',
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
    minHeight: 50,
    gap: 3,
  },
  tabItemPressed: {
    transform: [{ scale: 0.93 }],
  },
  tabLabel: {
    fontSize: 11,
    letterSpacing: -0.1,
  },
  activeNeonDot: {
    width: 16,
    height: 3,
    borderRadius: 2,
    marginTop: 1,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.85,
    shadowRadius: 6,
  },
  centerSlot: {
    width: 68,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -24,
  },
  sosCircleWrap: {
    borderRadius: 30,
  },
  sosCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: 'rgba(255, 255, 255, 0.28)',
  },
});

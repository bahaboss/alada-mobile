import React, { useEffect, useState } from 'react';
import {
  AccessibilityInfo,
  Image,
  StyleSheet,
  Text,
  View,
  type ImageSourcePropType,
  type LayoutChangeEvent,
} from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { Radii } from '../theme/tokens';
import { useNeoTheme } from '../store/useThemeStore';
import { Ambulance3dVector } from './Ambulance3dVector';

interface AmbulanceRouteMapProps {
  etaLabel?: string;
  height?: number;
  progressPercent?: number;
  ambulanceImage?: ImageSourcePropType;
}

/**
 * Dynamically animated ALADA route map:
 * - Adapts to Dark Obsidian / Light mode
 * - Smoothly drives the animated 3D Ambulance along the glowing road path toward the pulsing patient pin
 */
export function AmbulanceRouteMap({
  etaLabel = '2 min',
  height = 148,
  progressPercent,
  ambulanceImage,
}: AmbulanceRouteMapProps) {
  const theme = useNeoTheme();
  const [mapWidth, setMapWidth] = useState(320);
  const travel = useSharedValue(0);

  useEffect(() => {
    if (typeof progressPercent === 'number') {
      travel.value = withTiming(Math.max(0, Math.min(1, progressPercent / 100)), {
        duration: 700,
        easing: Easing.out(Easing.cubic),
      });
      return;
    }

    let active = true;
    AccessibilityInfo.isReduceMotionEnabled().then((reduceMotion) => {
      if (!active || reduceMotion) return;
      travel.value = withRepeat(
        withTiming(1, { duration: 5200, easing: Easing.inOut(Easing.sin) }),
        -1,
        false,
      );
    });
    return () => {
      active = false;
    };
  }, [progressPercent, travel]);

  const ambMoveStyle = useAnimatedStyle(() => {
    const startX = 14;
    const endX = Math.max(startX + 40, mapWidth - 112);
    const x = startX + travel.value * (endX - startX);
    // Gentle arc along the road curve
    const y = -Math.sin(travel.value * Math.PI) * 18;
    return {
      transform: [{ translateX: x }, { translateY: y }],
    };
  });

  const handleLayout = (e: LayoutChangeEvent) => {
    if (e.nativeEvent.layout.width > 0) setMapWidth(e.nativeEvent.layout.width);
  };

  return (
    <View
      onLayout={handleLayout}
      style={[
        styles.mapFrame,
        {
          height,
          borderColor: theme.glassBorder,
        },
      ]}
    >
      <Svg width="100%" height="100%" viewBox="0 0 340 160" preserveAspectRatio="xMidYMid slice">
        <Defs>
          <LinearGradient id="mapBg" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0%" stopColor={theme.isDark ? '#111827' : '#E6F2FF'} />
            <Stop offset="55%" stopColor={theme.isDark ? '#162036' : '#D4EAFF'} />
            <Stop offset="100%" stopColor={theme.isDark ? '#0F172A' : '#EBF5FF'} />
          </LinearGradient>
          <LinearGradient id="routeNeon" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0%" stopColor="#00D4FF" />
            <Stop offset="100%" stopColor="#FF2A54" />
          </LinearGradient>
        </Defs>

        <Rect x="0" y="0" width="340" height="160" fill="url(#mapBg)" />

        {/* City avenues */}
        <Path
          d="M-10,36 L350,52 M-10,96 L350,82 M-10,132 L350,144 M68,-10 L52,170 M155,-10 L172,170 M255,-10 L242,170"
          stroke={theme.isDark ? '#334155' : '#FFFFFF'}
          strokeWidth={4}
          strokeOpacity={theme.isDark ? 0.55 : 0.78}
        />
        <Path
          d="M18,22 L110,148 M215,12 L310,135"
          stroke={theme.isDark ? '#334155' : '#FFFFFF'}
          strokeWidth={2.5}
          strokeOpacity={0.45}
        />

        {/* Neon Route glow + crisp active path */}
        <Path
          d="M46,118 C105,118 135,84 185,84 C220,84 245,104 286,98"
          fill="none"
          stroke="#00D4FF"
          strokeWidth={11}
          strokeOpacity={0.24}
          strokeLinecap="round"
        />
        <Path
          d="M46,118 C105,118 135,84 185,84 C220,84 245,104 286,98"
          fill="none"
          stroke="url(#routeNeon)"
          strokeWidth={4.2}
          strokeLinecap="round"
        />

        {/* Origin dot */}
        <Circle cx="46" cy="118" r="9" fill="#00D4FF" fillOpacity={0.22} />
        <Circle cx="46" cy="118" r="4.5" fill="#00D4FF" stroke="#FFFFFF" strokeWidth={2} />

        {/* Destination crimson patient pin */}
        <Circle cx="286" cy="98" r="14" fill="#FF2A54" fillOpacity={0.24} />
        <Circle cx="286" cy="98" r="6.5" fill="#FF2A54" stroke="#FFFFFF" strokeWidth={2.2} />
      </Svg>

      {/* Smoothly Moving 3D Animated Ambulance */}
      <Animated.View style={[styles.ambulanceMover, ambMoveStyle]}>
        {ambulanceImage ? (
          <Image source={ambulanceImage} style={styles.ambulanceSprite} resizeMode="contain" />
        ) : (
          <Ambulance3dVector width={76} height={50} driving />
        )}
      </Animated.View>

      {/* High-Contrast Floating ETA Pill */}
      <View
        style={[
          styles.etaPill,
          {
            backgroundColor: theme.isDark ? 'rgba(13, 16, 23, 0.92)' : 'rgba(255, 255, 255, 0.95)',
            borderColor: theme.isDark ? 'rgba(0, 212, 255, 0.45)' : 'rgba(0, 136, 255, 0.25)',
          },
        ]}
      >
        <Text style={[styles.etaText, { color: theme.isDark ? '#FFFFFF' : '#0B1F44' }]}>
          {etaLabel}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  mapFrame: {
    width: '100%',
    borderRadius: Radii.md,
    overflow: 'hidden',
    borderWidth: 1,
    position: 'relative',
  },
  ambulanceMover: {
    position: 'absolute',
    left: 0,
    bottom: 18,
  },
  ambulanceSprite: {
    width: 74,
    height: 48,
  },
  etaPill: {
    position: 'absolute',
    right: 12,
    top: 12,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: Radii.pill,
    borderWidth: 1,
  },
  etaText: {
    fontSize: 12,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
});

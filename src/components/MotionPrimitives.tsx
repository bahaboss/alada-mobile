import React, { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  StyleSheet,
  Text,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import Animated, {
  Easing,
  FadeInDown,
  FadeInUp,
  LinearTransition,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useNeoTheme } from '../store/useThemeStore';

interface MotionSectionProps {
  children: React.ReactNode;
  index?: number;
  style?: StyleProp<ViewStyle>;
  direction?: 'up' | 'down';
  enableLayout?: boolean;
}

/**
 * Motion.dev-inspired staggered spring entrance + smooth layout morphing.
 * Runs natively on UI thread via react-native-reanimated.
 */
export function MotionSection({
  children,
  index = 0,
  style,
  direction = 'down',
  enableLayout = true,
}: MotionSectionProps) {
  const delay = Math.min(index, 8) * 55;
  const entering =
    direction === 'up'
      ? FadeInUp.delay(delay).springify().damping(22).stiffness(240)
      : FadeInDown.delay(delay).springify().damping(22).stiffness(240);

  return (
    <Animated.View
      entering={entering}
      layout={enableLayout ? LinearTransition.springify().damping(24).stiffness(260) : undefined}
      style={style}
    >
      {children}
    </Animated.View>
  );
}

interface MotionNumberProps {
  value: number;
  suffix?: string;
  style?: StyleProp<TextStyle>;
}

/**
 * Motion.dev-inspired rolling numeric ticker for live vitals (BP, BPM, SpO2).
 * Smoothly interpolates integer values whenever telemetry updates.
 */
export function MotionNumber({ value, suffix = '', style }: MotionNumberProps) {
  const [display, setDisplay] = useState(value);
  const prevRef = useRef(value);

  useEffect(() => {
    const startVal = prevRef.current;
    const endVal = value;
    prevRef.current = endVal;
    if (startVal === endVal) return;

    const duration = 420;
    const startTime = Date.now();
    let frameId = 0;

    const tick = () => {
      const elapsed = Date.now() - startTime;
      const t = Math.min(1, elapsed / duration);
      // Cubic ease-out
      const eased = 1 - Math.pow(1 - t, 3);
      const current = Math.round(startVal + (endVal - startVal) * eased);
      setDisplay(current);
      if (t < 1) {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [value]);

  return (
    <Text style={style}>
      {display}
      {suffix}
    </Text>
  );
}

interface MotionScrollBarProps {
  progress: number; // 0..1
}

/**
 * Motion.dev-inspired hairline scroll-linked reading progress bar.
 */
export function MotionScrollBar({ progress }: MotionScrollBarProps) {
  const theme = useNeoTheme();
  const widthPct = useSharedValue(0);

  useEffect(() => {
    widthPct.value = withSpring(Math.max(0, Math.min(1, progress)), {
      damping: 26,
      stiffness: 280,
    });
  }, [progress, widthPct]);

  const barStyle = useAnimatedStyle(() => ({
    width: `${Math.round(widthPct.value * 100)}%`,
  }));

  return (
    <View style={styles.scrollTrack} pointerEvents="none">
      <Animated.View
        style={[
          styles.scrollFill,
          { backgroundColor: theme.accent },
          barStyle,
        ]}
      />
    </View>
  );
}

/** Helper to compute normalized 0..1 scroll progress from ScrollView onScroll event. */
export function computeScrollProgress(e: NativeSyntheticEvent<NativeScrollEvent>): number {
  const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;
  const maxScroll = Math.max(1, contentSize.height - layoutMeasurement.height);
  return Math.max(0, Math.min(1, contentOffset.y / maxScroll));
}

interface MotionPulseHaloProps {
  color?: string;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

/**
 * Calm breathing ambient halo ring for high-priority interactive actions (SOS).
 */
export function MotionPulseHalo({
  color = 'rgba(229, 25, 55, 0.28)',
  children,
  style,
}: MotionPulseHaloProps) {
  const scale = useSharedValue(1);
  const opacity = useSharedValue(0.55);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled().then((reduceMotion) => {
      if (!active || reduceMotion) return;
      scale.value = withRepeat(
        withSequence(
          withTiming(1.045, { duration: 1100, easing: Easing.inOut(Easing.sin) }),
          withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.sin) }),
        ),
        -1,
        true,
      );
      opacity.value = withRepeat(
        withSequence(
          withTiming(0.85, { duration: 1100 }),
          withTiming(0.25, { duration: 1100 }),
        ),
        -1,
        true,
      );
    });
    return () => {
      active = false;
    };
  }, [scale, opacity]);

  const haloStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  return (
    <View style={[styles.haloWrap, style]}>
      <Animated.View
        pointerEvents="none"
        style={[styles.haloRing, { backgroundColor: color }, haloStyle]}
      />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  scrollTrack: {
    height: 2.5,
    width: '100%',
    backgroundColor: 'transparent',
    overflow: 'hidden',
  },
  scrollFill: {
    height: '100%',
    borderRadius: 2,
  },
  haloWrap: {
    position: 'relative',
  },
  haloRing: {
    position: 'absolute',
    top: -4,
    left: -4,
    right: -4,
    bottom: -4,
    borderRadius: 999,
  },
});

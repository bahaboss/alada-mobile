import React, { useEffect } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient, Path, RadialGradient, Stop } from 'react-native-svg';
import { Colors, Shadows } from '../theme/tokens';

interface SosOrbButtonProps {
  onPress: () => void;
  label?: string;
  subLabel?: string;
  isActive?: boolean;
}

/**
 * Glossy 3D crimson-red SOS Orb Button matching the ALADA iPhone hero mockup:
 * Concentric glowing glass rings, 3D specular sphere highlight, crisp white bell + bold "SOS",
 * Reanimated breathing halo, and spring + haptic press feedback.
 */
export function SosOrbButton({
  onPress,
  label = 'SOS',
  subLabel = 'Ýardam çagyrmak ›',
  isActive = false,
}: SosOrbButtonProps) {
  const haloScale = useSharedValue(1);
  const pressScale = useSharedValue(1);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled().then((reduceMotion) => {
      if (!active || reduceMotion) return;
      haloScale.value = withRepeat(
        withSequence(
          withTiming(1.09, { duration: 1100, easing: Easing.inOut(Easing.sin) }),
          withTiming(0.98, { duration: 1100, easing: Easing.inOut(Easing.sin) }),
        ),
        -1,
        true,
      );
    });
    return () => {
      active = false;
    };
  }, [haloScale]);

  const haloAnim = useAnimatedStyle(() => ({
    transform: [{ scale: haloScale.value }],
  }));

  const pressAnim = useAnimatedStyle(() => ({
    transform: [{ scale: pressScale.value }],
  }));

  return (
    <View style={styles.wrap}>
      <Pressable
        onPressIn={() => {
          pressScale.value = withSpring(0.93, { damping: 14, stiffness: 260 });
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
        }}
        onPressOut={() => {
          pressScale.value = withSpring(1, { damping: 14, stiffness: 260 });
        }}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel="Gyssagly SOS kömegini çagyrmak"
      >
        <View style={styles.orbStage}>
          {/* Animated outer glass halo rings */}
          <Animated.View style={[styles.haloRingOuter, haloAnim]} />
          <View style={styles.haloRingMid} />

          {/* 3D Glossy Crimson Sphere */}
          <Animated.View style={[styles.sphereWrap, Shadows.sosGlow, pressAnim]}>
            <Svg width={154} height={154} viewBox="0 0 154 154">
              <Defs>
                <RadialGradient id="sosSphere" cx="38%" cy="28%" r="72%">
                  <Stop offset="0%" stopColor="#FF5A73" />
                  <Stop offset="42%" stopColor="#E51937" />
                  <Stop offset="88%" stopColor="#B80D27" />
                  <Stop offset="100%" stopColor="#8F081D" />
                </RadialGradient>
                <LinearGradient id="topGloss" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.62" />
                  <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
                </LinearGradient>
              </Defs>

              {/* Outer crisp white glass rim */}
              <Circle cx="77" cy="77" r="74" fill="rgba(255,255,255,0.45)" />
              {/* Main 3D crimson sphere */}
              <Circle cx="77" cy="77" r="68" fill="url(#sosSphere)" stroke="#FFFFFF" strokeWidth={2.5} />
              {/* Specular top glass highlight */}
              <Path
                d="M36,48 C46,24 108,24 118,48 C100,62 54,62 36,48 Z"
                fill="url(#topGloss)"
              />
              {/* Crisp White Emergency Bell */}
              <Path
                d="M90 54A13 13 0 1 0 64 54C64 63.5 60 67.5 60 67.5H94C94 67.5 90 63.5 90 54Z"
                fill="#FFFFFF"
              />
              <Path
                d="M73 71C74 73 75.3 74 77 74C78.7 74 80 73 81 71"
                stroke="#FFFFFF"
                strokeWidth={2.8}
                strokeLinecap="round"
              />
            </Svg>

            <View style={styles.sosTextOverlay}>
              <Text style={styles.sosLabel}>{label}</Text>
            </View>
          </Animated.View>
        </View>
      </Pressable>

      <Pressable onPress={onPress} style={styles.subLabelBtn}>
        <Text style={[styles.subLabelText, isActive && styles.subLabelActive]}>{subLabel}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
  },
  orbStage: {
    width: 210,
    height: 210,
    alignItems: 'center',
    justifyContent: 'center',
  },
  haloRingOuter: {
    position: 'absolute',
    width: 204,
    height: 204,
    borderRadius: 102,
    backgroundColor: 'rgba(255, 255, 255, 0.28)',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.55)',
  },
  haloRingMid: {
    position: 'absolute',
    width: 178,
    height: 178,
    borderRadius: 89,
    backgroundColor: 'rgba(229, 25, 55, 0.14)',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.72)',
  },
  sphereWrap: {
    width: 154,
    height: 154,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sosTextOverlay: {
    position: 'absolute',
    bottom: 28,
    alignItems: 'center',
  },
  sosLabel: {
    color: '#FFFFFF',
    fontSize: 34,
    fontWeight: '900',
    letterSpacing: 1.8,
  },
  subLabelBtn: {
    marginTop: 6,
    paddingHorizontal: 14,
    paddingVertical: 4,
  },
  subLabelText: {
    color: Colors.navy,
    fontSize: 16,
    fontWeight: '700',
  },
  subLabelActive: {
    color: Colors.sosRed,
  },
});

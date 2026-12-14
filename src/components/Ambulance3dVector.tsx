import React, { useEffect } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

interface Ambulance3dVectorProps {
  width?: number;
  height?: number;
  driving?: boolean;
}

/**
 * Dynamically animated 3D ALADA Ambulance:
 * - Alternating flashing Red (#FF2A54) & Electric Blue (#00D4FF) roof siren beacons
 * - Subtle road suspension bounce
 * - Trailing speed wind streaks when driving
 */
export function Ambulance3dVector({
  width = 88,
  height = 56,
  driving = true,
}: Ambulance3dVectorProps) {
  const bounce = useSharedValue(0);
  const siren = useSharedValue(0);
  const streak = useSharedValue(0);

  useEffect(() => {
    if (!driving) return;
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled().then((reduceMotion) => {
      if (!active || reduceMotion) return;
      bounce.value = withRepeat(
        withSequence(
          withTiming(-2.4, { duration: 220, easing: Easing.inOut(Easing.sin) }),
          withTiming(0.6, { duration: 220, easing: Easing.inOut(Easing.sin) }),
        ),
        -1,
        true,
      );
      siren.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 280 }),
          withTiming(0, { duration: 280 }),
        ),
        -1,
        false,
      );
      streak.value = withRepeat(
        withTiming(1, { duration: 600, easing: Easing.linear }),
        -1,
        false,
      );
    });
    return () => {
      active = false;
    };
  }, [driving, bounce, siren, streak]);

  const bodyStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: bounce.value }],
  }));

  const redBeaconStyle = useAnimatedStyle(() => ({
    opacity: 0.2 + siren.value * 0.8,
    transform: [{ scale: 0.85 + siren.value * 0.45 }],
  }));

  const blueBeaconStyle = useAnimatedStyle(() => ({
    opacity: 1 - siren.value * 0.8,
    transform: [{ scale: 1.3 - siren.value * 0.45 }],
  }));

  const streakStyle = useAnimatedStyle(() => ({
    opacity: 0.8 - streak.value * 0.7,
    transform: [{ translateX: -streak.value * 14 }],
  }));

  return (
    <View style={[styles.wrap, { width, height }]}>
      {/* Animated speed wind streaks trailing left */}
      {driving && (
        <Animated.View pointerEvents="none" style={[styles.streaks, streakStyle]}>
          <View style={[styles.streakLine, { width: 12 }]} />
          <View style={[styles.streakLine, { width: 18, marginLeft: 3 }]} />
          <View style={[styles.streakLine, { width: 9 }]} />
        </Animated.View>
      )}

      {/* Animated ambulance body + flashing roof sirens */}
      <Animated.View style={[styles.bodyWrap, bodyStyle]}>
        {/* Alternating Red & Blue glowing siren halos */}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.sirenHalo,
            {
              left: width * 0.34,
              top: height * 0.04,
              backgroundColor: '#FF2A54',
            },
            redBeaconStyle,
          ]}
        />
        <Animated.View
          pointerEvents="none"
          style={[
            styles.sirenHalo,
            {
              left: width * 0.44,
              top: height * 0.04,
              backgroundColor: '#00D4FF',
            },
            blueBeaconStyle,
          ]}
        />

        <Svg width={width} height={height} viewBox="0 0 120 76" fill="none">
          <Defs>
            <LinearGradient id="vanBody" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor="#FFFFFF" />
              <Stop offset="100%" stopColor="#DCE7F5" />
            </LinearGradient>
            <LinearGradient id="windshield" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0%" stopColor="#1E3A5F" />
              <Stop offset="100%" stopColor="#3B82F6" />
            </LinearGradient>
          </Defs>

          {/* Soft ground shadow */}
          <Path d="M14,66 C34,71 86,71 106,66 C94,63 26,63 14,66 Z" fill="#0B1F44" opacity={0.22} />

          {/* Dual Red/Blue roof siren lightbar */}
          <Rect x="42" y="10" width="11" height="6" rx="2.5" fill="#FF2A54" />
          <Rect x="53" y="10" width="11" height="6" rx="2.5" fill="#00D4FF" />

          {/* Main ambulance cabin */}
          <Path
            d="M16,22 C16,18 19,15 23,15 H76 C80,15 84,18 87,22 L102,34 C106,37 108,41 108,46 V55 C108,58 105,60 102,60 H18 C15,60 14,58 14,55 V22 Z"
            fill="url(#vanBody)"
            stroke="#B8CBE3"
            strokeWidth={1.5}
          />

          {/* Crimson emergency stripe */}
          <Rect x="15" y="42" width="92" height="6.5" rx="2" fill="#E51937" />

          {/* Windshield */}
          <Path d="M77,20 L95,34 H77 Z" fill="url(#windshield)" />
          <Rect x="62" y="20" width="12" height="14" rx="2" fill="url(#windshield)" opacity={0.85} />

          {/* Red medical cross on side */}
          <Rect x="34" y="22" width="6" height="16" rx="1.5" fill="#E51937" />
          <Rect x="29" y="27" width="16" height="6" rx="1.5" fill="#E51937" />

          {/* Headlight beam */}
          <Rect x="102" y="45" width="5" height="6" rx="2" fill="#FDE047" />

          {/* Wheels */}
          <Circle cx="34" cy="60" r="9" fill="#0B1F44" />
          <Circle cx="34" cy="60" r="4.2" fill="#E2E8F0" />
          <Circle cx="88" cy="60" r="9" fill="#0B1F44" />
          <Circle cx="88" cy="60" r="4.2" fill="#E2E8F0" />
        </Svg>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },
  bodyWrap: {
    position: 'relative',
  },
  sirenHalo: {
    position: 'absolute',
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  streaks: {
    position: 'absolute',
    left: -10,
    top: '38%',
    gap: 4,
  },
  streakLine: {
    height: 2,
    borderRadius: 2,
    backgroundColor: '#00D4FF',
  },
});

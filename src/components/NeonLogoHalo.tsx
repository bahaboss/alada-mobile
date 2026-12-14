import React, { useEffect, useRef } from 'react';
import {
  AccessibilityInfo,
  Image,
  PanResponder,
  Platform,
  StyleSheet,
  View,
} from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';

interface NeonLogoHaloProps {
  size?: number;
}

/**
 * 3D Interactive Neon Halo around the ALADA Logo:
 * - Rotating multi-stop luminous ring (#FF2A54 -> #8B5CF6 -> #00D4FF)
 * - Counter-rotating inner specular rim
 * - True 3D perspective tilt (rotateX / rotateY) tracking Web mouse cursor & Mobile touch drag
 */
export function NeonLogoHalo({ size = 72 }: NeonLogoHaloProps) {
  const spin = useSharedValue(0);
  const rotX = useSharedValue(0);
  const rotY = useSharedValue(0);
  const scale = useSharedValue(1);

  const outerSize = Math.round(size * 1.32);
  const half = outerSize / 2;

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled().then((reduceMotion) => {
      if (!active || reduceMotion) return;
      spin.value = withRepeat(
        withTiming(360, { duration: 4800, easing: Easing.linear }),
        -1,
        false,
      );
    });
    return () => {
      active = false;
    };
  }, [spin]);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 4 || Math.abs(g.dy) > 4,
      onPanResponderMove: (_, g) => {
        rotY.value = Math.max(-18, Math.min(18, g.dx * 0.28));
        rotX.value = Math.max(-18, Math.min(18, -g.dy * 0.28));
        scale.value = withSpring(1.06, { damping: 18, stiffness: 260 });
      },
      onPanResponderRelease: () => {
        rotX.value = withSpring(0, { damping: 16, stiffness: 220 });
        rotY.value = withSpring(0, { damping: 16, stiffness: 220 });
        scale.value = withSpring(1, { damping: 16, stiffness: 220 });
      },
      onPanResponderTerminate: () => {
        rotX.value = withSpring(0, { damping: 16, stiffness: 220 });
        rotY.value = withSpring(0, { damping: 16, stiffness: 220 });
        scale.value = withSpring(1, { damping: 16, stiffness: 220 });
      },
    }),
  ).current;

  const tilt3dStyle = useAnimatedStyle(() => ({
    transform: [
      { perspective: 700 },
      { rotateX: `${rotX.value}deg` },
      { rotateY: `${rotY.value}deg` },
      { scale: scale.value },
    ],
  }));

  const outerRingStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${spin.value}deg` }],
  }));

  const innerRingStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${-spin.value * 0.65}deg` }],
  }));

  // Web pointer cursor tracking props (safe no-op on native)
  const webPointerProps =
    Platform.OS === 'web'
      ? {
          onMouseMove: (e: { nativeEvent?: { offsetX?: number; offsetY?: number } }) => {
            const ox = e?.nativeEvent?.offsetX ?? half;
            const oy = e?.nativeEvent?.offsetY ?? half;
            const nx = (ox - half) / half;
            const ny = (oy - half) / half;
            rotY.value = withSpring(nx * 18, { damping: 18, stiffness: 260 });
            rotX.value = withSpring(-ny * 18, { damping: 18, stiffness: 260 });
            scale.value = withSpring(1.06, { damping: 18, stiffness: 260 });
          },
          onMouseLeave: () => {
            rotX.value = withSpring(0, { damping: 16, stiffness: 200 });
            rotY.value = withSpring(0, { damping: 16, stiffness: 200 });
            scale.value = withSpring(1, { damping: 16, stiffness: 200 });
          },
        }
      : {};

  return (
    <View
      {...panResponder.panHandlers}
      {...(webPointerProps as Record<string, unknown>)}
      style={[styles.wrap, { width: outerSize, height: outerSize }]}
    >
      <Animated.View style={[styles.wrap, { width: outerSize, height: outerSize }, tilt3dStyle]}>
        {/* Outer rotating 3-stop neon ring (#FF2A54 -> #8B5CF6 -> #00D4FF) */}
        <Animated.View style={[StyleSheet.absoluteFill, outerRingStyle]}>
          <Svg width={outerSize} height={outerSize} viewBox="0 0 100 100">
            <Defs>
              <LinearGradient id="neonSweepOuter" x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0%" stopColor="#FF2A54" />
                <Stop offset="50%" stopColor="#8B5CF6" />
                <Stop offset="100%" stopColor="#00D4FF" />
              </LinearGradient>
            </Defs>
            <Circle
              cx="50"
              cy="50"
              r="46"
              stroke="url(#neonSweepOuter)"
              strokeWidth="3.2"
              strokeDasharray="165 65"
              strokeLinecap="round"
              fill="none"
            />
          </Svg>
        </Animated.View>

        {/* Counter-rotating fine glass specular inner ring */}
        <Animated.View style={[StyleSheet.absoluteFill, innerRingStyle]}>
          <Svg width={outerSize} height={outerSize} viewBox="0 0 100 100">
            <Defs>
              <LinearGradient id="neonSweepInner" x1="1" y1="0" x2="0" y2="1">
                <Stop offset="0%" stopColor="#00D4FF" stopOpacity="0.85" />
                <Stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.5" />
                <Stop offset="100%" stopColor="#FF2A54" stopOpacity="0.85" />
              </LinearGradient>
            </Defs>
            <Circle
              cx="50"
              cy="50"
              r="41"
              stroke="url(#neonSweepInner)"
              strokeWidth="1.5"
              strokeDasharray="90 50"
              strokeLinecap="round"
              fill="none"
            />
          </Svg>
        </Animated.View>

        <Image
          source={require('../../assets/images/alada-logo.png')}
          style={{ width: size, height: size }}
          resizeMode="contain"
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
});

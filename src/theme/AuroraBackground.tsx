import React, { useEffect } from 'react';
import { AccessibilityInfo, StyleSheet, View, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, Path, RadialGradient, Stop } from 'react-native-svg';
import { useNeoTheme } from '../store/useThemeStore';

interface AuroraBackgroundProps {
  children: React.ReactNode;
  style?: ViewStyle;
}

/**
 * Adaptive Auto Light/Dark Neo-Glass canvas with calm breathing silk aurora waves.
 */
export function AuroraBackground({ children, style }: AuroraBackgroundProps) {
  const theme = useNeoTheme();
  const drift = useSharedValue(0);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled().then((reduceMotion) => {
      if (!active || reduceMotion) return;
      drift.value = withRepeat(
        withTiming(1, { duration: 7500, easing: Easing.inOut(Easing.sin) }),
        -1,
        true,
      );
    });
    return () => {
      active = false;
    };
  }, [drift]);

  const waveStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: (drift.value - 0.5) * 14 },
      { translateY: (drift.value - 0.5) * -10 },
      { scale: 1 + drift.value * 0.03 },
    ],
  }));

  return (
    <View style={[styles.root, { backgroundColor: theme.canvasTop }, style]}>
      <LinearGradient
        colors={[theme.canvasTop, theme.canvasMid, theme.canvasBottom]}
        locations={[0, 0.52, 1]}
        style={StyleSheet.absoluteFill}
      />

      {/* Ambient silk aurora waves */}
      <Animated.View pointerEvents="none" style={[styles.auroraLayer, waveStyle]}>
        <Svg width="100%" height="100%" viewBox="0 0 420 420" preserveAspectRatio="xMaxYMax slice">
          <Defs>
            <RadialGradient id="blueSilk" cx="72%" cy="68%" r="58%">
              <Stop offset="0%" stopColor={theme.isDark ? '#38BDF8' : '#0088FF'} stopOpacity={theme.isDark ? '0.26' : '0.38'} />
              <Stop offset="48%" stopColor="#004AAD" stopOpacity={theme.isDark ? '0.16' : '0.18'} />
              <Stop offset="100%" stopColor="#0088FF" stopOpacity="0" />
            </RadialGradient>
            <RadialGradient id="redSilk" cx="76%" cy="84%" r="48%">
              <Stop offset="0%" stopColor="#E51937" stopOpacity={theme.isDark ? '0.28' : '0.44'} />
              <Stop offset="52%" stopColor="#FF4D6D" stopOpacity={theme.isDark ? '0.12' : '0.16'} />
              <Stop offset="100%" stopColor="#E51937" stopOpacity="0" />
            </RadialGradient>
          </Defs>

          <Path
            d="M-30,360 C70,290 155,215 265,175 C330,152 385,115 445,70 L445,440 L-30,440 Z"
            fill="url(#blueSilk)"
          />
          <Path
            d="M40,440 C130,340 215,270 315,245 C375,230 415,200 450,165 L450,440 Z"
            fill="url(#redSilk)"
          />
        </Svg>
      </Animated.View>

      <View style={styles.content}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  auroraLayer: {
    position: 'absolute',
    right: -24,
    bottom: -18,
    width: '115%',
    height: '58%',
  },
  content: {
    flex: 1,
  },
});

import React, { useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

interface LiveEcgWaveProps {
  bpm?: number;
  color?: string;
  height?: number;
}

/**
 * Smoothly scrolling live SVG ECG heartbeat trace whose cadence scales with BPM.
 */
export function LiveEcgWave({ bpm = 78, color = '#E51937', height = 34 }: LiveEcgWaveProps) {
  const shift = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let active = true;
    let loop: Animated.CompositeAnimation | null = null;
    const cycleMs = Math.max(900, Math.min(2400, Math.round((60 / Math.max(45, bpm)) * 1800)));

    AccessibilityInfo.isReduceMotionEnabled().then((reduceMotion) => {
      if (!active || reduceMotion) return;
      shift.setValue(0);
      loop = Animated.loop(
        Animated.timing(shift, {
          toValue: -120,
          duration: cycleMs,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
      );
      loop.start();
    });

    return () => {
      active = false;
      loop?.stop();
    };
  }, [bpm, shift]);

  const beatPath =
    'M0 18 H22 L28 14 L34 18 H44 L49 4 L55 30 L61 10 L66 18 H84 L90 13 L96 18 H120 ' +
    'H142 L148 14 L154 18 H164 L169 4 L175 30 L181 10 L186 18 H204 L210 13 L216 18 H240 ' +
    'H262 L268 14 L274 18 H284 L289 4 L295 30 L301 10 L306 18 H324 L330 13 L336 18 H360';

  return (
    <View style={[styles.wrap, { height }]}>
      <Animated.View style={[styles.strip, { transform: [{ translateX: shift }] }]}>
        <Svg width={360} height={height} viewBox="0 0 360 34" fill="none">
          <Path
            d={beatPath}
            stroke={color}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
    overflow: 'hidden',
    justifyContent: 'center',
  },
  strip: {
    width: 360,
  },
});

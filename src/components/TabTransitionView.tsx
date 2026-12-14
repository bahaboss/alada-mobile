import React, { useCallback } from 'react';
import { StyleSheet } from 'react-native';
import { useFocusEffect } from 'expo-router';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

interface TabTransitionViewProps {
  children: React.ReactNode;
}

/**
 * Creative 3D-depth spring transition when switching between tabs:
 * Entering tab smoothly lifts up (14 -> 0), scales in (0.965 -> 1.0), and fades in.
 */
export function TabTransitionView({ children }: TabTransitionViewProps) {
  const progress = useSharedValue(1);

  useFocusEffect(
    useCallback(() => {
      progress.value = 0;
      progress.value = withSpring(1, {
        damping: 20,
        stiffness: 240,
        mass: 0.9,
      });
      return () => {
        progress.value = withTiming(0.85, { duration: 120 });
      };
    }, [progress]),
  );

  const animStyle = useAnimatedStyle(() => ({
    opacity: 0.25 + progress.value * 0.75,
    transform: [
      { translateY: (1 - progress.value) * 14 },
      { scale: 0.965 + progress.value * 0.035 },
    ],
  }));

  return <Animated.View style={[styles.root, animStyle]}>{children}</Animated.View>;
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});

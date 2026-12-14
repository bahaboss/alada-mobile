import React, { useRef, useState } from 'react';
import {
  PanResponder,
  Platform,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

interface Interactive3dCardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  maxTilt?: number;
}

/**
 * 3D perspective tilt container tracking Web mouse cursor & Mobile finger drag,
 * settling back cleanly with a critically damped spring.
 */
export function Interactive3dCard({
  children,
  style,
  maxTilt = 10,
}: Interactive3dCardProps) {
  const [box, setBox] = useState({ w: 300, h: 240 });
  const rotX = useSharedValue(0);
  const rotY = useSharedValue(0);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 6 || Math.abs(g.dy) > 6,
      onPanResponderMove: (_, g) => {
        rotY.value = Math.max(-maxTilt, Math.min(maxTilt, g.dx * 0.12));
        rotX.value = Math.max(-maxTilt, Math.min(maxTilt, -g.dy * 0.12));
      },
      onPanResponderRelease: () => {
        rotX.value = withSpring(0, { damping: 18, stiffness: 220 });
        rotY.value = withSpring(0, { damping: 18, stiffness: 220 });
      },
      onPanResponderTerminate: () => {
        rotX.value = withSpring(0, { damping: 18, stiffness: 220 });
        rotY.value = withSpring(0, { damping: 18, stiffness: 220 });
      },
    }),
  ).current;

  const animStyle = useAnimatedStyle(() => ({
    transform: [
      { perspective: 900 },
      { rotateX: `${rotX.value}deg` },
      { rotateY: `${rotY.value}deg` },
    ],
  }));

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (width > 0 && height > 0) setBox({ w: width, h: height });
  };

  const webPointerProps =
    Platform.OS === 'web'
      ? {
          onMouseMove: (e: { nativeEvent?: { offsetX?: number; offsetY?: number } }) => {
            const ox = e?.nativeEvent?.offsetX ?? box.w / 2;
            const oy = e?.nativeEvent?.offsetY ?? box.h / 2;
            const nx = (ox - box.w / 2) / (box.w / 2);
            const ny = (oy - box.h / 2) / (box.h / 2);
            rotY.value = withSpring(nx * maxTilt, { damping: 20, stiffness: 240 });
            rotX.value = withSpring(-ny * maxTilt, { damping: 20, stiffness: 240 });
          },
          onMouseLeave: () => {
            rotX.value = withSpring(0, { damping: 18, stiffness: 200 });
            rotY.value = withSpring(0, { damping: 18, stiffness: 200 });
          },
        }
      : {};

  return (
    <View
      onLayout={onLayout}
      {...panResponder.panHandlers}
      {...(webPointerProps as Record<string, unknown>)}
      style={style}
    >
      <Animated.View style={animStyle}>{children}</Animated.View>
    </View>
  );
}

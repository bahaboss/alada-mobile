import React, { useRef } from 'react';
import {
  Animated,
  Pressable,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import * as Haptics from 'expo-haptics';

interface ApplePressableProps extends Omit<PressableProps, 'style'> {
  style?: StyleProp<ViewStyle>;
  containerStyle?: StyleProp<ViewStyle>;
  scaleTo?: number;
  haptic?: 'none' | 'selection' | 'light' | 'medium' | 'heavy';
  children: React.ReactNode;
}

/**
 * Apple HIG tactile pressable: responds immediately on pointer-down (scale 0.97)
 * and settles with a critically damped spring (no overshoot).
 */
export function ApplePressable({
  style,
  containerStyle,
  scaleTo = 0.97,
  haptic = 'selection',
  onPressIn,
  onPressOut,
  onPress,
  disabled,
  children,
  ...rest
}: ApplePressableProps) {
  const scale = useRef(new Animated.Value(1)).current;

  const handlePressIn: PressableProps['onPressIn'] = (e) => {
    Animated.timing(scale, {
      toValue: scaleTo,
      duration: 90,
      useNativeDriver: true,
    }).start();
    onPressIn?.(e);
  };

  const handlePressOut: PressableProps['onPressOut'] = (e) => {
    Animated.spring(scale, {
      toValue: 1,
      stiffness: 420,
      damping: 34,
      mass: 1,
      useNativeDriver: true,
    }).start();
    onPressOut?.(e);
  };

  const handlePress: PressableProps['onPress'] = (e) => {
    if (haptic === 'selection') Haptics.selectionAsync();
    else if (haptic === 'light') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    else if (haptic === 'medium') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    else if (haptic === 'heavy') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    onPress?.(e);
  };

  return (
    <Animated.View style={[containerStyle, { transform: [{ scale }] }]}>
      <Pressable
        disabled={disabled}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        onPress={handlePress}
        style={style}
        {...rest}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
}

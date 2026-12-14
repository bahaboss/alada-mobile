import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Radii } from '../theme/tokens';
import { useNeoTheme } from '../store/useThemeStore';

export interface NeoSegmentOption<T extends string> {
  key: T;
  label: string;
}

interface NeoSegmentedControlProps<T extends string> {
  options: readonly NeoSegmentOption<T>[];
  value: T;
  onChange: (next: T) => void;
}

/**
 * Dynamic Neo-Glass segmented control with a spring-sliding active pill indicator.
 */
export function NeoSegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: NeoSegmentedControlProps<T>) {
  const theme = useNeoTheme();
  const [trackWidth, setTrackWidth] = useState(0);
  const translateX = useRef(new Animated.Value(0)).current;

  const activeIndex = Math.max(
    0,
    options.findIndex((o) => o.key === value),
  );
  const segWidth = trackWidth > 0 ? (trackWidth - 8) / options.length : 0;

  useEffect(() => {
    if (segWidth <= 0) return;
    Animated.spring(translateX, {
      toValue: activeIndex * segWidth,
      stiffness: 380,
      damping: 32,
      mass: 1,
      useNativeDriver: true,
    }).start();
  }, [activeIndex, segWidth, translateX]);

  const handleLayout = (e: LayoutChangeEvent) => {
    setTrackWidth(e.nativeEvent.layout.width);
  };

  return (
    <View
      onLayout={handleLayout}
      style={[
        styles.track,
        {
          backgroundColor: theme.pillTrack,
          borderColor: theme.glassBorder,
        },
      ]}
    >
      {segWidth > 0 && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.thumb,
            {
              width: segWidth,
              backgroundColor: theme.pillThumb,
              shadowColor: theme.neoShadow,
              transform: [{ translateX }],
            },
          ]}
        />
      )}
      {options.map((opt) => {
        const active = opt.key === value;
        return (
          <Pressable
            key={opt.key}
            onPress={() => {
              if (!active) {
                Haptics.selectionAsync();
                onChange(opt.key);
              }
            }}
            style={styles.btn}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
          >
            <Text
              numberOfLines={1}
              style={[
                styles.label,
                {
                  color: active ? (theme.isDark ? '#FFFFFF' : theme.accent) : theme.textMuted,
                  fontWeight: active ? '800' : '600',
                },
              ]}
            >
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: Radii.pill,
    padding: 4,
    borderWidth: 1,
    position: 'relative',
  },
  thumb: {
    position: 'absolute',
    left: 4,
    top: 4,
    bottom: 4,
    borderRadius: Radii.pill,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.16,
    shadowRadius: 8,
    elevation: 3,
  },
  btn: {
    flex: 1,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    zIndex: 1,
  },
  label: {
    fontSize: 13,
    letterSpacing: -0.1,
  },
});

import React from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';
import { Colors } from './tokens';
import { useAccessibilityStore } from '../store/useAccessibilityStore';
import { useNeoTheme } from '../store/useThemeStore';

interface GlassCardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  intensity?: number;
  variant?: 'default' | 'strong' | 'subtle' | 'danger';
  radius?: number;
  compact?: boolean;
}

/**
 * Tactile Neo-Glassmorphism container:
 * Dual-depth soft neomorphic outer shadow + crisp inner highlight rim +
 * frosted BlurView, dynamically adapting to Auto Light / Dark theme
 * and Auto-Accessibility high-contrast mode.
 */
export function GlassCard({
  children,
  style,
  contentStyle,
  intensity = 38,
  variant = 'default',
  radius = 22,
  compact = false,
}: GlassCardProps) {
  const highContrast = useAccessibilityStore((s) => s.highContrast);
  const theme = useNeoTheme();

  const backgroundColor =
    variant === 'strong'
      ? theme.glassFillStrong
      : variant === 'subtle'
        ? theme.glassFillSubtle
        : variant === 'danger'
          ? theme.glassDanger
          : theme.glassFill;

  const borderColor = highContrast
    ? variant === 'danger'
      ? Colors.sosRed
      : theme.textPrimary
    : variant === 'danger'
      ? 'rgba(229, 25, 55, 0.36)'
      : theme.glassBorder;

  return (
    <View
      style={[
        styles.neoShadowOuter,
        {
          borderRadius: radius,
          shadowColor: theme.neoShadow,
          shadowOpacity: theme.isDark ? 0.55 : 0.42,
        },
        style,
      ]}
    >
      <View
        style={[
          styles.neoHighlightWrap,
          {
            borderRadius: radius,
            shadowColor: theme.neoHighlight,
            shadowOpacity: theme.isDark ? 0.14 : 0.85,
          },
        ]}
      >
        <View
          style={[
            styles.clipWrap,
            {
              borderRadius: radius,
              borderColor,
              borderWidth: highContrast ? 2 : 1.25,
            },
          ]}
        >
          <BlurView
            intensity={Platform.OS === 'android' ? Math.min(intensity, 28) : intensity}
            tint={theme.isDark ? 'dark' : 'light'}
            style={StyleSheet.absoluteFill}
          />
          <View
            style={[
              styles.tintLayer,
              compact && styles.tintCompact,
              { backgroundColor },
              contentStyle,
            ]}
          >
            {children}
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  neoShadowOuter: {
    backgroundColor: 'transparent',
    shadowOffset: { width: 6, height: 10 },
    shadowRadius: 20,
    elevation: 6,
  },
  neoHighlightWrap: {
    backgroundColor: 'transparent',
    shadowOffset: { width: -4, height: -4 },
    shadowRadius: 12,
  },
  clipWrap: {
    overflow: 'hidden',
  },
  tintLayer: {
    padding: 16,
  },
  tintCompact: {
    padding: 12,
  },
});

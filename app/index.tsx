import React, { useEffect, useState } from 'react';
import { AccessibilityInfo, Image, Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AuroraBackground } from '../src/theme/AuroraBackground';
import { ServerConfigModal } from '../src/components/ServerConfigModal';
import { useAuthStore } from '../src/store/useAuthStore';

export default function SplashScreen() {
  const bootstrap = useAuthStore((s) => s.bootstrap);
  const [serverModalOpen, setServerModalOpen] = useState(false);

  const pulse = useSharedValue(1);
  const glowOpacity = useSharedValue(0.32);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled().then((reduceMotion) => {
      if (!active || reduceMotion) return;
      pulse.value = withRepeat(
        withSequence(
          withTiming(1.05, { duration: 900, easing: Easing.inOut(Easing.sin) }),
          withTiming(0.98, { duration: 900, easing: Easing.inOut(Easing.sin) }),
        ),
        -1,
        true,
      );
      glowOpacity.value = withRepeat(
        withSequence(
          withTiming(0.55, { duration: 900 }),
          withTiming(0.22, { duration: 900 }),
        ),
        -1,
        true,
      );
    });
    return () => {
      active = false;
    };
  }, [pulse, glowOpacity]);

  useEffect(() => {
    let cancelled = false;

    const runBootstrap = async () => {
      const started = Date.now();
      const result = await bootstrap();
      if (cancelled) return;

      const elapsed = Date.now() - started;
      const waitMs = Math.max(0, 1000 - elapsed);

      setTimeout(() => {
        if (cancelled || serverModalOpen) return;
        if (result.authenticated) {
          router.replace('/(tabs)');
        } else {
          router.replace('/(auth)/login');
        }
      }, waitMs);
    };

    runBootstrap();
    return () => {
      cancelled = true;
    };
  }, [bootstrap, serverModalOpen]);

  const logoAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
  }));

  const haloAnimStyle = useAnimatedStyle(() => ({
    opacity: glowOpacity.value,
    transform: [{ scale: pulse.value * 1.14 }],
  }));

  return (
    <AuroraBackground>
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <Pressable
            onLongPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setServerModalOpen(true);
            }}
            delayLongPress={700}
            style={styles.logoContainer}
            accessibilityLabel="ALADA"
          >
            <Animated.View style={[styles.logoHalo, haloAnimStyle]} />
            <Animated.View style={logoAnimStyle}>
              <Image
                source={require('../assets/images/alada-logo.png')}
                style={styles.logo}
                resizeMode="contain"
              />
            </Animated.View>
          </Pressable>
        </View>

        <ServerConfigModal
          visible={serverModalOpen}
          onClose={() => setServerModalOpen(false)}
          onSaved={async () => {
            const result = await bootstrap();
            if (result.authenticated) {
              router.replace('/(tabs)');
            } else {
              router.replace('/(auth)/login');
            }
          }}
        />
      </SafeAreaView>
    </AuroraBackground>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    paddingHorizontal: 24,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoContainer: {
    width: 164,
    height: 164,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoHalo: {
    position: 'absolute',
    width: 148,
    height: 148,
    borderRadius: 74,
    backgroundColor: 'rgba(0, 136, 255, 0.14)',
  },
  logo: {
    width: 116,
    height: 116,
  },
});

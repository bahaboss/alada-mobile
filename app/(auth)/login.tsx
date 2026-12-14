import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { getThemedColors, type ThemedColors } from '../../src/theme/themedColors';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AuroraBackground } from '../../src/theme/AuroraBackground';
import { GlassCard } from '../../src/theme/GlassCard';
import { Colors, Radii, Spacing, Typography } from '../../src/theme/tokens';
import { SettingsIcon, ShieldCheckIcon, WifiPulseIcon } from '../../src/components/icons/AladaIcons';
import { ServerConfigModal } from '../../src/components/ServerConfigModal';
import { NeonLogoHalo } from '../../src/components/NeonLogoHalo';
import { useAuthStore } from '../../src/store/useAuthStore';
import { useAccessibilityStore } from '../../src/store/useAccessibilityStore';
import { useNeoTheme } from '../../src/store/useThemeStore';
import { BRAND } from '../../src/types/contract';
import { getServerBaseUrlSync } from '../../src/services/serverConfig';

export default function LoginScreen() {
  const _isDarkMode = useNeoTheme().isDark;
  const styles = useMemo(() => createStyles(getThemedColors(_isDarkMode)), [_isDarkMode]);
  const { login, isLoading, error, clearError, isBackendReachable } = useAuthStore();
  const scaled = useAccessibilityStore((s) => s.scaled);
  const theme = useNeoTheme();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [serverModalOpen, setServerModalOpen] = useState(false);
  const [serverUrlLabel, setServerUrlLabel] = useState(getServerBaseUrlSync());

  const handleLogin = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    clearError();
    if (!identifier.trim() || !password) {
      return;
    }
    const ok = await login({ identifier: identifier.trim(), password });
    if (ok) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.replace('/(tabs)');
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  };

  return (
    <AuroraBackground>
      <SafeAreaView style={styles.safe}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.flex}
        >
          <ScrollView
            contentContainerStyle={styles.scroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* Pure Apple Brand Hero (long-press logo for hidden LAN server config) */}
            <Pressable
              onLongPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setServerModalOpen(true);
              }}
              delayLongPress={700}
              style={styles.brandBlock}
            >
              <NeonLogoHalo size={124} />
              <Text style={[styles.subtitle, { fontSize: scaled(15), color: theme.textPrimary }]}>
                Şahsy otaga giriş
              </Text>
            </Pressable>

            {/* Frosted Login Form Card */}
            <GlassCard variant="strong" style={styles.card} contentStyle={{ padding: 18, gap: 12 }}>
              <View style={styles.fieldGroup}>
                <Text style={[styles.label, { fontSize: scaled(13), color: theme.textPrimary }]}>
                  Telefon ýa-da e-poçta
                </Text>
                <TextInput
                  value={identifier}
                  onChangeText={(v) => {
                    clearError();
                    setIdentifier(v);
                  }}
                  placeholder="+993 65 00 00 00"
                  placeholderTextColor={theme.textSubtle}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="email-address"
                  style={[
                    styles.input,
                    {
                      fontSize: scaled(15),
                      backgroundColor: theme.inputBg,
                      borderColor: theme.inputBorder,
                      color: theme.textPrimary,
                    },
                  ]}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={[styles.label, { fontSize: scaled(13), color: theme.textPrimary }]}>
                  Açar söz
                </Text>
                <TextInput
                  value={password}
                  onChangeText={(v) => {
                    clearError();
                    setPassword(v);
                  }}
                  placeholder="Açar sözüňiz"
                  placeholderTextColor={theme.textSubtle}
                  secureTextEntry
                  style={[
                    styles.input,
                    {
                      fontSize: scaled(15),
                      backgroundColor: theme.inputBg,
                      borderColor: theme.inputBorder,
                      color: theme.textPrimary,
                    },
                  ]}
                />
              </View>

              {error ? (
                <View style={styles.errorBox}>
                  <Text style={[styles.errorText, { fontSize: scaled(13) }]}>{error}</Text>
                </View>
              ) : null}

              <Pressable
                onPress={handleLogin}
                disabled={isLoading || !identifier.trim() || !password}
                style={({ pressed }) => [
                  styles.primaryBtn,
                  (isLoading || !identifier.trim() || !password) && styles.primaryBtnDisabled,
                  pressed && { opacity: 0.9, transform: [{ scale: 0.97 }] },
                ]}
              >
                {isLoading ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={[styles.primaryBtnText, { fontSize: scaled(16) }]}>Girmek</Text>
                )}
              </Pressable>

              <Pressable
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  clearError();
                  router.push('/(auth)/register');
                }}
                style={styles.secondaryBtn}
              >
                <Text style={[styles.secondaryBtnText, { fontSize: scaled(15) }]}>
                  Täze hasap açmak
                </Text>
              </Pressable>
            </GlassCard>

            <Pressable
              onPress={() => {
                Haptics.selectionAsync();
                clearError();
                setIdentifier('merdan@alada.tm');
                setPassword('Alada2026!');
              }}
              style={styles.footerNote}
            >
              <Text style={styles.footerText}>Tiz synag hasabyny doldur</Text>
            </Pressable>
          </ScrollView>
        </KeyboardAvoidingView>

        <ServerConfigModal
          visible={serverModalOpen}
          onClose={() => setServerModalOpen(false)}
          onSaved={(url) => setServerUrlLabel(url)}
        />
      </SafeAreaView>
    </AuroraBackground>
  );
}

const createStyles = (Colors: ThemedColors) =>
  StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: 20,
    maxWidth: 440,
    width: '100%',
    alignSelf: 'center',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  connectionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.glassFillStrong,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    borderRadius: Radii.pill,
    paddingHorizontal: 12,
    paddingVertical: 7,
    maxWidth: '72%',
  },
  connectionText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.navyMuted,
  },
  gearBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.glassFillStrong,
    borderWidth: 1.5,
    borderColor: Colors.glassBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandBlock: {
    alignItems: 'center',
    marginBottom: 18,
  },
  logo: {
    width: 124,
    height: 124,
    marginBottom: 12,
  },
  demoFillChip: {
    backgroundColor: Colors.skyBlueSoft,
    borderRadius: Radii.pill,
    paddingHorizontal: 14,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  demoFillText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.medicalBlue,
  },
  subtitle: {
    color: Colors.navyMuted,
    fontWeight: '500',
    marginTop: 4,
    textAlign: 'center',
  },
  card: {
    width: '100%',
  },
  fieldGroup: {
    marginBottom: 10,
  },
  label: {
    fontWeight: '600',
    color: Colors.navy,
    marginBottom: 5,
  },
  input: {
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    borderWidth: 1.2,
    borderColor: Colors.inputBorder,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 48,
    color: Colors.navy,
    fontWeight: '600',
  },
  errorBox: {
    backgroundColor: Colors.sosRedSoft,
    borderRadius: Radii.sm,
    padding: 12,
    marginBottom: 14,
  },
  errorText: {
    color: Colors.sosRed,
    fontWeight: '600',
  },
  primaryBtn: {
    backgroundColor: Colors.skyBlue,
    borderRadius: Radii.md,
    paddingVertical: 15,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  primaryBtnDisabled: {
    opacity: 0.5,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginVertical: 16,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: Colors.divider,
  },
  dividerText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.navySubtle,
  },
  secondaryBtn: {
    backgroundColor: Colors.skyBlueSoft,
    borderRadius: Radii.md,
    paddingVertical: 14,
    alignItems: 'center',
  },
  secondaryBtnText: {
    color: Colors.medicalBlue,
    fontWeight: '700',
  },
  footerNote: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 22,
    paddingHorizontal: 10,
  },
  footerText: {
    fontSize: 12,
    color: Colors.navyMuted,
    flexShrink: 1,
  },
});

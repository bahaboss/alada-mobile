import React, { useMemo, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { getThemedColors, type ThemedColors } from '../theme/themedColors';
import { useNeoTheme } from '../store/useThemeStore';
import * as Haptics from 'expo-haptics';
import { GlassCard } from '../theme/GlassCard';
import { Colors, Radii, Spacing } from '../theme/tokens';
import {
  SERVER_URL_PRESETS,
  getServerBaseUrlSync,
  loadServerBaseUrl,
  pingServerHealth,
  setServerBaseUrl,
  type HealthPingResult,
} from '../services/serverConfig';
import { ShieldCheckIcon, WifiPulseIcon } from './icons/AladaIcons';

interface ServerConfigModalProps {
  visible: boolean;
  onClose: () => void;
  onSaved?: (url: string, healthy: boolean) => void;
}

export function ServerConfigModal({ visible, onClose, onSaved }: ServerConfigModalProps) {
  const _isDarkMode = useNeoTheme().isDark;
  const styles = useMemo(() => createStyles(getThemedColors(_isDarkMode)), [_isDarkMode]);
  const [urlInput, setUrlInput] = useState(getServerBaseUrlSync());
  const [isTesting, setIsTesting] = useState(false);
  const [pingResult, setPingResult] = useState<HealthPingResult | null>(null);

  useEffect(() => {
    if (visible) {
      loadServerBaseUrl().then((saved) => setUrlInput(saved));
      setPingResult(null);
    }
  }, [visible]);

  const handleTest = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setIsTesting(true);
    const result = await pingServerHealth(urlInput);
    setPingResult(result);
    setIsTesting(false);
    if (result.ok) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    }
  };

  const handleSave = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const saved = await setServerBaseUrl(urlInput);
    setIsTesting(true);
    const result = await pingServerHealth(saved);
    setPingResult(result);
    setIsTesting(false);
    onSaved?.(saved, result.ok);
    if (result.ok) {
      onClose();
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <GlassCard variant="strong" style={styles.card} contentStyle={styles.cardContent}>
          <View style={styles.headerRow}>
            <View style={styles.iconCircle}>
              <WifiPulseIcon size={22} color={Colors.skyBlue} />
            </View>
            <View style={styles.headerText}>
              <Text style={styles.title}>Serwer Baglanyşygy (LAN IP)</Text>
              <Text style={styles.subtitle}>
                Expo Go we Wi-Fi demo üçin Backend salgysyny sazlaň
              </Text>
            </View>
          </View>

          <Text style={styles.label}>SERVER_BASE_URL</Text>
          <TextInput
            value={urlInput}
            onChangeText={setUrlInput}
            placeholder="http://192.168.0.121:4000"
            placeholderTextColor={Colors.navySubtle}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            style={styles.input}
          />

          <View style={styles.presetsWrap}>
            {SERVER_URL_PRESETS.map((preset) => (
              <Pressable
                key={preset.url}
                onPress={() => {
                  Haptics.selectionAsync();
                  setUrlInput(preset.url);
                }}
                style={styles.presetChip}
              >
                <Text style={styles.presetText}>{preset.label}</Text>
              </Pressable>
            ))}
          </View>

          {pingResult && (
            <View
              style={[
                styles.statusBanner,
                pingResult.ok ? styles.statusOk : styles.statusErr,
              ]}
            >
              <ShieldCheckIcon
                size={18}
                color={pingResult.ok ? Colors.vitalGreen : Colors.sosRed}
              />
              <Text
                style={[
                  styles.statusText,
                  { color: pingResult.ok ? Colors.vitalGreen : Colors.sosRed },
                ]}
              >
                {pingResult.ok
                  ? `Serwer işjeň (${pingResult.latencyMs} ms), DB: ${pingResult.data?.database ?? 'up'}`
                  : pingResult.errorMessage}
              </Text>
            </View>
          )}

          <View style={styles.actionsRow}>
            <Pressable
              onPress={handleTest}
              disabled={isTesting}
              style={[styles.btn, styles.btnSecondary]}
            >
              {isTesting ? (
                <ActivityIndicator size="small" color={Colors.medicalBlue} />
              ) : (
                <Text style={styles.btnSecondaryText}>Barla (/api/health)</Text>
              )}
            </Pressable>

            <Pressable
              onPress={handleSave}
              disabled={isTesting}
              style={[styles.btn, styles.btnPrimary]}
            >
              <Text style={styles.btnPrimaryText}>Ýatda sakla</Text>
            </Pressable>
          </View>

          <Pressable onPress={onClose} style={styles.closeBtn}>
            <Text style={styles.closeText}>Ýapmak</Text>
          </Pressable>
        </GlassCard>
      </View>
    </Modal>
  );
}

const createStyles = (Colors: ThemedColors) =>
  StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(11, 31, 68, 0.36)',
    justifyContent: 'center',
    padding: Spacing.lg,
  },
  card: {
    width: '100%',
  },
  cardContent: {
    gap: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: Colors.skyBlueSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    flex: 1,
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.navy,
  },
  subtitle: {
    fontSize: 12,
    color: Colors.navyMuted,
    marginTop: 2,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.navyMuted,
    letterSpacing: 0.5,
  },
  input: {
    backgroundColor: Colors.surfaceInput,
    borderWidth: 1.5,
    borderColor: Colors.inputBorder,
    borderRadius: Radii.sm,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: Colors.navy,
    fontWeight: '600',
  },
  presetsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  presetChip: {
    backgroundColor: Colors.skyBlueSoft,
    paddingHorizontal: 14,
    paddingVertical: 11,
    minHeight: 44,
    justifyContent: 'center',
    borderRadius: Radii.pill,
  },
  presetText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.medicalBlue,
  },
  statusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: Radii.sm,
  },
  statusOk: {
    backgroundColor: Colors.vitalGreenSoft,
  },
  statusErr: {
    backgroundColor: Colors.sosRedSoft,
  },
  statusText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  btn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnSecondary: {
    backgroundColor: Colors.skyBlueSoft,
  },
  btnSecondaryText: {
    color: Colors.medicalBlue,
    fontWeight: '700',
    fontSize: 14,
  },
  btnPrimary: {
    backgroundColor: Colors.skyBlue,
  },
  btnPrimaryText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
  closeBtn: {
    alignItems: 'center',
    paddingVertical: 6,
  },
  closeText: {
    color: Colors.navyMuted,
    fontSize: 14,
    fontWeight: '600',
  },
});

import React, { useEffect, useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import Svg, { Circle } from 'react-native-svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '../store/useAuthStore';
import { useAccessibilityStore } from '../store/useAccessibilityStore';
import { Colors, Radii, Spacing } from '../theme/tokens';
import {
  CheckCircleIcon,
  PhoneCallIcon,
  SosBellIcon,
} from './icons/AladaIcons';
import { AmbulanceRouteMap } from './AmbulanceRouteMap';
import { Ambulance3dVector } from './Ambulance3dVector';
import { EmergencyStatus, SOS_COUNTDOWN_SECONDS } from '../types/contract';

const RING_SIZE = 192;
const STROKE_WIDTH = 12;
const RADIUS = (RING_SIZE - STROKE_WIDTH) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/**
 * Global Full-Screen 20-Second Auto-SOS Overlay & Live Rescue Tracking View.
 * Automatically appears on Socket.IO `sos:countdown_started` (from Wear OS Watch
 * or Health Connect anomaly) OR when tapping the Home SOS button.
 */
export function SosCountdownModal() {
  const {
    activeEmergency,
    latestTelemetry,
    brigadeLocation,
    cancelActiveEmergency,
    escalateActiveEmergency,
    dismissActiveEmergency,
  } = useAuthStore();
  const scaled = useAccessibilityStore((s) => s.scaled);

  const [secondsLeft, setSecondsLeft] = useState(SOS_COUNTDOWN_SECONDS);
  const [cancelling, setCancelling] = useState(false);

  const isVisible = Boolean(
    activeEmergency &&
      activeEmergency.status !== EmergencyStatus.CANCELLED &&
      activeEmergency.status !== EmergencyStatus.COMPLETED,
  );
  const isCountdown = activeEmergency?.status === EmergencyStatus.COUNTDOWN;

  useEffect(() => {
    if (!isVisible || !isCountdown || !activeEmergency) return;

    const computeRemaining = () => {
      if (activeEmergency.countdownExpiresAt) {
        const diffMs = new Date(activeEmergency.countdownExpiresAt).getTime() - Date.now();
        return Math.max(0, Math.ceil(diffMs / 1000));
      }
      return activeEmergency.countdownSeconds ?? SOS_COUNTDOWN_SECONDS;
    };

    setSecondsLeft(computeRemaining());
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);

    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        const next = Math.max(0, prev - 1);
        if (next > 0) {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
        }
        return next;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isVisible, isCountdown, activeEmergency?.id]);

  // If countdown reaches 0 locally and backend hasn't pushed PENDING yet, escalate cleanly
  useEffect(() => {
    if (isVisible && isCountdown && secondsLeft === 0) {
      void escalateActiveEmergency();
    }
  }, [isVisible, isCountdown, secondsLeft, escalateActiveEmergency]);

  if (!isVisible || !activeEmergency) return null;

  const bpDisplay =
    activeEmergency.latestBp ??
    (latestTelemetry?.systolicBp && latestTelemetry?.diastolicBp
      ? `${latestTelemetry.systolicBp}/${latestTelemetry.diastolicBp}`
      : '178/108');

  const progress = Math.max(0, Math.min(1, secondsLeft / SOS_COUNTDOWN_SECONDS));
  const strokeDashoffset = CIRCUMFERENCE * (1 - progress);

  const etaMinutes = brigadeLocation?.remainingEtaMin ?? 2;
  const brigadeCode =
    brigadeLocation?.code ?? activeEmergency.assignedBrigadeCode ?? 'TM-102';

  const handleCancel = async () => {
    if (cancelling) return;
    setCancelling(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await cancelActiveEmergency();
    setCancelling(false);
  };

  return (
    <Modal visible={isVisible} transparent animationType="fade" statusBarTranslucent>
      <View style={styles.root}>
        <BlurView
          intensity={Platform.OS === 'android' ? 40 : 65}
          tint="dark"
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.crimsonTint} />

        <SafeAreaView style={styles.safe}>
          {isCountdown ? (
            <View style={styles.countdownWrap}>
              {/* Top Alert Badge */}
              <View style={styles.alertPill}>
                <SosBellIcon size={18} color="#FFFFFF" />
                <Text style={styles.alertPillText}>AWTO-SOS DUÝDURYŞY</Text>
              </View>

              {/* Giant Tabular BP Readout */}
              <Text style={[styles.bpHero, { fontSize: scaled(42) }]}>{bpDisplay}</Text>
              <Text style={[styles.bpUnit, { fontSize: scaled(16) }]}>mmHg • Kritik görkeziji</Text>

              {/* Smooth SVG Circular Countdown Ring */}
              <View style={styles.ringContainer}>
                <Svg width={RING_SIZE} height={RING_SIZE}>
                  <Circle
                    cx={RING_SIZE / 2}
                    cy={RING_SIZE / 2}
                    r={RADIUS}
                    stroke="rgba(255, 255, 255, 0.22)"
                    strokeWidth={STROKE_WIDTH}
                    fill="rgba(255, 255, 255, 0.08)"
                  />
                  <Circle
                    cx={RING_SIZE / 2}
                    cy={RING_SIZE / 2}
                    r={RADIUS}
                    stroke="#FFFFFF"
                    strokeWidth={STROKE_WIDTH}
                    strokeDasharray={`${CIRCUMFERENCE} ${CIRCUMFERENCE}`}
                    strokeDashoffset={strokeDashoffset}
                    strokeLinecap="round"
                    rotation="-90"
                    origin={`${RING_SIZE / 2}, ${RING_SIZE / 2}`}
                    fill="none"
                  />
                </Svg>
                <View style={styles.ringCenter}>
                  <Text style={styles.ringSeconds}>{secondsLeft}</Text>
                  <Text style={styles.ringSecondsLabel}>sekunt</Text>
                </View>
              </View>

              {/* Mandatory Clear Turkmen Alert Message */}
              <Text style={[styles.questionTitle, { fontSize: scaled(22) }]}>
                Gan basyşyňyz ýokarlandy! Ýagdaýyňyz gowumy?
              </Text>
              <Text style={[styles.questionSub, { fontSize: scaled(14) }]}>
                Ýatyrmasaňyz, {secondsLeft} sekuntdan ýerli hassahana we Dispetçere awtomatiki
                SOS iberiler.
              </Text>

              {/* Wide Bright Emerald iOS Pill Cancel Button */}
              <Pressable
                onPress={handleCancel}
                disabled={cancelling}
                style={({ pressed }) => [
                  styles.cancelBtn,
                  pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] },
                ]}
              >
                <CheckCircleIcon size={24} color="#FFFFFF" />
                <Text style={[styles.cancelBtnText, { fontSize: scaled(18) }]}>
                  {cancelling ? 'Ýatyrylýar...' : 'Ýatyrmak (Men gowy)'}
                </Text>
              </Pressable>

              {/* Immediate Escalate Secondary Action */}
              <Pressable
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
                  void escalateActiveEmergency();
                }}
                style={styles.escalateBtn}
              >
                <Text style={styles.escalateText}>Garaşma, häzir tiz kömek iber</Text>
              </Pressable>
            </View>
          ) : (
            /* LIVE RESCUE TRACKING VIEW (PENDING / DISPATCHED / EN_ROUTE / ARRIVED) */
            <View style={styles.rescueWrap}>
              <View style={styles.dispatchedBadge}>
                <CheckCircleIcon size={20} color={Colors.vitalGreen} />
                <Text style={styles.dispatchedBadgeText}>
                  Ýerli hassahana we Dispetçere iberildi
                </Text>
              </View>

              <Text style={[styles.rescueTitle, { fontSize: scaled(24) }]}>
                Tiz kömek ugrukdyryldy
              </Text>

              {/* Dispatcher Calling Indicator */}
              <View style={styles.dispatcherCard}>
                <View style={styles.dispatcherIcon}>
                  <PhoneCallIcon size={22} color="#FFFFFF" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.dispatcherTitle}>
                    Dispetçer gullugy aragatnaşykda
                  </Text>
                  <Text style={styles.dispatcherSub}>
                    Lukmançylyk kartaňyz we GPS koordinatlaryňyz geçirildi ({bpDisplay} mmHg)
                  </Text>
                </View>
              </View>

              {/* Approaching Ambulance Map + ETA */}
              <AmbulanceRouteMap etaLabel={`${etaMinutes} min`} height={175} />

              <View style={styles.brigadeCard}>
                <Ambulance3dVector width={84} height={54} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.brigadeCode}>Brigada {brigadeCode}</Text>
                  <Text style={styles.brigadeStatus}>
                    Ýagdaýy: {activeEmergency.status} • Gelýän wagty: {etaMinutes} minut
                  </Text>
                </View>
              </View>

              <View style={styles.rescueActions}>
                <Pressable onPress={handleCancel} style={styles.rescueCancelBtn}>
                  <Text style={styles.rescueCancelText}>Çagyryşy ýatyr</Text>
                </Pressable>
                <Pressable onPress={dismissActiveEmergency} style={styles.rescueHideBtn}>
                  <Text style={styles.rescueHideText}>Fonda yzarla</Text>
                </Pressable>
              </View>
            </View>
          )}
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: 'rgba(138, 12, 34, 0.92)',
  },
  crimsonTint: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(190, 18, 60, 0.72)',
  },
  safe: {
    flex: 1,
    paddingHorizontal: Spacing.lg,
    justifyContent: 'center',
  },
  countdownWrap: {
    alignItems: 'center',
    gap: 12,
  },
  alertPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.4)',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: Radii.pill,
  },
  alertPillText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 12,
    letterSpacing: 1.2,
  },
  bpHero: {
    color: '#FFFFFF',
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
    marginTop: 6,
  },
  bpUnit: {
    color: 'rgba(255, 255, 255, 0.88)',
    fontWeight: '600',
    marginTop: -6,
  },
  ringContainer: {
    width: RING_SIZE,
    height: RING_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 10,
  },
  ringCenter: {
    position: 'absolute',
    alignItems: 'center',
  },
  ringSeconds: {
    color: '#FFFFFF',
    fontSize: 54,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  ringSecondsLabel: {
    color: 'rgba(255, 255, 255, 0.85)',
    fontSize: 14,
    fontWeight: '700',
    marginTop: -4,
  },
  questionTitle: {
    color: '#FFFFFF',
    fontWeight: '800',
    textAlign: 'center',
    lineHeight: 29,
  },
  questionSub: {
    color: 'rgba(255, 255, 255, 0.86)',
    textAlign: 'center',
    lineHeight: 20,
    paddingHorizontal: 8,
  },
  cancelBtn: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: Colors.vitalGreen,
    borderRadius: Radii.pill,
    paddingVertical: 18,
    marginTop: 12,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.75)',
  },
  cancelBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  escalateBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  escalateText: {
    color: 'rgba(255, 255, 255, 0.9)',
    fontSize: 14,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  rescueWrap: {
    gap: 14,
  },
  dispatchedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    gap: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radii.pill,
  },
  dispatchedBadgeText: {
    color: '#0B1F44',
    fontWeight: '800',
    fontSize: 13,
  },
  rescueTitle: {
    color: '#FFFFFF',
    fontWeight: '900',
    textAlign: 'center',
  },
  dispatcherCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: Radii.card,
    padding: 14,
  },
  dispatcherIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.vitalGreen,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dispatcherTitle: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 15,
  },
  dispatcherSub: {
    color: 'rgba(255, 255, 255, 0.86)',
    fontSize: 12,
    marginTop: 2,
  },
  brigadeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    borderRadius: Radii.card,
    padding: 14,
  },
  brigadeCode: {
    color: '#0B1F44',
    fontWeight: '800',
    fontSize: 16,
  },
  brigadeStatus: {
    color: Colors.vitalGreen,
    fontWeight: '700',
    fontSize: 13,
    marginTop: 2,
  },
  rescueActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  rescueCancelBtn: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: Radii.pill,
    paddingVertical: 14,
    alignItems: 'center',
  },
  rescueCancelText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
  rescueHideBtn: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: Radii.pill,
    paddingVertical: 14,
    alignItems: 'center',
  },
  rescueHideText: {
    color: '#0B1F44',
    fontWeight: '800',
    fontSize: 14,
  },
});

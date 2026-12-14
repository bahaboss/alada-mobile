import { create } from 'zustand';
import {
  DisabilityLevel,
  VisionLevel,
  type AutoAccessibilityFlags,
  type PatientProfileSummary,
} from '../types/contract';

interface AccessibilityState {
  isEnabled: boolean;
  highContrast: boolean;
  fontScale: number;
  tier: 'standard' | 'elevated' | 'maximum';
  manualOverride: boolean | null;
  syncFromBackend: (
    flags?: AutoAccessibilityFlags | null,
    profile?: PatientProfileSummary | null,
  ) => void;
  setManualOverride: (enabled: boolean | null) => void;
  scaled: (baseSize: number) => number;
}

function evaluateProfileRequiresAccessibility(
  flags?: AutoAccessibilityFlags | null,
  profile?: PatientProfileSummary | null,
): { required: boolean; tier: 'standard' | 'elevated' | 'maximum' } {
  if (flags) {
    return { required: flags.required, tier: flags.recommendedTier };
  }
  if (!profile) {
    return { required: false, tier: 'standard' };
  }
  const lowOrBlind =
    profile.visionLevel === VisionLevel.LOW || profile.visionLevel === VisionLevel.BLIND;
  const hasDisability =
    profile.hasDisability ||
    (profile.disabilityLevel !== undefined && profile.disabilityLevel !== DisabilityLevel.NONE);

  if (profile.visionLevel === VisionLevel.BLIND) {
    return { required: true, tier: 'maximum' };
  }
  if (lowOrBlind || hasDisability) {
    return { required: true, tier: 'elevated' };
  }
  return { required: false, tier: 'standard' };
}

/**
 * Auto-Accessibility Engine:
 * Automatically scales typography (1.28x) and boosts frosted card border contrast
 * whenever synced profile has visionLevel: LOW | BLIND or hasDisability: true.
 */
export const useAccessibilityStore = create<AccessibilityState>((set, get) => ({
  isEnabled: false,
  highContrast: false,
  fontScale: 1,
  tier: 'standard',
  manualOverride: null,

  syncFromBackend: (flags, profile) => {
    const manual = get().manualOverride;
    const { required, tier } = evaluateProfileRequiresAccessibility(flags, profile);
    const active = manual !== null ? manual : required;
    set({
      isEnabled: active,
      highContrast: active,
      fontScale: active ? 1.28 : 1,
      tier: active ? (tier === 'standard' ? 'elevated' : tier) : 'standard',
    });
  },

  setManualOverride: (enabled) => {
    if (enabled === null) {
      set({ manualOverride: null, isEnabled: false, highContrast: false, fontScale: 1, tier: 'standard' });
      return;
    }
    set({
      manualOverride: enabled,
      isEnabled: enabled,
      highContrast: enabled,
      fontScale: enabled ? 1.28 : 1,
      tier: enabled ? 'elevated' : 'standard',
    });
  },

  scaled: (baseSize: number) => Math.round(baseSize * get().fontScale),
}));

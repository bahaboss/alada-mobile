import { Appearance } from 'react-native';
import { create } from 'zustand';
import { safeStorage } from '../services/safeStorage';

export type ThemePreference = 'system' | 'light' | 'dark';

const STORAGE_KEY_THEME = '@alada/theme_preference';

export interface NeoPalette {
  isDark: boolean;
  canvasTop: string;
  canvasMid: string;
  canvasBottom: string;
  textPrimary: string;
  textMuted: string;
  textSubtle: string;
  glassFill: string;
  glassFillStrong: string;
  glassFillSubtle: string;
  glassDanger: string;
  glassBorder: string;
  neoHighlight: string;
  neoShadow: string;
  inputBg: string;
  inputBorder: string;
  pillTrack: string;
  pillThumb: string;
  accent: string;
  accentSoft: string;
  sosRed: string;
  sosRedSoft: string;
  vitalGreen: string;
  vitalGreenSoft: string;
}

export const LIGHT_NEO_PALETTE: NeoPalette = {
  isDark: false,
  canvasTop: '#EEF2F9',
  canvasMid: '#F5F8FD',
  canvasBottom: '#FAFCFF',
  textPrimary: '#0B1F44',
  textMuted: '#475569',
  textSubtle: '#64748B',
  glassFill: 'rgba(255, 255, 255, 0.76)',
  glassFillStrong: 'rgba(255, 255, 255, 0.90)',
  glassFillSubtle: 'rgba(255, 255, 255, 0.56)',
  glassDanger: 'rgba(255, 241, 244, 0.88)',
  glassBorder: 'rgba(255, 255, 255, 0.96)',
  neoHighlight: 'rgba(255, 255, 255, 0.95)',
  neoShadow: '#B8C6DC',
  inputBg: 'rgba(255, 255, 255, 0.92)',
  inputBorder: 'rgba(11, 31, 68, 0.10)',
  pillTrack: 'rgba(226, 232, 244, 0.72)',
  pillThumb: '#FFFFFF',
  accent: '#0062CC',
  accentSoft: 'rgba(0, 98, 204, 0.12)',
  sosRed: '#E51937',
  sosRedSoft: 'rgba(229, 25, 55, 0.12)',
  vitalGreen: '#047857',
  vitalGreenSoft: 'rgba(4, 120, 87, 0.12)',
};

export const DARK_NEO_PALETTE: NeoPalette = {
  isDark: true,
  canvasTop: '#0D1017',
  canvasMid: '#11151E',
  canvasBottom: '#151A25',
  textPrimary: '#FFFFFF',
  textMuted: '#CBD5E1',
  textSubtle: '#94A3B8',
  glassFill: 'rgba(24, 30, 44, 0.90)',
  glassFillStrong: 'rgba(29, 36, 52, 0.95)',
  glassFillSubtle: 'rgba(20, 25, 37, 0.80)',
  glassDanger: 'rgba(127, 29, 49, 0.45)',
  glassBorder: 'rgba(255, 255, 255, 0.08)',
  neoHighlight: 'rgba(255, 255, 255, 0.07)',
  neoShadow: '#04060B',
  inputBg: 'rgba(20, 26, 39, 0.92)',
  inputBorder: 'rgba(255, 255, 255, 0.10)',
  pillTrack: 'rgba(26, 32, 46, 0.92)',
  pillThumb: '#4F7CFF',
  accent: '#4F7CFF',
  accentSoft: 'rgba(79, 124, 255, 0.16)',
  sosRed: '#FB3758',
  sosRedSoft: 'rgba(251, 55, 88, 0.18)',
  vitalGreen: '#22C55E',
  vitalGreenSoft: 'rgba(34, 197, 94, 0.16)',
};

function computeIsDark(pref: ThemePreference): boolean {
  if (pref === 'dark') return true;
  if (pref === 'light') return false;
  return Appearance.getColorScheme() === 'dark';
}

interface ThemeState {
  preference: ThemePreference;
  isDark: boolean;
  palette: NeoPalette;
  hydrate: () => Promise<void>;
  setPreference: (pref: ThemePreference) => Promise<void>;
}

const initialDark = true;

export const useThemeStore = create<ThemeState>((set) => ({
  preference: 'dark',
  isDark: initialDark,
  palette: DARK_NEO_PALETTE,

  hydrate: async () => {
    try {
      const raw = await safeStorage.getItem(STORAGE_KEY_THEME);
      if (raw === 'system' || raw === 'light' || raw === 'dark') {
        const dark = computeIsDark(raw);
        set({
          preference: raw,
          isDark: dark,
          palette: dark ? DARK_NEO_PALETTE : LIGHT_NEO_PALETTE,
        });
      }
    } catch {
      // keep default
    }
  },

  setPreference: async (pref) => {
    const dark = computeIsDark(pref);
    set({
      preference: pref,
      isDark: dark,
      palette: dark ? DARK_NEO_PALETTE : LIGHT_NEO_PALETTE,
    });
    try {
      await safeStorage.setItem(STORAGE_KEY_THEME, pref);
    } catch {
      // ignore storage errors
    }
  },
}));

// Keep system preference synced dynamically when OS switches day/night
Appearance.addChangeListener(({ colorScheme }) => {
  const state = useThemeStore.getState();
  if (state.preference === 'system') {
    const dark = colorScheme === 'dark';
    useThemeStore.setState({
      isDark: dark,
      palette: dark ? DARK_NEO_PALETTE : LIGHT_NEO_PALETTE,
    });
  }
});

export function useNeoTheme(): NeoPalette {
  return useThemeStore((s) => s.palette);
}

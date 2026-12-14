/**
 * Dynamic Light / Dark palette factory so every screen's StyleSheet
 * switches instantly between crisp Dark Obsidian (white text) and
 * crisp Alabaster Light (deep navy/black text) with zero readability issues.
 */
export function getThemedColors(isDark: boolean) {
  if (isDark) {
    return {
      isDark: true,
      canvasTop: '#0D1017',
      canvasMid: '#11151E',
      canvasBottom: '#151A25',
      surfaceWhite: '#181E2C',
      surfaceInput: 'rgba(20, 26, 39, 0.94)',
      surfaceChip: 'rgba(28, 36, 54, 0.92)',
      glassFill: 'rgba(24, 30, 44, 0.90)',
      glassFillStrong: 'rgba(29, 36, 52, 0.95)',
      glassFillSubtle: 'rgba(20, 25, 37, 0.80)',
      glassBorder: 'rgba(255, 255, 255, 0.12)',
      glassBorderHighContrast: '#FFFFFF',
      navy: '#FFFFFF',
      navyMuted: '#CBD5E1',
      navySubtle: '#94A3B8',
      medicalBlue: '#38BDF8',
      skyBlue: '#4F7CFF',
      skyBlueSoft: 'rgba(79, 124, 255, 0.20)',
      sosRed: '#FF2A54',
      sosRedDeep: '#E11D48',
      sosRedSoft: 'rgba(255, 42, 84, 0.20)',
      vitalGreen: '#34D399',
      vitalGreenSoft: 'rgba(52, 211, 153, 0.18)',
      alertAmber: '#FBBF24',
      alertAmberSoft: 'rgba(251, 191, 36, 0.18)',
      periwinkle: '#6366F1',
      periwinkleDeep: '#818CF8',
      periwinkleSoft: 'rgba(99, 102, 241, 0.22)',
      cyanTile: '#0EA5E9',
      cyanPastelCard: 'rgba(14, 165, 233, 0.16)',
      calendarBorder: 'rgba(129, 140, 248, 0.30)',
      divider: 'rgba(255, 255, 255, 0.10)',
      inputBorder: 'rgba(255, 255, 255, 0.14)',
      inputBorderFocused: '#00D4FF',
    };
  }

  return {
    isDark: false,
    canvasTop: '#EEF2F9',
    canvasMid: '#F5F8FD',
    canvasBottom: '#FFFFFF',
    surfaceWhite: '#FFFFFF',
    surfaceInput: 'rgba(255, 255, 255, 0.96)',
    surfaceChip: 'rgba(255, 255, 255, 0.90)',
    glassFill: 'rgba(255, 255, 255, 0.78)',
    glassFillStrong: 'rgba(255, 255, 255, 0.92)',
    glassFillSubtle: 'rgba(255, 255, 255, 0.60)',
    glassBorder: 'rgba(11, 31, 68, 0.10)',
    glassBorderHighContrast: '#0B1F44',
    navy: '#0B1F44',
    navyMuted: '#334155',
    navySubtle: '#64748B',
    medicalBlue: '#004AAD',
    skyBlue: '#0062CC',
    skyBlueSoft: 'rgba(0, 98, 204, 0.12)',
    sosRed: '#E51937',
    sosRedDeep: '#BE123C',
    sosRedSoft: 'rgba(229, 25, 55, 0.12)',
    vitalGreen: '#047857',
    vitalGreenSoft: 'rgba(4, 120, 87, 0.12)',
    alertAmber: '#D97706',
    alertAmberSoft: 'rgba(217, 119, 6, 0.14)',
    periwinkle: '#6366F1',
    periwinkleDeep: '#4F46E5',
    periwinkleSoft: 'rgba(99, 102, 241, 0.14)',
    cyanTile: '#38BDF8',
    cyanPastelCard: '#CBEFF4',
    calendarBorder: '#C7D2FE',
    divider: 'rgba(11, 31, 68, 0.08)',
    inputBorder: 'rgba(11, 31, 68, 0.14)',
    inputBorderFocused: '#0062CC',
  };
}

export type ThemedColors = ReturnType<typeof getThemedColors>;

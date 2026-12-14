/**
 * ALADA Mobile — iPhone Soft Liquid Glass Design Tokens
 * Palette & geometry matched to the iPhone reference mockup.
 */

export const Colors = {
  // Canvas & Surfaces (Obsidian Dark Neo-Glass Flagship)
  canvasTop: '#0D1017',
  canvasMid: '#11151E',
  canvasBottom: '#151A25',
  surfaceWhite: '#181E2C',

  // Frosted Glass Surfaces
  glassFill: 'rgba(24, 30, 44, 0.90)',
  glassFillStrong: 'rgba(29, 36, 52, 0.95)',
  glassFillSubtle: 'rgba(20, 25, 37, 0.80)',
  glassBorder: 'rgba(255, 255, 255, 0.12)',
  glassBorderHighContrast: '#FFFFFF',
  glassShadow: 'rgba(0, 0, 0, 0.45)',
  glassShadowStrong: 'rgba(0, 0, 0, 0.62)',

  // Brand & Clinical Accents (100% High-Contrast on Dark Obsidian)
  navy: '#F8FAFC',
  navyMuted: '#CBD5E1',
  navySubtle: '#94A3B8',
  medicalBlue: '#38BDF8',
  skyBlue: '#4F7CFF',
  skyBlueSoft: 'rgba(79, 124, 255, 0.18)',
  sosRed: '#FF2A54',
  sosRedDeep: '#E11D48',
  sosRedSoft: 'rgba(255, 42, 84, 0.18)',
  vitalGreen: '#34D399',
  vitalGreenSoft: 'rgba(52, 211, 153, 0.18)',
  alertAmber: '#FBBF24',
  alertAmberSoft: 'rgba(251, 191, 36, 0.18)',

  // Medical Booking Concept Accents
  periwinkle: '#6366F1',
  periwinkleDeep: '#818CF8',
  periwinkleSoft: 'rgba(99, 102, 241, 0.22)',
  cyanTile: '#0EA5E9',
  cyanPastelCard: 'rgba(14, 165, 233, 0.16)',
  calendarBorder: 'rgba(129, 140, 248, 0.30)',

  // Borders & Dividers
  divider: 'rgba(255, 255, 255, 0.10)',
  inputBorder: 'rgba(255, 255, 255, 0.14)',
  inputBorderFocused: '#00D4FF',
} as const;

export const Radii = {
  sm: 12,
  md: 18,
  card: 24,
  pill: 999,
} as const;

export const Spacing = {
  xs: 6,
  sm: 10,
  md: 16,
  lg: 22,
  xl: 28,
} as const;

export const Shadows = {
  glass: {
    shadowColor: '#004AAD',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.08,
    shadowRadius: 24,
    elevation: 5,
  },
  floatingBar: {
    shadowColor: '#004AAD',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.12,
    shadowRadius: 28,
    elevation: 10,
  },
  sosGlow: {
    shadowColor: '#E51937',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.28,
    shadowRadius: 20,
    elevation: 8,
  },
} as const;

export const Typography = {
  heroBrand: {
    fontSize: 28,
    fontWeight: '800' as const,
    letterSpacing: 1.6,
    color: Colors.navy,
  },
  screenTitle: {
    fontSize: 24,
    fontWeight: '700' as const,
    letterSpacing: -0.4,
    color: Colors.navy,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700' as const,
    letterSpacing: -0.2,
    color: Colors.navy,
  },
  vitalBig: {
    fontSize: 28,
    fontWeight: '700' as const,
    letterSpacing: -0.5,
    color: Colors.navy,
    fontVariant: ['tabular-nums'] as ('tabular-nums')[],
  },
  body: {
    fontSize: 15,
    fontWeight: '500' as const,
    color: Colors.navy,
  },
  caption: {
    fontSize: 13,
    fontWeight: '500' as const,
    color: Colors.navyMuted,
  },
} as const;

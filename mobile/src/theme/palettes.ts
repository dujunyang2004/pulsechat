/** Design tokens: two palettes, spacing, radii and type scale. */

export type Palette = {
  isDark: boolean;
  bg: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  text: string;
  textMuted: string;
  textFaint: string;
  accent: string;
  accentSoft: string;
  onAccent: string;
  success: string;
  danger: string;
  dangerSoft: string;
  warning: string;
  bubbleIn: string;
  bubbleOut: string;
  bubbleOutText: string;
  overlay: string;
};

export const lightPalette: Palette = {
  isDark: false,
  bg: '#F4F6FB',
  surface: '#FFFFFF',
  surfaceAlt: '#EDF0F7',
  border: '#E1E6F0',
  text: '#111524',
  textMuted: '#5C6679',
  textFaint: '#98A2B5',
  accent: '#4C6FFF',
  accentSoft: '#E7EDFF',
  onAccent: '#FFFFFF',
  success: '#1FA97A',
  danger: '#E0484D',
  dangerSoft: '#FDECEC',
  warning: '#E9A13B',
  bubbleIn: '#FFFFFF',
  bubbleOut: '#4C6FFF',
  bubbleOutText: '#FFFFFF',
  overlay: 'rgba(10, 14, 24, 0.45)',
};

export const darkPalette: Palette = {
  isDark: true,
  bg: '#0B0E14',
  surface: '#141924',
  surfaceAlt: '#1C2331',
  border: '#242D3D',
  text: '#F3F6FB',
  textMuted: '#98A4BA',
  textFaint: '#68748C',
  accent: '#6E8CFF',
  accentSoft: '#1B2544',
  onAccent: '#0C1020',
  success: '#3CCB9B',
  danger: '#FF6B6F',
  dangerSoft: '#3A1B1E',
  warning: '#F5B65C',
  bubbleIn: '#1C2331',
  bubbleOut: '#4C6FFF',
  bubbleOutText: '#FFFFFF',
  overlay: 'rgba(2, 4, 8, 0.6)',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
  xxxl: 40,
} as const;

export const radius = {
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  pill: 999,
} as const;

export const fontSize = {
  h1: 30,
  h2: 22,
  h3: 17,
  body: 15,
  small: 13,
  tiny: 11,
} as const;

export const fontWeight = {
  regular: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
} as const;

/** Reusable card shadow that looks acceptable on both platforms. */
export const cardShadow = {
  shadowColor: '#0A1020',
  shadowOpacity: 0.08,
  shadowRadius: 12,
  shadowOffset: { width: 0, height: 6 },
  elevation: 2,
} as const;

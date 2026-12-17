import { Platform } from 'react-native';

/**
 * Design tokens. Visual language inspired by Shopify's product list:
 * light grey canvas, white surfaces, dense rows, soft tinted status pills.
 */
export const Colors = {
  light: {
    background: '#F3F4F6',
    surface: '#FFFFFF',
    surfaceAlt: '#ECEEF1',
    surfacePressed: '#E2E5E9',
    border: '#E1E4E8',
    text: '#111418',
    textSecondary: '#5B6470',
    textTertiary: '#8B939D',
    primary: '#0F766E',
    primarySoft: '#DDF1EE',
    onPrimary: '#FFFFFF',
    danger: '#C8281C',
    dangerSoft: '#FDE8E6',
    warning: '#B25E09',
    warningSoft: '#FDEFD9',
    lowStock: '#6941C6',
    lowStockSoft: '#EFE8FD',
    success: '#16794A',
    successSoft: '#DFF4E8',
    backdrop: 'rgba(10, 12, 16, 0.4)',
  },
  dark: {
    background: '#0B0D10',
    surface: '#16191E',
    surfaceAlt: '#20242A',
    surfacePressed: '#2A2F36',
    border: '#2A2F36',
    text: '#F2F4F7',
    textSecondary: '#A4ACB6',
    textTertiary: '#737B86',
    primary: '#2EC4B0',
    primarySoft: '#11302C',
    onPrimary: '#04201C',
    danger: '#F97066',
    dangerSoft: '#3B1714',
    warning: '#FDB022',
    warningSoft: '#3A2A0E',
    lowStock: '#B692F6',
    lowStockSoft: '#2A1F45',
    success: '#47CD89',
    successSoft: '#0F2E1F',
    backdrop: 'rgba(0, 0, 0, 0.6)',
  },
} as const;

export type ThemeColors = { [K in keyof typeof Colors.light]: string };
export type ThemeColor = keyof ThemeColors;

export const Spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  pill: 999,
} as const;

/** Width (dp) from which the app switches to the tablet split layout. */
export const TabletBreakpoint = 768;

export const Fonts = {
  mono: Platform.select({ ios: 'ui-monospace', default: 'monospace' }),
};

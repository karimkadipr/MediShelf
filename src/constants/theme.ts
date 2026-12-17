import { Platform } from 'react-native';

/**
 * Design tokens, modelled on Shopify's Polaris system as used in the Shopify iOS app:
 * neutral grey canvas, white grouped sections, near-black primary actions,
 * blue text links, and soft-filled status badges with dark text.
 */
export const Colors = {
  light: {
    // Neutrals
    background: '#F1F1F1',
    surface: '#FFFFFF',
    /** Secondary fills: search field, tonal buttons, selected chips, value pills. */
    surfaceAlt: '#EBEBEB',
    surfacePressed: '#F3F3F3',
    selected: '#EBEBEB',
    border: '#E3E3E3',
    /** Input outlines. */
    borderStrong: '#B5B5B5',
    text: '#303030',
    textSecondary: '#616161',
    textTertiary: '#8A8A8A',
    // Actions
    primary: '#303030',
    onPrimary: '#FFFFFF',
    link: '#005BD3',
    focus: '#005BD3',
    // Status tones: `x` is for text and icons, `xSoft` is the badge or banner fill.
    danger: '#B3261E',
    dangerSoft: '#FEE5E3',
    warning: '#8A4B00',
    warningSoft: '#FFE7C7',
    info: '#00527C',
    infoSoft: '#E0F0FF',
    success: '#0C5132',
    successSoft: '#CDFEE1',
    backdrop: 'rgba(0, 0, 0, 0.45)',
  },
  dark: {
    background: '#0F0F0F',
    surface: '#1C1C1C',
    surfaceAlt: '#2C2C2C',
    surfacePressed: '#252525',
    selected: '#2E2E2E',
    border: '#2E2E2E',
    borderStrong: '#575757',
    text: '#F1F1F1',
    textSecondary: '#B5B5B5',
    textTertiary: '#8A8A8A',
    primary: '#F1F1F1',
    onPrimary: '#1A1A1A',
    link: '#5CA8FF',
    focus: '#5CA8FF',
    danger: '#FF8A80',
    dangerSoft: '#47181A',
    warning: '#FFB566',
    warningSoft: '#3D2810',
    info: '#7CC4FF',
    infoSoft: '#0E2B42',
    success: '#5FD891',
    successSoft: '#0E3322',
    backdrop: 'rgba(0, 0, 0, 0.65)',
  },
} as const;

export type ThemeColors = { [K in keyof typeof Colors.light]: string };
export type ThemeColor = keyof ThemeColors;

/** 4-point spacing scale. */
export const Spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 32,
  xxxl: 48,
} as const;

export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  pill: 999,
} as const;

/** Common control heights, so buttons, fields and search line up everywhere. */
export const ControlHeight = {
  sm: 36,
  md: 44,
  lg: 52,
} as const;

/** Width (dp) from which the app switches to the tablet split layout. */
export const TabletBreakpoint = 768;

export const Fonts = {
  mono: Platform.select({ ios: 'ui-monospace', default: 'monospace' }),
};

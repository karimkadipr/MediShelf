import { useWindowDimensions } from 'react-native';

import { TabletBreakpoint } from '@/constants/theme';

/**
 * Layout mode derived from the current window size (not the device type), so iPad
 * split-screen and Android multi-window fall back to the phone layout when narrow.
 */
export function useLayout() {
  const { width, height } = useWindowDimensions();
  const isTablet = width >= TabletBreakpoint;
  const listPaneWidth = isTablet ? Math.round(Math.min(Math.max(width * 0.38, 340), 440)) : width;
  return { width, height, isTablet, listPaneWidth };
}

import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import type { StyleProp, ViewStyle } from 'react-native';

import type { ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/i18n';

/** SF Symbols on iOS, Material Symbols on Android/web. */
const ICONS = {
  search: { ios: 'magnifyingglass', android: 'search', web: 'search' },
  add: { ios: 'plus', android: 'add', web: 'add' },
  remove: { ios: 'minus', android: 'remove', web: 'remove' },
  delete: { ios: 'trash', android: 'delete', web: 'delete' },
  edit: { ios: 'pencil', android: 'edit', web: 'edit' },
  close: { ios: 'xmark', android: 'close', web: 'close' },
  clear: { ios: 'xmark.circle.fill', android: 'cancel', web: 'cancel' },
  camera: { ios: 'camera', android: 'photo_camera', web: 'photo_camera' },
  addPhoto: { ios: 'camera.badge.ellipsis', android: 'add_a_photo', web: 'add_a_photo' },
  library: { ios: 'photo.on.rectangle', android: 'photo_library', web: 'photo_library' },
  photo: { ios: 'photo', android: 'image', web: 'image' },
  calendar: { ios: 'calendar', android: 'calendar_month', web: 'calendar_month' },
  box: { ios: 'shippingbox', android: 'inventory_2', web: 'inventory_2' },
  sort: { ios: 'arrow.up.arrow.down', android: 'swap_vert', web: 'swap_vert' },
  chevronRight: { ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' },
  chevronLeft: { ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' },
  chevronDown: { ios: 'chevron.down', android: 'expand_more', web: 'expand_more' },
  pill: { ios: 'pills', android: 'medication', web: 'medication' },
  expired: { ios: 'exclamationmark.octagon', android: 'error', web: 'error' },
  clock: { ios: 'clock', android: 'schedule', web: 'schedule' },
  ok: { ios: 'checkmark.circle', android: 'check_circle', web: 'check_circle' },
  warning: { ios: 'exclamationmark.triangle', android: 'warning', web: 'warning' },
  check: { ios: 'checkmark', android: 'done', web: 'done' },
  star: { ios: 'star.fill', android: 'star', web: 'star' },
  error: { ios: 'exclamationmark.circle.fill', android: 'error', web: 'error' },
  info: { ios: 'info.circle', android: 'info', web: 'info' },
  trash: { ios: 'trash', android: 'delete', web: 'delete' },
  more: { ios: 'ellipsis', android: 'more_horiz', web: 'more_horiz' },
  stack: { ios: 'square.stack.3d.up', android: 'library_add', web: 'library_add' },
  settings: { ios: 'gearshape', android: 'settings', web: 'settings' },
  language: { ios: 'globe', android: 'language', web: 'language' },
  lock: { ios: 'lock.shield', android: 'shield_lock', web: 'shield_lock' },
  search2: { ios: 'text.magnifyingglass', android: 'manage_search', web: 'manage_search' },
  tag: { ios: 'tag', android: 'label', web: 'label' },
} as const satisfies Record<string, SymbolViewProps['name']>;

export type IconName = keyof typeof ICONS;

/** Arrows that point "forward" or "back" mirror in right-to-left languages. */
const DIRECTIONAL: ReadonlySet<IconName> = new Set(['chevronRight', 'chevronLeft']);

type IconProps = {
  name: IconName;
  size?: number;
  color?: ThemeColor;
  /** Raw color, overrides `color`. */
  tint?: string;
  weight?: 'regular' | 'medium' | 'semibold' | 'bold';
  style?: StyleProp<ViewStyle>;
};

export function Icon({
  name,
  size = 20,
  color = 'text',
  tint,
  weight = 'medium',
  style,
}: IconProps) {
  const theme = useTheme();
  const { isRTL } = useI18n();
  return (
    <SymbolView
      name={ICONS[name]}
      size={size}
      tintColor={tint ?? theme[color]}
      weight={weight}
      style={[
        { width: size, height: size },
        isRTL && DIRECTIONAL.has(name) && { transform: [{ scaleX: -1 }] },
        style,
      ]}
    />
  );
}

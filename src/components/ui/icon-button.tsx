import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { Icon, type IconName } from '@/components/ui/icon';
import { Radius, type ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type IconButtonProps = {
  icon: IconName;
  onPress: () => void;
  accessibilityLabel: string;
  variant?: 'filled' | 'tonal' | 'plain';
  /** circle for navigation (back, close); rounded square next to inputs (sort). */
  shape?: 'circle' | 'rounded';
  size?: number;
  iconSize?: number;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

const VARIANTS: Record<
  NonNullable<IconButtonProps['variant']>,
  { bg: ThemeColor | null; fg: ThemeColor }
> = {
  filled: { bg: 'primary', fg: 'onPrimary' },
  tonal: { bg: 'surfaceAlt', fg: 'text' },
  plain: { bg: null, fg: 'text' },
};

export function IconButton({
  icon,
  onPress,
  accessibilityLabel,
  variant = 'tonal',
  shape = 'circle',
  size = 36,
  iconSize,
  disabled,
  style,
}: IconButtonProps) {
  const theme = useTheme();
  const { bg, fg } = VARIANTS[variant];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      // Keep the touch target at least 44pt even for small visuals.
      hitSlop={Math.max(0, (44 - size) / 2)}
      style={({ pressed }) => [
        styles.base,
        {
          width: size,
          height: size,
          borderRadius: shape === 'circle' ? size / 2 : Radius.md,
        },
        bg && { backgroundColor: theme[bg] },
        pressed && { opacity: 0.6 },
        disabled && { opacity: 0.3 },
        style,
      ]}
    >
      <Icon name={icon} size={iconSize ?? Math.round(size * 0.5)} color={fg} weight="semibold" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center' },
});

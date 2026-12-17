import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { Icon, type IconName } from '@/components/ui/icon';
import type { ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type IconButtonProps = {
  icon: IconName;
  onPress: () => void;
  accessibilityLabel: string;
  variant?: 'filled' | 'tonal' | 'plain' | 'danger';
  size?: number;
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
  danger: { bg: 'dangerSoft', fg: 'danger' },
};

export function IconButton({
  icon,
  onPress,
  accessibilityLabel,
  variant = 'tonal',
  size = 44,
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
      hitSlop={6}
      style={({ pressed }) => [
        styles.base,
        { width: size, height: size, borderRadius: size / 2 },
        bg && { backgroundColor: theme[bg] },
        pressed && { opacity: 0.7 },
        disabled && { opacity: 0.4 },
        style,
      ]}
    >
      <Icon name={icon} size={Math.round(size * 0.45)} color={fg} weight="semibold" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center' },
});

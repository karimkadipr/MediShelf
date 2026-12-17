import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { Icon, type IconName } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { ControlHeight, Radius, Spacing, type ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/**
 * - primary: near-black fill, the one main action on a screen
 * - secondary: grey fill (Shopify's "Cancel" / "Save" header pills)
 * - destructive: red text on a soft red fill
 * - plain: link-coloured text, no fill
 */
type ButtonVariant = 'primary' | 'secondary' | 'destructive' | 'plain';

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  /** sm: compact pill for headers; md / lg: full buttons. */
  size?: 'sm' | 'md' | 'lg';
  icon?: IconName;
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityHint?: string;
};

const VARIANTS: Record<ButtonVariant, { bg: ThemeColor | null; fg: ThemeColor }> = {
  primary: { bg: 'primary', fg: 'onPrimary' },
  secondary: { bg: 'surfaceAlt', fg: 'text' },
  destructive: { bg: 'dangerSoft', fg: 'danger' },
  plain: { bg: null, fg: 'link' },
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'lg',
  icon,
  disabled,
  loading,
  style,
  accessibilityHint,
}: ButtonProps) {
  const theme = useTheme();
  const { bg, fg } = VARIANTS[variant];
  const inactive = disabled || loading;
  const small = size === 'sm';

  return (
    <Pressable
      onPress={onPress}
      disabled={inactive}
      hitSlop={small ? 6 : undefined}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: inactive, busy: loading }}
      style={({ pressed }) => [
        styles.base,
        small ? styles.sm : { minHeight: ControlHeight[size], borderRadius: Radius.md },
        bg && { backgroundColor: theme[bg] },
        pressed && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={theme[fg]} size="small" />
      ) : (
        <View style={styles.content}>
          {icon && <Icon name={icon} size={small ? 16 : 18} color={fg} weight="semibold" />}
          <Text variant={small ? 'label' : 'headline'} color={fg} numberOfLines={1}>
            {label}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: Spacing.lg },
  sm: {
    minHeight: ControlHeight.sm,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.md + 2,
  },
  content: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs + 2 },
  pressed: { opacity: 0.7 },
  disabled: { opacity: 0.4 },
});

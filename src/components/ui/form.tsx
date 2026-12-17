import {
  Children,
  Fragment,
  isValidElement,
  useImperativeHandle,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
  type Ref,
} from 'react';
import {
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type AccessibilityRole,
  type AccessibilityState,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';

import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { Radius, Spacing, type ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/i18n';

/**
 * Inset grouped forms (iOS Settings / modern Shopify admin): a small heading above a
 * rounded card whose rows are separated by inset hairlines, with a note or error below.
 */
export function FormGroup({
  title,
  accessory,
  footer,
  error,
  children,
  style,
}: {
  title?: string;
  /** Right side of the heading: a count, or a small action. */
  accessory?: ReactNode;
  footer?: ReactNode;
  error?: string;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const theme = useTheme();
  const rows = Children.toArray(children).filter(isValidElement);

  return (
    <View style={[styles.group, style]}>
      {(title || accessory) && (
        <View style={styles.groupHeader}>
          <Text
            variant="footnote"
            weight="600"
            color={error ? 'danger' : 'textSecondary'}
            accessibilityRole="header"
            style={styles.flex}
          >
            {title}
          </Text>
          {typeof accessory === 'string' ? (
            <Text variant="footnote" color="textTertiary" tabular>
              {accessory}
            </Text>
          ) : (
            accessory
          )}
        </View>
      )}
      <View
        style={[
          styles.card,
          { backgroundColor: theme.surface, borderColor: error ? theme.danger : theme.border },
          error && styles.cardError,
        ]}
      >
        {rows.map((row, index) => (
          <Fragment key={row.key ?? index}>
            {index > 0 && <View style={[styles.separator, { backgroundColor: theme.border }]} />}
            {row}
          </Fragment>
        ))}
      </View>
      {(error || footer) && (
        <View style={styles.groupFooter}>
          <FormMessage error={error} hint={footer} />
        </View>
      )}
    </View>
  );
}

/** A plain padded row inside a FormGroup. */
export function FormRow({
  children,
  onPress,
  accessibilityLabel,
  accessibilityHint,
  accessibilityRole,
  accessibilityState,
  style,
}: {
  children: ReactNode;
  onPress?: () => void;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  accessibilityRole?: AccessibilityRole;
  accessibilityState?: AccessibilityState;
  style?: StyleProp<ViewStyle>;
}) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessible={!!accessibilityLabel || undefined}
      accessibilityRole={
        accessibilityRole ?? (onPress && accessibilityLabel ? 'button' : undefined)
      }
      accessibilityState={accessibilityState}
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      style={({ pressed }) => [
        styles.row,
        pressed && onPress && { backgroundColor: theme.surfacePressed },
        style,
      ]}
    >
      {children}
    </Pressable>
  );
}

type FormFieldProps = {
  label: string;
  required?: boolean;
  optional?: boolean;
  error?: string;
  hint?: ReactNode;
  focused?: boolean;
  leading?: ReactNode;
  trailing?: ReactNode;
  onPress?: () => void;
  children: ReactNode;
};

/** Label above value, no box: focus shows as a blue label, errors as a red label and message. */
export function FormField({
  label,
  required,
  optional,
  error,
  hint,
  focused,
  leading,
  trailing,
  onPress,
  children,
}: FormFieldProps) {
  const { t } = useI18n();
  const labelColor: ThemeColor = error ? 'danger' : focused ? 'focus' : 'textSecondary';
  return (
    <FormRow onPress={onPress}>
      {leading}
      <View style={styles.fieldMain}>
        <View style={styles.labelRow}>
          <Text variant="footnote" weight="500" color={labelColor} numberOfLines={1}>
            {label}
            {optional && (
              <Text variant="footnote" color="textTertiary">
                {`  ·  ${t.common.optional}`}
              </Text>
            )}
          </Text>
          {required && <RequiredTag />}
        </View>
        {children}
        <FormMessage error={error} hint={hint} />
      </View>
      {trailing}
    </FormRow>
  );
}

/** Small "Required" pill: the one or two fields a form can't be saved without. */
export function RequiredTag() {
  const theme = useTheme();
  const { t } = useI18n();
  return (
    <View style={[styles.requiredTag, { backgroundColor: theme.warningSoft }]}>
      <Text variant="caption" weight="600" color="warning">
        {t.common.required}
      </Text>
    </View>
  );
}

export type FormInputHandle = ComponentRef<typeof TextInput>;

type FormTextFieldProps = Omit<TextInputProps, 'style'> & {
  label: string;
  required?: boolean;
  optional?: boolean;
  error?: string;
  hint?: ReactNode;
  leading?: ReactNode;
  trailing?: ReactNode;
  ref?: Ref<FormInputHandle | null>;
};

export function FormTextField({
  ref,
  label,
  required,
  optional,
  error,
  hint,
  leading,
  trailing,
  multiline,
  ...inputProps
}: FormTextFieldProps) {
  const inputRef = useRef<FormInputHandle>(null);
  const [focused, setFocused] = useState(false);
  useImperativeHandle(ref, () => inputRef.current as FormInputHandle, []);

  return (
    <FormField
      label={label}
      required={required}
      optional={optional}
      error={error}
      hint={hint}
      focused={focused}
      leading={leading}
      trailing={trailing}
      onPress={() => inputRef.current?.focus()}
    >
      <FormInput
        ref={inputRef}
        {...inputProps}
        multiline={multiline}
        accessibilityLabel={label}
        onFocus={(e) => {
          setFocused(true);
          inputProps.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          inputProps.onBlur?.(e);
        }}
      />
    </FormField>
  );
}

/** The bare borderless input used inside form rows. */
export function FormInput({
  ref,
  multiline,
  ...props
}: Omit<TextInputProps, 'style'> & { ref?: Ref<FormInputHandle | null> }) {
  const theme = useTheme();
  const { isRTL } = useI18n();
  return (
    <TextInput
      ref={ref}
      {...props}
      multiline={multiline}
      placeholderTextColor={theme.textTertiary}
      selectionColor={theme.focus}
      cursorColor={theme.focus}
      maxFontSizeMultiplier={1.6}
      style={[
        styles.input,
        multiline && styles.multiline,
        { color: theme.text, textAlign: isRTL ? 'right' : 'left' },
      ]}
    />
  );
}

export function FormMessage({ error, hint }: { error?: string; hint?: ReactNode }) {
  if (error) {
    return (
      <View style={styles.message} accessibilityLiveRegion="polite">
        <Icon name="error" size={14} color="danger" style={styles.messageIcon} />
        <Text variant="footnote" color="danger" style={styles.flex}>
          {error}
        </Text>
      </View>
    );
  }
  if (!hint) return null;
  return typeof hint === 'string' ? (
    <Text variant="footnote" color="textSecondary">
      {hint}
    </Text>
  ) : (
    <>{hint}</>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  group: { gap: Spacing.sm },
  groupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.xs,
  },
  groupFooter: { paddingHorizontal: Spacing.xs },
  card: {
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  cardError: { borderWidth: 1.5 },
  separator: { height: StyleSheet.hairlineWidth, marginStart: Spacing.lg },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    minHeight: 56,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
  },
  fieldMain: { flex: 1, gap: 3 },
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  requiredTag: { borderRadius: Radius.sm - 2, paddingHorizontal: 6, paddingVertical: 1 },
  input: {
    fontSize: 17,
    lineHeight: 22,
    paddingVertical: 2,
    paddingHorizontal: 0,
    margin: 0,
    minHeight: 26,
  },
  multiline: { minHeight: 66, textAlignVertical: 'top' },
  message: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.xs + 2 },
  messageIcon: { marginTop: 2 },
});

import {
  useImperativeHandle,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
  type Ref,
} from 'react';
import { Pressable, StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type FieldShellProps = {
  label: string;
  optional?: boolean;
  error?: string;
  hint?: ReactNode;
  focused?: boolean;
  onPress?: () => void;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  trailing?: ReactNode;
  children: ReactNode;
};

/**
 * Shopify-style outlined field: the label sits inside the box above the value,
 * with the hint or error underneath. Shared by text inputs and picker fields.
 */
export function FieldShell({
  label,
  optional,
  error,
  hint,
  focused,
  onPress,
  accessibilityLabel,
  accessibilityHint,
  trailing,
  children,
}: FieldShellProps) {
  const theme = useTheme();
  const borderColor = error ? theme.danger : focused ? theme.text : theme.borderStrong;

  return (
    <View style={styles.wrapper}>
      <Pressable
        onPress={onPress}
        disabled={!onPress}
        accessible={!!accessibilityLabel}
        accessibilityRole={accessibilityLabel ? 'button' : undefined}
        accessibilityLabel={accessibilityLabel}
        accessibilityHint={accessibilityHint}
        style={({ pressed }) => [
          styles.box,
          {
            borderColor,
            borderWidth: focused || error ? 2 : 1,
            // Keep the content still when the border thickens.
            padding: focused || error ? 0 : 1,
            backgroundColor: pressed && onPress ? theme.surfacePressed : theme.surface,
          },
        ]}
      >
        <View style={styles.inner}>
          <View style={styles.main}>
            <Text variant="footnote" color={error ? 'danger' : 'textSecondary'} numberOfLines={1}>
              {label}
              {optional && (
                <Text variant="footnote" color="textTertiary">
                  {'  ·  Optional'}
                </Text>
              )}
            </Text>
            {children}
          </View>
          {trailing}
        </View>
      </Pressable>
      <FieldMessage error={error} hint={hint} />
    </View>
  );
}

export type TextFieldHandle = ComponentRef<typeof TextInput>;

type TextFieldProps = Omit<TextInputProps, 'style'> & {
  label: string;
  optional?: boolean;
  error?: string;
  hint?: string;
  ref?: Ref<TextFieldHandle | null>;
};

export function TextField({
  ref,
  label,
  optional,
  error,
  hint,
  multiline,
  ...inputProps
}: TextFieldProps) {
  const theme = useTheme();
  const inputRef = useRef<TextFieldHandle>(null);
  const [focused, setFocused] = useState(false);
  useImperativeHandle(ref, () => inputRef.current as TextFieldHandle, []);

  return (
    <FieldShell
      label={label}
      optional={optional}
      error={error}
      hint={hint}
      focused={focused}
      onPress={() => inputRef.current?.focus()}
    >
      <TextInput
        ref={inputRef}
        {...inputProps}
        multiline={multiline}
        accessibilityLabel={label}
        placeholderTextColor={theme.textTertiary}
        selectionColor={theme.link}
        maxFontSizeMultiplier={1.6}
        onFocus={(e) => {
          setFocused(true);
          inputProps.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          inputProps.onBlur?.(e);
        }}
        style={[styles.input, multiline && styles.multiline, { color: theme.text }]}
      />
    </FieldShell>
  );
}

export function FieldMessage({ error, hint }: { error?: string; hint?: ReactNode }) {
  if (error) {
    return (
      <View style={styles.message} accessibilityLiveRegion="polite">
        <Icon name="error" size={15} color="danger" />
        <Text variant="footnote" color="danger" style={styles.messageText}>
          {error}
        </Text>
      </View>
    );
  }
  if (!hint) return null;
  return typeof hint === 'string' ? (
    <Text variant="footnote" color="textSecondary" style={styles.hint}>
      {hint}
    </Text>
  ) : (
    <View style={styles.hint}>{hint}</View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: Spacing.xs + 2 },
  box: { borderRadius: Radius.md, minHeight: 58 },
  inner: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingHorizontal: Spacing.md + 1,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.sm - 1,
  },
  main: { flex: 1, gap: 1 },
  input: { fontSize: 16, lineHeight: 22, paddingVertical: 2, paddingHorizontal: 0, minHeight: 26 },
  multiline: { minHeight: 88, textAlignVertical: 'top' },
  message: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.xs + 2,
    paddingHorizontal: Spacing.xxs,
  },
  messageText: { flex: 1 },
  hint: { paddingHorizontal: Spacing.xxs },
});

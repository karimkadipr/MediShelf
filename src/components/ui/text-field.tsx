import { useState } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { Text } from '@/components/ui/text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type TextFieldProps = Omit<TextInputProps, 'style'> & {
  label: string;
  required?: boolean;
  error?: string;
  hint?: string;
};

export function TextField({
  label,
  required,
  error,
  hint,
  multiline,
  ...inputProps
}: TextFieldProps) {
  const theme = useTheme();
  const [focused, setFocused] = useState(false);
  const borderColor = error ? theme.danger : focused ? theme.primary : theme.border;

  return (
    <View style={styles.wrapper}>
      <FieldLabel label={label} required={required} />
      <TextInput
        {...inputProps}
        multiline={multiline}
        accessibilityLabel={label}
        placeholderTextColor={theme.textTertiary}
        onFocus={(e) => {
          setFocused(true);
          inputProps.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          inputProps.onBlur?.(e);
        }}
        style={[
          styles.input,
          multiline && styles.multiline,
          { color: theme.text, backgroundColor: theme.surface, borderColor },
        ]}
      />
      <FieldMessage error={error} hint={hint} />
    </View>
  );
}

export function FieldLabel({ label, required }: { label: string; required?: boolean }) {
  return (
    <Text variant="subhead" weight="600" color="textSecondary">
      {label}
      {required && (
        <Text variant="subhead" color="danger">
          {' '}
          *
        </Text>
      )}
    </Text>
  );
}

export function FieldMessage({ error, hint }: { error?: string; hint?: string }) {
  if (error) {
    return (
      <Text variant="footnote" color="danger" accessibilityLiveRegion="polite">
        {error}
      </Text>
    );
  }
  if (hint) {
    return (
      <Text variant="footnote" color="textTertiary">
        {hint}
      </Text>
    );
  }
  return null;
}

const styles = StyleSheet.create({
  wrapper: { gap: Spacing.xs + 2 },
  input: {
    minHeight: 50,
    borderWidth: 1.5,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md + 2,
    paddingVertical: Spacing.md,
    fontSize: 16,
  },
  multiline: { minHeight: 110, textAlignVertical: 'top' },
});

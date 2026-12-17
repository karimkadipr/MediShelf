import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { Platform, StyleSheet, TextInput, View } from 'react-native';

import { IconButton } from '@/components/ui/icon-button';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type QuantityStepperProps = {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  /** Allow typing the number directly. */
  editable?: boolean;
  label?: string;
};

const MAX_QUANTITY = 999_999;

export function QuantityStepper({
  value,
  onChange,
  min = 0,
  max = MAX_QUANTITY,
  editable = true,
  label = 'Quantity',
}: QuantityStepperProps) {
  const theme = useTheme();
  const [draft, setDraft] = useState<string | null>(null);

  const step = (delta: number) => {
    const next = Math.min(max, Math.max(min, value + delta));
    if (next === value) return;
    if (Platform.OS !== 'web') void Haptics.selectionAsync();
    onChange(next);
  };

  const commitDraft = () => {
    if (draft === null) return;
    const parsed = parseInt(draft, 10);
    if (!Number.isNaN(parsed)) onChange(Math.min(max, Math.max(min, parsed)));
    setDraft(null);
  };

  return (
    <View
      style={[styles.container, { backgroundColor: theme.surface, borderColor: theme.border }]}
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ now: value, min, max }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => step(e.nativeEvent.actionName === 'increment' ? 1 : -1)}
    >
      <IconButton
        icon="remove"
        variant="tonal"
        size={40}
        onPress={() => step(-1)}
        disabled={value <= min}
        accessibilityLabel={`Decrease ${label.toLowerCase()}`}
      />
      <TextInput
        value={draft ?? String(value)}
        onChangeText={(text) => setDraft(text.replace(/[^0-9]/g, ''))}
        onFocus={() => setDraft(String(value))}
        onBlur={commitDraft}
        onSubmitEditing={commitDraft}
        editable={editable}
        keyboardType="number-pad"
        returnKeyType="done"
        selectTextOnFocus
        maxLength={6}
        style={[styles.input, { color: theme.text }]}
        accessibilityLabel={`${label} value`}
      />
      <IconButton
        icon="add"
        variant="tonal"
        size={40}
        onPress={() => step(1)}
        disabled={value >= max}
        accessibilityLabel={`Increase ${label.toLowerCase()}`}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    padding: Spacing.xs + 1,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    alignSelf: 'flex-start',
  },
  input: {
    minWidth: 64,
    textAlign: 'center',
    fontSize: 18,
    fontWeight: '600',
    paddingVertical: 0,
    fontVariant: ['tabular-nums'],
  },
});

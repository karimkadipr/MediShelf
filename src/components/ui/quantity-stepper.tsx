import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { Platform, StyleSheet, TextInput, View } from 'react-native';

import { IconButton } from '@/components/ui/icon-button';
import { ControlHeight, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/i18n';

type QuantityStepperProps = {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  label?: string;
};

const MAX_QUANTITY = 999_999;

/** Shopify inventory stepper: − [ value ] + with a tappable, editable value pill. */
export function QuantityStepper({
  value,
  onChange,
  min = 0,
  max = MAX_QUANTITY,
  label: labelProp,
}: QuantityStepperProps) {
  const theme = useTheme();
  const { t } = useI18n();
  const label = labelProp ?? t.form.quantity;
  const [draft, setDraft] = useState<string | null>(null);

  const step = (delta: number) => {
    const next = Math.min(max, Math.max(min, value + delta));
    if (next === value) return;
    if (Platform.OS !== 'web') void Haptics.selectionAsync();
    onChange(next);
  };

  // Every keystroke updates the value right away, so tapping Save while the
  // field still has focus (no blur yet) never loses the number just typed.
  const changeDraft = (text: string) => {
    const digits = text.replace(/[^0-9]/g, '');
    setDraft(digits);
    const parsed = parseInt(digits, 10);
    if (!Number.isNaN(parsed)) onChange(Math.min(max, Math.max(min, parsed)));
  };

  const commitDraft = () => setDraft(null);

  return (
    <View
      style={styles.container}
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ now: value, min, max }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => step(e.nativeEvent.actionName === 'increment' ? 1 : -1)}
    >
      <IconButton
        icon="remove"
        variant="plain"
        size={40}
        iconSize={20}
        onPress={() => step(-1)}
        disabled={value <= min}
        accessibilityLabel={t.form.decrease(label)}
      />
      <TextInput
        value={draft ?? String(value)}
        onChangeText={changeDraft}
        onFocus={() => setDraft(String(value))}
        onBlur={commitDraft}
        onSubmitEditing={commitDraft}
        keyboardType="number-pad"
        returnKeyType="done"
        selectTextOnFocus
        maxLength={6}
        maxFontSizeMultiplier={1.4}
        selectionColor={theme.link}
        style={[styles.input, { color: theme.text, backgroundColor: theme.surfaceAlt }]}
        accessibilityLabel={t.form.valueOf(label)}
      />
      <IconButton
        icon="add"
        variant="plain"
        size={40}
        iconSize={20}
        onPress={() => step(1)}
        disabled={value >= max}
        accessibilityLabel={t.form.increase(label)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xxs },
  input: {
    minWidth: 76,
    height: ControlHeight.sm,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.md,
    paddingVertical: 0,
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
});

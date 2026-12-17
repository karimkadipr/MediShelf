import { DateTimePicker } from '@expo/ui/community/datetime-picker';
import { useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { FieldLabel, FieldMessage } from '@/components/ui/text-field';
import { Radius, Spacing } from '@/constants/theme';
import { useToday } from '@/features/drugs/hooks';
import { describeExpiry, getDrugStatus } from '@/features/drugs/status';
import { addDays, formatDate, parseISODate, toISODate } from '@/lib/dates';
import { useIsDark, useTheme } from '@/hooks/use-theme';

type ExpiryDateFieldProps = {
  value: string | null;
  onChange: (iso: string) => void;
  error?: string;
};

export function ExpiryDateField({ value, onChange, error }: ExpiryDateFieldProps) {
  const theme = useTheme();
  const isDark = useIsDark();
  const today = useToday();
  const [open, setOpen] = useState(false);
  // Sensible starting point for a new drug: one year from today.
  const initial = value ? parseISODate(value) : addDays(today, 365);
  const [draft, setDraft] = useState<Date>(initial);

  const status = value
    ? getDrugStatus({ name: '', expirationDate: value, quantity: 999 }, today)
    : null;
  const hintColor =
    status === 'expired' ? 'danger' : status === 'expiringSoon' ? 'warning' : 'textSecondary';

  const openPicker = () => {
    setDraft(initial);
    setOpen(true);
  };

  return (
    <View style={styles.wrapper}>
      <FieldLabel label="Expiration date" required />
      <Pressable
        onPress={openPicker}
        accessibilityRole="button"
        accessibilityLabel={`Expiration date, ${value ? formatDate(value) : 'not set'}`}
        accessibilityHint="Opens a date picker"
        style={({ pressed }) => [
          styles.field,
          {
            backgroundColor: theme.surface,
            borderColor: error ? theme.danger : open ? theme.primary : theme.border,
          },
          pressed && { opacity: 0.8 },
        ]}
      >
        <Icon name="calendar" size={20} color="textSecondary" />
        <Text variant="body" color={value ? 'text' : 'textTertiary'} style={styles.value}>
          {value ? formatDate(value) : 'Select date'}
        </Text>
        <Icon name="chevronDown" size={16} color="textTertiary" />
      </Pressable>
      {value && !error ? (
        <Text variant="footnote" color={hintColor}>
          {describeExpiry(value, today)}
        </Text>
      ) : (
        <FieldMessage error={error} />
      )}

      {open && Platform.OS === 'android' && (
        <DateTimePicker
          value={draft}
          mode="date"
          presentation="dialog"
          accentColor={theme.primary}
          onValueChange={(_, date) => {
            setOpen(false);
            onChange(toISODate(date));
          }}
          onDismiss={() => setOpen(false)}
        />
      )}

      {Platform.OS !== 'android' && (
        <Modal
          visible={open}
          transparent
          animationType="fade"
          onRequestClose={() => setOpen(false)}
          supportedOrientations={['portrait', 'landscape']}
        >
          <Pressable
            style={[styles.backdrop, { backgroundColor: theme.backdrop }]}
            onPress={() => setOpen(false)}
            accessibilityLabel="Close date picker"
          >
            <Pressable
              onPress={() => {}}
              accessible={false}
              style={[styles.sheet, { backgroundColor: theme.surface }]}
            >
              <Text variant="headline" align="center">
                Expiration date
              </Text>
              <DateTimePicker
                value={draft}
                mode="date"
                display="inline"
                accentColor={theme.primary}
                themeVariant={isDark ? 'dark' : 'light'}
                onValueChange={(_, date) => setDraft(date)}
                style={styles.inlinePicker}
              />
              <View style={styles.sheetActions}>
                <Button
                  label="Cancel"
                  variant="secondary"
                  size="md"
                  style={styles.flex}
                  onPress={() => setOpen(false)}
                />
                <Button
                  label="Done"
                  size="md"
                  style={styles.flex}
                  onPress={() => {
                    setOpen(false);
                    onChange(toISODate(draft));
                  }}
                />
              </View>
            </Pressable>
          </Pressable>
        </Modal>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: Spacing.xs + 2 },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    minHeight: 50,
    borderWidth: 1.5,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md + 2,
  },
  value: { flex: 1 },
  flex: { flex: 1 },
  backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.lg },
  sheet: {
    width: '100%',
    maxWidth: 400,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  inlinePicker: { width: '100%' },
  sheetActions: { flexDirection: 'row', gap: Spacing.sm },
});

import { DateTimePicker } from '@expo/ui/community/datetime-picker';
import { useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';

import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { FieldShell } from '@/components/ui/text-field';
import { Radius, Spacing, type ThemeColor } from '@/constants/theme';
import { STATUS_TONES } from '@/features/drugs/components/status-pill';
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
  const hintColor: ThemeColor =
    status === 'expired' || status === 'expiringSoon' ? STATUS_TONES[status].fg : 'textSecondary';

  const openPicker = () => {
    setDraft(initial);
    setOpen(true);
  };

  return (
    <>
      <FieldShell
        label="Expiration date"
        error={error}
        focused={open}
        onPress={openPicker}
        accessibilityLabel={`Expiration date, ${value ? formatDate(value) : 'not set'}`}
        accessibilityHint="Opens a date picker"
        hint={
          value ? (
            <Text variant="footnote" color={hintColor}>
              {describeExpiry(value, today)}
            </Text>
          ) : undefined
        }
        trailing={<Icon name="calendar" size={20} color="textSecondary" />}
      >
        <Text variant="body" color={value ? 'text' : 'textTertiary'} style={styles.value}>
          {value ? formatDate(value) : 'Choose a date'}
        </Text>
      </FieldShell>

      {open && Platform.OS === 'android' && (
        <DateTimePicker
          value={draft}
          mode="date"
          presentation="dialog"
          accentColor={theme.text}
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
          <View style={styles.root}>
            <Animated.View entering={FadeIn.duration(180)} style={StyleSheet.absoluteFill}>
              <Pressable
                style={[StyleSheet.absoluteFill, { backgroundColor: theme.backdrop }]}
                onPress={() => setOpen(false)}
                accessibilityRole="button"
                accessibilityLabel="Close date picker"
              />
            </Animated.View>
            <Animated.View
              entering={ZoomIn.duration(180)}
              accessibilityViewIsModal
              style={[styles.card, { backgroundColor: theme.surface }]}
            >
              <Text variant="headline" align="center">
                Expiration date
              </Text>
              <DateTimePicker
                value={draft}
                mode="date"
                display="inline"
                accentColor={theme.text}
                themeVariant={isDark ? 'dark' : 'light'}
                onValueChange={(_, date) => setDraft(date)}
                style={styles.inlinePicker}
              />
              <View style={styles.actions}>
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
            </Animated.View>
          </View>
        </Modal>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  value: { paddingVertical: 2 },
  flex: { flex: 1 },
  root: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.lg },
  card: {
    width: '100%',
    maxWidth: 400,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  inlinePicker: { width: '100%' },
  actions: { flexDirection: 'row', gap: Spacing.sm },
});

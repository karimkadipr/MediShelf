import { DateTimePicker } from '@expo/ui/community/datetime-picker';
import { useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';

import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { Radius, Spacing } from '@/constants/theme';
import { toISODate } from '@/lib/dates';
import { useIsDark, useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/i18n';

type ExpiryPickerProps = {
  open: boolean;
  /** Date the calendar opens on. */
  initial: Date;
  onClose: () => void;
  onPick: (iso: string) => void;
};

/** Native date dialog on Android; inline calendar in a centred card on iOS. */
export function ExpiryPicker({ open, initial, onClose, onPick }: ExpiryPickerProps) {
  const theme = useTheme();
  const isDark = useIsDark();
  const { t, direction } = useI18n();
  const [draft, setDraft] = useState<Date>(initial);
  const [wasOpen, setWasOpen] = useState(open);

  // Reset the draft each time the picker opens.
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setDraft(initial);
  }

  if (Platform.OS === 'android') {
    if (!open) return null;
    return (
      <DateTimePicker
        value={initial}
        mode="date"
        presentation="dialog"
        accentColor={theme.text}
        onValueChange={(_, date) => {
          onClose();
          onPick(toISODate(date));
        }}
        onDismiss={onClose}
      />
    );
  }

  return (
    <Modal
      visible={open}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      supportedOrientations={['portrait', 'landscape']}
    >
      <View style={[styles.root, { direction }]}>
        <Animated.View entering={FadeIn.duration(180)} style={StyleSheet.absoluteFill}>
          <Pressable
            style={[StyleSheet.absoluteFill, { backgroundColor: theme.backdrop }]}
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel={t.expiryField.closePicker}
          />
        </Animated.View>
        <Animated.View
          entering={ZoomIn.duration(180)}
          accessibilityViewIsModal
          style={[styles.card, { backgroundColor: theme.surface }]}
        >
          <Text variant="headline" align="center">
            {t.expiryField.label}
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
              label={t.common.cancel}
              variant="secondary"
              size="md"
              style={styles.flex}
              onPress={onClose}
            />
            <Button
              label={t.common.done}
              size="md"
              style={styles.flex}
              onPress={() => {
                onClose();
                onPick(toISODate(draft));
              }}
            />
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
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

import { useRef } from 'react';
import { Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, type IconName } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { Radius, Spacing } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';
import { useTheme } from '@/hooks/use-theme';

export type SheetOption = {
  key: string;
  label: string;
  icon?: IconName;
  selected?: boolean;
  destructive?: boolean;
};

type OptionSheetProps = {
  visible: boolean;
  title?: string;
  options: SheetOption[];
  onSelect: (key: string) => void;
  onClose: () => void;
};

/** Cross-platform action sheet: bottom sheet on phones, centered card on tablets. */
export function OptionSheet({ visible, title, options, onSelect, onClose }: OptionSheetProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { isTablet } = useLayout();
  // iOS can't present another controller (image picker, alert) while this modal is
  // still animating out, so the selection is delivered once it has fully dismissed.
  const pendingKey = useRef<string | null>(null);

  const choose = (key: string) => {
    if (Platform.OS === 'ios') {
      pendingKey.current = key;
      onClose();
    } else {
      onClose();
      onSelect(key);
    }
  };

  const handleDismiss = () => {
    const key = pendingKey.current;
    pendingKey.current = null;
    if (key) onSelect(key);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      onDismiss={handleDismiss}
      statusBarTranslucent
      navigationBarTranslucent
      supportedOrientations={['portrait', 'landscape']}
    >
      <Pressable
        style={[
          styles.backdrop,
          { backgroundColor: theme.backdrop },
          isTablet ? styles.centered : { justifyContent: 'flex-end' },
        ]}
        onPress={onClose}
        accessibilityLabel="Close"
      >
        <Pressable
          // Swallow presses so tapping the card doesn't close it.
          onPress={() => {}}
          accessible={false}
          style={[
            styles.card,
            { backgroundColor: theme.surface },
            isTablet
              ? styles.tabletCard
              : {
                  paddingBottom: Math.max(insets.bottom, Spacing.xl) + Spacing.sm,
                  ...styles.phoneCard,
                },
          ]}
        >
          {title && (
            <Text variant="footnote" weight="600" color="textSecondary" style={styles.title}>
              {title}
            </Text>
          )}
          {options.map((option) => {
            const color = option.destructive ? 'danger' : 'text';
            return (
              <Pressable
                key={option.key}
                onPress={() => choose(option.key)}
                accessibilityRole="button"
                accessibilityState={{ selected: option.selected }}
                style={({ pressed }) => [
                  styles.row,
                  pressed && { backgroundColor: theme.surfacePressed },
                ]}
              >
                {option.icon && <Icon name={option.icon} size={20} color={color} />}
                <Text variant="body" weight="500" color={color} style={styles.rowLabel}>
                  {option.label}
                </Text>
                {option.selected && <Icon name="check" size={18} color="primary" weight="bold" />}
              </Pressable>
            );
          })}
          <View style={[styles.divider, { backgroundColor: theme.border }]} />
          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.row,
              pressed && { backgroundColor: theme.surfacePressed },
            ]}
          >
            <Text
              variant="body"
              weight="600"
              color="textSecondary"
              align="center"
              style={styles.rowLabel}
            >
              Cancel
            </Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1 },
  centered: { justifyContent: 'center', alignItems: 'center' },
  card: { overflow: 'hidden', paddingTop: Spacing.sm },
  phoneCard: { borderTopLeftRadius: Radius.xl, borderTopRightRadius: Radius.xl },
  tabletCard: { width: 380, borderRadius: Radius.xl, paddingBottom: Spacing.sm },
  title: { paddingHorizontal: Spacing.xl, paddingVertical: Spacing.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    minHeight: 52,
    paddingHorizontal: Spacing.xl,
  },
  rowLabel: { flex: 1 },
  divider: { height: StyleSheet.hairlineWidth, marginVertical: Spacing.xs },
});

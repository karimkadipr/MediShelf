import { useRef } from 'react';
import { Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, SlideInDown, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, type IconName } from '@/components/ui/icon';
import { IconButton } from '@/components/ui/icon-button';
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

/**
 * Shopify-style sheet: grabber, title with a close button, then full-width rows.
 * Bottom sheet on phones, centred card on tablets.
 */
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
      <View style={[styles.root, isTablet ? styles.centered : styles.bottom]}>
        <Animated.View entering={FadeIn.duration(180)} style={StyleSheet.absoluteFill}>
          <Pressable
            style={[StyleSheet.absoluteFill, { backgroundColor: theme.backdrop }]}
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Close"
          />
        </Animated.View>

        <Animated.View
          entering={
            isTablet ? ZoomIn.duration(180) : SlideInDown.springify().damping(24).stiffness(260)
          }
          accessibilityViewIsModal
          style={[
            styles.card,
            { backgroundColor: theme.surface },
            isTablet
              ? styles.tabletCard
              : [
                  styles.phoneCard,
                  { paddingBottom: Math.max(insets.bottom, Spacing.lg) + Spacing.sm },
                ],
          ]}
        >
          {!isTablet && <View style={[styles.grabber, { backgroundColor: theme.borderStrong }]} />}
          <View style={styles.header}>
            <Text variant="headline" style={styles.title} accessibilityRole="header">
              {title}
            </Text>
            <IconButton icon="close" size={30} onPress={onClose} accessibilityLabel="Close" />
          </View>

          {options.map((option, index) => (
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
              {index > 0 && (
                <View
                  style={[
                    styles.separator,
                    { backgroundColor: theme.border, left: option.icon ? 56 : Spacing.xl },
                  ]}
                />
              )}
              {option.icon && (
                <Icon
                  name={option.icon}
                  size={20}
                  color={option.destructive ? 'danger' : 'textSecondary'}
                />
              )}
              <Text
                variant="body"
                weight={option.selected ? '600' : '400'}
                color={option.destructive ? 'danger' : 'text'}
                style={styles.rowLabel}
              >
                {option.label}
              </Text>
              {option.selected && <Icon name="check" size={18} color="text" weight="bold" />}
            </Pressable>
          ))}
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  bottom: { justifyContent: 'flex-end' },
  centered: { justifyContent: 'center', alignItems: 'center', padding: Spacing.xl },
  card: { overflow: 'hidden' },
  phoneCard: { borderTopLeftRadius: Radius.xl, borderTopRightRadius: Radius.xl },
  tabletCard: { width: 400, borderRadius: Radius.xl, paddingBottom: Spacing.sm },
  grabber: {
    alignSelf: 'center',
    width: 36,
    height: 5,
    borderRadius: 3,
    marginTop: Spacing.sm,
    opacity: 0.6,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: Spacing.xl,
    paddingRight: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm,
  },
  title: { flex: 1 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.lg,
    minHeight: 54,
    paddingHorizontal: Spacing.xl,
  },
  separator: { position: 'absolute', top: 0, right: 0, height: StyleSheet.hairlineWidth },
  rowLabel: { flex: 1 },
});

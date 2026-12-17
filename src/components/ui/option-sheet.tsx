import { useEffect, useRef, useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { Icon, type IconName } from '@/components/ui/icon';
import { IconButton } from '@/components/ui/icon-button';
import { Text } from '@/components/ui/text';
import { Radius, Spacing } from '@/constants/theme';
import { useLayout } from '@/hooks/use-layout';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/i18n';

export type SheetOption = {
  key: string;
  label: string;
  icon?: IconName;
  /** Secondary text at the end of the row, e.g. a count. */
  detail?: string;
  selected?: boolean;
  destructive?: boolean;
};

// The standard sheet curve: fast start, long gentle stop, no overshoot.
const SHEET_EASING = Easing.bezier(0.32, 0.72, 0, 1);
const OPEN = { duration: 320, easing: SHEET_EASING };
const CLOSE = { duration: 240, easing: SHEET_EASING };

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
  const { t, direction } = useI18n();
  // iOS can't present another controller (image picker, alert) while this modal is
  // still animating out, so the selection is delivered once it has fully dismissed.
  const pendingKey = useRef<string | null>(null);

  // The modal stays mounted while the sheet slides out, then unmounts.
  const [mounted, setMounted] = useState(visible);
  if (visible && !mounted) setMounted(true);
  // 0 = hidden, 1 = open. Animated on the UI thread, so it stays smooth if JS is busy.
  const progress = useSharedValue(0);
  const sheetHeight = useSharedValue(0);

  useEffect(() => {
    if (!mounted) return;
    if (visible) {
      // On first open the height isn't known yet; onLayout starts the slide instead.
      if (sheetHeight.get() > 0) progress.set(withTiming(1, OPEN));
    } else {
      progress.set(
        withTiming(0, CLOSE, (finished) => {
          if (finished) scheduleOnRN(setMounted, false);
        }),
      );
    }
  }, [visible, mounted, progress, sheetHeight]);

  const onSheetLayout = (event: LayoutChangeEvent) => {
    const firstLayout = sheetHeight.get() === 0;
    sheetHeight.set(event.nativeEvent.layout.height);
    if (firstLayout && visible) progress.set(withTiming(1, OPEN));
  };

  const backdropStyle = useAnimatedStyle(() => ({ opacity: progress.get() }));
  const sheetStyle = useAnimatedStyle(() => {
    const p = progress.get();
    if (isTablet) return { opacity: p, transform: [{ scale: 0.96 + 0.04 * p }] };
    const height = sheetHeight.get();
    // Hidden until measured, so it never flashes in place before sliding.
    return { opacity: height === 0 ? 0 : 1, transform: [{ translateY: (1 - p) * height }] };
  });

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
      visible={mounted}
      transparent
      animationType="none"
      onRequestClose={onClose}
      onDismiss={handleDismiss}
      statusBarTranslucent
      navigationBarTranslucent
      supportedOrientations={['portrait', 'landscape']}
    >
      {/* A modal is a separate native window: it doesn't inherit the app's direction. */}
      <View
        style={[styles.root, isTablet ? styles.centered : styles.bottom, { direction }]}
        pointerEvents={visible ? 'auto' : 'none'}
      >
        <Animated.View style={[StyleSheet.absoluteFill, backdropStyle]}>
          <Pressable
            style={[StyleSheet.absoluteFill, { backgroundColor: theme.backdrop }]}
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel={t.common.close}
          />
        </Animated.View>

        <Animated.View
          onLayout={onSheetLayout}
          accessibilityViewIsModal
          style={[
            sheetStyle,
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
            <IconButton
              icon="close"
              size={30}
              onPress={onClose}
              accessibilityLabel={t.common.close}
            />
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
                    { backgroundColor: theme.border, start: option.icon ? 56 : Spacing.xl },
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
              {option.detail !== undefined && (
                <Text variant="subhead" color="textTertiary" tabular>
                  {option.detail}
                </Text>
              )}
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
    paddingStart: Spacing.xl,
    paddingEnd: Spacing.lg,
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
  separator: { position: 'absolute', top: 0, end: 0, height: StyleSheet.hairlineWidth },
  rowLabel: { flex: 1 },
});

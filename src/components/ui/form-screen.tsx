import { useState, type ComponentRef, type ReactNode, type Ref } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ScreenHeader } from '@/components/ui/screen-header';
import { Text } from '@/components/ui/text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type FormScrollHandle = ComponentRef<typeof ScrollView>;

type FormScreenProps = {
  title: string;
  left: ReactNode;
  right: ReactNode;
  /** Shown as a red banner above the first group. */
  errorSummary?: string;
  children: ReactNode;
  scrollRef?: Ref<FormScrollHandle | null>;
};

/** Modal form layout: header with Cancel / Save, then inset groups on the grey canvas. */
export function FormScreen({
  title,
  left,
  right,
  errorSummary,
  children,
  scrollRef,
}: FormScreenProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [scrolled, setScrolled] = useState(false);

  return (
    <View style={[styles.flex, { backgroundColor: theme.background }]}>
      <ScreenHeader
        // iOS modals are sheets below the status bar; Android modals are full screen.
        topInset={Platform.OS === 'ios' ? Spacing.xs : insets.top}
        title={title}
        tone="canvas"
        bordered={scrolled}
        left={left}
        right={right}
      />
      <KeyboardAvoidingView style={styles.flex} behavior="padding">
        <ScrollView
          ref={scrollRef}
          style={styles.flex}
          contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.xxxl }]}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          scrollEventThrottle={16}
          onScroll={(e) => {
            const next = e.nativeEvent.contentOffset.y > 4;
            if (next !== scrolled) setScrolled(next);
          }}
        >
          {errorSummary && (
            <View
              style={[styles.errorSummary, { backgroundColor: theme.dangerSoft }]}
              accessibilityLiveRegion="polite"
            >
              <Text variant="subhead" weight="600" color="danger">
                {errorSummary}
              </Text>
            </View>
          )}
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
    gap: Spacing.xl,
  },
  errorSummary: {
    borderRadius: Radius.md,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
  },
});

import Constants from 'expo-constants';
import { router } from 'expo-router';
import { Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { FormGroup, FormRow } from '@/components/ui/form';
import { Icon, type IconName } from '@/components/ui/icon';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Text } from '@/components/ui/text';
import { Spacing } from '@/constants/theme';
import { useCategories } from '@/features/categories/hooks';
import { LanguageList } from '@/features/settings/language-list';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/i18n';

export default function SettingsScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { t } = useI18n();
  const version = Constants.expoConfig?.version ?? '1.0.0';
  const { categories } = useCategories();

  return (
    <View style={[styles.flex, { backgroundColor: theme.background }]}>
      <ScreenHeader
        // iOS modals are sheets below the status bar; Android modals are full screen.
        topInset={Platform.OS === 'ios' ? Spacing.xs : insets.top}
        title={t.settings.title}
        tone="canvas"
        right={<Button label={t.common.done} size="sm" onPress={() => router.back()} />}
      />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.xxxl }]}
      >
        <LanguageList title={t.settings.language} />

        <FormGroup title={t.categories.title}>
          <FormRow
            onPress={() => router.push('/categories')}
            accessibilityLabel={t.categories.manage}
          >
            <View style={[styles.rowIcon, { backgroundColor: theme.surfaceAlt }]}>
              <Icon name="tag" size={18} color="textSecondary" />
            </View>
            <Text variant="body" style={styles.flex}>
              {t.categories.manage}
            </Text>
            <Text variant="body" color="textSecondary" tabular>
              {categories.length}
            </Text>
            <Icon name="chevronRight" size={14} color="textTertiary" />
          </FormRow>
        </FormGroup>

        <FormGroup title={t.settings.about} footer={t.settings.privacyNote}>
          <InfoRow icon="pill" label="MediShelf" value={version} valueLabel={t.settings.version} />
          <InfoRow icon="lock" label={t.settings.storage} value={t.settings.storageValue} />
        </FormGroup>
      </ScrollView>
    </View>
  );
}

function InfoRow({
  icon,
  label,
  value,
  valueLabel,
}: {
  icon: IconName;
  label: string;
  value: string;
  valueLabel?: string;
}) {
  const theme = useTheme();
  return (
    <FormRow>
      <View style={[styles.rowIcon, { backgroundColor: theme.surfaceAlt }]}>
        <Icon name={icon} size={18} color="textSecondary" />
      </View>
      <Text variant="body" style={styles.flex}>
        {label}
      </Text>
      <Text
        variant="body"
        color="textSecondary"
        tabular
        accessibilityLabel={valueLabel && `${valueLabel} ${value}`}
      >
        {value}
      </Text>
    </FormRow>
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
  rowIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

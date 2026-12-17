import { Image } from 'expo-image';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { Icon, type IconName } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { Radius, Spacing, type ThemeColor } from '@/constants/theme';
import { LanguageList } from '@/features/settings/language-list';
import { useTheme } from '@/hooks/use-theme';
import { completeOnboarding, LANGUAGES, useI18n } from '@/i18n';
import { ar } from '@/i18n/strings/ar';
import { en } from '@/i18n/strings/en';
import { fr } from '@/i18n/strings/fr';

const APP_ICON = require('../../assets/images/icon.png');

/** The "choose your language" prompt in every language, so anyone can read one. */
const LANGUAGE_PROMPTS = {
  ar: ar.onboarding.languageTitle,
  fr: fr.onboarding.languageTitle,
  en: en.onboarding.languageTitle,
};

const FEATURE_STYLE: { icon: IconName; fg: ThemeColor; bg: ThemeColor }[] = [
  { icon: 'clock', fg: 'warning', bg: 'warningSoft' },
  { icon: 'search', fg: 'info', bg: 'infoSoft' },
  { icon: 'lock', fg: 'success', bg: 'successSoft' },
];

const TOTAL_STEPS = 2;

/** First launch: pick a language (applied live, including right-to-left), then a short welcome. */
export default function OnboardingScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { t, locale } = useI18n();
  const [step, setStep] = useState(0);

  const otherPrompts = LANGUAGES.filter((l) => l.code !== locale)
    .map((l) => LANGUAGE_PROMPTS[l.code])
    .join('  ·  ');

  return (
    <View style={[styles.flex, { backgroundColor: theme.background }]}>
      <ScrollView
        style={styles.flex}
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + Spacing.xxl, paddingBottom: Spacing.xl },
        ]}
      >
        <View style={styles.dots} accessibilityLabel={t.onboarding.step(step + 1, TOTAL_STEPS)}>
          {Array.from({ length: TOTAL_STEPS }, (_, i) => (
            <View
              key={i}
              style={[
                styles.dot,
                i === step
                  ? [styles.dotActive, { backgroundColor: theme.text }]
                  : { backgroundColor: theme.borderStrong },
              ]}
            />
          ))}
        </View>

        {step === 0 ? (
          <Animated.View key="language" entering={FadeIn.duration(220)} style={styles.step}>
            <Image source={APP_ICON} style={styles.icon} accessibilityIgnoresInvertColors />
            <View style={styles.heading}>
              <Text variant="largeTitle" align="center" accessibilityRole="header">
                {t.onboarding.languageTitle}
              </Text>
              <Text variant="subhead" color="textTertiary" align="center">
                {otherPrompts}
              </Text>
            </View>
            <View style={styles.block}>
              <LanguageList />
              <Text variant="footnote" color="textSecondary" align="center">
                {t.onboarding.languageSubtitle}
              </Text>
            </View>
          </Animated.View>
        ) : (
          <Animated.View key="welcome" entering={FadeIn.duration(220)} style={styles.step}>
            <Image source={APP_ICON} style={styles.icon} accessibilityIgnoresInvertColors />
            <View style={styles.heading}>
              <Text variant="largeTitle" align="center" accessibilityRole="header">
                {t.onboarding.welcomeTitle}
              </Text>
              <Text variant="body" color="textSecondary" align="center">
                {t.onboarding.welcomeSubtitle}
              </Text>
            </View>
            <View
              style={[
                styles.features,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}
            >
              {t.onboarding.features.map((feature, i) => (
                <Animated.View
                  key={feature.title}
                  entering={FadeInDown.delay(80 + i * 70).duration(260)}
                  style={styles.feature}
                >
                  <View
                    style={[styles.featureIcon, { backgroundColor: theme[FEATURE_STYLE[i].bg] }]}
                  >
                    <Icon name={FEATURE_STYLE[i].icon} size={22} color={FEATURE_STYLE[i].fg} />
                  </View>
                  <View style={styles.flex}>
                    <Text variant="headline">{feature.title}</Text>
                    <Text variant="subhead" color="textSecondary">
                      {feature.body}
                    </Text>
                  </View>
                </Animated.View>
              ))}
            </View>
          </Animated.View>
        )}
      </ScrollView>

      <View
        style={[
          styles.footer,
          { paddingBottom: insets.bottom + Spacing.lg, borderTopColor: theme.border },
        ]}
      >
        <View style={styles.footerInner}>
          {step === 0 ? (
            <Button label={t.onboarding.continue} onPress={() => setStep(1)} />
          ) : (
            <>
              <Button label={t.onboarding.getStarted} onPress={completeOnboarding} />
              <Button
                label={t.onboarding.back}
                variant="plain"
                size="md"
                onPress={() => setStep(0)}
              />
            </>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: {
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
    paddingHorizontal: Spacing.lg,
    gap: Spacing.xl,
  },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  dotActive: { width: 20 },
  step: { gap: Spacing.xl, alignItems: 'stretch' },
  icon: {
    width: 88,
    height: 88,
    borderRadius: 22,
    alignSelf: 'center',
  },
  heading: { gap: Spacing.sm },
  block: { gap: Spacing.md },
  features: {
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    padding: Spacing.lg,
    gap: Spacing.xl,
  },
  feature: { flexDirection: 'row', gap: Spacing.md, alignItems: 'flex-start' },
  featureIcon: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {
    paddingTop: Spacing.md,
    paddingHorizontal: Spacing.lg,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  footerInner: { width: '100%', maxWidth: 520, alignSelf: 'center', gap: Spacing.xs },
});

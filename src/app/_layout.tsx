import { DarkTheme, DefaultTheme, LocaleProvider, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { EmptyState } from '@/components/ui/empty-state';
import { DATABASE_NAME, migrateDatabase } from '@/db/migrations';
import { useIsDark, useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/i18n';

void SplashScreen.preventAutoHideAsync();
SplashScreen.setOptions({ fade: true, duration: 300 });

/** Rendered only once the database is open and migrated. */
function HideSplashWhenReady() {
  useEffect(() => {
    void SplashScreen.hideAsync();
  }, []);
  return null;
}

export default function RootLayout() {
  const isDark = useIsDark();
  const colors = useTheme();
  const { t, direction, onboarded } = useI18n();
  const [dbError, setDbError] = useState<Error | null>(null);

  const base = isDark ? DarkTheme : DefaultTheme;
  const navigationTheme = {
    ...base,
    colors: {
      ...base.colors,
      primary: colors.primary,
      background: colors.background,
      card: colors.surface,
      text: colors.text,
      border: colors.border,
    },
  };

  if (dbError) {
    return (
      <View style={[styles.error, { backgroundColor: colors.background, direction }]}>
        <HideSplashWhenReady />
        <EmptyState icon="warning" title={t.app.dbErrorTitle} message={t.app.dbErrorMessage} />
      </View>
    );
  }

  return (
    // The app sets its own layout direction from the chosen language, so switching to or
    // from Arabic applies instantly, with no restart, whatever the device language is.
    <View style={[styles.root, { direction }]}>
      <LocaleProvider direction={direction}>
        <ThemeProvider value={navigationTheme}>
          <SQLiteProvider
            databaseName={DATABASE_NAME}
            onInit={migrateDatabase}
            onError={(error) => {
              console.error('Database error', error);
              setDbError(error);
            }}
          >
            <HideSplashWhenReady />
            <Stack
              screenOptions={{
                headerShown: false,
                contentStyle: { backgroundColor: colors.background },
              }}
            >
              <Stack.Protected guard={!onboarded}>
                <Stack.Screen name="onboarding" options={{ animation: 'fade' }} />
              </Stack.Protected>
              <Stack.Protected guard={onboarded}>
                <Stack.Screen name="index" options={{ animation: 'fade' }} />
                <Stack.Screen name="drug/[id]" />
                <Stack.Screen name="drug-form" options={{ presentation: 'modal' }} />
                <Stack.Screen name="bulk-add" options={{ presentation: 'modal' }} />
                <Stack.Screen name="settings" options={{ presentation: 'modal' }} />
                <Stack.Screen name="categories" options={{ presentation: 'modal' }} />
              </Stack.Protected>
            </Stack>
          </SQLiteProvider>
          <StatusBar style="auto" />
        </ThemeProvider>
      </LocaleProvider>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  error: { flex: 1, justifyContent: 'center' },
});

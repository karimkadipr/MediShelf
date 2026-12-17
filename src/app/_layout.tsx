import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { EmptyState } from '@/components/ui/empty-state';
import { DATABASE_NAME, migrateDatabase } from '@/db/migrations';
import { useIsDark, useTheme } from '@/hooks/use-theme';

void SplashScreen.preventAutoHideAsync();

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
      <View style={[styles.error, { backgroundColor: colors.background }]}>
        <HideSplashWhenReady />
        <EmptyState
          icon="warning"
          title="Could not open the inventory"
          message="The local database failed to load. Restart the app; if this keeps happening, reinstalling may be required."
        />
      </View>
    );
  }

  return (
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
          <Stack.Screen name="index" />
          <Stack.Screen name="drug/[id]" />
          <Stack.Screen name="drug-form" options={{ presentation: 'modal' }} />
          <Stack.Screen name="bulk-add" options={{ presentation: 'modal' }} />
        </Stack>
      </SQLiteProvider>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  error: { flex: 1, justifyContent: 'center' },
});

import { Stack } from 'expo-router';

import { useTheme } from '@/hooks/use-theme';

// Opening /categories/<id> directly (e.g. from the inventory) still puts the list behind it.
export const unstable_settings = { initialRouteName: 'index' };

/** Categories are managed in their own modal, with the list and a pushed category screen. */
export default function CategoriesLayout() {
  const theme = useTheme();
  return (
    <Stack
      screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.background } }}
    />
  );
}

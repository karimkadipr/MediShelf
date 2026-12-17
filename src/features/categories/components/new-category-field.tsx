import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Alert } from 'react-native';

import { Button } from '@/components/ui/button';
import { FormTextField } from '@/components/ui/form';
import { createCategory } from '@/features/categories/category-service';
import { CATEGORY_NAME_MAX, validateCategoryName } from '@/features/categories/names';
import type { Category } from '@/features/categories/types';
import { useI18n } from '@/i18n';

type NewCategoryFieldProps = {
  categories: readonly Category[];
  onCreated: (id: string) => void;
};

/** Name input with a Create button; return key creates too. Use inside a FormGroup. */
export function NewCategoryField({ categories, onCreated }: NewCategoryFieldProps) {
  const db = useSQLiteContext();
  const { t } = useI18n();
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const create = async () => {
    if (saving) return;
    const problem = validateCategoryName(name, categories, t);
    if (problem) {
      // An empty name on return is not worth an error: just do nothing.
      setError(name.trim() ? problem : null);
      return;
    }
    setSaving(true);
    try {
      const id = await createCategory(db, name);
      setName('');
      setError(null);
      onCreated(id);
    } catch (e) {
      console.error(e);
      Alert.alert(t.categories.saveFailed, t.common.tryAgain);
    } finally {
      setSaving(false);
    }
  };

  return (
    <FormTextField
      label={t.categories.newLabel}
      value={name}
      onChangeText={(text) => {
        setName(text);
        if (error) setError(null);
      }}
      placeholder={t.categories.newPlaceholder}
      autoCapitalize="sentences"
      autoCorrect={false}
      returnKeyType="done"
      submitBehavior="submit"
      onSubmitEditing={create}
      maxLength={CATEGORY_NAME_MAX + 10}
      error={error ?? undefined}
      trailing={
        <Button
          label={t.categories.create}
          size="sm"
          onPress={create}
          loading={saving}
          disabled={!name.trim()}
        />
      }
    />
  );
}

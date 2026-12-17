import { Stack } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useRef, useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { FormGroup, FormRow, FormTextField, type FormInputHandle } from '@/components/ui/form';
import { FormScreen } from '@/components/ui/form-screen';
import { Icon } from '@/components/ui/icon';
import { QuantityStepper } from '@/components/ui/quantity-stepper';
import { Text } from '@/components/ui/text';
import { Radius, Spacing } from '@/constants/theme';
import { CategoryField } from '@/features/categories/components/category-field';
import { useCategories } from '@/features/categories/hooks';
import { ExpiryField } from '@/features/drugs/components/expiry-field';
import { MAX_PHOTOS, PhotoStripEditor } from '@/features/drugs/components/photo-strip-editor';
import { saveDrug } from '@/features/drugs/drug-service';
import type { Drug, PhotoDraft } from '@/features/drugs/types';
import { useTheme } from '@/hooks/use-theme';
import { useI18n, type Strings } from '@/i18n';

type FormValues = {
  name: string;
  description: string;
  expirationDate: string | null;
  quantity: number;
  photos: PhotoDraft[];
  categoryIds: string[];
};

type Errors = Partial<Record<'name', string>>;

export const NAME_MAX = 120;

function toFormValues(drug: Drug | null, initialCategoryIds: string[] = []): FormValues {
  if (!drug) {
    return {
      name: '',
      description: '',
      expirationDate: null,
      quantity: 0,
      photos: [],
      categoryIds: initialCategoryIds,
    };
  }
  return {
    name: drug.name,
    description: drug.description,
    expirationDate: drug.expirationDate,
    quantity: drug.quantity,
    photos: drug.photos.map((p) => ({ kind: 'stored', key: p.id, fileName: p.fileName })),
    categoryIds: drug.categoryIds,
  };
}

/** Only the name is required; photos, expiry, quantity and description can come later. */
export function validate(values: { name: string }, t: Strings): Errors {
  const errors: Errors = {};
  if (!values.name.trim()) errors.name = t.form.nameMissing;
  else if (values.name.trim().length > NAME_MAX) errors.name = t.form.nameTooLong(NAME_MAX);
  return errors;
}

function sameValues(a: FormValues, b: FormValues): boolean {
  return (
    a.name === b.name &&
    a.description === b.description &&
    a.expirationDate === b.expirationDate &&
    a.quantity === b.quantity &&
    a.photos.map((p) => p.key).join() === b.photos.map((p) => p.key).join() &&
    [...a.categoryIds].sort().join() === [...b.categoryIds].sort().join()
  );
}

type DrugFormProps = {
  drug: Drug | null;
  onCancel: () => void;
  onSaved: (id: string) => void;
  /** Offered on the "New drug" form only. */
  onSwitchToBulk?: () => void;
  /** Categories ticked on a new drug, e.g. the one the inventory is filtered by. */
  initialCategoryIds?: string[];
};

export function DrugForm({
  drug,
  onCancel,
  onSaved,
  onSwitchToBulk,
  initialCategoryIds,
}: DrugFormProps) {
  const db = useSQLiteContext();
  const { t } = useI18n();
  const expiryRef = useRef<FormInputHandle>(null);
  const { categories } = useCategories();
  const [initial] = useState(() => toFormValues(drug, initialCategoryIds));
  const [values, setValues] = useState<FormValues>(initial);
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);

  const isEdit = drug !== null;
  const dirty = !sameValues(values, initial);
  const errors = submitted ? validate(values, t) : {};
  const errorCount = Object.keys(errors).length;

  const set = <K extends keyof FormValues>(key: K, value: FormValues[K]) =>
    setValues((v) => ({ ...v, [key]: value }));

  const confirmDiscard = (then: () => void) => {
    if (!dirty) return then();
    Alert.alert(t.form.discardTitle, isEdit ? t.form.discardEdit : t.form.discardNew, [
      { text: t.common.keepEditing, style: 'cancel' },
      { text: t.common.discard, style: 'destructive', onPress: then },
    ]);
  };

  const submit = async () => {
    setSubmitted(true);
    if (Object.keys(validate(values, t)).length > 0) return;
    setSaving(true);
    try {
      const id = await saveDrug(
        db,
        {
          name: values.name,
          description: values.description,
          expirationDate: values.expirationDate,
          quantity: values.quantity,
          photos: values.photos,
          // Skip a category deleted while the form was open.
          categoryIds: values.categoryIds.filter((id) => categories.some((c) => c.id === id)),
        },
        drug?.id,
      );
      onSaved(id);
    } catch (error) {
      console.error(error);
      setSaving(false);
      Alert.alert(t.form.saveFailed, t.form.saveFailedBody);
    }
  };

  return (
    <>
      {/* Block the swipe-to-dismiss gesture while there are unsaved changes. */}
      <Stack.Screen options={{ gestureEnabled: !dirty }} />
      <FormScreen
        title={isEdit ? t.form.editTitle : t.form.newTitle}
        left={
          <Button
            label={t.common.cancel}
            variant="secondary"
            size="sm"
            onPress={() => confirmDiscard(onCancel)}
          />
        }
        right={
          <Button
            label={isEdit ? t.common.save : t.common.add}
            size="sm"
            onPress={submit}
            loading={saving}
            disabled={isEdit ? !dirty : !values.name.trim()}
          />
        }
        errorSummary={errorCount > 0 ? t.form.nameSummary : undefined}
      >
        <FormGroup>
          <FormTextField
            label={t.form.name}
            required
            autoFocus={!isEdit}
            value={values.name}
            onChangeText={(text) => set('name', text)}
            placeholder={t.form.namePlaceholder}
            autoCapitalize="words"
            autoCorrect={false}
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => expiryRef.current?.focus()}
            maxLength={NAME_MAX + 20}
            error={errors.name}
          />
        </FormGroup>

        <FormGroup
          title={t.photos.title}
          accessory={
            values.photos.length > 0
              ? t.photos.countOf(values.photos.length, MAX_PHOTOS)
              : t.common.optional
          }
          footer={values.photos.length > 0 ? t.photos.tapHint : undefined}
        >
          <PhotoStripEditor photos={values.photos} onChange={(photos) => set('photos', photos)} />
        </FormGroup>

        <FormGroup title={t.form.stock}>
          <ExpiryField
            ref={expiryRef}
            value={values.expirationDate}
            onChange={(iso) => set('expirationDate', iso)}
          />
          <FormRow>
            <View style={styles.flex}>
              <Text variant="body">
                {t.form.quantity}
                <Text variant="footnote" color="textTertiary">
                  {`  ·  ${t.common.optional}`}
                </Text>
              </Text>
              <Text variant="footnote" color="textSecondary">
                {t.form.quantityHint}
              </Text>
            </View>
            <QuantityStepper value={values.quantity} onChange={(q) => set('quantity', q)} />
          </FormRow>
        </FormGroup>

        <FormGroup title={t.categories.title} accessory={t.common.optional}>
          <CategoryField value={values.categoryIds} onChange={(ids) => set('categoryIds', ids)} />
        </FormGroup>

        <FormGroup title={t.form.notes}>
          <FormTextField
            label={t.form.description}
            optional
            value={values.description}
            onChangeText={(text) => set('description', text)}
            placeholder={t.form.descriptionPlaceholder}
            multiline
          />
        </FormGroup>

        {onSwitchToBulk && !isEdit && (
          <Pressable
            onPress={() => confirmDiscard(onSwitchToBulk)}
            accessibilityRole="button"
            style={({ pressed }) => [styles.bulkLink, pressed && styles.pressed]}
          >
            <Icon name="stack" size={18} color="link" />
            <Text variant="subhead" weight="600" color="link">
              {t.form.switchToBulk}
            </Text>
          </Pressable>
        )}
      </FormScreen>
    </>
  );
}

/** A short tip shown at the top of a form. */
export function FormNote({ text }: { text: string }) {
  const theme = useTheme();
  return (
    <View style={[styles.note, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <Icon name="info" size={18} color="textSecondary" />
      <Text variant="subhead" color="textSecondary" style={styles.flex}>
        {text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  note: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
  pressed: { opacity: 0.6 },
  bulkLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.sm,
  },
});

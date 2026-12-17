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
import { ExpiryField } from '@/features/drugs/components/expiry-field';
import { MAX_PHOTOS, PhotoStripEditor } from '@/features/drugs/components/photo-strip-editor';
import { saveDrug } from '@/features/drugs/drug-service';
import type { Drug, PhotoDraft } from '@/features/drugs/types';
import { useTheme } from '@/hooks/use-theme';

type FormValues = {
  name: string;
  description: string;
  expirationDate: string | null;
  quantity: number;
  photos: PhotoDraft[];
};

type Errors = Partial<Record<'name', string>>;

export const NAME_MAX = 120;

function toFormValues(drug: Drug | null): FormValues {
  if (!drug) return { name: '', description: '', expirationDate: null, quantity: 0, photos: [] };
  return {
    name: drug.name,
    description: drug.description,
    expirationDate: drug.expirationDate,
    quantity: drug.quantity,
    photos: drug.photos.map((p) => ({ kind: 'stored', key: p.id, fileName: p.fileName })),
  };
}

/** Only the name is required; photos, expiry, quantity and description can come later. */
export function validate(values: { name: string }): Errors {
  const errors: Errors = {};
  if (!values.name.trim()) errors.name = 'Enter the drug name.';
  else if (values.name.trim().length > NAME_MAX)
    errors.name = `Keep it under ${NAME_MAX} characters.`;
  return errors;
}

function sameValues(a: FormValues, b: FormValues): boolean {
  return (
    a.name === b.name &&
    a.description === b.description &&
    a.expirationDate === b.expirationDate &&
    a.quantity === b.quantity &&
    a.photos.map((p) => p.key).join() === b.photos.map((p) => p.key).join()
  );
}

type DrugFormProps = {
  drug: Drug | null;
  onCancel: () => void;
  onSaved: (id: string) => void;
  /** Offered on the "New drug" form only. */
  onSwitchToBulk?: () => void;
};

export function DrugForm({ drug, onCancel, onSaved, onSwitchToBulk }: DrugFormProps) {
  const db = useSQLiteContext();
  const expiryRef = useRef<FormInputHandle>(null);
  const [initial] = useState(() => toFormValues(drug));
  const [values, setValues] = useState<FormValues>(initial);
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);

  const isEdit = drug !== null;
  const dirty = !sameValues(values, initial);
  const errors = submitted ? validate(values) : {};
  const errorCount = Object.keys(errors).length;

  const set = <K extends keyof FormValues>(key: K, value: FormValues[K]) =>
    setValues((v) => ({ ...v, [key]: value }));

  const confirmDiscard = (then: () => void) => {
    if (!dirty) return then();
    Alert.alert(
      'Discard changes?',
      isEdit ? 'Your changes to this drug will be lost.' : 'This drug will not be added.',
      [
        { text: 'Keep editing', style: 'cancel' },
        { text: 'Discard', style: 'destructive', onPress: then },
      ],
    );
  };

  const submit = async () => {
    setSubmitted(true);
    if (Object.keys(validate(values)).length > 0) return;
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
        },
        drug?.id,
      );
      onSaved(id);
    } catch (error) {
      console.error(error);
      setSaving(false);
      Alert.alert('Could not save', 'Something went wrong while saving. Please try again.');
    }
  };

  return (
    <>
      {/* Block the swipe-to-dismiss gesture while there are unsaved changes. */}
      <Stack.Screen options={{ gestureEnabled: !dirty }} />
      <FormScreen
        title={isEdit ? 'Edit drug' : 'New drug'}
        left={
          <Button
            label="Cancel"
            variant="secondary"
            size="sm"
            onPress={() => confirmDiscard(onCancel)}
          />
        }
        right={
          <Button
            label={isEdit ? 'Save' : 'Add'}
            size="sm"
            onPress={submit}
            loading={saving}
            disabled={isEdit ? !dirty : !values.name.trim()}
          />
        }
        errorSummary={errorCount > 0 ? 'Give the drug a name to save it.' : undefined}
      >
        {!isEdit && <RequiredNote />}

        <FormGroup>
          <FormTextField
            label="Name"
            required
            autoFocus={!isEdit}
            value={values.name}
            onChangeText={(text) => set('name', text)}
            placeholder="e.g. Paracetamol 500 mg"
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
          title="Photos"
          accessory={
            values.photos.length > 0 ? `${values.photos.length} of ${MAX_PHOTOS}` : 'Optional'
          }
          footer={
            values.photos.length > 0 ? 'Tap a photo to make it the cover or remove it.' : undefined
          }
        >
          <PhotoStripEditor photos={values.photos} onChange={(photos) => set('photos', photos)} />
        </FormGroup>

        <FormGroup title="Stock">
          <ExpiryField
            ref={expiryRef}
            value={values.expirationDate}
            onChange={(iso) => set('expirationDate', iso)}
          />
          <FormRow>
            <View style={styles.flex}>
              <Text variant="body">Quantity</Text>
              <Text variant="footnote" color="textSecondary">
                Units on the shelf
              </Text>
            </View>
            <QuantityStepper value={values.quantity} onChange={(q) => set('quantity', q)} />
          </FormRow>
        </FormGroup>

        <FormGroup title="Notes">
          <FormTextField
            label="Description"
            optional
            value={values.description}
            onChangeText={(text) => set('description', text)}
            placeholder="Dosage, form, pack size, storage notes"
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
              Adding several drugs? Use bulk add
            </Text>
          </Pressable>
        )}
      </FormScreen>
    </>
  );
}

/** States the one rule of the form up front. */
export function RequiredNote({
  text = 'Only the name is required. You can add the rest now or later.',
}: {
  text?: string;
}) {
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

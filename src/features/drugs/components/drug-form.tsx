import { Stack } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useRef, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { QuantityStepper } from '@/components/ui/quantity-stepper';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Section, SectionStack } from '@/components/ui/section';
import { Text } from '@/components/ui/text';
import { FieldMessage, TextField, type TextFieldHandle } from '@/components/ui/text-field';
import { Radius, Spacing } from '@/constants/theme';
import { ExpiryDateField } from '@/features/drugs/components/expiry-date-field';
import { MAX_PHOTOS, PhotoStripEditor } from '@/features/drugs/components/photo-strip-editor';
import { saveDrug } from '@/features/drugs/drug-service';
import type { Drug, PhotoDraft } from '@/features/drugs/types';
import { useLayout } from '@/hooks/use-layout';
import { useTheme } from '@/hooks/use-theme';

type FormValues = {
  name: string;
  description: string;
  expirationDate: string | null;
  quantity: number;
  photos: PhotoDraft[];
};

type Errors = Partial<Record<'name' | 'expirationDate' | 'photos', string>>;

const NAME_MAX = 120;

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

export function validate(values: FormValues): Errors {
  const errors: Errors = {};
  if (!values.name.trim()) errors.name = 'Enter the drug name.';
  else if (values.name.trim().length > NAME_MAX)
    errors.name = `Keep it under ${NAME_MAX} characters.`;
  if (!values.expirationDate) errors.expirationDate = 'Choose the expiration date.';
  if (values.photos.length === 0) errors.photos = 'Add at least one photo.';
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
};

export function DrugForm({ drug, onCancel, onSaved }: DrugFormProps) {
  const theme = useTheme();
  const db = useSQLiteContext();
  const insets = useSafeAreaInsets();
  const { isTablet } = useLayout();
  const descriptionRef = useRef<TextFieldHandle>(null);
  const [initial] = useState(() => toFormValues(drug));
  const [values, setValues] = useState<FormValues>(initial);
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const isEdit = drug !== null;
  const dirty = !sameValues(values, initial);
  const errors = submitted ? validate(values) : {};
  const errorCount = Object.keys(errors).length;

  const set = <K extends keyof FormValues>(key: K, value: FormValues[K]) =>
    setValues((v) => ({ ...v, [key]: value }));

  const cancel = () => {
    if (!dirty) return onCancel();
    Alert.alert('Discard changes?', 'Your changes to this drug will be lost.', [
      { text: 'Keep editing', style: 'cancel' },
      { text: 'Discard', style: 'destructive', onPress: onCancel },
    ]);
  };

  const submit = async () => {
    setSubmitted(true);
    if (Object.keys(validate(values)).length > 0 || !values.expirationDate) return;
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
    <View style={[styles.flex, { backgroundColor: theme.background }]}>
      {/* Block the swipe-to-dismiss gesture while there are unsaved changes. */}
      <Stack.Screen options={{ gestureEnabled: !dirty }} />

      <ScreenHeader
        // iOS modals are sheets below the status bar; Android modals are full screen.
        topInset={Platform.OS === 'ios' ? Spacing.xs : insets.top}
        title={isEdit ? 'Edit drug' : 'New drug'}
        bordered={scrolled}
        left={<Button label="Cancel" variant="secondary" size="sm" onPress={cancel} />}
        right={
          <Button
            label={isEdit ? 'Save' : 'Add'}
            size="sm"
            onPress={submit}
            loading={saving}
            disabled={isEdit && !dirty}
          />
        }
      />

      <KeyboardAvoidingView style={styles.flex} behavior="padding">
        <ScrollView
          style={styles.flex}
          contentContainerStyle={{ paddingBottom: insets.bottom + Spacing.xxl }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          scrollEventThrottle={16}
          onScroll={(e) => {
            const next = e.nativeEvent.contentOffset.y > 4;
            if (next !== scrolled) setScrolled(next);
          }}
        >
          <SectionStack maxWidth={680}>
            {errorCount > 0 && (
              <View
                style={[
                  styles.errorSummary,
                  { backgroundColor: theme.dangerSoft },
                  isTablet && { borderRadius: Radius.md },
                ]}
                accessibilityLiveRegion="polite"
              >
                <Text variant="label" color="danger">
                  {errorCount === 1
                    ? 'One thing needs fixing before saving.'
                    : `${errorCount} things need fixing before saving.`}
                </Text>
              </View>
            )}

            <Section
              title="Photos"
              subtitle={`${values.photos.length} of ${MAX_PHOTOS} · The first photo is the cover`}
            >
              <PhotoStripEditor
                photos={values.photos}
                onChange={(photos) => set('photos', photos)}
                hasError={!!errors.photos}
              />
              <FieldMessage error={errors.photos} />
            </Section>

            <Section title="Details">
              <TextField
                label="Name"
                value={values.name}
                onChangeText={(text) => set('name', text)}
                placeholder="e.g. Paracetamol 500 mg"
                autoCapitalize="words"
                autoCorrect={false}
                returnKeyType="next"
                submitBehavior="submit"
                onSubmitEditing={() => descriptionRef.current?.focus()}
                maxLength={NAME_MAX + 20}
                error={errors.name}
              />
              <TextField
                ref={descriptionRef}
                label="Description"
                optional
                value={values.description}
                onChangeText={(text) => set('description', text)}
                placeholder="Dosage, form, pack size, storage notes…"
                multiline
              />
            </Section>

            <Section title="Stock">
              <ExpiryDateField
                value={values.expirationDate}
                onChange={(iso) => set('expirationDate', iso)}
                error={errors.expirationDate}
              />
              <View style={styles.quantityRow}>
                <View style={styles.flex}>
                  <Text variant="body">Quantity</Text>
                  <Text variant="footnote" color="textSecondary">
                    Units on the shelf
                  </Text>
                </View>
                <QuantityStepper value={values.quantity} onChange={(q) => set('quantity', q)} />
              </View>
            </Section>
          </SectionStack>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  errorSummary: {
    padding: Spacing.md,
    paddingHorizontal: Spacing.lg,
  },
  quantityRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
});

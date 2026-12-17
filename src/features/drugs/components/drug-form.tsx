import { Stack } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { QuantityStepper } from '@/components/ui/quantity-stepper';
import { Text } from '@/components/ui/text';
import { FieldLabel, FieldMessage, TextField } from '@/components/ui/text-field';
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
  const [initial] = useState(() => toFormValues(drug));
  const [values, setValues] = useState<FormValues>(initial);
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);

  const isEdit = drug !== null;
  const dirty = !sameValues(values, initial);
  const errors = submitted ? validate(values) : {};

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

      <View
        style={[
          styles.header,
          {
            borderColor: theme.border,
            backgroundColor: theme.surface,
            // iOS modals are sheets below the status bar; Android modals are full screen.
            paddingTop: Platform.OS === 'ios' ? Spacing.md : insets.top + Spacing.sm,
          },
        ]}
      >
        <Pressable
          onPress={cancel}
          hitSlop={10}
          accessibilityRole="button"
          style={styles.headerSide}
        >
          <Text variant="body" color="primary" weight="500">
            Cancel
          </Text>
        </Pressable>
        <Text variant="headline" accessibilityRole="header">
          {isEdit ? 'Edit drug' : 'New drug'}
        </Text>
        <View style={styles.headerSide} />
      </View>

      <KeyboardAvoidingView style={styles.flex} behavior="padding">
        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
        >
          <View style={styles.content}>
            <Section>
              <View style={styles.sectionHeader}>
                <FieldLabel label="Photos" required />
                <Text variant="footnote" color="textTertiary">
                  {values.photos.length}/{MAX_PHOTOS}
                </Text>
              </View>
              <PhotoStripEditor
                photos={values.photos}
                onChange={(photos) => set('photos', photos)}
                hasError={!!errors.photos}
              />
              <FieldMessage
                error={errors.photos}
                hint="Tap a photo to make it the cover. The first photo is shown in the list."
              />
            </Section>

            <Section>
              <TextField
                label="Name"
                required
                value={values.name}
                onChangeText={(text) => set('name', text)}
                placeholder="e.g. Paracetamol 500 mg"
                autoCapitalize="words"
                autoCorrect={false}
                returnKeyType="next"
                maxLength={NAME_MAX + 20}
                error={errors.name}
              />
              <TextField
                label="Description"
                value={values.description}
                onChangeText={(text) => set('description', text)}
                placeholder="Dosage, form, pack size, storage notes…"
                multiline
              />
            </Section>

            <Section>
              <View style={[styles.pair, isTablet && styles.pairRow]}>
                <View style={isTablet ? styles.flex : undefined}>
                  <ExpiryDateField
                    value={values.expirationDate}
                    onChange={(iso) => set('expirationDate', iso)}
                    error={errors.expirationDate}
                  />
                </View>
                <View style={[styles.quantity, isTablet && styles.flex]}>
                  <FieldLabel label="Quantity" required />
                  <QuantityStepper value={values.quantity} onChange={(q) => set('quantity', q)} />
                  <FieldMessage hint="Number of units on the shelf." />
                </View>
              </View>
            </Section>
          </View>
        </ScrollView>

        <View
          style={[
            styles.footer,
            {
              backgroundColor: theme.surface,
              borderColor: theme.border,
              paddingBottom: Math.max(insets.bottom, Spacing.md) + Spacing.xs,
            },
          ]}
        >
          <Button
            label={isEdit ? 'Save changes' : 'Add drug'}
            onPress={submit}
            loading={saving}
            style={styles.submit}
          />
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

function Section({ children }: { children: React.ReactNode }) {
  const theme = useTheme();
  return (
    <View style={[styles.section, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerSide: { minWidth: 70 },
  scroll: { padding: Spacing.lg, paddingBottom: Spacing.xxl },
  content: { width: '100%', maxWidth: 640, alignSelf: 'center', gap: Spacing.lg },
  section: {
    padding: Spacing.lg,
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    gap: Spacing.lg,
  },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  pair: { gap: Spacing.lg },
  pairRow: { flexDirection: 'row' },
  quantity: { gap: Spacing.xs + 2 },
  footer: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  submit: { width: '100%', maxWidth: 640, alignSelf: 'center' },
});

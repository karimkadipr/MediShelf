import { Image } from 'expo-image';
import * as Haptics from 'expo-haptics';
import { Stack } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useRef, useState } from 'react';
import { Alert, Platform, Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { FormGroup, FormRow, FormTextField, type FormInputHandle } from '@/components/ui/form';
import { FormScreen, type FormScrollHandle } from '@/components/ui/form-screen';
import { Icon, type IconName } from '@/components/ui/icon';
import { OptionSheet } from '@/components/ui/option-sheet';
import { QuantityStepper } from '@/components/ui/quantity-stepper';
import { Text } from '@/components/ui/text';
import { Radius } from '@/constants/theme';
import { CategoryField } from '@/features/categories/components/category-field';
import { useCategories } from '@/features/categories/hooks';
import { FormNote, NAME_MAX, validate } from '@/features/drugs/components/drug-form';
import { ExpiryField } from '@/features/drugs/components/expiry-field';
import { draftUri, MAX_PHOTOS } from '@/features/drugs/components/photo-strip-editor';
import { saveDrug } from '@/features/drugs/drug-service';
import { capturePhoto, choosePhotos, runPhotoAction } from '@/features/drugs/photo-picker';
import type { PhotoDraft } from '@/features/drugs/types';
import { newId } from '@/lib/ids';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/i18n';

type BulkRow = {
  key: string;
  name: string;
  expirationDate: string | null;
  quantity: number;
  photos: PhotoDraft[];
};

/** Most photos turned into new drugs in one library pick. */
const MAX_IMPORT = 30;

function blankRow(expirationDate: string | null = null, photos: PhotoDraft[] = []): BulkRow {
  return { key: newId(), name: '', expirationDate, quantity: 0, photos };
}

/** A card nobody has started filling in; it is skipped when saving. */
function isBlank(row: BulkRow): boolean {
  return !row.name.trim() && row.photos.length === 0;
}

/** Expiry of the last card that has one: new cards start from it. */
function latestExpiry(rows: BulkRow[]): string | null {
  return [...rows].reverse().find((r) => r.expirationDate)?.expirationDate ?? null;
}

function photoDrafts(uris: string[]): PhotoDraft[] {
  return uris.map((uri) => ({ kind: 'new', key: newId(), uri }));
}

type BulkAddFormProps = {
  onCancel: () => void;
  onSaved: (count: number) => void;
};

/**
 * Add many drugs in one go. Each card is one drug; the keyboard's return key walks
 * name -> expiry -> next card (creating it), and each new card copies the previous expiry.
 */
export function BulkAddForm({ onCancel, onSaved }: BulkAddFormProps) {
  const db = useSQLiteContext();
  const { t } = useI18n();
  const scrollRef = useRef<FormScrollHandle>(null);
  const nameRefs = useRef(new Map<string, FormInputHandle>());
  const expiryRefs = useRef(new Map<string, FormInputHandle>());
  const [rows, setRows] = useState<BulkRow[]>(() => [blankRow()]);
  const [submitted, setSubmitted] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  /** Card whose name gets focus as soon as it mounts. */
  const pendingFocus = useRef<string | null>(null);
  const [photoRowKey, setPhotoRowKey] = useState<string | null>(null);
  /** Categories every drug in this batch goes into. */
  const [categoryIds, setCategoryIds] = useState<string[]>([]);
  const { categories } = useCategories();

  const filled = rows.filter((r) => !isBlank(r));
  const invalidCount = filled.filter((r) => Object.keys(validate(r, t)).length > 0).length;
  const dirty = filled.length > 0;

  const updateRow = (key: string, patch: Partial<BulkRow>) =>
    setRows((current) => current.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  const removeRow = (key: string) =>
    setRows((current) => {
      const next = current.filter((r) => r.key !== key);
      return next.length > 0 ? next : [blankRow()];
    });

  const addRow = () => {
    const key = newId();
    // Read the latest rows (not this render's) so an expiry typed just now is copied.
    setRows((current) => [...current, { ...blankRow(latestExpiry(current)), key }]);
    pendingFocus.current = key;
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 120);
  };

  /** One new card per photo; empty cards are reused first. */
  const addRowsFromPhotos = (uris: string[]) => {
    if (uris.length === 0) return;
    setRows((current) => {
      const kept = current.filter((r) => !isBlank(r));
      const expiry = latestExpiry(kept);
      return [...kept, ...uris.map((uri) => blankRow(expiry, photoDrafts([uri])))];
    });
    if (Platform.OS !== 'web')
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 200);
  };

  const photoRow = rows.find((r) => r.key === photoRowKey);
  const handlePhotoOption = (option: string) => {
    const row = photoRow;
    if (!row) return;
    if (option === 'clear') return updateRow(row.key, { photos: [] });
    const remaining = MAX_PHOTOS - row.photos.length;
    runPhotoAction(async () => {
      const uris = option === 'camera' ? await capturePhoto() : await choosePhotos(remaining);
      if (uris.length === 0) return;
      setRows((current) =>
        current.map((r) =>
          r.key === row.key
            ? { ...r, photos: [...r.photos, ...photoDrafts(uris)].slice(0, MAX_PHOTOS) }
            : r,
        ),
      );
    });
  };

  const confirmDiscard = () => {
    if (!dirty) return onCancel();
    Alert.alert(t.bulk.discardTitle, t.bulk.discardBody(filled.length), [
      { text: t.common.keepEditing, style: 'cancel' },
      { text: t.common.discard, style: 'destructive', onPress: onCancel },
    ]);
  };

  const save = async () => {
    setSubmitted(true);
    if (filled.length === 0 || invalidCount > 0) {
      scrollRef.current?.scrollTo({ y: 0, animated: true });
      return;
    }
    const savedKeys = new Set<string>();
    const batchCategoryIds = categoryIds.filter((id) => categories.some((c) => c.id === id));
    setProgress({ done: 0, total: filled.length });
    try {
      for (const row of filled) {
        await saveDrug(db, {
          name: row.name,
          description: '',
          expirationDate: row.expirationDate,
          quantity: row.quantity,
          photos: row.photos,
          categoryIds: batchCategoryIds,
        });
        savedKeys.add(row.key);
        setProgress({ done: savedKeys.size, total: filled.length });
      }
      if (Platform.OS !== 'web') {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      onSaved(savedKeys.size);
    } catch (error) {
      console.error(error);
      setProgress(null);
      // Keep only what still needs saving, so a retry doesn't create duplicates.
      setRows((current) => current.filter((r) => !savedKeys.has(r.key)));
      Alert.alert(
        t.bulk.partialTitle,
        savedKeys.size > 0
          ? t.bulk.partialBody(savedKeys.size, filled.length)
          : t.form.saveFailedBody,
      );
    }
  };

  const errorSummary = !submitted
    ? undefined
    : filled.length === 0
      ? t.bulk.emptySummary
      : invalidCount > 0
        ? t.bulk.missingNames(invalidCount)
        : undefined;

  return (
    <>
      <Stack.Screen options={{ gestureEnabled: !dirty }} />
      <FormScreen
        title={t.bulk.title}
        scrollRef={scrollRef}
        left={
          <Button label={t.common.cancel} variant="secondary" size="sm" onPress={confirmDiscard} />
        }
        right={
          <Button
            label={
              progress
                ? `${progress.done}/${progress.total}`
                : filled.length > 0
                  ? t.bulk.addN(filled.length)
                  : t.common.add
            }
            size="sm"
            onPress={save}
            disabled={filled.length === 0 || progress !== null}
          />
        }
        errorSummary={errorSummary}
      >
        <FormNote text={t.bulk.note} />

        {rows.map((row, index) => {
          const errors = submitted && !isBlank(row) ? validate(row, t) : {};
          const isLast = index === rows.length - 1;
          return (
            <FormGroup
              key={row.key}
              title={row.name.trim() || t.bulk.drugN(index + 1)}
              accessory={
                rows.length > 1 || !isBlank(row) ? (
                  <Pressable
                    onPress={() => removeRow(row.key)}
                    hitSlop={12}
                    accessibilityRole="button"
                    accessibilityLabel={t.bulk.removeA11y(index + 1)}
                  >
                    {({ pressed }) => (
                      <Text
                        variant="footnote"
                        weight="600"
                        color="danger"
                        style={pressed && styles.pressed}
                      >
                        {t.bulk.remove}
                      </Text>
                    )}
                  </Pressable>
                ) : undefined
              }
            >
              <FormTextField
                ref={(handle) => {
                  if (!handle) {
                    nameRefs.current.delete(row.key);
                    return;
                  }
                  nameRefs.current.set(row.key, handle);
                  if (pendingFocus.current === row.key) {
                    pendingFocus.current = null;
                    handle.focus();
                  }
                }}
                label={t.form.name}
                required
                value={row.name}
                onChangeText={(name) => updateRow(row.key, { name })}
                placeholder={t.bulk.namePlaceholder}
                autoCapitalize="words"
                autoCorrect={false}
                returnKeyType="next"
                submitBehavior="submit"
                onSubmitEditing={() => expiryRefs.current.get(row.key)?.focus()}
                maxLength={NAME_MAX + 20}
                error={errors.name}
                leading={<PhotoSlot photos={row.photos} onPress={() => setPhotoRowKey(row.key)} />}
              />
              <ExpiryField
                ref={(handle) => {
                  if (handle) expiryRefs.current.set(row.key, handle);
                  else expiryRefs.current.delete(row.key);
                }}
                value={row.expirationDate}
                onChange={(expirationDate) => updateRow(row.key, { expirationDate })}
                onSubmitEditing={() => {
                  if (isLast) addRow();
                  else nameRefs.current.get(rows[index + 1].key)?.focus();
                }}
              />
              <FormRow>
                <Text variant="body" style={styles.flex}>
                  {t.form.quantity}
                  <Text variant="footnote" color="textTertiary">
                    {`  ·  ${t.common.optional}`}
                  </Text>
                </Text>
                <QuantityStepper
                  value={row.quantity}
                  onChange={(quantity) => updateRow(row.key, { quantity })}
                />
              </FormRow>
            </FormGroup>
          );
        })}

        <Button label={t.bulk.addAnother} icon="add" variant="secondary" onPress={addRow} />

        <FormGroup
          title={t.categories.bulkTitle}
          accessory={t.common.optional}
          footer={t.categories.bulkFooter}
        >
          <CategoryField value={categoryIds} onChange={setCategoryIds} />
        </FormGroup>

        <FormGroup title={t.bulk.fromPhotos} footer={t.bulk.fromPhotosFooter}>
          <ActionRow
            icon="camera"
            title={t.bulk.takePhoto}
            detail={t.bulk.takePhotoDetail}
            onPress={() => runPhotoAction(async () => addRowsFromPhotos(await capturePhoto()))}
          />
          <ActionRow
            icon="library"
            title={t.bulk.chooseLibrary}
            detail={t.bulk.chooseLibraryDetail(MAX_IMPORT)}
            onPress={() =>
              runPhotoAction(async () => addRowsFromPhotos(await choosePhotos(MAX_IMPORT)))
            }
          />
        </FormGroup>
      </FormScreen>

      <OptionSheet
        visible={photoRowKey !== null}
        title={t.photos.title}
        onClose={() => setPhotoRowKey(null)}
        onSelect={handlePhotoOption}
        options={[
          { key: 'camera', label: t.photos.takePhoto, icon: 'camera' },
          { key: 'library', label: t.photos.chooseLibrary, icon: 'library' },
          ...(photoRow && photoRow.photos.length > 0
            ? [
                {
                  key: 'clear',
                  label: photoRow.photos.length === 1 ? t.photos.remove : t.photos.removeAll,
                  icon: 'delete' as const,
                  destructive: true,
                },
              ]
            : []),
        ]}
      />
    </>
  );
}

function PhotoSlot({ photos, onPress }: { photos: PhotoDraft[]; onPress: () => void }) {
  const theme = useTheme();
  const { t } = useI18n();
  const cover = photos[0];
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={cover ? t.photos.slotA11y(photos.length) : t.photos.add}
      style={({ pressed }) => [
        styles.slot,
        { backgroundColor: theme.surfaceAlt, borderColor: theme.border },
        pressed && styles.pressed,
      ]}
    >
      {cover ? (
        <>
          <Image
            source={{ uri: draftUri(cover) }}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            transition={150}
            accessibilityIgnoresInvertColors
          />
          {photos.length > 1 && (
            <View style={styles.slotCount}>
              <Text variant="caption" weight="600" style={styles.slotCountText} tabular>
                {photos.length}
              </Text>
            </View>
          )}
        </>
      ) : (
        <Icon name="addPhoto" size={20} color="textSecondary" />
      )}
    </Pressable>
  );
}

function ActionRow({
  icon,
  title,
  detail,
  onPress,
}: {
  icon: IconName;
  title: string;
  detail: string;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <FormRow onPress={onPress} accessibilityLabel={title} accessibilityHint={detail}>
      <View style={[styles.actionIcon, { backgroundColor: theme.surfaceAlt }]}>
        <Icon name={icon} size={20} color="text" />
      </View>
      <View style={styles.flex}>
        <Text variant="body" weight="500">
          {title}
        </Text>
        <Text variant="footnote" color="textSecondary">
          {detail}
        </Text>
      </View>
      <Icon name="chevronRight" size={14} color="textTertiary" />
    </FormRow>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  pressed: { opacity: 0.6 },
  slot: {
    width: 56,
    height: 56,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  slotCount: {
    position: 'absolute',
    end: 4,
    bottom: 4,
    minWidth: 20,
    paddingHorizontal: 5,
    borderRadius: 10,
    backgroundColor: 'rgba(0,0,0,0.62)',
    alignItems: 'center',
  },
  slotCountText: { color: '#fff' },
  actionIcon: {
    width: 40,
    height: 40,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

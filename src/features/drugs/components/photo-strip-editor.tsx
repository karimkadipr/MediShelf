import { Image } from 'expo-image';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { OptionSheet } from '@/components/ui/option-sheet';
import { Text } from '@/components/ui/text';
import { Radius, Spacing } from '@/constants/theme';
import { capturePhoto, choosePhotos, runPhotoAction } from '@/features/drugs/photo-picker';
import { photoUri } from '@/features/drugs/photo-storage';
import type { PhotoDraft } from '@/features/drugs/types';
import { newId } from '@/lib/ids';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/i18n';

export const MAX_PHOTOS = 8;
const TILE = 104;

export function draftUri(photo: PhotoDraft): string {
  return photo.kind === 'stored' ? photoUri(photo.fileName) : photo.uri;
}

type PhotoStripEditorProps = {
  photos: PhotoDraft[];
  onChange: (photos: PhotoDraft[]) => void;
  hasError?: boolean;
};

/**
 * Empty: a prompt with direct Camera / Library buttons (no extra sheet).
 * With photos: a horizontal strip, cover first, then an "Add" tile.
 */
export function PhotoStripEditor({ photos, onChange, hasError }: PhotoStripEditorProps) {
  const theme = useTheme();
  const { t } = useI18n();
  const [sourceSheetOpen, setSourceSheetOpen] = useState(false);
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const remaining = MAX_PHOTOS - photos.length;

  const addUris = (uris: string[]) => {
    if (uris.length === 0) return;
    const added = uris
      .slice(0, remaining)
      .map<PhotoDraft>((uri) => ({ kind: 'new', key: newId(), uri }));
    onChange([...photos, ...added]);
  };

  const fromCamera = () => runPhotoAction(async () => addUris(await capturePhoto()));
  const fromLibrary = () => runPhotoAction(async () => addUris(await choosePhotos(remaining)));

  const remove = (key: string) => onChange(photos.filter((p) => p.key !== key));
  const makeCover = (key: string) => {
    const photo = photos.find((p) => p.key === key);
    if (photo) onChange([photo, ...photos.filter((p) => p.key !== key)]);
  };
  const activeIndex = photos.findIndex((p) => p.key === activeKey);

  if (photos.length === 0) {
    return (
      <View style={styles.empty}>
        <View
          style={[
            styles.emptyIcon,
            { backgroundColor: hasError ? theme.dangerSoft : theme.surfaceAlt },
          ]}
        >
          <Icon name="addPhoto" size={22} color={hasError ? 'danger' : 'textSecondary'} />
        </View>
        <View style={styles.emptyText}>
          <Text variant="headline" align="center">
            {t.photos.emptyTitle}
          </Text>
          <Text variant="footnote" color="textSecondary" align="center">
            {t.photos.emptyBody}
          </Text>
        </View>
        <View style={styles.emptyActions}>
          <Button
            label={t.photos.camera}
            icon="camera"
            variant="secondary"
            size="md"
            style={styles.flex}
            onPress={fromCamera}
          />
          <Button
            label={t.photos.library}
            icon="library"
            variant="secondary"
            size="md"
            style={styles.flex}
            onPress={fromLibrary}
          />
        </View>
      </View>
    );
  }

  return (
    <View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.strip}
        keyboardShouldPersistTaps="handled"
      >
        {photos.map((photo, index) => (
          <Pressable
            key={photo.key}
            onPress={() => setActiveKey(photo.key)}
            accessibilityRole="button"
            accessibilityLabel={t.photos.tileA11y(index + 1, index === 0)}
            style={({ pressed }) => [
              styles.tile,
              styles.photoFrame,
              { borderColor: theme.border, backgroundColor: theme.surfaceAlt },
              pressed && styles.pressed,
            ]}
          >
            <Image
              source={{ uri: draftUri(photo) }}
              style={StyleSheet.absoluteFill}
              contentFit="cover"
              transition={150}
              accessibilityIgnoresInvertColors
            />
            {index === 0 && (
              <View style={styles.coverBadge}>
                <Text variant="caption" weight="600" style={styles.coverText}>
                  {t.photos.cover}
                </Text>
              </View>
            )}
          </Pressable>
        ))}

        {remaining > 0 && (
          <Pressable
            onPress={() => setSourceSheetOpen(true)}
            accessibilityRole="button"
            accessibilityLabel={t.photos.add}
            style={({ pressed }) => [
              styles.tile,
              styles.addTile,
              { backgroundColor: theme.surfaceAlt },
              pressed && styles.pressed,
            ]}
          >
            <Icon name="add" size={22} color="textSecondary" />
            <Text variant="footnote" weight="600" color="textSecondary">
              {t.common.add}
            </Text>
          </Pressable>
        )}
      </ScrollView>

      <OptionSheet
        visible={sourceSheetOpen}
        title={t.photos.addTitle}
        onClose={() => setSourceSheetOpen(false)}
        onSelect={(key) => (key === 'camera' ? fromCamera() : fromLibrary())}
        options={[
          { key: 'camera', label: t.photos.takePhoto, icon: 'camera' },
          { key: 'library', label: t.photos.chooseLibrary, icon: 'library' },
        ]}
      />

      <OptionSheet
        visible={activeKey !== null}
        title={activeIndex >= 0 ? t.photos.photoN(activeIndex + 1) : undefined}
        onClose={() => setActiveKey(null)}
        onSelect={(key) => {
          const target = activeKey;
          if (!target) return;
          if (key === 'cover') makeCover(target);
          if (key === 'remove') remove(target);
        }}
        options={[
          ...(activeIndex > 0
            ? [{ key: 'cover', label: t.photos.makeCover, icon: 'star' as const }]
            : []),
          { key: 'remove', label: t.photos.remove, icon: 'delete', destructive: true },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  pressed: { opacity: 0.75 },
  empty: {
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.lg,
  },
  emptyIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: { gap: Spacing.xs, maxWidth: 320 },
  emptyActions: {
    flexDirection: 'row',
    gap: Spacing.sm,
    alignSelf: 'stretch',
    marginTop: Spacing.xs,
  },
  strip: { gap: Spacing.sm, padding: Spacing.lg },
  tile: { width: TILE, height: TILE, borderRadius: Radius.md },
  photoFrame: { overflow: 'hidden', borderWidth: StyleSheet.hairlineWidth },
  addTile: { alignItems: 'center', justifyContent: 'center', gap: Spacing.xxs },
  coverBadge: {
    position: 'absolute',
    start: 6,
    bottom: 6,
    backgroundColor: 'rgba(0,0,0,0.62)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  coverText: { color: '#fff' },
});

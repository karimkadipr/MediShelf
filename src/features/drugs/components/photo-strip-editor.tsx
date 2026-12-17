import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { Alert, Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { OptionSheet } from '@/components/ui/option-sheet';
import { Text } from '@/components/ui/text';
import { Radius, Spacing } from '@/constants/theme';
import { photoUri } from '@/features/drugs/photo-storage';
import type { PhotoDraft } from '@/features/drugs/types';
import { newId } from '@/lib/ids';
import { useTheme } from '@/hooks/use-theme';

export const MAX_PHOTOS = 8;
const TILE = 96;
const PICKER_QUALITY = 0.7;

type PhotoStripEditorProps = {
  photos: PhotoDraft[];
  onChange: (photos: PhotoDraft[]) => void;
  hasError?: boolean;
};

function draftUri(photo: PhotoDraft): string {
  return photo.kind === 'stored' ? photoUri(photo.fileName) : photo.uri;
}

/** eBay-style horizontal photo strip: "Add photo" tile first, then photos (first one is the cover). */
export function PhotoStripEditor({ photos, onChange, hasError }: PhotoStripEditorProps) {
  const theme = useTheme();
  const [sourceSheetOpen, setSourceSheetOpen] = useState(false);
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const remaining = MAX_PHOTOS - photos.length;

  const addUris = (uris: string[]) => {
    const added = uris
      .slice(0, remaining)
      .map<PhotoDraft>((uri) => ({ kind: 'new', key: newId(), uri }));
    onChange([...photos, ...added]);
  };

  const takePhoto = async () => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        'Camera access needed',
        'Allow camera access in Settings to photograph your drugs.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Open Settings', onPress: () => void Linking.openSettings() },
        ],
      );
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      quality: PICKER_QUALITY,
    });
    if (!result.canceled) addUris(result.assets.map((a) => a.uri));
  };

  const chooseFromLibrary = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: remaining,
      orderedSelection: true,
      quality: PICKER_QUALITY,
    });
    if (!result.canceled) addUris(result.assets.map((a) => a.uri));
  };

  const handleSource = (key: string) => {
    const action = key === 'camera' ? takePhoto : chooseFromLibrary;
    action().catch((error) => {
      console.error(error);
      Alert.alert('Could not add photo', 'Please try again.');
    });
  };

  const remove = (key: string) => onChange(photos.filter((p) => p.key !== key));

  const makeCover = (key: string) => {
    const photo = photos.find((p) => p.key === key);
    if (photo) onChange([photo, ...photos.filter((p) => p.key !== key)]);
  };

  const activeIndex = photos.findIndex((p) => p.key === activeKey);

  return (
    <View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.strip}
        keyboardShouldPersistTaps="handled"
      >
        {remaining > 0 && (
          <Pressable
            onPress={() => setSourceSheetOpen(true)}
            accessibilityRole="button"
            accessibilityLabel="Add photo"
            style={({ pressed }) => [
              styles.tile,
              styles.addTile,
              {
                backgroundColor: theme.surfaceAlt,
                borderColor: hasError ? theme.danger : theme.borderStrong,
              },
              pressed && { opacity: 0.7 },
            ]}
          >
            <Icon name="addPhoto" size={24} color={hasError ? 'danger' : 'textSecondary'} />
            <Text variant="footnote" weight="600" color={hasError ? 'danger' : 'text'}>
              Add photo
            </Text>
          </Pressable>
        )}

        {photos.map((photo, index) => (
          <View key={photo.key} style={styles.tile}>
            <Pressable
              onPress={() => setActiveKey(photo.key)}
              accessibilityRole="button"
              accessibilityLabel={`Photo ${index + 1}${index === 0 ? ', cover' : ''}. Options`}
              style={[styles.photoFrame, { borderColor: theme.border }]}
            >
              <Image
                source={{ uri: draftUri(photo) }}
                style={StyleSheet.absoluteFill}
                contentFit="cover"
                accessibilityIgnoresInvertColors
              />
              {index === 0 && (
                <View style={styles.coverBadge}>
                  <Text variant="caption" weight="600" style={styles.coverText}>
                    Cover
                  </Text>
                </View>
              )}
            </Pressable>
            <Pressable
              onPress={() => remove(photo.key)}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={`Remove photo ${index + 1}`}
              style={[
                styles.removeButton,
                { backgroundColor: theme.text, borderColor: theme.surface },
              ]}
            >
              <Icon name="close" size={12} tint={theme.surface} weight="bold" />
            </Pressable>
          </View>
        ))}
      </ScrollView>

      <OptionSheet
        visible={sourceSheetOpen}
        title="Add a photo"
        onClose={() => setSourceSheetOpen(false)}
        onSelect={handleSource}
        options={[
          { key: 'camera', label: 'Take photo', icon: 'camera' },
          { key: 'library', label: 'Choose from library', icon: 'library' },
        ]}
      />

      <OptionSheet
        visible={activeKey !== null}
        title={activeIndex >= 0 ? `Photo ${activeIndex + 1}` : undefined}
        onClose={() => setActiveKey(null)}
        onSelect={(key) => {
          const target = activeKey;
          if (!target) return;
          if (key === 'cover') makeCover(target);
          if (key === 'remove') remove(target);
        }}
        options={[
          ...(activeIndex > 0
            ? [{ key: 'cover', label: 'Make cover photo', icon: 'star' as const }]
            : []),
          { key: 'remove', label: 'Remove photo', icon: 'delete', destructive: true },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  strip: { gap: Spacing.md, paddingTop: Spacing.sm, paddingRight: Spacing.sm },
  tile: { width: TILE, height: TILE },
  addTile: {
    borderRadius: Radius.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs + 2,
  },
  photoFrame: {
    flex: 1,
    borderRadius: Radius.md,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
  },
  coverBadge: {
    position: 'absolute',
    left: 6,
    bottom: 6,
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  coverText: { color: '#fff' },
  removeButton: {
    position: 'absolute',
    top: -7,
    right: -7,
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

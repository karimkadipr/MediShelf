import { Image } from 'expo-image';
import { useRef, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { Radius, Spacing } from '@/constants/theme';
import { PhotoViewer } from '@/features/drugs/components/photo-viewer';
import { photoUri } from '@/features/drugs/photo-storage';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/i18n';

type PhotoGalleryProps = {
  fileNames: string[];
  maxHeight?: number;
};

/** Hero image carousel + thumbnail strip (Crate & Barrel style). Tap to view full screen. */
export function PhotoGallery({ fileNames, maxHeight = 440 }: PhotoGalleryProps) {
  const theme = useTheme();
  const { t } = useI18n();
  const listRef = useRef<FlatList<string>>(null);
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(0);
  const [viewerOpen, setViewerOpen] = useState(false);
  const height = Math.min(Math.round(width * 0.75), maxHeight);

  if (fileNames.length === 0) {
    return (
      <View style={[styles.placeholder, { backgroundColor: theme.surfaceAlt }]}>
        <Icon name="photo" size={36} color="textTertiary" />
        <Text variant="subhead" color="textTertiary">
          {t.photos.none}
        </Text>
      </View>
    );
  }

  const goTo = (i: number) => {
    setIndex(i);
    listRef.current?.scrollToIndex({ index: i, animated: true });
  };

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.hero,
          // Paging offsets assume left-to-right, so the carousel keeps that order.
          { backgroundColor: theme.surfaceAlt, height: height || undefined, direction: 'ltr' },
        ]}
        onLayout={(e) => setWidth(Math.round(e.nativeEvent.layout.width))}
      >
        {width > 0 && (
          <FlatList
            ref={listRef}
            key={width}
            data={fileNames}
            keyExtractor={(item) => item}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
            initialScrollIndex={Math.min(index, fileNames.length - 1)}
            onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
            renderItem={({ item, index: i }) => (
              <Pressable
                onPress={() => {
                  setIndex(i);
                  setViewerOpen(true);
                }}
                accessibilityRole="imagebutton"
                accessibilityLabel={t.photos.open(i + 1, fileNames.length)}
              >
                <Image
                  source={{ uri: photoUri(item) }}
                  style={{ width, height }}
                  contentFit="cover"
                  transition={150}
                  accessibilityIgnoresInvertColors
                />
              </Pressable>
            )}
          />
        )}
        {fileNames.length > 1 && (
          <View style={styles.dots} pointerEvents="none">
            {fileNames.map((f, i) => (
              <View
                key={f}
                style={[
                  styles.dot,
                  { backgroundColor: i === index ? '#fff' : 'rgba(255,255,255,0.5)' },
                ]}
              />
            ))}
          </View>
        )}
      </View>

      {fileNames.length > 1 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.thumbs}
        >
          {fileNames.map((f, i) => (
            <Pressable
              key={f}
              onPress={() => goTo(i)}
              accessibilityRole="button"
              accessibilityLabel={t.photos.show(i + 1)}
              accessibilityState={{ selected: i === index }}
              style={[styles.thumb, { borderColor: i === index ? theme.text : 'transparent' }]}
            >
              <Image source={{ uri: photoUri(f) }} style={styles.thumbImage} contentFit="cover" />
            </Pressable>
          ))}
        </ScrollView>
      )}

      <PhotoViewer
        fileNames={fileNames}
        initialIndex={index}
        visible={viewerOpen}
        onClose={() => setViewerOpen(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: Spacing.md },
  hero: { borderRadius: Radius.md, overflow: 'hidden', minHeight: 200 },
  placeholder: {
    height: 132,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  dots: {
    position: 'absolute',
    bottom: Spacing.md,
    alignSelf: 'center',
    flexDirection: 'row',
    gap: 6,
    backgroundColor: 'rgba(0,0,0,0.25)',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 5,
    borderRadius: 999,
  },
  dot: { width: 7, height: 7, borderRadius: 4 },
  thumbs: { gap: Spacing.sm },
  thumb: { borderWidth: 2, borderRadius: Radius.sm + 2, padding: 2 },
  thumbImage: { width: 60, height: 60, borderRadius: Radius.sm },
});

import { Image } from 'expo-image';
import { useState } from 'react';
import { FlatList, Modal, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton } from '@/components/ui/icon-button';
import { Text } from '@/components/ui/text';
import { Spacing } from '@/constants/theme';
import { photoUri } from '@/features/drugs/photo-storage';
import { useI18n } from '@/i18n';

type PhotoViewerProps = {
  fileNames: string[];
  initialIndex: number;
  visible: boolean;
  onClose: () => void;
};

/** Full-screen, swipeable photo viewer. */
export function PhotoViewer({ fileNames, initialIndex, visible, onClose }: PhotoViewerProps) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { t } = useI18n();
  const [index, setIndex] = useState(initialIndex);

  return (
    <Modal
      visible={visible}
      animationType="fade"
      onRequestClose={onClose}
      onShow={() => setIndex(initialIndex)}
      statusBarTranslucent
      navigationBarTranslucent
      supportedOrientations={['portrait', 'landscape']}
    >
      <View style={styles.container}>
        <FlatList
          // Remount when the size changes so paging offsets stay correct after rotation.
          key={`${width}x${height}`}
          data={fileNames}
          keyExtractor={(item) => item}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          initialScrollIndex={Math.min(index, Math.max(0, fileNames.length - 1))}
          getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
          onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
          renderItem={({ item }) => (
            <Image
              source={{ uri: photoUri(item) }}
              style={{ width, height }}
              contentFit="contain"
              accessibilityIgnoresInvertColors
            />
          )}
        />
        <View style={[styles.topBar, { top: insets.top + Spacing.sm }]}>
          {fileNames.length > 1 ? (
            <View style={styles.counter}>
              <Text variant="footnote" weight="600" style={styles.counterText}>
                {index + 1} / {fileNames.length}
              </Text>
            </View>
          ) : (
            <View />
          )}
          <IconButton
            icon="close"
            onPress={onClose}
            accessibilityLabel={t.photos.closePhoto}
            style={styles.closeButton}
          />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  // Paging offsets assume left-to-right, so the viewer keeps that order.
  container: { flex: 1, backgroundColor: '#000', direction: 'ltr' },
  topBar: {
    position: 'absolute',
    left: Spacing.lg,
    right: Spacing.lg,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  counter: {
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs + 2,
    borderRadius: 999,
  },
  counterText: { color: '#fff' },
  closeButton: { backgroundColor: 'rgba(255,255,255,0.9)' },
});

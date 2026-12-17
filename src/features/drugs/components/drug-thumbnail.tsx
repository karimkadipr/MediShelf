import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { Radius } from '@/constants/theme';
import { photoUri } from '@/features/drugs/photo-storage';
import { useTheme } from '@/hooks/use-theme';

type DrugThumbnailProps = {
  fileName: string | null;
  size?: number;
};

export function DrugThumbnail({ fileName, size = 56 }: DrugThumbnailProps) {
  const theme = useTheme();
  const frame = [
    styles.frame,
    { width: size, height: size, backgroundColor: theme.surfaceAlt, borderColor: theme.border },
  ];

  if (!fileName) {
    return (
      <View style={frame}>
        <Icon name="pill" size={Math.round(size * 0.42)} color="textTertiary" />
      </View>
    );
  }
  return (
    <View style={frame}>
      <Image
        source={{ uri: photoUri(fileName) }}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        transition={150}
        recyclingKey={fileName}
        accessibilityIgnoresInvertColors
      />
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    borderRadius: Radius.sm + 2,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
});

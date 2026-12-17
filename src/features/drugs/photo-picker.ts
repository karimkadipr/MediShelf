import * as ImagePicker from 'expo-image-picker';
import { Alert, Linking } from 'react-native';

import { getStrings } from '@/i18n';

const PICKER_QUALITY = 0.7;

/** Opens the camera. Returns the new photo's URI in an array, or [] if cancelled or denied. */
export async function capturePhoto(): Promise<string[]> {
  const permission = await ImagePicker.requestCameraPermissionsAsync();
  if (!permission.granted) {
    const t = getStrings();
    Alert.alert(t.photos.cameraDeniedTitle, t.photos.cameraDeniedBody, [
      { text: t.common.cancel, style: 'cancel' },
      { text: t.common.openSettings, onPress: () => void Linking.openSettings() },
    ]);
    return [];
  }
  const result = await ImagePicker.launchCameraAsync({
    mediaTypes: ['images'],
    quality: PICKER_QUALITY,
  });
  return result.canceled ? [] : result.assets.map((a) => a.uri);
}

/** Opens the photo library with multi-select, up to `limit` photos. */
export async function choosePhotos(limit: number): Promise<string[]> {
  if (limit <= 0) return [];
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsMultipleSelection: limit > 1,
    selectionLimit: limit,
    orderedSelection: true,
    quality: PICKER_QUALITY,
  });
  return result.canceled ? [] : result.assets.slice(0, limit).map((a) => a.uri);
}

/** Runs a picker action and reports failures instead of throwing. */
export function runPhotoAction(action: () => Promise<void>) {
  action().catch((error) => {
    console.error(error);
    const t = getStrings();
    Alert.alert(t.photos.addFailed, t.common.tryAgain);
  });
}

import { View } from 'react-native';

/** Arka plan: sadece beyaz ekran (hareketli şekiller kaldırıldı). */
export function AnimatedBackdrop() {
  return <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#FFFFFF' }} />;
}

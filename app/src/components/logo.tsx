import { Image } from 'expo-image';

const LOCKUP = require('../../assets/images/onetwopick-logo.png');
/** Yatay logonun en-boy oranı (genişlik / yükseklik) */
const RATIO = 5.488;

/** OneTwoPick logosu (işaret + yazı). `size` yazı boyutuna göre ölçeklenir. */
export function Logo({ size = 28 }: { size?: number; mark?: boolean }) {
  const h = size * 1.5;
  return (
    <Image
      source={LOCKUP}
      style={{ width: h * RATIO, height: h }}
      contentFit="contain"
      accessibilityLabel="OneTwoPick"
    />
  );
}

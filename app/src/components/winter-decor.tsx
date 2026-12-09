import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, View, useWindowDimensions } from 'react-native';
import Svg, { Circle, Path, Polygon, Rect } from 'react-native-svg';

/** Yılbaşı süslemeleri: ağaç, Noel Baba şapkası ve düşen kar taneleri. */

/** Küçük yılbaşı ağacı (logonun yanında). */
export function ChristmasTree({ size = 22 }: { size?: number }) {
  return (
    <Svg width={size} height={size * 1.1} viewBox="0 -1 24 25" accessibilityLabel="Yılbaşı ağacı">
      <Polygon points="12,-1 13.1,1.6 15.9,1.9 13.8,3.7 14.4,6.5 12,5.1 9.6,6.5 10.2,3.7 8.1,1.9 10.9,1.6" fill="#FFC93C" />
      <Polygon points="12,4 6,11 9,11 4,17 8,17 2,23 22,23 16,17 20,17 15,11 18,11" fill="#146B3A" />
      <Rect x={10.5} y={23} width={3} height={2} fill="#7A4A1F" />
      <Circle cx={9} cy={14} r={1.2} fill="#C8102E" />
      <Circle cx={15} cy={19} r={1.2} fill="#FFC93C" />
      <Circle cx={12} cy={10} r={1.1} fill="#FFC93C" />
      <Circle cx={7} cy={20.5} r={1.1} fill="#C8102E" />
      <Circle cx={17} cy={14.5} r={1.1} fill="#C8102E" />
    </Svg>
  );
}

/** Noel Baba şapkası: kırmızı başlık, beyaz kenar ve ponpon. */
export function SantaHat({ size = 28 }: { size?: number }) {
  return (
    <Svg width={size} height={size * 0.7} viewBox="0 0 24 17" accessibilityLabel="Noel Baba şapkası">
      <Path d="M3 13 Q4 3 18 1 Q14 7 21 12 Z" fill="#C8102E" />
      <Circle cx={19.5} cy={3} r={2.6} fill="#FFFFFF" />
      <Rect x={1} y={11.5} width={22} height={4.5} rx={2.2} fill="#FFFFFF" />
    </Svg>
  );
}

const FLAKES = 26;

/** Tek kar tanesi: yukarıdan aşağı süzülür, hafifçe sağa sola sallanır. */
function Flake({ index, height, width }: { index: number; height: number; width: number }) {
  const fall = useState(() => new Animated.Value(0))[0];
  const sway = useState(() => new Animated.Value(0))[0];
  // Sabit, ama birbirinden farklı görünen değerler (her yüklemede aynı düzen)
  const x = ((index * 47) % 100) / 100 * width;
  const size = 4 + ((index * 7) % 6);
  const duration = 7000 + ((index * 613) % 6000);
  const delay = ((index * 379) % 5000);
  const drift = 14 + ((index * 11) % 18);

  useEffect(() => {
    const fallLoop = Animated.loop(
      Animated.timing(fall, { toValue: 1, duration, delay, easing: Easing.linear, useNativeDriver: true }),
    );
    const swayLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(sway, { toValue: 1, duration: duration / 2, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(sway, { toValue: 0, duration: duration / 2, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    fallLoop.start();
    swayLoop.start();
    return () => {
      fallLoop.stop();
      swayLoop.stop();
    };
  }, [fall, sway, duration, delay]);

  return (
    <Animated.View
      style={[
        styles.flake,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          left: x,
          transform: [
            { translateY: fall.interpolate({ inputRange: [0, 1], outputRange: [-20, height + 20] }) },
            { translateX: sway.interpolate({ inputRange: [0, 1], outputRange: [-drift, drift] }) },
          ],
        },
      ]}
    />
  );
}

/** Ekran üstünde düşen kar taneleri. Dokunmayı engellemez. */
export function Snowfall({ height: h }: { height?: number }) {
  const { width, height: screenH } = useWindowDimensions();
  const height = h ?? screenH;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {Array.from({ length: FLAKES }, (_, i) => (
        <Flake key={i} index={i} height={height} width={width} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  // Beyaz zeminde de görünsün diye buz mavisi; koyu başlıkta da okunur
  flake: { position: 'absolute', top: 0, backgroundColor: '#9CC3E0', opacity: 0.8, shadowColor: '#5B8DB8', shadowOpacity: 0.5, shadowRadius: 2 },
});

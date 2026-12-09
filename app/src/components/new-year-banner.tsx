import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, Text } from 'react-native';

import { ChristmasTree, SantaHat } from '@/components/winter-decor';
import { useNow } from '@/hooks/use-now';
import { R, S } from '@/constants/theme';

const NEW_YEAR = new Date(2027, 0, 1).getTime();
const DAY = 86400000;

/** Yılbaşı şeridi: ağaç ve Noel Baba şapkası ile yeni yıla kalan gün sayısı. */
export function NewYearBanner() {
  const now = useNow(60000);
  const days = Math.max(0, Math.ceil((NEW_YEAR - now) / DAY));
  return (
    <LinearGradient colors={['#E53935', '#C8102E', '#146B3A']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.wrap}>
      <ChristmasTree size={18} />
      <Text style={styles.text} numberOfLines={1}>
        {days > 0 ? `Yeni yıla ${days} gün · Yılbaşı kombinini paylaş` : 'Mutlu yıllar! Yılbaşı kombinini paylaş'}
      </Text>
      <SantaHat size={22} />
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: S.sm,
    marginHorizontal: S.md, marginBottom: S.sm, paddingVertical: 6, paddingHorizontal: S.md, borderRadius: R.pill,
  },
  text: { color: '#FFFFFF', fontWeight: '800', fontSize: 12, flexShrink: 1 },
});

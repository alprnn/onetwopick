import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button, Section } from '@/components/ui';
import { C, R, S } from '@/constants/theme';
import { useStore } from '@/data/store';
import { showAlert } from '@/lib/alert';

const FORMATS: { icon: keyof typeof Ionicons.glyphMap; title: string; text: string }[] = [
  {
    icon: 'stats-chart',
    title: 'Sponsorlu anket',
    text: 'Yeni ürünlerinizi yarıştırın; hangisinin daha çok beğenildiğini piyasaya çıkmadan önce öğrenin. Akışta “Sponsorlu” etiketiyle görünür.',
  },
  {
    icon: 'calendar',
    title: 'Etkinlik sponsorluğu',
    text: 'Mezuniyet, düğün, sevgililer günü gibi dönemlerde ilgili tüm anketlerde markanız görünür.',
  },
  {
    icon: 'trophy',
    title: 'Yarışma',
    text: '“Ayın kombini” gibi yarışmalarda kazananlara sizin ürününüz ya da hediye çekiniz verilir.',
  },
  {
    icon: 'bag-handle',
    title: 'Ürüne yönlendirme',
    text: 'Oy verdikten sonra kullanıcıyı mağazanıza ya da ürün sayfanıza yönlendiren buton.',
  },
];

const REPORT = [
  'Seçenek başına oy oranı ve toplam oy',
  'Kadın / erkek ve yaş grubu kırılımı',
  'Butona tıklama sayısı',
  'Kullanıcı yorumları (seçeneğe göre)',
];

export default function Brands() {
  const { state } = useStore();
  const example = state.posts.find((p) => p.sponsor && p.status === 'active');

  return (
    <ScrollView contentContainerStyle={styles.body}>
      <View style={styles.hero}>
        <Text style={styles.heroKicker}>onetwopick · Markalar için</Text>
        <Text style={styles.heroTitle}>Müşterileriniz hangisini seçiyor? Sorun, birkaç saatte öğrenin.</Text>
        <Text style={styles.heroText}>
          onetwopick’da insanlar her gün “hangisini seçsem?” diye soruyor ve oy veriyor. Ürünlerinizi bu kitleye sorun: hem gerçek tercih
          verisi toplayın hem de markanızı oy veren herkese gösterin.
        </Text>
      </View>

      <Section title="Sponsorluk türleri">
        <View style={{ gap: S.sm }}>
          {FORMATS.map((f) => (
            <View key={f.title} style={styles.card}>
              <View style={styles.iconBox}>
                <Ionicons name={f.icon} size={22} color={C.accent} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>{f.title}</Text>
                <Text style={styles.cardText}>{f.text}</Text>
              </View>
            </View>
          ))}
        </View>
      </Section>

      <Section title="Kampanya sonunda rapor">
        <View style={[styles.card, { flexDirection: 'column', alignItems: 'stretch', gap: 8 }]}>
          {REPORT.map((r) => (
            <View key={r} style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
              <Ionicons name="checkmark-circle" size={18} color={C.green} />
              <Text style={{ color: C.text, flex: 1 }}>{r}</Text>
            </View>
          ))}
          <Text style={styles.note}>Rapor toplu ve anonimdir; kişisel veri paylaşılmaz (KVKK).</Text>
        </View>
      </Section>

      {example ? (
        <Button
          title="Örnek sponsorlu anketi gör"
          icon="eye-outline"
          variant="secondary"
          onPress={() => router.push({ pathname: '/post/[id]', params: { id: example.id } })}
        />
      ) : null}
      <Button
        title="Teklif iste"
        icon="mail-outline"
        onPress={() =>
          showAlert('Teklif iste', 'Demo: gerçek sürümde bu form markanın iletişim bilgilerini alıp size iletir.')
        }
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  body: { padding: S.md, gap: S.lg, paddingBottom: S.xl },
  hero: { backgroundColor: C.dark, borderRadius: R.lg, padding: S.lg, gap: S.sm },
  heroKicker: { color: C.accent, fontWeight: '800', fontSize: 12, textTransform: 'uppercase', letterSpacing: 0.8 },
  heroTitle: { color: '#fff', fontSize: 22, fontWeight: '900', lineHeight: 28 },
  heroText: { color: 'rgba(255,255,255,0.75)', lineHeight: 20 },
  card: {
    flexDirection: 'row', alignItems: 'flex-start', gap: S.sm, padding: S.md, backgroundColor: C.card,
    borderRadius: R.md, borderWidth: 1, borderColor: C.line,
  },
  iconBox: { width: 40, height: 40, borderRadius: 10, backgroundColor: C.accentSoft, alignItems: 'center', justifyContent: 'center' },
  cardTitle: { fontWeight: '800', color: C.text, fontSize: 15 },
  cardText: { color: C.sub, fontSize: 13, marginTop: 2, lineHeight: 18 },
  note: { color: C.faint, fontSize: 12, marginTop: 4 },
});

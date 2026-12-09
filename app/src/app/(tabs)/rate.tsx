import { useEffect, useRef, useState } from 'react';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as ImagePicker from 'expo-image-picker';
import { Image } from 'expo-image';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AnimatedBackdrop } from '@/components/animated-backdrop';
import { Logo } from '@/components/logo';
import { Avatar, Button, EmptyState } from '@/components/ui';
import { ChristmasTree, Snowfall } from '@/components/winter-decor';
import { C, R, S } from '@/constants/theme';
import { useStore } from '@/data/store';
import type { RatingItem } from '@/data/types';
import { showAlert } from '@/lib/alert';

const SCALE = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
/** Puanı seçtikten sonra bir sonrakine geçmeden önce kısa süre gösterilir. */
const AUTO_NEXT_MS = 350;

/**
 * Puanlama: tek kombin tam ekran kart olarak gelir. 1–10 arası bir puana dokunmak
 * puanı kalıcı yapar ve otomatik olarak sıradaki kombine geçer. "Geç" ile kombin
 * bu oturumda atlanır. Kendi kombinlerin altta, puanlama sonucuyla listelenir.
 */
export default function RateScreen() {
  const store = useStore();
  const { state } = store;
  const me = state.me;
  const { width } = useWindowDimensions();
  const [composeOpen, setComposeOpen] = useState(false);
  const [caption, setCaption] = useState('');
  const [photo, setPhoto] = useState<string | undefined>();
  const [skipped, setSkipped] = useState<string[]>([]);
  const [picked, setPicked] = useState<{ id: string; n: number } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const items = state.ratings ?? [];
  const canRate = !!me && !me.isGuest;
  const queue = items.filter((r) => r.authorId !== 'me' && !r.closed && r.scores.me === undefined && !skipped.includes(r.id));
  const current = queue[0];
  const mine = items.filter((r) => r.authorId === 'me');

  const add = () => {
    if (!canRate) {
      showAlert('Kayıt ol', 'Kombin paylaşmak ve puanlamak için hesap gerekir.');
      return;
    }
    const err = store.addRating(caption, photo);
    if (err) showAlert('Olmadı', err);
    else {
      setCaption('');
      setPhoto(undefined);
      setComposeOpen(false);
    }
  };

  const rate = (r: RatingItem, n: number) => {
    if (!canRate) {
      showAlert('Kayıt ol', 'Puanlamak için hesap gerekir.');
      return;
    }
    if (picked) return;
    setPicked({ id: r.id, n });
    timer.current = setTimeout(() => {
      store.rateItem(r.id, n);
      setPicked(null);
    }, AUTO_NEXT_MS);
  };

  const skip = (r: RatingItem) => setSkipped((s) => [...s, r.id]);
  const shownScore = (r: RatingItem) => (picked?.id === r.id ? picked.n : undefined);
  const cellW = (width - S.md * 2 - 4 * 6) / 5;

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <AnimatedBackdrop />
      <View style={styles.top}>
        <View style={styles.brand}>
          <Logo size={22} />
          <ChristmasTree size={20} />
        </View>
        <Pressable onPress={() => setComposeOpen((o) => !o)} hitSlop={10} accessibilityLabel="Kombin ekle" style={{ padding: 4 }}>
          <Ionicons name={composeOpen ? 'close' : 'add-circle-outline'} size={26} color={C.text} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.list} keyboardShouldPersistTaps="handled">
        {composeOpen ? (
          <View style={styles.compose}>
            <Text style={styles.title}>Seçimimi puanlat</Text>
            <Text style={styles.sub}>Tek bir seçim, 1 ile 10 arası puan. Diğerleri senin kombinini puanlar.</Text>
            <Pressable
              onPress={async () => {
                const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8, exif: false });
                if (!res.canceled) setPhoto(res.assets[0].uri);
              }}
              style={styles.photoBtn}
              accessibilityRole="button">
              {photo ? (
                <Image source={{ uri: photo }} style={styles.photoPreview} contentFit="cover" />
              ) : (
                <View style={styles.photoEmpty}>
                  <Ionicons name="camera-outline" size={22} color={C.sub} />
                  <Text style={styles.photoText}>Fotoğraf ekle (zorunlu)</Text>
                </View>
              )}
            </Pressable>
            <TextInput
              value={caption}
              onChangeText={setCaption}
              placeholder="Seçimini kısaca anlat (örn. beyaz tişört, mavi jean)"
              placeholderTextColor={C.faint}
              style={styles.input}
              multiline
              maxLength={140}
            />
            <Button title="Seçimimi ekle" icon="add" disabled={!photo} onPress={add} />
          </View>
        ) : null}

        {current ? (
          <View style={[styles.card, { width: width - S.md * 2 }]}>
            <View style={styles.author}>
              <Avatar user={current.authorId === 'me' ? me : state.users[current.authorId]} size={36} />
              <View style={{ flex: 1 }}>
                <Text style={styles.by}>{authorName(current.authorId)}</Text>
                <Text style={styles.meta}>{queue.length} kombin sırada</Text>
              </View>
            </View>
            {current.caption ? <Text style={styles.question}>{current.caption}</Text> : null}
            {current.photoUri ? (
              <Image source={{ uri: current.photoUri }} style={[styles.photo, { height: Math.min(560, width * 1.25) }]} contentFit="cover" />
            ) : null}

            <View style={styles.scale}>
              {SCALE.map((n) => {
                const on = shownScore(current) === n;
                return (
                  <Pressable
                    key={n}
                    onPress={() => rate(current, n)}
                    disabled={!canRate || !!picked}
                    accessibilityRole="button"
                    accessibilityLabel={`${n} puan ver`}
                    style={[styles.dot, { width: cellW, height: cellW * 0.7 }, on && styles.dotOn]}>
                    <Text style={[styles.dotText, on && styles.dotTextOn]}>{n}</Text>
                  </Pressable>
                );
              })}
            </View>
            <Text style={styles.hint}>Puanın değiştirilemez · Sonucu sadece paylaşan görür</Text>
            <Button title="Geç" variant="secondary" icon="play-skip-forward-outline" onPress={() => skip(current)} disabled={!!picked} />
          </View>
        ) : (
          <EmptyState
            icon="star-outline"
            title={items.some((r) => r.authorId !== 'me') ? 'Hepsini puanladın' : 'Henüz puanlanacak seçim yok'}
            text={skipped.length ? 'Geçtiğin seçimler hâlâ bekliyor.' : 'Yeni seçimler geldiğinde burada görünecek.'}
            action={
              skipped.length ? <Button title="Geçtiklerimi göster" icon="refresh" onPress={() => setSkipped([])} style={{ marginTop: S.sm }} /> : undefined
            }
          />
        )}

        {mine.length ? (
          <>
            <Text style={styles.section}>Seçimlerin</Text>
            {mine.map((item) => {
              const values = Object.values(item.scores);
              const avg = values.length ? values.reduce((a, b) => a + b, 0) / values.length : null;
              return (
                <View key={item.id} style={styles.mineCard}>
                  {item.photoUri ? <Image source={{ uri: item.photoUri }} style={styles.minePhoto} contentFit="cover" /> : null}
                  <View style={{ flex: 1, gap: 4 }}>
                    {item.caption ? <Text style={styles.caption} numberOfLines={2}>{item.caption}</Text> : null}
                    <Text style={styles.avg}>
                      {avg === null ? 'Henüz puan yok' : `Ortalama ${avg.toFixed(1)} / 10 · ${values.length} puan`}
                    </Text>
                    {item.closed ? (
                      <Text style={styles.hint}>Puanlama bitti.</Text>
                    ) : (
                      <Pressable
                        onPress={() =>
                          showAlert('Puanlama bitsin mi?', 'Bu seçime yeni puan verilemeyecek.', [
                            { text: 'Vazgeç', style: 'cancel' },
                            { text: 'Bitir', onPress: () => store.closeRating(item.id) },
                          ])
                        }>
                        <Text style={styles.endText}>Puanlamayı bitir</Text>
                      </Pressable>
                    )}
                  </View>
                </View>
              );
            })}
          </>
        ) : null}
      </ScrollView>
      <Snowfall />
    </SafeAreaView>
  );

  function authorName(id: string) {
    return id === 'me' ? `${me?.username ?? 'sen'} (sen)` : state.users[id]?.username ?? 'kullanıcı';
  }
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.screen },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: S.md, paddingVertical: S.sm },
  list: { padding: S.md, gap: S.md, paddingBottom: 90 },
  compose: { gap: S.sm, marginBottom: S.sm },
  title: { fontSize: 22, fontWeight: '900', color: C.text },
  sub: { fontSize: 14, color: C.sub },
  input: {
    backgroundColor: C.card, borderWidth: 1, borderColor: C.line, borderRadius: R.md, padding: S.md, fontSize: 15, color: C.text,
    minHeight: 64, textAlignVertical: 'top',
  },
  card: { alignSelf: 'center', gap: S.sm + 2 },
  author: { flexDirection: 'row', alignItems: 'center', gap: S.sm },
  by: { fontSize: 14, color: C.text, fontWeight: '800' },
  meta: { fontSize: 12, color: C.sub },
  question: { fontSize: 24, fontWeight: '900', color: C.text, lineHeight: 30, letterSpacing: -0.4 },
  photo: { width: '100%', borderRadius: R.lg },
  scale: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 8 },
  dot: { borderRadius: R.md, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center', backgroundColor: C.card },
  dotOn: { backgroundColor: C.text, borderColor: C.text },
  dotText: { color: C.text, fontWeight: '800', fontSize: 16 },
  dotTextOn: { color: C.bg },
  hint: { fontSize: 12, color: C.faint, textAlign: 'center' },
  photoBtn: { borderRadius: R.md, overflow: 'hidden', borderWidth: 1, borderColor: C.line, backgroundColor: C.card },
  photoEmpty: { height: 96, alignItems: 'center', justifyContent: 'center', gap: 6 },
  photoPreview: { width: '100%', height: 180 },
  photoText: { fontSize: 13, color: C.sub, fontWeight: '600' },
  section: { fontSize: 15, fontWeight: '800', color: C.text, marginTop: S.md },
  mineCard: {
    flexDirection: 'row', gap: S.sm, backgroundColor: C.card, borderRadius: R.lg, borderWidth: 1, borderColor: C.line, padding: S.sm,
  },
  minePhoto: { width: 72, height: 72, borderRadius: R.md },
  caption: { fontSize: 15, color: C.text, fontWeight: '600' },
  avg: { fontSize: 13, color: C.accent, fontWeight: '700' },
  endText: { fontSize: 13, color: C.sub, fontWeight: '700', textDecorationLine: 'underline' },
});

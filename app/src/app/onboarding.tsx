import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useRef, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Logo } from '@/components/logo';
import { Button } from '@/components/ui';
import { LEGAL } from '@/constants/legal';
import { C, R, S, shadow } from '@/constants/theme';
import { useStore } from '@/data/store';

type Art = 'ask' | 'vote' | 'points';

const SLIDES: { art: Art; title: string; text: string }[] = [
  { art: 'ask', title: 'Arada mı kaldın?', text: 'Kombin, ruj, saç, telefon, restoran… Seçeneklerini fotoğrafla, tek soruyla paylaş.' },
  { art: 'vote', title: 'Topluluk dakikalar içinde seçsin', text: 'Kör oylama sayesinde kimse kalabalığa uymaz. 15 dakikadan 24 saate kadar süreyi sen belirle.' },
  { art: 'points', title: 'Oy ver, Stil Puanı topla', text: 'Tek dokunuşla oy ver. Kazanan seçeneği bildikçe puanın ve rozetlerin artsın.' },
];

export default function Onboarding() {
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(0);
  const list = useRef<FlatList<(typeof SLIDES)[number]>>(null);
  const store = useStore();
  const last = index === SLIDES.length - 1;

  const go = (i: number) => {
    list.current?.scrollToOffset({ offset: i * width, animated: true });
    setIndex(i);
  };

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.top}>
        <Logo size={24} />
        {!last ? (
          <Pressable onPress={() => go(SLIDES.length - 1)} hitSlop={10}>
            <Text style={styles.skip}>Atla</Text>
          </Pressable>
        ) : null}
      </View>
      <View style={{ flex: 1 }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        {width > 0 ? (
          <FlatList
            ref={list}
            data={SLIDES}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            keyExtractor={(s) => s.title}
            onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
            renderItem={({ item }) => (
              <View style={[styles.slide, { width }]}>
                <Illustration art={item.art} />
                <View style={{ gap: S.sm }}>
                  <Text style={styles.title}>{item.title}</Text>
                  <Text style={styles.text}>{item.text}</Text>
                </View>
              </View>
            )}
          />
        ) : null}
      </View>
      <View style={styles.dots}>
        {SLIDES.map((s, i) => (
          <Pressable key={s.title} onPress={() => go(i)} hitSlop={6}>
            <View style={[styles.dot, i === index && styles.dotOn]} />
          </Pressable>
        ))}
      </View>
      <View style={styles.actions}>
        {last ? (
          <Button title="Hesap oluştur" onPress={() => router.push('/login')} />
        ) : (
          <Button title="Devam" icon="arrow-forward" onPress={() => go(index + 1)} />
        )}
        <Button
          title="Kayıt olmadan gez"
          variant="ghost"
          onPress={() => {
            store.startAsGuest();
            router.replace('/vote');
          }}
        />
        <Text style={styles.legal}>
          Devam ederek{' '}
          <Text style={styles.legalLink} onPress={() => WebBrowser.openBrowserAsync(LEGAL.terms).catch(() => {})}>
            Kullanım Koşulları
          </Text>
          {'nı ve '}
          <Text style={styles.legalLink} onPress={() => WebBrowser.openBrowserAsync(LEGAL.privacy).catch(() => {})}>
            Gizlilik ve KVKK Aydınlatma Metni
          </Text>
          {'ni kabul edersin. onetwopick 18 yaş ve üzeri içindir.'}
        </Text>
      </View>
    </SafeAreaView>
  );
}

/** Slayt görselleri: uygulamanın kendi kartlarından küçük bir sahne. */
function Illustration({ art }: { art: Art }) {
  if (art === 'points') {
    return (
      <View style={styles.art}>
        <LinearGradient colors={['#FFE29A', '#F6B93B']} style={styles.badge}>
          <Ionicons name="star" size={64} color="#fff" />
        </LinearGradient>
        <View style={[styles.floatPill, { top: 18, right: 24 }]}>
          <Text style={styles.floatText}>+5 Stil Puanı</Text>
        </View>
        <View style={[styles.floatPill, { bottom: 22, left: 18 }]}>
          <Ionicons name="ribbon" size={14} color={C.accent} />
          <Text style={styles.floatText}>Rozet: İlk 100 oy</Text>
        </View>
      </View>
    );
  }
  const vote = art === 'vote';
  return (
    <View style={styles.art}>
      <View style={styles.mock}>
        <Text style={styles.mockQ}>İlk date için hangisi?</Text>
        <View style={{ flexDirection: 'row', gap: 8, flex: 1 }}>
          <Tile colors={['#4B4453', '#26222B']} emoji="👗" pct={vote ? 72 : undefined} win={vote} />
          <Tile colors={['#5D7BC6', '#2E4A8A']} emoji="🧥" pct={vote ? 28 : undefined} />
        </View>
      </View>
      {!vote ? (
        <View style={[styles.floatPill, { top: 6, right: 6 }]}>
          <Ionicons name="time-outline" size={14} color={C.accent} />
          <Text style={styles.floatText}>30 dk</Text>
        </View>
      ) : (
        <View style={[styles.floatPill, { bottom: 6, right: 6 }]}>
          <Ionicons name="people" size={14} color={C.accent} />
          <Text style={styles.floatText}>128 oy</Text>
        </View>
      )}
    </View>
  );
}

function Tile({ colors, emoji, pct, win }: { colors: readonly [string, string]; emoji: string; pct?: number; win?: boolean }) {
  return (
    <LinearGradient colors={colors} style={[styles.tile, win && { borderColor: C.accent }]}>
      <Text style={{ fontSize: 44 }}>{emoji}</Text>
      {pct != null ? (
        <View style={styles.tileResult}>
          <Text style={styles.tilePct}>%{pct}</Text>
        </View>
      ) : null}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.screen },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: S.lg, paddingTop: S.sm, minHeight: 44 },
  skip: { color: C.sub, fontWeight: '700', fontSize: 15 },
  slide: { justifyContent: 'center', paddingHorizontal: S.lg, gap: S.xl },
  title: { fontSize: 28, fontWeight: '900', color: C.text, textAlign: 'center', letterSpacing: -0.5, lineHeight: 34 },
  text: { fontSize: 16, color: C.sub, textAlign: 'center', lineHeight: 23, paddingHorizontal: S.sm },
  art: { height: 260, alignItems: 'center', justifyContent: 'center' },
  mock: { width: 240, height: 230, backgroundColor: C.card, borderRadius: R.lg, padding: 12, gap: 10, ...shadow.lg },
  mockQ: { fontWeight: '800', color: C.text, fontSize: 15 },
  tile: { flex: 1, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: 'transparent', overflow: 'hidden' },
  tileResult: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '45%', backgroundColor: 'rgba(20,16,24,0.55)', alignItems: 'center', justifyContent: 'center' },
  tilePct: { color: '#fff', fontSize: 28, fontWeight: '900' },
  badge: { width: 150, height: 150, borderRadius: 75, alignItems: 'center', justifyContent: 'center', ...shadow.lg },
  floatPill: {
    position: 'absolute', flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: C.card,
    borderRadius: R.pill, paddingHorizontal: 12, paddingVertical: 8, ...shadow.md,
  },
  floatText: { fontWeight: '800', color: C.text, fontSize: 13 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 8, marginVertical: S.md },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: C.line },
  dotOn: { backgroundColor: C.accent, width: 22 },
  actions: { paddingHorizontal: S.lg, gap: S.sm, paddingBottom: S.md },
  legal: { fontSize: 11, color: C.faint, textAlign: 'center', marginTop: S.xs, lineHeight: 15 },
  legalLink: { color: C.sub, textDecorationLine: 'underline' },
});

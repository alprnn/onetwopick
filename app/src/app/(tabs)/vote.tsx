import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AnimatedBackdrop } from '@/components/animated-backdrop';
import { chrome } from '@/components/chrome';
import { Logo } from '@/components/logo';
import { Button, EmptyState } from '@/components/ui';
import { StoriesBar } from '@/components/stories-bar';
import { VoteAd } from '@/components/vote-ad';
import { NewYearBanner } from '@/components/new-year-banner';
import { ChristmasTree, Snowfall } from '@/components/winter-decor';
import { VoteCard } from '@/components/vote-card';
import { GUEST_VOTE_LIMIT } from '@/constants/options';
import { C, R, S } from '@/constants/theme';
import { selectFeed, useStore } from '@/data/store';
import type { FeedTab } from '@/data/types';
import { useNow } from '@/hooks/use-now';

/** Yeni ikilem sayısı bu kadar kaldığında daha fazla içerik istenir. */
const LOAD_MORE_AHEAD = 3;

export default function VoteScreen() {
  const store = useStore();
  const { state } = store;
  const now = useNow(5000);
  const tab: FeedTab = 'forYou';
  // Akış anlık görüntüsü: oy verilen kart hemen kaybolmasın, sonuçlar görünsün.
  const [ids, setIds] = useState<string[]>(() => selectFeed(state, 'forYou', Date.now()));
  const [height, setHeight] = useState(0);
  // Kararlı liste yüksekliği: üst bar ve hikâye şeridi animasyonu bitince güncellenir
  const [stableH, setStableH] = useState(0);
  // Hikâye şeridi: yalnızca listenin en üstünde görünür, aşağı kaydırınca solar
  const [barH, setBarH] = useState(0);
  const [barShown, setBarShown] = useState(true);
  const barShownRef = useRef(true);
  const barOpacity = useRef(new Animated.Value(1)).current;
  const onScroll = useCallback(
    (e: { nativeEvent: { contentOffset: { y: number } } }) => {
      const show = e.nativeEvent.contentOffset.y < 24;
      if (show === barShownRef.current) return;
      barShownRef.current = show;
      setBarShown(show);
      Animated.timing(barOpacity, { toValue: show ? 1 : 0, duration: 200, useNativeDriver: true }).start();
    },
    [barOpacity],
  );
  useEffect(() => {
    const t = setTimeout(() => setStableH(height), 280);
    return () => clearTimeout(t);
  }, [height]);
  const [, setIndex] = useState(0);
  const listRef = useRef<FlatList<string>>(null);

  // Üst bar: aşağı kaydırınca gizlenir, yukarı kaydırınca geri gelir
  const lastIndex = useRef(0);

  // Sekme çubuğu: ekran kapanınca her zaman geri gelsin
  useEffect(() => () => chrome.setTabBarHidden(false), []);

  // Yeni eklenen ikilemleri akışa ekle (sonsuz kaydırma)
  useEffect(() => {
    const fresh = selectFeed(state, tab, Date.now()).filter((id) => !ids.includes(id));
    if (fresh.length) setIds((prev) => [...prev, ...fresh]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.posts.length]);

  const refresh = useCallback(() => {
    setIds(selectFeed(store.state, tab, Date.now()));
    setIndex(0);
    listRef.current?.scrollToOffset({ offset: 0, animated: false });
  }, [store.state]);

  // Anlık görüntü boşsa (ör. veriler sunucudan henüz gelmediyse) güncel akışı kullan
  const shown = ids.length ? ids : selectFeed(state, tab, now);
  const allPosts = shown
    .map((id) => state.posts.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => !!p && !state.hidden.includes(p.id) && !state.blocked.includes(p.authorId));
  const posts = allPosts;

  const postsLen = useRef(posts.length);
  postsLen.current = posts.length;
  const storeRef = useRef(store);
  storeRef.current = store;

  const next = (i: number) => {
    if (i + 1 < posts.length) listRef.current?.scrollToIndex({ index: i + 1, animated: true });
    else refresh();
  };

  const onViewable = useCallback(
    ({ viewableItems }: { viewableItems: { index?: number | null }[] }) => {
      const i = viewableItems[0]?.index;
      if (i == null) return;
      setIndex(i);
      if (i >= postsLen.current - LOAD_MORE_AHEAD) storeRef.current.loadMore();
      if (i !== lastIndex.current) {
        const goingDown = i > lastIndex.current;
        lastIndex.current = i;
      }
    },
    [],
  );

  const itemH = stableH;
  const unread = state.notifications.filter((n) => !n.read).length;
  const me = state.me;
  const guestLeft = me?.isGuest ? Math.max(0, GUEST_VOTE_LIMIT - me.voteCount) : null;

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <AnimatedBackdrop />

      <View>
        <View style={styles.top}>
          <View style={styles.brand}>
            <Logo size={22} />
            <ChristmasTree size={20} />
          </View>
          <View style={styles.actions}>
            <Pressable onPress={() => router.push('/tasks')} hitSlop={10} accessibilityLabel="Görevler" style={{ padding: 4 }}>
              <Ionicons name="trophy-outline" size={24} color={C.text} />
            </Pressable>
            <Pressable onPress={() => router.navigate('/explore')} hitSlop={10} accessibilityLabel="Ara" style={{ padding: 4 }}>
              <Ionicons name="search-outline" size={24} color={C.text} />
            </Pressable>
            <Pressable onPress={() => router.push('/notifications')} hitSlop={10} accessibilityLabel="Bildirimler" style={{ padding: 4 }}>
              <Ionicons name={unread ? 'heart' : 'heart-outline'} size={26} color={C.text} />
              {unread ? (
                <View style={styles.dot}>
                  <Text style={styles.dotText}>{unread > 9 ? '9+' : unread}</Text>
                </View>
              ) : null}
            </Pressable>
          </View>
        </View>
      </View>

      <NewYearBanner />

      {guestLeft !== null ? (
        <Pressable style={styles.guest} onPress={() => router.push('/login')}>
          <Text style={styles.guestText}>
            Misafir modu · {guestLeft} oy hakkın kaldı · <Text style={{ fontWeight: '800' }}>Kayıt ol</Text>
          </Text>
        </Pressable>
      ) : null}

      <View style={{ flex: 1 }} onLayout={(e) => setHeight(e.nativeEvent.layout.height)}>
        {posts.length > 0 ? (
          <Animated.View
            pointerEvents={barShown ? 'box-none' : 'none'}
            style={[styles.barOverlay, { opacity: barOpacity }]}>
            <View onLayout={(e) => setBarH(e.nativeEvent.layout.height)}>
              <StoriesBar />
            </View>
          </Animated.View>
        ) : null}
        {stableH > 0 && posts.length > 0 ? (
          <FlatList
            key={stableH}
            initialScrollIndex={Math.max(0, Math.min(lastIndex.current, posts.length - 1))}
            ref={listRef}
            data={posts.map((p) => p.id)}
            keyExtractor={(id) => id}
            bounces={false}
            overScrollMode="never"
            showsVerticalScrollIndicator={false}
            decelerationRate="normal"
            getItemLayout={(_, i) => ({ length: itemH, offset: barH + itemH * i, index: i })}
            onScroll={onScroll}
            scrollEventThrottle={16}
            ListHeaderComponent={<View style={{ height: barH }} />}
            onViewableItemsChanged={onViewable}
            viewabilityConfig={{ itemVisiblePercentThreshold: 60 }}
            renderItem={({ item, index: i }) => {
              const p = posts.find((x) => x.id === item);
              return p ? <VoteCard post={p} height={itemH} onNext={() => next(i)} /> : null;
            }}
            ListFooterComponent={
              <View style={{ height: stableH, justifyContent: 'center' }}>
                <EmptyState
                  icon="checkmark-done-circle-outline"
                  title="Hepsini oyladın!"
                  text="Yeni ikilemler sürekli geliyor."
                  action={
                    <Button
                      title="Yenile"
                      icon="refresh"
                      onPress={() => {
                        store.refresh();
                        refresh();
                      }}
                      style={{ marginTop: S.sm }}
                    />
                  }
                />
              </View>
            }
          />
        ) : stableH > 0 ? (
          <View style={{ flex: 1, justifyContent: 'center' }}>
            <EmptyState
              icon="sparkles-outline"
              title="Bu kategoride şimdilik bir şey yok"
              text="Başka bir kategori seç ya da yeni paylaşımları bekle."
              action={
                <Button
                  title="Yenile"
                  icon="refresh"
                  onPress={() => {
                    store.refresh();
                    refresh();
                  }}
                  style={{ marginTop: S.sm }}
                />
              }
            />
          </View>
        ) : null}
      </View>
      <VoteAd />
      <Snowfall />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.screen },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: S.md, paddingVertical: S.sm, backgroundColor: '#FFFFFF' },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: S.sm },
  chipsWrap: { backgroundColor: 'rgba(255,255,255,0.9)', paddingVertical: S.sm },
  chips: { paddingHorizontal: S.md, gap: S.sm },
  chip: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: R.pill, borderWidth: 1, borderColor: C.line, backgroundColor: C.card,
  },
  chipOn: { backgroundColor: C.text, borderColor: C.text },
  chipText: { fontWeight: '700', color: C.text, fontSize: 13 },
  chipTextOn: { color: C.bg },
  guest: { marginHorizontal: S.md, backgroundColor: C.accentSoft, borderRadius: R.sm, padding: S.sm },
  dot: {
    position: 'absolute', top: -2, right: -4, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4,
    backgroundColor: '#FF3B30', alignItems: 'center', justifyContent: 'center',
  },
  dotText: { color: '#FFFFFF', fontSize: 10, fontWeight: '800' },
  guestText: { color: C.accent, textAlign: 'center', fontSize: 13 },
  barOverlay: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 5 },
});

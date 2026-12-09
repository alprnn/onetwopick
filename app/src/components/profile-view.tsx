import { AnimatedBackdrop } from '@/components/animated-backdrop';
import { LinearGradient } from 'expo-linear-gradient';
import { Image } from 'expo-image';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ActionSheet } from '@/components/action-sheet';
import { SantaHat, Snowfall } from '@/components/winter-decor';
import { AvatarRing } from '@/components/avatar-ring';
import { EmptyState, OptionImage, VerifiedBadge } from '@/components/ui';
import { InviteCard } from '@/components/invite-card';
import { ProfileShareCard } from '@/components/profile-share-card';
import type { AppState, Post } from '@/data/types';
import { BADGES } from '@/constants/badges';
import { SITE } from '@/constants/legal';
import { C, R, S } from '@/constants/theme';
import { useStore, userOf } from '@/data/store';
import type { ProfileInfo } from '@/data/shared';
import { useNow } from '@/hooks/use-now';
import { showAlert, showToast } from '@/lib/alert';
import { timeLeft, totalVotes } from '@/lib/util';

const compact = (n: number) =>
  n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1).replace('.0', '')}M` : n >= 10_000 ? `${(n / 1000).toFixed(1).replace('.0', '')}B` : String(n);

/** Instagram tarzı ızgara: 3 sütun, kare kutular, aralarında 2 px boşluk. */
const GRID_GAP = 2;

/**
 * Profil: ortalanmış başlık (fotoğraf, ad, biyografi), tek satır sayılar, rozetler
 * ve altında ikon sekmeleriyle ızgara (anketler, kombinler, oy sonuçları).
 */
export function ProfileView({ userId, standalone }: { userId: string; standalone?: boolean }) {
  const store = useStore();
  const { state } = store;
  const own = userId === 'me';
  const user = userOf(state, userId);
  const [info, setInfo] = useState<ProfileInfo | null>(null);
  const [menu, setMenu] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const { width: pageW } = useWindowDimensions();
  const tileW = (pageW - GRID_GAP * 2) / 3;
  const [pageIdx, setPageIdx] = useState(0);
  const pagerRef = useRef<unknown>(null);
  const goPage = (i: number) => {
    setPageIdx(i);
    (pagerRef.current as { scrollTo: (o: { x: number; animated: boolean }) => void } | null)?.scrollTo({ x: i * pageW, animated: true });
  };

  const loadProfile = store.loadProfile;
  useEffect(() => {
    let alive = true;
    loadProfile(userId)
      .then((i) => alive && setInfo(i))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [loadProfile, userId]);

  if (!user) return <EmptyState icon="person-outline" title="Kullanıcı bulunamadı" />;

  const following = state.following.includes(userId);
  const blocked = state.blocked.includes(userId);
  const posts = state.posts
    .filter((p) => p.authorId === userId && (own || p.visibility === 'public' || following) && (own || !p.anonymous))
    .sort((a, b) => Number(b.status === 'active') - Number(a.status === 'active') || b.createdAt - a.createdAt);
  const ratings = (state.ratings ?? []).filter((r) => r.authorId === userId);
  const hasActive = posts.some((p) => p.status === 'active');
  const myStory = own
    ? (state.stories ?? [])
        .filter((x) => x.authorId === 'me' && Date.now() - x.createdAt < 24 * 3600 * 1000)
        .sort((a, b) => b.createdAt - a.createdAt)[0]
    : undefined;
  const hasStory = !!myStory;
  const followers = info?.followers ?? 0;
  const followingCount = own ? state.following.length : info?.following ?? 0;
  const earned = own ? earnedTitles(state) : [];

  const share = () => setShareOpen(true);

  // Sekmeler: anketler, kombinler (+ kendi profilinde oy sonuçları)
  const tabs: { icon: keyof typeof Ionicons.glyphMap; label: string }[] = [
    { icon: 'grid-outline', label: 'Anketler' },
    { icon: 'play-circle-outline', label: 'Kombinler' },
    ...(own ? [{ icon: 'stats-chart-outline' as const, label: 'Oylamalarım' }] : []),
  ];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.screen }} edges={standalone ? [] : ['top']}>
      {!standalone ? <AnimatedBackdrop /> : null}
      {!standalone && own ? (
        <View style={styles.topBar}>
          <Text style={styles.topTitle}>Profil</Text>
          <View style={{ flex: 1 }} />
          <Pressable onPress={share} hitSlop={10} accessibilityLabel="Profili paylaş">
            <Ionicons name="share-outline" size={24} color={C.text} />
          </Pressable>
          <Pressable onPress={() => router.push('/settings')} hitSlop={10} accessibilityLabel="Ayarlar">
            <Ionicons name="settings-outline" size={24} color={C.text} />
          </Pressable>
        </View>
      ) : null}

      <ProfileShareCard
        visible={shareOpen}
        onClose={() => setShareOpen(false)}
        user={user}
        stats={{
          puan: own ? state.me?.stylePoints ?? 0 : 0,
          anketler: posts.length,
          takipci: followers,
          takip: followingCount,
        }}
        badges={earned}
      />

      <ScrollView contentContainerStyle={{ paddingBottom: S.xl }}>
        {/* Başlık: ortalanmış */}
        <LinearGradient colors={['#0B2A17', '#0F5A2E', '#C8102E']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.headBg}>
        <View style={styles.head}>
          {own ? <SantaHat size={38} /> : null}
          <Pressable
            onPress={() => {
              if (myStory) router.push({ pathname: '/story/[id]', params: { id: myStory.id } });
              else if (own) router.push('/edit-profile');
            }}
            accessibilityLabel="Profil fotoğrafı">
            <AvatarRing user={user} size={88} active={hasActive || hasStory} />
          </Pressable>
          {hasStory ? <Text style={styles.storyTag}>Hikâyen yayında</Text> : null}
          <View style={styles.nameRow}>
            <Text style={styles.name}>@{user.username}</Text>
            {user.verified ? <VerifiedBadge size={17} /> : null}
          </View>
          <View style={styles.badges}>
            {user.brand ? <Badge text="Marka" /> : null}
            {user.stylist ? <Badge text="Stilist" accent /> : null}
            {earned.map((b) => <Badge key={b} text={b} accent />)}
          </View>
          {user.city ? <Text style={styles.city}>📍 {user.city}</Text> : null}
          {user.bio ? (
            <Text style={styles.bio}>{user.bio}</Text>
          ) : own ? (
            <Pressable onPress={() => router.push('/edit-profile')}>
              <Text style={[styles.bio, { color: C.sub }]}>+ Kendinden bahset</Text>
            </Pressable>
          ) : null}
        </View>
        <Snowfall height={300} />
        </LinearGradient>

        {/* Sayılar: tek satır kutu */}
        <View style={styles.stats}>
          <Stat value={posts.length} label="Anket" />
          <View style={styles.statSep} />
          {own ? (
            <>
              <Stat value={state.me?.stylePoints ?? 0} label="Oy puanı" />
              <View style={styles.statSep} />
            </>
          ) : null}
          <Stat value={followers} label="Takipçi" loading={!info} />
          <View style={styles.statSep} />
          <Stat value={followingCount} label="Takip" loading={!own && !info} />
        </View>

        {/* Butonlar */}
        <View style={styles.actions}>
          {own ? (
            <>
              <ActionButton title="Profili düzenle" icon="create-outline" onPress={() => router.push('/edit-profile')} />
              <ActionButton title="Yeni anket" icon="add" primary onPress={() => router.push('/create')} />
            </>
          ) : blocked ? (
            <ActionButton title="Engeli kaldır" onPress={() => store.unblock(userId)} />
          ) : (
            <>
              {!state.me?.isGuest ? (
                <ActionButton
                  title={following ? 'Takiptesin' : 'Takip et'}
                  icon={following ? 'checkmark' : 'person-add-outline'}
                  primary={!following}
                  onPress={() => {
                    store.toggleFollow(userId);
                    setInfo((i) => (i ? { ...i, followers: i.followers + (following ? -1 : 1) } : i));
                  }}
                />
              ) : null}
              <ActionButton title="Paylaş" icon="share-outline" onPress={share} />
              <Pressable style={styles.moreBtn} onPress={() => setMenu(true)} accessibilityLabel="Diğer">
                <Ionicons name="ellipsis-horizontal" size={18} color={C.text} />
              </Pressable>
            </>
          )}
        </View>

        {own ? <InviteCard username={user.username} /> : null}
        {own ? <BadgeList state={state} /> : null}

        {blocked ? (
          <EmptyState icon="ban-outline" title="Bu kullanıcıyı engelledin" text="Anketlerini görmek için engeli kaldır." />
        ) : (
          <>
            {/* İkon sekmeleri: Instagram gibi, aktif sekmenin altında çizgi */}
            <View style={styles.iconTabs}>
              {tabs.map((t, i) => (
                <Pressable
                  key={t.label}
                  onPress={() => goPage(i)}
                  accessibilityRole="tab"
                  accessibilityLabel={t.label}
                  accessibilityState={{ selected: pageIdx === i }}
                  style={styles.iconTab}>
                  <Ionicons name={pageIdx === i ? (t.icon.replace('-outline', '') as keyof typeof Ionicons.glyphMap) : t.icon} size={24} color={pageIdx === i ? C.text : C.faint} />
                  <View style={[styles.iconTabLine, pageIdx === i && styles.iconTabLineOn]} />
                </Pressable>
              ))}
            </View>
            <ScrollView
              ref={(r) => { pagerRef.current = r; }}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={(e) => setPageIdx(Math.round(e.nativeEvent.contentOffset.x / pageW))}
              style={{ flexGrow: 0 }}>
              <View style={{ width: pageW }}>
                {posts.length ? (
                  <View style={styles.grid}>
                    {posts.map((p) => (
                      <PollTile key={p.id} post={p} width={tileW} />
                    ))}
                  </View>
                ) : (
                  <EmptyState
                    icon="stats-chart-outline"
                    title={own ? 'Henüz anket açmadın' : 'Henüz anket yok'}
                    text={own ? 'Arada kaldığın ilk şeyi sor, topluluk seçsin.' : undefined}
                  />
                )}
              </View>
              <View style={{ width: pageW }}>
                {ratings.length ? (
                  <View style={styles.grid}>
                    {ratings.map((r) => (
                      <RatingTile key={r.id} rating={r} width={tileW} />
                    ))}
                  </View>
                ) : (
                  <EmptyState icon="shirt-outline" title={own ? 'Henüz kombin paylaşmadın' : 'Henüz kombin yok'} text={own ? 'Puanla sekmesinden kombinini ekleyebilirsin.' : undefined} />
                )}
              </View>
              {own ? (
                <View style={{ width: pageW }}>
                  <OwnPollResults posts={posts} />
                </View>
              ) : null}
            </ScrollView>
          </>
        )}
      </ScrollView>

      {!own ? (
        <ActionSheet
          visible={menu}
          title={user.username}
          onClose={() => setMenu(false)}
          actions={[
            {
              label: 'Profili şikayet et', icon: 'flag-outline', destructive: true,
              onPress: () => {
                store.reportUser(userId);
                showToast('Şikayetin alındı. Ekibimiz 24 saat içinde inceleyecek.');
              },
            },
            {
              label: `${user.username} engelle`, icon: 'ban-outline', destructive: true,
              onPress: () =>
                showAlert('Engellensin mi?', 'Birbirinizin paylaşımlarını ve yorumlarını görmeyeceksiniz.', [
                  { text: 'Vazgeç', style: 'cancel' },
                  { text: 'Engelle', style: 'destructive', onPress: () => store.block(userId) },
                ]),
            },
          ]}
        />
      ) : null}
    </SafeAreaView>
  );
}

/** Grid kutusu: anket, kare, ilk seçenek fotoğrafı; altta durum etiketi. */
function PollTile({ post, width }: { post: Post; width: number }) {
  const now = useNow(30000);
  const active = post.status === 'active';
  const total = totalVotes(post);
  return (
    <Pressable
      style={({ pressed }) => [{ width, height: width, backgroundColor: C.fill }, pressed && { opacity: 0.85 }]}
      onPress={() => router.push({ pathname: '/post/[id]', params: { id: post.id } })}
      accessibilityLabel={post.question}>
      {post.options[0] ? <OptionImage option={post.options[0]} compact style={StyleSheet.absoluteFill} /> : null}
      <View style={[styles.tileBadge, { backgroundColor: active ? C.dark : C.green }]}>
        <Text style={styles.tileBadgeText}>{active ? timeLeft(post.endsAt, now) : 'Sonuçlandı'}</Text>
      </View>
      <View style={styles.tileFoot}>
        <Ionicons name="stats-chart" size={11} color="#fff" />
        <Text style={styles.tileFootText}>{compact(total)}</Text>
      </View>
    </Pressable>
  );
}

/** Grid kutusu: kombin fotoğrafı ve ortalama puan. */
function RatingTile({ rating, width }: { rating: { id: string; caption: string; photoUri?: string; scores: Record<string, number> }; width: number }) {
  const vals = Object.values(rating.scores);
  const avg = vals.length ? (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1) : null;
  return (
    <View style={{ width, height: width, backgroundColor: C.fill, overflow: 'hidden' }}>
      {rating.photoUri ? (
        <Image source={{ uri: rating.photoUri }} style={StyleSheet.absoluteFill} contentFit="cover" />
      ) : (
        <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center', padding: 8 }]}>
          <Text style={{ color: C.sub, fontWeight: '700', textAlign: 'center' }} numberOfLines={3}>{rating.caption}</Text>
        </View>
      )}
      <View style={styles.tileFoot}>
        <Ionicons name="star" size={11} color="#fff" />
        <Text style={styles.tileFootText}>{avg ?? '—'} / 10</Text>
      </View>
    </View>
  );
}

/** Rozetler: her rozetin nasıl kazanıldığı, karşılığında verilen puan ve durumu. */
function BadgeList({ state }: { state: AppState }) {
  const got = new Set(state.badges ?? []);
  return (
    <View style={{ paddingHorizontal: S.md, paddingTop: S.lg, gap: S.sm }}>
      <Text style={styles.sectionTitle}>Rozetler</Text>
      <Text style={styles.muted}>Her rozet bir kez kazandırır ve karşılığında Stil Puanı verir.</Text>
      {BADGES.map((b) => {
        const done = got.has(b.id);
        return (
          <View key={b.id} style={styles.badgeRow}>
            <View style={[styles.badgeIcon, done && { backgroundColor: C.accentSoft }]}>
              <Ionicons name={done ? 'ribbon' : 'ribbon-outline'} size={18} color={done ? C.accent : C.faint} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={styles.badgeTitle}>{b.title}</Text>
              <Text style={styles.muted}>{b.how}</Text>
            </View>
            <View style={{ alignItems: 'flex-end', gap: 4 }}>
              <Text style={styles.badgePts}>+{b.points} puan</Text>
              <Text style={[styles.badgeState, done && { color: C.green }]}>{done ? 'Kazanıldı' : 'Kilitli'}</Text>
            </View>
          </View>
        );
      })}
    </View>
  );
}

/** Kazanılmış rozetlerin adları (profilde ve paylaşım kartında gösterilir). */
function earnedTitles(s: AppState): string[] {
  const got = new Set(s.badges ?? []);
  return BADGES.filter((b) => got.has(b.id)).map((b) => b.title);
}

function Stat({ value, label, loading }: { value: number; label: string; loading?: boolean }) {
  return (
    <View style={{ alignItems: 'center', flex: 1 }}>
      <Text style={styles.statValue}>{loading ? '–' : compact(value)}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function Badge({ text, accent, gold }: { text: string; accent?: boolean; gold?: boolean }) {
  return (
    <View style={[styles.badge, accent && { backgroundColor: C.accentSoft }, gold && { backgroundColor: '#FFF6DD' }]}>
      <Text style={[styles.badgeText, accent && { color: C.accent }, gold && { color: '#9A6B00' }]}>{text}</Text>
    </View>
  );
}

function ActionButton({ title, onPress, primary, icon }: { title: string; onPress: () => void; primary?: boolean; icon?: keyof typeof Ionicons.glyphMap }) {
  return (
    <Pressable style={({ pressed }) => [styles.btn, primary && { backgroundColor: C.dark }, pressed && { opacity: 0.8 }]} onPress={onPress}>
      {icon ? <Ionicons name={icon} size={16} color={primary ? '#fff' : C.text} /> : null}
      <Text style={[styles.btnText, primary && { color: '#fff' }]}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', alignItems: 'center', gap: S.md, paddingHorizontal: S.md, paddingVertical: S.sm },
  topTitle: { fontSize: 22, fontWeight: '800', color: C.text },
  head: { alignItems: 'center', paddingHorizontal: S.lg, paddingTop: S.sm, gap: 6 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: S.xs },
  headBg: { overflow: "hidden", borderBottomLeftRadius: 28, borderBottomRightRadius: 28, paddingBottom: S.md, marginBottom: S.xs },
  name: { fontSize: 19, fontWeight: '800', color: '#FFFFFF', letterSpacing: -0.3 },
  city: { fontSize: 13, color: 'rgba(255,255,255,0.8)', fontWeight: '600', marginTop: -4 },
  storyTag: {
    fontSize: 12, fontWeight: '800', color: C.accent, backgroundColor: C.accentSoft, paddingHorizontal: 10, paddingVertical: 3,
    borderRadius: 999, overflow: 'hidden', marginTop: 6,
  },
  badges: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6 },
  badge: { backgroundColor: C.fill, borderRadius: R.pill, paddingHorizontal: 8, paddingVertical: 2 },
  badgeText: { fontSize: 11, fontWeight: '700', color: C.text },
  bio: { color: '#FFFFFF', fontSize: 14, lineHeight: 20, textAlign: 'center' },
  stats: {
    flexDirection: 'row', alignItems: 'center', marginHorizontal: S.md, marginTop: S.md,
    backgroundColor: C.fill, borderRadius: R.lg, paddingVertical: S.sm + 4,
  },
  statSep: { width: 1, height: 28, backgroundColor: C.line },
  statValue: { fontSize: 17, fontWeight: '800', color: C.text, fontVariant: ['tabular-nums'] },
  statLabel: { fontSize: 12, color: C.sub, marginTop: 1 },
  actions: { flexDirection: 'row', gap: S.sm, paddingHorizontal: S.md, paddingTop: S.md },
  btn: {
    flex: 1, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: C.line, borderRadius: R.md, paddingVertical: 10,
  },
  btnText: { fontWeight: '700', color: C.text, fontSize: 14 },
  moreBtn: { width: 44, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: C.line, borderRadius: R.md },
  sectionTitle: { fontSize: 17, fontWeight: '800', color: C.text },
  muted: { fontSize: 12, color: C.sub },
  badgeRow: {
    flexDirection: 'row', alignItems: 'center', gap: S.sm + 2, padding: S.sm + 2, borderWidth: 1, borderColor: C.line,
    borderRadius: R.lg, backgroundColor: C.card,
  },
  badgeIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: C.fill, alignItems: 'center', justifyContent: 'center' },
  badgeTitle: { fontSize: 14, fontWeight: '800', color: C.text },
  badgePts: { fontSize: 13, fontWeight: '800', color: C.accent },
  badgeState: { fontSize: 11, fontWeight: '700', color: C.faint },
  iconTabs: { flexDirection: 'row', marginTop: S.md, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.line },
  iconTab: { flex: 1, alignItems: 'center', paddingTop: S.sm },
  iconTabLine: { width: '60%', height: 2, marginTop: S.sm, backgroundColor: 'transparent' },
  iconTabLineOn: { backgroundColor: C.text },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GRID_GAP },
  tileBadge: { position: 'absolute', left: 4, top: 4, borderRadius: R.pill, paddingHorizontal: 6, paddingVertical: 2 },
  tileBadgeText: { color: '#fff', fontSize: 10, fontWeight: '700' },
  tileFoot: {
    position: 'absolute', right: 4, bottom: 4, flexDirection: 'row', alignItems: 'center', gap: 3,
    backgroundColor: 'rgba(0,0,0,0.45)', borderRadius: R.pill, paddingHorizontal: 6, paddingVertical: 2,
  },
  tileFootText: { color: '#fff', fontSize: 10, fontWeight: '700' },
  count: { color: C.sub, fontSize: 12, fontWeight: '600' },
});

/** Kendi profilinde oylamalarım: kendi açtığın anketlerin oy sonuçları. */
function OwnPollResults({ posts }: { posts: Post[] }) {
  const mine = posts;
  if (!mine.length) return null;
  return (
    <View style={{ gap: S.sm, paddingHorizontal: S.md, paddingTop: S.sm }}>
      {mine.map((p) => {
        const total = totalVotes(p);
        return (
          <View key={p.id} style={{ backgroundColor: C.card, borderRadius: R.lg, borderWidth: 1, borderColor: C.line, padding: S.md, gap: S.sm }}>
            <Text style={{ fontSize: 15, fontWeight: "700", color: C.text }} numberOfLines={2}>{p.question}</Text>
            <Text style={{ fontSize: 12, color: C.sub }}>{total} oy · {p.status === "active" ? "Canlı" : "Sonuçlandı"}</Text>
            {p.options.map((o) => {
              const percent = total ? Math.round((o.votes / total) * 100) : 0;
              return (
                <View key={o.id} style={{ gap: 4 }}>
                  <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                    <Text style={{ fontSize: 13, color: C.text }}>{o.label}</Text>
                    <Text style={{ fontSize: 13, fontWeight: "800", color: C.text }}>{o.votes} · %{percent}</Text>
                  </View>
                  <View style={{ height: 6, borderRadius: 3, backgroundColor: C.line, overflow: "hidden" }}>
                    <View style={{ width: percent + "%", height: 6, backgroundColor: C.accent }} />
                  </View>
                </View>
              );
            })}
          </View>
        );
      })}
    </View>
  );
}

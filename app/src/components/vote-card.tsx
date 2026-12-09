import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';

import { openUser } from '@/components/avatar-ring';
import { usePostMenu } from '@/components/post-menu';
import { Avatar, OptionImage, UserName } from '@/components/ui';
import { categoryLabel, eventLabel } from '@/constants/options';
import { C, R, S } from '@/constants/theme';
import { canSeeResults, useStore, userOf } from '@/data/store';
import type { Option, Post } from '@/data/types';
import { useNow } from '@/hooks/use-now';
import { openSponsor } from '@/lib/sponsor';
import { optionName, pct, seededOrder, timeAgo, timeLeft, totalVotes } from '@/lib/util';
import { handleVoteResult } from '@/lib/vote-feedback';

/** Demo: bir ankete diğer kullanıcıların beğeni sayısı (0–8), kimliğe göre sabit. */
function simLikes(id: string): number {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return Math.abs(h) % 9;
}

export function VoteCard({ post, height, onNext }: { post: Post; height: number; onNext?: () => void }) {
  const store = useStore();
  const now = useNow(1000);
  const author = userOf(store.state, post.authorId);
  const showResults = canSeeResults(post);
  const total = totalVotes(post);
  const ordered = seededOrder(post.options, `${store.state.me?.username ?? 'guest'}:${post.id}`);
  const grid = ordered.length === 4;
  const menu = usePostMenu(post, { onHidden: onNext });
  const left = post.endsAt - now;
  const urgent = left < 5 * 60000;
  const leaderVotes = Math.max(...post.options.map((o) => o.votes));

  const vote = (o: Option) => handleVoteResult(store.vote(post.id, o.id));
  const openDetail = () => router.push({ pathname: '/post/[id]', params: { id: post.id } });
  // Her kartta yorum düğmesi: detay ekranında yorumlar
  const commentBtn = (
    <Pressable onPress={openDetail} hitSlop={6} accessibilityLabel="Yorumlar" style={styles.footerBtn}>
      <Ionicons name="chatbubble-outline" size={16} color={C.text} />
      <Text style={styles.footerBtnText}>{post.commentsEnabled ? `Yorum ${post.comments.length}` : 'Yorum'}</Text>
    </Pressable>
  );
  const sponsor = post.sponsor;
  const me = store.state.me;
  const canFollow = !!me && !me.isGuest && post.authorId !== 'me' && !author?.brand && !store.state.following.includes(post.authorId);
  const anon = !!post.anonymous && post.authorId !== 'me';
  const openAuthor = () => {
    if (!anon) openUser(post.authorId);
  };

  return (
    <View style={{ height }}>
      <View style={styles.card}>
        <View style={styles.header}>
          <Pressable onPress={openAuthor} accessibilityLabel={`${author?.username ?? ''} profili`}>
            <Avatar user={anon ? undefined : author} size={36} />
          </Pressable>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Pressable onPress={openAuthor} style={{ flexShrink: 1 }}>
                {anon ? <Text style={styles.anonName}>Anonim kullanıcı</Text> : <UserName user={author} size={14} />}
              </Pressable>
              {canFollow && !anon ? (
                <Pressable onPress={() => store.toggleFollow(post.authorId)} hitSlop={6}>
                  <Text style={styles.follow}>· Takip et</Text>
                </Pressable>
              ) : null}
            </View>
            <Text style={styles.meta} numberOfLines={1}>
              {sponsor ? <Text style={[styles.sponsored, { color: sponsor.color }]}>Sponsorlu · </Text> : `${timeAgo(post.createdAt, now)} · `}
              {categoryLabel(post.category)}
              {post.event ? ` · #${eventLabel(post.event)}` : ''}
            </Text>
          </View>
          <View style={[styles.timer, urgent && { backgroundColor: C.accentSoft }]}>
            <Ionicons name="time-outline" size={13} color={urgent ? C.accent : C.sub} />
            <Text style={[styles.timerText, urgent && { color: C.accent }]}>{timeLeft(post.endsAt, now)}</Text>
          </View>
          <Pressable onPress={menu.open} hitSlop={10} accessibilityLabel="Diğer seçenekler" style={styles.more}>
            <Ionicons name="ellipsis-horizontal" size={18} color={C.sub} />
          </Pressable>
        </View>

        <Text style={styles.question} onPress={showResults ? openDetail : undefined}>
          {post.question}
        </Text>
        {sponsor?.reward ? (
          <View style={[styles.reward, { backgroundColor: `${sponsor.color}14` }]}>
            <Ionicons name="gift-outline" size={14} color={sponsor.color} />
            <Text style={[styles.rewardText, { color: sponsor.color }]} numberOfLines={2}>{sponsor.reward}</Text>
          </View>
        ) : null}

        <View style={[styles.options, grid && styles.optionsGrid]}>
          {ordered.map((o) => (
            <OptionCell
              key={o.id}
              option={o}
              name={optionName(post, o)}
              grid={grid}
              compact={ordered.length > 2}
              showResults={showResults}
              percent={pct(o, total)}
              leading={showResults && total > 0 && o.votes === leaderVotes}
              mine={post.myVote === o.id}
              onVote={() => vote(o)}
            />
          ))}
        </View>

        <View style={styles.footer}>
          {showResults ? (
            <>
              <View>
                <Text style={styles.total}>{total} oy</Text>
                <Text style={styles.totalSub}>{post.status === 'ended' ? 'Sonuçlandı' : 'Canlı sonuç'}</Text>
              </View>
              <View style={{ flexDirection: 'row', gap: S.sm }}>
                {sponsor ? (
                  <Pressable style={[styles.footerBtn, { backgroundColor: sponsor.color }]} onPress={() => openSponsor(sponsor)}>
                    <Ionicons name="bag-handle-outline" size={16} color="#fff" />
                    <Text style={[styles.footerBtnText, { color: '#fff' }]}>{sponsor.cta}</Text>
                  </Pressable>
                ) : null}
                {commentBtn}
                {onNext ? (
                  <Pressable style={[styles.footerBtn, { backgroundColor: C.dark }]} onPress={onNext}>
                    <Text style={[styles.footerBtnText, { color: '#fff' }]}>Sonraki</Text>
                    <Ionicons name="arrow-down" size={16} color="#fff" />
                  </Pressable>
                ) : null}
              </View>
            </>
          ) : (
            <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}>
              <View style={styles.hintRow}>
                <Ionicons name="hand-left-outline" size={15} color={C.faint} />
                <Text style={styles.hint}>Beğendiğin fotoğrafa dokun · sonuçlar oydan sonra</Text>
              </View>
              {commentBtn}
            </View>
          )}
        </View>
      </View>
      {menu.element}
    </View>
  );
}

function OptionCell({
  option, name, grid, compact, showResults, percent, leading, mine, onVote,
}: {
  option: Option; name: string; grid: boolean; compact: boolean; showResults: boolean; percent: number;
  leading: boolean; mine: boolean; onVote: () => void;
}) {
  const [fill] = useState(() => new Animated.Value(showResults ? percent : 0));
  const [pop] = useState(() => new Animated.Value(0));

  useEffect(() => {
    Animated.timing(fill, { toValue: showResults ? percent : 0, duration: 700, useNativeDriver: false }).start();
  }, [fill, percent, showResults]);

  useEffect(() => {
    if (!mine) return;
    pop.setValue(0);
    Animated.sequence([
      Animated.spring(pop, { toValue: 1, useNativeDriver: true, friction: 4 }),
      Animated.timing(pop, { toValue: 0, duration: 250, delay: 300, useNativeDriver: true }),
    ]).start();
  }, [mine, pop]);

  // Fotoğrafa tek dokunuş = oy
  const onImagePress = () => {
    if (!showResults) onVote();
  };

  return (
    <View style={[styles.cell, grid ? styles.cellGrid : styles.cellRow]}>
      <Pressable style={[styles.img, mine && styles.imgMine]} onPress={onImagePress} accessibilityLabel={`${name} fotoğrafı`}>
        <OptionImage option={option} style={StyleSheet.absoluteFill} compact={compact} />
        {showResults ? (
          <View style={styles.resultOverlay}>
            <LinearGradient colors={['rgba(20,16,24,0)', 'rgba(20,16,24,0.78)']} style={StyleSheet.absoluteFill} start={{ x: 0, y: 0.25 }} end={{ x: 0, y: 1 }} />
            {mine ? (
              <View style={styles.minePill}>
                <Ionicons name="checkmark" size={12} color="#fff" />
                <Text style={styles.minePillText}>Seçimin</Text>
              </View>
            ) : leading ? (
              <View style={[styles.minePill, { backgroundColor: 'rgba(255,255,255,0.22)' }]}>
                <Ionicons name="trophy" size={11} color="#fff" />
                <Text style={styles.minePillText}>Önde</Text>
              </View>
            ) : null}
            <Text style={[styles.resultPct, compact && { fontSize: 28 }]}>%{percent}</Text>
            <View style={styles.barTrack}>
              <Animated.View
                style={[
                  styles.barFill,
                  { backgroundColor: mine ? C.accent : '#fff' },
                  { width: fill.interpolate({ inputRange: [0, 100], outputRange: ['0%', '100%'] }) },
                ]}
              />
            </View>
          </View>
        ) : null}
        <Animated.View
          pointerEvents="none"
          style={[styles.pop, { opacity: pop, transform: [{ scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) }] }]}>
          <View style={styles.popCircle}>
            <Ionicons name="checkmark" size={compact ? 30 : 44} color="#fff" />
          </View>
        </Animated.View>
      </Pressable>
      <Pressable
        onPress={onVote}
        disabled={showResults}
        style={({ pressed }) => [styles.choose, pressed && { opacity: 0.6 }]}
        accessibilityRole="button"
        accessibilityLabel={`${name} için oy ver`}>
        <View style={[styles.radio, mine && styles.radioOn]}>{mine ? <Ionicons name="checkmark" size={11} color="#fff" /> : null}</View>
        <Text style={[styles.chooseText, mine && { color: C.accent }]} numberOfLines={1}>
          {name}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, backgroundColor: C.screen, paddingHorizontal: S.md, paddingTop: S.sm, paddingBottom: S.md, gap: S.sm + 4 },
  header: { flexDirection: 'row', alignItems: 'center', gap: S.sm + 2 },
  meta: { fontSize: 12, color: C.sub, marginTop: 1 },
  sponsored: { fontWeight: '800' },
  follow: { color: C.blue, fontWeight: '700', fontSize: 13 },
  timer: {
    flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: C.fill,
    paddingHorizontal: 10, paddingVertical: 6, borderRadius: R.pill,
  },
  timerText: { fontSize: 12, fontWeight: '700', color: C.sub, fontVariant: ['tabular-nums'] },
  more: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  question: { fontSize: 22, fontWeight: '800', color: C.text, lineHeight: 28, letterSpacing: -0.4 },
  reward: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', borderRadius: R.pill, paddingHorizontal: 10, paddingVertical: 5 },
  rewardText: { fontWeight: '700', fontSize: 12, flexShrink: 1 },
  options: { flex: 1, flexDirection: 'row', gap: S.sm + 2 },
  optionsGrid: { flexWrap: 'wrap', alignContent: 'stretch' },
  cell: { gap: 8 },
  cellRow: { flex: 1 },
  cellGrid: { width: '48%', height: '48%', flexGrow: 1 },
  img: { flex: 1, borderRadius: R.lg, overflow: 'hidden', backgroundColor: C.fill, borderWidth: 2, borderColor: 'transparent' },
  imgMine: { borderColor: C.accent },
  choose: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 2 },
  radio: { width: 18, height: 18, borderRadius: 9, borderWidth: 1.5, borderColor: C.faint, alignItems: 'center', justifyContent: 'center' },
  radioOn: { backgroundColor: C.accent, borderColor: C.accent },
  chooseText: { color: C.text, fontWeight: '600', flexShrink: 1, fontSize: 14 },
  resultOverlay: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'flex-start', justifyContent: 'flex-end',
    padding: 12, gap: 4,
  },
  resultPct: { color: '#fff', fontSize: 38, fontWeight: '900', letterSpacing: -1, fontVariant: ['tabular-nums'], lineHeight: 42 },
  minePill: {
    flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: C.accent,
    borderRadius: R.pill, paddingHorizontal: 8, paddingVertical: 3,
  },
  minePillText: { color: '#fff', fontWeight: '700', fontSize: 11 },
  barTrack: { alignSelf: 'stretch', height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.3)', overflow: 'hidden' },
  barFill: { height: 4, borderRadius: 2 },
  pop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  popCircle: { width: 72, height: 72, borderRadius: 36, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center' },
  anonName: { fontSize: 14, fontWeight: '800', color: C.text },
  badge: {
    position: 'absolute', top: -7, right: -9, minWidth: 17, height: 17, borderRadius: 9, paddingHorizontal: 4,
    backgroundColor: '#FF3B30', alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: '#FFFFFF',
  },
  badgeText: { color: '#FFFFFF', fontSize: 10, fontWeight: '800' },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 },
  total: { color: C.text, fontWeight: '800', fontSize: 15 },
  totalSub: { color: C.faint, fontSize: 11, marginTop: 1 },
  footerBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: C.fill,
    paddingHorizontal: 16, paddingVertical: 10, borderRadius: R.md,
  },
  footerBtnText: { fontWeight: '700', color: C.text },
  hintRow: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  hint: { color: C.faint, fontSize: 13 },
});

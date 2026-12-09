import Ionicons from '@expo/vector-icons/Ionicons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View } from 'react-native';

import { showAlert, showToast } from '@/lib/alert';
import { ActionSheet } from '@/components/action-sheet';
import { openUser } from '@/components/avatar-ring';
import { usePostMenu } from '@/components/post-menu';
import { Avatar, Button, EmptyState, OptionImage, ResultBar, Section, UserName } from '@/components/ui';
import { categoryLabel, eventLabel, MIN_VOTES } from '@/constants/options';
import { C, R, S } from '@/constants/theme';
import { canSeeResults, useStore, userOf } from '@/data/store';
import type { Post } from '@/data/types';
import { useNow } from '@/hooks/use-now';
import { optionName, pct, seededOrder, timeAgo, timeLeft, totalVotes } from '@/lib/util';
import { AGE_BANDS, brandReport } from '@/lib/brand-report';
import { openSponsor } from '@/lib/sponsor';
import { handleVoteResult } from '@/lib/vote-feedback';

export default function PostDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const store = useStore();
  const { state } = store;
  const now = useNow(1000);
  const post = state.posts.find((p) => p.id === id);
  const menu = usePostMenu(post);
  const [comment, setComment] = useState('');
  const [sheet, setSheet] = useState<'none' | 'extend' | 'worn'>('none');
  const [commentMenu, setCommentMenu] = useState<{ id: string; authorId: string } | null>(null);

  if (!post || (post.authorId !== 'me' && (state.blocked.includes(post.authorId) || state.hidden.includes(post.id)))) {
    return <EmptyState icon="alert-circle-outline" title="Paylaşım bulunamadı" text="Silinmiş veya gizlenmiş olabilir." />;
  }

  const author = userOf(state, post.authorId);
  const mine = post.authorId === 'me';
  const active = post.status === 'active';
  const total = totalVotes(post);
  const showResults = canSeeResults(post);
  const ordered = seededOrder(post.options, `${state.me?.username ?? 'guest'}:${post.id}`);
  const winner = post.options.find((o) => o.id === post.winnerId);
  const leading = showResults ? [...post.options].sort((a, b) => b.votes - a.votes)[0] : undefined;
  const canComment = post.commentsEnabled && (mine || !!post.myVote) && !state.me?.isGuest;
  const comments = post.comments.filter((c) => !state.blocked.includes(c.authorId));

  const sendComment = () => {
    const err = store.comment(post.id, comment);
    if (err) showToast(err, 'error');
    else setComment('');
  };

  const shareResult = () => {
    const w = winner ?? leading;
    Share.share({
      message: w
        ? `“${post.question}” — Topluluk %${pct(w, total)} ile ${optionName(post, w)} dedi (${total} oy). Sen de onetwopick'da oy ver!`
        : `“${post.question}” — onetwopick'da oy ver!`,
    }).catch(() => {});
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.screen }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      <Stack.Screen
        options={{
          title: mine ? (active ? 'Canlı sonuç' : 'Sonuç') : 'Paylaşım',
          headerRight: () =>
            mine ? null : (
              <Pressable onPress={menu.open} hitSlop={10} accessibilityLabel="Diğer seçenekler">
                <Ionicons name="ellipsis-horizontal" size={22} color={C.text} />
              </Pressable>
            ),
        }}
      />
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        <View style={styles.authorRow}>
          <Pressable onPress={() => { if (!post.anonymous || mine) openUser(post.authorId); }}>
            <Avatar user={post.anonymous && !mine ? undefined : author} size={40} />
          </Pressable>
          <Pressable style={{ flex: 1 }} onPress={() => { if (!post.anonymous || mine) openUser(post.authorId); }}>
            {post.anonymous && !mine ? <Text style={{ fontSize: 16, fontWeight: '800', color: C.text }}>Anonim kullanıcı</Text> : <UserName user={author} />}
            <Text style={styles.meta}>
              {post.sponsor ? 'Sponsorlu' : timeAgo(post.createdAt, now)} · {categoryLabel(post.category)}
              {post.event ? ` · #${eventLabel(post.event)}` : ''}
              {post.visibility === 'followers' ? ' · Takipçiler' : ''}
            </Text>
          </Pressable>
          {!mine && !state.me?.isGuest && !post.anonymous ? (
            <Pressable
              style={[styles.follow, state.following.includes(post.authorId) && styles.following]}
              onPress={() => store.toggleFollow(post.authorId)}>
              <Text style={[styles.followText, state.following.includes(post.authorId) && { color: C.text }]}>
                {state.following.includes(post.authorId) ? 'Takipte' : 'Takip et'}
              </Text>
            </Pressable>
          ) : null}
        </View>

        <Text style={styles.question}>{post.question}</Text>
        {post.caption ? <Text style={{ fontSize: 15, color: C.text, lineHeight: 21 }}>{post.caption}</Text> : null}
        {post.location || post.tags?.length ? (
          <Text style={{ fontSize: 13, color: C.sub }}>
            {[post.location ? `📍 ${post.location}` : '', post.tags?.length ? post.tags.map((t) => `@${t}`).join(' ') : '']
              .filter(Boolean)
              .join('   ')}
          </Text>
        ) : null}

        {post.sponsor ? (
          <View style={[styles.sponsorBox, { borderColor: post.sponsor.color }]}>
            {post.sponsor.reward ? (
              <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                <Ionicons name="gift" size={18} color={post.sponsor.color} />
                <Text style={[styles.sponsorReward, { color: post.sponsor.color }]}>{post.sponsor.reward}</Text>
              </View>
            ) : null}
            {showResults ? (
              <Pressable style={[styles.sponsorCta, { backgroundColor: post.sponsor.color }]} onPress={() => openSponsor(post.sponsor!)}>
                <Ionicons name="bag-handle-outline" size={18} color="#fff" />
                <Text style={styles.sponsorCtaText}>{post.sponsor.cta}</Text>
              </Pressable>
            ) : (
              <Text style={styles.muted}>Oy ver, kampanyaya katıl.</Text>
            )}
            <Pressable onPress={() => router.push('/brands')}>
              <Text style={styles.sponsorLink}>Markanız için sponsorlu anket açın →</Text>
            </Pressable>
          </View>
        ) : null}

        <View style={[styles.status, !active && { backgroundColor: C.greenSoft }]}>
          {active ? <View style={styles.liveDot} /> : <Ionicons name="checkmark-circle" size={16} color={C.green} />}
          <Text style={[styles.statusText, !active && { color: C.green }]}>
            {active ? `Canlı · ${timeLeft(post.endsAt, now)}` : post.tie ? 'Berabere bitti' : 'Sonuçlandı'} · {total} oy
          </Text>
        </View>

        {/* Kazanan büyük gösterilir */}
        {!active && winner ? (
          <View style={styles.winner}>
            <OptionImage option={winner} style={styles.winnerImg} />
            <View style={styles.winnerLabel}>
              <Ionicons name="trophy" size={18} color="#fff" />
              <Text style={styles.winnerText}>
                %{pct(winner, total)} {optionName(post, winner)}
              </Text>
            </View>
          </View>
        ) : null}

        <View style={styles.optionGrid}>
          {ordered.map((o) => (
            <Pressable
              key={o.id}
              style={[
                styles.optionCell,
                { width: ordered.length === 3 ? '31.8%' : '48.5%' },
                post.myVote === o.id && styles.optionMine,
              ]}
              disabled={showResults}
              onPress={() => handleVoteResult(store.vote(post.id, o.id))}>
              <OptionImage option={o} style={{ width: '100%', aspectRatio: 3 / 4 }} compact={ordered.length > 2} />
              <View style={styles.optionFooter}>
                {post.myVote === o.id ? <Ionicons name="checkmark-circle" size={16} color={C.accent} /> : null}
                <Text style={styles.optionLabel} numberOfLines={1}>{optionName(post, o)}</Text>
                {post.wornOptionId === o.id ? <Text style={styles.worn}>Giydi ✓</Text> : null}
              </View>
            </Pressable>
          ))}
        </View>

        {showResults ? (
          <Section title="Sonuçlar">
            {post.options.map((o) => (
              <ResultBar
                key={o.id}
                label={optionName(post, o)}
                percent={pct(o, total)}
                votes={o.votes}
                winner={post.status === 'ended' ? post.winnerId === o.id : leading?.id === o.id && total > 0}
                mine={post.myVote === o.id}
              />
            ))}
            {post.sponsor && !store.live ? <BrandReport post={post} /> : <Voters post={post} />}
          </Section>
        ) : (
          <View style={styles.blind}>
            <Ionicons name="eye-off-outline" size={18} color={C.sub} />
            <Text style={styles.blindText}>Kör oylama: sonuçlar oy verdikten sonra görünür. Bir seçeneğe dokun.</Text>
          </View>
        )}

        {/* Paylaşan aksiyonları */}
        {mine ? (
          <View style={{ gap: S.sm }}>
            {!active ? (
              <Button
                title="Hikâyede paylaş"
                icon="images-outline"
                variant="ghost"
                onPress={async () => {
                  const err = await store.addStory({ postId: post.id, overlays: [], strokes: [] });
                  if (err) showAlert('Olmadı', err);
                  else showAlert('Hikâye', 'Sonucun hikâyen oldu. +10 Stil Puanı.');
                }}
              />
            ) : null}
            {active ? (
              <Button
                title="Oylamayı şimdi bitir"
                icon="stop-circle-outline"
                variant="dark"
                onPress={() =>
                  showAlert('Oylama bitsin mi?', 'Sonuç şu anki oylara göre belirlenecek.', [
                    { text: 'Vazgeç', style: 'cancel' },
                    { text: 'Bitir', onPress: () => store.endEarly(post.id) },
                  ])
                }
              />
            ) : null}
            {!active && total < MIN_VOTES && !post.extended ? (
              <View style={styles.lowVotes}>
                <Text style={styles.lowVotesText}>Az oy aldı ({total}). Süreyi uzatmak ister misin?</Text>
                <Button title="Süreyi uzat" icon="time-outline" onPress={() => setSheet('extend')} />
              </View>
            ) : null}
            {!active ? (
              <View style={{ flexDirection: 'row', gap: S.sm }}>
                <Button title="Bunu giydim" icon="shirt-outline" variant="secondary" style={{ flex: 1 }} onPress={() => setSheet('worn')} />
                <Button title="Paylaş" icon="share-outline" variant="ghost" style={{ flex: 1 }} onPress={shareResult} />
              </View>
            ) : null}
            <Pressable style={styles.toggleRow} onPress={() => store.setCommentsEnabled(post.id, !post.commentsEnabled)}>
              <Ionicons name={post.commentsEnabled ? 'chatbubbles-outline' : 'chatbubble-ellipses-outline'} size={18} color={C.text} />
              <Text style={{ flex: 1, color: C.text }}>Yorumlar {post.commentsEnabled ? 'açık' : 'kapalı'}</Text>
              <Text style={{ color: C.accent, fontWeight: '700' }}>{post.commentsEnabled ? 'Kapat' : 'Aç'}</Text>
            </Pressable>
            <Pressable
              onPress={() =>
                showAlert('Paylaşım silinsin mi?', 'Bu işlem geri alınamaz.', [
                  { text: 'Vazgeç', style: 'cancel' },
                  {
                    text: 'Sil', style: 'destructive',
                    onPress: () => {
                      router.back();
                      store.deletePost(post.id);
                    },
                  },
                ])
              }>
              <Text style={styles.delete}>Paylaşımı sil</Text>
            </Pressable>
          </View>
        ) : null}

        {/* Yorumlar */}
        <Section title={`Yorumlar (${comments.length})`}>
          {!post.commentsEnabled ? (
            <Text style={styles.muted}>Paylaşan kişi yorumları kapattı.</Text>
          ) : comments.length === 0 ? (
            <Text style={styles.muted}>Henüz yorum yok.</Text>
          ) : (
            comments.map((c) => {
              const u = userOf(state, c.authorId);
              const side = post.options.find((o) => o.id === c.optionId);
              return (
                <Pressable
                  key={c.id}
                  style={styles.comment}
                  delayLongPress={350}
                  onLongPress={c.authorId !== 'me' ? () => setCommentMenu({ id: c.id, authorId: c.authorId }) : undefined}
                  accessibilityHint="Şikayet etmek veya engellemek için basılı tut">
                  <Pressable onPress={() => openUser(c.authorId)}>
                    <Avatar user={u} size={30} />
                  </Pressable>
                  <View style={{ flex: 1, gap: 2 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <UserName user={u} size={13} />
                      {side ? (
                        <View style={styles.side}>
                          <Text style={styles.sideText}>{optionName(post, side)} dedi</Text>
                        </View>
                      ) : null}
                      <Text style={styles.time}>{timeAgo(c.createdAt, now)}</Text>
                    </View>
                    <Text style={styles.commentText}>{c.text}</Text>
                  </View>
                </Pressable>
              );
            })
          )}
        </Section>
      </ScrollView>

      {post.commentsEnabled ? (
        canComment ? (
          <View style={styles.inputBar}>
            <TextInput
              style={styles.input}
              value={comment}
              onChangeText={setComment}
              placeholder="Tavsiyeni yaz… (seçeneği değerlendir, kişiyi değil)"
              maxLength={300}
              multiline
            />
            <Pressable onPress={sendComment} disabled={!comment.trim()} style={[styles.send, !comment.trim() && { opacity: 0.4 }]}>
              <Ionicons name="send" size={18} color="#fff" />
            </Pressable>
          </View>
        ) : state.me?.isGuest || active ? (
          <Text style={styles.inputLocked}>
            {state.me?.isGuest ? 'Yorum yapmak için kayıt ol.' : 'Yorum yapmak için önce oy ver.'}
          </Text>
        ) : null
      ) : null}

      <ActionSheet
        visible={sheet === 'extend'}
        title="Ne kadar uzatalım?"
        onClose={() => setSheet('none')}
        actions={[15, 30, 60].map((m) => ({
          label: m === 60 ? '1 saat' : `${m} dakika`,
          icon: 'time-outline' as const,
          onPress: () => store.extend(post.id, m),
        }))}
      />
      <ActionSheet
        visible={sheet === 'worn'}
        title="Hangisini giydin?"
        onClose={() => setSheet('none')}
        actions={post.options.map((o) => ({
          label: optionName(post, o),
          icon: 'shirt-outline' as const,
          onPress: () => store.markWorn(post.id, o.id),
        }))}
      />
      <ActionSheet
        visible={!!commentMenu}
        title="Yorum"
        onClose={() => setCommentMenu(null)}
        actions={[
          {
            label: 'Yorumu şikayet et', icon: 'flag-outline', destructive: true,
            onPress: () => {
              if (!commentMenu) return;
              store.reportComment(post.id, commentMenu.id);
              showToast('Şikayetin alındı. Ekibimiz 24 saat içinde inceleyecek.');
            },
          },
          {
            label: 'Kullanıcıyı engelle', icon: 'ban-outline', destructive: true,
            onPress: () => {
              if (!commentMenu) return;
              store.block(commentMenu.authorId);
              showToast('Kullanıcı engellendi.');
            },
          },
        ]}
      />
      {menu.element}
    </KeyboardAvoidingView>
  );
}

/** Markaya sunulan rapor önizlemesi (örnek veri). */
function BrandReport({ post }: { post: Post }) {
  const rows = brandReport(post);
  return (
    <View style={styles.voters}>
      <Text style={styles.votersTitle}>Marka raporu önizlemesi</Text>
      {rows.map((r) => {
        const o = post.options.find((x) => x.id === r.optionId)!;
        return (
          <View key={r.optionId} style={styles.reportRow}>
            <Text style={{ fontWeight: '800', color: C.text }}>{optionName(post, o)}</Text>
            <View style={styles.genderBar}>
              <View style={[styles.genderFill, { flex: r.womenPct, backgroundColor: C.accent }]} />
              <View style={[styles.genderFill, { flex: 100 - r.womenPct, backgroundColor: C.blue }]} />
            </View>
            <Text style={styles.reportText}>
              %{r.womenPct} kadın · %{100 - r.womenPct} erkek · en çok {r.topAge} yaş
            </Text>
            <Text style={styles.reportAges}>{AGE_BANDS.map((b, i) => `${b}: %${r.ages[i]}`).join('  ·  ')}</Text>
          </View>
        );
      })}
    </View>
  );
}

function Voters({ post }: { post: Post }) {
  const { state } = useStore();
  const lines = post.options
    .filter((o) => o.votes > 0)
    .map((o) => {
      const named = o.namedVoters.map((id) => userOf(state, id)).filter((u) => !!u && !state.blocked.includes(u.id) && !(u.id === 'me' && state.me?.showVoterName === false));
      return { o, named, anon: o.votes - named.length };
    });
  if (!lines.length) return null;
  return (
    <View style={styles.voters}>
      <Text style={styles.votersTitle}>Oy verenler</Text>
      {lines.map(({ o, named, anon }) => (
        <Text key={o.id} style={styles.votersLine}>
          <Text style={{ fontWeight: '700' }}>{optionName(post, o)}: </Text>
          {named.map((u) => `${u!.username}${u!.verified ? ' ✔' : ''}`).join(', ')}
          {named.length ? ' ve ' : ''}
          {anon} anonim kullanıcı
        </Text>
      ))}
      <Text style={styles.votersNote}>Yalnızca Premium üyelerin adları görünür.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  body: { padding: S.md, gap: S.md, paddingBottom: S.xl },
  authorRow: { flexDirection: 'row', alignItems: 'center', gap: S.sm },
  meta: { color: C.sub, fontSize: 12, marginTop: 2 },
  follow: { backgroundColor: C.accent, paddingHorizontal: 14, paddingVertical: 7, borderRadius: R.pill },
  following: { backgroundColor: C.line },
  followText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  question: { fontSize: 22, fontWeight: '900', color: C.text, lineHeight: 28 },
  status: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', backgroundColor: C.accentSoft, paddingHorizontal: 12, paddingVertical: 6, borderRadius: R.pill },
  liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: C.accent },
  statusText: { color: C.accent, fontWeight: '700', fontSize: 13 },
  winner: { borderRadius: R.lg, overflow: 'hidden' },
  winnerImg: { height: 260 },
  winnerLabel: { position: 'absolute', left: 12, bottom: 12, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: C.accent, paddingHorizontal: 12, paddingVertical: 8, borderRadius: R.pill },
  winnerText: { color: '#fff', fontWeight: '900', fontSize: 16 },
  optionGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: S.sm },
  optionCell: { borderRadius: R.md, overflow: 'hidden', backgroundColor: C.card, borderWidth: 2, borderColor: 'transparent' },
  optionMine: { borderColor: C.accent },
  optionFooter: { flexDirection: 'row', alignItems: 'center', gap: 6, padding: 8 },
  optionLabel: { flex: 1, fontWeight: '600', color: C.text, fontSize: 13 },
  worn: { fontSize: 11, color: C.green, fontWeight: '700' },
  blind: { flexDirection: 'row', gap: S.sm, alignItems: 'center', backgroundColor: C.card, padding: S.md, borderRadius: R.md, borderWidth: 1, borderColor: C.line },
  blindText: { flex: 1, color: C.sub, lineHeight: 19 },
  voters: { backgroundColor: C.card, borderRadius: R.md, padding: S.md, gap: 6, borderWidth: 1, borderColor: C.line },
  votersTitle: { fontWeight: '800', color: C.text },
  votersLine: { color: C.text, lineHeight: 19 },
  votersNote: { color: C.faint, fontSize: 11, marginTop: 2 },
  reportRow: { gap: 4, paddingTop: S.sm, borderTopWidth: 1, borderTopColor: C.line, marginTop: 4 },
  genderBar: { flexDirection: 'row', height: 8, borderRadius: 4, overflow: 'hidden' },
  genderFill: { height: 8 },
  reportText: { color: C.text, fontSize: 13 },
  reportAges: { color: C.sub, fontSize: 11 },
  sponsorBox: { borderWidth: 2, borderRadius: R.md, padding: S.md, gap: S.sm, backgroundColor: C.card },
  sponsorReward: { fontWeight: '800', flex: 1 },
  sponsorCta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 12, borderRadius: R.pill },
  sponsorCtaText: { color: '#fff', fontWeight: '800', fontSize: 15 },
  sponsorLink: { color: C.sub, fontSize: 12, fontWeight: '600' },
  lowVotes: { backgroundColor: '#FFF6E5', padding: S.md, borderRadius: R.md, gap: S.sm },
  lowVotesText: { color: '#8A5A00', fontWeight: '600' },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: S.sm, backgroundColor: C.card, padding: S.md, borderRadius: R.md, borderWidth: 1, borderColor: C.line },
  delete: { color: C.accent, textAlign: 'center', fontWeight: '600', paddingVertical: S.sm },
  muted: { color: C.sub },
  comment: { flexDirection: 'row', gap: S.sm, backgroundColor: C.card, padding: S.sm + 4, borderRadius: R.md },
  side: { backgroundColor: C.accentSoft, borderRadius: R.pill, paddingHorizontal: 8, paddingVertical: 1 },
  sideText: { color: C.accent, fontSize: 11, fontWeight: '700' },
  time: { color: C.faint, fontSize: 11 },
  commentText: { color: C.text, lineHeight: 20 },
  inputBar: { flexDirection: 'row', alignItems: 'flex-end', gap: S.sm, padding: S.sm, borderTopWidth: 1, borderTopColor: C.line, backgroundColor: C.card },
  input: { flex: 1, maxHeight: 100, backgroundColor: C.screen, borderRadius: R.md, paddingHorizontal: S.md, paddingVertical: 10, fontSize: 15, color: C.text },
  send: { width: 42, height: 42, borderRadius: 21, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center' },
  inputLocked: { textAlign: 'center', color: C.sub, padding: S.md, backgroundColor: C.card, borderTopWidth: 1, borderTopColor: C.line },
});

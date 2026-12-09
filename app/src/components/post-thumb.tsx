import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { OptionImage, UserName } from '@/components/ui';
import { eventLabel } from '@/constants/options';
import { C, R, S } from '@/constants/theme';
import { useStore, userOf } from '@/data/store';
import type { Post } from '@/data/types';
import { useNow } from '@/hooks/use-now';
import { timeLeft, totalVotes } from '@/lib/util';

export function PostThumb({ post, wide }: { post: Post; wide?: boolean }) {
  const { state } = useStore();
  const now = useNow(15000);
  const author = userOf(state, post.authorId);
  const active = post.status === 'active';
  return (
    <Pressable
      style={({ pressed }) => [styles.card, wide && { width: '100%' }, pressed && { opacity: 0.85 }]}
      onPress={() => router.push({ pathname: '/post/[id]', params: { id: post.id } })}>
      <View style={[styles.images, wide && { height: 200 }]}>
        {post.options.slice(0, 4).map((o) => (
          <OptionImage key={o.id} option={o} compact style={{ flex: 1 }} />
        ))}
        <View style={[styles.badge, active ? { backgroundColor: C.dark } : { backgroundColor: C.green }]}>
          <Text style={styles.badgeText}>{active ? timeLeft(post.endsAt, now) : 'Sonuçlandı'}</Text>
        </View>
      </View>
      <View style={{ paddingVertical: S.sm, paddingHorizontal: 2, gap: 4 }}>
        <Text style={styles.q} numberOfLines={2}>
          {post.question}
        </Text>
        <View style={styles.row}>
          <UserName user={author} size={12} />
        </View>
        <View style={styles.row}>
          <Ionicons name="stats-chart" size={12} color={C.sub} />
          <Text style={styles.meta}>{totalVotes(post)} oy</Text>
          {post.event ? <Text style={styles.meta}>· #{eventLabel(post.event)}</Text> : null}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { width: '48.5%', backgroundColor: C.screen },
  images: { height: 150, flexDirection: 'row', borderRadius: R.lg, overflow: 'hidden', gap: 1 },
  badge: { position: 'absolute', left: 6, top: 6, borderRadius: R.pill, paddingHorizontal: 8, paddingVertical: 3 },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: '700' },
  q: { fontWeight: '700', color: C.text, fontSize: 13, lineHeight: 17 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  meta: { fontSize: 11, color: C.sub },
});

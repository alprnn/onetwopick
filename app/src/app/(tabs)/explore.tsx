import { AnimatedBackdrop } from '@/components/animated-backdrop';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { CategoryMenu, type MenuFilter } from '@/components/category-menu';
import { PostThumb } from '@/components/post-thumb';
import { Avatar, EmptyState, Section, UserName } from '@/components/ui';
import { categoryLabel, eventLabel } from '@/constants/options';
import { C, R, S } from '@/constants/theme';
import { useStore } from '@/data/store';
import type { Category, Post } from '@/data/types';
import { totalVotes } from '@/lib/util';

export default function Explore() {
  const { state } = useStore();
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<MenuFilter>(null);
  const [menu, setMenu] = useState(false);
  const cat = filter?.kind === 'category' ? filter.key : null;
  const ev = filter?.kind === 'event' ? filter.key : null;

  const visible = state.posts.filter(
    (p) => !state.hidden.includes(p.id) && !state.blocked.includes(p.authorId) && p.visibility === 'public',
  );
  const filtering = !!(q.trim() || cat || ev);
  const query = q.trim().toLocaleLowerCase('tr-TR');
  const userResults = query
    ? Object.values(state.users).filter((u) => u.username.toLocaleLowerCase('tr-TR').includes(query)).slice(0, 10)
    : [];
  const results = visible
    .filter((p) => (!cat || p.category === cat) && (!ev || p.event === ev))
    .filter((p) => !query || p.question.toLocaleLowerCase('tr-TR').includes(query) || p.options.some((o) => o.label.toLocaleLowerCase('tr-TR').includes(query)))
    .sort((a, b) => totalVotes(b) - totalVotes(a));

  const active = visible.filter((p) => p.status === 'active' && p.authorId !== 'me');
  const dilemma = [...active].sort((a, b) => totalVotes(b) - totalVotes(a))[0] as Post | undefined;
  const weekAgo = state.posts.length ? Math.max(...state.posts.map((p) => p.createdAt)) - 7 * 864e5 : 0;
  const popular = visible
    .filter((p) => p.status === 'ended' && p.createdAt > weekAgo)
    .sort((a, b) => totalVotes(b) - totalVotes(a))
    .slice(0, 6);

  const counts: Partial<Record<Category, number>> = {};
  for (const p of visible) counts[p.category] = (counts[p.category] ?? 0) + 1;

  return (
    <>
    <AnimatedBackdrop />
    <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
      <View style={styles.topRow}>
      <Pressable style={styles.menuBtn} onPress={() => setMenu(true)} accessibilityLabel="Kategoriler menüsü">
        <Ionicons name="menu" size={24} color={C.text} />
      </Pressable>
      <View style={styles.search}>
        <Ionicons name="search" size={18} color={C.sub} />
        <TextInput
          style={{ flex: 1, fontSize: 16, color: C.text }}
          placeholder="Ara: profil, kombin, ruj, düğün…"
          value={q}
          onChangeText={setQ}
          returnKeyType="search"
        />
        {q ? <Ionicons name="close-circle" size={18} color={C.faint} onPress={() => setQ('')} /> : null}
      </View>
      </View>

      {filter ? (
        <Pressable style={styles.activeFilter} onPress={() => setFilter(null)} accessibilityLabel="Filtreyi kaldır">
          <Text style={styles.activeText}>{cat ? categoryLabel(cat) : `#${eventLabel(ev ?? undefined)}`}</Text>
          <Ionicons name="close" size={16} color="#fff" />
        </Pressable>
      ) : null}

      {userResults.length ? (
        <Section title="Profiller">
          {userResults.map((u) => (
            <Pressable
              key={u.id}
              onPress={() => router.push({ pathname: '/user/[id]', params: { id: u.id } })}
              style={{ flexDirection: 'row', alignItems: 'center', gap: S.sm, padding: S.sm, borderRadius: R.md, backgroundColor: C.card, borderWidth: 1, borderColor: C.line }}>
              <Avatar user={u} size={36} />
              <View style={{ flex: 1 }}>
                <UserName user={u} size={15} />
              </View>
            </Pressable>
          ))}
        </Section>
      ) : null}
      {filtering ? (
        <Section title={`${results.length} sonuç`}>
          {results.length ? (
            <View style={styles.grid}>
              {results.map((p) => (
                <PostThumb key={p.id} post={p} />
              ))}
            </View>
          ) : (
            <EmptyState icon="search-outline" title="Sonuç yok" text="Farklı bir filtre dene." />
          )}
        </Section>
      ) : (
        <>
          {dilemma ? (
            <Section title="Günün ikilemi">
              <PostThumb post={dilemma} wide />
            </Section>
          ) : null}
          <Section title="Bu hafta en çok oylananlar">
            <View style={styles.grid}>
              {popular.map((p) => (
                <PostThumb key={p.id} post={p} />
              ))}
            </View>
          </Section>
          <Section title="Şu an oylananlar">
            <View style={styles.grid}>
              {active.slice(0, 8).map((p) => (
                <PostThumb key={p.id} post={p} />
              ))}
            </View>
          </Section>
        </>
      )}
    </ScrollView>
    <CategoryMenu visible={menu} onClose={() => setMenu(false)} value={filter} onSelect={setFilter} counts={counts} />
    </>
  );
}

const styles = StyleSheet.create({
  body: { padding: S.md, gap: S.md },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: S.sm },
  menuBtn: { width: 44, height: 44, borderRadius: R.md, backgroundColor: C.fill, alignItems: 'center', justifyContent: 'center' },
  activeFilter: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', backgroundColor: C.dark, borderRadius: R.pill, paddingHorizontal: 14, paddingVertical: 8 },
  activeText: { color: '#fff', fontWeight: '700' },
  search: {
    flex: 1,
    flexDirection: 'row', alignItems: 'center', gap: S.sm, backgroundColor: C.fill,
    borderRadius: R.md, paddingHorizontal: S.md, height: 44,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: S.sm },
});

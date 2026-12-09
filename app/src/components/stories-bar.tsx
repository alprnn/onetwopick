import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Avatar } from '@/components/ui';
import { C, S } from '@/constants/theme';
import { useStore, userOf } from '@/data/store';

/** Akışın üstündeki hikâye şeridi: takip edilenlerin ve kendi hikâyeleri. */
export function StoriesBar() {
  const store = useStore();
  const { state } = store;
  const me = state.me;
  if (!me) return null;

  const day = 24 * 3600 * 1000;
  const stories = (state.stories ?? []).filter(
    (s) => (s.authorId === 'me' || state.following.includes(s.authorId)) && Date.now() - s.createdAt < day,
  );

  const open = (id: string) => router.push({ pathname: '/story/[id]', params: { id } });

  const add = () => {
    if (me.isGuest) {
      router.push('/login');
      return;
    }
    router.push('/story-create');
  };

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.wrap} contentContainerStyle={styles.row}>
      <Pressable style={styles.item} onPress={add} accessibilityRole="button" accessibilityLabel="Hikâye ekle">
        <View style={styles.addRing}>
          <Ionicons name="add" size={26} color={C.text} />
        </View>
        <Text style={styles.name} numberOfLines={1}>Hikâye ekle</Text>
      </Pressable>

      {stories.map((s) => {
        const u = userOf(state, s.authorId);
        return (
          <Pressable key={s.id} style={styles.item} onPress={() => open(s.id)} accessibilityRole="button">
            <View style={styles.ring}>
              <Avatar user={u} size={56} />
            </View>
            <Text style={styles.name} numberOfLines={1}>{s.authorId === 'me' ? 'Sen' : u?.username ?? ''}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { flexGrow: 0, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.line },
  row: { paddingHorizontal: S.md, paddingVertical: S.sm, gap: S.md },
  item: { width: 70, alignItems: 'center' },
  ring: { borderWidth: 2, borderColor: C.accent, borderRadius: 40, padding: 2 },
  addRing: {
    width: 60, height: 60, borderRadius: 30, borderWidth: 1.5, borderColor: C.line, alignItems: 'center', justifyContent: 'center',
  },
  name: { fontSize: 11, color: C.sub, marginTop: 4, maxWidth: 70 },
});

import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { StoryCanvas } from '@/components/story-canvas';
import { Avatar, Button, EmptyState } from '@/components/ui';
import { C, S } from '@/constants/theme';
import { showAlert } from '@/lib/alert';
import { canSeeResults, useStore, userOf } from '@/data/store';

/** Hikâyeyi görüntüleme: fotoğraf ya da anket, yazılar ve çizimle birlikte. */
export default function StoryView() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const store = useStore();
  const { state } = store;
  const { width } = useWindowDimensions();
  const story = (state.stories ?? []).find((s) => s.id === id);

  if (!story) return <EmptyState icon="image-outline" title="Hikâye bulunamadı" text="Süresi dolmuş ya da silinmiş olabilir." />;

  if (Date.now() - story.createdAt > 24 * 3600 * 1000) {
    return <EmptyState icon="time-outline" title="Hikâye artık yayında değil" text="Hikâyeler 24 saat sonra kaybolur." />;
  }

  const W = Math.min(width - 32, 360);
  const H = Math.round((W * 16) / 9);
  const poll = story.postId ? state.posts.find((p) => p.id === story.postId) ?? null : null;
  const author = userOf(state, story.authorId);
  const name = story.authorId === 'me' ? 'Sen' : author?.username ?? 'kullanıcı';

  return (
    <SafeAreaView style={styles.root} edges={['bottom']}>
      <View style={styles.head}>
        <Avatar user={author} size={32} />
        <Text style={styles.name}>{name}</Text>
        <View style={{ flex: 1 }} />
        <Pressable onPress={() => router.back()} hitSlop={10} accessibilityLabel="Kapat">
          <Text style={styles.close}>✕</Text>
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={{ alignItems: 'center', gap: S.md, padding: S.md, paddingBottom: S.xl }} alwaysBounceVertical>
        <StoryCanvas
          width={W}
          height={H}
          mediaUri={story.mediaUri}
          poll={poll}
          showResults={!!poll && canSeeResults(poll)}
          filter={story.filter}
          overlays={story.overlays ?? []}
          strokes={story.strokes ?? []}
        />
        {story.authorId === 'me' ? (
          <Button
            title="Hikâyeyi kaldır"
            icon="trash-outline"
            variant="ghost"
            onPress={() =>
              showAlert('Hikâye silinsin mi?', 'Bu hikâye herkesten kalkacak.', [
                { text: 'Vazgeç', style: 'cancel' },
                {
                  text: 'Sil',
                  style: 'destructive',
                  onPress: () => {
                    store.deleteStory(story.id);
                    router.back();
                  },
                },
              ])
            }
          />
        ) : null}
        {poll ? (
          <Button title="Ankete git" icon="stats-chart-outline" onPress={() => router.push({ pathname: '/post/[id]', params: { id: poll.id } })} />
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.screen },
  head: { flexDirection: 'row', alignItems: 'center', gap: S.sm, paddingHorizontal: S.md, paddingVertical: S.sm },
  name: { fontWeight: '800', color: C.text, fontSize: 15 },
  close: { fontSize: 20, color: C.text, fontWeight: '700', paddingHorizontal: 6 },
});

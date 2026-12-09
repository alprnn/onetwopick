import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { Pressable, SectionList, StyleSheet, Text, View } from 'react-native';

import { EmptyState } from '@/components/ui';
import { C, R, S } from '@/constants/theme';
import { useStore } from '@/data/store';
import type { NotificationType } from '@/data/types';
import { useNow } from '@/hooks/use-now';
import { timeAgo } from '@/lib/util';

const ICONS: Record<NotificationType, { icon: keyof typeof Ionicons.glyphMap; color: string }> = {
  result: { icon: 'trophy', color: C.accent },
  milestone: { icon: 'trending-up', color: C.green },
  won: { icon: 'star', color: '#F4A259' },
  comment: { icon: 'chatbubble', color: C.blue },
  new_post: { icon: 'person-add', color: '#9B5DE5' },
  badge: { icon: 'ribbon', color: '#F15BB5' },
  system: { icon: 'information-circle', color: C.sub },
};

export default function Notifications() {
  const store = useStore();
  const now = useNow(30000);
  const markAllRead = store.markAllRead;

  // Ekrandan çıkarken okundu say
  useFocusEffect(useCallback(() => () => markAllRead(), [markAllRead]));

  const day = 864e5;
  const groups = [
    { title: 'Bugün', data: store.state.notifications.filter((n) => now - n.createdAt < day) },
    { title: 'Bu hafta', data: store.state.notifications.filter((n) => now - n.createdAt >= day && now - n.createdAt < 7 * day) },
    { title: 'Daha önce', data: store.state.notifications.filter((n) => now - n.createdAt >= 7 * day) },
  ].filter((g) => g.data.length);

  return (
    <SectionList
      sections={groups}
      keyExtractor={(n) => n.id}
      stickySectionHeadersEnabled={false}
      renderSectionHeader={({ section }) => <Text style={styles.section}>{section.title}</Text>}
      ItemSeparatorComponent={() => <View style={{ height: S.sm }} />}
      contentContainerStyle={{ padding: S.md, flexGrow: 1 }}
      ListEmptyComponent={
        <EmptyState
          icon="notifications-outline"
          title="Henüz bildirim yok"
          text="Paylaşımların sonuçlandığında, oyların kazandığında ve yeni yorum geldiğinde burada göreceksin."
        />
      }
      renderItem={({ item }) => {
        const meta = ICONS[item.type];
        return (
          <Pressable
            style={[styles.row, !item.read && styles.unread]}
            onPress={() => item.postId && router.push({ pathname: '/post/[id]', params: { id: item.postId } })}>
            <View style={[styles.icon, { backgroundColor: meta.color + '22' }]}>
              <Ionicons name={meta.icon} size={18} color={meta.color} />
            </View>
            <Text style={styles.text}>{item.text}</Text>
            <Text style={styles.time}>{timeAgo(item.createdAt, now)}</Text>
          </Pressable>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  section: { fontWeight: '800', color: C.text, fontSize: 16, marginTop: S.sm, marginBottom: S.sm },
  row: {
    flexDirection: 'row', alignItems: 'center', gap: S.sm + 4, paddingVertical: S.sm, paddingHorizontal: S.sm,
    backgroundColor: C.screen, borderRadius: R.md,
  },
  unread: { backgroundColor: C.fill },
  icon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, color: C.text, lineHeight: 20 },
  time: { color: C.faint, fontSize: 12 },
});

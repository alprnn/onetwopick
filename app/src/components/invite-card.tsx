import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, Share, StyleSheet, Text, View } from 'react-native';

import { inviteUrl } from '@/constants/legal';
import { C, R, S } from '@/constants/theme';

/** Profilde: arkadaşlarını kişisel davet linkiyle davet et. */
export function InviteCard({ username }: { username: string }) {
  const url = inviteUrl(username);
  const send = () =>
    Share.share({
      message: `OneTwoPick'da bana katıl, arada kaldığımız kararlarda birlikte oy verelim: ${url}`,
      url,
    }).catch(() => {});

  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <View style={styles.icon}>
          <Ionicons name="people" size={20} color={C.accent} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Arkadaşlarını davet et</Text>
          <Text style={styles.sub} numberOfLines={1}>{url}</Text>
        </View>
      </View>
      <Pressable style={styles.btn} onPress={send} accessibilityRole="button" accessibilityLabel="Davet linkini paylaş">
        <Ionicons name="share-social-outline" size={18} color="#fff" />
        <Text style={styles.btnText}>Davet linkini gönder</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: S.md, marginTop: S.md, padding: S.md, borderRadius: R.lg, borderWidth: 1, borderColor: C.line,
    backgroundColor: C.card, gap: S.md,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: S.sm },
  icon: { width: 40, height: 40, borderRadius: 20, backgroundColor: C.accentSoft, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 15, fontWeight: '800', color: C.text },
  sub: { fontSize: 12, color: C.sub, marginTop: 2 },
  btn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: C.text,
    borderRadius: R.pill, paddingVertical: 12,
  },
  btnText: { color: '#fff', fontWeight: '800', fontSize: 14 },
});

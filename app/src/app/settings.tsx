import Ionicons from '@expo/vector-icons/Ionicons';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';

import { showAlert } from '@/lib/alert';
import { Avatar, Chip, Section, UserName } from '@/components/ui';
import { FEATURES } from '@/constants/features';
import { POINT_RULES } from '@/constants/tasks';
import { LEGAL } from '@/constants/legal';
import { FEED_PREFS } from '@/constants/options';
import { C, R, S } from '@/constants/theme';
import { useStore, userOf } from '@/data/store';

export default function Settings() {
  const store = useStore();
  const { state } = store;
  const me = state.me;
  if (!me) return null;

  return (
    <ScrollView contentContainerStyle={styles.body}>
      <Section title="Akış tercihi">
        <View style={styles.wrap}>
          {FEED_PREFS.map((f) => (
            <Chip key={f.key} label={f.label} selected={me.feedPref === f.key} onPress={() => store.setFeedPref(f.key)} />
          ))}
        </View>
      </Section>

      <Section title="Oy verdiklerin">
        {(() => {
          const voted = state.posts.filter((p) => p.myVote && p.authorId !== 'me').slice(0, 20);
          if (!voted.length) return <Text style={styles.muted}>Henüz oy vermedin.</Text>;
          return (
            <View style={{ gap: S.sm }}>
              {voted.map((p) => {
                const o = p.options.find((x) => x.id === p.myVote);
                return (
                  <Pressable
                    key={p.id}
                    onPress={() => router.push({ pathname: '/post/[id]', params: { id: p.id } })}
                    style={{ padding: 12, borderRadius: R.md, backgroundColor: C.fill, gap: 2 }}>
                    <Text style={{ fontWeight: '700', color: C.text }} numberOfLines={1}>{p.question}</Text>
                    <Text style={{ fontSize: 12, color: C.sub }}>Senin oyun: {o?.label ?? '—'}</Text>
                  </Pressable>
                );
              })}
            </View>
          );
        })()}
      </Section>

      <Section title="Gizlilik">
        <View style={styles.card}>
          <Text style={styles.rowText}>Oylarımda adım görünsün</Text>
          <Switch value={me.showVoterName !== false} onValueChange={store.setShowVoterName} trackColor={{ true: C.accent }} />
        </View>
        <Text style={styles.muted}>Oyların ilk günden tam sayılır, güven kazanırsın.</Text>
      </Section>

      <Section title="Puan nasıl kazanılır">
        <View style={{ backgroundColor: C.card, borderWidth: 1, borderColor: C.line, borderRadius: R.lg, padding: S.md, gap: S.sm }}>
          {POINT_RULES.map((r) => (
            <View key={r.label} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: S.sm }}>
              <Text style={{ flex: 1, fontSize: 14, color: C.text }}>{r.label}</Text>
              <Text style={{ fontSize: 14, fontWeight: '800', color: C.accent }}>{r.points}</Text>
            </View>
          ))}
        </View>
      </Section>

      <Section title="Oy puanı dağılımı">
        <PointSplit
          total={me.stylePoints}
          votes={me.voteCount}
          stories={(state.stories ?? []).filter((x) => x.authorId === 'me').length}
        />
      </Section>

      {!store.live ? (
        <Section title="Bildirimler">
          <View style={styles.card}>
            <Text style={styles.rowText}>Sonuç, yorum ve takip bildirimleri</Text>
            <Switch value={me.notificationsEnabled} onValueChange={store.setNotifications} trackColor={{ true: C.accent }} />
          </View>
        </Section>
      ) : null}

      {!me.isGuest && FEATURES.faceVerify ? (
        <Section title="Yüz doğrulama (mavi tik)">
          <View style={styles.card}>
            <Ionicons name="checkmark-circle" size={22} color={me.verified ? C.blue : C.faint} />
            <Text style={styles.rowText}>{me.verified ? 'Hesabın doğrulandı' : 'Doğrulanmamış'}</Text>
            {me.verified ? (
              <Pressable
                onPress={() =>
                  showAlert('Rızanı geri çek', 'Mavi tik kaldırılacak. Yüz verisi zaten saklanmıyor; yalnızca "doğrulandı" bilgisi silinir.', [
                    { text: 'Vazgeç', style: 'cancel' },
                    { text: 'Kaldır', style: 'destructive', onPress: store.removeVerification },
                  ])
                }>
                <Text style={styles.link}>Kaldır</Text>
              </Pressable>
            ) : (
              <Pressable onPress={() => router.push('/verify')}>
                <Text style={styles.link}>Doğrula</Text>
              </Pressable>
            )}
          </View>
        </Section>
      ) : null}

      <Section title={`Engellenenler (${state.blocked.length})`}>
        {state.blocked.length === 0 ? (
          <Text style={styles.muted}>Kimseyi engellemedin.</Text>
        ) : (
          state.blocked.map((id) => {
            const u = userOf(state, id);
            return (
              <View key={id} style={styles.card}>
                <Avatar user={u} size={30} />
                <View style={{ flex: 1 }}>
                  <UserName user={u} size={14} />
                </View>
                <Pressable onPress={() => store.unblock(id)}>
                  <Text style={styles.link}>Engeli kaldır</Text>
                </Pressable>
              </View>
            );
          })
        )}
      </Section>

      <Section title="Gizlilik ve yasal">
        <View style={[styles.card, { flexDirection: 'column', alignItems: 'stretch', gap: 6 }]}>
          <Text style={styles.muted}>
            Fotoğraflar yüklenmeden önce küçültülür; konum ve cihaz bilgisi silinir. KVKK kapsamındaki talepler için{' '}
            {LEGAL.email} adresine yazabilirsin.
          </Text>
        </View>
        {[
          { label: 'Gizlilik Politikası ve KVKK', url: LEGAL.privacy },
          { label: 'Kullanım Koşulları', url: LEGAL.terms },
          { label: 'Topluluk Kuralları', url: LEGAL.community },
        ].map((l) => (
          <Pressable key={l.url} style={styles.card} onPress={() => WebBrowser.openBrowserAsync(l.url).catch(() => {})}>
            <Text style={styles.rowText}>{l.label}</Text>
            <Ionicons name="open-outline" size={18} color={C.sub} />
          </Pressable>
        ))}
      </Section>

      <Section title="Hesap">
        {store.live ? (
          <Pressable
            style={[styles.card, { justifyContent: 'center' }]}
            onPress={() =>
              showAlert('Çıkış yapılsın mı?', me.isGuest ? 'Misafir oturumundaki oyların bu cihazdan silinir.' : undefined, [
                { text: 'Vazgeç', style: 'cancel' },
                {
                  text: 'Çıkış yap',
                  onPress: async () => {
                    await store.signOut();
                    router.dismissAll();
                    router.replace('/onboarding');
                  },
                },
              ])
            }>
            <Text style={[styles.link, { color: C.text }]}>Çıkış yap</Text>
          </Pressable>
        ) : null}
        <Pressable
          style={[styles.card, { justifyContent: 'center' }]}
          onPress={() =>
            showAlert(
              'Hesabın kalıcı olarak silinsin mi?',
              store.live
                ? 'Profilin, paylaşımların, fotoğrafların, oyların ve yorumların silinir. Bu işlem geri alınamaz.'
                : 'Tüm paylaşımların, oyların ve yorumların silinecek. (Demo: cihazdaki veriler sıfırlanır.)',
              [
                { text: 'Vazgeç', style: 'cancel' },
                {
                  text: 'Hesabı sil', style: 'destructive',
                  onPress: async () => {
                    await store.resetAll();
                    router.dismissAll();
                    router.replace('/onboarding');
                  },
                },
              ],
            )
          }>
          <Text style={[styles.link, { color: C.danger }]}>Hesabı sil</Text>
        </Pressable>
      </Section>

      <Text style={styles.version}>
        onetwopick · sürüm {Constants.expoConfig?.version ?? '1.0.0'}
        {store.live ? '' : ' · demo (çevrimdışı veri)'}
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  body: { padding: S.md, gap: S.lg, paddingBottom: S.xl },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: S.sm },
  card: {
    flexDirection: 'row', alignItems: 'center', gap: S.sm, backgroundColor: C.card,
    padding: S.md, borderRadius: R.md, borderWidth: 1, borderColor: C.line,
  },
  rowText: { flex: 1, color: C.text, fontSize: 15 },
  link: { color: C.blue, fontWeight: '700' },
  muted: { color: C.sub, lineHeight: 19 },
  version: { textAlign: 'center', color: C.faint, fontSize: 12 },
});

/** Oy puanının kaynaklara göre dağılımı. */
function PointSplit({ total, votes, stories }: { total: number; votes: number; stories: number }) {
  const storyPts = stories * 10;
  const other = Math.max(0, total - votes - storyPts);
  const rows = [
    { label: 'Oy verme', v: votes, color: '#E8336D' },
    { label: 'Hikâye paylaşma', v: storyPts, color: '#9B5DE5' },
    { label: 'Kazanılan tahminler ve kilometre taşları', v: other, color: '#F4A259' },
  ];
  const sum = Math.max(1, rows.reduce((n, r) => n + r.v, 0));
  return (
    <View style={{ gap: S.sm, backgroundColor: C.card, borderWidth: 1, borderColor: C.line, borderRadius: R.lg, padding: S.md }}>
      <Text style={{ fontSize: 15, fontWeight: '800', color: C.text }}>Toplam {total} Stil Puanı</Text>
      {rows.map((r) => (
        <View key={r.label} style={{ gap: 4 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ fontSize: 13, color: C.sub }}>{r.label}</Text>
            <Text style={{ fontSize: 13, fontWeight: '700', color: C.text }}>{r.v} · %{Math.round((r.v / sum) * 100)}</Text>
          </View>
          <View style={{ height: 8, borderRadius: 4, backgroundColor: C.fill, overflow: 'hidden' }}>
            <View style={{ width: `${(r.v / sum) * 100}%`, height: 8, backgroundColor: r.color }} />
          </View>
        </View>
      ))}
    </View>
  );
}

import { ScrollView, StyleSheet, Text, View, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PERIOD_LABEL, TASKS, claimKey, taskProgress, type Period } from '@/constants/tasks';
import { C, R, S } from '@/constants/theme';
import { useStore } from '@/data/store';

const PERIODS: Period[] = ['daily', 'weekly', 'monthly', 'yearly'];

/** Görevler: günlük, haftalık, aylık ve yıllık. Her görevin puanı ve ilerlemesi var. */
export default function TasksScreen() {
  const store = useStore();
  const { state } = store;
  const now = Date.now();
  const claimed = state.me?.claimedTasks ?? [];
  const doneCount = TASKS.filter((t) => taskProgress(t, state, now) >= t.target).length;

  return (
    <SafeAreaView style={styles.root} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.body}>
        <View style={styles.summary}>
          <Text style={styles.summarySub}>{doneCount}/{TASKS.length} tamamlandı · dönem bitince sıfırlanır</Text>
        </View>

        {PERIODS.map((period) => (
          <View key={period} style={{ gap: S.sm }}>
            <Text style={styles.section}>{PERIOD_LABEL[period]}</Text>
            {TASKS.filter((t) => t.period === period).map((t) => {
              const key = claimKey(t, now);
              const p = Math.min(taskProgress(t, state, now), t.target);
              const complete = p >= t.target;
              const isClaimed = claimed.includes(key);
              return (
                <View key={t.id} style={styles.card}>
                  <View style={styles.row}>
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={styles.title}>{t.title}</Text>
                      {t.prize ? <Text style={styles.prize}>🏆 Ödüllü · {t.prize}</Text> : null}
                    </View>
                    <Text style={styles.reward}>+{t.reward} puan</Text>
                  </View>
                  <View style={styles.track}>
                    <View style={[styles.fill, { width: `${(p / t.target) * 100}%` }]} />
                  </View>
                  <View style={styles.row}>
                    <Text style={styles.progress}>{p}/{t.target}</Text>
                    {isClaimed ? (
                      <Text style={styles.claimed}>Alındı ✓</Text>
                    ) : complete ? (
                      <Pressable onPress={() => store.claimTask(t.id)} style={styles.claimBtn} accessibilityRole="button">
                        <Text style={styles.claimText}>Ödülü al</Text>
                      </Pressable>
                    ) : null}
                  </View>
                </View>
              );
            })}
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.screen },
  body: { padding: S.md, gap: S.lg, paddingBottom: S.xl },
  summary: { gap: 4 },
  summaryTitle: { fontSize: 22, fontWeight: '900', color: C.text },
  summarySub: { fontSize: 13, color: C.sub, fontWeight: '600' },
  section: { fontSize: 16, fontWeight: '900', color: C.text },
  card: { backgroundColor: C.card, borderRadius: R.lg, borderWidth: 1, borderColor: C.line, padding: S.md, gap: S.sm },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: S.sm },
  title: { fontSize: 15, fontWeight: '700', color: C.text },
  prize: { fontSize: 12, fontWeight: '800', color: C.gold },
  reward: { fontSize: 14, fontWeight: '800', color: C.accent },
  track: { height: 6, borderRadius: 3, backgroundColor: C.line, overflow: 'hidden' },
  fill: { height: 6, backgroundColor: C.accent },
  progress: { fontSize: 12, color: C.sub },
  claimed: { fontSize: 12, fontWeight: '700', color: C.green },
  claimBtn: { backgroundColor: C.text, borderRadius: R.pill, paddingHorizontal: 14, paddingVertical: 7 },
  claimText: { color: '#FFFFFF', fontWeight: '800', fontSize: 12 },
});

import { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { C, R, S } from '@/constants/theme';
import { useStore } from '@/data/store';

const AD_EVERY = 5;
const AD_SECONDS = 5;

/** Her 5 oylamadan sonra çıkan kısa (5 sn) reklam. Uzun reklam yok. */
export function VoteAd() {
  const store = useStore();
  const count = store.state.me?.voteCount ?? 0;
  const lastShown = useRef(count);
  const [open, setOpen] = useState(false);
  const [left, setLeft] = useState(AD_SECONDS);

  useEffect(() => {
    if (count > 0 && count % AD_EVERY === 0 && count !== lastShown.current) {
      lastShown.current = count;
      setLeft(AD_SECONDS);
      setOpen(true);
    }
  }, [count]);

  useEffect(() => {
    if (!open || left <= 0) return;
    const t = setTimeout(() => setLeft((x) => x - 1), 1000);
    return () => clearTimeout(t);
  }, [open, left]);

  if (!open) return null;
  const done = left <= 0;

  return (
    <Modal transparent animationType="fade" visible onRequestClose={() => { if (done) setOpen(false); }}>
      <View style={styles.backdrop}>
        <View style={styles.box}>
          <Text style={styles.label}>Reklam</Text>
          <Text style={styles.title}>Kısa bir mola</Text>
          <Text style={styles.sub}>Oylamaya devam etmek için birkaç saniye bekle.</Text>
          <Pressable disabled={!done} onPress={() => setOpen(false)} style={[styles.btn, !done && styles.btnOff]}>
            <Text style={styles.btnText}>{done ? 'Geç' : `${left} sn`}</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', alignItems: 'center', justifyContent: 'center', padding: S.lg },
  box: { width: '100%', maxWidth: 340, backgroundColor: C.card, borderRadius: R.lg, padding: S.lg, gap: S.sm, alignItems: 'center' },
  label: { fontSize: 11, color: C.faint, fontWeight: '700', letterSpacing: 1 },
  title: { fontSize: 22, fontWeight: '800', color: C.text },
  sub: { fontSize: 14, color: C.sub, textAlign: 'center' },
  btn: { marginTop: S.sm, backgroundColor: C.text, borderRadius: R.pill, paddingHorizontal: 24, paddingVertical: 10 },
  btnOff: { opacity: 0.5 },
  btnText: { color: C.bg, fontWeight: '800' },
});

import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Avatar, Button } from '@/components/ui';
import { MAX_VERIFY_PER_DAY } from '@/constants/options';
import { showAlert } from '@/lib/alert';
import { C, R, S } from '@/constants/theme';
import { useStore } from '@/data/store';

const MOVES = ['Başını sağa çevir', 'Başını sola çevir', 'Gülümse', 'Göz kırp', 'Başını yukarı kaldır'];
type Phase = 'info' | 'liveness' | 'checking' | 'success' | 'fail';

export default function Verify() {
  const store = useStore();
  const me = store.state.me;
  const [consent, setConsent] = useState(false);
  const [phase, setPhase] = useState<Phase>('info');
  const [moves, setMoves] = useState<string[]>([]);
  const [step, setStep] = useState(0);

  // Canlılık testi (demo): her hareket ~1.6 sn
  useEffect(() => {
    if (phase !== 'liveness') return;
    if (step >= moves.length) {
      const t = setTimeout(() => setPhase('checking'), 0);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => setStep((s) => s + 1), 1600);
    return () => clearTimeout(t);
  }, [phase, step, moves.length]);

  const recordVerification = store.recordVerification;
  useEffect(() => {
    if (phase !== 'checking') return;
    const t = setTimeout(() => {
      const ok = Math.random() < 0.8;
      recordVerification(ok);
      setPhase(ok ? 'success' : 'fail');
    }, 1800);
    return () => clearTimeout(t);
  }, [phase, recordVerification]);

  if (!me) return null;
  const left = store.verifyAttemptsLeft();

  const start = () => {
    const shuffled = [...MOVES].sort(() => Math.random() - 0.5).slice(0, 2 + Math.round(Math.random()));
    setMoves(shuffled);
    setStep(0);
    setPhase('liveness');
  };

  if (phase === 'liveness' || phase === 'checking') {
    return (
      <View style={styles.camera}>
        <View style={styles.oval}>
          <Ionicons name="person" size={120} color="rgba(255,255,255,0.25)" />
        </View>
        <Text style={styles.instruction}>
          {phase === 'checking' ? 'Profil fotoğrafınla karşılaştırılıyor…' : moves[step] ?? 'Harika!'}
        </Text>
        {phase === 'liveness' ? (
          <View style={styles.progress}>
            {moves.map((m, i) => (
              <View key={m} style={[styles.progressDot, i < step && { backgroundColor: C.green }, i === step && { backgroundColor: '#fff' }]} />
            ))}
          </View>
        ) : null}
        <Text style={styles.demo}>Demo: kamera kullanılmıyor. Gerçek sürümde canlılık testini kimlik doğrulama servisi yapar.</Text>
      </View>
    );
  }

  if (phase === 'success') {
    return (
      <View style={styles.center}>
        <Avatar user={me} size={96} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Text style={styles.title}>{me.username}</Text>
          <Ionicons name="checkmark-circle" size={26} color={C.blue} />
        </View>
        <Text style={styles.text}>Hesabın doğrulandı. Mavi tik profilinde, paylaşımlarında ve yorumlarında görünecek.</Text>
        <Button title="Tamam" onPress={() => router.back()} style={{ alignSelf: 'stretch' }} />
      </View>
    );
  }

  if (phase === 'fail') {
    return (
      <View style={styles.center}>
        <Ionicons name="sunny-outline" size={64} color="#E0A100" />
        <Text style={styles.title}>Eşleşme sağlanamadı</Text>
        <Text style={styles.text}>Daha aydınlık bir ortamda tekrar dene. Ödemen geçerli, tekrar ödemen gerekmez. Bugün {left} deneme hakkın kaldı.</Text>
        <Button title="Tekrar dene" disabled={left === 0} onPress={start} style={{ alignSelf: 'stretch' }} />
        <Button title="Sonra" variant="ghost" onPress={() => router.back()} style={{ alignSelf: 'stretch' }} />
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.body}>
      <View style={{ alignItems: 'center', gap: S.sm }}>
        <Ionicons name="shield-checkmark" size={56} color={C.blue} />
        <Text style={styles.title}>Mavi tik al</Text>
        <View style={styles.price}>
        </View>
        <Text style={styles.text}>
          Mavi tik, paylaşımın gerçek bir kişiye ait olduğunu gösterir; ünlü ya da önemli hesap anlamına gelmez. Doğrulama isteğe bağlıdır.
        </Text>
      </View>

      <View style={styles.box}>
        <Info icon="camera-outline" title="Nasıl çalışır?" text="Ön kamerayla 2–3 rastgele hareket yaparsın (canlılık testi). Ardından yüzün profil fotoğrafınla karşılaştırılır." />
        <Info icon="lock-closed-outline" title="Verin nasıl işlenir?" text="Yüz verisi biyometrik veridir (KVKK özel nitelikli veri). İşlem hazır bir kimlik doğrulama servisiyle yapılır." />
        <Info icon="trash-outline" title="Ne kadar saklanır?" text="Doğrulama videosu ve yüz şablonu işlem bitince silinir. Yalnızca “doğrulandı” bilgisi ve tarihi kalır. Rızanı istediğin an geri çekebilirsin." />
        <Info icon="star-outline" title="Ne kazanırsın?" text="Güven, oylarının ilk günden tam sayılması ve akışta öne çıkma." />
      </View>

      {!me.avatarUri ? (
        <View style={styles.warn}>
          <Text style={styles.warnText}>Doğrulama için önce Profil sekmesinden bir profil fotoğrafı ekle.</Text>
        </View>
      ) : null}

      <Pressable style={styles.consent} onPress={() => setConsent((c) => !c)}>
        <Ionicons name={consent ? 'checkbox' : 'square-outline'} size={22} color={consent ? C.accent : C.sub} />
        <Text style={{ flex: 1, color: C.text, lineHeight: 19 }}>
          Biyometrik verimin yalnızca hesap doğrulama amacıyla işlenmesine açık rıza veriyorum.
        </Text>
      </Pressable>

      <Button
        title="Doğrulamayı başlat"
        icon="scan-outline"
        disabled={!consent || !me.avatarUri || left === 0}
        onPress={start}
      />
      <Text style={styles.small}>
        Günde en fazla {MAX_VERIFY_PER_DAY} deneme · bugün kalan: {left}
      </Text>
    </ScrollView>
  );
}

function Info({ icon, title, text }: { icon: keyof typeof Ionicons.glyphMap; title: string; text: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: S.sm }}>
      <Ionicons name={icon} size={20} color={C.text} style={{ marginTop: 2 }} />
      <View style={{ flex: 1 }}>
        <Text style={{ fontWeight: '800', color: C.text }}>{title}</Text>
        <Text style={{ color: C.sub, lineHeight: 19, marginTop: 2 }}>{text}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  body: { padding: S.md, gap: S.md, paddingBottom: S.xl },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: S.lg, gap: S.md },
  title: { fontSize: 24, fontWeight: '900', color: C.text, textAlign: 'center' },
  text: { color: C.sub, textAlign: 'center', lineHeight: 21, fontSize: 15 },
  box: { backgroundColor: C.card, borderRadius: R.md, padding: S.md, gap: S.md, borderWidth: 1, borderColor: C.line },
  warn: { backgroundColor: '#FFF6E5', borderRadius: R.md, padding: S.md },
  warnText: { color: '#8A5A00', fontWeight: '600' },
  consent: { flexDirection: 'row', gap: S.sm, alignItems: 'center' },
  price: { backgroundColor: '#E8F4FD', borderRadius: R.pill, paddingHorizontal: 14, paddingVertical: 6 },
  priceText: { color: C.blue, fontWeight: '800' },
  small: { textAlign: 'center', color: C.faint, fontSize: 12 },
  camera: { flex: 1, backgroundColor: '#111', alignItems: 'center', justifyContent: 'center', gap: S.lg, padding: S.lg },
  oval: { width: 230, height: 300, borderRadius: 150, borderWidth: 4, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  instruction: { color: '#fff', fontSize: 24, fontWeight: '800', textAlign: 'center' },
  progress: { flexDirection: 'row', gap: 8 },
  progressDot: { width: 28, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.25)' },
  demo: { color: 'rgba(255,255,255,0.5)', fontSize: 12, textAlign: 'center', position: 'absolute', bottom: S.xl, left: S.lg, right: S.lg },
});

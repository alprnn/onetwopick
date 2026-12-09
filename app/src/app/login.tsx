import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState, type ComponentProps } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { Button } from '@/components/ui';
import { C, R, S } from '@/constants/theme';
import { useStore } from '@/data/store';
import { TURKISH_CITIES } from '@/constants/options';
import type { Gender } from '@/data/types';

type Mode = 'login' | 'signup';
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const USERNAME_RE = /^[a-z0-9_.]{3,24}$/;
const GENDERS: { key: Gender; label: string }[] = [
  { key: 'kadin', label: 'Kadın' },
  { key: 'erkek', label: 'Erkek' },
  { key: 'diger', label: 'Belirtmek istemiyorum' },
];

/** Doğum tarihi girişi: yazarken GG.AA.YYYY noktaları kendiliğinden eklenir. */
function formatBirth(raw: string, prev: string): string {
  const typing = raw.length > prev.length;
  const d = raw.replace(/\D/g, '').slice(0, 8);
  if (d.length === 2 && typing) return `${d}.`;
  if (d.length === 4 && typing) return `${d.slice(0, 2)}.${d.slice(2)}.`;
  if (d.length <= 2) return d;
  if (d.length <= 4) return `${d.slice(0, 2)}.${d.slice(2)}`;
  return `${d.slice(0, 2)}.${d.slice(2, 4)}.${d.slice(4)}`;
}

/** GG.AA.YYYY → YYYY-AA-GG; geçersizse null. */
function parseBirth(text: string): string | null {
  const m = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(text.trim());
  if (!m) return null;
  const [, dd, mm, yyyy] = m;
  const d = new Date(Number(yyyy), Number(mm) - 1, Number(dd));
  if (d.getDate() !== Number(dd) || d.getMonth() !== Number(mm) - 1) return null;
  return `${yyyy}-${mm}-${dd}`;
}

function isAdult(iso: string): boolean {
  const b = new Date(iso);
  const now = new Date();
  let age = now.getFullYear() - b.getFullYear();
  const m = now.getMonth() - b.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < b.getDate())) age--;
  return age >= 18;
}

export default function Login() {
  const store = useStore();
  const [mode, setMode] = useState<Mode>('login');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [gender, setGender] = useState<Gender | null>(null);
  const [birth, setBirth] = useState('');
  const [city, setCity] = useState('');
  const [citySearch, setCitySearch] = useState('');
  const [cap] = useState(() => ({ a: 2 + Math.floor(Math.random() * 8), b: 2 + Math.floor(Math.random() * 8) }));
  const [capAns, setCapAns] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const google = async () => {
    setError(null);
    setGoogleLoading(true);
    const res = store.live ? await store.signInWithGoogle() : await store.demoSignIn('google');
    setGoogleLoading(false);
    if (res === 'cancelled' || res === null) {
      if (res === null) router.replace('/vote');
      return;
    }
    setError(res);
  };

  const social = async (provider: 'apple' | 'phone') => {
    setError(null);
    const res = await store.demoSignIn(provider);
    if (res) setError(res);
    else router.replace('/vote');
  };

  const switchMode = (m: Mode) => {
    setMode(m);
    setError(null);
  };

  const login = async () => {
    setLoading(true);
    setError(null);
    const res = await store.passwordLogin(identifier, password);
    setLoading(false);
    if ('error' in res) setError(res.error);
    else router.replace('/vote');
  };

  const signup = async () => {
    const u = username.trim().toLocaleLowerCase('tr-TR');
    const mail = email.trim().toLowerCase();
    if (!USERNAME_RE.test(u)) return setError('Kullanıcı adı 3–24 karakter: küçük harf, rakam, nokta ve alt çizgi.');
    if (!EMAIL_RE.test(mail)) return setError('Geçerli bir e-posta gir.');
    if (password.length < 6) return setError('Şifre en az 6 karakter olmalı.');
    if (!gender) return setError('Cinsiyetini seç.');
    const iso = parseBirth(birth);
    if (!iso) return setError('Doğum tarihini GG.AA.YYYY biçiminde gir.');
    if (!isAdult(iso)) return setError('onetwopick 18 yaş ve üzeri içindir.');
    if (!city) return setError('İlini seç.');
    if (Number(capAns) !== cap.a + cap.b) return setError('İnsan doğrulamasını doğru tamamla.');
    setLoading(true);
    setError(null);
    const err = await store.signUp({ username: u, email: mail, password, gender, birthDate: iso, city });
    setLoading(false);
    if (err) setError(err);
    else router.replace('/vote');
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.screen }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        <Text style={styles.brand}>onetwopick</Text>

        <View style={styles.tabs}>
          <Pressable onPress={() => switchMode('login')} style={[styles.tab, mode === 'login' && styles.tabOn]}>
            <Text style={[styles.tabText, mode === 'login' && styles.tabTextOn]}>Giriş yap</Text>
          </Pressable>
          <Pressable onPress={() => switchMode('signup')} style={[styles.tab, mode === 'signup' && styles.tabOn]}>
            <Text style={[styles.tabText, mode === 'signup' && styles.tabTextOn]}>Kaydol</Text>
          </Pressable>
        </View>

        <Pressable onPress={google} disabled={googleLoading} style={styles.google} accessibilityRole="button">
          <Ionicons name="logo-google" size={20} color={C.text} />
          <Text style={styles.googleText}>{googleLoading ? 'Google açılıyor…' : 'Google ile devam et'}</Text>
        </Pressable>
        <Social label="Apple ile devam et" icon="logo-apple" demo={!store.live} onPress={() => social('apple')} />
        <Social label="Telefon ile devam et" icon="call-outline" demo={!store.live} onPress={() => social('phone')} />
        <View style={styles.divider}>
          <View style={styles.line} />
          <Text style={styles.dividerText}>veya e-posta ile</Text>
          <View style={styles.line} />
        </View>

        {mode === 'login' ? (
          <>
            <Field icon="person-outline" placeholder="Kullanıcı adı veya e-posta" value={identifier} onChange={setIdentifier} autoCapitalize="none" />
            <Field icon="lock-closed-outline" placeholder="Şifre" value={password} onChange={setPassword} secure />
          </>
        ) : (
          <>
            <Field icon="at" placeholder="Kullanıcı adı" value={username} onChange={setUsername} autoCapitalize="none" />
            <Field icon="mail-outline" placeholder="E-posta" value={email} onChange={setEmail} autoCapitalize="none" keyboard="email-address" />
            <Field icon="lock-closed-outline" placeholder="Şifre (en az 6 karakter)" value={password} onChange={setPassword} secure />
            <Text style={styles.label}>Cinsiyet</Text>
            <View style={styles.chips}>
              {GENDERS.map((g) => (
                <Pressable key={g.key} onPress={() => setGender(g.key)} style={[styles.chip, gender === g.key && styles.chipOn]}>
                  <Text style={[styles.chipText, gender === g.key && styles.chipTextOn]}>{g.label}</Text>
                </Pressable>
              ))}
            </View>
            <Field icon="calendar-outline" placeholder="Doğum tarihi (GG.AA.YYYY)" value={birth} onChange={(t) => setBirth(formatBirth(t, birth))} keyboard="number-pad" />
            <Field icon="location-outline" placeholder="İl ara (örn. İstanbul)" value={citySearch} onChange={(t) => { setCitySearch(t); setCity(''); }} />
            {city ? <Text style={styles.label}>Seçilen il: {city}</Text> : null}
            {!city && citySearch.trim() ? (
              <View style={styles.chips}>
                {TURKISH_CITIES.filter((c) => c.toLocaleLowerCase('tr-TR').startsWith(citySearch.trim().toLocaleLowerCase('tr-TR')))
                  .slice(0, 8)
                  .map((c) => (
                    <Pressable key={c} onPress={() => { setCity(c); setCitySearch(c); }} style={styles.chip}>
                      <Text style={styles.chipText}>{c}</Text>
                    </Pressable>
                  ))}
              </View>
            ) : null}
            <Text style={styles.label}>İnsan doğrulaması</Text>
            <View style={styles.inputRow}>
              <Ionicons name="shield-checkmark-outline" size={20} color={C.sub} />
              <Text style={styles.capText}>{cap.a} + {cap.b} = ?</Text>
              <TextInput
                style={styles.input}
                value={capAns}
                onChangeText={(t) => setCapAns(t.replace(/\D/g, '').slice(0, 3))}
                keyboardType="number-pad"
                placeholder="Cevap"
                placeholderTextColor={C.faint}
              />
            </View>
            <Text style={styles.note}>18 yaş ve üzeri olmalısın. Doğum tarihin profilinde görünmez.</Text>
          </>
        )}

        {error ? <Text style={styles.error}>{error}</Text> : null}
        <Button
          title={mode === 'login' ? 'Giriş yap' : 'Kaydol'}
          loading={loading}
          onPress={mode === 'login' ? login : signup}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Field({
  icon, placeholder, value, onChange, secure, autoCapitalize, keyboard,
}: {
  icon: ComponentProps<typeof Ionicons>['name'];
  placeholder: string;
  value: string;
  onChange: (t: string) => void;
  secure?: boolean;
  autoCapitalize?: 'none' | 'sentences';
  keyboard?: 'default' | 'email-address' | 'number-pad';
}) {
  return (
    <View style={styles.inputRow}>
      <Ionicons name={icon} size={20} color={C.sub} />
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={C.faint}
        secureTextEntry={secure}
        autoCapitalize={autoCapitalize ?? 'sentences'}
        autoCorrect={false}
        keyboardType={keyboard ?? 'default'}
      />
    </View>
  );
}

/** Apple / telefon girişi. Demo modda yerel demo hesabı açar, canlıda gerçek bağlantı gerekir. */
function Social({
  label, icon, demo, onPress,
}: { label: string; icon: ComponentProps<typeof Ionicons>['name']; demo: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={styles.social} accessibilityRole="button">
      <Ionicons name={icon} size={20} color={C.text} />
      <Text style={styles.socialText}>{label}</Text>
      {demo ? <Text style={styles.soon}>demo</Text> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  body: { padding: S.lg, gap: S.md },
  brand: { fontSize: 30, fontWeight: '900', color: C.text, textAlign: 'center', letterSpacing: -0.5, marginBottom: S.sm },
  tabs: { flexDirection: 'row', backgroundColor: C.card, borderRadius: R.md, borderWidth: 1, borderColor: C.line, padding: 4 },
  tab: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: R.sm },
  tabOn: { backgroundColor: C.text },
  tabText: { fontWeight: '700', color: C.sub },
  tabTextOn: { color: C.bg },
  social: {
    flexDirection: 'row', alignItems: 'center', gap: S.sm, backgroundColor: C.card, borderWidth: 1, borderColor: C.line,
    borderRadius: R.md, paddingHorizontal: S.md, paddingVertical: 13, opacity: 0.8,
  },
  google: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: S.sm, backgroundColor: C.card, borderWidth: 1,
    borderColor: C.line, borderRadius: R.md, paddingVertical: 13,
  },
  googleText: { fontSize: 15, color: C.text, fontWeight: '700' },
  socialText: { flex: 1, fontSize: 15, color: C.text, fontWeight: '600' },
  soon: { fontSize: 11, color: C.faint, fontWeight: '700' },
  divider: { flexDirection: 'row', alignItems: 'center', gap: S.sm, marginVertical: S.xs },
  line: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: C.line },
  dividerText: { fontSize: 12, color: C.faint },
  inputRow: {
    flexDirection: 'row', alignItems: 'center', gap: S.sm, backgroundColor: C.card, borderWidth: 1, borderColor: C.line,
    borderRadius: R.md, paddingHorizontal: S.md,
  },
  input: { flex: 1, paddingVertical: 14, fontSize: 16, color: C.text },
  label: { fontSize: 13, color: C.sub, fontWeight: '700', marginTop: S.xs },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: S.sm },
  chip: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: R.pill, borderWidth: 1, borderColor: C.line, backgroundColor: C.card },
  chipOn: { backgroundColor: C.text, borderColor: C.text },
  chipText: { color: C.text, fontWeight: '600' },
  chipTextOn: { color: C.bg },
  capText: { fontSize: 16, fontWeight: '800', color: C.text },
  note: { fontSize: 12, color: C.faint },
  error: { color: C.danger, fontWeight: '600' },
});

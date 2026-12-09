import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { Avatar, Button } from '@/components/ui';
import { MAX_BIO } from '@/constants/options';
import { C, R, S } from '@/constants/theme';
import { useStore } from '@/data/store';
import { showAlert, showToast } from '@/lib/alert';
import { moderateText } from '@/lib/util';

export default function EditProfile() {
  const store = useStore();
  const me = store.state.me;
  const [username, setUsername] = useState(me?.username ?? '');
  const [bio, setBio] = useState(me?.bio ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  if (!me) return null;

  const changeAvatar = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.8 });
    if (res.canceled) return;
    const suspended = store.setAvatar(res.assets[0].uri);
    if (suspended) {
      showAlert('Mavi tik askıya alındı', 'Profil fotoğrafını değiştirdiğin için hesabını yeniden doğrulaman gerekiyor.');
    }
  };

  const save = async () => {
    const u = username.trim().toLocaleLowerCase('tr-TR');
    if (!/^[a-z0-9_.]{3,24}$/.test(u)) {
      setError('Kullanıcı adı 3–24 karakter olmalı; yalnızca küçük harf (Türkçe karakter olmadan), rakam, nokta ve alt çizgi.');
      return;
    }
    const b = bio.trim();
    const bad = moderateText(b);
    if (bad) {
      setError(bad);
      return;
    }
    if (u === me.username && b === (me.bio ?? '')) {
      router.back();
      return;
    }
    setSaving(true);
    const err = await store.updateProfile({ username: u, bio: b });
    setSaving(false);
    if (err) {
      setError(err);
      return;
    }
    showToast('Profilin güncellendi');
    router.back();
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.screen }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        <Pressable style={styles.avatar} onPress={changeAvatar} accessibilityLabel="Profil fotoğrafını değiştir">
          <Avatar user={me} size={96} />
          <Text style={styles.link}>Fotoğrafı değiştir</Text>
        </Pressable>

        <View style={styles.field}>
          <Text style={styles.label}>Kullanıcı adı</Text>
          <TextInput
            style={styles.input}
            value={username}
            onChangeText={(t) => {
              setUsername(t);
              setError(null);
            }}
            autoCapitalize="none"
            autoCorrect={false}
            maxLength={24}
          />
        </View>

        <View style={styles.field}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={styles.label}>Biyografi</Text>
            <Text style={styles.counter}>
              {bio.length}/{MAX_BIO}
            </Text>
          </View>
          <TextInput
            style={[styles.input, { minHeight: 90, textAlignVertical: 'top' }]}
            value={bio}
            onChangeText={(t) => {
              setBio(t.slice(0, MAX_BIO));
              setError(null);
            }}
            placeholder="Kendinden bahset: stilin, şehrin, ilgi alanların…"
            multiline
            maxLength={MAX_BIO}
          />
        </View>

        {error ? <Text style={styles.error}>{error}</Text> : null}
        <Button title="Kaydet" loading={saving} onPress={save} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  body: { padding: S.lg, gap: S.lg },
  avatar: { alignItems: 'center', gap: S.sm },
  link: { color: C.blue, fontWeight: '700' },
  field: { gap: 6 },
  label: { fontWeight: '700', color: C.text },
  counter: { color: C.faint, fontSize: 12 },
  input: {
    backgroundColor: C.card, borderWidth: 1, borderColor: C.line, borderRadius: R.md,
    paddingHorizontal: S.md, paddingVertical: 12, fontSize: 16, color: C.text,
  },
  error: { color: C.danger, fontWeight: '600' },
});

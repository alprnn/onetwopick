import Ionicons from '@expo/vector-icons/Ionicons';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';

import { showAlert } from '@/lib/alert';
import { ActionSheet } from '@/components/action-sheet';
import { CategoryPicker } from '@/components/category-picker';
import { Button, Chip, OptionImage, Section } from '@/components/ui';
import { DURATIONS, EVENTS, LETTERS, MAX_LABEL, MAX_QUESTION, STYLES } from '@/constants/options';
import { C, R, S } from '@/constants/theme';
import { FEATURES } from '@/constants/features';
import { selectAllowance, useStore } from '@/data/store';
import type { Category, EventTag, PostStyle, Visibility } from '@/data/types';

interface Slot {
  uri?: string;
  label: string;
  blurTop: boolean;
}

const emptySlots = (): Slot[] => Array.from({ length: 4 }, () => ({ label: '', blurTop: false }));

export default function Create() {
  const store = useStore();
  const me = store.state.me;
  const allowance = selectAllowance(store.state);
  const [template, setTemplate] = useState<2 | 4>(2);
  const [slots, setSlots] = useState<Slot[]>(emptySlots);
  const [picking, setPicking] = useState<number | null>(null);
  const [question, setQuestion] = useState('');
  const [category, setCategory] = useState<Category>('kombin');
  const [event, setEvent] = useState<EventTag | undefined>();
  const [style, setStyle] = useState<PostStyle>(me?.feedPref === 'erkek' ? 'erkek' : me?.feedPref === 'kadin' ? 'kadin' : 'unisex');
  const [duration, setDuration] = useState(30);
  const [visibility, setVisibility] = useState<Visibility>('public');
  const [anonymous, setAnonymous] = useState(false);
  const [commentsEnabled, setCommentsEnabled] = useState(true);
  const [caption, setCaption] = useState('');
  const [location, setLocation] = useState('');
  const [tagsText, setTagsText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  // Fotoğrafsız oylama: seçenekler yalnızca yazıdan oluşur
  const [textOnly, setTextOnly] = useState(false);

  const slotCount = template === 2 ? 2 : 4;
  const visible = slots.slice(0, slotCount);
  // Bir seçenek fotoğraf ya da yazıyla dolu sayılır; fotoğraf zorunlu değil
  const filled = visible.filter((s) => s.uri || s.label.trim());
  const minPhotos = 2;
  const ready = filled.length >= minPhotos && question.trim().length > 0;

  const update = (i: number, patch: Partial<Slot>) =>
    setSlots((xs) => xs.map((s, j) => (j === i ? { ...s, ...patch } : s)));

  const pickPhoto = async (i: number, source: 'camera' | 'library') => {
    const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], allowsEditing: false, quality: 0.8, exif: false };
    let res: ImagePicker.ImagePickerResult;
    if (source === 'camera') {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        showAlert('Kamera izni gerekli', 'Ayarlar’dan kamera iznini açabilirsin.');
        return;
      }
      res = await ImagePicker.launchCameraAsync(opts);
    } else {
      res = await ImagePicker.launchImageLibraryAsync(opts);
    }
    if (!res.canceled) update(i, { uri: res.assets[0].uri });
  };

  const submit = async () => {
    setSubmitting(true);
    const result = await store.createPost({
      question, category, event, style, durationMin: duration, visibility, commentsEnabled, anonymous,
      location: location.trim() || undefined,
      tags: tagsText.split(/[\s,]+/).map((t) => t.replace(/^@/, '')).filter(Boolean),
      options: filled.map((s) => ({ uri: s.uri, label: s.label, blurTop: s.blurTop })),
    });
    setSubmitting(false);
    if ('error' in result) {
      if (result.code === 'no_credits') {
        showAlert('Anket hakkın kalmadı', result.error, [
          { text: 'Vazgeç', style: 'cancel' },
        ]);
      } else {
        showAlert('Paylaşılamadı', result.error);
      }
      return;
    }
    router.back();
    setTimeout(() => router.push({ pathname: '/post/[id]', params: { id: result.id } }), 50);
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.screen }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={60}>
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        {!allowance.guest ? (
          <Pressable
            style={[styles.allowance, !allowance.canPost && styles.allowanceEmpty]}
            accessibilityRole="button">
            <Ionicons name="ticket-outline" size={20} color={allowance.canPost ? C.text : C.accent} />
            <Text style={[styles.allowanceText, !allowance.canPost && { color: C.accent }]}>
              {!allowance.canPost
                ? 'Bugünkü anket hakların bitti, yarın yenilenir.'
                  : allowance.freeLeft > 0
                    ? `Bu anket ücretsiz · bugün ${allowance.freeLeft} ücretsiz hakkın var`
                    : `Bu anket 1 hak kullanır · ${allowance.credits} hakkın var`}
            </Text>
          </Pressable>
        ) : null}

        <Section title="Oylama türü">
          <View style={styles.wrap}>
            <Chip label="Fotoğraflı" icon="image-outline" selected={!textOnly} onPress={() => setTextOnly(false)} />
            <Chip
              label="Fotoğrafsız paylaş"
              icon="text-outline"
              selected={textOnly}
              onPress={() => {
                setTextOnly(true);
                setSlots((sl) => sl.map((x) => ({ ...x, uri: undefined, blurTop: false })));
              }}
            />
          </View>
        </Section>

        <Section title="1 · Şablon">
          <View style={styles.row}>
            <TemplateCard selected={template === 2} title="2'li karşılaştırma" sub="Yan yana" cells={2} onPress={() => setTemplate(2)} />
            <TemplateCard selected={template === 4} title="3–4'lü" sub="Izgara" cells={4} onPress={() => setTemplate(4)} />
          </View>
        </Section>

        {!textOnly ? (
        <Section title={`2 · Fotoğraflar (${filled.length}/${slotCount})`}>
          <View style={styles.slots}>
            {visible.map((s, i) => (
              <View key={i} style={[styles.slot, template === 2 ? { width: '48.5%' } : { width: '48.5%' }]}>
                <Pressable style={styles.slotImage} onPress={() => setPicking(i)} accessibilityLabel={`Seçenek ${LETTERS[i]} fotoğrafı ekle`}>
                  {s.uri ? (
                    <OptionImage option={{ id: String(i), label: s.label, uri: s.uri, blurTop: s.blurTop, votes: 0, bias: 1, namedVoters: [] }} style={StyleSheet.absoluteFill} />
                  ) : (
                    <View style={styles.slotEmpty}>
                      <Ionicons name="camera-outline" size={28} color={C.sub} />
                      <Text style={styles.slotText}>{template === 4 && i === 3 ? 'İsteğe bağlı' : 'Fotoğraf ekle'}</Text>
                    </View>
                  )}
                  <View style={styles.slotLetter}>
                    <Text style={styles.slotLetterText}>{LETTERS[i]}</Text>
                  </View>
                  {s.uri ? (
                    <Pressable style={styles.slotRemove} onPress={() => update(i, { uri: undefined, blurTop: false })} hitSlop={8}>
                      <Ionicons name="close" size={16} color="#fff" />
                    </Pressable>
                  ) : null}
                </Pressable>
                <TextInput
                  style={styles.labelInput}
                  value={s.label}
                  onChangeText={(t) => update(i, { label: t.slice(0, MAX_LABEL) })}
                  placeholder={i === 0 ? 'örn. Siyah elbise' : i === 1 ? 'örn. Kot + blazer' : 'Etiket (isteğe bağlı)'}
                  maxLength={MAX_LABEL}
                />
              </View>
            ))}
          </View>
        </Section>
        ) : (
        <Section title="2 · Seçenekler">
          {visible.map((s, i) => (
            <TextInput
              key={i}
              style={{ borderWidth: 1, borderColor: C.line, borderRadius: R.md, padding: S.md, fontSize: 15, color: C.text, backgroundColor: C.card }}
              value={s.label}
              onChangeText={(t) => update(i, { label: t.slice(0, 40) })}
              placeholder={`Seçenek ${LETTERS[i]}`}
              placeholderTextColor={C.faint}
            />
          ))}
          <Text style={styles.hint}>En az 2 seçenek yaz. Fotoğraf eklemeye gerek yok.</Text>
        </Section>
        )}

        <Section title="3 · Soru" right={<Text style={styles.counter}>{question.length}/{MAX_QUESTION}</Text>}>
          <TextInput
            style={[styles.input, { minHeight: 70 }]}
            value={question}
            onChangeText={(t) => setQuestion(t.slice(0, MAX_QUESTION))}
            placeholder="İlk date, şık bir restoran. Hangisi?"
            multiline
            maxLength={MAX_QUESTION}
          />
        </Section>





        <Section title="Süre">
          <View style={styles.wrap}>
            {DURATIONS.map((d) => (
              <Chip key={d.min} label={d.label} selected={duration === d.min} onPress={() => setDuration(d.min)} />
            ))}
          </View>
        </Section>

        <Section title="Görünürlük">
          <View style={styles.wrap}>
            <Chip label="Herkese açık" icon="globe-outline" selected={visibility === 'public'} onPress={() => setVisibility('public')} />
            <Chip label="Sadece takipçiler" icon="people-outline" selected={visibility === 'followers'} onPress={() => setVisibility('followers')} />
            <Chip label="Linkle paylaş (yakında)" icon="link-outline" disabled />
          </View>
        </Section>

        <Section title="Açıklama, konum ve etiket">
          <TextInput
            style={{ borderWidth: 1, borderColor: C.line, borderRadius: R.md, padding: S.md, fontSize: 15, color: C.text, backgroundColor: C.card }}
            value={location}
            onChangeText={setLocation}
            placeholder="Konum (örn. Kadıköy, İstanbul)"
            placeholderTextColor={C.faint}
            maxLength={60}
          />
          <TextInput
            style={{ borderWidth: 1, borderColor: C.line, borderRadius: R.md, padding: S.md, fontSize: 15, color: C.text, backgroundColor: C.card }}
            value={tagsText}
            onChangeText={setTagsText}
            placeholder="Etiketle: @ayse @mert"
            placeholderTextColor={C.faint}
            autoCapitalize="none"
          />
        </Section>

        <View style={styles.switchRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.switchTitle}>Yorumlar açık</Text>
            <Text style={styles.hint}>Kapatırsan yalnızca oy alırsın.</Text>
          </View>
          <Switch value={commentsEnabled} onValueChange={setCommentsEnabled} trackColor={{ true: C.accent }} />
        </View>

        {allowance.guest || allowance.canPost ? (
          <Button
            title={submitting ? 'Fotoğraflar yükleniyor…' : 'Paylaş'}
            icon="send"
            disabled={!ready}
            loading={submitting}
            onPress={submit}
          />
        ) : (
          <Button title="Bugünkü hakların bitti" icon="ticket-outline" disabled />
        )}
        {!ready ? (
          <Text style={[styles.hint, { textAlign: 'center' }]}>
            {filled.length < minPhotos ? `En az ${minPhotos} fotoğraf ekle.` : 'Bir soru yaz.'}
          </Text>
        ) : null}
      </ScrollView>

      <ActionSheet
        visible={picking !== null}
        title={picking !== null ? `Seçenek ${LETTERS[picking]}` : undefined}
        onClose={() => setPicking(null)}
        actions={[
          { label: 'Fotoğraf çek', icon: 'camera-outline', onPress: () => picking !== null && pickPhoto(picking, 'camera') },
          { label: 'Galeriden seç', icon: 'images-outline', onPress: () => picking !== null && pickPhoto(picking, 'library') },
        ]}
      />
    </KeyboardAvoidingView>
  );
}

function TemplateCard({ selected, title, sub, cells, onPress }: { selected: boolean; title: string; sub: string; cells: number; onPress: () => void }) {
  return (
    <Pressable style={[styles.tpl, selected && styles.tplOn]} onPress={onPress}>
      <View style={[styles.tplPreview, cells === 4 && { flexWrap: 'wrap' }]}>
        {Array.from({ length: cells }).map((_, i) => (
          <View key={i} style={[styles.tplCell, cells === 4 ? { width: '46%', height: '46%' } : { flex: 1 }]} />
        ))}
      </View>
      <Text style={styles.tplTitle}>{title}</Text>
      <Text style={styles.tplSub}>{sub}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  body: { padding: S.md, gap: S.lg, paddingBottom: S.xl * 2 },
  row: { flexDirection: 'row', gap: S.sm },
  allowance: {
    flexDirection: 'row', alignItems: 'center', gap: S.sm, backgroundColor: C.card, padding: S.sm + 4,
    borderRadius: R.md, borderWidth: 1, borderColor: C.line,
  },
  allowanceEmpty: { backgroundColor: C.accentSoft, borderColor: C.accent },
  allowanceText: { flex: 1, color: C.text, fontSize: 13, fontWeight: '600' },
  allowanceLink: { color: C.accent, fontWeight: '800', fontSize: 13 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: S.sm },
  tpl: { flex: 1, backgroundColor: C.card, borderRadius: R.md, padding: S.sm, borderWidth: 2, borderColor: C.line, alignItems: 'center', gap: 4 },
  tplOn: { borderColor: C.dark },
  tplPreview: { width: 64, height: 64, flexDirection: 'row', gap: 4 },
  tplCell: { backgroundColor: C.fill, borderRadius: 4, borderWidth: 1, borderColor: C.line },
  tplTitle: { fontWeight: '800', color: C.text },
  tplSub: { fontSize: 12, color: C.sub },
  slots: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: S.md },
  slot: { gap: 6 },
  slotImage: { aspectRatio: 3 / 4, borderRadius: R.md, overflow: 'hidden', backgroundColor: C.card, borderWidth: 1, borderColor: C.line, borderStyle: 'dashed' },
  slotEmpty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 4 },
  slotText: { color: C.sub, fontSize: 12 },
  slotLetter: { position: 'absolute', left: 8, top: 8, width: 24, height: 24, borderRadius: 12, backgroundColor: C.dark, alignItems: 'center', justifyContent: 'center' },
  slotLetterText: { color: '#fff', fontWeight: '800', fontSize: 12 },
  slotRemove: { position: 'absolute', right: 8, top: 8, width: 26, height: 26, borderRadius: 13, backgroundColor: C.overlay, alignItems: 'center', justifyContent: 'center' },
  labelInput: { backgroundColor: C.card, borderRadius: R.sm, borderWidth: 1, borderColor: C.line, paddingHorizontal: 10, paddingVertical: 8, fontSize: 14, color: C.text },
  blurRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  blurText: { fontSize: 13, color: C.text },
  input: {
    backgroundColor: C.card, borderWidth: 1, borderColor: C.line, borderRadius: R.md,
    paddingHorizontal: S.md, paddingVertical: 12, fontSize: 16, color: C.text, textAlignVertical: 'top',
  },
  counter: { color: C.faint, fontSize: 12 },
  hint: { fontSize: 12, color: C.sub, lineHeight: 17 },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: S.md, backgroundColor: C.card, padding: S.md, borderRadius: R.md, borderWidth: 1, borderColor: C.line },
  switchTitle: { fontWeight: '700', color: C.text, fontSize: 15 },
});

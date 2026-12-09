import Ionicons from '@expo/vector-icons/Ionicons';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { PanResponder, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { StoryCanvas } from '@/components/story-canvas';
import { Button } from '@/components/ui';
import { C, R, S } from '@/constants/theme';
import { canSeeResults, useStore } from '@/data/store';
import type { StoryFilter, StoryOverlay, StoryStroke } from '@/data/types';
import { showAlert } from '@/lib/alert';
import { totalVotes, uid } from '@/lib/util';

type MeasurableView = { measureInWindow: (cb: (x: number, y: number, w: number, h: number) => void) => void };
type Tool = 'none' | 'photo' | 'polls' | 'draw' | 'text' | 'emoji' | 'filter';
const FILTERS: { key: StoryFilter; label: string }[] = [
  { key: 'none', label: 'Normal' },
  { key: 'warm', label: 'Sıcak' },
  { key: 'cool', label: 'Soğuk' },
  { key: 'mono', label: 'Mono' },
];
const EMOJIS = ['😍', '🔥', '👀', '💯', '😂', '🤔', '👏', '✨', '👗', '👟', '🎉', '❤️'];
const COLORS = ['#FFFFFF', '#0F0F10', '#E8336D', '#F4A259', '#5C946E', '#3B5BA5'];

/** Hikâye oluşturma: kendi fotoğrafın ya da önceki anketin; yazı, emoji ve çizim ile. */
export default function StoryCreate() {
  const store = useStore();
  const { state } = store;
  const { width } = useWindowDimensions();
  const W = Math.min(width - 64, 280);
  const H = Math.round((W * 16) / 9);

  const [mediaUri, setMediaUri] = useState<string | undefined>();
  const [pollId, setPollId] = useState<string | undefined>();
  const [overlays, setOverlays] = useState<StoryOverlay[]>([]);
  const [strokes, setStrokes] = useState<StoryStroke[]>([]);
  const [live, setLive] = useState<StoryStroke | null>(null);
  const [tool, setTool] = useState<Tool>('none');
  const [color, setColor] = useState(COLORS[2]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [filter, setFilter] = useState<StoryFilter>('none');
  // Çizim ya da yazı sürüklenirken sayfa kaydırılmasın
  const [locked, setLocked] = useState(false);

  const liveRef = useRef<StoryStroke | null>(null);
  const colorRef = useRef(color);
  colorRef.current = color;
  const origin = useRef({ x: 0, y: 0 });
  const canvasRef = useRef<unknown>(null);

  // Önceki anketler: kendi anketlerin ve oy verdiklerin (sonuçları görebildiklerin)
  const myPolls = state.posts.filter((p) => canSeeResults(p)).slice(0, 30);
  const poll = pollId ? state.posts.find((p) => p.id === pollId) ?? null : null;
  const ready = !!mediaUri || !!pollId;

  const measure = () => {
    (canvasRef.current as MeasurableView | null)?.measureInWindow((x, y) => {
      origin.current = { x, y };
    });
  };
  const toPoint = (pageX: number, pageY: number) => ({
    x: Math.min(1, Math.max(0, (pageX - origin.current.x) / W)),
    y: Math.min(1, Math.max(0, (pageY - origin.current.y) / H)),
  });

  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (e) => {
          measure();
          const p = toPoint(e.nativeEvent.pageX, e.nativeEvent.pageY);
          liveRef.current = { color: colorRef.current, width: 4, points: [p] };
          setLive(liveRef.current);
          setLocked(true);
        },
        onPanResponderMove: (e) => {
          if (!liveRef.current) return;
          const p = toPoint(e.nativeEvent.pageX, e.nativeEvent.pageY);
          liveRef.current = { ...liveRef.current, points: [...liveRef.current.points, p] };
          setLive(liveRef.current);
        },
        onPanResponderRelease: () => {
          const done = liveRef.current;
          liveRef.current = null;
          setLive(null);
          setLocked(false);
          if (done) setStrokes((s) => [...s, done]);
        },
        onPanResponderTerminate: () => {
          liveRef.current = null;
          setLive(null);
          setLocked(false);
        },
      }),
    // Ölçüler değişince dokunma işleyicisi yeniden kurulur
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [W, H],
  );

  const pickPhoto = async () => {
    const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], allowsEditing: true, aspect: [9, 16], quality: 0.8, exif: false };
    const res = await ImagePicker.launchImageLibraryAsync(opts);
    if (res.canceled) return;
    setMediaUri(res.assets[0].uri);
    setPollId(undefined);
  };

  const addText = () => {
    const t = text.trim();
    if (!t) return;
    setOverlays((o) => [...o, { id: uid(), text: t, x: 0.12 + Math.random() * 0.45, y: 0.18 + Math.random() * 0.55, size: 26 }]);
    setText('');
  };

  const addEmoji = (e: string) =>
    setOverlays((o) => [...o, { id: uid(), text: e, x: 0.1 + Math.random() * 0.6, y: 0.15 + Math.random() * 0.6, size: 42 }]);

  const undoStroke = () => setStrokes((s) => s.slice(0, -1));
  const clearAll = () => {
    setOverlays([]);
    setStrokes([]);
  };

  const publish = async () => {
    setBusy(true);
    const err = await store.addStory({ mediaUri, postId: pollId, overlays, strokes, filter });
    setBusy(false);
    if (err) return showAlert('Olmadı', err);
    router.back();
  };

  const tools: { key: Tool; icon: React.ComponentProps<typeof Ionicons>['name']; label: string; onPress: () => void }[] = [
    { key: 'photo', icon: 'image-outline', label: 'Fotoğraf', onPress: pickPhoto },
    { key: 'polls', icon: 'stats-chart-outline', label: 'Anket', onPress: () => setTool(tool === 'polls' ? 'none' : 'polls') },
    { key: 'filter', icon: 'color-filter-outline', label: 'Filtre', onPress: () => setTool(tool === 'filter' ? 'none' : 'filter') },
    { key: 'draw', icon: 'brush-outline', label: 'Çiz', onPress: () => setTool(tool === 'draw' ? 'none' : 'draw') },
    { key: 'text', icon: 'text-outline', label: 'Yazı', onPress: () => setTool(tool === 'text' ? 'none' : 'text') },
    { key: 'emoji', icon: 'happy-outline', label: 'Emoji', onPress: () => setTool(tool === 'emoji' ? 'none' : 'emoji') },
  ];

  return (
    <SafeAreaView style={styles.root} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled" scrollEnabled={tool !== 'draw' && !locked}>
        <View
          ref={(r) => { canvasRef.current = r; }}
          onLayout={measure}
          style={{ width: W, height: H, alignSelf: 'center' }}
          {...(tool === 'draw' ? pan.panHandlers : {})}>
          <StoryCanvas
            width={W}
            height={H}
            mediaUri={mediaUri}
            poll={poll}
            showResults={!!poll && canSeeResults(poll)}
            filter={filter}
            overlays={overlays}
            strokes={strokes}
            live={live}
          />
          {overlays.map((o) => (
            <DragOverlay
              key={o.id}
              o={o}
              W={W}
              H={H}
              selected={selected === o.id}
              onSelect={() => setSelected(o.id)}
              onLock={setLocked}
              onMove={(x, y) => setOverlays((list) => list.map((i) => (i.id === o.id ? { ...i, x, y } : i)))}
            />
          ))}
        </View>

        <View style={styles.tools}>
          {tools.map((t) => (
            <Pressable key={t.key} onPress={t.onPress} style={[styles.tool, tool === t.key && styles.toolOn]} accessibilityRole="button">
              <Ionicons name={t.icon} size={20} color={tool === t.key ? '#fff' : C.text} />
              <Text style={[styles.toolText, tool === t.key && { color: '#fff' }]}>{t.label}</Text>
            </Pressable>
          ))}
        </View>

        {selected ? (
          <Button
            title="Seçili yazıyı sil"
            variant="ghost"
            icon="trash-outline"
            onPress={() => {
              setOverlays((list) => list.filter((i) => i.id !== selected));
              setSelected(null);
            }}
          />
        ) : null}

        {tool === 'filter' ? (
          <View style={styles.panel}>
            <View style={styles.row}>
              {FILTERS.map((f) => (
                <Pressable
                  key={f.key}
                  onPress={() => setFilter(f.key)}
                  style={[styles.pollRow, { paddingHorizontal: 14 }, filter === f.key && styles.pollRowOn]}>
                  <Text style={styles.pollRowText}>{f.label}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}

        {tool === 'polls' ? (
          <View style={styles.panel}>
            <Text style={styles.panelTitle}>Önceki anketlerinden birini seç</Text>
            {myPolls.length ? (
              myPolls.map((p) => (
                <Pressable
                  key={p.id}
                  onPress={() => {
                    setPollId(p.id);
                    setMediaUri(undefined);
                  }}
                  style={[styles.pollRow, pollId === p.id && styles.pollRowOn]}>
                  <Text style={styles.pollRowText} numberOfLines={1}>{p.question}</Text>
                <Text style={styles.muted}>{p.status === 'active' ? 'Canlı sonuç' : 'Sonuçlandı'} · {totalVotes(p)} oy</Text>
                </Pressable>
              ))
            ) : (
              <Text style={styles.muted}>Henüz sonucunu görebildiğin bir anket yok.</Text>
            )}
          </View>
        ) : null}

        {tool === 'draw' ? (
          <View style={styles.panel}>
            <View style={styles.row}>
              {COLORS.map((c) => (
                <Pressable key={c} onPress={() => setColor(c)} style={[styles.swatch, { backgroundColor: c }, color === c && styles.swatchOn]} />
              ))}
            </View>
            <View style={styles.row}>
              <Button title="Geri al" variant="ghost" icon="arrow-undo-outline" onPress={undoStroke} />
              <Button title="Temizle" variant="ghost" icon="trash-outline" onPress={clearAll} />
            </View>
            <Text style={styles.muted}>Tuvalin üstünde parmağınla çiz.</Text>
          </View>
        ) : null}

        {tool === 'text' ? (
          <View style={styles.panel}>
            <View style={styles.row}>
              <TextInput
                style={styles.input}
                value={text}
                onChangeText={setText}
                placeholder="Bir yazı yaz"
                placeholderTextColor={C.faint}
                maxLength={60}
              />
              <Button title="Ekle" onPress={addText} disabled={!text.trim()} />
            </View>
          </View>
        ) : null}

        {tool === 'emoji' ? (
          <View style={styles.panel}>
            <View style={styles.emojiGrid}>
              {EMOJIS.map((e) => (
                <Pressable key={e} onPress={() => addEmoji(e)} style={styles.emoji}>
                  <Text style={{ fontSize: 26 }}>{e}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}

        <Button title={busy ? 'Paylaşılıyor…' : 'Hikâyeyi paylaş (+10 puan)'} icon="send" disabled={!ready || busy} loading={busy} onPress={publish} />
        {!ready ? <Text style={[styles.muted, { textAlign: 'center' }]}>Önce bir fotoğraf ya da anket seç.</Text> : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.screen },
  body: { padding: S.md, gap: S.md, paddingBottom: S.xl },
  tools: { flexDirection: 'row', justifyContent: 'space-between', gap: 6 },
  tool: {
    flex: 1, alignItems: 'center', gap: 4, paddingVertical: 10, borderRadius: R.md, borderWidth: 1, borderColor: C.line, backgroundColor: C.card,
  },
  toolOn: { backgroundColor: C.text, borderColor: C.text },
  toolText: { fontSize: 11, fontWeight: '700', color: C.text },
  panel: { gap: S.sm, padding: S.md, borderRadius: R.lg, borderWidth: 1, borderColor: C.line, backgroundColor: C.card },
  panelTitle: { fontSize: 14, fontWeight: '800', color: C.text },
  pollRow: { padding: 12, borderRadius: R.md, backgroundColor: C.fill },
  pollRowOn: { backgroundColor: C.accentSoft, borderWidth: 1, borderColor: C.accent },
  pollRowText: { fontSize: 14, fontWeight: '700', color: C.text },
  row: { flexDirection: 'row', gap: S.sm, alignItems: 'center', flexWrap: 'wrap' },
  swatch: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, borderColor: C.line },
  swatchOn: { borderWidth: 3, borderColor: C.text },
  input: {
    flex: 1, borderWidth: 1, borderColor: C.line, borderRadius: R.md, paddingHorizontal: S.md, paddingVertical: 10, fontSize: 15, color: C.text,
  },
  emojiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: S.sm },
  emoji: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: R.md, backgroundColor: C.fill },
  muted: { fontSize: 12, color: C.sub },
});

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** Tuvaldeki yazı/emoji: parmakla sürüklenir, dokununca seçilir. */
function DragOverlay({
  o, W, H, selected, onSelect, onMove, onLock,
}: {
  o: StoryOverlay;
  W: number;
  H: number;
  selected: boolean;
  onSelect: () => void;
  onMove: (x: number, y: number) => void;
  onLock: (on: boolean) => void;
}) {
  const latest = useRef(o);
  latest.current = o;
  const origin = useRef({ x: o.x, y: o.y });
  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onPanResponderGrant: () => {
          origin.current = { x: latest.current.x, y: latest.current.y };
          onSelect();
          onLock(true);
        },
        onPanResponderMove: (_, g) => onMove(clamp01(origin.current.x + g.dx / W), clamp01(origin.current.y + g.dy / H)),
        onPanResponderRelease: () => onLock(false),
        onPanResponderTerminate: () => onLock(false),
      }),
    // Ölçüler değişince yeniden kurulur; geri çağrılar kararlı setState'leri kullanır
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [W, H],
  );
  const boxW = Math.max(44, o.text.length * o.size * 0.62);
  const boxH = o.size * 1.5;
  return (
    <View
      {...pan.panHandlers}
      style={{
        position: 'absolute',
        left: o.x * W - 4,
        top: o.y * H - 4,
        width: boxW + 8,
        height: boxH + 8,
        borderRadius: 8,
        borderWidth: selected ? 1.5 : 0,
        borderColor: '#FFFFFF',
        borderStyle: 'dashed',
      }}
    />
  );
}

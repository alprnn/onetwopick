import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { C, R, S } from '@/constants/theme';
import type { Post, StoryFilter, StoryOverlay, StoryStroke } from '@/data/types';

interface Props {
  width: number;
  height: number;
  mediaUri?: string;
  /** Anket hikâyesi: önceki bir anketin kartı gösterilir */
  poll?: Post | null;
  /** Sonuçlar görülebiliyorsa yüzdeler gösterilir */
  showResults?: boolean;
  /** Görsel filtre (renk tonu) */
  filter?: StoryFilter;
  overlays: StoryOverlay[];
  strokes: StoryStroke[];
  /** Çizilmekte olan yol (önizleme) */
  live?: StoryStroke | null;
}

/** Hikâye tuvali: fotoğraf ya da anket + yazılar + çizim. Oluşturma ve izleme ekranlarında ortak. */
export function StoryCanvas({ width, height, mediaUri, poll, showResults, filter, overlays, strokes, live }: Props) {
  const d = (pts: { x: number; y: number }[]) => {
    if (pts.length === 1) return `M${pts[0].x * width},${pts[0].y * height} L${pts[0].x * width + 0.1},${pts[0].y * height}`;
    return pts.map((p, i) => `${i ? 'L' : 'M'}${p.x * width},${p.y * height}`).join(' ');
  };

  return (
    <View style={[styles.canvas, { width, height }]}>
      {mediaUri ? (
        <Image source={{ uri: mediaUri }} style={StyleSheet.absoluteFill} contentFit="cover" />
      ) : (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: poll ? '#FCE7F0' : '#F4F4F5' }]} />
      )}

      {filter && filter !== 'none' ? <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: TINT[filter] }]} /> : null}

      {poll ? <PollCard post={poll} showResults={!!showResults} /> : null}

      <Svg style={StyleSheet.absoluteFill} width={width} height={height} pointerEvents="none">
        {strokes.map((s, i) => (
          <Path key={i} d={d(s.points)} stroke={s.color} strokeWidth={s.width} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        ))}
        {live ? (
          <Path d={d(live.points)} stroke={live.color} strokeWidth={live.width} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        ) : null}
      </Svg>

      {overlays.map((o) => (
        <Text
          key={o.id}
          style={{
            position: 'absolute',
            left: o.x * width,
            top: o.y * height,
            fontSize: o.size,
            fontWeight: '800',
            color: '#FFFFFF',
            textShadowColor: 'rgba(0,0,0,0.45)',
            textShadowRadius: 6,
          }}>
          {o.text}
        </Text>
      ))}
    </View>
  );
}

const TINT: Record<Exclude<StoryFilter, 'none'>, string> = {
  warm: 'rgba(255,160,60,0.22)',
  cool: 'rgba(60,120,255,0.20)',
  mono: 'rgba(120,120,120,0.45)',
};

function PollCard({ post, showResults }: { post: Post; showResults: boolean }) {
  const total = post.options.reduce((n, o) => n + o.votes, 0);
  const top = Math.max(0, ...post.options.map((o) => o.votes));
  return (
    <View style={styles.poll}>
      <Text style={styles.pollQ}>{post.question}</Text>
      {post.options.map((o) => {
        const pct = total ? Math.round((o.votes / total) * 100) : 0;
        const winner = showResults && total > 0 && o.votes === top;
        return (
          <View key={o.id} style={[styles.pollOpt, winner && styles.pollWin]}>
            {showResults ? <View style={[styles.pollBar, { width: `${pct}%` }]} /> : null}
            <View style={styles.pollRow}>
              <Text style={styles.pollOptText} numberOfLines={1}>{o.label || o.emoji || 'Seçenek'}</Text>
              {showResults ? <Text style={styles.pollPct}>%{pct}</Text> : null}
            </View>
          </View>
        );
      })}
      {showResults ? <Text style={styles.pollTotal}>{total} oy</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  canvas: { borderRadius: R.lg, overflow: 'hidden', backgroundColor: C.fill },
  poll: {
    position: 'absolute', left: S.md, right: S.md, top: '24%', backgroundColor: '#FFFFFF', borderRadius: R.lg, padding: S.md, gap: S.sm,
  },
  pollQ: { fontSize: 16, fontWeight: '800', color: C.text, textAlign: 'center', marginBottom: 4 },
  pollOpt: { backgroundColor: C.fill, borderRadius: R.md, paddingVertical: 10, paddingHorizontal: 12, overflow: 'hidden' },
  pollWin: { borderWidth: 1.5, borderColor: C.accent },
  pollBar: { position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: C.accentSoft },
  pollRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  pollOptText: { flex: 1, fontSize: 14, fontWeight: '700', color: C.text },
  pollPct: { fontSize: 13, fontWeight: '800', color: C.accent },
  pollTotal: { fontSize: 12, color: C.sub, textAlign: 'center' },
});

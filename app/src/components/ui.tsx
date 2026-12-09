import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useState, type ReactNode } from 'react';
import {
  ActivityIndicator, Pressable, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle,
} from 'react-native';

import { C, R, S } from '@/constants/theme';
import type { Option, User } from '@/data/types';
import { isLight } from '@/lib/util';

export function VerifiedBadge({ size = 14 }: { size?: number }) {
  return <Ionicons name="checkmark-circle" size={size} color={C.blue} accessibilityLabel="Doğrulanmış hesap" />;
}

export function Avatar({ user, size = 36 }: { user?: User | null; size?: number }) {
  const style = { width: size, height: size, borderRadius: size / 2 };
  if (user?.avatarUri) return <Image source={{ uri: user.avatarUri }} style={style} contentFit="cover" />;
  return (
    <View style={[style, { backgroundColor: user?.avatarColor ?? C.faint, alignItems: 'center', justifyContent: 'center' }]}>
      <Text style={{ color: '#fff', fontWeight: '700', fontSize: size * 0.42 }}>
        {(user?.username ?? '?').charAt(0).toLocaleUpperCase('tr-TR')}
      </Text>
    </View>
  );
}

export function UserName({ user, style, size = 15 }: { user?: User | null; style?: StyleProp<TextStyle>; size?: number }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, flexShrink: 1 }}>
      <Text style={[{ fontWeight: '700', color: C.text, fontSize: size }, style]} numberOfLines={1}>
        {user?.username ?? 'kullanıcı'}
      </Text>
      {user?.verified ? <VerifiedBadge size={size} /> : null}
      {user?.brand ? (
        <View style={[styles.stylist, { backgroundColor: C.line }]}>
          <Text style={[styles.stylistText, { color: C.text }]}>Marka</Text>
        </View>
      ) : null}
      {user?.stylist ? (
        <View style={styles.stylist}>
          <Text style={styles.stylistText}>Stilist</Text>
        </View>
      ) : null}
    </View>
  );
}

export function Chip({
  label, selected, onPress, icon, disabled,
}: { label: string; selected?: boolean; onPress?: () => void; icon?: keyof typeof Ionicons.glyphMap; disabled?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={[styles.chip, selected && styles.chipOn, disabled && { opacity: 0.4 }]}
      accessibilityRole="button"
      accessibilityState={{ selected, disabled }}>
      {icon ? <Ionicons name={icon} size={14} color={selected ? '#fff' : C.text} /> : null}
      <Text style={[styles.chipText, selected && { color: '#fff' }]}>{label}</Text>
    </Pressable>
  );
}

export function Button({
  title, onPress, variant = 'primary', icon, disabled, loading, style,
}: {
  title: string; onPress?: () => void; variant?: 'primary' | 'secondary' | 'ghost' | 'dark';
  icon?: keyof typeof Ionicons.glyphMap; disabled?: boolean; loading?: boolean; style?: StyleProp<ViewStyle>;
}) {
  // Minimal: ana buton siyah; ikincil gri dolgu; ghost ince çerçeve
  const bg = { primary: C.dark, secondary: C.fill, ghost: 'transparent', dark: C.dark }[variant];
  const fg = { primary: '#fff', secondary: C.text, ghost: C.text, dark: '#fff' }[variant];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.btn, { backgroundColor: bg }, variant === 'ghost' && styles.btnGhost,
        (disabled || loading) && { opacity: 0.45 }, pressed && { opacity: 0.8 }, style,
      ]}
      accessibilityRole="button">
      {loading ? <ActivityIndicator color={fg} /> : icon ? <Ionicons name={icon} size={18} color={fg} /> : null}
      <Text style={[styles.btnText, { color: fg }]}>{title}</Text>
    </Pressable>
  );
}

export function Section({ title, children, right }: { title: string; children: ReactNode; right?: ReactNode }) {
  return (
    <View style={{ gap: S.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {right}
      </View>
      {children}
    </View>
  );
}

/** Seçenek görseli: kullanıcı fotoğrafı veya örnek paylaşımlar için renkli yer tutucu. */
export function OptionImage({ option, style, compact }: { option: Option; style?: StyleProp<ViewStyle>; compact?: boolean }) {
  const [h, setH] = useState(0);
  if (option.uri) {
    return (
      <View style={[{ overflow: 'hidden', backgroundColor: C.line }, style]} onLayout={(e) => setH(e.nativeEvent.layout.height)}>
        <Image source={{ uri: option.uri }} style={StyleSheet.absoluteFill} contentFit="cover" />
        {option.blurTop && h > 0 ? (
          <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: h * 0.36, overflow: 'hidden' }}>
            <Image source={{ uri: option.uri }} style={{ width: '100%', height: h }} contentFit="cover" blurRadius={40} />
          </View>
        ) : null}
      </View>
    );
  }
  return <Placeholder color={option.color ?? C.line} emoji={option.emoji ?? '👗'} style={style} compact={compact} />;
}

/** Örnek paylaşım görseli: renk geçişi + yumuşak halka içinde büyük ikon. */
function Placeholder({ color, emoji, style, compact }: { color: string; emoji: string; style?: StyleProp<ViewStyle>; compact?: boolean }) {
  const [size, setSize] = useState(0);
  const light = isLight(color);
  const ring = Math.max(40, Math.min(size * 0.62, 180));
  return (
    <View
      style={[{ overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }, style]}
      onLayout={(e) => setSize(Math.min(e.nativeEvent.layout.width, e.nativeEvent.layout.height))}>
      <LinearGradient
        colors={[shade(color, light ? 0.06 : 0.22), color, shade(color, light ? -0.12 : -0.28)]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      {size > 0 ? (
        <View
          style={{
            width: ring, height: ring, borderRadius: ring / 2, alignItems: 'center', justifyContent: 'center',
            backgroundColor: light ? 'rgba(27,23,32,0.06)' : 'rgba(255,255,255,0.14)',
          }}>
          <Text style={{ fontSize: ring * (compact ? 0.5 : 0.55) }}>{emoji}</Text>
        </View>
      ) : null}
    </View>
  );
}

/** Rengi açar (amount > 0) veya koyulaştırır (amount < 0). */
function shade(hex: string, amount: number) {
  const c = hex.replace('#', '');
  const ch = [0, 2, 4].map((i) => parseInt(c.slice(i, i + 2), 16));
  const out = ch.map((v) => Math.round(amount >= 0 ? v + (255 - v) * amount : v * (1 + amount)));
  return `#${out.map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0')).join('')}`;
}

export function ResultBar({
  label, percent, votes, winner, mine,
}: { label: string; percent: number; votes: number; winner?: boolean; mine?: boolean }) {
  return (
    <View style={styles.resultRow}>
      <View style={[styles.resultFill, { width: `${percent}%`, backgroundColor: winner ? C.dark : '#E4E4E7' }]} />
      <View style={styles.resultContent}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 }}>
          {winner ? <Ionicons name="trophy" size={14} color={percent > 45 ? '#fff' : C.accent} /> : null}
          <Text style={[styles.resultLabel, winner && percent > 45 && { color: '#fff' }]} numberOfLines={1}>
            {label}
          </Text>
          {mine ? <Ionicons name="checkmark-circle" size={14} color={winner && percent > 45 ? '#fff' : C.accent} /> : null}
        </View>
        <Text style={[styles.resultPct, winner && percent > 85 && { color: '#fff' }]}>
          %{percent} <Text style={styles.resultVotes}>· {votes}</Text>
        </Text>
      </View>
    </View>
  );
}

export function EmptyState({ icon, title, text, action }: { icon: keyof typeof Ionicons.glyphMap; title: string; text?: string; action?: ReactNode }) {
  return (
    <View style={{ alignItems: 'center', padding: S.xl, gap: S.sm }}>
      <Ionicons name={icon} size={44} color={C.faint} />
      <Text style={{ fontSize: 17, fontWeight: '700', color: C.text, textAlign: 'center' }}>{title}</Text>
      {text ? <Text style={{ color: C.sub, textAlign: 'center', lineHeight: 20 }}>{text}</Text> : null}
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  stylist: { backgroundColor: C.accentSoft, borderRadius: R.pill, paddingHorizontal: 6, paddingVertical: 1 },
  stylistText: { color: C.accent, fontSize: 10, fontWeight: '700' },
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 14, paddingVertical: 8,
    borderRadius: R.pill, backgroundColor: C.screen, borderWidth: 1, borderColor: C.line,
  },
  chipOn: { backgroundColor: C.dark, borderColor: C.dark },
  chipText: { fontSize: 14, color: C.text, fontWeight: '600' },
  btn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    minHeight: 50, paddingHorizontal: 20, borderRadius: R.md,
  },
  btnGhost: { borderWidth: 1, borderColor: C.line },
  btnText: { fontSize: 16, fontWeight: '700' },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: C.text, letterSpacing: -0.2 },
  resultRow: { height: 44, borderRadius: R.sm, backgroundColor: C.fill, overflow: 'hidden', justifyContent: 'center' },
  resultFill: { position: 'absolute', left: 0, top: 0, bottom: 0 },
  resultContent: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, gap: 8 },
  resultLabel: { fontWeight: '600', color: C.text, flexShrink: 1 },
  resultPct: { fontWeight: '800', color: C.text },
  resultVotes: { fontWeight: '400', color: C.sub },
});

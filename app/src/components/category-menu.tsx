import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useState } from 'react';
import { Animated, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CATEGORIES, CATEGORY_GROUPS, EVENTS, type CategoryGroup } from '@/constants/options';
import { C, R, S, shadow } from '@/constants/theme';
import type { Category, EventTag } from '@/data/types';

export type MenuFilter = { kind: 'category'; key: Category } | { kind: 'event'; key: EventTag } | null;

/** Hamburger menü: tüm kategoriler gruplu (açılır/kapanır) + etkinlikler. Soldan kayarak açılır. */
export function CategoryMenu({
  visible, onClose, value, onSelect, counts,
}: {
  visible: boolean;
  onClose: () => void;
  value: MenuFilter;
  onSelect: (f: MenuFilter) => void;
  /** Kategori başına paylaşım sayısı (varsa gösterilir) */
  counts?: Partial<Record<Category, number>>;
}) {
  const insets = useSafeAreaInsets();
  const [slide] = useState(() => new Animated.Value(0));
  const [open, setOpen] = useState<CategoryGroup[]>(() =>
    value?.kind === 'category' ? [CATEGORIES.find((c) => c.key === value.key)!.group] : [],
  );

  useEffect(() => {
    if (visible) Animated.timing(slide, { toValue: 1, duration: 220, useNativeDriver: true }).start();
    else slide.setValue(0);
  }, [visible, slide]);

  const pick = (f: MenuFilter) => {
    onSelect(f);
    onClose();
  };
  const toggle = (g: CategoryGroup) => setOpen((xs) => (xs.includes(g) ? xs.filter((x) => x !== g) : [...xs, g]));

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Menüyü kapat" />
      <Animated.View
        style={[
          styles.panel,
          { paddingTop: insets.top + S.sm },
          { transform: [{ translateX: slide.interpolate({ inputRange: [0, 1], outputRange: [-340, 0] }) }] },
        ]}>
        <View style={styles.head}>
          <Text style={styles.title}>Kategoriler</Text>
          <Pressable onPress={onClose} hitSlop={10} accessibilityLabel="Kapat">
            <Ionicons name="close" size={26} color={C.text} />
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + S.xl }}>
          <Row icon="apps" label="Tümü" selected={!value} onPress={() => pick(null)} />

          {CATEGORY_GROUPS.map((g) => {
            const items = CATEGORIES.filter((c) => c.group === g.key);
            const isOpen = open.includes(g.key);
            return (
              <View key={g.key}>
                <Pressable style={styles.group} onPress={() => toggle(g.key)} accessibilityState={{ expanded: isOpen }}>
                  <Ionicons name={g.icon as keyof typeof Ionicons.glyphMap} size={20} color={C.text} />
                  <Text style={styles.groupText}>{g.label}</Text>
                  <Ionicons name={isOpen ? 'chevron-up' : 'chevron-down'} size={18} color={C.sub} />
                </Pressable>
                {isOpen
                  ? items.map((c) => (
                      <Row
                        key={c.key}
                        label={c.label}
                        count={counts?.[c.key]}
                        selected={value?.kind === 'category' && value.key === c.key}
                        onPress={() => pick({ kind: 'category', key: c.key })}
                        indent
                      />
                    ))
                  : null}
              </View>
            );
          })}

          <Text style={styles.section}>Etkinlikler</Text>
          {EVENTS.map((e) => (
            <Row
              key={e.key}
              icon="pricetag-outline"
              label={`#${e.label}`}
              selected={value?.kind === 'event' && value.key === e.key}
              onPress={() => pick({ kind: 'event', key: e.key })}
            />
          ))}
        </ScrollView>
      </Animated.View>
    </Modal>
  );
}

function Row({
  icon, label, count, selected, onPress, indent,
}: { icon?: keyof typeof Ionicons.glyphMap; label: string; count?: number; selected?: boolean; onPress: () => void; indent?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.row, indent && { paddingLeft: S.xl + S.sm }, selected && styles.rowOn, pressed && { opacity: 0.7 }]}>
      {icon ? <Ionicons name={icon} size={18} color={selected ? C.accent : C.sub} /> : null}
      <Text style={[styles.rowText, selected && { color: C.accent, fontWeight: '800' }]}>{label}</Text>
      {count ? <Text style={styles.count}>{count}</Text> : null}
      {selected ? <Ionicons name="checkmark" size={18} color={C.accent} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(20,16,24,0.45)' },
  panel: {
    position: 'absolute', left: 0, top: 0, bottom: 0, width: '82%', maxWidth: 340,
    backgroundColor: C.card, borderTopRightRadius: R.lg, borderBottomRightRadius: R.lg, ...shadow.lg,
  },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: S.md, paddingBottom: S.sm },
  title: { fontSize: 24, fontWeight: '900', color: C.text, letterSpacing: -0.5 },
  group: { flexDirection: 'row', alignItems: 'center', gap: S.sm + 4, paddingHorizontal: S.md, paddingVertical: 14 },
  groupText: { flex: 1, fontWeight: '800', color: C.text, fontSize: 16 },
  section: { fontSize: 12, fontWeight: '800', color: C.sub, textTransform: 'uppercase', letterSpacing: 0.6, paddingHorizontal: S.md, paddingTop: S.lg, paddingBottom: S.xs },
  row: { flexDirection: 'row', alignItems: 'center', gap: S.sm + 4, paddingHorizontal: S.md, paddingVertical: 11 },
  rowOn: { backgroundColor: C.accentSoft },
  rowText: { flex: 1, color: C.text, fontSize: 15 },
  count: { color: C.faint, fontSize: 13, fontVariant: ['tabular-nums'] },
});

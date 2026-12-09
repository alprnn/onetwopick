import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Chip } from '@/components/ui';
import { CATEGORIES, CATEGORY_GROUPS, type CategoryGroup } from '@/constants/options';
import { C, R, S } from '@/constants/theme';
import type { Category, FeedPref, PostStyle } from '@/data/types';

/** Kime göre: 'kadin' → Kadın grubu, 'erkek' → Erkek grubu, 'hepsi' / 'unisex' → ikisi de. */
export function groupsFor(audience?: FeedPref | PostStyle) {
  return CATEGORY_GROUPS.filter((g) => !g.audience || !audience || audience === 'hepsi' || audience === 'unisex' || g.audience === audience);
}

/**
 * Kategori seçici: üstte tüm gruplar sekme olarak (hepsi görünür), altında seçili
 * grubun kategorileri. Her sekmede o gruptan kaç kategori seçildiği görünür.
 */
export function CategoryPicker({
  selected, onToggle, audience,
}: { selected: Category[]; onToggle: (c: Category) => void; audience?: FeedPref | PostStyle }) {
  const groups = groupsFor(audience);
  const [active, setActive] = useState<CategoryGroup>(() => {
    const withSel = groups.find((g) => CATEGORIES.some((c) => c.group === g.key && selected.includes(c.key)));
    return withSel?.key ?? groups[0].key;
  });
  const current = groups.some((g) => g.key === active) ? active : groups[0].key;
  const items = CATEGORIES.filter((c) => c.group === current);

  return (
    <View style={{ gap: S.sm + 4 }}>
      <View style={styles.tabs}>
        {groups.map((g) => {
          const on = g.key === current;
          const count = CATEGORIES.filter((c) => c.group === g.key && selected.includes(c.key)).length;
          return (
            <Pressable
              key={g.key}
              style={[styles.tab, on && styles.tabOn]}
              onPress={() => setActive(g.key)}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}>
              <Ionicons name={g.icon as keyof typeof Ionicons.glyphMap} size={16} color={on ? '#fff' : C.text} />
              <Text style={[styles.tabText, on && { color: '#fff' }]}>{g.label}</Text>
              {count ? (
                <View style={[styles.count, on && { backgroundColor: '#fff' }]}>
                  <Text style={[styles.countText, on && { color: C.text }]}>{count}</Text>
                </View>
              ) : null}
            </Pressable>
          );
        })}
      </View>
      <View style={styles.divider} />
      <View style={styles.wrap}>
        {items.map((c) => (
          <Chip key={c.key} label={c.label} selected={selected.includes(c.key)} onPress={() => onToggle(c.key)} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', flexWrap: 'wrap', gap: S.sm },
  divider: { height: 1, backgroundColor: C.line },
  tab: {
    flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 9,
    borderRadius: R.md, backgroundColor: C.fill,
  },
  tabOn: { backgroundColor: C.dark },
  tabText: { fontWeight: '700', color: C.text, fontSize: 14 },
  count: { minWidth: 18, height: 18, borderRadius: 9, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 },
  countText: { color: '#fff', fontWeight: '800', fontSize: 11 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: S.sm },
});

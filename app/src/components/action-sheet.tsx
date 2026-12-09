import Ionicons from '@expo/vector-icons/Ionicons';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { C, R, S } from '@/constants/theme';

export interface SheetAction {
  label: string;
  icon?: keyof typeof Ionicons.glyphMap;
  destructive?: boolean;
  onPress: () => void;
}

export function ActionSheet({
  visible, title, actions, onClose,
}: { visible: boolean; title?: string; actions: SheetAction[]; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Kapat" />
      <View style={[styles.sheet, { paddingBottom: insets.bottom + S.md }]}>
        <View style={styles.handle} />
        {title ? <Text style={styles.title}>{title}</Text> : null}
        {actions.map((a) => (
          <Pressable
            key={a.label}
            style={({ pressed }) => [styles.row, pressed && { backgroundColor: C.screen }]}
            onPress={() => {
              onClose();
              setTimeout(a.onPress, 250);
            }}>
            {a.icon ? <Ionicons name={a.icon} size={20} color={a.destructive ? C.accent : C.text} /> : null}
            <Text style={[styles.label, a.destructive && { color: C.accent }]}>{a.label}</Text>
          </Pressable>
        ))}
        <Pressable style={[styles.row, styles.cancel]} onPress={onClose}>
          <Text style={[styles.label, { fontWeight: '700', textAlign: 'center', flex: 1 }]}>Vazgeç</Text>
        </Pressable>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: C.overlay },
  sheet: {
    backgroundColor: C.card, borderTopLeftRadius: R.lg, borderTopRightRadius: R.lg,
    paddingHorizontal: S.md, paddingTop: S.sm,
  },
  handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: C.line, marginBottom: S.sm },
  title: { color: C.sub, fontSize: 13, textAlign: 'center', paddingVertical: S.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, paddingHorizontal: S.sm, borderRadius: R.sm },
  label: { fontSize: 16, color: C.text },
  cancel: { marginTop: S.xs, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.line },
});

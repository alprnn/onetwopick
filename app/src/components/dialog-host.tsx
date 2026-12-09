import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { Animated, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { C, R, S, shadow } from '@/constants/theme';
import { dialogStore, type DialogButton } from '@/lib/alert';

export function DialogHost() {
  const dialog = useSyncExternalStore(dialogStore.subscribe, dialogStore.dialog, dialogStore.dialog);
  const toast = useSyncExternalStore(dialogStore.subscribe, dialogStore.toast, dialogStore.toast);

  const cancel = dialog?.buttons.find((b) => b.style === 'cancel');
  const actions = dialog?.buttons.filter((b) => b.style !== 'cancel') ?? [];
  const close = (b?: DialogButton) => dialog && dialogStore.close(dialog.id, b);

  return (
    <>
      <Modal visible={!!dialog} transparent animationType="fade" onRequestClose={() => close(cancel)}>
        <Pressable style={styles.backdrop} onPress={() => (cancel ? close(cancel) : undefined)}>
          {dialog ? (
            <Pressable style={styles.card} onPress={() => {}} accessibilityRole="alert">
              <Text style={styles.title}>{dialog.title}</Text>
              {dialog.message ? <Text style={styles.message}>{dialog.message}</Text> : null}
              <View style={[styles.buttons, actions.length + (cancel ? 1 : 0) > 2 && { flexDirection: 'column-reverse' }]}>
                {cancel ? (
                  <Pressable style={({ pressed }) => [styles.btn, styles.btnGhost, pressed && styles.pressed]} onPress={() => close(cancel)}>
                    <Text style={[styles.btnText, { color: C.text }]}>{cancel.text ?? 'Vazgeç'}</Text>
                  </Pressable>
                ) : null}
                {actions.map((b, i) => {
                  const destructive = b.style === 'destructive';
                  const primary = i === actions.length - 1;
                  return (
                    <Pressable
                      key={`${b.text}-${i}`}
                      style={({ pressed }) => [
                        styles.btn,
                        primary ? { backgroundColor: destructive ? C.danger : C.accent } : styles.btnGhost,
                        pressed && styles.pressed,
                      ]}
                      onPress={() => close(b)}>
                      <Text style={[styles.btnText, { color: primary ? '#fff' : destructive ? C.danger : C.text }]}>{b.text ?? 'Tamam'}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </Pressable>
          ) : null}
        </Pressable>
      </Modal>
      {toast ? <Toast key={toast.id} text={toast.text} icon={toast.icon} /> : null}
    </>
  );
}

function Toast({ text, icon }: { text: string; icon?: 'success' | 'info' | 'error' }) {
  const insets = useSafeAreaInsets();
  const [anim] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.spring(anim, { toValue: 1, useNativeDriver: true, friction: 7 }).start();
  }, [anim]);
  const name = icon === 'error' ? 'alert-circle' : icon === 'info' ? 'information-circle' : 'checkmark-circle';
  const color = icon === 'error' ? C.danger : icon === 'info' ? C.blue : C.green;
  return (
    <View pointerEvents="none" style={[styles.toastWrap, { top: insets.top + S.sm }]}>
      <Animated.View
        style={[
          styles.toast,
          { opacity: anim, transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [-16, 0] }) }] },
        ]}>
        <Ionicons name={name} size={20} color={color} />
        <Text style={styles.toastText}>{text}</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(20,16,24,0.5)', alignItems: 'center', justifyContent: 'center', padding: S.lg },
  card: { width: '100%', maxWidth: 360, backgroundColor: C.card, borderRadius: R.lg, padding: S.lg, gap: S.sm, ...shadow.lg },
  title: { fontSize: 18, fontWeight: '800', color: C.text, lineHeight: 24 },
  message: { fontSize: 15, color: C.sub, lineHeight: 21 },
  buttons: { flexDirection: 'row', gap: S.sm, marginTop: S.sm },
  btn: { flex: 1, minHeight: 46, borderRadius: R.pill, alignItems: 'center', justifyContent: 'center', paddingHorizontal: S.md },
  btnGhost: { backgroundColor: C.screen },
  btnText: { fontWeight: '700', fontSize: 15 },
  pressed: { opacity: 0.75 },
  toastWrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center', paddingHorizontal: S.md, zIndex: 1000 },
  toast: {
    flexDirection: 'row', alignItems: 'center', gap: S.sm, backgroundColor: C.card, borderRadius: R.pill,
    paddingHorizontal: S.md, paddingVertical: 12, maxWidth: 440, ...shadow.lg,
  },
  toastText: { color: C.text, fontWeight: '600', fontSize: 14, flexShrink: 1 },
});

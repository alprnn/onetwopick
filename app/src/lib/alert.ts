/**
 * Uygulama içi diyalog ve kısa bildirim (toast).
 *
 * Sistem/tarayıcı pencereleri yerine uygulamanın kendi tasarımıyla gösterilir;
 * böylece iOS, Android ve web'de aynı görünür. Ekrana <DialogHost /> çizer.
 */
export interface DialogButton {
  text?: string;
  style?: 'default' | 'cancel' | 'destructive';
  onPress?: () => void;
}

export interface DialogState {
  id: number;
  title: string;
  message?: string;
  buttons: DialogButton[];
}

export interface ToastState {
  id: number;
  text: string;
  icon?: 'success' | 'info' | 'error';
}

type Listener = () => void;
const listeners = new Set<Listener>();
let dialogs: DialogState[] = [];
let toast: ToastState | null = null;
let seq = 0;
let toastTimer: ReturnType<typeof setTimeout> | undefined;

const emit = () => listeners.forEach((l) => l());

export const dialogStore = {
  subscribe(l: Listener) {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  },
  dialog: () => dialogs[0] ?? null,
  toast: () => toast,
  close(id: number, button?: DialogButton) {
    dialogs = dialogs.filter((d) => d.id !== id);
    emit();
    // Diyalog kapandıktan sonra aksiyonu çalıştır (yeni diyalog açabilir)
    if (button?.onPress) setTimeout(button.onPress, 0);
  },
};

export function showAlert(title: string, message?: string, buttons?: DialogButton[]) {
  dialogs = [...dialogs, { id: ++seq, title, message, buttons: buttons?.length ? buttons : [{ text: 'Tamam' }] }];
  emit();
}

export function showToast(text: string, icon: ToastState['icon'] = 'success') {
  toast = { id: ++seq, text, icon };
  emit();
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast = null;
    emit();
  }, 2600);
}

/** Alt menü (sekme çubuğu) görünürlüğü: akış aşağı kaydırılınca gizlenir, yukarı kaydırılınca geri gelir. */
type Listener = (hidden: boolean) => void;

let hidden = false;
const listeners = new Set<Listener>();

export const chrome = {
  get tabBarHidden() {
    return hidden;
  },
  setTabBarHidden(next: boolean) {
    if (next === hidden) return;
    hidden = next;
    listeners.forEach((l) => l(next));
  },
  subscribe(l: Listener) {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  },
};

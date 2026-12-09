import { LETTERS } from '@/constants/options';
import type { Option, Post } from '@/data/types';

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

export const randInt = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;

export const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];

export function weightedPick<T>(items: T[], weight: (t: T) => number): T {
  const total = items.reduce((s, t) => s + weight(t), 0);
  let r = Math.random() * total;
  for (const t of items) {
    r -= weight(t);
    if (r <= 0) return t;
  }
  return items[items.length - 1];
}

export const totalVotes = (p: Post) => p.options.reduce((s, o) => s + o.votes, 0);

export const pct = (o: Option, total: number) => (total === 0 ? 0 : Math.round((o.votes / total) * 100));

export const optionName = (p: Post, o: Option) => o.label || `Seçenek ${LETTERS[p.options.indexOf(o)] ?? ''}`;

export function timeLeft(endsAt: number, now: number) {
  const ms = endsAt - now;
  if (ms <= 0) return 'Bitti';
  const min = Math.ceil(ms / 60000);
  if (min < 60) return `${min} dk kaldı`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h} sa ${m} dk kaldı` : `${h} sa kaldı`;
}

export function timeAgo(t: number, now: number) {
  const s = Math.max(0, Math.floor((now - t) / 1000));
  if (s < 60) return 'şimdi';
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} dk`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} sa`;
  return `${Math.floor(h / 24)} g`;
}

/** Seçenek sırası: her kullanıcıya rastgele ama aynı kullanıcıya hep aynı (ilk seçenek avantajını önler). */
export function seededOrder<T>(items: T[], seed: string): T[] {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    const j = Math.abs(h) % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function isLight(hex: string) {
  const c = hex.replace('#', '');
  const r = parseInt(c.slice(0, 2), 16);
  const g = parseInt(c.slice(2, 4), 16);
  const b = parseInt(c.slice(4, 6), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b > 170;
}

export const today = () => new Date().toISOString().slice(0, 10);

/** Otomatik metin denetimi (demo): hakaret ve kişiyi hedef alan yorumları engeller. */
const BLOCKED = ['aptal', 'salak', 'gerizekal', 'mal ', 'şerefsiz', 'ahmak', 'çirkin', 'şişman', 'şişko', 'kilolu', 'göbek', 'iğrenç', 'rezil'];
export function moderateText(text: string): string | null {
  const t = ` ${text.toLocaleLowerCase('tr-TR')} `;
  if (BLOCKED.some((w) => t.includes(w))) {
    return 'Yorumlar seçeneği değerlendirir, kişiyi değil. Lütfen pozitif bir dil kullan.';
  }
  return null;
}

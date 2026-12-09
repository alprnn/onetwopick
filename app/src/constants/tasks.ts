import type { AppState } from '@/data/types';

/** Stil Puanı nasıl kazanılır (ayarlarda gösterilir). */
export const POINT_RULES: { label: string; points: string }[] = [
  { label: 'Oy vermek', points: '+1' },
  { label: 'Oy verdiğin seçenek kazanırsa', points: '+5' },
  { label: 'Hikâye paylaşmak (fotoğraf, anket ya da sonuç)', points: '+10' },
  { label: 'Bir ankette 100 oya ulaşmak', points: '+20' },
  { label: 'Görevleri tamamlayıp ödülünü almak', points: 'görev başına' },
];

export type Period = 'daily' | 'weekly' | 'monthly' | 'yearly';

export const PERIOD_LABEL: Record<Period, string> = {
  daily: 'Günlük',
  weekly: 'Haftalık',
  monthly: 'Aylık',
  yearly: 'Yıllık',
};

export interface Task {
  id: string;
  title: string;
  period: Period;
  target: number;
  /** Tamamlanınca verilen Stil Puanı */
  reward: number;
  /** Yıllık görevlerde verilen ödülün adı */
  prize?: string;
  /** Dönem içindeki ilerleme: oy, anket, hikâye, puanlama sayısı */
  metric: 'votes' | 'polls' | 'stories' | 'ratings';
}

export const TASKS: Task[] = [
  // Günlük
  { id: 'd_vote5', title: 'Bugün 5 oy ver', period: 'daily', target: 5, reward: 5, metric: 'votes' },
  { id: 'd_poll1', title: 'Bugün bir anket paylaş', period: 'daily', target: 1, reward: 5, metric: 'polls' },
  { id: 'd_rate1', title: 'Bugün bir seçimi puanla', period: 'daily', target: 1, reward: 5, metric: 'ratings' },
  // Haftalık
  { id: 'w_vote30', title: 'Bu hafta 30 oy ver', period: 'weekly', target: 30, reward: 20, metric: 'votes' },
  { id: 'w_poll3', title: 'Bu hafta 3 anket paylaş', period: 'weekly', target: 3, reward: 20, metric: 'polls' },
  { id: 'w_story2', title: 'Bu hafta 2 hikâye paylaş', period: 'weekly', target: 2, reward: 15, metric: 'stories' },
  // Aylık
  { id: 'm_vote150', title: 'Bu ay 150 oy ver', period: 'monthly', target: 150, reward: 60, metric: 'votes' },
  { id: 'm_rate10', title: 'Bu ay 10 seçimi puanla', period: 'monthly', target: 10, reward: 40, metric: 'ratings' },
  // Yıllık (ödüllü)
  {
    id: 'y_vote1000', title: 'Bu yıl 1000 oy ver', period: 'yearly', target: 1000, reward: 200,
    prize: 'Yılın Oylayıcısı', metric: 'votes',
  },
  {
    id: 'y_poll50', title: 'Bu yıl 50 anket paylaş', period: 'yearly', target: 50, reward: 300,
    prize: 'Yılın Anketçisi', metric: 'polls',
  },
];

/** Dönemin başlangıcı (yerel saat). */
export function periodStart(period: Period, now: number): number {
  const d = new Date(now);
  if (period === 'daily') return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  if (period === 'weekly') {
    const day = (d.getDay() + 6) % 7; // Pazartesi = 0
    return new Date(d.getFullYear(), d.getMonth(), d.getDate() - day).getTime();
  }
  if (period === 'monthly') return new Date(d.getFullYear(), d.getMonth(), 1).getTime();
  return new Date(d.getFullYear(), 0, 1).getTime();
}

/** Bir görevin bu dönemdeki ödül anahtarı (her dönem yeniden alınabilir). */
export function claimKey(task: Task, now: number): string {
  return `${task.id}@${periodStart(task.period, now)}`;
}

/** Görevin dönem içindeki ilerlemesi. */
export function taskProgress(task: Task, s: AppState, now: number): number {
  const since = periodStart(task.period, now);
  const me = s.me;
  switch (task.metric) {
    case 'votes':
      return (me?.votedAt ?? []).filter((t) => t >= since).length;
    case 'polls':
      return s.posts.filter((p) => p.authorId === 'me' && p.createdAt >= since).length;
    case 'stories':
      return (s.stories ?? []).filter((x) => x.authorId === 'me' && x.createdAt >= since).length;
    case 'ratings':
      return (me?.ratedAt ?? []).filter((t) => t >= since).length;
  }
}

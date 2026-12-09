import type { AppState } from '@/data/types';

export interface BadgeDef {
  id: string;
  title: string;
  /** Rozeti nasıl kazanılır */
  how: string;
  /** Rozet kazanılınca verilen Stil Puanı */
  points: number;
  earned: (s: AppState) => boolean;
}

/** Rozetler ve her birinin karşılığında verilen Stil Puanı. Profilde ve ayarlarda gösterilir. */
export const BADGES: BadgeDef[] = [
  { id: 'verified', title: 'Doğrulanmış profil', how: 'Yüz doğrulamasını tamamla', points: 200, earned: (s) => !!s.me?.verified },
  { id: 'voter10', title: 'Aktif oycu', how: '10 oy ver', points: 100, earned: (s) => (s.me?.voteCount ?? 0) >= 10 },
  { id: 'voter100', title: 'Oy ustası', how: '100 oy ver', points: 300, earned: (s) => (s.me?.voteCount ?? 0) >= 100 },
  { id: 'rater10', title: 'Puanlayıcı', how: '10 kombin puanla', points: 150, earned: (s) => (s.me?.ratedAt?.length ?? 0) >= 10 },
  { id: 'outfit', title: 'Kombin paylaşımcısı', how: 'Bir kombin paylaş', points: 100, earned: (s) => (s.ratings ?? []).some((r) => r.authorId === 'me') },
  { id: 'story', title: 'Hikâye anlatıcı', how: 'Bir hikâye paylaş', points: 100, earned: (s) => (s.stories ?? []).some((x) => x.authorId === 'me') },
  { id: 'star', title: 'Stil yıldızı', how: '50 Stil Puanı topla', points: 150, earned: (s) => (s.me?.stylePoints ?? 0) >= 50 },
];

/**
 * Koşulunu sağlayan ama henüz ödülü verilmemiş rozetleri kazandırır:
 * puanı ekler, bildirim yazar ve kimliğini `badges` listesine kaydeder.
 * Misafirler rozet kazanmaz.
 */
export function awardBadges(s: AppState) {
  if (!s.me || s.me.isGuest) return;
  const done = new Set(s.badges ?? []);
  for (const b of BADGES) {
    if (done.has(b.id) || !b.earned(s)) continue;
    done.add(b.id);
    s.me.stylePoints += b.points;
    s.notifications.unshift({
      id: `badge-${b.id}-${Date.now()}`,
      type: 'badge',
      text: `Rozet kazandın: ${b.title}, +${b.points} Stil Puanı`,
      createdAt: Date.now(),
      read: false,
    });
    s.notifications = s.notifications.slice(0, 80);
  }
  s.badges = [...done];
}

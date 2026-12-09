/** Demo ve canlı (Supabase) veri katmanının ortak parçaları. */
import { awardBadges } from '@/constants/badges';
import { FREE_POSTS_PER_DAY, MAX_ADS_PER_DAY } from '@/constants/options';
import { today } from '@/lib/util';

import type { AppState, Category, DailyCounter, EventTag, Gender, PostStyle, Visibility } from './types';

export type Mutator = (s: AppState, now: number) => void;
export type Action = { type: 'set'; state: AppState } | { type: 'mutate'; fn: Mutator };

export function reducer(state: AppState, action: Action): AppState {
  if (action.type === 'set') return action.state;
  const s: AppState = JSON.parse(JSON.stringify(state));
  action.fn(s, Date.now());
  awardBadges(s);
  return s;
}

export const usedToday = (c: DailyCounter) => (c.day === today() ? c.count : 0);
export const bump = (c: DailyCounter): DailyCounter => ({ day: today(), count: usedToday(c) + 1 });

export interface Allowance {
  premium: boolean;
  guest: boolean;
  freeLeft: number;
  credits: number;
  adsLeft: number;
  /** Şu an anket açabilir mi? */
  canPost: boolean;
}

export function selectAllowance(s: AppState): Allowance {
  const me = s.me;
  const premium = !!me?.premium && !me.isGuest;
  const freeLeft = Math.max(0, FREE_POSTS_PER_DAY - usedToday(s.freePosts));
  const credits = me?.credits ?? 0;
  const adsLeft = Math.max(0, MAX_ADS_PER_DAY - usedToday(s.adsWatched));
  const guest = !me || me.isGuest;
  return { premium, guest, freeLeft, credits, adsLeft, canPost: !guest && (premium || freeLeft > 0 || credits > 0) };
}

export type VoteResult = 'ok' | 'own' | 'closed' | 'already' | 'guest_limit' | 'no_user';

export interface PostDraft {
  question: string;
  category: Category;
  event?: EventTag;
  style: PostStyle;
  durationMin: number;
  visibility: Visibility;
  commentsEnabled: boolean;
  anonymous?: boolean;
  caption?: string;
  location?: string;
  tags?: string[];
  options: { uri?: string; label: string; blurTop: boolean }[];
}

export interface SignUpInput {
  username: string;
  email: string;
  password: string;
  gender: Gender;
  /** ISO tarih (YYYY-AA-GG) */
  birthDate: string;
  city: string;
}

/** Profil sayfası için sayılar (paylaşımlar ayrıca state.posts içine yüklenir). */
export interface ProfileInfo {
  followers: number;
  following: number;
}

export type CreatePostResult = { id: string } | { error: string; code?: 'no_credits' };

/** E-posta kodu doğrulandıktan sonra: kullanıcı adı seçmesi gerekiyor mu? */
export type VerifyCodeResult = { error: string } | { needsUsername: boolean; setupDone: boolean };

export function emptyState(): AppState {
  return {
    version: 1,
    me: null,
    users: {},
    posts: [],
    notifications: [],
    following: [],
    hidden: [],
    blocked: [],
    verifyAttempts: { day: '', count: 0 },
    templateCursor: 0,
    freePosts: { day: '', count: 0 },
    adsWatched: { day: '', count: 0 },
    sponsorCursor: 0,
    followers: [],
  };
}

const AVATAR_COLORS = ['#E8336D', '#3B5BA5', '#9B5DE5', '#F15BB5', '#00A6A6', '#F4A259', '#5C946E', '#33658A'];
export function colorFor(id: string) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return AVATAR_COLORS[Math.abs(h) % AVATAR_COLORS.length];
}

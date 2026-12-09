/**
 * Uygulama durumu (demo / çevrimdışı).
 *
 * Supabase bağlanana kadar tüm veri cihazda tutulur (AsyncStorage) ve topluluk
 * davranışı (diğer kullanıcıların oyları, yorumları, yeni paylaşımlar) simüle edilir.
 * Kurallar senaryo Bölüm 7'deki gibi uygulanır; aynı kurallar sunucuda
 * supabase/migrations/0001_init.sql içinde de vardır.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState, type ReactNode,
} from 'react';

import {
  AD_REWARD, CREDIT_PACKS, FREE_ACTIVE_LIMIT, GUEST_VOTE_LIMIT, MAX_QUESTION,
  MAX_VERIFY_PER_DAY, MIN_VOTES,
} from '@/constants/options';
import { moderateText, optionName, pct, randInt, today, totalVotes, uid, weightedPick } from '@/lib/util';

import {
  closeResult, createInitialState, makePost, migrateState, randomComment, SEED_USERS, simVoteInto, TEMPLATES,
} from './seed';
import {
  bump, reducer, selectAllowance, type CreatePostResult, type Mutator, type PostDraft, type ProfileInfo, type SignUpInput, type VerifyCodeResult,
  type VoteResult,
} from './shared';
import { useRemoteStoreValue } from './remote-store';
import { LIVE } from '@/lib/supabase';
import { TASKS, claimKey, taskProgress } from '@/constants/tasks';

import type {
  AppNotification, AppState, Category, FeedPref, FeedTab, Me, NotificationType, Post, StoryDraft, User,
} from './types';

export { selectAllowance, type Allowance, type PostDraft, type VoteResult } from './shared';

const STORAGE_KEY = 'onetwopick-state-v1';
export const DEMO_CODE = '123456';
const TICK_MS = 3000;
const STORY_POINTS = 10;

/** Demo: yeni kombine birkaç "bot" kullanıcı puan verir, böylece puanlar görülebilir. */
function botScores(): Record<string, number> {
  const bots = [...SEED_USERS].sort(() => Math.random() - 0.5).slice(0, 4);
  return Object.fromEntries(bots.map((u) => [u.id, 5 + Math.floor(Math.random() * 6)]));
}

function notify(s: AppState, type: NotificationType, text: string, postId?: string) {
  const n: AppNotification = { id: uid(), type, text, postId, createdAt: Date.now(), read: false };
  s.notifications.unshift(n);
  s.notifications = s.notifications.slice(0, 80);
}

function closePost(s: AppState, post: Post, now: number) {
  post.status = 'ended';
  post.endsAt = Math.min(post.endsAt, now);
  const { winnerId, tie } = closeResult(post);
  post.winnerId = winnerId;
  post.tie = tie;
  const total = totalVotes(post);

  if (post.authorId === 'me') {
    const winner = post.options.find((o) => o.id === winnerId);
    if (total < MIN_VOTES && !post.extended) {
      notify(s, 'result', `Paylaşımın az oy aldı (${total} oy). Süreyi uzatmak ister misin?`, post.id);
    } else if (tie) {
      notify(s, 'result', `Sonuç belli: Berabere! (${total} oy) Yorumlara göz at.`, post.id);
    } else if (winner) {
      notify(s, 'result', `Sonuç belli! %${pct(winner, total)} ${optionName(post, winner)} dedi (${total} oy).`, post.id);
    }
  }

  if (post.myVote && s.me) {
    if (post.myVote === winnerId) {
      if (!s.me.isGuest) s.me.stylePoints += 5;
      notify(s, 'won', `Oy verdiğin seçenek kazandı${s.me.isGuest ? '' : ', +5 Stil Puanı'}: “${post.question}”`, post.id);
    }
  }
}

function spawnPost(s: AppState, now: number) {
  const t = TEMPLATES[s.templateCursor % TEMPLATES.length];
  s.templateCursor += 1;
  const post = makePost(t, now, 0, randInt(0, 6));
  s.posts.unshift(post);
  if (s.following.includes(post.authorId)) {
    const u = s.users[post.authorId];
    notify(s, 'new_post', `Takip ettiğin ${u?.username ?? 'biri'} yeni bir ikilem paylaştı.`, post.id);
  }
}

/** Topluluğu simüle eder: oylar, yorumlar, süresi dolan paylaşımlar, yeni paylaşımlar. */
const simulate: Mutator = (s, now) => {
  if (!s.me) return;
  const users = Object.values(s.users);

  for (const post of s.posts) {
    if (post.status !== 'active') continue;
    if (now >= post.endsAt) {
      closePost(s, post, now);
      continue;
    }
    const mine = post.authorId === 'me';
    const ageMin = (now - post.createdAt) / 60000;
    const n = mine ? randInt(0, ageMin < 5 ? 3 : 2) : Math.random() < 0.35 ? 1 : 0;
    const before = totalVotes(post);
    for (let i = 0; i < n; i++) simVoteInto(post, users);
    const after = totalVotes(post);

    if (mine) {
      for (const m of [10, 50, 100]) {
        if (before < m && after >= m) {
          notify(s, 'milestone', `Paylaşımın ${m} oya ulaştı: “${post.question}”`, post.id);
          if (m === 100) s.me.stylePoints += 20;
        }
      }
      if (post.commentsEnabled && post.comments.length < 6 && after > 3 && Math.random() < 0.05) {
        const author = SEED_USERS[randInt(0, SEED_USERS.length - 1)];
        if (!s.blocked.includes(author.id)) {
          const opt = weightedPick(post.options, (o) => o.bias);
          post.comments.push({ id: uid(), authorId: author.id, text: randomComment(post.category), optionId: opt.id, createdAt: now });
          notify(s, 'comment', `${author.username} paylaşımına yorum yaptı.`, post.id);
        }
      }
    }
  }

  const votable = s.posts.filter(
    (p) => p.status === 'active' && p.authorId !== 'me' && !p.myVote && !s.hidden.includes(p.id),
  );
  if (votable.length < 6) spawnPost(s, now);

  // Bellek: eski, ilgisiz paylaşımları temizle
  if (s.posts.length > 70) {
    s.posts = s.posts.filter((p, i) => i < 50 || p.authorId === 'me' || p.myVote || p.status === 'active');
  }
};

// ---------------------------------------------------------------------------

function useDemoStoreValue() {
  const [state, dispatch] = useReducer(reducer, null, () => createInitialState());
  const [hydrated, setHydrated] = useState(false);
  const ref = useRef(state);
  useLayoutEffect(() => {
    ref.current = state;
  });

  const mutate = useCallback((fn: Mutator) => dispatch({ type: 'mutate', fn }), []);

  // Yükle
  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (raw) {
          const saved = JSON.parse(raw) as AppState;
          if (saved?.version === 1) dispatch({ type: 'set', state: migrateState(saved) });
        }
      })
      .catch(() => {})
      .finally(() => setHydrated(true));
  }, []);

  // Kaydet
  useEffect(() => {
    if (!hydrated) return;
    const t = setTimeout(() => {
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch(() => {});
    }, 400);
    return () => clearTimeout(t);
  }, [state, hydrated]);

  // Simülasyon
  useEffect(() => {
    if (!hydrated) return;
    const i = setInterval(() => mutate(simulate), TICK_MS);
    return () => clearInterval(i);
  }, [hydrated, mutate]);

  const actions = useMemo(() => {
    return {
      startAsGuest() {
        mutate((s) => {
          s.me = {
            id: 'me', username: 'misafir', verified: false, premium: false, avatarColor: '#A39CA8',
            isGuest: true, setupDone: false, feedPref: 'hepsi', interests: [], stylePoints: 0, voteCount: 0,
            notificationsEnabled: false, credits: 0,
          };
        });
      },

      /** E-posta ile giriş: kod gönder (demo: kod her zaman ${DEMO_CODE}). */
      async sendCode(_email: string): Promise<string | null> {
        return null;
      },

      async verifyCode(_email: string, code: string): Promise<VerifyCodeResult> {
        if (code !== DEMO_CODE) return { error: 'Kod hatalı, tekrar dene.' };
        const me = ref.current.me;
        return { needsUsername: !me || me.isGuest, setupDone: !!me?.setupDone && !me.isGuest };
      },

      async passwordLogin(identifier: string, password: string): Promise<VerifyCodeResult> {
        const id = identifier.trim().toLowerCase();
        const acc = (ref.current.accounts ?? []).find((a) => (a.username === id || a.email === id) && a.password === password);
        if (!acc) return { error: 'Kullanıcı adı/e-posta veya şifre hatalı.' };
        mutate((st) => {
          if (st.me?.username === acc.username) return;
          st.me = {
            id: 'me', username: acc.username, verified: false, premium: false, avatarColor: '#E8336D', isGuest: false, setupDone: true,
            feedPref: 'hepsi', interests: [], stylePoints: 0, voteCount: 0, notificationsEnabled: false, credits: 0,
          };
        });
        return { needsUsername: false, setupDone: true };
      },

      /** Tamamlanmış bir görevin ödülünü bir kez al. */
      claimTask(taskId: string) {
        mutate((st) => {
          if (!st.me) return;
          const task = TASKS.find((t) => t.id === taskId);
          const now = Date.now();
          const claimed = st.me.claimedTasks ?? [];
          if (!task) return;
          const key = claimKey(task, now);
          if (claimed.includes(key) || taskProgress(task, st, now) < task.target) return;
          st.me.claimedTasks = [...claimed, key];
          st.me.stylePoints += task.reward;
          notify(st, 'system', `Görev tamamlandı, +${task.reward} Stil Puanı.`);
        });
      },

      /** Kendi hikâyeni herkesten kaldır. */
      deleteStory(storyId: string) {
        mutate((st) => {
          st.stories = (st.stories ?? []).filter((x) => !(x.id === storyId && x.authorId === 'me'));
        });
      },

      /** Akış sonuna yaklaşınca yeni ikilemler ekle (demo). */
      loadMore() {
        mutate((st, now) => {
          if (st.posts.filter((p) => p.status === 'active').length > 40) return;
          for (let i = 0; i < 3; i++) spawnPost(st, now);
        });
      },

      toggleLike(postId: string) {
        mutate((st) => {
          const liked = st.likes ?? [];
          st.likes = liked.includes(postId) ? liked.filter((x) => x !== postId) : [...liked, postId];
        });
      },

      /** Hikâye: kendi fotoğrafı ya da önceki anketi; yazı, emoji ve çizim ile. */
      async addStory(d: StoryDraft): Promise<string | null> {
        const s = ref.current;
        if (!s.me || s.me.isGuest) return 'Hikâye için giriş yapmalısın.';
        if (!d.mediaUri && !d.postId) return 'Bir fotoğraf ya da anket seç.';
        mutate((st) => {
          st.stories = [
            { id: uid(), authorId: 'me', mediaUri: d.mediaUri, postId: d.postId, overlays: d.overlays, strokes: d.strokes, filter: d.filter, points: STORY_POINTS, createdAt: Date.now() },
            ...(st.stories ?? []),
          ];
          if (st.me) st.me.stylePoints += STORY_POINTS;
          notify(st, 'system', `Hikâye paylaştın, +${STORY_POINTS} Stil Puanı.`);
        });
        return null;
      },

      /** Demo giriş (sunucu yok): Google / Apple / telefon düğmeleri yerel bir demo hesabı açar. */
      async demoSignIn(provider: 'google' | 'apple' | 'phone'): Promise<string | null> {
        const prefix = provider === 'google' ? 'google' : provider === 'apple' ? 'apple' : 'tel';
        const username = `${prefix}_${Math.random().toString(36).slice(2, 6)}`;
        mutate((st) => {
          st.me = {
            id: 'me', username, verified: false, premium: false, avatarColor: '#E8336D', isGuest: false, setupDone: true,
            feedPref: 'hepsi', interests: [], stylePoints: 0, voteCount: 0, notificationsEnabled: false, credits: 0,
          };
        });
        return null;
      },

      /** Google ile giriş: demo modda gerçek sunucu yok, bu yüzden açıklama döner. */
      async signInWithGoogle(): Promise<string | null | 'cancelled'> {
        return 'Google ile giriş canlı sunucuya bağlandığında açılır. Şimdilik e-posta ile devam et.';
      },

      /** Kayıt (demo): kullanıcı adı, e-posta, şifre, cinsiyet ve doğum tarihi. */
      async signUp(p: SignUpInput): Promise<string | null> {
        const s = ref.current;
        const u = p.username.toLowerCase();
        const mail = p.email.toLowerCase();
        if ((s.accounts ?? []).some((a) => a.username === u)) return 'Bu kullanıcı adı alınmış.';
        if ((s.accounts ?? []).some((a) => a.email === mail)) return 'Bu e-posta zaten kayıtlı.';
        mutate((st) => {
          const prev = st.me;
          st.me = {
            id: 'me', username: u, verified: false, premium: false, avatarColor: '#E8336D', isGuest: false, setupDone: true,
            feedPref: 'hepsi', interests: [], stylePoints: prev?.stylePoints ?? 0, voteCount: prev?.voteCount ?? 0,
            notificationsEnabled: false, credits: 0, gender: p.gender, birthDate: p.birthDate, city: p.city,
            birthYear: Number(p.birthDate.slice(0, 4)),
          };
          st.accounts = [...(st.accounts ?? []), { username: u, email: mail, password: p.password }];
        });
        return null;
      },

      /** Sonucu çıkmış bir ikilemi hikâye olarak paylaş; +puan. */
      async postStory(postId: string): Promise<string | null> {
        const s = ref.current;
        const post = s.posts.find((p) => p.id === postId);
        if (!post || !s.me || s.me.isGuest) return 'Hikâye için giriş yapmalısın.';
        if (!canSeeResults(post)) return 'Önce sonuç belli olmalı.';
        if ((s.stories ?? []).some((x) => x.postId === postId && x.authorId === 'me')) return 'Bu sonuç zaten hikâyende.';
        mutate((st) => {
          st.stories = [{ id: uid(), authorId: 'me', postId, points: STORY_POINTS, createdAt: Date.now() }, ...(st.stories ?? [])];
          if (st.me) st.me.stylePoints += STORY_POINTS;
          notify(st, 'system', 'Hikâye paylaştın, +' + STORY_POINTS + ' Stil Puanı.', postId);
        });
        return null;
      },

      /** Tek kombin ekle (puanlama bölümü). */
      addRating(caption: string, photoUri?: string): string | null {
        const text = caption.trim();
        if (!photoUri) return 'Kombin fotoğrafı ekle.';
        if (!ref.current.me || ref.current.me.isGuest) return 'Kombin paylaşmak için giriş yapmalısın.';
        mutate((st) => {
          st.ratings = [{ id: uid(), authorId: 'me', caption: text, photoUri, scores: botScores(), createdAt: Date.now() }, ...(st.ratings ?? [])];
        });
        return null;
      },

      /** Bir kombine 1–10 arası puan ver. */
      rateItem(ratingId: string, n: number) {
        if (!ref.current.me || ref.current.me.isGuest) return;
        mutate((st) => {
          const r = st.ratings?.find((x) => x.id === ratingId);
          // Puan değiştirilemez: bir kez verilen puan kalıcıdır
          if (r && !r.closed && r.scores.me === undefined) {
            if (st.me) st.me.ratedAt = [...(st.me.ratedAt ?? []), Date.now()].slice(-3000);
            r.scores.me = n;
          }
        });
      },

      async register(username: string): Promise<string | null> {
        if (Object.values(ref.current.users).some((x) => x.username === username)) return 'Bu kullanıcı adı alınmış.';
        mutate((s) => {
          if (s.me) {
            s.me.username = username;
            s.me.isGuest = false;
            s.me.avatarColor = '#E8336D';
          } else {
            s.me = {
              id: 'me', username, verified: false, premium: false, avatarColor: '#E8336D',
              isGuest: false, setupDone: false, feedPref: 'hepsi', interests: [], stylePoints: 0, voteCount: 0,
              notificationsEnabled: false, credits: 0,
            };
          }
        });
        return null;
      },

      completeSetup(p: { feedPref: FeedPref; interests: Category[]; birthYear: number }) {
        mutate((s) => {
          if (!s.me) return;
          Object.assign(s.me, p, { setupDone: true });
        });
      },

      setNotifications(on: boolean) {
        mutate((s) => { if (s.me) s.me.notificationsEnabled = on; });
      },

      setFeedPref(feedPref: FeedPref) {
        mutate((s) => { if (s.me) s.me.feedPref = feedPref; });
      },

      setInterests(interests: Category[]) {
        mutate((s) => { if (s.me) s.me.interests = interests; });
      },

      /** Profil fotoğrafı değişirse mavi tik askıya alınır. Dönen değer: tik askıya alındı mı? */
      setAvatar(uri: string) {
        const wasVerified = !!ref.current.me?.verified;
        mutate((s) => {
          if (!s.me) return;
          s.me.avatarUri = uri;
          s.me.verified = false;
        });
        return wasVerified;
      },

      vote(postId: string, optionId: string): VoteResult {
        const s = ref.current;
        const me = s.me;
        if (!me) return 'no_user';
        const post = s.posts.find((p) => p.id === postId);
        if (!post || post.status !== 'active' || Date.now() >= post.endsAt) return 'closed';
        if (post.authorId === 'me') return 'own';
        if (post.myVote) return 'already';
        if (me.isGuest && me.voteCount >= GUEST_VOTE_LIMIT) return 'guest_limit';

        mutate((st) => {
          const p = st.posts.find((x) => x.id === postId);
          const o = p?.options.find((x) => x.id === optionId);
          if (!p || !o || !st.me || p.myVote) return;
          p.myVote = optionId;
          o.votes += 1;
          if (!st.me.isGuest) o.namedVoters.push('me');
          st.me.voteCount += 1;
          st.me.votedAt = [...(st.me.votedAt ?? []), Date.now()].slice(-3000);
          if (!st.me.isGuest) {
            st.me.stylePoints += 1;
            if (st.me.voteCount === 1) notify(st, 'badge', 'Rozet kazandın: İlk oy 🎉');
          }
        });
        return 'ok';
      },

      comment(postId: string, text: string): string | null {
        const s = ref.current;
        const post = s.posts.find((p) => p.id === postId);
        const body = text.trim();
        if (!s.me || s.me.isGuest) return 'Yorum yapmak için kayıt olmalısın.';
        if (!post) return 'Paylaşım bulunamadı.';
        if (!post.commentsEnabled) return 'Bu paylaşımda yorumlar kapalı.';
        if (post.authorId !== 'me' && !post.myVote) return 'Yorum yapmak için önce oy ver.';
        if (!body) return 'Yorum boş olamaz.';
        if (body.length > 300) return 'Yorum en fazla 300 karakter olabilir.';
        const bad = moderateText(body);
        if (bad) return bad;
        mutate((st) => {
          const p = st.posts.find((x) => x.id === postId);
          p?.comments.push({ id: uid(), authorId: 'me', text: body, optionId: p.myVote, createdAt: Date.now() });
        });
        return null;
      },

      async createPost(d: PostDraft): Promise<CreatePostResult> {
        await new Promise((r) => setTimeout(r, 700));
        const s = ref.current;
        const me = s.me;
        if (!me || me.isGuest) return { error: 'Paylaşım yapmak için kayıt olmalısın.' };
        const allowance = selectAllowance(s);
        if (!allowance.canPost) {
          return { error: 'Bugünkü ücretsiz anket hakların bitti. Reklam izleyerek ya da paket alarak hak kazanabilirsin.', code: 'no_credits' };
        }
        const activeMine = s.posts.filter((p) => p.authorId === 'me' && p.status === 'active').length;
        if (!me.premium && activeMine >= FREE_ACTIVE_LIMIT) {
          return { error: `Aynı anda en fazla ${FREE_ACTIVE_LIMIT} aktif paylaşım açabilirsin. Birini bitir ya da Premium'u dene.` };
        }
        const q = d.question.trim();
        if (!q) return { error: 'Bir soru yaz.' };
        if (q.length > MAX_QUESTION) return { error: `Soru en fazla ${MAX_QUESTION} karakter olabilir.` };
        if (d.options.length < 2 || d.options.length > 4) return { error: 'En az 2, en fazla 4 fotoğraf ekle.' };
        const bad = moderateText(q);
        if (bad) return { error: bad };

        const now = Date.now();
        const id = uid();
        const post: Post = {
          id,
          authorId: 'me',
          question: q,
          category: d.category,
          event: d.event,
          style: d.style,
          durationMin: d.durationMin,
          createdAt: now,
          endsAt: now + d.durationMin * 60000,
          status: 'active',
          options: d.options.map((o) => ({
            id: uid(), label: o.label.trim(), uri: o.uri, blurTop: o.blurTop,
            votes: 0, bias: 0.6 + Math.random() * 0.9, namedVoters: [],
          })),
          comments: [],
          commentsEnabled: d.commentsEnabled,
          visibility: d.visibility,
          anonymous: !!d.anonymous,
          caption: d.caption?.trim() || undefined,
          location: d.location?.trim() || undefined,
          tags: d.tags?.length ? d.tags : undefined,
          extended: false,
        };
        mutate((st) => {
          st.posts.unshift(post);
          if (!st.me || allowance.premium) return;
          // Önce günlük ücretsiz hak, sonra kazanılan/satın alınan hak kullanılır
          if (allowance.freeLeft > 0) st.freePosts = bump(st.freePosts);
          else st.me.credits = Math.max(0, st.me.credits - 1);
        });
        return { id };
      },

      /** Kendi kombininin puanlamasını bitir. */
      closeRating(ratingId: string) {
        mutate((st) => {
          const r = st.ratings?.find((x) => x.id === ratingId);
          if (r && r.authorId === 'me') r.closed = true;
        });
      },

      /** Oy verirken adın görünsün mü. */
      setShowVoterName(on: boolean) {
        mutate((st) => {
          if (st.me) st.me.showVoterName = on;
        });
      },

      endEarly(postId: string) {
        mutate((s, now) => {
          const p = s.posts.find((x) => x.id === postId);
          if (p && p.authorId === 'me' && p.status === 'active') closePost(s, p, now);
        });
      },

      extend(postId: string, minutes: number) {
        mutate((s, now) => {
          const p = s.posts.find((x) => x.id === postId);
          if (!p || p.authorId !== 'me' || p.status !== 'ended' || p.extended || totalVotes(p) >= MIN_VOTES) return;
          p.status = 'active';
          p.extended = true;
          p.endsAt = now + minutes * 60000;
          p.winnerId = undefined;
          p.tie = undefined;
        });
      },

      setCommentsEnabled(postId: string, on: boolean) {
        mutate((s) => {
          const p = s.posts.find((x) => x.id === postId);
          if (p && p.authorId === 'me') p.commentsEnabled = on;
        });
      },

      markWorn(postId: string, optionId: string) {
        mutate((s) => {
          const p = s.posts.find((x) => x.id === postId);
          if (p && p.authorId === 'me') p.wornOptionId = optionId;
        });
      },

      deletePost(postId: string) {
        mutate((s) => { s.posts = s.posts.filter((p) => !(p.id === postId && p.authorId === 'me')); });
      },

      toggleFollow(userId: string) {
        mutate((s) => {
          s.following = s.following.includes(userId) ? s.following.filter((x) => x !== userId) : [...s.following, userId];
        });
      },

      hidePost(postId: string) {
        mutate((s) => { if (!s.hidden.includes(postId)) s.hidden.push(postId); });
      },

      block(userId: string) {
        mutate((s) => {
          if (!s.blocked.includes(userId)) s.blocked.push(userId);
          s.following = s.following.filter((x) => x !== userId);
        });
      },

      unblock(userId: string) {
        mutate((s) => { s.blocked = s.blocked.filter((x) => x !== userId); });
      },

      markAllRead() {
        if (!ref.current.notifications.some((n) => !n.read)) return;
        mutate((s) => { s.notifications.forEach((n) => { n.read = true; }); });
      },

      startPremium() {
        mutate((s) => {
          if (!s.me) return;
          s.me.premium = true;
          notify(s, 'system', 'Premium deneme başladı: 3 ay ücretsiz. Deneme bitmeden 3 gün önce hatırlatacağız.');
        });
      },

      /** Ödüllü reklam tamamlandı (demo). Gerçekte ödül sunucuda AdMob doğrulamasıyla verilir. */
      rewardAd(): boolean {
        const a = selectAllowance(ref.current);
        if (a.guest || a.adsLeft <= 0) return false;
        mutate((s) => {
          if (!s.me) return;
          s.adsWatched = bump(s.adsWatched);
          s.me.credits += AD_REWARD;
        });
        return true;
      },

      /** Paket satın alma (demo). Gerçekte App Store / Google Play + RevenueCat. */
      buyPack(packId: string) {
        const pack = CREDIT_PACKS.find((p) => p.id === packId);
        if (!pack) return;
        mutate((s) => {
          if (!s.me) return;
          s.me.credits += pack.credits;
          notify(s, 'system', `${pack.credits} anket hakkı hesabına eklendi. Teşekkürler!`);
        });
      },

      verifyAttemptsLeft() {
        const v = ref.current.verifyAttempts;
        return v.day === today() ? Math.max(0, MAX_VERIFY_PER_DAY - v.count) : MAX_VERIFY_PER_DAY;
      },

      recordVerification(success: boolean) {
        mutate((s) => {
          const d = today();
          s.verifyAttempts = s.verifyAttempts.day === d ? { day: d, count: s.verifyAttempts.count + 1 } : { day: d, count: 1 };
          if (success && s.me) {
            s.me.verified = true;
            notify(s, 'badge', 'Hesabın doğrulandı. Artık adının yanında mavi tik var ✔');
          }
        });
      },

      removeVerification() {
        mutate((s) => { if (s.me) s.me.verified = false; });
      },

      report(postId: string, _reason: string) {
        mutate((s) => { if (!s.hidden.includes(postId)) s.hidden.push(postId); });
      },

      reportComment(postId: string, commentId: string) {
        mutate((s) => {
          const p = s.posts.find((x) => x.id === postId);
          if (p) p.comments = p.comments.filter((c) => c.id !== commentId);
        });
      },

      async loadProfile(userId: string): Promise<ProfileInfo> {
        const s = ref.current;
        if (userId === 'me') return { followers: s.followers.length, following: s.following.length };
        // Demo: örnek kullanıcılar için sabit, inandırıcı sayılar
        let h = 0;
        for (const ch of userId) h = (h * 31 + ch.charCodeAt(0)) | 0;
        h = Math.abs(h);
        return { followers: 140 + (h % 4800) + (s.following.includes(userId) ? 1 : 0), following: 40 + (h % 560) };
      },

      async updateProfile(p: { username: string; bio: string }): Promise<string | null> {
        const taken = Object.values(ref.current.users).some((u) => u.username === p.username);
        if (taken) return 'Bu kullanıcı adı alınmış.';
        mutate((s) => {
          if (!s.me) return;
          s.me.username = p.username;
          s.me.bio = p.bio;
        });
        return null;
      },

      /** Mavi tik ücreti (demo: gerçek ödeme alınmaz; mağaza sürümünde uygulama içi satın alma). */
      payVerification() {
        mutate((s) => { if (s.me) s.me.verifyPaid = true; });
      },

      reportUser(_userId: string) {},

      async refresh() {},

      async signOut() {
        await AsyncStorage.removeItem(STORAGE_KEY).catch(() => {});
        dispatch({ type: 'set', state: createInitialState() });
      },

      /** Hesabı sil (demo: cihazdaki veriler sıfırlanır). */
      async resetAll() {
        await AsyncStorage.removeItem(STORAGE_KEY).catch(() => {});
        dispatch({ type: 'set', state: createInitialState() });
      },
    };
  }, [mutate]);

  return { state, hydrated, live: false, ...actions };
}

export type Store = ReturnType<typeof useDemoStoreValue>;
const StoreContext = createContext<Store | null>(null);

/** Supabase anahtarları tanımlıysa canlı sunucu, değilse cihaz içi demo. */
const useStoreValue: () => Store = LIVE ? useRemoteStoreValue : useDemoStoreValue;

export function StoreProvider({ children }: { children: ReactNode }) {
  const value = useStoreValue();
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const v = useContext(StoreContext);
  if (!v) throw new Error('useStore must be used inside StoreProvider');
  return v;
}

export function useMe(): Me | null {
  return useStore().state.me;
}

// ---------- Seçiciler -------------------------------------------------------

export function userOf(s: AppState, id: string): User | undefined {
  return id === 'me' ? s.me ?? undefined : s.users[id];
}

/** Sponsorlu anketler akışta 2. sıraya, sonra her 6 kartta bir yerleşir. */
export function selectFeed(s: AppState, tab: FeedTab, now: number): string[] {
  const ids = selectOrganicFeed(s, tab, now);
  const sponsored = ids.filter((id) => s.posts.find((p) => p.id === id)?.sponsor);
  const organic = ids.filter((id) => !sponsored.includes(id));
  const out: string[] = [];
  let k = 0;
  organic.forEach((id, i) => {
    out.push(id);
    if (i % 6 === 0 && k < sponsored.length) out.push(sponsored[k++]);
  });
  return [...out, ...sponsored.slice(k)];
}

function selectOrganicFeed(s: AppState, tab: FeedTab, now: number): string[] {
  const me = s.me;
  return s.posts
    .filter((p) => {
      if (p.status !== 'active' || p.endsAt <= now) return false;
      if (p.authorId === 'me' || p.myVote) return false;
      if (s.hidden.includes(p.id) || s.blocked.includes(p.authorId)) return false;
      if (me && me.feedPref !== 'hepsi' && p.style !== 'unisex' && p.style !== me.feedPref) return false;
      if (tab === 'following' && !s.following.includes(p.authorId)) return false;
      return true;
    })
    .sort((a, b) => {
      const fresh = (p: Post) => (now - p.createdAt < 10 * 60000 ? 1 : 0);
      const interest = (p: Post) => (me?.interests.includes(p.category) ? 1 : 0);
      const verified = (p: Post) => (s.users[p.authorId]?.verified ? 1 : 0);
      return (
        fresh(b) - fresh(a) ||
        interest(b) - interest(a) ||
        verified(b) - verified(a) ||
        totalVotes(a) - totalVotes(b) ||
        a.endsAt - b.endsAt
      );
    })
    .map((p) => p.id);
}

/** Kör oylama: sonuçları yalnızca paylaşan, oy veren veya paylaşım bittikten sonra herkes görür. */
export const canSeeResults = (p: Post) => p.authorId === 'me' || !!p.myVote || p.status === 'ended';

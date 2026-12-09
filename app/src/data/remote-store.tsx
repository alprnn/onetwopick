import type { SignUpInput } from './shared';
import type { StoryDraft } from './types';
/**
 * Canlı veri katmanı (Supabase).
 *
 * Demo katmanıyla (store.tsx) aynı arayüzü sunar; ekranlar hangi modda olduklarını bilmez.
 * Sunucudaki satırlar uygulamanın AppState yapısına çevrilir. Kendi kullanıcı kimliğimiz
 * her yerde 'me' olarak tutulur (ekranlar bu varsayımla yazıldı).
 *
 * Kurallar sunucuda da uygulanır (RLS + RPC); buradaki kontroller yalnızca hızlı geri bildirim içindir.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { useCallback, useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState } from 'react';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { AppState as RNAppState } from 'react-native';

import {
  FREE_ACTIVE_LIMIT, FREE_POSTS_PER_DAY, GUEST_VOTE_LIMIT, MAX_ADS_PER_DAY, MAX_QUESTION,
} from '@/constants/options';
import { showToast } from '@/lib/alert';
import { errorText, publicUrl, supabase } from '@/lib/supabase';
import { moderateText, today, uid as tempId } from '@/lib/util';

import {
  colorFor, emptyState, reducer, selectAllowance, type CreatePostResult, type Mutator, type PostDraft, type ProfileInfo,
  type VerifyCodeResult, type VoteResult,
} from './shared';
import type { AppNotification, AppState, Category, FeedPref, Me, NotificationType, Post, User } from './types';

const POLL_MS = 20000;
const LOCAL_KEY = 'onetwopick-local-v1';

// ---------- Sunucu satır tipleri -------------------------------------------
interface ProfileRow {
  id: string;
  username: string;
  avatar_path: string | null;
  is_verified: boolean;
  style_points: number;
  bio: string | null;
}
interface SettingsRow {
  birth_year: number;
  interests: Category[];
  feed_pref: FeedPref;
  premium_until: string | null;
}
interface BundlePost {
  id: string;
  user_id: string;
  question: string;
  category: Category;
  event: Post['event'] | null;
  style: Post['style'];
  duration_min: number;
  visibility: 'public' | 'followers' | 'link';
  comments_enabled: boolean;
  status: string;
  created_at: string;
  ends_at: string | null;
  total_votes: number;
  result_option_id: string | null;
  is_tie: boolean | null;
  extended: boolean;
  worn_option_id: string | null;
  my_vote: string | null;
  options: {
    id: string;
    image_path: string;
    label: string | null;
    votes: number | null;
    named: { id: string; username: string; verified: boolean; avatar_path: string | null }[] | null;
  }[];
  comments: { id: string; user_id: string; body: string; option_id: string | null; created_at: string }[];
  sponsor: { campaign_id: string; brand: string; color: string; cta: string; cta_url: string | null; reward: string | null } | null;
}
interface NotifRow {
  id: string;
  type: string;
  payload: Record<string, unknown>;
  read_at: string | null;
  created_at: string;
}

/** Cihazda tutulan, sunucuya gitmeyen tercihler (misafir kurulumu, bildirim tercihi). */
interface LocalPrefs {
  guestSetupDone?: boolean;
  feedPref?: FeedPref;
  interests?: Category[];
  notificationsEnabled?: boolean;
}

async function readLocal(): Promise<LocalPrefs> {
  try {
    return JSON.parse((await AsyncStorage.getItem(LOCAL_KEY)) ?? '{}');
  } catch {
    return {};
  }
}
async function writeLocal(patch: LocalPrefs) {
  const cur = await readLocal();
  await AsyncStorage.setItem(LOCAL_KEY, JSON.stringify({ ...cur, ...patch })).catch(() => {});
}

const toUser = (p: Pick<ProfileRow, 'id' | 'username' | 'avatar_path' | 'is_verified'> & { bio?: string | null }): User => ({
  bio: p.bio ?? undefined,
  id: p.id,
  username: p.username,
  verified: p.is_verified,
  premium: false,
  avatarColor: colorFor(p.id),
  avatarUri: publicUrl('avatars', p.avatar_path),
});

const NOTIF_TYPE: Record<string, NotificationType> = {
  result: 'result', milestone: 'milestone', your_pick_won: 'won', comment: 'comment', new_post: 'new_post', badge: 'badge',
};

function notifText(n: NotifRow): string {
  const p = n.payload as Record<string, string | number | boolean | null>;
  switch (n.type) {
    case 'result':
      if (p.can_extend) return `Paylaşımın az oy aldı (${p.votes} oy). Süreyi uzatmak ister misin?`;
      if (p.tie) return `Sonuç belli: Berabere! (${p.votes} oy) Yorumlara göz at.`;
      return `Sonuç belli! %${Math.round(Number(p.percent ?? 0))} ${p.label || 'kazanan seçenek'} dedi (${p.votes} oy).`;
    case 'milestone':
      return `Paylaşımın ${p.votes} oya ulaştı!`;
    case 'your_pick_won':
      return `Oy verdiğin seçenek kazandı${p.label ? `: ${p.label}` : ''} 🎉`;
    case 'comment':
      return `${p.username ?? 'Biri'} paylaşımına yorum yaptı.`;
    case 'new_post':
      return `Takip ettiğin ${p.username ?? 'biri'} yeni bir ikilem paylaştı.`;
    default:
      return 'Yeni bir bildirimin var.';
  }
}

/** Fotoğrafı küçültüp JPEG'e çevirir (konum vb. EXIF bilgisi de silinir) ve yükler. */
async function uploadImage(bucket: 'post-images' | 'avatars', path: string, uri: string, width: number) {
  const ref = await ImageManipulator.manipulate(uri).resize({ width }).renderAsync();
  const img = await ref.saveAsync({ compress: 0.8, format: SaveFormat.JPEG });
  const body = await (await fetch(img.uri)).arrayBuffer();
  const { error } = await supabase.storage.from(bucket).upload(path, body, { contentType: 'image/jpeg', upsert: true });
  if (error) throw error;
}

export function useRemoteStoreValue() {
  const [state, dispatch] = useReducer(reducer, null, emptyState);
  const [hydrated, setHydrated] = useState(false);
  const ref = useRef(state);
  const session = useRef<{ uid: string; anon: boolean } | null>(null);
  const busy = useRef(0);
  useLayoutEffect(() => {
    ref.current = state;
  });

  const mutate = useCallback((fn: Mutator) => dispatch({ type: 'mutate', fn }), []);

  const mapId = useCallback((id: string) => (id === session.current?.uid ? 'me' : id), []);

  const toPost = useCallback(
    (b: BundlePost): Post | null => {
      if (b.status !== 'active' && b.status !== 'ended') return null;
      const createdAt = Date.parse(b.created_at);
      return {
        id: b.id,
        authorId: mapId(b.user_id),
        question: b.question,
        category: b.category,
        event: b.event ?? undefined,
        style: b.style,
        durationMin: b.duration_min,
        createdAt,
        endsAt: b.ends_at ? Date.parse(b.ends_at) : createdAt + b.duration_min * 60000,
        status: b.status,
        options: (b.options ?? []).map((o) => ({
          id: o.id,
          label: o.label ?? '',
          uri: publicUrl('post-images', o.image_path),
          votes: o.votes ?? 0,
          bias: 1,
          namedVoters: (o.named ?? []).map((n) => mapId(n.id)),
        })),
        myVote: b.my_vote ?? undefined,
        comments: (b.comments ?? []).map((c) => ({
          id: c.id, authorId: mapId(c.user_id), text: c.body, optionId: c.option_id ?? undefined, createdAt: Date.parse(c.created_at),
        })),
        commentsEnabled: b.comments_enabled,
        visibility: b.visibility === 'followers' ? 'followers' : 'public',
        extended: b.extended,
        wornOptionId: b.worn_option_id ?? undefined,
        winnerId: b.result_option_id ?? undefined,
        tie: b.is_tie ?? undefined,
        sponsor: b.sponsor
          ? {
              brand: b.sponsor.brand, color: b.sponsor.color, cta: b.sponsor.cta, reward: b.sponsor.reward ?? undefined,
              url: b.sponsor.cta_url ?? undefined, campaignId: b.sponsor.campaign_id,
            }
          : undefined,
      };
    },
    [mapId],
  );

  /** Paylaşımları ve ilgili profilleri sunucudan getirir. */
  const fetchPosts = useCallback(
    async (ids: string[]) => {
      if (!ids.length) return { posts: [] as Post[], users: {} as Record<string, User> };
      const { data, error } = await supabase.rpc('get_posts', { p_ids: ids });
      if (error) throw error;
      const bundle = (data ?? []) as BundlePost[];
      const users: Record<string, User> = {};
      for (const b of bundle) for (const o of b.options ?? []) for (const n of o.named ?? []) users[n.id] = toUser({ ...n, is_verified: n.verified });
      const need = new Set<string>();
      for (const b of bundle) {
        need.add(b.user_id);
        for (const c of b.comments ?? []) need.add(c.user_id);
      }
      need.delete(session.current?.uid ?? '');
      const missing = [...need].filter((id) => !users[id]);
      if (missing.length) {
        const { data: profs } = await supabase.from('profiles').select('id, username, avatar_path, is_verified, bio').in('id', missing);
        for (const p of (profs ?? []) as ProfileRow[]) users[p.id] = toUser(p);
      }
      return { posts: bundle.map(toPost).filter((p): p is Post => !!p), users };
    },
    [toPost],
  );

  /** Tüm durumu sunucudan yeniden kurar. */
  const sync = useCallback(async () => {
    const { data: auth } = await supabase.auth.getSession();
    const s = auth.session;
    if (!s) {
      session.current = null;
      dispatch({ type: 'set', state: emptyState() });
      return;
    }
    const uid = s.user.id;
    const anon = !!s.user.is_anonymous;
    session.current = { uid, anon };
    const local = await readLocal();

    const [prof, sett, allow, follows, blocks, hidden, notifs, mine, voted, feedA, feedF, popular, votes] = await Promise.all([
      supabase.from('profiles').select('id, username, avatar_path, is_verified, style_points, bio').eq('id', uid).maybeSingle(),
      supabase.from('user_settings').select('birth_year, interests, feed_pref, premium_until').eq('id', uid).maybeSingle(),
      supabase.rpc('get_post_allowance'),
      supabase.from('follows').select('followee_id').eq('follower_id', uid),
      supabase.from('blocks').select('blocked_id').eq('blocker_id', uid),
      supabase.from('hidden_posts').select('post_id').eq('user_id', uid),
      supabase.from('notifications').select('id, type, payload, read_at, created_at').order('created_at', { ascending: false }).limit(60),
      supabase.from('posts').select('id').eq('user_id', uid).in('status', ['active', 'ended']).order('created_at', { ascending: false }).limit(30),
      supabase.from('votes').select('post_id').eq('user_id', uid).order('created_at', { ascending: false }).limit(30),
      supabase.rpc('get_feed', { p_tab: 'for_you', p_exclude: [], p_limit: 40 }),
      supabase.rpc('get_feed', { p_tab: 'following', p_exclude: [], p_limit: 20 }),
      supabase.from('posts').select('id').eq('status', 'ended').order('total_votes', { ascending: false }).limit(20),
      supabase.from('votes').select('post_id', { count: 'exact', head: true }).eq('user_id', uid),
    ]);

    const ids = [
      ...new Set(
        [mine.data, voted.data?.map((v) => ({ id: v.post_id })), feedA.data, feedF.data, popular.data]
          .flatMap((rows) => (rows ?? []) as { id: string }[])
          .map((r) => r.id),
      ),
    ];
    const { posts, users } = await fetchPosts(ids);

    const p = prof.data as ProfileRow | null;
    const st = sett.data as SettingsRow | null;
    const a = (allow.data as { premium: boolean; free_left: number; credits: number; ads_left: number }[] | null)?.[0];
    const premium = !!a?.premium || (!!st?.premium_until && Date.parse(st.premium_until) > Date.now());

    const me: Me = anon
      ? {
          id: 'me', username: 'misafir', verified: false, premium: false, avatarColor: '#A39CA8', isGuest: true,
          setupDone: !!local.guestSetupDone, feedPref: local.feedPref ?? 'hepsi', interests: local.interests ?? [],
          stylePoints: 0, voteCount: votes.count ?? 0, notificationsEnabled: !!local.notificationsEnabled, credits: 0,
        }
      : {
          id: 'me', username: p?.username ?? '', verified: !!p?.is_verified, premium, avatarColor: colorFor(uid),
          avatarUri: publicUrl('avatars', p?.avatar_path), bio: p?.bio ?? undefined, isGuest: false, setupDone: !!st,
          feedPref: st?.feed_pref ?? 'hepsi', interests: st?.interests ?? [], birthYear: st?.birth_year,
          stylePoints: p?.style_points ?? 0, voteCount: votes.count ?? 0,
          notificationsEnabled: !!local.notificationsEnabled, credits: a?.credits ?? 0,
        };

    const next: AppState = {
      ...emptyState(),
      me,
      users,
      posts,
      notifications: ((notifs.data ?? []) as NotifRow[]).map(
        (n): AppNotification => ({
          id: n.id, type: NOTIF_TYPE[n.type] ?? 'system', text: notifText(n),
          postId: (n.payload?.post_id as string) ?? undefined, createdAt: Date.parse(n.created_at), read: !!n.read_at,
        }),
      ),
      following: (follows.data ?? []).map((r) => r.followee_id as string),
      blocked: (blocks.data ?? []).map((r) => r.blocked_id as string),
      hidden: (hidden.data ?? []).map((r) => r.post_id as string),
      freePosts: { day: today(), count: FREE_POSTS_PER_DAY - (a?.free_left ?? FREE_POSTS_PER_DAY) },
      adsWatched: { day: today(), count: MAX_ADS_PER_DAY - (a?.ads_left ?? MAX_ADS_PER_DAY) },
    };
    // Bu arada kullanıcı bir işlem yaptıysa iyimser güncellemeyi ezme; sonraki turda yenilenir
    if (busy.current === 0) dispatch({ type: 'set', state: next });
  }, [fetchPosts]);

  const safeSync = useCallback(() => sync().catch(() => {}), [sync]);

  /** Belirli paylaşımları yeniler (oy, yorum, bitirme sonrası). */
  const refreshPosts = useCallback(
    async (ids: string[]) => {
      const { posts, users } = await fetchPosts(ids);
      mutate((s) => {
        Object.assign(s.users, users);
        for (const p of posts) {
          const i = s.posts.findIndex((x) => x.id === p.id);
          if (i >= 0) s.posts[i] = p;
          else s.posts.unshift(p);
        }
      });
    },
    [fetchPosts, mutate],
  );

  /** İşlem sarmalayıcı: iyimser güncelleme yapılır, hata olursa geri alınır ve kullanıcıya söylenir. */
  const run = useCallback(
    async <T,>(fn: () => Promise<T>, rollback?: () => void): Promise<T | undefined> => {
      busy.current++;
      try {
        return await fn();
      } catch (e) {
        rollback?.();
        showToast(errorText(e), 'error');
        return undefined;
      } finally {
        busy.current--;
      }
    },
    [],
  );

  // Açılışta oturumu yükle
  useEffect(() => {
    safeSync().finally(() => setHydrated(true));
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        session.current = null;
        dispatch({ type: 'set', state: emptyState() });
      }
    });
    return () => data.subscription.unsubscribe();
  }, [safeSync]);

  // Uygulama açıkken periyodik yenileme
  useEffect(() => {
    if (!hydrated) return;
    let active = RNAppState.currentState === 'active' || RNAppState.currentState == null;
    const sub = RNAppState.addEventListener('change', (st) => {
      active = st === 'active';
      if (active) safeSync();
    });
    const t = setInterval(() => {
      if (active && session.current) safeSync();
    }, POLL_MS);
    return () => {
      clearInterval(t);
      sub.remove();
    };
  }, [hydrated, safeSync]);

  const actions = useMemo(() => {
    const uidOrThrow = () => {
      if (!session.current) throw new Error('not_authenticated');
      return session.current.uid;
    };
    const realId = (id: string) => (id === 'me' ? uidOrThrow() : id);

    return {
      startAsGuest() {
        mutate((s) => {
          s.me = {
            id: 'me', username: 'misafir', verified: false, premium: false, avatarColor: '#A39CA8', isGuest: true,
            setupDone: false, feedPref: 'hepsi', interests: [], stylePoints: 0, voteCount: 0, notificationsEnabled: false, credits: 0,
          };
        });
        run(async () => {
          const { error } = await supabase.auth.signInAnonymously();
          if (error) throw error;
        }).then(() => safeSync());
      },

      async sendCode(email: string): Promise<string | null> {
        const { error } = await supabase.auth.signInWithOtp({ email: email.trim().toLowerCase(), options: { shouldCreateUser: true } });
        return error ? errorText(error) : null;
      },

      async verifyCode(email: string, code: string): Promise<VerifyCodeResult> {
        const { data, error } = await supabase.auth.verifyOtp({ email: email.trim().toLowerCase(), token: code, type: 'email' });
        if (error || !data.user) return { error: errorText(error ?? new Error('invalid')) };
        const [{ data: prof }, { data: sett }] = await Promise.all([
          supabase.from('profiles').select('id').eq('id', data.user.id).maybeSingle(),
          supabase.from('user_settings').select('id').eq('id', data.user.id).maybeSingle(),
        ]);
        await safeSync();
        return { needsUsername: !prof, setupDone: !!sett };
      },

      /** Yalnızca mağaza inceleme hesabı için (EXPO_PUBLIC_REVIEW_EMAIL): e-posta kodu yerine şifre. */
      async passwordLogin(email: string, password: string): Promise<VerifyCodeResult> {
        const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
        if (error || !data.user) return { error: 'E-posta ya da şifre hatalı.' };
        const [{ data: prof }, { data: sett }] = await Promise.all([
          supabase.from('profiles').select('id').eq('id', data.user.id).maybeSingle(),
          supabase.from('user_settings').select('id').eq('id', data.user.id).maybeSingle(),
        ]);
        await safeSync();
        return { needsUsername: !prof, setupDone: !!sett };
      },

      async register(username: string): Promise<string | null> {
        try {
          const uid = uidOrThrow();
          const { data: free } = await supabase.rpc('username_available', { p_username: username });
          if (free === false) return 'Bu kullanıcı adı alınmış.';
          const { error } = await supabase.from('profiles').insert({ id: uid, username });
          if (error) return errorText(error);
          await safeSync();
          return null;
        } catch (e) {
          return errorText(e);
        }
      },

      completeSetup(p: { feedPref: FeedPref; interests: Category[]; birthYear: number }) {
        const me = ref.current.me;
        mutate((s) => {
          if (s.me) Object.assign(s.me, p, { setupDone: true });
        });
        if (!me || me.isGuest) {
          writeLocal({ guestSetupDone: true, feedPref: p.feedPref, interests: p.interests });
          return;
        }
        run(async () => {
          const uid = uidOrThrow();
          const { error } = me.setupDone
            ? await supabase.from('user_settings').update({ feed_pref: p.feedPref, interests: p.interests }).eq('id', uid)
            : await supabase.from('user_settings').insert({ id: uid, birth_year: p.birthYear, feed_pref: p.feedPref, interests: p.interests });
          if (error) throw error;
        });
      },

      setNotifications(on: boolean) {
        mutate((s) => { if (s.me) s.me.notificationsEnabled = on; });
        writeLocal({ notificationsEnabled: on });
      },

      setFeedPref(feedPref: FeedPref) {
        mutate((s) => { if (s.me) s.me.feedPref = feedPref; });
        if (ref.current.me?.isGuest) writeLocal({ feedPref });
        else run(async () => {
          const { error } = await supabase.from('user_settings').update({ feed_pref: feedPref }).eq('id', uidOrThrow());
          if (error) throw error;
        });
      },

      setInterests(interests: Category[]) {
        mutate((s) => { if (s.me) s.me.interests = interests; });
        if (ref.current.me?.isGuest) writeLocal({ interests });
        else run(async () => {
          const { error } = await supabase.from('user_settings').update({ interests }).eq('id', uidOrThrow());
          if (error) throw error;
        });
      },

      /** Profil fotoğrafı değişirse mavi tik askıya alınır (sunucuda trigger). */
      setAvatar(uri: string) {
        const wasVerified = !!ref.current.me?.verified;
        const prev = ref.current.me?.avatarUri;
        mutate((s) => {
          if (!s.me) return;
          s.me.avatarUri = uri;
          s.me.verified = false;
        });
        run(
          async () => {
            const uid = uidOrThrow();
            const path = `${uid}/avatar-${Date.now()}.jpg`;
            await uploadImage('avatars', path, uri, 400);
            const { error } = await supabase.from('profiles').update({ avatar_path: path }).eq('id', uid);
            if (error) throw error;
          },
          () => mutate((s) => { if (s.me) s.me.avatarUri = prev; }),
        );
        return wasVerified;
      },

      vote(postId: string, optionId: string): VoteResult {
        const s = ref.current;
        const me = s.me;
        if (!me || !session.current) return 'no_user';
        const post = s.posts.find((p) => p.id === postId);
        if (!post || post.status !== 'active' || Date.now() >= post.endsAt) return 'closed';
        if (post.authorId === 'me') return 'own';
        if (post.myVote) return 'already';
        if (me.isGuest && me.voteCount >= GUEST_VOTE_LIMIT) return 'guest_limit';

        mutate((st) => {
          const p = st.posts.find((x) => x.id === postId);
          const o = p?.options.find((x) => x.id === optionId);
          if (!p || !o || !st.me) return;
          p.myVote = optionId;
          o.votes += 1;
          st.me.voteCount += 1;
        });
        run(
          async () => {
            const { error } = await supabase.rpc('cast_vote', { p_option_id: optionId });
            if (error) throw error;
            await refreshPosts([postId]); // gerçek sayılar ve oy verenler
          },
          () =>
            mutate((st) => {
              const p = st.posts.find((x) => x.id === postId);
              const o = p?.options.find((x) => x.id === optionId);
              if (p) p.myVote = undefined;
              if (o) o.votes = Math.max(0, o.votes - 1);
              if (st.me) st.me.voteCount = Math.max(0, st.me.voteCount - 1);
            }),
        );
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
        const tmp = tempId();
        mutate((st) => {
          const p = st.posts.find((x) => x.id === postId);
          p?.comments.push({ id: tmp, authorId: 'me', text: body, optionId: p.myVote, createdAt: Date.now() });
        });
        run(
          async () => {
            const { error } = await supabase.from('comments').insert({ post_id: postId, body });
            if (error) throw error;
            await refreshPosts([postId]);
          },
          () =>
            mutate((st) => {
              const p = st.posts.find((x) => x.id === postId);
              if (p) p.comments = p.comments.filter((c) => c.id !== tmp);
            }),
        );
        return null;
      },

      async createPost(d: PostDraft): Promise<CreatePostResult> {
        const s = ref.current;
        const me = s.me;
        if (!me || me.isGuest || !session.current) return { error: 'Paylaşım yapmak için kayıt olmalısın.' };
        if (!selectAllowance(s).canPost) {
          return { error: 'Bugünkü ücretsiz anket hakların bitti. Yarın yeniden 2 hakkın olacak.', code: 'no_credits' };
        }
        const activeMine = s.posts.filter((p) => p.authorId === 'me' && p.status === 'active').length;
        if (!me.premium && activeMine >= FREE_ACTIVE_LIMIT) {
          return { error: `Aynı anda en fazla ${FREE_ACTIVE_LIMIT} aktif paylaşım açabilirsin. Birini bitir.` };
        }
        const q = d.question.trim();
        if (!q) return { error: 'Bir soru yaz.' };
        if (q.length > MAX_QUESTION) return { error: `Soru en fazla ${MAX_QUESTION} karakter olabilir.` };
        if (d.options.length < 2 || d.options.length > 4) return { error: 'En az 2, en fazla 4 fotoğraf ekle.' };
        const bad = moderateText(q);
        if (bad) return { error: bad };

        const uid = session.current.uid;
        busy.current++;
        let postId: string | undefined;
        try {
          const { data: row, error } = await supabase
            .from('posts')
            .insert({
              question: q, category: d.category, event: d.event ?? null, style: d.style,
              duration_min: d.durationMin, visibility: d.visibility, comments_enabled: d.commentsEnabled,
            })
            .select('id')
            .single();
          if (error) throw error;
          postId = row.id as string;

          for (let i = 0; i < d.options.length; i++) {
            // Fotoğraf isteğe bağlı: fotoğrafsız seçenek yalnızca yazıyla kaydedilir
            const uri = d.options[i].uri;
            const path = uri ? `${uid}/${postId}/${i}.jpg` : null;
            if (uri && path) await uploadImage('post-images', path, uri, 1080);
            const { error: oe } = await supabase
              .from('options')
              .insert({ post_id: postId, position: i, image_path: path, label: d.options[i].label.trim() || null });
            if (oe) throw oe;
          }
          const { error: pe } = await supabase.rpc('publish_post', { p_post_id: postId });
          if (pe) throw pe;
        } catch (e) {
          if (postId) {
            await supabase.storage.from('post-images').remove(d.options.map((_, i) => `${uid}/${postId}/${i}.jpg`)).catch(() => {});
            await supabase.rpc('discard_draft', { p_post_id: postId });
          }
          const msg = (e as { message?: string })?.message ?? '';
          return { error: errorText(e), code: msg.includes('no_credits') ? 'no_credits' : undefined };
        } finally {
          busy.current--;
        }
        await refreshPosts([postId]).catch(() => {});
        safeSync();
        return { id: postId };
      },

      endEarly(postId: string) {
        mutate((s, now) => {
          const p = s.posts.find((x) => x.id === postId);
          if (p) {
            p.status = 'ended';
            p.endsAt = now;
          }
        });
        run(async () => {
          const { error } = await supabase.rpc('end_post_early', { p_post_id: postId });
          if (error) throw error;
          await refreshPosts([postId]);
        }, () => refreshPosts([postId]).catch(() => {}));
      },

      extend(postId: string, minutes: number) {
        run(async () => {
          const { error } = await supabase.rpc('extend_post', { p_post_id: postId, p_minutes: minutes });
          if (error) throw error;
          await refreshPosts([postId]);
        });
      },

      setCommentsEnabled(postId: string, on: boolean) {
        mutate((s) => {
          const p = s.posts.find((x) => x.id === postId);
          if (p) p.commentsEnabled = on;
        });
        run(async () => {
          const { error } = await supabase.from('posts').update({ comments_enabled: on }).eq('id', postId);
          if (error) throw error;
        }, () => mutate((s) => {
          const p = s.posts.find((x) => x.id === postId);
          if (p) p.commentsEnabled = !on;
        }));
      },

      markWorn(postId: string, optionId: string) {
        mutate((s) => {
          const p = s.posts.find((x) => x.id === postId);
          if (p) p.wornOptionId = optionId;
        });
        run(async () => {
          const { error } = await supabase.from('posts').update({ worn_option_id: optionId }).eq('id', postId);
          if (error) throw error;
        });
      },

      deletePost(postId: string) {
        const post = ref.current.posts.find((p) => p.id === postId);
        mutate((s) => { s.posts = s.posts.filter((p) => p.id !== postId); });
        run(async () => {
          const uid = uidOrThrow();
          const { error } = await supabase.from('posts').delete().eq('id', postId);
          if (error) throw error;
          const n = post?.options.length ?? 4;
          await supabase.storage.from('post-images').remove(Array.from({ length: n }, (_, i) => `${uid}/${postId}/${i}.jpg`));
        }, () => safeSync());
      },

      toggleFollow(userId: string) {
        const following = ref.current.following.includes(userId);
        mutate((s) => {
          s.following = following ? s.following.filter((x) => x !== userId) : [...s.following, userId];
        });
        run(async () => {
          const uid = uidOrThrow();
          const { error } = following
            ? await supabase.from('follows').delete().eq('follower_id', uid).eq('followee_id', userId)
            : await supabase.from('follows').insert({ followee_id: userId });
          if (error) throw error;
        }, () => mutate((s) => {
          s.following = following ? [...s.following, userId] : s.following.filter((x) => x !== userId);
        }));
      },

      hidePost(postId: string) {
        mutate((s) => { if (!s.hidden.includes(postId)) s.hidden.push(postId); });
        run(async () => {
          const { error } = await supabase.from('hidden_posts').upsert({ post_id: postId }, { onConflict: 'user_id,post_id', ignoreDuplicates: true });
          if (error) throw error;
        });
      },

      report(postId: string, reason: string) {
        mutate((s) => { if (!s.hidden.includes(postId)) s.hidden.push(postId); });
        run(async () => {
          const { error } = await supabase.from('reports').insert({ target_type: 'post', target_id: postId, reason });
          if (error && !error.message.includes('duplicate')) throw error;
          await supabase.from('hidden_posts').upsert({ post_id: postId }, { onConflict: 'user_id,post_id', ignoreDuplicates: true });
        });
      },

      reportComment(postId: string, commentId: string) {
        mutate((s) => {
          const p = s.posts.find((x) => x.id === postId);
          if (p) p.comments = p.comments.filter((c) => c.id !== commentId);
        });
        run(async () => {
          const { error } = await supabase.from('reports').insert({ target_type: 'comment', target_id: commentId, reason: 'Yorum şikayeti' });
          if (error && !error.message.includes('duplicate')) throw error;
        });
      },

      reportUser(userId: string) {
        run(async () => {
          const { error } = await supabase.from('reports').insert({ target_type: 'profile', target_id: realId(userId), reason: 'Profil şikayeti' });
          if (error && !error.message.includes('duplicate')) throw error;
        });
      },

      block(userId: string) {
        const id = realId(userId);
        mutate((s) => {
          if (!s.blocked.includes(userId)) s.blocked.push(userId);
          s.following = s.following.filter((x) => x !== userId);
        });
        run(async () => {
          const { error } = await supabase.from('blocks').insert({ blocked_id: id });
          if (error && !error.message.includes('duplicate')) throw error;
        });
      },

      unblock(userId: string) {
        mutate((s) => { s.blocked = s.blocked.filter((x) => x !== userId); });
        run(async () => {
          const { error } = await supabase.from('blocks').delete().eq('blocker_id', uidOrThrow()).eq('blocked_id', userId);
          if (error) throw error;
          await safeSync();
        });
      },

      markAllRead() {
        if (!ref.current.notifications.some((n) => !n.read)) return;
        mutate((s) => { s.notifications.forEach((n) => { n.read = true; }); });
        run(async () => {
          const { error } = await supabase.from('notifications').update({ read_at: new Date().toISOString() }).is('read_at', null);
          if (error) throw error;
        });
      },

      // Ödeme, reklam ve yüz doğrulama servisleri bağlanana kadar canlı sürümde kapalı (FEATURES)
      closeRating(ratingId: string) {
        mutate((s) => {
          const r = s.ratings?.find((x) => x.id === ratingId);
          if (r && r.authorId === 'me') r.closed = true;
        });
      },
      setShowVoterName(on: boolean) {
        mutate((s) => {
          if (s.me) s.me.showVoterName = on;
        });
      },
      async demoSignIn(_provider: 'google' | 'apple' | 'phone'): Promise<string | null> {
        return 'Bu giriş yöntemi canlı sunucu bağlanınca açılır.';
      },
      deleteStory(storyId: string) {
        mutate((s) => {
          s.stories = (s.stories ?? []).filter((x) => !(x.id === storyId && x.authorId === 'me'));
        });
      },
      loadMore() {},
      claimTask(_taskId: string) {},
      toggleLike(postId: string) {
        mutate((s) => {
          const liked = s.likes ?? [];
          s.likes = liked.includes(postId) ? liked.filter((x) => x !== postId) : [...liked, postId];
        });
      },
      async addStory(_d: StoryDraft): Promise<string | null> {
        return 'Hikâye canlı sürümde henüz bağlı değil.';
      },

      /** Google ile giriş (Supabase OAuth + PKCE). Dönüş: null = başarılı, 'cancelled' = vazgeçildi, metin = hata. */
      async signInWithGoogle(): Promise<string | null | 'cancelled'> {
        const redirectTo = Linking.createURL('auth/callback');
        const { data, error } = await supabase.auth.signInWithOAuth({
          provider: 'google',
          options: { redirectTo, skipBrowserRedirect: true },
        });
        if (error || !data.url) return error?.message ?? 'Google girişi başlatılamadı.';
        const res = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
        if (res.type !== 'success') return 'cancelled';
        const code = new URL(res.url).searchParams.get('code');
        if (!code) return 'Google girişi tamamlanamadı.';
        const { error: exErr } = await supabase.auth.exchangeCodeForSession(code);
        return exErr ? exErr.message : null;
      },

      async signUp(_p: SignUpInput): Promise<string | null> {
        return 'Canlı sürümde kayıt henüz bağlı değil.';
      },
      async postStory(_postId: string): Promise<string | null> {
        return 'Hikâye canlı sürümde henüz bağlı değil.';
      },
      addRating(_caption: string, _photoUri?: string): string | null {
        return 'Kombin paylaşımı canlı sürümde henüz bağlı değil.';
      },
      rateItem(_ratingId: string, _n: number) {},

      startPremium() {
        showToast('Premium çok yakında!', 'info');
      },
      rewardAd(): boolean {
        return false;
      },
      buyPack(_packId: string) {
        showToast('Paketler çok yakında!', 'info');
      },
      verifyAttemptsLeft() {
        return 0;
      },
      recordVerification(_success: boolean) {},
      removeVerification() {},

      async loadProfile(userId: string): Promise<ProfileInfo> {
        const id = realId(userId);
        const [prof, followers, following, posts] = await Promise.all([
          supabase.from('profiles').select('id, username, avatar_path, is_verified, bio').eq('id', id).maybeSingle(),
          supabase.from('follows').select('followee_id', { count: 'exact', head: true }).eq('followee_id', id),
          supabase.from('follows').select('follower_id', { count: 'exact', head: true }).eq('follower_id', id),
          supabase.from('posts').select('id').eq('user_id', id).in('status', ['active', 'ended']).order('created_at', { ascending: false }).limit(60),
        ]);
        const loaded = await fetchPosts(((posts.data ?? []) as { id: string }[]).map((r) => r.id)).catch(() => ({ posts: [] as Post[], users: {} }));
        mutate((s) => {
          Object.assign(s.users, loaded.users);
          if (prof.data && userId !== 'me') s.users[id] = toUser(prof.data as ProfileRow);
          for (const p of loaded.posts) {
            const i = s.posts.findIndex((x) => x.id === p.id);
            if (i >= 0) s.posts[i] = p;
            else s.posts.push(p);
          }
        });
        return { followers: followers.count ?? 0, following: following.count ?? 0 };
      },

      async updateProfile(p: { username: string; bio: string }): Promise<string | null> {
        try {
          const uid = uidOrThrow();
          if (p.username !== ref.current.me?.username) {
            const { data: free } = await supabase.rpc('username_available', { p_username: p.username });
            if (free === false) return 'Bu kullanıcı adı alınmış.';
          }
          const { error } = await supabase.from('profiles').update({ username: p.username, bio: p.bio || null }).eq('id', uid);
          if (error) return errorText(error);
          mutate((s) => {
            if (!s.me) return;
            s.me.username = p.username;
            s.me.bio = p.bio;
          });
          return null;
        } catch (e) {
          return errorText(e);
        }
      },

      payVerification() {
        showToast('Mavi tik çok yakında!', 'info');
      },

      async refresh() {
        await safeSync();
      },

      async signOut() {
        await supabase.auth.signOut().catch(() => {});
        await AsyncStorage.removeItem(LOCAL_KEY).catch(() => {});
        session.current = null;
        dispatch({ type: 'set', state: emptyState() });
      },

      /** Hesabı kalıcı olarak siler: önce fotoğraflar, sonra hesap (veriler cascade ile). */
      async resetAll() {
        const cur = session.current;
        if (cur) {
          try {
            const { data: avatars } = await supabase.storage.from('avatars').list(cur.uid);
            if (avatars?.length) await supabase.storage.from('avatars').remove(avatars.map((f) => `${cur.uid}/${f.name}`));
            const { data: folders } = await supabase.storage.from('post-images').list(cur.uid);
            for (const f of folders ?? []) {
              const { data: files } = await supabase.storage.from('post-images').list(`${cur.uid}/${f.name}`);
              if (files?.length) await supabase.storage.from('post-images').remove(files.map((x) => `${cur.uid}/${f.name}/${x.name}`));
            }
          } catch {
            // Fotoğraf silme başarısız olsa da hesap silinir; artık dosyalar bakımda temizlenir
          }
          const { error } = await supabase.rpc('delete_my_account');
          if (error) {
            showToast(errorText(error), 'error');
            return;
          }
        }
        await supabase.auth.signOut().catch(() => {});
        await AsyncStorage.removeItem(LOCAL_KEY).catch(() => {});
        session.current = null;
        dispatch({ type: 'set', state: emptyState() });
      },
    };
  }, [fetchPosts, mutate, refreshPosts, run, safeSync]);

  return { state, hydrated, live: true, ...actions };
}

export type Category =
  // Kadın
  | 'elbise' | 'abiye' | 'tesettur' | 'topuklu' | 'kas_kirpik' | 'sac_renk' | 'ev_giyim'
  // Erkek
  | 'takim' | 'gomlek' | 'sakal' | 'erkek_sac' | 'kravat' | 'tiras'
  // Moda (herkes)
  | 'saat' | 'sneaker' | 'spor_giyim' | 'dis_giyim' | 'jean'
  // Moda
  | 'kombin' | 'ust' | 'ayakkabi' | 'canta' | 'taki' | 'gozluk'
  // Güzellik
  | 'makyaj' | 'sac' | 'tirnak' | 'cilt' | 'parfum' | 'dovme'
  // Yaşam
  | 'ev' | 'bitki' | 'yemek' | 'mekan' | 'seyahat' | 'doga' | 'dugun_nisan' | 'anne_bebek' | 'evcil' | 'hediye'
  // Teknoloji & Eğlence
  | 'teknoloji' | 'oyun' | 'eglence' | 'muzik' | 'kitap' | 'sanat'
  // Diğer
  | 'spor' | 'araba' | 'kariyer' | 'alisveris' | 'profil_foto' | 'isim' | 'diger';
export type EventTag = 'date' | 'dugun' | 'is' | 'gunluk' | 'gece' | 'tatil' | 'mezuniyet';
export type FeedPref = 'kadin' | 'erkek' | 'hepsi';
export type PostStyle = 'kadin' | 'erkek' | 'unisex';
export type Visibility = 'public' | 'followers';
export type FeedTab = 'forYou' | 'following';

export interface User {
  id: string;
  username: string;
  verified: boolean;
  premium: boolean;
  avatarColor: string;
  avatarUri?: string;
  stylist?: boolean;
  /** Marka hesabı (sponsorlu anketler) */
  brand?: boolean;
  city?: string;
  bio?: string;
}

export type Gender = 'kadin' | 'erkek' | 'diger';

export interface Me extends User {
  isGuest: boolean;
  setupDone: boolean;
  feedPref: FeedPref;
  interests: Category[];
  birthYear?: number;
  stylePoints: number;
  voteCount: number;
  notificationsEnabled: boolean;
  /** Satın alınan / reklamla kazanılan anket hakları (günlük ücretsiz haklar hariç) */
  credits: number;
  gender?: Gender;
  /** Yaşadığı il */
  city?: string;
  /** Oy verdiğinde adın görünsün mü (varsayılan: evet) */
  showVoterName?: boolean;
  /** Ödülü alınmış görevlerin kimlikleri */
  claimedTasks?: string[];
  /** Oy verme zamanları (görev dönemleri için) */
  votedAt?: number[];
  /** Puanlama zamanları (görev dönemleri için) */
  ratedAt?: number[];
  /** ISO tarih (YYYY-AA-GG); profilde gösterilmez, yalnızca yaş sınırı için */
  birthDate?: string;
  /** Mavi tik ücreti ödendi (doğrulama başarısız olursa tekrar ödenmez) */
  verifyPaid?: boolean;
}

/** Sponsorlu anket bilgisi (markalar için) */
export interface Sponsor {
  brand: string;
  color: string;
  /** Oy sonrası gösterilen buton metni */
  cta: string;
  /** Kullanıcıya teşvik (çekiliş, indirim kodu vb.) */
  reward?: string;
  /** Butonun açtığı adres (canlı sürüm) */
  url?: string;
  /** Tıklama takibi için kampanya (canlı sürüm) */
  campaignId?: string;
}

export interface DailyCounter {
  day: string;
  count: number;
}

export interface Option {
  id: string;
  label: string;
  /** Kullanıcının yüklediği fotoğraf */
  uri?: string;
  /** Örnek paylaşımlar için renkli yer tutucu */
  color?: string;
  emoji?: string;
  /** Üst bölgeyi (yüz) bulanıklaştır */
  blurTop?: boolean;
  votes: number;
  /** Simülasyon: topluluğun bu seçeneğe eğilimi */
  bias: number;
  /** Adı görünen (premium) oy verenler */
  namedVoters: string[];
}

export interface Comment {
  id: string;
  authorId: string;
  text: string;
  optionId?: string;
  createdAt: number;
}

export interface Post {
  id: string;
  authorId: string;
  question: string;
  category: Category;
  event?: EventTag;
  style: PostStyle;
  durationMin: number;
  createdAt: number;
  endsAt: number;
  status: 'active' | 'ended';
  options: Option[];
  myVote?: string;
  comments: Comment[];
  commentsEnabled: boolean;
  visibility: Visibility;
  extended: boolean;
  wornOptionId?: string;
  winnerId?: string;
  tie?: boolean;
  sponsor?: Sponsor;
  /** Anonim paylaşım: yazar gizli, profil açılmaz */
  anonymous?: boolean;
  /** Açıklama (isteğe bağlı) */
  caption?: string;
  /** Konum (örn. Kadıköy, İstanbul) */
  location?: string;
  /** Etiketlenen kullanıcı adları */
  tags?: string[];
}

export type NotificationType = 'result' | 'milestone' | 'won' | 'comment' | 'new_post' | 'badge' | 'system';

export interface AppNotification {
  id: string;
  type: NotificationType;
  text: string;
  postId?: string;
  createdAt: number;
  read: boolean;
}

export interface AppState {
  version: 1;
  me: Me | null;
  users: Record<string, User>;
  posts: Post[];
  notifications: AppNotification[];
  following: string[];
  hidden: string[];
  blocked: string[];
  verifyAttempts: DailyCounter;
  templateCursor: number;
  /** Bugün kullanılan ücretsiz anket hakları */
  freePosts: DailyCounter;
  /** Bugün izlenen ödüllü reklamlar */
  adsWatched: DailyCounter;
  /** Kullanılan sponsorlu anket şablonu sırası */
  sponsorCursor: number;
  /** Beni takip edenler (demo) */
  followers: string[];
  /** Hikâyeler (sonuç paylaşımları, +puan) */
  stories?: Story[];
  /** Beğenilen anketlerin kimlikleri */
  likes?: string[];
  /** Tek kombin puanlama (1–10) */
  ratings?: RatingItem[];
  /** Yerel hesaplar (demo: şifre girişi için; gerçek sürümde sunucuda) */
  accounts?: Account[];
  /** Kazanılmış ve puanı verilmiş rozetlerin kimlikleri (constants/badges.ts) */
  badges?: string[];
}

export type StoryFilter = 'none' | 'warm' | 'cool' | 'mono';

export interface StoryOverlay {
  id: string;
  text: string;
  /** 0–1 oranı (kanvas genişliği / yüksekliği) */
  x: number;
  y: number;
  size: number;
}

export interface StoryStroke {
  color: string;
  width: number;
  /** 0–1 oranlı noktalar */
  points: { x: number; y: number }[];
}

export interface StoryDraft {
  mediaUri?: string;
  /** Önceki anketin kimliği (anket hikâyesi) */
  postId?: string;
  overlays: StoryOverlay[];
  strokes: StoryStroke[];
  filter?: StoryFilter;
}

export interface Story {
  id: string;
  authorId: string;
  /** Anket hikâyesi (sonuç ya da önceki anket) */
  postId?: string;
  /** Kullanıcının kendi fotoğrafı */
  mediaUri?: string;
  overlays?: StoryOverlay[];
  strokes?: StoryStroke[];
  filter?: StoryFilter;
  points: number;
  createdAt: number;
}

export interface RatingItem {
  id: string;
  authorId: string;
  caption: string;
  /** kullanıcı id → 1–10 */
  scores: Record<string, number>;
  /** İsteğe bağlı kombin fotoğrafı */
  photoUri?: string;
  /** Puanlama bitirildi: yeni puan kabul edilmez */
  closed?: boolean;
  createdAt: number;
}

export interface Account {
  username: string;
  email: string;
  password: string;
}

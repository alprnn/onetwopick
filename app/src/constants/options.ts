import type { Category, EventTag, FeedPref, PostStyle } from '@/data/types';

export type CategoryGroup = 'kadin' | 'erkek' | 'moda' | 'guzellik' | 'yasam' | 'eglence' | 'diger';
/** Grup kime gösterilir: kadin / erkek; tanımsızsa herkese */
export type Audience = 'kadin' | 'erkek';

export const CATEGORY_GROUPS: { key: CategoryGroup; label: string; icon: string; audience?: Audience }[] = [
  { key: 'kadin', label: 'Kadın', icon: 'woman-outline', audience: 'kadin' },
  { key: 'erkek', label: 'Erkek', icon: 'man-outline', audience: 'erkek' },
  { key: 'moda', label: 'Moda (herkes)', icon: 'shirt-outline' },
  { key: 'guzellik', label: 'Güzellik & Bakım', icon: 'sparkles-outline' },
  { key: 'yasam', label: 'Yaşam', icon: 'home-outline' },
  { key: 'eglence', label: 'Teknoloji & Eğlence', icon: 'game-controller-outline' },
  { key: 'diger', label: 'Diğer', icon: 'apps-outline' },
];

export const CATEGORIES: { key: Category; label: string; group: CategoryGroup }[] = [
  { key: 'elbise', label: 'Elbise & Etek', group: 'kadin' },
  { key: 'abiye', label: 'Abiye & Gelinlik', group: 'kadin' },
  { key: 'tesettur', label: 'Tesettür Moda', group: 'kadin' },
  { key: 'topuklu', label: 'Topuklu & Babet', group: 'kadin' },
  { key: 'kas_kirpik', label: 'Kaş & Kirpik', group: 'kadin' },
  { key: 'sac_renk', label: 'Saç Rengi & Boya', group: 'kadin' },
  { key: 'ev_giyim', label: 'Pijama & Ev Giyimi', group: 'kadin' },
  { key: 'takim', label: 'Takım Elbise', group: 'erkek' },
  { key: 'gomlek', label: 'Gömlek & Polo', group: 'erkek' },
  { key: 'sakal', label: 'Sakal & Bıyık', group: 'erkek' },
  { key: 'erkek_sac', label: 'Erkek Saç Kesimi', group: 'erkek' },
  { key: 'kravat', label: 'Kravat & Papyon', group: 'erkek' },
  { key: 'tiras', label: 'Tıraş & Bakım', group: 'erkek' },
  { key: 'kombin', label: 'Kombin', group: 'moda' },
  { key: 'ust', label: 'Tişört & Üst', group: 'moda' },
  { key: 'ayakkabi', label: 'Ayakkabı', group: 'moda' },
  { key: 'canta', label: 'Çanta & Aksesuar', group: 'moda' },
  { key: 'dis_giyim', label: 'Mont & Kaban', group: 'moda' },
  { key: 'jean', label: 'Jean & Pantolon', group: 'moda' },
  { key: 'spor_giyim', label: 'Spor Giyim', group: 'moda' },
  { key: 'sneaker', label: 'Sneaker', group: 'moda' },
  { key: 'taki', label: 'Takı', group: 'moda' },
  { key: 'saat', label: 'Saat', group: 'moda' },
  { key: 'gozluk', label: 'Gözlük', group: 'moda' },
  { key: 'makyaj', label: 'Makyaj', group: 'guzellik' },
  { key: 'sac', label: 'Saç Modeli', group: 'guzellik' },
  { key: 'tirnak', label: 'Tırnak & Manikür', group: 'guzellik' },
  { key: 'cilt', label: 'Cilt Bakımı', group: 'guzellik' },
  { key: 'parfum', label: 'Parfüm', group: 'guzellik' },
  { key: 'dovme', label: 'Dövme & Piercing', group: 'guzellik' },
  { key: 'ev', label: 'Ev & Dekorasyon', group: 'yasam' },
  { key: 'bitki', label: 'Bitki & Bahçe', group: 'yasam' },
  { key: 'yemek', label: 'Yiyecek & İçecek', group: 'yasam' },
  { key: 'mekan', label: 'Kafe & Mekan', group: 'yasam' },
  { key: 'seyahat', label: 'Seyahat & Tatil', group: 'yasam' },
  { key: 'doga', label: 'Doğa & Kamp', group: 'yasam' },
  { key: 'dugun_nisan', label: 'Düğün & Nişan', group: 'yasam' },
  { key: 'anne_bebek', label: 'Anne & Bebek', group: 'yasam' },
  { key: 'evcil', label: 'Evcil Hayvan', group: 'yasam' },
  { key: 'hediye', label: 'Hediye', group: 'yasam' },
  { key: 'teknoloji', label: 'Yazılım & Teknoloji', group: 'eglence' },
  { key: 'oyun', label: 'Oyun', group: 'eglence' },
  { key: 'eglence', label: 'Film & Dizi', group: 'eglence' },
  { key: 'muzik', label: 'Müzik', group: 'eglence' },
  { key: 'kitap', label: 'Kitap', group: 'eglence' },
  { key: 'sanat', label: 'Sanat & Tasarım', group: 'eglence' },
  { key: 'spor', label: 'Spor & Fitness', group: 'diger' },
  { key: 'araba', label: 'Araba & Motor', group: 'diger' },
  { key: 'kariyer', label: 'Kariyer & Eğitim', group: 'diger' },
  { key: 'alisveris', label: 'Alışveriş', group: 'diger' },
  { key: 'profil_foto', label: 'Profil Fotoğrafı', group: 'diger' },
  { key: 'isim', label: 'İsim Bulma', group: 'diger' },
  { key: 'diger', label: 'Diğer', group: 'diger' },
];

export const EVENTS: { key: EventTag; label: string }[] = [
  { key: 'date', label: 'Date' },
  { key: 'dugun', label: 'Düğün' },
  { key: 'is', label: 'İş' },
  { key: 'gunluk', label: 'Günlük' },
  { key: 'gece', label: 'Gece dışarı' },
  { key: 'tatil', label: 'Tatil' },
  { key: 'mezuniyet', label: 'Mezuniyet' },
];

export const DURATIONS: { min: number; label: string }[] = [
  { min: 5, label: '5 dk' },
  { min: 10, label: '10 dk' },
  { min: 15, label: '15 dk' },
  { min: 30, label: '30 dk' },
  { min: 60, label: '1 saat' },
  { min: 180, label: '3 saat' },
  { min: 1440, label: '24 saat' },
];

export const FEED_PREFS: { key: FeedPref; label: string }[] = [
  { key: 'kadin', label: 'Kadın' },
  { key: 'erkek', label: 'Erkek' },
  { key: 'hepsi', label: 'Hepsi' },
];

export const STYLES: { key: PostStyle; label: string }[] = [
  { key: 'kadin', label: 'Kadın' },
  { key: 'erkek', label: 'Erkek' },
  { key: 'unisex', label: 'Herkes' },
];

export const categoryLabel = (k: Category) => CATEGORIES.find((c) => c.key === k)?.label ?? k;
export const eventLabel = (k?: EventTag) => (k ? EVENTS.find((e) => e.key === k)?.label ?? k : undefined);

export const LETTERS = ['A', 'B', 'C', 'D'];
export const MAX_QUESTION = 120;
export const MAX_LABEL = 40;
export const GUEST_VOTE_LIMIT = 10;
export const FREE_ACTIVE_LIMIT = 3;
export const MIN_VOTES = 10;
export const MAX_VERIFY_PER_DAY = 3;

// ---- Anket hakları (kredi) ----
/** Her gün ücretsiz verilen anket hakkı */
export const FREE_POSTS_PER_DAY = 2;
/** Bir ödüllü reklam karşılığı kazanılan hak */
export const AD_REWARD = 1;
/** Günde izlenebilecek en fazla ödüllü reklam */
export const MAX_ADS_PER_DAY = 5;
/** Ödüllü reklam süresi (saniye, demo) */
export const AD_SECONDS = 5;

export const CREDIT_PACKS: { id: string; credits: number; price: string; tag?: string }[] = [
  { id: 'p5', credits: 5, price: '29,99 ₺' },
  { id: 'p15', credits: 15, price: '69,99 ₺', tag: 'En popüler' },
  { id: 'p50', credits: 50, price: '179,99 ₺', tag: 'En avantajlı' },
];
export const PREMIUM_PRICE = '99,99 ₺/ay';
/** Mavi tik (yüz doğrulama) tek seferlik ücret. Mağaza fiyat kademesi: 49,99 ₺ */
export const VERIFY_PRICE = '49,99 ₺';
export const MAX_BIO = 150;

/** Türkiye'nin 81 ili (kayıtta seçilir). */
export const TURKISH_CITIES: string[] = ["Adana","Adıyaman","Afyonkarahisar","Ağrı","Aksaray","Amasya","Ankara","Antalya","Ardahan","Artvin","Aydın","Balıkesir","Bartın","Batman","Bayburt","Bilecik","Bingöl","Bitlis","Bolu","Burdur","Bursa","Çanakkale","Çankırı","Çorum","Denizli","Diyarbakır","Düzce","Edirne","Elazığ","Erzincan","Erzurum","Eskişehir","Gaziantep","Giresun","Gümüşhane","Hakkari","Hatay","Iğdır","Isparta","İstanbul","İzmir","Kahramanmaraş","Karabük","Karaman","Kars","Kastamonu","Kayseri","Kilis","Kırıkkale","Kırklareli","Kırşehir","Kocaeli","Konya","Kütahya","Malatya","Manisa","Mardin","Mersin","Muğla","Muş","Nevşehir","Niğde","Ordu","Osmaniye","Rize","Sakarya","Samsun","Siirt","Sinop","Sivas","Şanlıurfa","Şırnak","Tekirdağ","Tokat","Trabzon","Tunceli","Uşak","Van","Yalova","Yozgat","Zonguldak"];

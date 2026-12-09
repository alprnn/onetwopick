import { Asset } from 'expo-asset';
import { randInt, uid, weightedPick } from '@/lib/util';

import type { AppState, Category, Comment, EventTag, Option, Post, PostStyle, RatingItem, Sponsor, User } from './types';

/** Paketlenmiş örnek kombin görselleri (demo). */
const SAMPLE_URIS: string[] = [
  Asset.fromModule(require('../../assets/samples/s1.jpg')).uri,
  Asset.fromModule(require('../../assets/samples/s2.jpg')).uri,
  Asset.fromModule(require('../../assets/samples/s3.jpg')).uri,
  Asset.fromModule(require('../../assets/samples/s4.jpg')).uri,
  Asset.fromModule(require('../../assets/samples/s5.jpg')).uri,
  Asset.fromModule(require('../../assets/samples/s6.jpg')).uri,
  Asset.fromModule(require('../../assets/samples/s7.jpg')).uri,
  Asset.fromModule(require('../../assets/samples/s8.jpg')).uri,
];

/** Anahtara göre sabit bir örnek görsel seçer. */
function sampleUri(key: string): string {
  let h = 0;
  for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return SAMPLE_URIS[Math.abs(h) % SAMPLE_URIS.length];
}

export const SEED_USERS: User[] = [
  { id: 'u_elif', username: 'elif.k', verified: true, premium: false, avatarColor: '#E8336D', bio: 'Kararsızlığın kraliçesi 👑 · İstanbul' },
  { id: 'u_can', username: 'can_dev', verified: false, premium: false, avatarColor: '#3B5BA5', bio: 'Frontend dev · kahve + kod' },
  { id: 'u_zeynep', username: 'zeynepmakeup', verified: false, premium: false, avatarColor: '#9B5DE5', bio: 'Makyaj sanatçısı 💄 Randevu için DM' },
  { id: 'u_ayse', username: 'ayse.stil', verified: true, premium: true, stylist: true, avatarColor: '#F15BB5', bio: 'Stil danışmanı · Kombin önerileri her gün ✨' },
  { id: 'u_mert', username: 'mertt', verified: true, premium: false, avatarColor: '#00A6A6', bio: 'Sneaker koleksiyoncusu 👟' },
  { id: 'u_deniz', username: 'deniz_', verified: false, premium: true, avatarColor: '#F4A259', bio: 'Gezgin · çanta bağımlısı' },
  { id: 'u_ece', username: 'ece.ylmz', verified: true, premium: true, avatarColor: '#5C946E', bio: 'Moda öğrencisi · Ankara' },
  { id: 'u_berk', username: 'berkozz', verified: false, premium: false, avatarColor: '#33658A', bio: 'Konser, film, oyun 🎸' },
];

/** Örnek (kurgusal) marka hesapları — sponsorlu anket demosu için */
export const BRAND_USERS: User[] = [
  { id: 'b_lina', username: 'Lina Butik', verified: true, premium: false, brand: true, avatarColor: '#8E5572' },
  { id: 'b_nova', username: 'Nova Sneakers', verified: true, premium: false, brand: true, avatarColor: '#2B9348' },
  { id: 'b_kahve', username: 'Kahve Durağı', verified: true, premium: false, brand: true, avatarColor: '#6F4E37' },
  { id: 'b_glow', username: 'GlowLab Kozmetik', verified: true, premium: false, brand: true, avatarColor: '#D1495B' },
];

export interface Template {
  authorId: string;
  question: string;
  category: Category;
  event?: EventTag;
  style: PostStyle;
  durationMin: number;
  options: [label: string, color: string, emoji: string, bias: number][];
  sponsor?: Sponsor;
}

export const SPONSORED_TEMPLATES: Template[] = [
  {
    authorId: 'b_lina', question: 'Yeni sezon trençkotumuzun rengini sen seç!', category: 'kombin', style: 'kadin', durationMin: 1440,
    options: [['Bej', '#D6C3A5', '🧥', 1.5], ['Haki', '#6B705C', '🧥', 1.1], ['Siyah', '#22223B', '🧥', 1.2]],
    sponsor: { brand: 'Lina Butik', color: '#8E5572', cta: 'Koleksiyonu gör', reward: 'Oy verenler arasından 3 kişiye 500 ₺ hediye çeki' },
  },
  {
    authorId: 'b_nova', question: 'Yeni modelimiz hangi renkte çıksın?', category: 'ayakkabi', style: 'unisex', durationMin: 1440,
    options: [['Beyaz-yeşil', '#E9F5DB', '👟', 1.4], ['Full siyah', '#1B1B1E', '👟', 1.3]],
    sponsor: { brand: 'Nova Sneakers', color: '#2B9348', cta: 'Ön sipariş ver', reward: 'Kazanan renkte oy verenlere %15 indirim kodu' },
  },
  {
    authorId: 'b_kahve', question: 'Kış menümüze hangisi girsin?', category: 'yemek', style: 'unisex', durationMin: 1440,
    options: [['Kestaneli latte', '#A47148', '☕', 1.3], ['Tarçınlı mocha', '#5E3023', '🍫', 1.2], ['Salep', '#F3E9DC', '🥛', 1]],
    sponsor: { brand: 'Kahve Durağı', color: '#6F4E37', cta: 'Şubeleri gör', reward: 'Kazanan içecek ilk hafta 1 alana 1 bedava' },
  },
  {
    authorId: 'b_glow', question: 'Yeni ruj serimizin yıldızı hangisi olsun?', category: 'makyaj', style: 'kadin', durationMin: 1440,
    options: [['Gül kurusu', '#B5838D', '💄', 1.4], ['Mercan', '#F28482', '💄', 1.1], ['Vişne', '#7B1E3A', '💄', 1.2]],
    sponsor: { brand: 'GlowLab Kozmetik', color: '#D1495B', cta: 'Ürünü incele', reward: 'Oy verenlerden 10 kişiye seri hediye' },
  },
];

export const TEMPLATES: Template[] = [
  {
    authorId: 'u_elif', question: 'İlk date, şık bir restoran. Hangisi?', category: 'elbise', event: 'date', style: 'kadin', durationMin: 60,
    options: [['Siyah elbise', '#26222B', '👗', 1.8], ['Kot + blazer', '#3B5BA5', '🧥', 1]],
  },
  {
    authorId: 'u_can', question: 'Yarın iş görüşmem var. Gömlek mi, tişört + ceket mi?', category: 'gomlek', event: 'is', style: 'erkek', durationMin: 180,
    options: [['Beyaz gömlek', '#E9ECEF', '👔', 1.6], ['Tişört + ceket', '#4A4E69', '🧥', 1]],
  },
  {
    authorId: 'u_zeynep', question: 'Kuzenimin düğünü için ruj rengi?', category: 'makyaj', event: 'dugun', style: 'kadin', durationMin: 180,
    options: [['Kırmızı ruj', '#C8102E', '💄', 1.4], ['Nude ruj', '#C99A86', '💋', 1.2], ['Bordo', '#6D1A36', '💄', 0.9]],
  },
  {
    authorId: 'u_ece', question: 'Mezuniyet saçı: topuz mu dalgalı mı?', category: 'sac', event: 'mezuniyet', style: 'kadin', durationMin: 1440,
    options: [['Topuz', '#B08968', '💇‍♀️', 1], ['Dalgalı açık', '#7F5539', '💁‍♀️', 1.3]],
  },
  {
    authorId: 'u_mert', question: 'Hafta sonu kahve için hangi ayakkabı?', category: 'ayakkabi', event: 'gunluk', style: 'unisex', durationMin: 60,
    options: [['Beyaz sneaker', '#F1F3F5', '👟', 1.5], ['Loafer', '#5E3023', '👞', 1]],
  },
  {
    authorId: 'u_deniz', question: 'Cumartesi gecesi için hangi çanta?', category: 'canta', event: 'gece', style: 'kadin', durationMin: 180,
    options: [['Mini çanta', '#FFB4A2', '👛', 1.2], ['Zincir askılı', '#22223B', '👜', 1.4], ['Clutch', '#D4A373', '💼', 0.8], ['Hasır çanta', '#E9C46A', '🧺', 0.5]],
  },
  {
    authorId: 'u_berk', question: 'Tatilde akşam yemeği: şort mu keten pantolon mu?', category: 'kombin', event: 'tatil', style: 'erkek', durationMin: 180,
    options: [['Şort + gömlek', '#90BE6D', '🩳', 0.9], ['Keten pantolon', '#EDE0D4', '👖', 1.5]],
  },
  {
    authorId: 'u_mert', question: 'Ofis için hangi saat daha şık?', category: 'saat', event: 'is', style: 'erkek', durationMin: 1440,
    options: [['Deri kordon', '#6F4518', '⌚', 1.3], ['Metal kordon', '#ADB5BD', '⌚', 1.1]],
  },
  {
    authorId: 'u_ayse', question: 'Gece makyajı: smokey mi kedi gözü mü?', category: 'makyaj', event: 'gece', style: 'kadin', durationMin: 60,
    options: [['Smokey', '#343A40', '🖤', 1.1], ['Kedi gözü', '#F28482', '🐱', 1.2]],
  },
  {
    authorId: 'u_can', question: 'Arkadaşımın düğünü: lacivert mi gri takım mı?', category: 'takim', event: 'dugun', style: 'erkek', durationMin: 1440,
    options: [['Lacivert', '#1D3557', '🤵', 1.7], ['Gri', '#8D99AE', '🤵‍♂️', 1]],
  },
  {
    authorId: 'u_berk', question: 'Konser için hangi tişört?', category: 'ust', event: 'gece', style: 'unisex', durationMin: 180,
    options: [['Siyah basic', '#212529', '👕', 1], ['Grafik baskı', '#F77F00', '🎸', 1.2], ['Vintage band', '#6A994E', '🤘', 1.4]],
  },
  {
    authorId: 'u_ece', question: 'Pazar brunch için hangisi?', category: 'kombin', event: 'gunluk', style: 'kadin', durationMin: 60,
    options: [['Çiçekli elbise', '#FFAFCC', '🌸', 1.3], ['Keten takım', '#E9EDC9', '🌿', 1.1]],
  },
  {
    authorId: 'u_elif', question: 'Sakal: kısa mı, temiz tıraş mı? (Sevgilim için soruyorum 😄)', category: 'sakal', event: 'gunluk', style: 'erkek', durationMin: 180,
    options: [['Kısa sakal', '#7F5539', '🧔', 1.6], ['Temiz tıraş', '#FFE8D6', '👨', 1]],
  },
  {
    authorId: 'u_ayse', question: 'Mezuniyet balosu: saten mi payetli mi?', category: 'abiye', event: 'mezuniyet', style: 'kadin', durationMin: 1440,
    options: [['Saten', '#CDB4DB', '✨', 1.2], ['Payetli', '#FFD60A', '💃', 1.2]],
  },
  {
    authorId: 'u_can', question: 'Yeni laptop alacağım, yazılım için hangisi?', category: 'teknoloji', event: 'is', style: 'unisex', durationMin: 180,
    options: [['MacBook', '#ADB5BD', '💻', 1.4], ['Windows laptop', '#1D3557', '🖥️', 1.1]],
  },
  {
    authorId: 'u_berk', question: 'Telefon değiştiriyorum: iPhone mu Android mi?', category: 'teknoloji', event: 'gunluk', style: 'unisex', durationMin: 1440,
    options: [['iPhone', '#212529', '📱', 1.3], ['Android', '#3DDC84', '🤖', 1.2]],
  },
  {
    authorId: 'u_mert', question: 'İlk projem için hangi dili öğreneyim?', category: 'teknoloji', style: 'unisex', durationMin: 1440,
    options: [['Python', '#FFD43B', '🐍', 1.5], ['JavaScript', '#F7DF1E', '⚡', 1.3], ['Java', '#B07219', '☕', 0.7]],
  },
  {
    authorId: 'u_zeynep', question: 'Pazar kahvaltısı: serpme mi menemen mi?', category: 'yemek', event: 'gunluk', style: 'unisex', durationMin: 60,
    options: [['Serpme kahvaltı', '#F4A259', '🍳', 1.4], ['Menemen', '#E63946', '🍅', 1.1]],
  },
  {
    authorId: 'u_elif', question: 'Date için hangi restoran?', category: 'yemek', event: 'date', style: 'unisex', durationMin: 180,
    options: [['İtalyan', '#2A9D8F', '🍝', 1.3], ['Sushi', '#264653', '🍣', 1.2], ['Steakhouse', '#6D2E46', '🥩', 0.9]],
  },
  {
    authorId: 'u_deniz', question: 'Sabah kahvesi: filtre mi latte mi?', category: 'yemek', event: 'gunluk', style: 'unisex', durationMin: 60,
    options: [['Filtre kahve', '#3E2723', '☕', 1.1], ['Latte', '#D7B49E', '🥛', 1.4]],
  },
  {
    authorId: 'u_ece', question: 'Hangi profil fotoğrafını koyayım?', category: 'profil_foto', style: 'unisex', durationMin: 180,
    options: [['Gülümseyen', '#FFC8DD', '😊', 1.4], ['Ciddi', '#BDE0FE', '😎', 1.1], ['Siyah beyaz', '#6C757D', '📷', 1]],
  },
  {
    authorId: 'u_zeynep', question: 'Bu hafta oje rengi?', category: 'tirnak', style: 'kadin', durationMin: 180,
    options: [['Kırmızı', '#D00000', '💅', 1.3], ['Nude', '#E7C6B5', '💅', 1.2], ['Lila', '#C8B6FF', '💅', 0.9]],
  },
  {
    authorId: 'u_can', question: 'Kuracağım girişimin adı hangisi olsun?', category: 'isim', style: 'unisex', durationMin: 1440,
    options: [['Nova', '#3A86FF', '🚀', 1.2], ['Pusula', '#2A9D8F', '🧭', 1.3]],
  },
  {
    authorId: 'u_deniz', question: 'Cumartesi kahvaltısı için hangi mekan?', category: 'mekan', event: 'gunluk', style: 'unisex', durationMin: 180,
    options: [['Boğaz kenarı', '#0077B6', '🌊', 1.4], ['Bahçeli kafe', '#80B918', '🌿', 1.1]],
  },
  {
    authorId: 'u_berk', question: 'Sıradaki kitabım hangisi?', category: 'kitap', style: 'unisex', durationMin: 1440,
    options: [['Bilim kurgu', '#3C096C', '🪐', 1.3], ['Polisiye', '#343A40', '🔍', 1.2], ['Klasik', '#9C6644', '📚', 1]],
  },
  {
    authorId: 'u_ayse', question: 'Günlük kullanım için hangi gözlük?', category: 'gozluk', style: 'unisex', durationMin: 180,
    options: [['Yuvarlak', '#BC6C25', '👓', 1.3], ['Kare', '#212529', '🕶️', 1.2]],
  },
  {
    authorId: 'u_ece', question: 'Salona hangi koltuk rengi?', category: 'ev', style: 'unisex', durationMin: 1440,
    options: [['Bej', '#E3D5CA', '🛋️', 1.4], ['Yeşil kadife', '#386641', '🛋️', 1.2], ['Gri', '#8D99AE', '🛋️', 0.9]],
  },
  {
    authorId: 'u_deniz', question: 'Yaz tatili: Kaş mı Bozcaada mı?', category: 'seyahat', event: 'tatil', style: 'unisex', durationMin: 1440,
    options: [['Kaş', '#0096C7', '🏖️', 1.3], ['Bozcaada', '#E9C46A', '🍇', 1.2]],
  },
  {
    authorId: 'u_mert', question: 'Spora yeni başlıyorum: salon mu pilates mi?', category: 'spor', style: 'unisex', durationMin: 180,
    options: [['Fitness salonu', '#343A40', '🏋️', 1.2], ['Pilates', '#F4ACB7', '🧘', 1.3]],
  },
  {
    authorId: 'u_elif', question: 'Sevgilime yıldönümü hediyesi?', category: 'hediye', event: 'date', style: 'unisex', durationMin: 180,
    options: [['Saat', '#6F4518', '⌚', 1.1], ['Parfüm', '#CDB4DB', '🧴', 1.3], ['Konser bileti', '#7209B7', '🎫', 1.4]],
  },
  {
    authorId: 'u_ayse', question: 'Kış için hangi parfüm notası?', category: 'parfum', style: 'kadin', durationMin: 1440,
    options: [['Vanilya', '#F3E5AB', '🍦', 1.4], ['Odunsu', '#7F5539', '🌲', 1.1]],
  },
  {
    authorId: 'u_berk', question: 'Bu akşam ne izleyelim?', category: 'eglence', style: 'unisex', durationMin: 60,
    options: [['Korku filmi', '#212529', '👻', 1], ['Komedi', '#FFD166', '😂', 1.3], ['Yeni dizi', '#3A86FF', '📺', 1.2]],
  },
  {
    authorId: 'u_can', question: 'Hafta sonu hangi oyuna başlayayım?', category: 'oyun', style: 'unisex', durationMin: 180,
    options: [['Açık dünya RPG', '#2D6A4F', '🗡️', 1.3], ['Takım FPS', '#D00000', '🎯', 1.1]],
  },
  {
    authorId: 'u_mert', question: 'İlk arabam: hatchback mi SUV mu?', category: 'araba', style: 'unisex', durationMin: 1440,
    options: [['Hatchback', '#E63946', '🚗', 1.2], ['SUV', '#1D3557', '🚙', 1.3]],
  },
  {
    authorId: 'u_zeynep', question: 'Yavru kedimin adı ne olsun?', category: 'evcil', style: 'unisex', durationMin: 180,
    options: [['Pamuk', '#F8F9FA', '🐱', 1.3], ['Fıstık', '#DDA15E', '🐈', 1.2], ['Duman', '#6C757D', '🐈‍⬛', 1]],
  },
  {
    authorId: 'u_ece', question: 'Bayram için hangi tesettür kombini?', category: 'tesettur', style: 'kadin', durationMin: 180,
    options: [['Pudra takım', '#F1C0B9', '🧕', 1.3], ['Haki ferace', '#6B705C', '🧥', 1.1]],
  },
  {
    authorId: 'u_berk', question: 'Berbere gidiyorum: hangi kesim?', category: 'erkek_sac', style: 'erkek', durationMin: 60,
    options: [['Kısa fade', '#495057', '💈', 1.4], ['Uzun üst', '#7F5539', '💇‍♂️', 1.1], ['Buzz cut', '#ADB5BD', '✂️', 0.8]],
  },
  {
    authorId: 'u_can', question: 'Konser için hangi tişört?', category: 'ust', event: 'gece', style: 'unisex', durationMin: 120,
    options: [['Siyah baskılı', '#26222B', '🖤', 1.2], ['Kırmızı oversize', '#E11D48', '🔴', 1.1]],
  },
  {
    authorId: 'u_berk', question: 'Hafta sonu kahve için hangi ayakkabı?', category: 'ayakkabi', event: 'gunluk', style: 'unisex', durationMin: 240,
    options: [['Beyaz sneaker', '#F1F1F4', '👟', 1.3], ['Deri bot', '#5C3A21', '🥾', 1]],
  },
  {
    authorId: 'u_ece', question: 'İş için hangi çanta?', category: 'canta', event: 'is', style: 'kadin', durationMin: 720,
    options: [['Siyah deri', '#1B1B1F', '👜', 1.2], ['Bordo sırt çantası', '#7A1F2B', '🎒', 1]],
  },
  {
    authorId: 'u_mert', question: 'Yaz tatili için hangi gözlük?', category: 'gozluk', event: 'tatil', style: 'unisex', durationMin: 360,
    options: [['Aviator', '#C9A227', '🕶️', 1.1], ['Yuvarlak', '#6B4F3A', '👓', 1]],
  },
  {
    authorId: 'u_elif', question: 'Düğün için hangi saat?', category: 'saat', event: 'dugun', style: 'kadin', durationMin: 480,
    options: [['Altın kadran', '#D4AF37', '⌚', 1.2], ['Gümüş kordon', '#B8BCC6', '⌚', 1]],
  },
  {
    authorId: 'u_ayse', question: 'Ofis için hangi pantolon?', category: 'jean', event: 'is', style: 'erkek', durationMin: 300,
    options: [['Lacivert kumaş', '#1D2B4F', '👖', 1.2], ['Bej chino', '#C8B38A', '👖', 1]],
  },
];

const CANNED_COMMENTS = [
  'Bu çok yakışır, kesinlikle bu!',
  'Renk daha canlı duruyor 👌',
  'Etkinliğe daha uygun bence.',
  'Aksesuarla tamamlarsan harika olur.',
  'İkisi de güzel ama bu daha sen gibi.',
  'Ayakkabıyla uyumu çok iyi.',
  'Bu daha şık ve rahat görünüyor.',
  'Akşam ışığında bu çok güzel durur ✨',
];

const GENERIC_COMMENTS = [
  'Kesinlikle bu, düşünmeden seç!',
  'Ben de aynısını seçerdim 👌',
  'İkisi de iyi ama bu bir tık önde.',
  'Bunu dene, pişman olmazsın.',
  'Tecrübeyle söylüyorum, bu daha iyi.',
  'Zor seçim ama bence bu ✨',
];

const STYLE_CATEGORIES: Category[] = [
  'kombin', 'makyaj', 'sac', 'ayakkabi', 'canta', 'ust', 'elbise', 'abiye', 'tesettur', 'topuklu', 'takim', 'gomlek',
  'kravat', 'dis_giyim', 'jean', 'spor_giyim', 'sneaker', 'taki', 'saat', 'gozluk',
];

export const randomComment = (category?: Category) => {
  const list = category && !STYLE_CATEGORIES.includes(category) ? GENERIC_COMMENTS : CANNED_COMMENTS;
  return list[randInt(0, list.length - 1)];
};

export function simVoteInto(post: Post, users: User[]) {
  const opt = weightedPick(post.options, (o) => o.bias);
  opt.votes += 1;
  if (Math.random() < 0.25) {
    const already = new Set(post.options.flatMap((o) => o.namedVoters));
    const candidates = users.filter((u) => u.id !== post.authorId && !already.has(u.id));
    if (candidates.length) opt.namedVoters.push(candidates[randInt(0, candidates.length - 1)].id);
  }
  return opt;
}

export function closeResult(post: Post) {
  const total = post.options.reduce((s, o) => s + o.votes, 0);
  const max = Math.max(...post.options.map((o) => o.votes));
  const winners = post.options.filter((o) => o.votes === max);
  if (total === 0) return { winnerId: undefined, tie: false };
  if (winners.length > 1) return { winnerId: undefined, tie: true };
  return { winnerId: winners[0].id, tie: false };
}

export function makePost(t: Template, now: number, elapsedMin: number, preVotes: number): Post {
  const createdAt = now - elapsedMin * 60000;
  const options: Option[] = t.options.map(([label, color, emoji, bias]) => ({
    id: uid(), label, color, emoji, bias, votes: 0, namedVoters: [], uri: sampleUri(t.question + label),
  }));
  const post: Post = {
    id: uid(),
    authorId: t.authorId,
    question: t.question,
    category: t.category,
    event: t.event,
    style: t.style,
    durationMin: t.durationMin,
    createdAt,
    endsAt: createdAt + t.durationMin * 60000,
    status: 'active',
    options,
    comments: [],
    commentsEnabled: true,
    visibility: 'public',
    extended: false,
    sponsor: t.sponsor,
  };
  for (let i = 0; i < preVotes; i++) simVoteInto(post, SEED_USERS);
  const nComments = Math.min(randInt(0, 4), Math.floor(preVotes / 8));
  for (let i = 0; i < nComments; i++) {
    const opt = weightedPick(post.options, (o) => o.bias);
    const author = SEED_USERS[randInt(0, SEED_USERS.length - 1)];
    if (author.id === t.authorId) continue;
    const c: Comment = {
      id: uid(), authorId: author.id, text: randomComment(t.category), optionId: opt.id,
      createdAt: createdAt + randInt(1, Math.max(1, elapsedMin)) * 30000,
    };
    post.comments.push(c);
  }
  if (post.endsAt <= now) {
    post.status = 'ended';
    Object.assign(post, closeResult(post));
  }
  return post;
}

export function createInitialState(now = Date.now()): AppState {
  const users = Object.fromEntries([...SEED_USERS, ...BRAND_USERS].map((u) => [u.id, u]));
  const posts: Post[] = [];
  // İlk iki sponsorlu anket aktif başlar, geri kalanlar sırayla gelir
  // 10–13. şablonlar bitmiş başlar (Keşfet ve "en çok oylananlar" için), diğerleri aktif
  const ENDED = new Set([10, 11, 12, 13]);
  const AGES = [1, 3, 6, 12, 2, 25, 40, 90, 4, 200];
  TEMPLATES.forEach((t, i) => {
    if (ENDED.has(i)) {
      posts.push(makePost(t, now, t.durationMin + randInt(30, 600), randInt(60, 260)));
      return;
    }
    const elapsed = Math.max(0, Math.min(t.durationMin - 8, AGES[i] ?? randInt(1, 20)));
    posts.push(makePost(t, now, elapsed, randInt(3, 15) + elapsed * 2));
  });
  return {
    version: 1,
    me: null,
    users,
    posts,
    notifications: [],
    following: ['u_ayse'],
    hidden: [],
    blocked: [],
    verifyAttempts: { day: '', count: 0 },
    templateCursor: 0,
    freePosts: { day: '', count: 0 },
    adsWatched: { day: '', count: 0 },
    sponsorCursor: 2,
    followers: ['u_elif', 'u_mert', 'u_ece'],
    stories: [],
    ratings: SEED_RATINGS(),
    accounts: [],
  };
}

/** Demo: tek kombin puanlama örnekleri */
export function SEED_RATINGS(): RatingItem[] {
  const items: RatingItem[] = [
    { id: 'rt1', authorId: 'u_ayse', caption: 'Beyaz gömlek, lacivert kumaş pantolon, sade loafer', scores: { u_elif: 8, u_mert: 7, u_ece: 9 }, createdAt: Date.now() - 3600000 },
    { id: 'rt2', authorId: 'u_mert', caption: 'Oversize hoodie + kargo pantolon + beyaz sneaker', scores: { u_ayse: 6, u_ece: 8 }, createdAt: Date.now() - 7200000 },
    { id: 'rt3', authorId: 'u_ece', caption: 'Siyah deri ceket, beyaz tişört, düz jean', scores: { u_ayse: 9, u_elif: 9, u_mert: 7 }, createdAt: Date.now() - 10800000 },
    { id: 'rt4', authorId: 'u_berk', caption: 'Kahverengi süet ceket, krem kazak, koyu kot pantolon', scores: {u_ayse:8,u_can:7,u_elif:8}, createdAt: Date.now() - 7200000 },
    { id: 'rt5', authorId: 'u_can', caption: 'Haki kargo pantolon, siyah tişört, beyaz spor ayakkabı', scores: {u_mert:7,u_ece:6,u_berk:8}, createdAt: Date.now() - 9000000 },
    { id: 'rt6', authorId: 'u_elif', caption: 'Çiçek desenli midi elbise, beyaz sandalet, küçük çanta', scores: {u_ayse:9,u_mert:8,u_can:9}, createdAt: Date.now() - 10800000 },
    { id: 'rt7', authorId: 'u_mert', caption: 'Lacivert takım elbise, açık mavi gömlek, kahverengi oxford', scores: {u_ece:8,u_elif:7,u_berk:9}, createdAt: Date.now() - 12600000 },
    { id: 'rt8', authorId: 'u_ece', caption: 'Bej trençkot, siyah balıkçı yaka, düz kot', scores: {u_ayse:7,u_elif:8,u_can:6}, createdAt: Date.now() - 14400000 },
    { id: 'rt9', authorId: 'u_berk', caption: 'Bordo kazak, gri pantolon, siyah bot', scores: {u_mert:8,u_ece:9,u_elif:7}, createdAt: Date.now() - 16200000 },
    { id: 'rt10', authorId: 'u_ayse', caption: 'Beyaz keten gömlek, bej şort, espadril', scores: {u_can:8,u_berk:7,u_ece:9}, createdAt: Date.now() - 18000000 },
    { id: 'rt11', authorId: 'u_can', caption: 'Siyah deri bomber, gri eşofman altı, beyaz sneaker', scores: {u_elif:6,u_ayse:7,u_mert:8}, createdAt: Date.now() - 19800000 },
    { id: 'rt12', authorId: 'u_ece', caption: 'Yeşil kaban, bej kazak, kahverengi çizme', scores: {u_berk:8,u_mert:7,u_can:8}, createdAt: Date.now() - 21600000 },
    { id: 'rt13', authorId: 'u_mert', caption: 'Gri hoodie, siyah jean, beyaz spor ayakkabı', scores: {u_ayse:6,u_elif:7,u_ece:8}, createdAt: Date.now() - 23400000 },
  ];
  return items.map((r, i) => ({ ...r, photoUri: SAMPLE_URIS[i % SAMPLE_URIS.length] }));
}

/** Eski sürümde kaydedilmiş durumu yeni alanlarla tamamlar. */
export function migrateState(s: AppState): AppState {
  s.freePosts ??= { day: '', count: 0 };
  s.adsWatched ??= { day: '', count: 0 };
  s.sponsorCursor ??= 0;
  s.stories ??= [];
  s.ratings ??= SEED_RATINGS();
  for (const r of SEED_RATINGS()) {
    const ex = s.ratings?.find((x) => x.id === r.id);
    if (!ex) s.ratings?.push(r);
    else if (!ex.photoUri) ex.photoUri = r.photoUri;
  }
  // Eski kayıtlı seçeneklere de örnek görsel ekle
  for (const p of s.posts) for (const o of p.options) o.uri ??= sampleUri(p.question + o.label);
  s.accounts ??= [];
  s.followers ??= ['u_elif', 'u_mert', 'u_ece'];
  for (const u of SEED_USERS) if (s.users[u.id]) s.users[u.id].bio ??= u.bio;
  for (const u of BRAND_USERS) s.users[u.id] ??= u;
  if (s.me) s.me.credits ??= 0;
  return s;
}

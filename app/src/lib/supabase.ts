/**
 * Supabase istemcisi.
 *
 * EXPO_PUBLIC_SUPABASE_URL ve EXPO_PUBLIC_SUPABASE_ANON_KEY tanımlıysa uygulama
 * canlı sunucuyla çalışır (LIVE). Tanımlı değilse cihaz içi demo modunda açılır.
 * Anahtarlar mobile/.env dosyasına (yerel) ve EAS / Vercel ortam değişkenlerine yazılır.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

if (Platform.OS !== 'web') {
  // React Native'de URL API'si eksik; Supabase istemcisi için gerekli
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require('react-native-url-polyfill/auto');
}

const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

export const LIVE = !!(url && anonKey);

export const supabase: SupabaseClient = LIVE
  ? createClient(url, anonKey, {
      auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    })
  : (null as unknown as SupabaseClient);

// Uygulama ön plandayken oturum yenilenir (Supabase'in önerdiği kurulum)
if (LIVE && Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}

export const publicUrl = (bucket: 'post-images' | 'avatars', path?: string | null) =>
  path ? `${url}/storage/v1/object/public/${bucket}/${path}` : undefined;

/** Sunucu hata kodlarını kullanıcıya gösterilecek Türkçe metne çevirir. */
export function errorText(e: unknown): string {
  const msg = (e as { message?: string })?.message ?? String(e);
  const map: Record<string, string> = {
    already_voted: 'Bu paylaşıma zaten oy verdin.',
    own_post: 'Kendi paylaşımına oy veremezsin.',
    post_closed: 'Bu oylama sona erdi.',
    guest_limit: 'Misafir oy hakkın doldu. Devam etmek için kayıt ol.',
    not_allowed: 'Bu işlem için yetkin yok.',
    no_credits: 'Anket hakkın kalmadı.',
    active_post_limit: 'Aynı anda en fazla 3 aktif paylaşım açabilirsin.',
    text_not_allowed: 'Metin topluluk kurallarına uymuyor. Seçeneği değerlendir, kişiyi değil.',
    invalid_options: 'En az 2, en fazla 4 fotoğraf ekle.',
    results_hidden: 'Sonuçları görmek için önce oy ver.',
    'Failed to fetch': 'İnternet bağlantını kontrol et.',
    'Network request failed': 'İnternet bağlantını kontrol et.',
  };
  for (const k of Object.keys(map)) if (msg.includes(k)) return map[k];
  if (msg.includes('duplicate key') && msg.includes('username')) return 'Bu kullanıcı adı alınmış.';
  if (msg.includes('Token has expired') || msg.includes('invalid')) return 'Kod hatalı ya da süresi dolmuş.';
  if (msg.includes('rate limit')) return 'Çok fazla deneme yaptın. Biraz sonra tekrar dene.';
  return 'Bir şeyler ters gitti. Tekrar dener misin?';
}

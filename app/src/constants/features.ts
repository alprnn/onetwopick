import { LIVE } from '@/lib/supabase';

/**
 * Özellik anahtarları. Canlı sürümde, arkasında gerçek servis olmayan
 * özellikler gizlenir (mağaza incelemesi çalışmayan buton kabul etmez).
 *
 *  payments    → App Store / Google Play satın alma (RevenueCat) bağlanınca açılır
 *  ads         → AdMob ödüllü reklam bağlanınca açılır
 *  faceVerify  → yüz doğrulama servisi seçilince açılır
 */
export const FEATURES = {
  payments: !LIVE,
  ads: !LIVE,
  faceVerify: !LIVE,
} as const;

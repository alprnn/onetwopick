import type { Post } from '@/data/types';

/** Basit tohumlu sayı üreteci: aynı paylaşım için hep aynı (örnek) rapor çıkar. */
function seeded(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

export const AGE_BANDS = ['18–24', '25–34', '35–44', '45+'] as const;

export interface OptionInsight {
  optionId: string;
  womenPct: number;
  /** Yaş gruplarına göre oy dağılımı (yüzde) */
  ages: number[];
  topAge: string;
}

/**
 * Marka raporu (demo): seçenek başına cinsiyet ve yaş kırılımı.
 * Gerçek sürümde supabase get_campaign_report() fonksiyonundan gelir; kişisel veri
 * içermez ve 10 kişiden küçük gruplar gösterilmez.
 */
export function brandReport(post: Post): OptionInsight[] {
  const womenBase = post.style === 'kadin' ? 0.82 : post.style === 'erkek' ? 0.2 : 0.55;
  return post.options.map((o) => {
    const r = seeded(post.id + o.id);
    const womenPct = Math.round(Math.min(0.97, Math.max(0.03, womenBase + (r() - 0.5) * 0.2)) * 100);
    const raw = [0.9 + r(), 0.8 + r(), 0.3 + r() * 0.5, 0.1 + r() * 0.3];
    const sum = raw.reduce((a, b) => a + b, 0);
    const ages = raw.map((x) => Math.round((x / sum) * 100));
    const top = ages.indexOf(Math.max(...ages));
    return { optionId: o.id, womenPct, ages, topAge: AGE_BANDS[top] };
  });
}

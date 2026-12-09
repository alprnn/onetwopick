/**
 * Yasal sayfalar ve iletişim.
 * Sayfalar mobile/public/ altında; Vercel'de web sitesiyle birlikte yayınlanır.
 *
 * YAYIN ÖNCESİ DOLDUR: SUPPORT_EMAIL (ajansın/şirketin gerçek destek adresi) ve
 * alan adı alınırsa SITE. Aynı bilgiler public/*.html dosyalarında da geçer.
 */
export const SITE = 'https://onetwopick.vercel.app';
export const SUPPORT_EMAIL = 'destek@onetwopick.app';

export const LEGAL = {
  privacy: `${SITE}/gizlilik.html`,
  terms: `${SITE}/kosullar.html`,
  community: `${SITE}/topluluk.html`,
  deletion: `${SITE}/hesap-silme.html`,
  email: SUPPORT_EMAIL,
};

/** Davet linkleri bu adrese gider (?ref=kullanici_adi). Tanıtım sitesi kaldırıldığı için uygulamanın kendi adresi. */
export const INVITE_SITE = 'https://onetwopick.vercel.app';

/** Kullanıcıya özel davet bağlantısı. */
export function inviteUrl(username: string): string {
  return `${INVITE_SITE}/?ref=${encodeURIComponent(username)}`;
}

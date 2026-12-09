import { Platform } from 'react-native';

/**
 * Beyaz & minimal tema: bembeyaz zemin, ince çizgiler, siyah yazı ve butonlar.
 * Pembe (accent) yalnızca vurgu içindir: seçim, aktif durum, logo.
 */
export const C = {
  bg: '#FFFFFF',
  /** Ekran zemini: şeffaf, arkada hareketli gradyan görünür */
  screen: '#FFFFFF',
  card: '#FFFFFF',
  text: '#0F0F10',
  sub: '#737373',
  faint: '#A8A8A8',
  line: '#EDEDED',
  fill: '#F4F4F5',
  accent: '#C8102E',
  accentDark: '#9B0C22',
  accentSoft: '#FBE9EC',
  blue: '#0095F6',
  green: '#16A34A',
  greenSoft: '#ECFDF3',
  danger: '#ED4956',
  gold: '#E0A100',
  dark: '#0F0F10',
  overlay: 'rgba(15,15,16,0.55)',
} as const;

/** Marka geçişi (logo) */
export const BRAND_GRADIENT = ['#E53935', '#C8102E', '#146B3A'] as const;

export const R = { sm: 8, md: 12, lg: 16, pill: 999 } as const;

export const S = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 } as const;

const sh = (y: number, blur: number, opacity: number, elevation: number) =>
  Platform.select({
    web: { boxShadow: `0 ${y}px ${blur}px rgba(15,15,16,${opacity})` },
    default: {
      shadowColor: '#0F0F10', shadowOpacity: opacity, shadowRadius: blur / 2, shadowOffset: { width: 0, height: y }, elevation,
    },
  }) as object;

/** Minimal tasarımda gölge yalnızca açılır pencerelerde kullanılır. */
export const shadow = {
  sm: {},
  md: {},
  lg: sh(8, 32, 0.14, 8),
};

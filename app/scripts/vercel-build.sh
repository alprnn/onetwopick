#!/bin/sh
# Vercel web derlemesi.
# WHICHONE_LIVE=1 ise Vercel'in Supabase entegrasyonunun eklediği anahtarlar uygulamaya aktarılır
# (Expo yalnızca EXPO_PUBLIC_ ile başlayan değişkenleri uygulamaya koyar). Yoksa demo modunda derlenir.
set -e
cd "$(dirname "$0")/.."
if [ "$WHICHONE_LIVE" = "1" ]; then
  export EXPO_PUBLIC_SUPABASE_URL="${EXPO_PUBLIC_SUPABASE_URL:-${NEXT_PUBLIC_SUPABASE_URL:-$SUPABASE_URL}}"
  export EXPO_PUBLIC_SUPABASE_ANON_KEY="${EXPO_PUBLIC_SUPABASE_ANON_KEY:-${NEXT_PUBLIC_SUPABASE_ANON_KEY:-$SUPABASE_ANON_KEY}}"
  echo "Canlı mod: $EXPO_PUBLIC_SUPABASE_URL"
else
  echo "Demo modu (WHICHONE_LIVE tanımlı değil)"
fi
npx expo export --platform web

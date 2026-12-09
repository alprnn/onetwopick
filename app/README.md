# onetwopick — mobil uygulama (MVP demo)

Expo + React Native + TypeScript + Expo Router. Senaryo: `../docs/TEKNIK_PLAN.md`.

## Çalıştırma

```bash
cd mobile
npm install        # ilk seferde
npx expo start
```

- Telefonda **Expo Go** uygulamasını kur (App Store / Google Play), terminaldeki QR kodu okut.
- Bilgisayar ve telefon aynı Wi-Fi'da olmalı. Olmuyorsa: `npx expo start --tunnel`.
- Android emülatör: `npx expo start` sonrası `a` tuşu.

## Şu an ne çalışıyor

| Ekran | Durum |
|---|---|
| Tanıtım (3 kart), kayıt (Apple/Google/telefon — demo), misafir modu (10 oy) | ✓ |
| İlgi alanları, akış tercihi (Kadın/Erkek/Hepsi), 18 yaş kontrolü | ✓ |
| Oyla akışı: tam ekran kartlar, fotoğrafa tek dokunuşla oy, kör oylama, rastgele seçenek sırası | ✓ |
| Paylaşım oluştur: 2'li / 3–4'lü, kamera/galeri, kırpma, etiket, yüz bölgesi bulanıklaştırma, soru (120), kategori, etkinlik, süre, görünürlük, yorum aç/kapa, 3 aktif paylaşım limiti | ✓ |
| Canlı sonuç / sonuç: kazanan, berabere, yüzdeler, premium oy verenlerin adları, erken bitirme, 10 oy altı süre uzatma, "Bunu giydim", paylaş | ✓ |
| Yorumlar (oy vermeden yorum yok, tarafını gösterir, metin denetimi) | ✓ |
| Şikayet et, Gösterme, engelle, takip et | ✓ |
| Bildirimler (sonuç, 10/50/100 oy, kazanan tahmin, yorum, takip) | ✓ uygulama içi |
| Profil: Stil Puanı, aktif/biten paylaşımlar, mavi tik kartı, premium deneme | ✓ |
| Yüz doğrulama: rıza ekranı, canlılık adımları, günde 3 deneme, foto değişince tik askıya | ✓ simülasyon |
| Ayarlar: akış, ilgi alanları, engellenenler, rıza geri çekme, hesap silme | ✓ |
| Anket hakları: günde 2 ücretsiz, ödüllü reklamla +1 (günde 5), 5/15/50'lik paketler, Premium sınırsız | ✓ demo (gerçek reklam: AdMob, ödeme: RevenueCat) |
| Sponsorlu anketler: akışta 2. sıra ve her 6 kartta bir, "Sponsorlu" etiketi, ödül metni, marka butonu, marka raporu önizlemesi, "Markalar için" sayfası | ✓ örnek markalar |

## Demo sınırlamaları

- **Sunucu yok.** Veriler telefonda saklanır (`src/data/store.tsx`). Diğer kullanıcılar, oyları ve yorumları simüle edilir. Ayarlar → Hesabı sil her şeyi sıfırlar.
- **Giriş sağlayıcıları, SMS, push bildirimi, ödeme ve yüz doğrulama gerçek servislere bağlı değil.** Telefon girişindeki demo kodu: `123456`.
- **Yüz bulanıklaştırma** şimdilik fotoğrafın üst bölgesini bulanıklaştırır. Gerçek yüz algılama için development build gerekir (Expo Go'da çalışmaz).
- Örnek paylaşımlarda fotoğraf yerine renkli yer tutucu görseller var.

## Sonraki adım: Supabase

1. Supabase projesi aç, `../supabase/migrations/*.sql` dosyalarını çalıştır.
2. `npx expo install @supabase/supabase-js` ve `.env` içine `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`.
3. `src/data/store.tsx` içindeki eylemleri (vote → `rpc('cast_vote')`, feed → `rpc('get_feed')`, …) Supabase çağrılarıyla değiştir; ekranlar aynı kalır.

## Kontroller

```bash
npx tsc --noEmit
npx expo lint
```

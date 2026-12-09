import { Redirect } from 'expo-router';

import { useMe } from '@/data/store';

export default function Index() {
  const me = useMe();
  if (!me) return <Redirect href="/onboarding" />;
  // Kayıt sırasında kullanıcı adı, cinsiyet ve doğum tarihi alındığı için ayrı kurulum ekranı yok
  if (!me.isGuest && !me.setupDone) return <Redirect href="/login" />;
  return <Redirect href="/vote" />;
}

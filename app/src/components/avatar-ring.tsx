import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { View } from 'react-native';

import { Avatar } from '@/components/ui';
import { BRAND_GRADIENT, C } from '@/constants/theme';
import type { User } from '@/data/types';

/** Profil fotoğrafı + aktif anketi varsa renkli halka (hikâye halkası gibi). */
export function AvatarRing({ user, size, active }: { user?: User | null; size: number; active?: boolean }) {
  const pad = Math.max(2, Math.round(size * 0.05));
  const outer = size + pad * 4;
  return (
    <View style={{ width: outer, height: outer, alignItems: 'center', justifyContent: 'center' }}>
      {active ? (
        <LinearGradient
          colors={[...BRAND_GRADIENT]}
          start={{ x: 0, y: 1 }}
          end={{ x: 1, y: 0 }}
          style={{ position: 'absolute', width: outer, height: outer, borderRadius: outer / 2 }}
        />
      ) : (
        <View style={{ position: 'absolute', width: outer, height: outer, borderRadius: outer / 2, borderWidth: 1, borderColor: C.line }} />
      )}
      <View style={{ padding: pad, borderRadius: (size + pad * 2) / 2, backgroundColor: C.screen }}>
        <Avatar user={user} size={size} />
      </View>
    </View>
  );
}

/** Kullanıcı profiline git (kendi profilin sekmede açılır). */
export function openUser(id: string) {
  if (id === 'me') router.push('/profile');
  else router.push({ pathname: '/user/[id]', params: { id } });
}

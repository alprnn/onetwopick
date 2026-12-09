import { router } from 'expo-router';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ProfileView } from '@/components/profile-view';
import { Button, EmptyState } from '@/components/ui';
import { C, S } from '@/constants/theme';
import { useStore } from '@/data/store';

export default function Profile() {
  const { state } = useStore();
  const me = state.me;
  if (!me) return null;

  if (me.isGuest) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: C.screen, justifyContent: 'center', padding: S.lg }}>
        <View>
          <EmptyState
            icon="person-circle-outline"
            title="Misafir olarak geziyorsun"
            text={`${me.voteCount} oy verdin. Kayıt olarak paylaşım açabilir, yorum yapabilir, takip edebilir ve Stil Puanı toplayabilirsin.`}
            action={<Button title="Ücretsiz kayıt ol" onPress={() => router.push('/login')} style={{ marginTop: S.md, alignSelf: 'stretch' }} />}
          />
        </View>
      </SafeAreaView>
    );
  }

  return <ProfileView userId="me" />;
}

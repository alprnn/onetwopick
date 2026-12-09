import { Stack, useLocalSearchParams } from 'expo-router';

import { ProfileView } from '@/components/profile-view';
import { useStore, userOf } from '@/data/store';

export default function UserProfile() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state } = useStore();
  const user = userOf(state, id);
  return (
    <>
      <Stack.Screen options={{ title: user?.username ?? 'Profil' }} />
      <ProfileView userId={id} standalone />
    </>
  );
}

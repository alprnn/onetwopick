import Ionicons from '@expo/vector-icons/Ionicons';
import { router, Tabs } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { showAlert } from '@/lib/alert';
import { C } from '@/constants/theme';
import { chrome } from '@/components/chrome';
import { useStore } from '@/data/store';

function AddButton() {
  const store = useStore();
  const onPress = () => {
    if (!store.state.me || store.state.me.isGuest) {
      showAlert('Paylaşım açmak için kayıt ol', 'Misafir olarak oy verebilirsin; paylaşım için ücretsiz hesap gerekir.', [
        { text: 'Vazgeç', style: 'cancel' },
        { text: 'Kayıt ol', onPress: () => router.push('/login') },
      ]);
      return;
    }
    router.push('/create');
  };
  return (
    <View style={styles.addWrap}>
      <Pressable onPress={onPress} style={styles.add} accessibilityRole="button" accessibilityLabel="Yeni paylaşım">
        <Ionicons name="add" size={22} color={C.text} />
      </Pressable>
    </View>
  );
}

export default function TabsLayout() {
  const { state } = useStore();
  const [tabHidden, setTabHidden] = useState(chrome.tabBarHidden);
  useEffect(() => chrome.subscribe(setTabHidden), []);
  const unread = state.notifications.filter((n) => !n.read).length;

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: C.text,
        tabBarInactiveTintColor: C.text,
        tabBarShowLabel: false,
        tabBarStyle: {
          backgroundColor: C.card,
          borderTopColor: C.line,
          borderTopWidth: StyleSheet.hairlineWidth,
          height: 58,
          display: tabHidden ? 'none' : 'flex',
        },
        tabBarBadgeStyle: { backgroundColor: C.accent, fontSize: 10 },
        headerShadowVisible: false,
        headerTitleAlign: 'left',
        headerStyle: { backgroundColor: C.screen },
        headerTitleStyle: { fontWeight: '800', color: C.text, fontSize: 22 },
        sceneStyle: { backgroundColor: C.screen },
      }}>
      <Tabs.Screen
        name="vote"
        options={{
          title: 'Oyla',
          headerShown: false,
          tabBarIcon: ({ color, focused }) => <Ionicons name={focused ? 'flame' : 'flame-outline'} size={26} color={color as string} />,
        }}
      />
      <Tabs.Screen
        name="rate"
        options={{
          title: 'Puanla',
          tabBarIcon: ({ color, focused }) => <Ionicons name={focused ? 'star' : 'star-outline'} size={26} color={color as string} />,
        }}
      />
      <Tabs.Screen
        name="add"
        options={{
          title: '',
          tabBarButton: () => <AddButton />,
        }}
      />
      <Tabs.Screen
        name="explore"
        options={{
          title: 'Keşfet',
          tabBarIcon: ({ color, focused }) => <Ionicons name={focused ? 'search' : 'search-outline'} size={26} color={color as string} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profil',
          headerShown: false,
          tabBarIcon: ({ color, focused }) => <Ionicons name={focused ? 'person-circle' : 'person-circle-outline'} size={26} color={color as string} />,
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  addWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  add: {
    width: 36, height: 30, borderRadius: 9, borderWidth: 2, borderColor: C.text, alignItems: 'center', justifyContent: 'center',
  },
});

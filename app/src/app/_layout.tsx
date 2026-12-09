import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { DialogHost } from '@/components/dialog-host';
import { C } from '@/constants/theme';
import { StoreProvider, useStore } from '@/data/store';

SplashScreen.preventAutoHideAsync().catch(() => {});

function RootStack() {
  const { hydrated } = useStore();

  useEffect(() => {
    if (hydrated) SplashScreen.hideAsync().catch(() => {});
  }, [hydrated]);

  if (!hydrated) return null;

  return (
    <Stack
      screenOptions={{
        headerShadowVisible: false,
        headerStyle: { backgroundColor: C.screen },
        headerTintColor: C.text,
        headerTitleStyle: { fontWeight: '700' },
        headerBackButtonDisplayMode: 'minimal',
        contentStyle: { backgroundColor: C.screen },
      }}>
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="onboarding" options={{ headerShown: false, gestureEnabled: false }} />
      <Stack.Screen name="login" options={{ title: '' }} />
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="create" options={{ presentation: 'modal', title: 'Yeni paylaşım' }} />
      <Stack.Screen name="post/[id]" options={{ title: 'Paylaşım' }} />
      <Stack.Screen name="story-create" options={{ presentation: 'modal', title: 'Yeni hikâye' }} />
      <Stack.Screen name="story/[id]" options={{ title: 'Hikâye' }} />
      <Stack.Screen name="tasks" options={{ title: 'Görevler' }} />
      <Stack.Screen name="notifications" options={{ title: 'Bildirimler' }} />
      <Stack.Screen name="settings" options={{ title: 'Ayarlar' }} />
      <Stack.Screen name="verify" options={{ title: 'Hesabını doğrula' }} />
      <Stack.Screen name="brands" options={{ title: 'Markalar için' }} />
      <Stack.Screen name="user/[id]" options={{ title: 'Profil' }} />
      <Stack.Screen name="edit-profile" options={{ presentation: 'modal', title: 'Profili düzenle' }} />
    </Stack>
  );
}

export default function RootLayout() {
  // Web: sayfanın kendisi sekmesin ve kaydırılmasın (mobil tarayıcıdaki lastik efekti kapalı)
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    [document.documentElement, document.body].forEach((el) => {
      el.style.overscrollBehavior = 'none';
      el.style.overflow = 'hidden';
      el.style.height = '100%';
    });
  }, []);

  return (
    <StoreProvider>
      <StatusBar style="dark" />
      {Platform.OS === 'web' ? (
        // Web: masaüstünde uygulama ortada, telefon genişliğinde görünür
        <View style={styles.webBackdrop}>
          <View style={styles.webFrame}>
              <RootStack />
            <DialogHost />
          </View>
        </View>
      ) : (
        <>
          <RootStack />
          <DialogHost />
        </>
      )}
    </StoreProvider>
  );
}

const styles = StyleSheet.create({
  // Web: sayfa tarayıcı penceresi kadar; kayan kısım yalnızca içerik (şerit yerinde kalır)
  webBackdrop: { position: 'fixed' as unknown as 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#F4F4F5', alignItems: 'center', overflow: 'hidden' },
  webFrame: {
    flex: 1, width: '100%', maxWidth: 480, backgroundColor: C.screen, overflow: 'hidden',
    boxShadow: '0 0 40px rgba(27,23,32,0.12)',
  },
});

import { router } from 'expo-router';
import { useState } from 'react';

import { showAlert, showToast } from '@/lib/alert';
import { ActionSheet, type SheetAction } from '@/components/action-sheet';
import { useStore, userOf } from '@/data/store';
import type { Post } from '@/data/types';

const REASONS = ['Uygunsuz / çıplak içerik', 'Zorbalık veya hakaret', 'Sahte hesap', 'Spam', 'Başkasının fotoğrafı'];

/** Paylaşım "…" menüsü: şikayet et, gösterme, engelle. */
export function usePostMenu(post: Post | undefined, opts?: { onHidden?: () => void }) {
  const store = useStore();
  const [mode, setMode] = useState<'closed' | 'menu' | 'report'>('closed');

  const author = post ? userOf(store.state, post.authorId) : undefined;
  const following = post ? store.state.following.includes(post.authorId) : false;

  const menu: SheetAction[] = post
    ? [
        ...(post.authorId !== 'me' && !store.state.me?.isGuest
          ? [{
              label: following ? `${author?.username} takibi bırak` : `${author?.username} takip et`,
              icon: (following ? 'person-remove-outline' : 'person-add-outline') as SheetAction['icon'],
              onPress: () => store.toggleFollow(post.authorId),
            }]
          : []),
        {
          label: 'Gösterme', icon: 'eye-off-outline',
          onPress: () => {
            store.hidePost(post.id);
            opts?.onHidden?.();
          },
        },
        { label: 'Şikayet et', icon: 'flag-outline', destructive: true, onPress: () => setMode('report') },
        {
          label: `${author?.username ?? 'Kullanıcıyı'} engelle`, icon: 'ban-outline', destructive: true,
          onPress: () =>
            showAlert('Engellensin mi?', 'Birbirinizin paylaşımlarını ve yorumlarını görmeyeceksiniz.', [
              { text: 'Vazgeç', style: 'cancel' },
              {
                text: 'Engelle', style: 'destructive',
                onPress: () => {
                  store.block(post.authorId);
                  opts?.onHidden?.();
                  if (router.canGoBack()) router.back();
                },
              },
            ]),
        },
      ]
    : [];

  const reportActions: SheetAction[] = REASONS.map((r) => ({
    label: r,
    onPress: () => {
      if (!post) return;
      store.report(post.id, r);
      opts?.onHidden?.();
      showToast('Şikayetin alındı. Ekibimiz 24 saat içinde inceleyecek.');
    },
  }));

  const element = (
    <>
      <ActionSheet visible={mode === 'menu'} actions={menu} onClose={() => setMode((m) => (m === 'menu' ? 'closed' : m))} />
      <ActionSheet
        visible={mode === 'report'}
        title="Neden şikayet ediyorsun?"
        actions={reportActions}
        onClose={() => setMode('closed')}
      />
    </>
  );

  return { open: () => setMode('menu'), element };
}

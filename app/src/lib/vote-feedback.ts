import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';

import { showAlert, showToast } from '@/lib/alert';
import { GUEST_VOTE_LIMIT } from '@/constants/options';
import type { VoteResult } from '@/data/store';

export function handleVoteResult(r: VoteResult) {
  switch (r) {
    case 'ok':
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
      return;
    case 'guest_limit':
      showAlert(
        'Kayıt olma zamanı 🎉',
        `Misafir olarak ${GUEST_VOTE_LIMIT} oy verdin. Oy vermeye devam etmek, paylaşım açmak ve yorum yapmak için ücretsiz kayıt ol.`,
        [{ text: 'Sonra', style: 'cancel' }, { text: 'Kayıt ol', onPress: () => router.push('/login') }],
      );
      return;
    case 'own':
      showToast('Kendi paylaşımına oy veremezsin.', 'info');
      return;
    case 'already':
      showToast('Bu paylaşıma zaten oy verdin.', 'info');
      return;
    case 'closed':
      showToast('Bu oylama sona erdi.', 'info');
      return;
    default:
      router.push('/onboarding');
  }
}

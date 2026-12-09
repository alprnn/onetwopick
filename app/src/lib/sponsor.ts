import * as WebBrowser from 'expo-web-browser';

import type { Sponsor } from '@/data/types';

import { showAlert } from './alert';
import { LIVE, supabase } from './supabase';

/** Sponsor butonu: markanın sayfasını açar, tıklamayı kampanya raporuna (anonim) yazar. */
export function openSponsor(s: Sponsor) {
  if (LIVE && s.campaignId) {
    supabase
      .from('campaign_clicks')
      .upsert({ campaign_id: s.campaignId }, { onConflict: 'campaign_id,user_id', ignoreDuplicates: true })
      .then(() => {}, () => {});
  }
  if (s.url) {
    WebBrowser.openBrowserAsync(s.url).catch(() => {});
    return;
  }
  showAlert(s.cta, `Demo: gerçek sürümde ${s.brand} sayfasına yönlendirilirsin. Tıklama markanın raporuna anonim olarak eklenir.`);
}

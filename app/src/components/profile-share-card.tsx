import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Sharing from 'expo-sharing';
import { useRef, useState } from 'react';
import { Modal, Platform, Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';

import { Avatar, Button, VerifiedBadge } from '@/components/ui';
import { inviteUrl } from '@/constants/legal';
import { S } from '@/constants/theme';
import type { User } from '@/data/types';

export interface ShareStats {
  puan: number;
  anketler: number;
  takipci: number;
  takip: number;
}

/** Telefon oranında (9:16) renkli profil kartı. Paylaşılırken görüntü olarak kaydedilir. */
export function ProfileShareCard({
  visible, onClose, user, stats, badges,
}: {
  visible: boolean;
  onClose: () => void;
  user: User;
  stats: ShareStats;
  badges: string[];
}) {
  const cardRef = useRef<unknown>(null);
  const [busy, setBusy] = useState(false);
  const url = inviteUrl(user.username);

  const share = async () => {
    setBusy(true);
    try {
      if (Platform.OS === 'web') {
        await Share.share({ message: `@${user.username} · OneTwoPick'te: ${url}`, url });
      } else {
        const uri = await captureRef(cardRef.current as never, { format: 'png', quality: 1, result: 'tmpfile' });
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: 'Profilimi paylaş' });
        } else {
          await Share.share({ url: uri, message: url });
        }
      }
    } catch {
      // Paylaşım iptal edildiyse sessizce kapat
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View ref={(r) => { cardRef.current = r; }} collapsable={false} style={styles.card}>
          <LinearGradient
            colors={['#0B2A17', '#0F5A2E', '#C8102E']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          {/* Dekoratif daireler */}
          <View style={[styles.blob, { width: 220, height: 220, top: -70, right: -70, backgroundColor: 'rgba(255,255,255,0.16)' }]} />
          <View style={[styles.blob, { width: 160, height: 160, bottom: 90, left: -60, backgroundColor: 'rgba(225,29,72,0.45)' }]} />
          <View style={[styles.blob, { width: 110, height: 110, bottom: -30, right: -20, backgroundColor: 'rgba(255,255,255,0.14)' }]} />
          <Ionicons name="sparkles" size={26} color="rgba(255,255,255,0.8)" style={{ position: 'absolute', top: 24, left: 24 }} />

          <View style={styles.content}>
            <View style={styles.avatarRing}>
              <Avatar user={user} size={96} />
            </View>
            <View style={styles.nameRow}>
              <Text style={styles.name}>@{user.username}</Text>
              {user.verified ? <VerifiedBadge size={18} /> : null}
            </View>
            {user.city ? <Text style={styles.city}>📍 {user.city}</Text> : null}

            <View style={styles.stats}>
              <Stat label="Puan" value={stats.puan} />
              <Stat label="Anket" value={stats.anketler} />
              <Stat label="Takipçi" value={stats.takipci} />
              <Stat label="Takip" value={stats.takip} />
            </View>

            {badges.length ? (
              <View style={styles.badges}>
                {badges.map((b) => (
                  <Text key={b} style={styles.badge}>{b}</Text>
                ))}
              </View>
            ) : null}

            <Text style={styles.cta}>Arada kaldığın kararlarda bana oy ver</Text>
            <Text style={styles.link} numberOfLines={1}>{url}</Text>
          </View>
        </View>

        <View style={styles.actions}>
          <Button title="Paylaş" icon="share-outline" loading={busy} onPress={share} />
          <Pressable onPress={onClose} hitSlop={10}>
            <Text style={styles.close}>Kapat</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const CARD_W = 280;
const CARD_H = Math.round((CARD_W * 16) / 9);

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(15,15,16,0.7)', alignItems: 'center', justifyContent: 'center', padding: S.lg, gap: S.md },
  card: { width: CARD_W, height: CARD_H, borderRadius: 30, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  blob: { position: 'absolute', borderRadius: 999 },
  content: { alignItems: 'center', gap: 10, paddingHorizontal: 22 },
  avatarRing: {
    padding: 4, borderRadius: 60, backgroundColor: 'rgba(255,255,255,0.9)', shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 12, shadowOffset: { width: 0, height: 6 },
  },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 },
  name: { fontSize: 22, fontWeight: '900', color: '#FFFFFF', textShadowColor: 'rgba(0,0,0,0.2)', textShadowRadius: 6 },
  city: { fontSize: 13, color: 'rgba(255,255,255,0.9)', fontWeight: '700' },
  stats: {
    flexDirection: 'row', width: '100%', justifyContent: 'space-around', marginTop: 10,
    paddingVertical: 12, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.2)',
  },
  stat: { alignItems: 'center', gap: 2 },
  statValue: { fontSize: 17, fontWeight: '900', color: '#FFFFFF' },
  statLabel: { fontSize: 11, color: 'rgba(255,255,255,0.85)', fontWeight: '700' },
  badges: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6 },
  badge: {
    fontSize: 11, fontWeight: '800', color: '#C8102E', backgroundColor: '#FFFFFF', paddingHorizontal: 10, paddingVertical: 4,
    borderRadius: 999, overflow: 'hidden',
  },
  cta: { fontSize: 15, color: '#FFFFFF', fontWeight: '800', textAlign: 'center', marginTop: 8, lineHeight: 20 },
  link: { fontSize: 10, color: 'rgba(255,255,255,0.75)', marginTop: 2 },
  actions: { width: CARD_W, gap: S.sm, alignItems: 'center' },
  close: { color: '#FFFFFF', fontWeight: '700', fontSize: 14, paddingVertical: 4 },
});

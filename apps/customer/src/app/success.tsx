import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { Check, Copy, Share2 } from 'lucide-react-native';
import { Button, Divider, PaytmUpiLogo, T, color, inr, inrWords, radius, space, when } from '@paytm-clone/ui';
import type { Account, Txn } from '@paytm-clone/ui';
import { useApi } from '../lib/useApi';

const SOUND = require('@paytm-clone/ui/assets/paytm_success.mp3');

export default function Success() {
  const { id, coins, policy } = useLocalSearchParams<{ id: string; coins?: string; policy?: string }>();
  const insets = useSafeAreaInsets();
  const { data } = useApi<{ txn: Txn; account: Account }>(`/c/txn?id=${id}`);
  const player = useAudioPlayer(SOUND);
  const scale = useRef(new Animated.Value(0.3)).current;
  const fade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scale, { toValue: 1, useNativeDriver: true, friction: 5 }),
      Animated.timing(fade, { toValue: 1, duration: 400, delay: 150, easing: Easing.out(Easing.quad), useNativeDriver: true }),
    ]).start();
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    try {
      player.play();
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const t = data?.txn;
  return (
    <View style={[styles.root, { paddingTop: insets.top + space[4], paddingBottom: insets.bottom + space[4] }]}>
      <View style={{ alignItems: 'center' }}>
        <PaytmUpiLogo height={20} onDark />
      </View>

      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <Animated.View style={[styles.tick, { transform: [{ scale }] }]}>
          <Check size={56} color={color.navy} strokeWidth={3} />
        </Animated.View>
        <Animated.View style={{ opacity: fade, alignItems: 'center' }}>
          <T size="lg" weight="medium" color="#FFFFFF" style={{ marginTop: space[6] }}>
            {policy ? 'Premium paid, policy issued' : 'Paid Successfully'}
          </T>
          <T size={44} weight="bold" color="#FFFFFF" tabular style={{ lineHeight: 54, marginTop: space[2] }}>
            {t ? inr(t.amount) : ' '}
          </T>
          <T size="sm" color="rgba(255,255,255,0.75)">
            {t ? inrWords(t.amount) : ' '}
          </T>
        </Animated.View>
      </View>

      <Animated.View style={[styles.card, { opacity: fade }]}>
        <Row label="To" value={t?.party.name || ''} sub={t?.party.upiId} />
        <Divider style={{ marginVertical: space[3] }} />
        <Row label="From" value={data?.account ? `${data.account.bank} ${data.account.label.replace(/^.*(••\d+)$/, '$1')}` : ''} />
        <Divider style={{ marginVertical: space[3] }} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View>
            <T size="sm" color={color.textSecondary}>
              UPI Ref No.
            </T>
            <T size="md" weight="medium" tabular>
              {t?.upiRef || ''}
            </T>
          </View>
          <Copy size={18} color={color.textMuted} />
        </View>
        {policy ? (
          <>
            <Divider style={{ marginVertical: space[3] }} />
            <Row label="Policy number" value={policy} />
          </>
        ) : null}
        <T size="xs" color={color.textMuted} style={{ marginTop: space[3] }}>
          {t ? when(t.createdAt) : ''}
          {coins ? `  ·  ${coins} gold coins earned` : ''}
        </T>
      </Animated.View>

      <View style={{ flexDirection: 'row', gap: space[3], marginTop: space[4] }}>
        <Pressable style={styles.share} onPress={() => {}}>
          <Share2 size={18} color="#FFFFFF" />
          <T size="base" weight="semibold" color="#FFFFFF">
            Share
          </T>
        </Pressable>
        <Button title="Done" kind="secondary" style={{ flex: 1 }} onPress={() => router.dismissTo('/')} />
      </View>
    </View>
  );
}

function Row({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <View>
      <T size="sm" color={color.textSecondary}>
        {label}
      </T>
      <T size="base" weight="semibold">
        {value}
      </T>
      {sub ? (
        <T size="sm" color={color.textSecondary}>
          {sub}
        </T>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.navy, paddingHorizontal: space[4] },
  tick: { width: 104, height: 104, borderRadius: 52, backgroundColor: color.cyan, alignItems: 'center', justifyContent: 'center', borderWidth: 6, borderColor: 'rgba(255,255,255,0.18)' },
  card: { backgroundColor: color.surface, borderRadius: radius.lg, padding: space[5] },
  share: { flex: 1, height: 52, borderRadius: radius.md, borderWidth: 1, borderColor: 'rgba(255,255,255,0.4)', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space[2] },
});

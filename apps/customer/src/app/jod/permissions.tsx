import React from 'react';
import { Alert, Platform, View } from 'react-native';
import { router } from 'expo-router';
import { Button, Card, FlowScreen, Pill, SimulatedNote, T, api, color, rs, space, useJodData } from '@paytm-clone/ui';
import type { JodAuthorization } from '@paytm-clone/ui';

export default function Permissions() {
  const { data, reload } = useJodData<{ authorizations: JodAuthorization[] }>('/jod/c/authorizations', (e) => e.type === 'authorization' || e.type === 'payment');
  const list = data?.authorizations || [];
  const revoke = (a: JodAuthorization) => {
    const go = async () => {
      await api.post('/jod/c/authorizations/revoke', { id: a.id });
      reload();
    };
    if (Platform.OS === 'web') return go();
    Alert.alert('Revoke this permission?', 'Your agent will not be able to make any more payments under it.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Revoke', style: 'destructive', onPress: go },
    ]);
  };
  return (
    <FlowScreen title="Spending permissions" subtitle="What your Jod agent may spend" onBack={() => router.back()}>
      {!list.length && data ? (
        <Card>
          <T size="sm" color={color.textSecondary}>
            No permissions yet. You set one when you choose offers on a mission.
          </T>
        </Card>
      ) : null}
      {list.map((a) => {
        const active = !a.revoked && !a.expired;
        const used = a.spentPaise + a.reservedPaise;
        return (
          <Card key={a.id} style={{ gap: space[2] }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}>
              <T size="base" weight="semibold" style={{ flex: 1 }}>
                {a.purpose}
              </T>
              <Pill label={a.revoked ? 'Revoked' : a.expired ? 'Expired' : 'Active'} tone={active ? 'ok' : 'muted'} />
            </View>
            <T size="sm" color={color.textSecondary}>
              Up to {rs(a.maxTotalPaise)} · {rs(a.maxPerTxnPaise)} per payment · {(a.merchantNames || []).join(', ')}
              {a.allowAlternatives ? ' · alternatives allowed' : ''}
            </T>
            <View style={{ height: 6, borderRadius: 3, backgroundColor: color.surfaceSunken, overflow: 'hidden' }}>
              <View style={{ height: 6, width: `${Math.min(100, (used / a.maxTotalPaise) * 100)}%`, backgroundColor: color.cyan }} />
            </View>
            <T size="xs" color={color.textMuted}>
              {rs(a.spentPaise)} spent{a.reservedPaise ? ` · ${rs(a.reservedPaise)} reserved` : ''} · {a.mode === 'auto' ? 'automatic' : 'approve each'} · until {new Date(a.expiresAt).toLocaleString('en-IN', { hour: 'numeric', minute: '2-digit', day: 'numeric', month: 'short' })}
            </T>
            {active ? <Button title="Revoke" kind="secondary" onPress={() => revoke(a)} /> : null}
          </Card>
        );
      })}
      <SimulatedNote text="These are spending limits inside Paytm, not bank mandates. Revoke them anytime." />
    </FlowScreen>
  );
}

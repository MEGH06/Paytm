import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronRight, FileText, ShieldAlert, ShieldCheck } from 'lucide-react-native';
import { Button, Card, Pill, T, TopBar, color, dateLabel, inr, radius, space } from '@paytm-clone/ui';
import type { Protection } from '../../lib/intel';
import { useApi } from '../../lib/useApi';

type Policy = { id: string; planId: string; insurer: string; startsAt: string; members: string[] | string };
type Claim = { id: string; status: string; type: string; patient: string; hospital: string; amount: number; at: string };

export default function Policies() {
  const insets = useSafeAreaInsets();
  const { data } = useApi<{ policies: Policy[] }>('/c/policies');
  const prot = useApi<Protection>('/c/intel/protection');
  const claims = useApi<{ claims: Claim[] }>('/c/intel/claims');
  const list = data?.policies || [];
  return (
    <View style={{ flex: 1, backgroundColor: color.bg, paddingTop: insets.top }}>
      <TopBar title="My Policies & Plans" onBack={() => router.back()} />
      <ScrollView contentContainerStyle={{ padding: space[4], gap: space[3], paddingBottom: insets.bottom + space[8] }}>
        {(prot.data?.existing || []).map((e) => (
          <Card key={e.id}>
            <View style={{ flexDirection: 'row', gap: space[3], alignItems: 'flex-start' }}>
              {e.status === 'active' ? <ShieldCheck size={24} color={color.success} strokeWidth={1.75} /> : <ShieldAlert size={24} color={e.status === 'expiring' ? color.danger : color.warning} strokeWidth={1.75} />}
              <View style={{ flex: 1 }}>
                <T size="base" weight="semibold">
                  {e.name}
                </T>
                <T size="sm" color={color.textSecondary}>
                  {e.insurer} · {e.cover}
                </T>
              </View>
              <Pill label={e.renews} tone={e.status === 'active' ? 'ok' : e.status === 'expiring' ? 'danger' : 'warn'} />
            </View>
            <View style={styles.actions}>
              {e.docId ? <Action label="Explain policy" onPress={() => router.push(`/docs/${e.docId}`)} /> : null}
              {e.type === 'Health' ? <Action label="Is this covered?" onPress={() => router.push('/insurance/covered')} /> : null}
              {e.type === 'Health' ? <Action label="Make a claim" onPress={() => router.push('/insurance/claim')} /> : null}
              {e.status === 'expiring' ? <Action label="Renew now" strong onPress={() => router.push('/assist/t_motor')} /> : null}
              {e.status === 'paused' ? <Action label="Resume premium" onPress={() => router.push('/autopay')} /> : null}
            </View>
          </Card>
        ))}

        {claims.data?.claims.length ? (
          <>
            <T size="lg" weight="semibold" style={{ marginTop: space[2] }}>
              Claims
            </T>
            {claims.data.claims.map((c) => (
              <Card key={c.id} style={{ flexDirection: 'row', alignItems: 'center', gap: space[3] }}>
                <FileText size={20} color={color.navy} />
                <View style={{ flex: 1 }}>
                  <T size="md" weight="semibold">
                    {c.id} · {inr(c.amount || 0)}
                  </T>
                  <T size="xs" color={color.textSecondary}>
                    {c.patient} · {c.hospital || 'Cashless'} · {dateLabel(c.at)}
                  </T>
                </View>
                <Pill label="Under review" tone="info" />
              </Card>
            ))}
          </>
        ) : null}

        <T size="lg" weight="semibold" style={{ marginTop: space[2] }}>
          Bought on Paytm
        </T>
        {list.length === 0 && data ? (
          <Card style={{ alignItems: 'center' }}>
            <T size="sm" color={color.textSecondary} align="center" style={{ marginBottom: space[3] }}>
              No policies bought on Paytm yet. Start with a Protection check to see what your family needs.
            </T>
            <Button title="Run Protection check" kind="secondary" onPress={() => router.push('/insurance/advisor')} />
          </Card>
        ) : null}
        {list.map((p) => (
          <Card key={p.id}>
            <T size="base" weight="semibold">
              {p.insurer}
            </T>
            <T size="sm" color={color.textSecondary}>
              Policy {p.id} · active from {dateLabel(p.startsAt)}
            </T>
            <T size="sm" color={color.textSecondary}>
              Covers {Array.isArray(p.members) ? p.members.join(', ') || 'self' : p.members || 'self'}
            </T>
          </Card>
        ))}
      </ScrollView>
    </View>
  );
}

function Action({ label, onPress, strong }: { label: string; onPress: () => void; strong?: boolean }) {
  return (
    <Pressable onPress={onPress} style={[styles.act, strong && { backgroundColor: color.navy, borderColor: color.navy }]}>
      <T size="sm" weight="semibold" color={strong ? '#FFFFFF' : color.navy}>
        {label}
      </T>
      {!strong ? <ChevronRight size={14} color={color.navy} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2], marginTop: space[3] },
  act: { flexDirection: 'row', alignItems: 'center', gap: 2, height: 32, paddingHorizontal: space[3], borderRadius: radius.pill, borderWidth: 1, borderColor: color.hairline },
});

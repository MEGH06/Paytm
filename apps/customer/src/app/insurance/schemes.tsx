import React from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Card, FlowScreen, KeyValue, Pill, SimulatedNote, T, color, space } from '@paytm-clone/ui';
import { useApi } from '../../lib/useApi';

type Scheme = { id: string; name: string; short: string; kind: string; cover: string; premium: string; how: string; eligible: string[]; status: string };

export default function Schemes() {
  const { data } = useApi<{ schemes: Scheme[]; note: string }>('/c/intel/schemes');
  return (
    <FlowScreen title="Government schemes" subtitle="Low-cost cover backed by the Government of India" onBack={() => router.back()}>
      {(data?.schemes || []).map((s) => (
        <Card key={s.id}>
          <View style={{ flexDirection: 'row', gap: space[2], alignItems: 'center', marginBottom: space[1] }}>
            <T size="lg" weight="bold" color={color.navy}>
              {s.short}
            </T>
            <Pill label={s.kind} tone="info" />
          </View>
          <T size="sm" color={color.textSecondary} style={{ marginBottom: space[3] }}>
            {s.name}
          </T>
          <KeyValue k="Cover" v={s.cover} />
          <KeyValue k="Premium" v={s.premium} strong />
          <View style={{ marginTop: space[1] }}>
            <Pill label={s.status} tone={s.eligible.length ? 'ok' : 'muted'} />
          </View>
          <T size="sm" color={color.textSecondary} style={{ marginTop: space[3] }}>
            {s.how}
          </T>
        </Card>
      ))}
      {data ? <SimulatedNote text={data.note} /> : null}
    </FlowScreen>
  );
}

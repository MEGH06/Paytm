import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { ChevronRight, CircleCheck, CircleX, Clock, Quote, TriangleAlert } from 'lucide-react-native';
import { Card, FlowScreen, Pill, SimulatedNote, T, api, color, inr, radius, space } from '@paytm-clone/ui';
import type { Covered, Scenario } from '../../lib/intel';
import { useApi } from '../../lib/useApi';

const V = {
  covered: { label: 'Covered', tone: 'ok' as const, Icon: CircleCheck, tint: color.success },
  partly: { label: 'Partly covered', tone: 'warn' as const, Icon: TriangleAlert, tint: '#8A5A00' },
  waiting: { label: 'Not yet: waiting period', tone: 'warn' as const, Icon: Clock, tint: '#8A5A00' },
  not: { label: 'Not covered', tone: 'danger' as const, Icon: CircleX, tint: color.danger },
};

export default function IsItCovered() {
  const { data } = useApi<{ scenarios: Scenario[] }>('/c/intel/scenarios');
  const [res, setRes] = useState<Covered | null>(null);
  const check = async (id: string) => setRes(await api.get<Covered>(`/c/intel/covered?id=${id}`));
  return (
    <FlowScreen title="Is this covered?" subtitle="Family Health Shield · HDFC ERGO" onBack={() => router.back()}>
      <T size="sm" color={color.textSecondary}>
        Pick a situation. You'll see what the policy pays, what you pay and the exact clause.
      </T>
      <View style={{ gap: space[2] }}>
        {(data?.scenarios || []).map((s) => (
          <Pressable key={s.id} onPress={() => check(s.id)} style={[styles.sc, res?.id === s.id && styles.scOn]}>
            <View style={{ flex: 1 }}>
              <T size="md" weight="medium">
                {s.label}
              </T>
              <T size="xs" color={color.textMuted} tabular>
                Typical bill {inr(s.bill)}
              </T>
            </View>
            <ChevronRight size={16} color={color.textMuted} />
          </Pressable>
        ))}
      </View>

      {res ? (
        <Card>
          <View style={{ flexDirection: 'row', gap: space[2], alignItems: 'center' }}>
            {React.createElement(V[res.verdict].Icon, { size: 22, color: V[res.verdict].tint })}
            <T size="lg" weight="semibold" style={{ flex: 1 }}>
              {res.label}
            </T>
          </View>
          <View style={{ marginTop: space[2] }}>
            <Pill label={V[res.verdict].label} tone={V[res.verdict].tone} />
          </View>
          <T size="md" style={{ marginTop: space[3], lineHeight: 21 }}>
            {res.text}
          </T>
          <View style={styles.split}>
            <View style={{ flex: 1 }}>
              <T size="xs" color={color.textSecondary}>
                Insurer pays
              </T>
              <T size="lg" weight="bold" tabular color={color.success}>
                {inr(res.paidByInsurer)}
              </T>
            </View>
            <View style={{ flex: 1 }}>
              <T size="xs" color={color.textSecondary}>
                You pay, roughly
              </T>
              <T size="lg" weight="bold" tabular color={res.outOfPocket > res.bill / 2 ? color.danger : color.text}>
                {inr(res.outOfPocket)}
              </T>
            </View>
          </View>
          {res.citations.map((c) => (
            <View key={c.section} style={styles.cite}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[1] }}>
                <Quote size={12} color={color.navy} />
                <T size="xs" weight="bold" color={color.navy}>
                  Section {c.section} · {c.title}
                </T>
              </View>
              <T size="xs" color={color.textSecondary} style={{ marginTop: 2, lineHeight: 17 }}>
                “{c.quote}”
              </T>
            </View>
          ))}
          {res.id === 'mother' ? (
            <Pressable onPress={() => router.push('/insurance/advisor')} style={{ marginTop: space[3] }}>
              <T size="sm" weight="semibold" color={color.cyanInk}>
                See cover options for your mother
              </T>
            </Pressable>
          ) : null}
        </Card>
      ) : null}

      <Pressable onPress={() => router.push({ pathname: '/docs/[id]', params: { id: 'doc_health', tab: 'ask' } })} style={styles.own}>
        <T size="md" weight="semibold" color={color.navy}>
          Ask your own question about this policy
        </T>
        <ChevronRight size={16} color={color.navy} />
      </Pressable>
      <SimulatedNote text="Estimates based on your policy wording. The insurer decides each claim." />
    </FlowScreen>
  );
}

const styles = StyleSheet.create({
  sc: { flexDirection: 'row', alignItems: 'center', gap: space[3], padding: space[4], borderRadius: radius.md, backgroundColor: color.surface, borderWidth: 1, borderColor: color.hairline },
  scOn: { borderColor: color.navy, backgroundColor: color.cyanTint },
  split: { flexDirection: 'row', gap: space[3], marginTop: space[4], paddingTop: space[3], borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.hairline },
  cite: { marginTop: space[3], padding: space[3], borderRadius: radius.sm, backgroundColor: color.surfaceSunken, borderLeftWidth: 3, borderLeftColor: color.cyan },
  own: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space[1], height: 48, borderRadius: radius.md, backgroundColor: color.cyanTint },
});

import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { ChevronRight, FileText, Landmark, ShieldAlert, ShieldCheck, User } from 'lucide-react-native';
import { AssistMark, Card, FlowScreen, Pill, ScoreRing, SimulatedNote, T, api, color, inr, radius, space } from '@paytm-clone/ui';
import type { Tone } from '@paytm-clone/ui';
import type { Gap, Protection } from '../../lib/intel';
import { useApi } from '../../lib/useApi';

const SEV: Record<Gap['severity'], { label: string; tone: Tone }> = {
  high: { label: 'Important', tone: 'danger' },
  medium: { label: 'Worth doing', tone: 'warn' },
  low: { label: 'Optional', tone: 'muted' },
};

export default function Advisor() {
  const { data: p, setData } = useApi<Protection>('/c/intel/protection');
  const answer = async (id: string, value: string) => setData(await api.post<Protection>('/c/intel/protection/answer', { id, answer: value }));
  if (!p) return <FlowScreen title="Protection check" onBack={() => router.back()}>{null}</FlowScreen>;
  const a = p.affordability;
  return (
    <FlowScreen title="Protection check" subtitle="What your family needs, before any product" onBack={() => router.back()}>
      <Card style={{ flexDirection: 'row', gap: space[4], alignItems: 'center' }}>
        <ScoreRing score={p.score} label="of 100" />
        <View style={{ flex: 1 }}>
          <T size="lg" weight="semibold">
            {p.band}
          </T>
          <T size="sm" color={color.textSecondary} style={{ marginTop: 2 }}>
            From your family, your freelance income and the 3 policies we can see. {p.gaps.filter((g) => g.severity === 'high').length} important gaps.
          </T>
        </View>
      </Card>

      <Card>
        <T size="base" weight="semibold" style={{ marginBottom: space[3] }}>
          Your family
        </T>
        <View style={{ flexDirection: 'row', gap: space[2] }}>
          {p.members.map((m) => (
            <View key={m.id} style={[styles.member, !m.covered && { borderColor: color.danger, backgroundColor: color.dangerTint }]}>
              <User size={18} color={m.covered ? color.navy : color.danger} />
              <T size="md" weight="semibold">
                {m.name}, {m.age}
              </T>
              <T size="xs" color={m.covered ? color.textSecondary : color.danger} align="center">
                {m.relation} · {m.covered ? 'Covered' : 'Not covered'}
              </T>
            </View>
          ))}
        </View>
      </Card>

      <Card padded={false}>
        <T size="base" weight="semibold" style={{ padding: space[4], paddingBottom: space[2] }}>
          Cover you already have
        </T>
        {p.existing.map((e) => (
          <Pressable key={e.id} onPress={e.docId ? () => router.push(`/docs/${e.docId}`) : undefined} style={styles.row}>
            {e.status === 'active' ? <ShieldCheck size={20} color={color.success} /> : <ShieldAlert size={20} color={e.status === 'expiring' ? color.danger : color.warning} />}
            <View style={{ flex: 1 }}>
              <T size="md" weight="medium">
                {e.type} · {e.insurer}
              </T>
              <T size="xs" color={color.textSecondary}>
                {e.cover} · {e.renews}
              </T>
            </View>
            {e.docId ? <FileText size={16} color={color.cyanInk} /> : null}
          </Pressable>
        ))}
      </Card>

      <T size="lg" weight="semibold">
        What's missing
      </T>
      {p.gaps.map((g) => (
        <View key={g.id} style={styles.gap}>
          <View style={{ flexDirection: 'row', gap: space[2], alignItems: 'flex-start' }}>
            <T size="base" weight="semibold" style={{ flex: 1 }}>
              {g.title}
            </T>
            <Pill label={SEV[g.severity].label} tone={SEV[g.severity].tone} />
          </View>
          <T size="sm" color={color.textSecondary} style={{ marginTop: space[1], lineHeight: 19 }}>
            {g.why}
          </T>
          {g.source ? (
            <Pressable onPress={() => router.push({ pathname: '/docs/[id]', params: { id: g.source!.docId } })} style={{ marginTop: space[2] }}>
              <T size="xs" weight="semibold" color={color.cyanInk}>
                Source: your policy, section {g.source.section}
              </T>
            </Pressable>
          ) : null}
          {g.question ? (
            <View style={styles.q}>
              <T size="sm" weight="medium">
                {g.question.q}
              </T>
              <T size="xs" color={color.textSecondary}>
                It changes which plans make sense, because of waiting periods.
              </T>
              <View style={{ flexDirection: 'row', gap: space[2], marginTop: space[2] }}>
                {['yes', 'no'].map((v) => (
                  <Pressable key={v} onPress={() => answer(g.question!.id, v)} style={styles.qBtn}>
                    <T size="sm" weight="semibold" color={color.navy}>
                      {v === 'yes' ? 'Yes' : 'No'}
                    </T>
                  </Pressable>
                ))}
              </View>
            </View>
          ) : null}
          <Pressable onPress={() => router.push(g.route as never)} style={styles.gapFoot}>
            <View style={{ flex: 1 }}>
              <T size="sm" weight="medium">
                {g.suggestion}
              </T>
              <T size="xs" color={color.textMuted} tabular>
                About {inr(g.estPremium)} a {g.per}
              </T>
            </View>
            <T size="sm" weight="semibold" color={color.cyanInk}>
              See options
            </T>
            <ChevronRight size={16} color={color.cyanInk} />
          </Pressable>
        </View>
      ))}

      <Card style={{ backgroundColor: a.verdict === 'comfortable' ? color.successTint : '#FFF4DA' }}>
        <View style={{ flexDirection: 'row', gap: space[2], alignItems: 'center', marginBottom: space[2] }}>
          <AssistMark size={18} />
          <T size="base" weight="semibold">
            Can you afford it right now?
          </T>
        </View>
        <T size="sm" style={{ lineHeight: 19 }}>
          Adding all monthly premiums ({inr(a.monthly)} a month): {a.text}
        </T>
        <T size="sm" weight="semibold" style={{ marginTop: space[2], lineHeight: 19 }}>
          {a.plan}
        </T>
        <Pressable onPress={() => router.push('/money-weather')} style={{ marginTop: space[3] }}>
          <T size="sm" weight="semibold" color={color.cyanInk}>
            See Money Weather
          </T>
        </Pressable>
      </Card>

      <Pressable onPress={() => router.push('/insurance/schemes')} style={styles.link}>
        <Landmark size={22} color={color.navy} strokeWidth={1.6} />
        <View style={{ flex: 1 }}>
          <T size="base" weight="semibold">
            Government schemes you may qualify for
          </T>
          <T size="sm" color={color.textSecondary}>
            Life cover for ₹436 a year, accident cover for ₹20
          </T>
        </View>
        <ChevronRight size={18} color={color.textMuted} />
      </Pressable>
      <SimulatedNote text="Suggestions are based on your profile. They are not a recommendation to buy a specific policy; insurers decide on acceptance and price." />
    </FlowScreen>
  );
}

const styles = StyleSheet.create({
  member: { flex: 1, alignItems: 'center', gap: 2, padding: space[3], borderRadius: radius.md, borderWidth: 1, borderColor: color.hairline },
  row: { flexDirection: 'row', alignItems: 'center', gap: space[3], paddingHorizontal: space[4], paddingVertical: space[3], borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.hairline },
  gap: { backgroundColor: color.surface, borderRadius: radius.lg, padding: space[4], borderWidth: 1, borderColor: color.hairline },
  gapFoot: { flexDirection: 'row', alignItems: 'center', gap: space[1], marginTop: space[3], paddingTop: space[3], borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.hairline },
  q: { marginTop: space[3], padding: space[3], borderRadius: radius.md, backgroundColor: color.cyanTint },
  qBtn: { height: 32, paddingHorizontal: space[5], borderRadius: radius.pill, backgroundColor: color.surface, justifyContent: 'center' },
  link: { flexDirection: 'row', alignItems: 'center', gap: space[3], padding: space[4], borderRadius: radius.lg, backgroundColor: color.surface },
});

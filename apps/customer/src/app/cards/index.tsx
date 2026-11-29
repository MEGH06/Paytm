import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { ChevronRight, ClipboardList } from 'lucide-react-native';
import { Button, Card, FlowScreen, PillTabs, SegTabs, T, color, inr, radius, space } from '@paytm-clone/ui';
import { SimulateLink } from '../../components/IntelCards';
import { useApi } from '../../lib/useApi';
import { CardArt } from '../../components/CardArt';

export type CC = { id: string; name: string; issuer: string; fee: number; feeLabel: string; rewards: string; welcome: string; tags: string[]; perks: string[] };
type Resp = { cards: CC[]; applications: { id: string; name: string }[] };

export default function Cards() {
  const { data } = useApi<Resp>('/c/cards');
  const [view, setView] = useState<'list' | 'compare'>('list');
  const [tag, setTag] = useState<'all' | 'Travel' | 'Rewards'>('all');
  const [pick, setPick] = useState<string[]>(['paytm-sbi', 'hdfc-money']);
  const cards = (data?.cards || []).filter((c) => tag === 'all' || c.tags.includes(tag));
  const compare = (data?.cards || []).filter((c) => pick.includes(c.id));

  return (
    <FlowScreen title="Credit Cards" subtitle="Best cards for your lifestyle" onBack={() => router.back()}>
      {data?.applications.length ? (
        <Pressable onPress={() => router.push('/cards/status')}>
          <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space[3] }}>
            <ClipboardList size={22} color={color.navy} />
            <T size="md" weight="semibold" style={{ flex: 1 }}>
              Track your {data.applications[0].name} application
            </T>
            <ChevronRight size={18} color={color.textMuted} />
          </Card>
        </Pressable>
      ) : null}
      <SimulateLink product="card" amount={17480} tenure={6} title="Carrying a card balance?" subtitle="See what revolving costs versus an EMI or paying in full" />
      <SegTabs tabs={[{ key: 'list', label: 'All Cards' }, { key: 'compare', label: 'Compare Cards' }]} value={view} onChange={setView} />

      {view === 'list' ? (
        <>
          <PillTabs tabs={[{ key: 'all', label: 'All Cards' }, { key: 'Travel', label: 'Travel' }, { key: 'Rewards', label: 'Rewards' }]} value={tag} onChange={setTag} />
          {cards.map((c) => (
            <Card key={c.id}>
              <View style={{ flexDirection: 'row', gap: space[4] }}>
                <CardArt id={c.id} name={c.name} issuer={c.issuer} width={112} />
                <View style={{ flex: 1 }}>
                  <T size="base" weight="semibold">
                    {c.name}
                  </T>
                  <T size="sm" color={color.textSecondary}>
                    {c.rewards}
                  </T>
                  <T size="sm" color={color.textSecondary}>
                    Annual fee {c.feeLabel}
                  </T>
                </View>
              </View>
              <Button title="Apply Now" style={{ marginTop: space[4] }} onPress={() => router.push({ pathname: '/cards/[id]', params: { id: c.id } })} />
            </Card>
          ))}
        </>
      ) : (
        <>
          <T size="sm" color={color.textSecondary}>
            Choose two cards to compare
          </T>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space[2] }}>
            {(data?.cards || []).map((c) => {
              const on = pick.includes(c.id);
              return (
                <Pressable key={c.id} onPress={() => setPick((p) => (on ? p.filter((x) => x !== c.id) : [...p.slice(-1), c.id]))} style={[styles.pill, on && styles.pillOn]}>
                  <T size="sm" weight={on ? 'semibold' : 'regular'}>
                    {c.name}
                  </T>
                </Pressable>
              );
            })}
          </ScrollView>
          <Card padded={false}>
            <View style={styles.trow}>
              <View style={styles.tlabel} />
              {compare.map((c) => (
                <View key={c.id} style={styles.tcell}>
                  <CardArt id={c.id} name={c.name} issuer={c.issuer} width={120} />
                </View>
              ))}
            </View>
            {[
              ['Annual Fee', (c: CC) => (c.fee ? inr(c.fee) : '₹0')],
              ['Rewards', (c: CC) => c.rewards],
              ['Welcome Benefit', (c: CC) => c.welcome],
            ].map(([label, f]) => (
              <View key={label as string} style={[styles.trow, styles.tline]}>
                <T size="sm" color={color.textSecondary} style={styles.tlabel}>
                  {label as string}
                </T>
                {compare.map((c) => (
                  <T key={c.id} size="sm" weight="semibold" style={styles.tcell}>
                    {(f as (c: CC) => string)(c)}
                  </T>
                ))}
              </View>
            ))}
          </Card>
        </>
      )}
    </FlowScreen>
  );
}

const styles = StyleSheet.create({
  pill: { height: 34, paddingHorizontal: space[3], borderRadius: radius.pill, borderWidth: 1, borderColor: color.hairline, justifyContent: 'center' },
  pillOn: { borderColor: color.navy, backgroundColor: color.cyanTint },
  trow: { flexDirection: 'row', alignItems: 'center', padding: space[3] },
  tline: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.hairline },
  tlabel: { width: 84 },
  tcell: { flex: 1, alignItems: 'center', paddingHorizontal: space[1] },
});

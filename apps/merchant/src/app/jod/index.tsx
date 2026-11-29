import React, { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { ChevronRight, Lightbulb, Send, SlidersHorizontal, Volume2 } from 'lucide-react-native';
import { AssistMark, Button, Card, FlowScreen, JodMark, Pill, SegTabs, SimulatedNote, T, VoiceButton, api, color, label, radius, rs, space, speakJod, useJodConnected, useJodData } from '@paytm-clone/ui';
import type { JodOrder, Tone } from '@paytm-clone/ui';

type Policy = { maxDiscountPct: number; minMarginPct: number; maxOrderQty: number; autoAccept: boolean; approvalAbovePaise: number; maxRounds: number; allowSubstitutions: boolean };
type Opp = { id: string; status: string; outcome: string | null; thinking: string | null; requirement: { items: { id: string; name: string; qty: number; unit: string }[]; deadline: string; deliveryRequired: boolean }; estimatePaise: number; currentPaise: number | null; currentPrivate: { marginPct: number; profitPaise: number } | null; createdAt: string; orderId: string | null };
type Metrics = { opportunities: number; negotiations: number; orders: number; conversionPct: number; salesPaise: number; profitPaise: number; discountsPaise: number; rejectedUnprofitable: number; minutesSaved: number; interventions: number; demand: { item: string; qty: number }[] };
type Overview = { merchant: { name: string; policy: Policy; instructions: string }; opportunities: Opp[]; orders: JodOrder[]; metrics: Metrics };
type Proposal = { proposal: Policy; instructions: string; summary: string; current: Policy };
type Tab = 'opps' | 'orders' | 'perf';

const oppTone = (s: string): Tone => (['AGREED', 'ORDERED'].includes(s) ? 'ok' : s === 'AWAITING_MERCHANT_APPROVAL' ? 'warn' : ['REJECTED', 'EXPIRED', 'TERMINATED', 'RELEASED', 'FAILED'].includes(s) ? 'muted' : 'info');
const POLICY_LABEL: [keyof Policy, string, (v: any) => string][] = [
  ['maxDiscountPct', 'Max discount', (v) => `${v}%`],
  ['minMarginPct', 'Min margin', (v) => `${v}%`],
  ['maxOrderQty', 'Max quantity per item', (v) => String(v)],
  ['autoAccept', 'Accept automatically', (v) => (v ? 'Yes' : 'No')],
  ['approvalAbovePaise', 'Ask me above', (v) => rs(v)],
  ['maxRounds', 'Negotiation rounds', (v) => String(v)],
  ['allowSubstitutions', 'Substitutes', (v) => (v ? 'Allowed' : 'Not allowed')],
];

export default function BusinessAgent() {
  const [tab, setTab] = useState<Tab>('opps');
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [prop, setProp] = useState<Proposal | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const live = useJodConnected();
  const { data, reload } = useJodData<Overview>('/jod/m/overview', () => true);

  const instruct = async () => {
    if (!text.trim()) return;
    setBusy(true);
    setErr(null);
    try {
      setProp(await api.post<Proposal>('/jod/m/instruct', { text }));
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };
  const apply = async () => {
    if (!prop) return;
    await api.post('/jod/m/policy', { policy: { ...prop.proposal, approvalAboveRupees: prop.proposal.approvalAbovePaise / 100 }, instructions: prop.instructions });
    setProp(null);
    setText('');
    reload();
  };
  const hear = async () => {
    const s = await api.get<{ en: string; hi: string }>('/jod/m/summary');
    speakJod(s.hi);
  };
  const x = data?.metrics;

  return (
    <FlowScreen
      title="My Business Agent"
      subtitle="Paytm Jod · negotiates with customer agents for you"
      onBack={() => router.back()}
      right={
        <View style={styles.live}>
          <View style={[styles.dot, { backgroundColor: live ? color.success : color.textMuted }]} />
          <T size={11} weight="semibold" color={live ? color.success : color.textMuted}>
            {live ? 'Live' : 'Offline'}
          </T>
        </View>
      }
    >
      <View style={styles.composer}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}>
          <JodMark size={18} onDark />
          <T size="sm" weight="semibold" color="#FFFFFF">
            Instruct your agent
          </T>
        </View>
        <TextInput
          value={text}
          onChangeText={setText}
          multiline
          placeholder="e.g. Increase grocery sales this week. Discounts up to 8%, keep at least 12% margin, never accept without stock."
          placeholderTextColor="rgba(255,255,255,0.55)"
          style={styles.input}
        />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[3] }}>
          <VoiceButton onText={(t) => setText((v) => (v ? v + ' ' : '') + t)} tint={color.cyan} size={40} />
          <T size="xs" color="rgba(255,255,255,0.7)" style={{ flex: 1 }}>
            Speak in Hindi or any language. You review the policy before it applies.
          </T>
          <Pressable onPress={instruct} disabled={busy || !text.trim()} style={[styles.send, (busy || !text.trim()) && { opacity: 0.45 }]} accessibilityLabel="Send instruction">
            <Send size={16} color={color.navy} />
          </Pressable>
        </View>
        {err ? (
          <T size="xs" color="#FFD2D2">
            {err}
          </T>
        ) : null}
      </View>

      {prop ? (
        <Card style={{ gap: space[2] }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}>
            <AssistMark size={18} />
            <T size="md" weight="semibold" style={{ flex: 1 }}>
              Proposed policy
            </T>
          </View>
          <T size="sm" color={color.textSecondary}>
            {prop.summary}
          </T>
          {POLICY_LABEL.map(([k, l, f]) => {
            const changed = prop.proposal[k] !== prop.current[k];
            return (
              <View key={k} style={styles.kv}>
                <T size="sm" color={color.textSecondary} style={{ flex: 1 }}>
                  {l}
                </T>
                {changed ? (
                  <T size="sm" color={color.textMuted} style={{ textDecorationLine: 'line-through' }}>
                    {f(prop.current[k])}
                  </T>
                ) : null}
                <T size="sm" weight={changed ? 'bold' : 'medium'} color={changed ? color.navy : color.text}>
                  {f(prop.proposal[k])}
                </T>
              </View>
            );
          })}
          <T size="xs" color={color.textMuted}>
            Enforced by Paytm’s policy engine: your agent cannot go outside these numbers.
          </T>
          <View style={{ flexDirection: 'row', gap: space[2] }}>
            <Button title="Apply" style={{ flex: 1 }} onPress={apply} />
            <Button title="Discard" kind="ghost" style={{ flex: 1 }} onPress={() => setProp(null)} />
          </View>
        </Card>
      ) : null}

      <Pressable onPress={() => router.push('/jod/policies')} style={styles.row}>
        <SlidersHorizontal size={20} color={color.navy} />
        <View style={{ flex: 1 }}>
          <T size="md" weight="semibold">
            Policies, prices and stock
          </T>
          <T size="xs" color={color.textSecondary}>
            {data ? `Max discount ${data.merchant.policy.maxDiscountPct}% · min margin ${data.merchant.policy.minMarginPct}% · ${data.merchant.policy.autoAccept ? 'auto-accept on' : 'approval needed'}` : ' '}
          </T>
        </View>
        <ChevronRight size={18} color={color.textMuted} />
      </Pressable>

      <SegTabs
        tabs={[
          { key: 'opps', label: `Opportunities${data?.opportunities.length ? ` · ${data.opportunities.length}` : ''}` },
          { key: 'orders', label: `Orders${data?.orders.length ? ` · ${data.orders.length}` : ''}` },
          { key: 'perf', label: 'Performance' },
        ]}
        value={tab}
        onChange={setTab}
      />

      {tab === 'opps' ? (
        <>
          {!data?.opportunities.length ? (
            <Card>
              <T size="sm" color={color.textSecondary}>
                No customer requests yet. When a customer’s agent asks nearby shops for a quote, it shows up here and your agent responds on its own.
              </T>
            </Card>
          ) : null}
          {data?.opportunities.map((o) => (
            <Pressable key={o.id} onPress={() => router.push({ pathname: '/jod/[id]', params: { id: o.id } })}>
              <Card style={{ gap: space[2] }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}>
                  <T size="base" weight="semibold" style={{ flex: 1 }} numberOfLines={1}>
                    {o.requirement.items.map((i) => `${i.qty} ${i.unit} ${i.name}`).join(', ')}
                  </T>
                  <Pill label={o.thinking ? 'Negotiating…' : label(o.status)} tone={o.thinking ? 'info' : oppTone(o.status)} />
                </View>
                <T size="xs" color={color.textSecondary}>
                  Needed {o.requirement.deadline}
                  {o.requirement.deliveryRequired ? ' · delivery' : ''} · worth about {rs(o.estimatePaise)} at list price
                </T>
                {o.currentPaise ? (
                  <View style={styles.kv}>
                    <T size="sm" style={{ flex: 1 }}>
                      Current price {rs(o.currentPaise)}
                    </T>
                    {o.currentPrivate ? (
                      <T size="sm" weight="semibold" color={o.currentPrivate.marginPct >= 0 ? color.success : color.danger}>
                        {o.currentPrivate.marginPct}% margin · profit {rs(o.currentPrivate.profitPaise)}
                      </T>
                    ) : null}
                  </View>
                ) : null}
                {o.status === 'AWAITING_MERCHANT_APPROVAL' ? (
                  <T size="sm" weight="semibold" color="#8A5A00">
                    Needs your approval
                  </T>
                ) : null}
              </Card>
            </Pressable>
          ))}
        </>
      ) : tab === 'orders' ? (
        <>
          {!data?.orders.length ? (
            <Card>
              <T size="sm" color={color.textSecondary}>
                Confirmed Jod orders appear here with payment and preparation status.
              </T>
            </Card>
          ) : null}
          {data?.orders.map((o) => (
            <Pressable key={o.id} onPress={() => router.push({ pathname: '/jod/order/[id]', params: { id: o.id } })}>
              <Card style={{ gap: space[2] }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}>
                  <T size="base" weight="semibold" style={{ flex: 1 }}>
                    Order {o.id.slice(-6).toUpperCase()}
                  </T>
                  <T size="base" weight="bold" tabular>
                    {rs(o.totalPaise)}
                  </T>
                </View>
                <T size="xs" color={color.textSecondary}>
                  {o.lines.map((l) => `${l.qty} ${l.unit} ${l.name.split(' · ')[0]}`).join(', ')}
                </T>
                <View style={{ flexDirection: 'row', gap: space[2], flexWrap: 'wrap' }}>
                  <Pill label={label(o.status)} tone={o.status === 'COMPLETED' ? 'ok' : o.status === 'CANCELLED' ? 'danger' : 'info'} />
                  <Pill label={`Payment ${label(o.paymentStatus).toLowerCase()}`} tone={o.paymentStatus === 'PAID' ? 'ok' : 'muted'} />
                  <Pill label={`Profit ${rs(o.profitPaise || 0)} · ${o.marginPct}%`} tone="muted" />
                </View>
              </Card>
            </Pressable>
          ))}
        </>
      ) : x ? (
        <>
          <View style={styles.grid}>
            <Tile k="Opportunities" v={String(x.opportunities)} />
            <Tile k="Negotiations" v={String(x.negotiations)} />
            <Tile k="Orders won" v={String(x.orders)} />
            <Tile k="Conversion" v={`${x.conversionPct}%`} />
            <Tile k="Sales via Jod" v={rs(x.salesPaise)} />
            <Tile k="Profit" v={rs(x.profitPaise)} />
            <Tile k="Discounts given" v={rs(x.discountsPaise)} />
            <Tile k="Bad deals rejected" v={String(x.rejectedUnprofitable)} />
            <Tile k="Time saved" v={`${x.minutesSaved} min`} />
            <Tile k="Your interventions" v={String(x.interventions)} />
          </View>
          <Button title="Hear today’s summary" kind="secondary" Icon={Volume2} onPress={hear} />
          <Card style={{ gap: space[2] }}>
            <View style={{ flexDirection: 'row', gap: space[2], alignItems: 'center' }}>
              <Lightbulb size={18} color={color.gold} />
              <T size="md" weight="semibold">
                Demand you couldn’t serve
              </T>
            </View>
            {x.demand.length ? (
              x.demand.map((d) => (
                <T key={d.item} size="sm" color={color.textSecondary}>
                  • Customers asked for {d.qty} units of {d.item} that you don’t stock or ran short of.
                </T>
              ))
            ) : (
              <T size="sm" color={color.textSecondary}>
                Every request so far matched your catalogue.
              </T>
            )}
            {x.demand.length ? (
              <Pressable onPress={() => router.push('/loan')}>
                <T size="sm" weight="semibold" color={color.cyanInk}>
                  Meri File: see stock-up finance options
                </T>
              </Pressable>
            ) : null}
          </Card>
        </>
      ) : null}
    </FlowScreen>
  );
}

function Tile({ k, v }: { k: string; v: string }) {
  return (
    <View style={styles.tile}>
      <T size="lg" weight="bold" tabular>
        {v}
      </T>
      <T size="xs" color={color.textSecondary}>
        {k}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  live: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: space[3] },
  dot: { width: 8, height: 8, borderRadius: 4 },
  composer: { backgroundColor: color.navy, borderRadius: radius.xl, padding: space[4], gap: space[3] },
  input: { minHeight: 72, color: '#FFFFFF', fontFamily: 'Inter_500Medium', fontSize: 15, lineHeight: 21, textAlignVertical: 'top' },
  send: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  kv: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
  row: { flexDirection: 'row', alignItems: 'center', gap: space[3], padding: space[4], borderRadius: radius.lg, backgroundColor: color.surface },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2] },
  tile: { width: '48.5%', backgroundColor: color.surface, borderRadius: radius.md, padding: space[3] },
});

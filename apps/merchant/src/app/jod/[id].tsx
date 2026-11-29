import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Lock, ShieldCheck, ShieldX } from 'lucide-react-native';
import { Button, Card, FlowScreen, MessageBoard, Pill, T, api, color, label, radius, rs, space, useJodData } from '@paytm-clone/ui';
import type { JodMessage, JodOffer } from '@paytm-clone/ui';

type Neg = {
  id: string;
  status: string;
  outcome: string | null;
  thinking: 'merchant' | 'customer' | null;
  customer: { label: string; agent: string };
  requirement: { items: { id: string; name: string; qty: number; unit: string; quality: string; flexible: boolean }[]; deadline: string; deliveryRequired: boolean };
  estimatePaise: number;
  offers: JodOffer[];
  firstQuotePaise: number | null;
  decisions: { side: string; text: string; at: string }[];
  rejectedUnprofitable: number;
  messages: JodMessage[];
  orderId: string | null;
  policy: { maxDiscountPct: number; minMarginPct: number; maxRounds: number };
};
const CLOSED = ['AGREED', 'ORDERED', 'REJECTED', 'EXPIRED', 'TERMINATED', 'RELEASED', 'FAILED'];

export default function MerchantNegotiation() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: n, reload } = useJodData<Neg>(`/jod/m/negotiation?id=${id}`, (e) => e.negotiationId === id || e.type === 'policy');
  const [err, setErr] = useState<string | null>(null);
  const byVersion = useMemo(() => Object.fromEntries((n?.offers || []).map((o) => [o.version, o])), [n]);
  if (!n) return <FlowScreen title="Negotiation" onBack={() => router.back()}>{null}</FlowScreen>;

  const last = n.offers[n.offers.length - 1];
  const act = async (path: string, body: object = {}) => {
    setErr(null);
    try {
      await api.post(path, { id: n.id, ...body });
      reload();
    } catch (e: any) {
      setErr(e.message);
    }
  };
  const open = !CLOSED.includes(n.status);
  const annotate = (m: JodMessage) => {
    const o = m.offerVersion ? byVersion[m.offerVersion] : null;
    if (!o?.private || !['QUOTE', 'COUNTER_OFFER', 'ACCEPT_OFFER'].includes(m.type)) return null;
    const p = o.private;
    const mine = o.by === 'merchant';
    return (
      <View style={[styles.note, { alignSelf: mine ? 'flex-end' : 'flex-start', borderColor: p.valid ? color.success : color.danger }]}>
        {p.valid ? <ShieldCheck size={12} color={color.success} /> : <ShieldX size={12} color={color.danger} />}
        <T size={11} color={color.textSecondary} style={{ flexShrink: 1 }}>
          Private · cost {rs(p.costPaise)} · margin {p.marginPct}% · floor {rs(p.floorPaise)}
          {!p.valid && p.reasons.length ? ` · ${p.reasons[0]}` : ''}
        </T>
      </View>
    );
  };

  return (
    <FlowScreen title="Negotiation" subtitle={`${n.customer.label} · ${label(n.status)}`} onBack={() => router.back()}>
      <Card style={{ gap: space[2] }}>
        <T size="sm" weight="semibold" color={color.textSecondary}>
          Customer requirement
        </T>
        {n.requirement.items.map((i) => (
          <T key={i.id} size="md">
            {i.qty} {i.unit} {i.name}
            {i.quality ? ` · ${i.quality}` : ''}
            {i.flexible ? '  (substitutes OK)' : ''}
          </T>
        ))}
        <T size="xs" color={color.textMuted}>
          Needed {n.requirement.deadline}
          {n.requirement.deliveryRequired ? ' · delivery' : ''} · list value {rs(n.estimatePaise)} · customer budget is private to their agent
        </T>
        {last?.private ? (
          <View style={styles.econ}>
            <Econ k="Current price" v={rs(last.totalPaise)} />
            <Econ k="Your cost" v={rs(last.private.costPaise)} />
            <Econ k="Margin" v={`${last.private.marginPct}%`} tint={last.private.marginPct >= n.policy.minMarginPct ? color.success : color.danger} />
          </View>
        ) : null}
        <View style={{ flexDirection: 'row', gap: space[2], flexWrap: 'wrap' }}>
          <Pill label={`Min margin ${n.policy.minMarginPct}%`} tone="muted" />
          <Pill label={`Max discount ${n.policy.maxDiscountPct}%`} tone="muted" />
          <Pill label={`${n.policy.maxRounds} rounds`} tone="muted" />
          {n.rejectedUnprofitable ? <Pill label={`${n.rejectedUnprofitable} unprofitable offer${n.rejectedUnprofitable > 1 ? 's' : ''} rejected`} tone="warn" /> : null}
        </View>
      </Card>

      {n.status === 'AWAITING_MERCHANT_APPROVAL' ? (
        <Card style={{ backgroundColor: '#FFF4DA', gap: space[2] }}>
          <T size="md" weight="semibold">
            Your agent needs your approval
          </T>
          <T size="sm" color={color.textSecondary}>
            {n.decisions[n.decisions.length - 1]?.text}
          </T>
          <View style={{ flexDirection: 'row', gap: space[2] }}>
            <Button title="Approve" style={{ flex: 1 }} onPress={() => act('/jod/m/negotiation/approve', { approve: true })} />
            <Button title="Decline" kind="secondary" style={{ flex: 1 }} onPress={() => act('/jod/m/negotiation/approve', { approve: false })} />
          </View>
        </Card>
      ) : null}

      <MessageBoard
        messages={n.messages}
        self={(f) => f.startsWith('ma_')}
        nameOf={(a) => (a.startsWith('ma_') ? 'Your agent' : a === 'jod' ? 'Jod network' : 'Customer agent')}
        thinking={n.thinking ? [{ name: n.thinking === 'merchant' ? 'Your agent' : 'Customer agent', mine: n.thinking === 'merchant' }] : []}
        annotate={annotate}
      />

      {n.decisions.length ? (
        <Card style={{ gap: 4 }}>
          <T size="sm" weight="semibold">
            Your agent’s decisions
          </T>
          {n.decisions.map((d, i) => (
            <T key={i} size="xs" color={color.textSecondary}>
              {new Date(d.at).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', second: '2-digit' })} · {d.text}
            </T>
          ))}
        </Card>
      ) : null}

      {open ? (
        <Card style={{ gap: space[3] }}>
          <T size="sm" weight="semibold">
            Step in
          </T>
          <T size="xs" color={color.textSecondary}>
            Allow a bigger discount for this and future deals:
          </T>
          <View style={{ flexDirection: 'row', gap: space[2] }}>
            {[5, 8, 10, 12].map((d) => (
              <Pressable key={d} onPress={() => act('/jod/m/policy', { policy: { maxDiscountPct: d } })} style={[styles.chip, n.policy.maxDiscountPct === d && styles.chipOn]}>
                <T size="sm" weight="semibold" color={n.policy.maxDiscountPct === d ? color.navy : color.text}>
                  {d}%
                </T>
              </Pressable>
            ))}
          </View>
          {last?.by === 'customer' ? <Button title={`Accept customer’s ${rs(last.totalPaise)} (override)`} kind="secondary" onPress={() => act('/jod/m/negotiation/override-accept')} /> : null}
          <Button title="End this negotiation" kind="ghost" onPress={() => act('/jod/m/negotiation/terminate')} />
        </Card>
      ) : n.orderId ? (
        <Button title="Open order" onPress={() => router.push({ pathname: '/jod/order/[id]', params: { id: n.orderId! } })} />
      ) : (
        <Card>
          <T size="sm" color={color.textSecondary}>
            {n.outcome || label(n.status)}
          </T>
        </Card>
      )}
      {err ? (
        <T size="sm" color={color.danger}>
          {err}
        </T>
      ) : null}
      <View style={{ flexDirection: 'row', gap: space[2], alignItems: 'center' }}>
        <Lock size={12} color={color.textMuted} />
        <T size="xs" color={color.textMuted} style={{ flex: 1 }}>
          Cost, margin and floor are visible only to you. The customer’s agent never receives them.
        </T>
      </View>
    </FlowScreen>
  );
}

function Econ({ k, v, tint }: { k: string; v: string; tint?: string }) {
  return (
    <View style={{ flex: 1 }}>
      <T size="xs" color={color.textMuted}>
        {k}
      </T>
      <T size="base" weight="bold" tabular color={tint || color.text}>
        {v}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  econ: { flexDirection: 'row', paddingTop: space[2], marginTop: space[1], borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.hairline },
  note: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4, paddingHorizontal: space[2], paddingVertical: 3, borderRadius: radius.sm, borderWidth: 1, backgroundColor: color.surface, maxWidth: '86%' },
  chip: { height: 32, paddingHorizontal: space[3], borderRadius: radius.pill, borderWidth: 1, borderColor: color.hairline, justifyContent: 'center' },
  chipOn: { borderColor: color.navy, backgroundColor: color.cyanTint },
});

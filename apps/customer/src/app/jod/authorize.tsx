import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Switch, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { CheckCircle2, Circle, Lock } from 'lucide-react-native';
import { Button, Card, FlowScreen, SimulatedNote, T, api, color, radius, rs, space, useJodData } from '@paytm-clone/ui';
import type { JodMission } from '@paytm-clone/ui';
import { usePinPay } from '../../lib/usePinPay';

const endOfDay = (h: number) => {
  const d = new Date();
  d.setHours(h, 0, 0, 0);
  return d;
};

export default function Authorize() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: m } = useJodData<JodMission>(`/jod/c/mission?id=${id}`, (e) => e.missionId === id);
  const pin = usePinPay();
  const selected = useMemo(() => (m ? m.negotiations.filter((n) => m.selection.includes(n.id)) : []), [m]);
  const planTotal = selected.reduce((s, n) => s + (n.offers.find((o) => o.version === n.agreed?.version)?.totalPaise || 0), 0);
  const [max, setMax] = useState('');
  const [perTxn, setPerTxn] = useState('');
  const [merchants, setMerchants] = useState<string[]>([]);
  const [expiry, setExpiry] = useState<'1h' | '8pm' | '24h'>(new Date().getHours() < 19 ? '8pm' : '1h');
  const [alt, setAlt] = useState(true);
  const [mode, setMode] = useState<'auto' | 'approve'>('auto');
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!m || max) return;
    const budget = m.requirement?.budgetPaise || 0;
    const def = budget && budget >= planTotal ? budget : Math.ceil((planTotal * 1.05) / 10000) * 10000;
    setMax(String(Math.round(def / 100)));
    setPerTxn(String(Math.round(def / 100)));
    setMerchants(selected.map((n) => n.merchant.id));
  }, [m, max, planTotal, selected]);

  if (!m) return <FlowScreen title="Authorize your agent" onBack={() => router.back()}>{null}</FlowScreen>;
  const expiresAt = expiry === '1h' ? new Date(Date.now() + 3600e3) : expiry === '24h' ? new Date(Date.now() + 864e5) : endOfDay(20);
  const maxN = Number(max) || 0;
  const valid = maxN * 100 >= planTotal && Number(perTxn) > 0 && Number(perTxn) <= maxN && merchants.length > 0 && m.status === 'AWAITING_AUTHORIZATION';
  const names = selected.filter((n) => merchants.includes(n.merchant.id)).map((n) => n.merchant.name);
  const sentence = `Authorize my agent to spend up to ₹${maxN.toLocaleString('en-IN')} on groceries from ${names.join(' and ') || '—'} until ${expiresAt.toLocaleString('en-IN', { hour: 'numeric', minute: '2-digit', day: expiry === '24h' ? 'numeric' : undefined, month: expiry === '24h' ? 'short' : undefined })}.`;

  const submit = () => {
    setErr(null);
    pin.start({
      amount: maxN,
      payee: "Spending limit for Vansh's agent",
      title: 'Authorize Paytm Jod agent',
      run: async () => {
        await api.post('/jod/c/authorizations', {
          missionId: m.id,
          maxTotalRupees: maxN,
          maxPerTxnRupees: Number(perTxn),
          merchants,
          categories: ['Groceries'],
          purpose: m.title,
          expiresAt: expiresAt.toISOString(),
          allowAlternatives: alt,
          mode,
        });
        return undefined;
      },
      onDone: () => (router.canGoBack() ? router.back() : router.replace({ pathname: '/jod/[id]', params: { id: m.id } })),
    });
  };

  return (
    <FlowScreen title="Authorize your agent" subtitle={m.title} onBack={() => router.back()} footer={<Button title="Authorize with UPI PIN" disabled={!valid} onPress={submit} />}>
      <Card style={{ backgroundColor: color.cyanTint }}>
        <T size="md" weight="semibold" style={{ lineHeight: 21 }}>
          {sentence}
        </T>
        <T size="xs" color={color.textSecondary} style={{ marginTop: space[2] }}>
          Selected plan: {rs(planTotal)}. Your agent can only pay approved orders inside these limits. It never sees your UPI PIN or bank details.
        </T>
      </Card>

      <Card style={{ gap: space[3] }}>
        <Field label="Maximum total" value={max} onChange={setMax} hint={maxN * 100 < planTotal ? `Must cover the plan total of ${rs(planTotal)}` : undefined} />
        <Field label="Maximum per payment" value={perTxn} onChange={setPerTxn} hint={Number(perTxn) > maxN ? 'Cannot exceed the total' : undefined} />
      </Card>

      <Card>
        <T size="sm" weight="semibold" style={{ marginBottom: space[2] }}>
          Allowed merchants
        </T>
        {selected.map((n) => {
          const on = merchants.includes(n.merchant.id);
          return (
            <Pressable key={n.id} onPress={() => setMerchants((x) => (on ? x.filter((y) => y !== n.merchant.id) : [...x, n.merchant.id]))} style={styles.row}>
              {on ? <CheckCircle2 size={20} color={color.navy} /> : <Circle size={20} color={color.textMuted} />}
              <T size="md" style={{ flex: 1 }}>
                {n.merchant.name}
              </T>
              <T size="sm" tabular color={color.textSecondary}>
                {rs(n.offers.find((o) => o.version === n.agreed?.version)?.totalPaise || 0)}
              </T>
            </Pressable>
          );
        })}
        <View style={[styles.row, { marginTop: space[2] }]}>
          <View style={{ flex: 1 }}>
            <T size="md">Allow alternative merchants</T>
            <T size="xs" color={color.textSecondary}>
              If a merchant cancels, your agent may switch to another, within the same limits.
            </T>
          </View>
          <Switch value={alt} onValueChange={setAlt} trackColor={{ true: color.cyan, false: '#D5D9E0' }} />
        </View>
      </Card>

      <Card>
        <T size="sm" weight="semibold" style={{ marginBottom: space[2] }}>
          Category · Purpose
        </T>
        <T size="md">Groceries · {m.title}</T>
      </Card>

      <Card>
        <T size="sm" weight="semibold" style={{ marginBottom: space[2] }}>
          Valid until
        </T>
        <View style={{ flexDirection: 'row', gap: space[2] }}>
          {(new Date().getHours() < 19 ? (['1h', '8pm', '24h'] as const) : (['1h', '24h'] as const)).map((e) => (
            <Pressable key={e} onPress={() => setExpiry(e)} style={[styles.chip, expiry === e && styles.chipOn]}>
              <T size="sm" weight={expiry === e ? 'semibold' : 'medium'} color={expiry === e ? color.navy : color.text}>
                {e === '1h' ? '1 hour' : e === '8pm' ? 'Today, 8 PM' : '24 hours'}
              </T>
            </Pressable>
          ))}
        </View>
      </Card>

      <Card style={{ gap: space[2] }}>
        <T size="sm" weight="semibold">
          How should your agent pay?
        </T>
        {(
          [
            ['auto', 'Pay automatically within these limits', 'Every payment is still checked against the limits above.'],
            ['approve', 'Ask me before every payment', 'You approve each payment with your UPI PIN.'],
          ] as const
        ).map(([k, t, d]) => (
          <Pressable key={k} onPress={() => setMode(k)} style={[styles.mode, mode === k && styles.chipOn]}>
            <View style={[styles.radio, mode === k && styles.radioOn]} />
            <View style={{ flex: 1 }}>
              <T size="md" weight="semibold">
                {t}
              </T>
              <T size="xs" color={color.textSecondary}>
                {d}
              </T>
            </View>
          </Pressable>
        ))}
      </Card>
      {err ? (
        <T size="sm" color={color.danger}>
          {err}
        </T>
      ) : null}
      <View style={{ flexDirection: 'row', gap: space[2], alignItems: 'flex-start' }}>
        <Lock size={14} color={color.textMuted} style={{ marginTop: 2 }} />
        <T size="xs" color={color.textMuted} style={{ flex: 1 }}>
          This is an in-app spending permission, not a bank mandate. You can revoke it anytime from Spending permissions; pending payments then stop.
        </T>
      </View>
      {pin.sheet}
    </FlowScreen>
  );
}

function Field({ label, value, onChange, hint }: { label: string; value: string; onChange: (v: string) => void; hint?: string }) {
  return (
    <View>
      <T size="sm" color={color.textSecondary}>
        {label}
      </T>
      <View style={styles.field}>
        <T size="lg" weight="semibold">
          ₹
        </T>
        <TextInput value={value} onChangeText={(t) => onChange(t.replace(/[^0-9]/g, ''))} keyboardType="number-pad" style={styles.input} />
      </View>
      {hint ? (
        <T size="xs" color={color.danger}>
          {hint}
        </T>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space[3], paddingVertical: space[2] },
  chip: { height: 34, paddingHorizontal: space[3], borderRadius: radius.pill, borderWidth: 1, borderColor: color.hairline, justifyContent: 'center' },
  chipOn: { borderColor: color.navy, backgroundColor: color.cyanTint },
  mode: { flexDirection: 'row', gap: space[3], padding: space[3], borderRadius: radius.md, borderWidth: 1, borderColor: color.hairline },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: '#B6BBC6', marginTop: 2 },
  radioOn: { borderColor: color.navy, borderWidth: 6 },
  field: { flexDirection: 'row', alignItems: 'center', gap: space[1], height: 48, borderBottomWidth: 2, borderBottomColor: color.navy },
  input: { flex: 1, fontFamily: 'Inter_600SemiBold', fontSize: 20, color: color.text, height: 46 },
});

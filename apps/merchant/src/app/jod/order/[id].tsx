import React, { useState } from 'react';
import { Alert, Platform, StyleSheet, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Check, Circle } from 'lucide-react-native';
import { Button, Card, FlowScreen, KeyValue, Pill, SimulatedNote, T, api, color, label, radius, rs, space, useJodData } from '@paytm-clone/ui';
import type { JodOrder } from '@paytm-clone/ui';

const NEXT: Record<string, { status: string; title: string }> = {
  CONFIRMED: { status: 'PREPARING', title: 'Start preparing' },
  PREPARING: { status: 'OUT_FOR_DELIVERY', title: 'Mark out for delivery' },
  OUT_FOR_DELIVERY: { status: 'DELIVERED', title: 'Mark delivered' },
};
const PAKKA: [string, string][] = [
  ['agreement', 'Terms agreed'],
  ['reservation', 'Stock reserved'],
  ['confirmation', 'Order confirmed'],
  ['payment', 'Payment received'],
  ['preparation', 'Prepared'],
  ['delivery', 'Delivered'],
  ['receipt', 'Receipt verified'],
  ['noDisputes', 'No disputes'],
];

export default function MerchantOrder() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: o, reload } = useJodData<JodOrder & { requirementDeadline: string }>(`/jod/m/order?id=${id}`, (e) => e.orderId === id || e.type === 'payment');
  const [otp, setOtp] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  if (!o) return <FlowScreen title="Jod order" onBack={() => router.back()}>{null}</FlowScreen>;
  const next = NEXT[o.status];

  const move = async () => {
    if (!next) return;
    setErr(null);
    setBusy(true);
    try {
      await api.post('/jod/m/order/status', { id: o.id, status: next.status, otp });
      setOtp('');
      reload();
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };
  const cancel = () => {
    const go = async () => {
      try {
        await api.post('/jod/m/order/cancel', { id: o.id, reason: 'insufficient stock' });
        reload();
      } catch (e: any) {
        setErr(e.message);
      }
    };
    if (Platform.OS === 'web') return go();
    Alert.alert('Cancel this order?', 'The customer is refunded automatically and their agent will look for another shop.', [
      { text: 'Keep order', style: 'cancel' },
      { text: 'Cancel order', style: 'destructive', onPress: go },
    ]);
  };

  return (
    <FlowScreen
      title={`Order ${o.id.slice(-6).toUpperCase()}`}
      subtitle={`Paytm Jod · ${label(o.status)}`}
      onBack={() => router.back()}
      footer={
        next && o.status !== 'CANCELLED' ? (
          <View style={{ gap: space[2] }}>
            {next.status === 'DELIVERED' ? <TextInput value={otp} onChangeText={(t) => setOtp(t.replace(/\D/g, '').slice(0, 4))} placeholder="Customer's 4-digit delivery code" placeholderTextColor={color.textMuted} keyboardType="number-pad" style={styles.otp} /> : null}
            {err ? (
              <T size="sm" color={color.danger}>
                {err}
              </T>
            ) : null}
            <Button title={next.title} loading={busy} disabled={next.status === 'DELIVERED' && otp.length !== 4} onPress={move} />
          </View>
        ) : undefined
      }
    >
      <Card style={{ gap: space[2] }}>
        <View style={{ flexDirection: 'row', gap: space[2], flexWrap: 'wrap' }}>
          <Pill label={label(o.status)} tone={o.status === 'COMPLETED' ? 'ok' : o.status === 'CANCELLED' ? 'danger' : 'info'} />
          <Pill label={`Payment ${label(o.paymentStatus).toLowerCase()}`} tone={o.paymentStatus === 'PAID' ? 'ok' : o.paymentStatus === 'REFUNDED' ? 'warn' : 'muted'} />
          {Object.values(o.pakka).every(Boolean) ? <Pill label="Pakka ✓" tone="ok" /> : null}
        </View>
        {o.lines.map((l) => (
          <View key={l.sku} style={{ flexDirection: 'row' }}>
            <T size="md" style={{ flex: 1 }}>
              {l.qty} {l.unit} · {l.name}
            </T>
            <T size="md" tabular>
              {rs(l.linePaise)}
            </T>
          </View>
        ))}
        <View style={{ height: 1, backgroundColor: color.hairline, marginVertical: space[1] }} />
        <KeyValue k="Goods (negotiated)" v={rs(o.goodsPaise)} />
        <KeyValue k="Delivery" v={o.delivery === 'pickup' ? 'Pickup' : o.deliveryPaise ? rs(o.deliveryPaise) : 'Free'} />
        <KeyValue k="Order value" v={rs(o.totalPaise)} strong />
        <KeyValue k="First quote" v={rs(o.listPaise || o.totalPaise)} />
        <KeyValue k="Your cost (incl. delivery)" v={rs(o.costPaise || 0)} />
        <KeyValue k="Estimated profit" v={`${rs(o.profitPaise || 0)} · ${o.marginPct}%`} strong />
      </Card>

      <Card>
        <T size="sm" weight="semibold" style={{ marginBottom: space[2] }}>
          Pakka checklist
        </T>
        <View style={styles.pakka}>
          {PAKKA.map(([k, l]) => (
            <View key={k} style={styles.pk}>
              {o.pakka[k] ? <Check size={12} color={color.success} strokeWidth={3} /> : <Circle size={10} color={color.textMuted} />}
              <T size={12} color={o.pakka[k] ? color.text : color.textMuted}>
                {l}
              </T>
            </View>
          ))}
        </View>
        <T size="xs" color={color.textMuted} style={{ marginTop: space[2] }}>
          The order is complete only when delivery is verified with the customer’s code.
        </T>
      </Card>

      <Card style={{ gap: 4 }}>
        <T size="sm" weight="semibold">
          Timeline
        </T>
        {o.timeline.map((t, i) => (
          <T key={i} size="xs" color={color.textSecondary}>
            {new Date(t.at).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })} · {label(t.status)}
            {t.note ? ` · ${t.note}` : ''}
          </T>
        ))}
      </Card>

      {['CONFIRMED', 'PREPARING'].includes(o.status) ? <Button title="Cancel: can’t fulfil" kind="ghost" onPress={cancel} /> : null}
    </FlowScreen>
  );
}

const styles = StyleSheet.create({
  pakka: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 6 },
  pk: { width: '50%', flexDirection: 'row', alignItems: 'center', gap: 6 },
  otp: { height: 48, borderRadius: radius.md, borderWidth: 1, borderColor: color.hairline, paddingHorizontal: space[4], fontFamily: 'Inter_600SemiBold', fontSize: 18, letterSpacing: 6, color: color.text },
});

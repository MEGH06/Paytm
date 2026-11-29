import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { CreditCard } from 'lucide-react-native';
import { Button, Card, CheckList, FlowScreen, PaytmWordmark, RadioRow, ResultCard, T, api, color, dateLabel, radius, space } from '@paytm-clone/ui';
import { useApi } from '../lib/useApi';

const PLANS = [
  { id: 'rent', label: 'Rent', sub: '₹499 per month · installation free' },
  { id: 'buy', label: 'Buy', sub: '₹4,999 one-time · 1 year warranty' },
];

export default function CardMachine() {
  const orders = useApi<{ orders: { id: string; plan: string; eta: string; status: string }[] }>('/m/edc/orders');
  const [plan, setPlan] = useState('rent');
  const [busy, setBusy] = useState(false);
  const [placed, setPlaced] = useState<{ id: string; eta: string } | null>(null);

  const order = async () => {
    setBusy(true);
    try {
      const r = await api.post<{ order: { id: string; eta: string } }>('/m/edc/order', { plan });
      setPlaced(r.order);
      orders.reload();
    } finally {
      setBusy(false);
    }
  };

  if (placed)
    return (
      <FlowScreen title="Card Machine" onBack={() => router.back()}>
        <ResultCard title="Order placed" body={`Order ${placed.id}. Our field agent will install your card machine by ${dateLabel(placed.eta)}.`} action="Done" onAction={() => router.back()} />
      </FlowScreen>
    );

  return (
    <FlowScreen title="Card Machine (POS)" subtitle="Accept card, UPI & wallet payments at your store" onBack={() => router.back()} footer={<Button title="Order Machine" loading={busy} onPress={order} />}>
      <Card style={{ alignItems: 'center' }}>
        <View style={styles.machine}>
          <View style={styles.screen}>
            <PaytmWordmark height={14} onDark />
            <T size="xs" color="#FFFFFF" style={{ marginTop: 4 }}>
              Tap · Insert · Scan
            </T>
          </View>
          <View style={styles.keys}>
            {Array.from({ length: 12 }).map((_, i) => (
              <View key={i} style={styles.key} />
            ))}
          </View>
        </View>
      </Card>
      <Card>
        <CheckList items={['Accept all major cards', 'UPI and wallet payments on the same device', 'Easy to set up, settles with your Paytm payments']} />
      </Card>
      {PLANS.map((p) => (
        <RadioRow key={p.id} title={p.label} subtitle={p.sub} selected={plan === p.id} onPress={() => setPlan(p.id)} left={<CreditCard size={20} color={color.navy} />} />
      ))}
      {orders.data?.orders.length ? (
        <T size="sm" color={color.textSecondary} align="center">
          Last order {orders.data.orders[0].id} · {orders.data.orders[0].status}
        </T>
      ) : null}
    </FlowScreen>
  );
}

const styles = StyleSheet.create({
  machine: { width: 140, height: 220, borderRadius: radius.lg, backgroundColor: '#1F2A5C', padding: space[3], alignItems: 'center' },
  screen: { width: '100%', height: 80, borderRadius: radius.sm, backgroundColor: color.cyan, alignItems: 'center', justifyContent: 'center' },
  keys: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, width: 104, marginTop: space[4], justifyContent: 'center' },
  key: { width: 26, height: 18, borderRadius: 4, backgroundColor: '#3A4785' },
});

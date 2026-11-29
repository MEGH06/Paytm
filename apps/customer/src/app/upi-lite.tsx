import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowDownLeft, Zap } from 'lucide-react-native';
import { Avatar, Button, Card, Divider, T, TopBar, api, color, inr, radius, space, when } from '@paytm-clone/ui';
import type { CustomerHome, Txn } from '@paytm-clone/ui';
import { useApi } from '../lib/useApi';
import { PinSheet } from '../components/PinSheet';

type Lite = { balance: number; limit: number; perPayment: number; txns: Txn[]; topups: { id: string; amount: number; from: string; at: string }[] };

export default function UpiLite() {
  const insets = useSafeAreaInsets();
  const lite = useApi<Lite>('/c/lite');
  const home = useApi<CustomerHome>('/c/home');
  const [amount, setAmount] = useState('');
  const [pin, setPin] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const bank = home.data?.accounts.find((a) => a.primary);
  const room = lite.data ? lite.data.limit - lite.data.balance : 0;

  const add = async () => {
    setBusy(true);
    setErr(null);
    try {
      await api.post('/c/lite/add', { amount: Number(amount), accountId: bank?.id });
      setPin(false);
      setAmount('');
      lite.reload();
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };

  const history = [
    ...(lite.data?.txns || []).map((t) => ({ id: t.id, title: t.party.name, sub: when(t.createdAt), amount: -t.amount })),
    ...(lite.data?.topups || []).map((t) => ({ id: t.id, title: 'Added money', sub: `${when(t.at)} · from ${t.from}`, amount: t.amount })),
  ];

  return (
    <View style={{ flex: 1, backgroundColor: color.bg, paddingTop: insets.top }}>
      <TopBar title="UPI Lite" subtitle="PIN-free payments up to ₹1,000" onBack={() => router.back()} />
      <ScrollView contentContainerStyle={{ padding: space[4], gap: space[4], paddingBottom: space[8] }} keyboardShouldPersistTaps="handled">
        <View style={styles.hero}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}>
            <Zap size={18} color="#FFFFFF" fill="#FFFFFF" />
            <T size="md" weight="semibold" color="#FFFFFF">
              UPI Lite balance
            </T>
          </View>
          <T size={36} weight="bold" color="#FFFFFF" tabular style={{ lineHeight: 46, marginTop: space[2] }}>
            {lite.data ? inr(lite.data.balance) : '—'}
          </T>
          <T size="sm" color="rgba(255,255,255,0.8)">
            Linked to {bank ? `${bank.bank} ${bank.label.replace(/^.*(••\d+)$/, '$1')}` : 'your bank'} · max balance ₹5,000
          </T>
        </View>

        <Card>
          <T size="base" weight="semibold">
            Add money
          </T>
          <View style={styles.amountRow}>
            <T size="xl" weight="semibold">
              ₹
            </T>
            <TextInput value={amount} onChangeText={(t) => setAmount(t.replace(/\D/g, '').slice(0, 4))} keyboardType="number-pad" placeholder="0" placeholderTextColor="#C5CAD3" style={styles.amountInput} />
          </View>
          <View style={{ flexDirection: 'row', gap: space[2] }}>
            {[500, 1000, 2000].map((v) => (
              <Pressable key={v} onPress={() => setAmount(String(Math.min(v, room)))} style={[styles.chip, Number(amount) === v && styles.chipOn]}>
                <T size="md" weight="medium" tabular>
                  + {inr(v)}
                </T>
              </Pressable>
            ))}
          </View>
          {err && !pin ? (
            <T size="sm" color={color.danger} style={{ marginTop: space[2] }}>
              {err}
            </T>
          ) : null}
          <Button title="Add Money" style={{ marginTop: space[4] }} disabled={!Number(amount) || Number(amount) > room} onPress={() => setPin(true)} />
          <T size="xs" color={color.textMuted} style={{ marginTop: space[2] }}>
            You can add up to {inr(room)} more. Payments of up to ₹1,000 from UPI Lite need no PIN.
          </T>
        </Card>

        <Card padded={false}>
          <T size="base" weight="semibold" style={{ padding: space[4] }}>
            UPI Lite history
          </T>
          {history.length === 0 ? (
            <T size="md" color={color.textSecondary} style={{ paddingHorizontal: space[4], paddingBottom: space[4] }}>
              Pay with UPI Lite at any QR to see payments here
            </T>
          ) : null}
          {history.map((h, i) => (
            <View key={h.id}>
              <View style={styles.row}>
                <Avatar name={h.title} size={40} Icon={h.amount > 0 ? ArrowDownLeft : undefined} />
                <View style={{ flex: 1, marginLeft: space[3] }}>
                  <T size="base" weight="medium">
                    {h.title}
                  </T>
                  <T size="sm" color={color.textSecondary}>
                    {h.sub}
                  </T>
                </View>
                <T size="base" weight="semibold" tabular color={h.amount > 0 ? color.success : color.text}>
                  {h.amount > 0 ? '+ ' : '- '}
                  {inr(Math.abs(h.amount))}
                </T>
              </View>
              {i < history.length - 1 ? <Divider inset={68} /> : null}
            </View>
          ))}
        </Card>
      </ScrollView>

      <PinSheet
        visible={pin}
        bankLabel={bank ? `${bank.bank} ${bank.label.replace(/^.*(••\d+)$/, '$1')}` : ''}
        payeeName="UPI Lite"
        amount={Number(amount)}
        busy={busy}
        error={err}
        onCancel={() => setPin(false)}
        onSubmit={add}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { backgroundColor: color.navy, borderRadius: radius.xl, padding: space[5] },
  amountRow: { flexDirection: 'row', alignItems: 'center', gap: space[1], marginVertical: space[3] },
  amountInput: { flex: 1, fontFamily: 'Inter_600SemiBold', fontSize: 28, color: color.text, padding: 0 },
  chip: { height: 36, paddingHorizontal: space[3], borderRadius: radius.pill, borderWidth: 1, borderColor: color.hairline, justifyContent: 'center' },
  chipOn: { borderColor: color.navy, backgroundColor: color.cyanTint },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space[4], paddingVertical: space[3] },
});

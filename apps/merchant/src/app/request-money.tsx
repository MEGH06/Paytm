import React, { useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import QRCode from 'react-native-qrcode-svg';
import { Link2 } from 'lucide-react-native';
import { Button, Card, T, TopBar, api, color, inr, radius, space } from '@paytm-clone/ui';

export default function RequestMoney() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ amount?: string; note?: string }>();
  const [amount, setAmount] = useState((params.amount || '').replace(/[^0-9]/g, ''));
  const [note, setNote] = useState(params.note || '');
  const [link, setLink] = useState<{ link: string; amount: number; note: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const create = async () => {
    setBusy(true);
    try {
      setLink(await api.post('/m/payment-link', { amount: Number(amount), note }));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: color.bg, paddingTop: insets.top }}>
      <TopBar title="Request Money" subtitle="Share a payment link" onBack={() => router.back()} />
      <ScrollView contentContainerStyle={{ padding: space[4], gap: space[4] }} keyboardShouldPersistTaps="handled">
        <Card>
          <T size="sm" color={color.textSecondary}>
            Amount
          </T>
          <View style={styles.amountRow}>
            <T size={28} weight="semibold">
              ₹
            </T>
            <TextInput value={amount} onChangeText={(t) => setAmount(t.replace(/\D/g, '').slice(0, 7))} placeholder="0" placeholderTextColor="#C5CAD3" keyboardType="number-pad" style={styles.amount} />
          </View>
          <TextInput value={note} onChangeText={setNote} placeholder="Add a note, e.g. monthly ration" placeholderTextColor={color.textMuted} style={styles.note} />
        </Card>
        {link ? (
          <Card style={{ alignItems: 'center' }}>
            <QRCode value={link.link} size={160} />
            <T size="base" weight="semibold" style={{ marginTop: space[3] }}>
              {inr(link.amount)} payment link
            </T>
            <View style={styles.linkRow}>
              <Link2 size={16} color={color.cyanInk} />
              <T size="md" color={color.cyanInk}>
                {link.link}
              </T>
            </View>
          </Card>
        ) : null}
      </ScrollView>
      <View style={{ padding: space[4], paddingBottom: insets.bottom + space[3] }}>
        <Button title={link ? 'Create another link' : 'Create payment link'} disabled={!Number(amount)} loading={busy} onPress={create} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  amountRow: { flexDirection: 'row', alignItems: 'center', gap: space[1], marginTop: space[1] },
  amount: { flex: 1, fontFamily: 'Inter_600SemiBold', fontSize: 36, color: color.text, padding: 0 },
  note: { marginTop: space[4], height: 44, borderRadius: radius.sm, borderWidth: 1, borderColor: '#C9CDD6', paddingHorizontal: space[3], fontFamily: 'Inter_400Regular', fontSize: 15, color: color.text },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: space[1], marginTop: space[1] },
});

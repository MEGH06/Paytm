import React, { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { Landmark, Search } from 'lucide-react-native';
import { Avatar, Button, Card, CheckList, FlowScreen, RadioRow, ResultCard, T, api, color, radius, space } from '@paytm-clone/ui';
import { useApi } from '../lib/useApi';
import { usePinPay } from '../lib/usePinPay';

const BANKS = ['HDFC Bank', 'ICICI Bank', 'Axis Bank', 'SBI Card', 'Kotak Mahindra Bank', 'Bank of Baroda'];
type RC = { id: string; bank: string; name: string; last4: string; limit: number };

export default function LinkRupay() {
  const [step, setStep] = useState<'intro' | 'bank' | 'card' | 'done'>('intro');
  const [bank, setBank] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [card, setCard] = useState<RC | null>(null);
  const cards = useApi<{ cards: RC[] }>(bank ? `/c/rupay/cards?bank=${encodeURIComponent(bank)}` : null);
  const pin = usePinPay();
  const back = () => (step === 'intro' || step === 'done' ? router.back() : setStep(step === 'card' ? 'bank' : 'intro'));

  const link = () =>
    card &&
    pin.start({
      payee: card.name,
      title: 'Set or enter the UPI PIN for this card',
      run: () => api.post('/c/rupay/link', card),
      onDone: () => setStep('done'),
    });

  if (step === 'done' && card)
    return (
      <FlowScreen title="Link RuPay Credit Card" onBack={back}>
        <ResultCard title="Linking Complete" body={`${card.name} •••• ${card.last4} is linked to UPI. You can now pay at merchant UPI QR codes using your credit card.`} action="Scan & Pay" onAction={() => router.replace('/scan')} />
      </FlowScreen>
    );

  if (step === 'intro')
    return (
      <FlowScreen title="Link RuPay Credit Card" onBack={back} footer={<Button title="Link Now" onPress={() => setStep('bank')} />}>
        <Card>
          <T size="h2" weight="semibold">
            Link RuPay Credit Card to UPI
          </T>
          <T size={28} weight="bold" color={color.navy} style={{ fontStyle: 'italic', marginVertical: space[4] }}>
            RuPay
          </T>
          <CheckList items={['Pay with your credit card on UPI', 'Works at supported merchant outlets', 'Safe and secure with your UPI PIN']} />
          <T size="xs" color={color.textMuted} style={{ marginTop: space[4] }}>
            Credit card on UPI works for merchant payments only, not person-to-person transfers.
          </T>
        </Card>
      </FlowScreen>
    );

  if (step === 'bank')
    return (
      <FlowScreen title="Select Your Bank" onBack={back}>
        <View style={styles.search}>
          <Search size={18} color={color.textMuted} />
          <TextInput value={q} onChangeText={setQ} placeholder="Search bank" placeholderTextColor={color.textMuted} style={styles.input} />
        </View>
        {BANKS.filter((b) => b.toLowerCase().includes(q.toLowerCase())).map((b) => (
          <RadioRow
            key={b}
            title={b}
            selected={bank === b}
            left={<Avatar name={b} size={36} Icon={Landmark} />}
            onPress={() => {
              setBank(b);
              setCard(null);
              setStep('card');
            }}
          />
        ))}
      </FlowScreen>
    );

  return (
    <FlowScreen title="Select Credit Card" subtitle={bank || ''} onBack={back} footer={<Button title="Link Card" disabled={!card} onPress={link} />}>
      <T size="sm" color={color.textSecondary}>
        Eligible RuPay credit cards found on your mobile number
      </T>
      {(cards.data?.cards || []).map((c) => (
        <RadioRow key={c.id} title={c.name} subtitle={`•••• ${c.last4}`} selected={card?.id === c.id} onPress={() => setCard(c)} right={<T size="sm" weight="bold" color={color.navy} style={{ fontStyle: 'italic' }}>RuPay</T>} />
      ))}
      {pin.sheet}
    </FlowScreen>
  );
}

const styles = StyleSheet.create({
  search: { flexDirection: 'row', alignItems: 'center', gap: space[2], height: 44, borderRadius: radius.md, backgroundColor: color.surface, borderWidth: 1, borderColor: color.hairline, paddingHorizontal: space[3] },
  input: { flex: 1, fontFamily: 'Inter_400Regular', fontSize: 15, color: color.text },
});

import React, { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Bike, Car, CarTaxiFront, PersonStanding } from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import { Avatar, Button, Card, CheckList, Divider, FlowScreen, KeyValue, T, api, color, inr, radius, space } from '@paytm-clone/ui';
import type { Txn } from '@paytm-clone/ui';
import { useApi } from '../../lib/useApi';
import { usePinPay } from '../../lib/usePinPay';

type Kind = 'car' | 'bike' | 'taxi' | 'accident';
type Quote = { id: string; insurer: string; plan: string; price: number; cover: string[] };
type Q = { vehicle: { number: string; model: string; year: number; idv: number } | null; quotes: Quote[] };
const KINDS: { key: Kind; label: string; Icon: LucideIcon }[] = [
  { key: 'car', label: 'Car', Icon: Car },
  { key: 'bike', label: 'Bike', Icon: Bike },
  { key: 'taxi', label: 'Taxi', Icon: CarTaxiFront },
  { key: 'accident', label: 'Personal Accident', Icon: PersonStanding },
];

export default function Motor() {
  const params = useLocalSearchParams<{ type?: Kind }>();
  const [kind, setKind] = useState<Kind>(params.type || 'car');
  const [num, setNum] = useState('DL10AB1234');
  const [step, setStep] = useState<'entry' | 'quotes' | 'details' | 'review'>('entry');
  const [q, setQ] = useState<Quote | null>(null);
  const quotes = useApi<Q>(step !== 'entry' ? `/c/motor/quotes?type=${kind}&number=${num}` : null);
  const pin = usePinPay();
  const valid = kind === 'accident' || /^[A-Z]{2}\d{1,2}[A-Z]{0,3}\d{4}$/.test(num);
  const label = KINDS.find((k) => k.key === kind)!.label;

  const buy = () =>
    q &&
    pin.start({
      amount: q.price,
      payee: q.insurer,
      run: (accountId) =>
        api.post<{ txn: Txn; coins: number; policy: { id: string } }>('/c/insurance/purchase', {
          insurer: q.insurer,
          amount: q.price,
          accountId,
          note: `${label} insurance · ${q.plan}${kind !== 'accident' ? ' · ' + num : ''}`,
        }),
    });

  if (step === 'entry')
    return (
      <FlowScreen title="Motor Insurance" onBack={() => router.back()} footer={<Button title="Get Quotes" disabled={!valid} onPress={() => setStep('quotes')} />}>
        <Card>
          <View style={{ flexDirection: 'row' }}>
            {KINDS.map((k) => (
              <Pressable key={k.key} onPress={() => setKind(k.key)} style={{ flex: 1, alignItems: 'center', gap: space[2] }}>
                <View style={[styles.kind, kind === k.key && styles.kindOn]}>
                  <k.Icon size={24} color={kind === k.key ? '#FFFFFF' : color.navy} strokeWidth={1.5} />
                </View>
                <T size="xs" weight={kind === k.key ? 'semibold' : 'medium'} align="center">
                  {k.label}
                </T>
              </Pressable>
            ))}
          </View>
        </Card>
        {kind !== 'accident' ? (
          <Card>
            <T size="sm" color={color.textSecondary}>
              Enter Vehicle Number
            </T>
            <TextInput value={num} onChangeText={(t) => setNum(t.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10))} autoCapitalize="characters" style={styles.input} />
          </Card>
        ) : (
          <Card>
            <T size="base" weight="semibold">
              Personal Accident Cover
            </T>
            <T size="md" color={color.textSecondary} style={{ marginTop: space[1] }}>
              Protection for you and your family against accidental death and disability.
            </T>
          </Card>
        )}
      </FlowScreen>
    );

  if (step === 'quotes')
    return (
      <FlowScreen title="Compare Quotes" subtitle={quotes.data?.vehicle ? `${quotes.data.vehicle.model} · ${quotes.data.vehicle.number}` : label} onBack={() => setStep('entry')}>
        {(quotes.data?.quotes || []).map((x) => (
          <Card key={x.id} style={{ flexDirection: 'row', alignItems: 'center', gap: space[3] }}>
            <Avatar name={x.insurer} size={40} />
            <View style={{ flex: 1 }}>
              <T size="base" weight="semibold">
                {x.insurer}
              </T>
              <T size="sm" color={color.textSecondary} tabular>
                {inr(x.price)} / year
              </T>
            </View>
            <Pressable
              style={styles.view}
              onPress={() => {
                setQ(x);
                setStep('details');
              }}
            >
              <T size="sm" weight="semibold" color="#FFFFFF">
                View Plan
              </T>
            </Pressable>
          </Card>
        ))}
      </FlowScreen>
    );

  if (step === 'details' && q)
    return (
      <FlowScreen title="Plan Details" onBack={() => setStep('quotes')} footer={<Button title={`Continue · ${inr(q.price)}`} onPress={() => setStep('review')} />}>
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[3], marginBottom: space[4] }}>
            <Avatar name={q.insurer} size={44} />
            <View>
              <T size="base" weight="semibold">
                {q.insurer}
              </T>
              <T size="sm" color={color.textSecondary}>
                {q.plan}
              </T>
            </View>
          </View>
          <CheckList items={q.cover} />
          <T size="sm" weight="semibold" color={color.cyanInk} style={{ marginTop: space[4] }}>
            View exclusions
          </T>
        </Card>
      </FlowScreen>
    );

  return (
    <FlowScreen title="Review & Buy" onBack={() => setStep('details')} footer={<Button title="Pay & Secure" onPress={buy} />}>
      {q ? (
        <Card>
          <KeyValue k="Plan" v={`${q.insurer} ${q.plan}`} />
          {quotes.data?.vehicle ? <KeyValue k="Vehicle" v={`${quotes.data.vehicle.number} · ${quotes.data.vehicle.model}`} /> : null}
          {quotes.data?.vehicle ? <KeyValue k="Insured declared value" v={inr(quotes.data.vehicle.idv)} /> : null}
          <KeyValue k="Policy period" v="1 year" />
          <Divider style={{ marginVertical: space[2] }} />
          <KeyValue k="Premium (incl. GST)" v={inr(q.price)} strong />
        </Card>
      ) : null}
      <T size="xs" color={color.textMuted} align="center">
        Policy issued by the insurer; Paytm acts as the distributor.
      </T>
      {pin.sheet}
    </FlowScreen>
  );
}

const styles = StyleSheet.create({
  kind: { width: 52, height: 52, borderRadius: 26, backgroundColor: color.cyanTint, alignItems: 'center', justifyContent: 'center' },
  kindOn: { backgroundColor: color.navy },
  input: { marginTop: space[2], height: 52, borderRadius: radius.sm, borderWidth: 1, borderColor: '#C9CDD6', paddingHorizontal: space[3], fontFamily: 'Inter_600SemiBold', fontSize: 18, letterSpacing: 1, color: color.text },
  view: { height: 32, paddingHorizontal: space[3], borderRadius: radius.pill, backgroundColor: color.cyan, justifyContent: 'center' },
});

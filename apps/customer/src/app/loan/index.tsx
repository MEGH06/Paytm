import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { SimulateLink } from '../../components/IntelCards';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Minus, Plus } from 'lucide-react-native';
import { Button, Card, Divider, T, TopBar, color, inr, radius, space } from '@paytm-clone/ui';

const RATE = 0.16; // p.a., illustrative
const FEE = 0.02;

export default function Loan() {
  const insets = useSafeAreaInsets();
  const [amount, setAmount] = useState(100000);
  const [months, setMonths] = useState(12);
  const r = RATE / 12;
  const emi = Math.round((amount * r * Math.pow(1 + r, months)) / (Math.pow(1 + r, months) - 1));
  const fee = Math.round(amount * FEE * 1.18);
  const step = (d: number) => setAmount((a) => Math.min(200000, Math.max(10000, a + d)));

  return (
    <View style={{ flex: 1, backgroundColor: color.bg, paddingTop: insets.top }}>
      <TopBar title="Personal Loan" subtitle="By partner NBFCs & banks" onBack={() => router.back()} />
      <ScrollView contentContainerStyle={{ padding: space[4], gap: space[4], paddingBottom: space[8] }}>
        <Card>
          <T size="sm" color={color.textSecondary}>
            You are pre-qualified for up to
          </T>
          <T size="h1" weight="bold" tabular>
            {inr(200000)}
          </T>
          <T size="sm" color={color.textSecondary}>
            Offer from our lending partner, based on your Paytm activity
          </T>
        </Card>
        <Card>
          <T size="base" weight="semibold">
            How much do you need?
          </T>
          <View style={styles.stepper}>
            <Pressable onPress={() => step(-10000)} style={styles.stepBtn}>
              <Minus size={18} color={color.navy} />
            </Pressable>
            <T size="h2" weight="semibold" tabular style={{ flex: 1, textAlign: 'center' }}>
              {inr(amount)}
            </T>
            <Pressable onPress={() => step(10000)} style={styles.stepBtn}>
              <Plus size={18} color={color.navy} />
            </Pressable>
          </View>
          <T size="base" weight="semibold" style={{ marginTop: space[5], marginBottom: space[3] }}>
            Tenure
          </T>
          <View style={{ flexDirection: 'row', gap: space[2] }}>
            {[6, 12, 24, 36].map((m) => (
              <Pressable key={m} onPress={() => setMonths(m)} style={[styles.tenure, m === months && styles.tenureOn]}>
                <T size="md" weight={m === months ? 'semibold' : 'regular'}>
                  {m} months
                </T>
              </Pressable>
            ))}
          </View>
        </Card>
        <Card>
          <Pair k="Monthly EMI" v={inr(emi)} strong />
          <Divider style={{ marginVertical: space[3] }} />
          <Pair k="Interest rate" v="16% p.a." />
          <Pair k="Processing fee (incl. GST)" v={inr(fee)} />
          <Pair k="Amount credited to your bank" v={inr(amount - fee)} />
          <Pair k="Total amount payable" v={inr(emi * months + fee)} />
          <T size="xs" color={color.textMuted} style={{ marginTop: space[2] }}>
            Illustrative figures. The lender shares a Key Fact Statement before you accept.
          </T>
        </Card>
        <SimulateLink product="loan" amount={amount} tenure={months} />
      </ScrollView>
      <View style={{ padding: space[4], paddingBottom: insets.bottom + space[3] }}>
        <Button title="Get Money" onPress={() => router.push({ pathname: '/loan/apply', params: { amount: String(amount), months: String(months), emi: String(emi), fee: String(fee) } })} />
      </View>
    </View>
  );
}

function Pair({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: space[2] }}>
      <T size={strong ? 'base' : 'md'} weight={strong ? 'semibold' : 'regular'} color={strong ? color.text : color.textSecondary}>
        {k}
      </T>
      <T size={strong ? 'lg' : 'md'} weight="semibold" tabular>
        {v}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  stepper: { flexDirection: 'row', alignItems: 'center', marginTop: space[4], gap: space[3] },
  stepBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: color.cyanTint, alignItems: 'center', justifyContent: 'center' },
  tenure: { flex: 1, height: 40, borderRadius: radius.sm, borderWidth: 1, borderColor: color.hairline, alignItems: 'center', justifyContent: 'center' },
  tenureOn: { borderColor: color.navy, backgroundColor: color.cyanTint },
});

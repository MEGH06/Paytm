import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Button, Card, CheckList, FlowScreen, RadioRow, T, api, color, inr, radius, space } from '@paytm-clone/ui';
import type { Txn } from '@paytm-clone/ui';
import { usePinPay } from '../../lib/usePinPay';

type Kind = 'topup' | 'cancer' | 'critical';
const COVERS: Record<Kind, { title: string; blurb: string; points: string[]; options: { label: string; base: number }[]; plans: { insurer: string; plan: string; mult: number }[] }> = {
  topup: {
    title: 'Super Top-Up Cover',
    blurb: 'Extra protection over your existing health insurance',
    points: ['Covers high hospital bills beyond your base policy', 'Works with your existing policy', 'Low premium for a large cover'],
    options: [
      { label: '₹5 Lakh – ₹50 Lakh', base: 199 },
      { label: '₹10 Lakh – ₹1 Crore', base: 329 },
    ],
    plans: [
      { insurer: 'Care Health Insurance', plan: 'Enhance', mult: 1 },
      { insurer: 'Niva Bupa', plan: 'Health Recharge', mult: 1.08 },
    ],
  },
  cancer: {
    title: 'Cancer Care Plan',
    blurb: 'Financial support for cancer treatment',
    points: ['Lump-sum payout on diagnosis', 'Covers all stages of cancer', 'Cashless at network hospitals'],
    options: [
      { label: '₹5 Lakh – ₹1 Crore', base: 149 },
      { label: '₹25 Lakh', base: 289 },
    ],
    plans: [
      { insurer: 'Aditya Birla Health Insurance', plan: 'Activ Secure Cancer', mult: 1 },
      { insurer: 'HDFC ERGO', plan: 'Critical Illness Cancer', mult: 1.12 },
    ],
  },
  critical: {
    title: 'Critical Illness Cover',
    blurb: 'Lump-sum payout for 30+ critical illnesses',
    points: ['Covers heart attack, stroke, kidney failure and more', 'Payout regardless of hospital bills', 'Use the money as you need'],
    options: [
      { label: '₹10 Lakh', base: 239 },
      { label: '₹25 Lakh', base: 469 },
    ],
    plans: [
      { insurer: 'ICICI Lombard', plan: 'Critical Shield', mult: 1 },
      { insurer: 'Bajaj Allianz', plan: 'Critical Illness', mult: 1.06 },
    ],
  },
};

export default function Cover() {
  const { type = 'topup' } = useLocalSearchParams<{ type?: Kind }>();
  const c = COVERS[type] || COVERS.topup;
  const [opt, setOpt] = useState(0);
  const [plan, setPlan] = useState(0);
  const [step, setStep] = useState<'cover' | 'plans'>('cover');
  const pin = usePinPay();
  const price = (i: number) => Math.round(c.options[opt].base * c.plans[i].mult);

  const buy = () =>
    pin.start({
      amount: price(plan),
      payee: c.plans[plan].insurer,
      run: (accountId) => api.post<{ txn: Txn; coins: number; policy: { id: string } }>('/c/insurance/purchase', { insurer: c.plans[plan].insurer, amount: price(plan), accountId, note: `${c.title} · ${c.options[opt].label} · monthly` }),
    });

  if (step === 'plans')
    return (
      <FlowScreen title={c.title} subtitle={`Cover ${c.options[opt].label}`} onBack={() => setStep('cover')} footer={<Button title={`Buy · ${inr(price(plan))}/month`} onPress={buy} />}>
        {c.plans.map((p, i) => (
          <RadioRow key={p.insurer} title={p.insurer} subtitle={p.plan} selected={plan === i} onPress={() => setPlan(i)} right={<T size="md" weight="semibold" tabular>{inr(price(i))}/mo</T>} />
        ))}
        {pin.sheet}
      </FlowScreen>
    );

  return (
    <FlowScreen title={c.title} onBack={() => router.back()} footer={<Button title="View Plans" onPress={() => setStep('plans')} />}>
      <Card>
        <T size="lg" weight="semibold">
          {c.title}
        </T>
        <T size="md" color={color.textSecondary} style={{ marginTop: space[1], marginBottom: space[4] }}>
          {c.blurb}
        </T>
        <CheckList items={c.points} />
      </Card>
      <T size="base" weight="semibold">
        Coverage
      </T>
      <View style={{ flexDirection: 'row', gap: space[2], flexWrap: 'wrap' }}>
        {c.options.map((o, i) => (
          <Pressable key={o.label} onPress={() => setOpt(i)} style={[styles.chip, opt === i && styles.chipOn]}>
            <T size="md" weight={opt === i ? 'semibold' : 'regular'}>
              {o.label}
            </T>
          </Pressable>
        ))}
      </View>
    </FlowScreen>
  );
}

const styles = StyleSheet.create({
  chip: { height: 44, paddingHorizontal: space[4], borderRadius: radius.pill, borderWidth: 1, borderColor: color.hairline, backgroundColor: color.surface, justifyContent: 'center' },
  chipOn: { borderColor: '#8E3FB8', borderWidth: 2 },
});

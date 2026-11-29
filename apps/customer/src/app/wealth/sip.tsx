import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Button, Card, CheckList, FlowScreen, RadioRow, ResultCard, T, api, color, inr, radius, space } from '@paytm-clone/ui';
import { usePinPay } from '../../lib/usePinPay';

const FUNDS = ['Paytm Growth Fund (Equity - Moderately High)', 'Balanced Advantage Fund', 'Short Duration Debt Fund'];

export default function StartSip() {
  const params = useLocalSearchParams<{ fund?: string }>();
  const [perDay, setPerDay] = useState(21);
  const [fund, setFund] = useState(params.fund && FUNDS.includes(params.fund) ? params.fund : FUNDS[0]);
  const [done, setDone] = useState<string | null>(null);
  const pin = usePinPay();

  const start = () =>
    pin.start({
      payee: 'UPI AutoPay mandate',
      title: 'Enter UPI PIN to approve the SIP mandate',
      amount: perDay,
      run: () => api.post('/c/wealth/sip', { fund, perDay }),
      onDone: () => setDone(fund),
    });

  if (done)
    return (
      <FlowScreen title="Start a SIP" onBack={() => router.back()}>
        <ResultCard title="SIP started" body={`${inr(perDay)} a day into ${done}. The first instalment is debited tomorrow. You can pause it any time from UPI AutoPay.`} action="View my AutoPay" onAction={() => router.replace('/autopay')} />
      </FlowScreen>
    );

  return (
    <FlowScreen title="Start a SIP" onBack={() => router.back()} footer={<Button title="Start SIP" onPress={start} />}>
      <Card>
        <T size="sm" color={color.textSecondary}>
          SIP Amount
        </T>
        <T size="h1" weight="bold" tabular>
          {inr(perDay)} per day
        </T>
        <T size="sm" color={color.textSecondary}>
          ≈ {inr(perDay * 30)} per month
        </T>
        <View style={{ flexDirection: 'row', gap: space[2], marginTop: space[4] }}>
          {[21, 51, 101, 251].map((v) => (
            <Pressable key={v} onPress={() => setPerDay(v)} style={[styles.chip, perDay === v && styles.chipOn]}>
              <T size="md" weight={perDay === v ? 'semibold' : 'regular'} tabular>
                ₹{v}
              </T>
            </Pressable>
          ))}
        </View>
      </Card>
      <T size="base" weight="semibold">
        Fund
      </T>
      {FUNDS.map((f) => (
        <RadioRow key={f} title={f} selected={f === fund} onPress={() => setFund(f)} />
      ))}
      <Card>
        <CheckList items={['Start small, build big', 'Auto-invest every day through UPI AutoPay', 'Pause or modify anytime']} />
      </Card>
      <T size="xs" color={color.textMuted} align="center">
        Mutual fund investments are subject to market risks.
      </T>
      {pin.sheet}
    </FlowScreen>
  );
}

const styles = StyleSheet.create({
  chip: { height: 40, paddingHorizontal: space[4], borderRadius: radius.pill, borderWidth: 1, borderColor: color.hairline, justifyContent: 'center' },
  chipOn: { borderColor: color.navy, backgroundColor: color.cyanTint },
});

import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Building2, ChevronRight, CircleCheck, Landmark, MapPin, Store, UserCheck } from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import { Button, Card, CheckList, FlowScreen, KeyValue, PaytmBusinessLogo, RadioRow, ResultCard, T, api, color, radius, space } from '@paytm-clone/ui';
import { useApi } from '../lib/useApi';

type Kyc = { business: string; identity: string; address: string; bankChanged: boolean };
const BANKS = ['HDFC Bank ••5443', 'HDFC Bank ••4331', 'State Bank of India ••0921', 'ICICI Bank ••7710'];

export default function Onboarding() {
  const { data, reload } = useApi<{ kyc: Kyc; bankLabel: string }>('/m/kyc');
  const [step, setStep] = useState<'welcome' | 'kyc' | 'address' | 'bank' | 'done'>('welcome');
  const [bank, setBank] = useState<string | null>(null);
  const kyc = data?.kyc;

  const ITEMS: { key: keyof Kyc; label: string; sub: string; Icon: LucideIcon }[] = [
    { key: 'business', label: 'Business Details', sub: 'Sharma Kirana Store · Grocery store', Icon: Building2 },
    { key: 'identity', label: 'Identity Verification', sub: 'Via secure partner (PAN, Aadhaar)', Icon: UserCheck },
    { key: 'address', label: 'Business Address', sub: 'Shop 4, Saki Naka Road, Andheri East', Icon: MapPin },
  ];

  if (step === 'welcome')
    return (
      <FlowScreen title="Paytm for Business" onBack={() => router.back()} footer={<Button title="Get Started" onPress={() => setStep('kyc')} />}>
        <Card style={{ alignItems: 'center' }}>
          <PaytmBusinessLogo height={28} />
          <View style={styles.shop}>
            <Store size={56} color={color.navy} strokeWidth={1.25} />
          </View>
          <T size="h2" weight="semibold" align="center">
            Grow your business with Paytm
          </T>
        </Card>
        <Card>
          <CheckList items={['Accept payments from all UPI apps, cards and wallets', 'Track sales and settlements in one place', 'Get business loans, insurance and more']} />
        </Card>
      </FlowScreen>
    );

  if (step === 'kyc')
    return (
      <FlowScreen title="Business KYC" subtitle="Complete a quick KYC to activate your account" onBack={() => setStep('welcome')} footer={<Button title="Continue" disabled={kyc?.address !== 'done'} onPress={() => setStep('bank')} />}>
        {ITEMS.map((x) => {
          const done = kyc?.[x.key] === 'done';
          return (
            <Pressable key={x.key} disabled={done} onPress={() => setStep('address')}>
              <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space[3] }}>
                <x.Icon size={22} color={color.navy} strokeWidth={1.6} />
                <View style={{ flex: 1 }}>
                  <T size="base" weight="medium">
                    {x.label}
                  </T>
                  <T size="sm" color={color.textSecondary}>
                    {x.sub}
                  </T>
                </View>
                {done ? <CircleCheck size={20} color="#FFFFFF" fill={color.success} /> : <ChevronRight size={18} color={color.textMuted} />}
              </Card>
            </Pressable>
          );
        })}
      </FlowScreen>
    );

  if (step === 'address')
    return (
      <FlowScreen
        title="Business Address"
        onBack={() => setStep('kyc')}
        footer={
          <Button
            title="Confirm address"
            onPress={async () => {
              await api.post('/m/kyc', { step: 'address' });
              reload();
              setStep('kyc');
            }}
          />
        }
      >
        <Card>
          <KeyValue k="Shop" v="Shop 4, Ground floor" />
          <KeyValue k="Street" v="Saki Naka Road" />
          <KeyValue k="Area" v="Andheri East" />
          <KeyValue k="City" v="Mumbai 400072" />
        </Card>
      </FlowScreen>
    );

  if (step === 'bank')
    return (
      <FlowScreen
        title="Settlement Account"
        subtitle="Receive your payments directly in your bank account"
        onBack={() => setStep('kyc')}
        footer={
          <Button
            title={bank && bank !== data?.bankLabel ? 'Change Account' : 'Continue'}
            onPress={async () => {
              if (bank && bank !== data?.bankLabel) await api.post('/m/kyc', { bank });
              reload();
              setStep('done');
            }}
          />
        }
      >
        {BANKS.map((b) => (
          <RadioRow key={b} title={b} subtitle={b === data?.bankLabel ? 'Current settlement account' : undefined} selected={(bank || data?.bankLabel) === b} onPress={() => setBank(b)} left={<Landmark size={20} color={color.navy} />} />
        ))}
      </FlowScreen>
    );

  return (
    <FlowScreen title="Paytm for Business" onBack={() => router.back()}>
      <ResultCard title="Your business is ready" body={`Payments settle to ${data?.bankLabel}. You can start accepting payments right away.`} action="Go to Home" onAction={() => router.dismissTo('/')} />
    </FlowScreen>
  );
}

const styles = StyleSheet.create({
  shop: { width: 120, height: 120, borderRadius: 60, backgroundColor: color.cyanTint, alignItems: 'center', justifyContent: 'center', marginVertical: space[5] },
});

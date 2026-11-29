import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { CalendarClock, CircleCheck, FileSearch, Hourglass, ShieldCheck, UserCheck } from 'lucide-react-native';
import { Button, Card, CheckList, FlowScreen, ResultCard, T, api, color, inr, radius, space } from '@paytm-clone/ui';
import { SimulateLink } from '../components/IntelCards';
import { useApi } from '../lib/useApi';
import { usePinPay } from '../lib/usePinPay';

type Status = { active: boolean; activating: boolean; limit: number; available: number };

export default function Postpaid() {
  const st = useApi<Status>('/c/postpaid/status', { pollMs: 2000 });
  const [step, setStep] = useState<'intro' | 'eligibility' | 'consent'>('intro');
  const pin = usePinPay();
  const s = st.data;

  if (!s) return <FlowScreen title="Paytm Postpaid" onBack={() => router.back()}>{null}</FlowScreen>;

  if (s.active) {
    const used = s.limit - s.available;
    return (
      <FlowScreen title="Paytm Postpaid" subtitle="Credit line on UPI" onBack={() => router.back()} footer={<Button title="Scan & pay with Postpaid" onPress={() => router.push('/scan')} />}>
        <Card>
          <T size="sm" color={color.textSecondary}>
            Available limit
          </T>
          <T size="h1" weight="bold" tabular>
            {inr(s.available)}
          </T>
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${Math.round((used / s.limit) * 100)}%` }]} />
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <T size="sm" color={color.textSecondary} tabular>
              Spent {inr(used)}
            </T>
            <T size="sm" color={color.textSecondary} tabular>
              Limit {inr(s.limit)}
            </T>
          </View>
        </Card>
        <Card>
          <T size="base" weight="semibold">
            Pay next month, at any QR
          </T>
          <T size="md" color={color.textSecondary} style={{ marginTop: space[1] }}>
            Choose Paytm Postpaid on the amount screen. Your bill is generated on the 1st and due on the 7th.
          </T>
        </Card>
      </FlowScreen>
    );
  }

  if (s.activating)
    return (
      <FlowScreen title="Paytm Postpaid" onBack={() => router.back()}>
        <ResultCard pending title="Activation in Progress" body="Your Postpaid is being activated. This usually takes a few minutes. We'll notify you once it's ready." />
      </FlowScreen>
    );

  if (step === 'intro')
    return (
      <FlowScreen title="Paytm Postpaid" onBack={() => router.back()} footer={<Button title="Activate Now" onPress={() => setStep('eligibility')} />}>
        <Card>
          <View style={{ flexDirection: 'row' }}>
            <View style={{ flex: 1 }}>
              <T size="h2" weight="semibold">
                Buy Now,{'\n'}Pay Later
              </T>
              <T size="md" color={color.textSecondary} style={{ marginTop: space[2] }}>
                Shop, pay bills & more with Paytm Postpaid. Credit line of up to {inr(60000)} from a partner bank.
              </T>
            </View>
            <View style={styles.calendar}>
              <CalendarClock size={40} color={color.navy} strokeWidth={1.4} />
            </View>
          </View>
        </Card>
        <Card>
          <CheckList items={['Instant activation', 'Pay later in one bill', 'View limit after activation']} />
        </Card>
        <SimulateLink product="postpaid" amount={5000} title="Is Postpaid right for you this month?" subtitle="See whether a short bridge helps or just moves the problem" />
      </FlowScreen>
    );

  if (step === 'eligibility')
    return (
      <FlowScreen title="Check Eligibility" onBack={() => setStep('intro')} footer={<Button title="Continue" onPress={() => setStep('consent')} />}>
        <T size="md" color={color.textSecondary}>
          Quick checks to activate Postpaid
        </T>
        <Card>
          {[
            { label: 'Paytm account history', Icon: UserCheck },
            { label: 'KYC status', Icon: ShieldCheck },
            { label: 'Credit bureau check', Icon: FileSearch, sub: 'Soft check by the lending partner' },
          ].map((x) => (
            <View key={x.label} style={styles.check}>
              <x.Icon size={22} color={color.navy} strokeWidth={1.6} />
              <View style={{ flex: 1 }}>
                <T size="base" weight="medium">
                  {x.label}
                </T>
                {x.sub ? (
                  <T size="sm" color={color.textSecondary}>
                    {x.sub}
                  </T>
                ) : null}
              </View>
              <CircleCheck size={20} color="#FFFFFF" fill={color.success} />
            </View>
          ))}
        </Card>
        <T size="xs" color={color.textMuted} align="center">
          This won't affect your credit score.
        </T>
      </FlowScreen>
    );

  return (
    <FlowScreen
      title="Consent & Setup"
      onBack={() => setStep('eligibility')}
      footer={
        <Button
          title="Continue to Verify"
          onPress={() =>
            pin.start({
              payee: 'Postpaid repayment mandate',
              title: 'Enter UPI PIN to set up the repayment mandate',
              run: () => api.post('/c/postpaid/activate'),
              onDone: () => st.reload(),
            })
          }
        />
      }
    >
      <T size="md" color={color.textSecondary}>
        Complete a quick, secure verification to activate Postpaid
      </T>
      <Card>
        <View style={styles.check}>
          <UserCheck size={22} color={color.navy} strokeWidth={1.6} />
          <View style={{ flex: 1 }}>
            <T size="base" weight="medium">
              Verify your identity
            </T>
            <T size="sm" color={color.textSecondary}>
              Via your trusted provider (KYC already on Paytm)
            </T>
          </View>
        </View>
        <View style={styles.check}>
          <Hourglass size={22} color={color.navy} strokeWidth={1.6} />
          <View style={{ flex: 1 }}>
            <T size="base" weight="medium">
              Set up repayment mandate
            </T>
            <T size="sm" color={color.textSecondary}>
              Auto-debit for monthly bill payment from HDFC Bank ••4453
            </T>
          </View>
        </View>
      </Card>
      <T size="xs" color={color.textMuted} align="center">
        By continuing you agree to the lending partner's Key Fact Statement and terms.
      </T>
      {pin.sheet}
    </FlowScreen>
  );
}

const styles = StyleSheet.create({
  track: { height: 8, borderRadius: radius.pill, backgroundColor: color.surfaceSunken, marginTop: space[4], marginBottom: space[2], overflow: 'hidden' },
  fill: { height: 8, backgroundColor: color.cyan },
  calendar: { width: 76, height: 76, borderRadius: radius.lg, backgroundColor: color.cyanTint, alignItems: 'center', justifyContent: 'center' },
  check: { flexDirection: 'row', alignItems: 'center', gap: space[3], paddingVertical: space[3] },
});

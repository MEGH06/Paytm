import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { ChevronRight, ShieldCheck } from 'lucide-react-native';
import { SimulateLink } from '../../components/IntelCards';
import { Button, Card, Divider, FlowScreen, KeyValue, ResultCard, T, Timeline, api, color, inr, radius, space } from '@paytm-clone/ui';
import type { Step } from '@paytm-clone/ui';

type Stage = 'journey' | 'kyc' | 'bank' | 'review' | 'done';

export default function LoanApply() {
  const p = useLocalSearchParams<{ amount: string; months: string; emi: string; fee: string }>();
  const amount = Number(p.amount) || 100000;
  const months = Number(p.months) || 12;
  const emi = Number(p.emi) || 9073;
  const fee = Number(p.fee) || 2360;
  const [stage, setStage] = useState<Stage>('journey');
  const [kyc, setKyc] = useState(false);
  const [bank, setBank] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [appId, setAppId] = useState<string | null>(null);

  const steps: Step[] = [
    { label: 'Verify Identity (KYC)', sub: kyc ? 'Verified with DigiLocker' : 'Aadhaar & PAN via DigiLocker', state: kyc ? 'done' : 'progress' },
    { label: 'Bank Account Details', sub: bank ? 'HDFC Bank ••4453 verified' : 'Where the money is credited and EMIs are debited', state: bank ? 'done' : kyc ? 'progress' : 'pending' },
    { label: 'Loan Agreement', sub: 'Key Fact Statement and terms', state: kyc && bank ? 'progress' : 'pending' },
    { label: 'E-sign & Submission', state: 'pending' },
  ];

  const submit = async () => {
    setBusy(true);
    try {
      const r = await api.post<{ application: { id: string } }>('/c/loan/apply', { amount, months, emi });
      setAppId(r.application.id);
      setStage('done');
    } finally {
      setBusy(false);
    }
  };

  if (stage === 'done')
    return (
      <FlowScreen title="Loan Application" onBack={() => router.dismissTo('/')}>
        <ResultCard title="Application Submitted" body={`We've received your loan application ${appId}. The lending partner will review it and we'll notify you about the approval status shortly.`} action="Back to Home" onAction={() => router.dismissTo('/')} />
      </FlowScreen>
    );

  if (stage === 'kyc' || stage === 'bank')
    return (
      <FlowScreen
        title={stage === 'kyc' ? 'Verify Identity' : 'Bank Account Details'}
        onBack={() => setStage('journey')}
        footer={
          <Button
            title={stage === 'kyc' ? 'Fetch from DigiLocker' : 'Verify account'}
            onPress={() => {
              if (stage === 'kyc') setKyc(true);
              else setBank(true);
              setStage('journey');
            }}
          />
        }
      >
        <Card>
          {stage === 'kyc' ? (
            <>
              <KeyValue k="Name" v="VANSH MOMAYA" />
              <KeyValue k="PAN" v="XXXXX1234K" />
              <KeyValue k="Aadhaar" v="XXXX XXXX 4417" />
              <KeyValue k="Address" v="Andheri West, Mumbai 400058" />
            </>
          ) : (
            <>
              <KeyValue k="Bank" v="HDFC Bank" />
              <KeyValue k="Account" v="Savings ••4453" />
              <KeyValue k="IFSC" v="HDFC0001234" />
              <KeyValue k="Account holder" v="VANSH MOMAYA" />
            </>
          )}
        </Card>
      </FlowScreen>
    );

  if (stage === 'review')
    return (
      <FlowScreen title="Review & E-sign" onBack={() => setStage('journey')} footer={<Button title="Proceed to e-Sign" Icon={ShieldCheck} disabled={!agreed} loading={busy} onPress={submit} />}>
        <Card>
          <T size="base" weight="semibold" style={{ marginBottom: space[3] }}>
            Loan Agreement
          </T>
          <KeyValue k="Loan amount" v={inr(amount)} />
          <KeyValue k="Tenure" v={`${months} months`} />
          <KeyValue k="Interest (illustrative)" v="16% p.a." />
          <KeyValue k="Processing fee (incl. GST)" v={inr(fee)} />
          <KeyValue k="Amount credited" v={inr(amount - fee)} />
          <Divider style={{ marginVertical: space[2] }} />
          <KeyValue k="EMI (approx.)" v={inr(emi)} strong />
          <KeyValue k="Total payable" v={inr(emi * months + fee)} />
        </Card>
        <Pressable style={styles.kfs} onPress={() => router.push('/docs/doc_kfs')}>
          <T size="md" weight="semibold" color={color.navy} style={{ flex: 1 }}>
            Read the Key Fact Statement in plain words
          </T>
          <T size="sm" color={color.textSecondary}>
            Fees, foreclosure, late charges
          </T>
        </Pressable>
        <SimulateLink product="loan" amount={amount} tenure={months} title="Check you can repay before you sign" />
        <Pressable style={styles.agree} onPress={() => setAgreed((a) => !a)}>
          <View style={[styles.box, agreed && styles.boxOn]} />
          <T size="sm" style={{ flex: 1 }}>
            I have read the Key Fact Statement and agree to the loan terms. I understand there is a cooling-off period during which I can exit without penalty.
          </T>
        </Pressable>
        <T size="xs" color={color.textMuted} align="center">
          E-sign via our secure partner
        </T>
      </FlowScreen>
    );

  return (
    <FlowScreen title="Loan Application" subtitle={`${inr(amount)} · ${months} months`} onBack={() => router.back()} footer={<Button title="Continue" onPress={() => setStage(!kyc ? 'kyc' : !bank ? 'bank' : 'review')} />}>
      <Card>
        <Timeline steps={steps} />
      </Card>
      {!kyc || !bank ? (
        <Pressable onPress={() => setStage(!kyc ? 'kyc' : 'bank')}>
          <Card style={{ flexDirection: 'row', alignItems: 'center' }}>
            <T size="md" weight="semibold" style={{ flex: 1 }}>
              {!kyc ? 'Start KYC verification' : 'Add bank account'}
            </T>
            <ChevronRight size={18} color={color.textMuted} />
          </Card>
        </Pressable>
      ) : null}
    </FlowScreen>
  );
}

const styles = StyleSheet.create({
  kfs: { padding: space[4], borderRadius: radius.lg, backgroundColor: color.surface, gap: 2 },
  agree: { flexDirection: 'row', gap: space[3], alignItems: 'flex-start', padding: space[4], backgroundColor: color.surface, borderRadius: radius.lg },
  box: { width: 20, height: 20, borderRadius: 4, borderWidth: 2, borderColor: '#B6BBC6', marginTop: 2 },
  boxOn: { backgroundColor: color.navy, borderColor: color.navy },
});

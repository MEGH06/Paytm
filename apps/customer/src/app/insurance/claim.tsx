import React, { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { Check, CircleAlert, Upload } from 'lucide-react-native';
import { AssistMark, Button, Card, FlowScreen, KeyValue, RadioRow, ResultCard, SegTabs, SimulatedNote, T, Timeline, api, color, inr, radius, space } from '@paytm-clone/ui';
import { useApi } from '../../lib/useApi';

type Item = { id: string; label: string; have: boolean; from: string };
type Checklist = { type: string; items: Item[]; missing: string[]; section: string };
type Claim = { id: string; status: string; type: string; patient: string; hospital: string; amount: number };

export default function ClaimAssistant() {
  const [type, setType] = useState<'reimbursement' | 'cashless'>('reimbursement');
  const { data, setData } = useApi<Checklist>(`/c/intel/claim/checklist?type=${type}`);
  const [patient, setPatient] = useState('Aarav Momaya');
  const [hospital, setHospital] = useState('Kokilaben Hospital, Andheri');
  const [amount, setAmount] = useState('62000');
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [claim, setClaim] = useState<Claim | null>(null);

  const upload = async (item: string) => {
    setBusy(item);
    try {
      setData(await api.post<Checklist>('/c/intel/claim/upload', { item, type }));
    } finally {
      setBusy(null);
    }
  };
  const submit = async () => {
    setErr(null);
    setBusy('submit');
    try {
      const r = await api.post<{ claim: Claim }>('/c/intel/claim/submit', { type, patient, hospital, amount });
      setClaim(r.claim);
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setBusy(null);
    }
  };

  if (claim)
    return (
      <FlowScreen title="Claim submitted" onBack={() => router.back()}>
        <ResultCard title={`Claim ${claim.id} submitted`} body={`${inr(claim.amount)} for ${claim.patient} at ${claim.hospital}. HDFC ERGO decides the claim; Assist will track it and tell you if anything else is needed.`} pending />
        <Card>
          <Timeline
            steps={[
              { label: 'Submitted with all documents', state: 'done' },
              { label: 'Documents checked by insurer', sub: 'Usually 2–3 working days', state: 'progress' },
              { label: 'Medical review', state: 'pending' },
              { label: 'Decision and settlement', sub: 'Within 30 days of the last document', state: 'pending' },
            ]}
          />
        </Card>
        <Button title="Done" onPress={() => router.back()} />
      </FlowScreen>
    );

  const items = data?.items || [];
  const missing = items.filter((i) => !i.have);
  return (
    <FlowScreen
      title="Claim assistant"
      subtitle="Family Health Shield · Policy 2856 1420 7781 0000"
      onBack={() => router.back()}
      footer={
        <View style={{ gap: space[2] }}>
          {err ? (
            <T size="sm" color={color.danger}>
              {err}
            </T>
          ) : null}
          <Button title={missing.length ? `${missing.length} document${missing.length > 1 ? 's' : ''} still needed` : 'Submit claim'} disabled={!!missing.length} loading={busy === 'submit'} onPress={submit} />
        </View>
      }
    >
      <SegTabs
        tabs={[
          { key: 'reimbursement', label: 'I paid the hospital' },
          { key: 'cashless', label: 'Cashless' },
        ]}
        value={type}
        onChange={setType}
      />
      <Card style={{ flexDirection: 'row', gap: space[3], backgroundColor: color.cyanTint }}>
        <AssistMark size={20} />
        <T size="sm" style={{ flex: 1, lineHeight: 19 }}>
          {type === 'cashless'
            ? 'At a network hospital, inform the insurer within 24 hours of an emergency admission or 48 hours before a planned one (section 4.1).'
            : 'Send everything within 30 days of discharge (section 4.2). Details from your policy and bank are filled in for you.'}
        </T>
      </Card>

      <Card>
        <T size="base" weight="semibold" style={{ marginBottom: space[3] }}>
          Who was treated?
        </T>
        <View style={{ gap: space[2] }}>
          {['Vansh Momaya', 'Aarav Momaya'].map((n) => (
            <RadioRow key={n} title={n} subtitle="Insured on this policy" selected={patient === n} onPress={() => setPatient(n)} />
          ))}
        </View>
        <T size="xs" color={color.textMuted} style={{ marginTop: space[2] }}>
          Your mother isn't insured on this policy, so she can't be claimed for here.
        </T>
      </Card>

      {type === 'reimbursement' ? (
        <Card>
          <T size="sm" color={color.textSecondary}>
            Hospital
          </T>
          <TextInput value={hospital} onChangeText={setHospital} style={styles.input} />
          <T size="sm" color={color.textSecondary} style={{ marginTop: space[3] }}>
            Total bill
          </T>
          <TextInput value={amount} onChangeText={(t) => setAmount(t.replace(/[^0-9]/g, ''))} keyboardType="number-pad" style={styles.input} />
        </Card>
      ) : null}

      <Card>
        <T size="base" weight="semibold">
          Documents
        </T>
        <T size="sm" color={color.textSecondary} style={{ marginBottom: space[3] }}>
          {missing.length ? `${items.length - missing.length} of ${items.length} ready` : 'All ready'}
        </T>
        {items.map((i) => (
          <View key={i.id} style={styles.doc}>
            <View style={[styles.tick, { backgroundColor: i.have ? color.success : color.surfaceSunken }]}>
              {i.have ? <Check size={12} color="#FFFFFF" strokeWidth={3} /> : <CircleAlert size={14} color={color.warning} />}
            </View>
            <View style={{ flex: 1 }}>
              <T size="md" weight="medium">
                {i.label}
              </T>
              <T size="xs" color={color.textMuted}>
                {i.from}
              </T>
            </View>
            {!i.have ? (
              <Pressable onPress={() => upload(i.id)} style={styles.up} disabled={busy === i.id}>
                <Upload size={14} color={color.navy} />
                <T size="sm" weight="semibold" color={color.navy}>
                  {busy === i.id ? 'Adding' : 'Add'}
                </T>
              </Pressable>
            ) : null}
          </View>
        ))}
      </Card>

      <Card>
        <KeyValue k="Policy" v="2856 1420 7781 0000" />
        <KeyValue k="Proposer" v="Vansh Momaya" />
        <KeyValue k="Refund to" v="HDFC Bank ••4453" />
      </Card>
      <SimulatedNote text="The insurer decides each claim. Approval is never guaranteed." />
    </FlowScreen>
  );
}

const styles = StyleSheet.create({
  input: { marginTop: space[1], height: 44, borderRadius: radius.md, backgroundColor: color.surfaceSunken, paddingHorizontal: space[3], fontFamily: 'Inter_500Medium', fontSize: 15, color: color.text },
  doc: { flexDirection: 'row', alignItems: 'center', gap: space[3], paddingVertical: space[2] },
  tick: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  up: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 30, paddingHorizontal: space[3], borderRadius: radius.pill, backgroundColor: color.cyanTint },
});

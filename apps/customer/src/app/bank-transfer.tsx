import React, { useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Card, T, TopBar, color, radius, space } from '@paytm-clone/ui';
import { encodeParty } from '../lib/pay';

export default function BankTransfer() {
  const insets = useSafeAreaInsets();
  const [acc, setAcc] = useState('');
  const [acc2, setAcc2] = useState('');
  const [ifsc, setIfsc] = useState('');
  const [name, setName] = useState('');
  const valid = acc.length >= 9 && acc === acc2 && /^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc) && name.trim().length > 1;

  return (
    <View style={{ flex: 1, backgroundColor: color.bg, paddingTop: insets.top }}>
      <TopBar title="Bank Transfer" subtitle="To any bank account via UPI" onBack={() => router.back()} />
      <ScrollView contentContainerStyle={{ padding: space[4], paddingBottom: insets.bottom + space[8] }} keyboardShouldPersistTaps="handled">
        <Card>
          <Field label="Account number" value={acc} onChange={(t) => setAcc(t.replace(/\D/g, '').slice(0, 18))} keyboard="number-pad" secure />
          <Field label="Re-enter account number" value={acc2} onChange={(t) => setAcc2(t.replace(/\D/g, '').slice(0, 18))} keyboard="number-pad" />
          <Field label="IFSC" value={ifsc} onChange={(t) => setIfsc(t.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 11))} hint="Example: HDFC0001234" />
          <Field label="Account holder name" value={name} onChange={setName} />
        </Card>
        <T size="xs" color={color.textMuted} style={{ marginTop: space[3] }}>
          Transfers go through UPI to any bank account in India.
        </T>
      </ScrollView>
      <View style={{ padding: space[4], paddingBottom: insets.bottom + space[3] }}>
        <Button
          title="Proceed"
          disabled={!valid}
          onPress={() =>
            router.push({
              pathname: '/amount',
              params: { to: encodeParty({ id: `bank_${acc}`, name: name.trim(), kind: 'person', upiId: `${acc}@${ifsc.slice(0, 4).toLowerCase()}.ifsc.npci` }), method: 'bank', category: 'Transfers' },
            })
          }
        />
      </View>
    </View>
  );
}

function Field({ label, value, onChange, keyboard, hint, secure }: { label: string; value: string; onChange: (t: string) => void; keyboard?: 'number-pad'; hint?: string; secure?: boolean }) {
  return (
    <View style={{ marginBottom: space[4] }}>
      <T size="sm" color={color.textSecondary} style={{ marginBottom: space[1] }}>
        {label}
      </T>
      <TextInput value={value} onChangeText={onChange} keyboardType={keyboard} secureTextEntry={secure} style={styles.input} autoCapitalize="characters" />
      {hint ? (
        <T size="xs" color={color.textMuted} style={{ marginTop: 4 }}>
          {hint}
        </T>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  input: { height: 48, borderRadius: radius.sm, borderWidth: 1, borderColor: '#C9CDD6', paddingHorizontal: space[3], fontFamily: 'Inter_500Medium', fontSize: 16, color: color.text },
});

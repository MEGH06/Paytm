import React, { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FileText, Users } from 'lucide-react-native';
import { Button, Card, Divider, T, TopBar, api, billCategory, color, dateLabel, inr, radius, space } from '@paytm-clone/ui';
import type { FetchedBill } from '@paytm-clone/ui';
import { encodeParty } from '../../../lib/pay';

export default function BillForm() {
  const { category, biller, name, state } = useLocalSearchParams<{ category: string; biller: string; name: string; state?: string }>();
  const cat = billCategory(category);
  const insets = useSafeAreaInsets();
  const [num, setNum] = useState('');
  const [tag, setTag] = useState<string | null>(null);
  const [bill, setBill] = useState<FetchedBill | null>(null);
  const [amount, setAmount] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const short = (name || '').match(/\(([^)]+)\)/)?.[1] || name || '';
  const valid = useMemo(() => (cat ? new RegExp(cat.pattern).test(num) : false), [cat, num]);

  if (!cat) return null;
  const recharge = bill?.mode === 'recharge';
  const editable = bill?.mode === 'recharge' || bill?.mode === 'editable';
  const payAmount = editable ? Number(amount) || 0 : bill?.amount || 0;

  const fetchBill = async () => {
    setLoading(true);
    setErr(null);
    try {
      const r = await api.post<{ bill: FetchedBill }>('/c/bills/fetch2', { category: cat.id, billerId: biller, number: num });
      setBill(r.bill);
      setAmount(r.bill.mode === 'editable' ? String(r.bill.amount) : '');
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  };

  const pay = () =>
    bill &&
    router.push({
      pathname: '/amount',
      params: {
        to: encodeParty({ id: `b_${biller}`, name: short || cat.label, kind: 'biller' }),
        amount: String(payAmount),
        lock: '1',
        method: cat.billing === 'Recharge' ? 'recharge' : 'bill',
        category: cat.billing,
        title: cat.label,
        note: `${cat.field}: ${bill.serviceNumber}`,
      },
    });

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: color.surface }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={{ paddingTop: insets.top }}>
        <TopBar title={state ? `${short} - ${state}` : short} onBack={() => router.back()} />
      </View>
      <ScrollView contentContainerStyle={{ padding: space[4], gap: space[4] }} keyboardShouldPersistTaps="handled">
        {state ? <Box label="State" value={state} onChange={() => router.back()} /> : null}
        <Box label={cat.id === 'electricity' ? 'Electricity Board' : 'Biller'} value={name} onChange={() => router.back()} />
        <View>
          <View style={[styles.box, { flexDirection: 'row', alignItems: 'center' }]}>
            <TextInput
              value={num}
              onChangeText={(t) => {
                setNum(cat.uppercase ? t.toUpperCase().replace(/\s/g, '') : t.trim());
                setBill(null);
                setErr(null);
              }}
              placeholder={cat.field}
              placeholderTextColor={color.textSecondary}
              keyboardType={cat.keyboard}
              autoCapitalize={cat.uppercase ? 'characters' : 'none'}
              style={styles.input}
            />
            <T size="sm" weight="semibold" color={color.cyanInk}>
              View Sample Bill
            </T>
          </View>
          <T size="xs" color={err ? color.danger : color.textSecondary} style={{ marginTop: space[1], marginLeft: space[1] }}>
            {err || cat.hint}
          </T>
        </View>
        {!bill ? (
          <>
            <T size="sm" color={color.textSecondary}>
              Save this as (Optional)
            </T>
            <View style={{ flexDirection: 'row', gap: space[2] }}>
              {['Home', 'Mom', 'Office', 'Other'].map((t) => (
                <Pressable key={t} onPress={() => setTag(t)} style={[styles.tag, tag === t && styles.tagOn]}>
                  <T size="md" color={tag === t ? color.navy : color.textSecondary} weight={tag === t ? 'semibold' : 'regular'}>
                    {t}
                  </T>
                </Pressable>
              ))}
            </View>
          </>
        ) : (
          <Card style={{ borderWidth: 1, borderColor: color.hairline }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2], marginBottom: space[3] }}>
              <FileText size={18} color={color.navy} />
              <T size="base" weight="semibold">
                {recharge ? 'Account details' : 'Bill details'}
              </T>
            </View>
            <Pair k="Name" v={bill.consumerName} />
            {(bill.info || []).map(([k, v]) => (
              <Pair key={k} k={k} v={v} />
            ))}
            {!recharge && bill.mode !== 'editable' ? <Pair k="Due date" v={dateLabel(bill.dueDate)} /> : null}
            <Divider style={{ marginVertical: space[3] }} />
            {editable ? (
              <View>
                <T size="sm" color={color.textSecondary}>
                  {recharge ? 'Recharge amount' : 'Amount to pay'}
                </T>
                <View style={styles.amountRow}>
                  <T size="xl" weight="semibold">
                    ₹
                  </T>
                  <TextInput value={amount} onChangeText={(t) => setAmount(t.replace(/\D/g, '').slice(0, 6))} keyboardType="number-pad" placeholder="0" placeholderTextColor="#C5CAD3" style={styles.amountInput} />
                </View>
                <View style={{ flexDirection: 'row', gap: space[2], flexWrap: 'wrap' }}>
                  {(bill.suggested || []).map((s) => (
                    <Pressable key={s} onPress={() => setAmount(String(s))} style={[styles.tag, Number(amount) === s && styles.tagOn]}>
                      <T size="md" weight="medium" tabular>
                        {inr(s)}
                      </T>
                    </Pressable>
                  ))}
                </View>
              </View>
            ) : (
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <T size="base" weight="semibold">
                  Amount due
                </T>
                <T size="lg" weight="bold" tabular>
                  {inr(bill.amount)}
                </T>
              </View>
            )}
          </Card>
        )}
      </ScrollView>
      <View style={{ padding: space[4], paddingBottom: insets.bottom + space[3], gap: space[3] }}>
        <View style={styles.social}>
          <Users size={14} color={color.success} />
          <T size="xs" color={color.textSecondary}>
            {cat.billing === 'Recharge' ? '18,204 users recharged in last 1 hour' : `25,561 users paid ${cat.label.toLowerCase()} bills in last 1 hour`}
          </T>
        </View>
        {bill ? (
          <Button title={payAmount ? `Proceed to Pay ${inr(payAmount)}` : 'Enter an amount'} disabled={!payAmount} onPress={pay} />
        ) : (
          <Button title="Proceed" disabled={!valid} loading={loading} onPress={fetchBill} />
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

function Box({ label, value, onChange }: { label: string; value?: string; onChange: () => void }) {
  return (
    <View style={styles.box}>
      <T size="xs" color={color.textSecondary}>
        {label}
      </T>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2], marginTop: 2 }}>
        <T size="base" weight="medium" numberOfLines={1} style={{ flex: 1 }}>
          {value}
        </T>
        <Pressable onPress={onChange} hitSlop={8}>
          <T size="sm" weight="semibold" color={color.cyanInk}>
            Change
          </T>
        </Pressable>
      </View>
    </View>
  );
}

function Pair({ k, v }: { k: string; v: string }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space[3], marginBottom: space[2] }}>
      <T size="md" color={color.textSecondary}>
        {k}
      </T>
      <T size="md" weight="medium" align="right" style={{ flexShrink: 1 }}>
        {v}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderWidth: 1, borderColor: '#D5D9E0', borderRadius: radius.sm, paddingHorizontal: space[4], paddingVertical: space[3], minHeight: 56, justifyContent: 'center' },
  input: { flex: 1, fontFamily: 'Inter_500Medium', fontSize: 16, color: color.text, paddingVertical: space[2] },
  tag: { borderWidth: 1, borderColor: '#D5D9E0', borderRadius: radius.pill, height: 36, paddingHorizontal: space[4], justifyContent: 'center' },
  tagOn: { borderColor: color.navy, backgroundColor: color.cyanTint },
  social: { flexDirection: 'row', alignItems: 'center', gap: space[2], backgroundColor: color.successTint, borderRadius: radius.sm, paddingHorizontal: space[3], height: 36 },
  amountRow: { flexDirection: 'row', alignItems: 'center', gap: space[1], marginVertical: space[2] },
  amountInput: { flex: 1, fontFamily: 'Inter_600SemiBold', fontSize: 28, color: color.text, padding: 0 },
});

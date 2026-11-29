import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronDown, ChevronRight, CircleCheck, MessageSquareText } from 'lucide-react-native';
import { Avatar, Button, Card, Divider, T, TopBar, api, color, dateLabel, inr, radius, space, when } from '@paytm-clone/ui';
import type { Txn } from '@paytm-clone/ui';
import { useApi } from '../lib/useApi';

type Ticket = { id: string; txnId: string | null; issue: string; detail: string; status: string; createdAt: string; expectedBy: string };

// Issue list for a payment, with Paytm-style expected resolution windows.
const PAYMENT_ISSUES: { title: string; days: number }[] = [
  { title: 'Money debited but not received by the payee', days: 1 },
  { title: 'Payment failed but money was debited', days: 1 },
  { title: 'Paid the wrong person or amount', days: 5 },
  { title: 'Merchant has not delivered goods or services', days: 5 },
  { title: 'I did not make this payment', days: 2 },
  { title: 'Something else', days: 3 },
];

const FAQS = [
  { q: 'My payment is pending. What should I do?', a: 'Most pending UPI payments complete or reverse automatically within 48 hours. If money was debited and the payment failed, the bank returns it, usually by the next working day.' },
  { q: 'How do I change my UPI PIN?', a: 'Go to Profile, then Payment settings, choose the bank account and set a new UPI PIN with your debit card details.' },
  { q: 'Why do I see a different name when I scan a QR?', a: 'The name shown is the one registered with the bank for that UPI ID. If it does not match the shop, do not pay and report the QR.' },
  { q: 'How do I hide a payment from my history?', a: 'In Balance & History, long-press a payment and choose Hide. Hidden payments are listed at the bottom of your history.' },
];

export default function Help() {
  const { txnId, topic } = useLocalSearchParams<{ txnId?: string; topic?: string }>();
  const insets = useSafeAreaInsets();
  const txn = useApi<{ txn: Txn }>(txnId ? `/c/txn?id=${txnId}` : null);
  const tickets = useApi<{ tickets: Ticket[] }>('/c/tickets');
  const [issue, setIssue] = useState<(typeof PAYMENT_ISSUES)[number] | null>(null);
  const [detail, setDetail] = useState('');
  const [created, setCreated] = useState<Ticket | null>(null);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState<number | null>(null);
  const t = txn.data?.txn;

  const raise = async () => {
    if (!issue) return;
    setBusy(true);
    try {
      const r = await api.post<{ ticket: Ticket }>('/c/tickets', { txnId: txnId || null, issue: issue.title, detail, days: issue.days });
      setCreated(r.ticket);
      tickets.reload();
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: color.bg, paddingTop: insets.top }}>
      <TopBar title={txnId ? 'Help with this payment' : topic ? `Help · ${topic}` : 'Help & Support'} onBack={() => router.back()} />
      <ScrollView contentContainerStyle={{ padding: space[4], gap: space[4], paddingBottom: insets.bottom + space[8] }} keyboardShouldPersistTaps="handled">
        {t ? (
          <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space[3] }}>
            <Avatar name={t.party.name} size={44} />
            <View style={{ flex: 1 }}>
              <T size="base" weight="semibold">
                {t.party.name}
              </T>
              <T size="sm" color={color.textSecondary}>
                {when(t.createdAt)} · UPI Ref {t.upiRef}
              </T>
            </View>
            <T size="base" weight="semibold" tabular>
              {inr(t.amount)}
            </T>
          </Card>
        ) : null}

        {created ? (
          <Card style={{ alignItems: 'center' }}>
            <CircleCheck size={40} color="#FFFFFF" fill={color.success} />
            <T size="lg" weight="semibold" style={{ marginTop: space[3] }}>
              We have registered your issue
            </T>
            <T size="md" color={color.textSecondary} align="center" style={{ marginTop: space[1] }}>
              Ticket {created.id}. You will get an update by {dateLabel(created.expectedBy)}.
            </T>
            <Button title="Done" kind="secondary" style={{ alignSelf: 'stretch', marginTop: space[5] }} onPress={() => router.back()} />
          </Card>
        ) : (
          <>
            <Card padded={false}>
              <T size="base" weight="semibold" style={{ padding: space[4] }}>
                {txnId ? 'What went wrong?' : 'Report an issue'}
              </T>
              {PAYMENT_ISSUES.map((p, i) => (
                <View key={p.title}>
                  <Pressable style={({ pressed }) => [styles.row, pressed && { backgroundColor: color.surfaceSunken }]} onPress={() => setIssue(p)}>
                    <View style={[styles.radio, issue?.title === p.title && styles.radioOn]} />
                    <T size="base" style={{ flex: 1, marginLeft: space[3] }}>
                      {p.title}
                    </T>
                  </Pressable>
                  {i < PAYMENT_ISSUES.length - 1 ? <Divider inset={48} /> : null}
                </View>
              ))}
            </Card>
            {issue ? (
              <Card>
                <T size="sm" color={color.textSecondary}>
                  Tell us more (optional)
                </T>
                <TextInput value={detail} onChangeText={setDetail} multiline placeholder="Describe what happened" placeholderTextColor={color.textMuted} style={styles.input} />
                <Button title="Submit" loading={busy} style={{ marginTop: space[4] }} onPress={raise} />
                <T size="xs" color={color.textMuted} style={{ marginTop: space[2] }}>
                  Usually resolved within {issue.days} working day{issue.days > 1 ? 's' : ''}
                </T>
              </Card>
            ) : null}
          </>
        )}

        {!txnId ? (
          <Card padded={false}>
            <T size="base" weight="semibold" style={{ padding: space[4] }}>
              Frequently asked questions
            </T>
            {FAQS.map((f, i) => (
              <View key={f.q}>
                <Pressable style={styles.row} onPress={() => setOpen(open === i ? null : i)}>
                  <T size="base" weight="medium" style={{ flex: 1 }}>
                    {f.q}
                  </T>
                  {open === i ? <ChevronDown size={18} color={color.textMuted} /> : <ChevronRight size={18} color={color.textMuted} />}
                </Pressable>
                {open === i ? (
                  <T size="md" color={color.textSecondary} style={{ paddingHorizontal: space[4], paddingBottom: space[4] }}>
                    {f.a}
                  </T>
                ) : null}
                {i < FAQS.length - 1 ? <Divider inset={16} /> : null}
              </View>
            ))}
          </Card>
        ) : null}

        {(tickets.data?.tickets || []).length ? (
          <Card padded={false}>
            <T size="base" weight="semibold" style={{ padding: space[4] }}>
              My tickets
            </T>
            {tickets.data!.tickets.map((k, i, arr) => (
              <View key={k.id}>
                <View style={styles.row}>
                  <MessageSquareText size={20} color={color.navy} />
                  <View style={{ flex: 1, marginLeft: space[3] }}>
                    <T size="md" weight="medium" numberOfLines={1}>
                      {k.issue}
                    </T>
                    <T size="sm" color={color.textSecondary}>
                      {k.id} · update by {dateLabel(k.expectedBy)}
                    </T>
                  </View>
                  <T size="sm" weight="semibold" color={color.warning}>
                    {k.status}
                  </T>
                </View>
                {i < arr.length - 1 ? <Divider inset={48} /> : null}
              </View>
            ))}
          </Card>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space[4], paddingVertical: space[4] },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: '#B6BBC6' },
  radioOn: { borderColor: color.navy, borderWidth: 6 },
  input: { minHeight: 88, marginTop: space[2], borderRadius: radius.sm, borderWidth: 1, borderColor: '#C9CDD6', padding: space[3], fontFamily: 'Inter_400Regular', fontSize: 15, color: color.text, textAlignVertical: 'top' },
});

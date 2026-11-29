import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CircleCheck, MessageSquareText } from 'lucide-react-native';
import { Button, Card, Divider, T, TopBar, api, color, dateLabel, radius, space } from '@paytm-clone/ui';
import { useApi } from '../lib/useApi';

type Ticket = { id: string; issue: string; status: string; createdAt: string; expectedBy: string };

const ISSUES = [
  { title: 'Settlement not received in bank', days: 1 },
  { title: 'Payment received but not shown in app', days: 1 },
  { title: 'Soundbox not announcing payments', days: 2 },
  { title: 'Soundbox rental charged incorrectly', days: 5 },
  { title: 'Change settlement bank account', days: 3 },
  { title: 'Something else', days: 3 },
];

export default function MerchantHelp() {
  const insets = useSafeAreaInsets();
  const { data, reload } = useApi<{ tickets: Ticket[] }>('/m/tickets');
  const [issue, setIssue] = useState<(typeof ISSUES)[number] | null>(null);
  const [detail, setDetail] = useState('');
  const [created, setCreated] = useState<Ticket | null>(null);
  const [busy, setBusy] = useState(false);

  const raise = async () => {
    if (!issue) return;
    setBusy(true);
    try {
      const r = await api.post<{ ticket: Ticket }>('/m/tickets', { issue: issue.title, detail, days: issue.days });
      setCreated(r.ticket);
      setIssue(null);
      setDetail('');
      reload();
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: color.bg, paddingTop: insets.top }}>
      <TopBar title="Help & Support" onBack={() => router.back()} />
      <ScrollView contentContainerStyle={{ padding: space[4], gap: space[4], paddingBottom: insets.bottom + space[8] }} keyboardShouldPersistTaps="handled">
        {created ? (
          <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space[3] }}>
            <CircleCheck size={28} color="#FFFFFF" fill={color.success} />
            <T size="md" style={{ flex: 1 }}>
              Ticket {created.id} raised. Update by {dateLabel(created.expectedBy)}.
            </T>
          </Card>
        ) : null}
        <Card padded={false}>
          <T size="base" weight="semibold" style={{ padding: space[4] }}>
            What do you need help with?
          </T>
          {ISSUES.map((p, i) => (
            <View key={p.title}>
              <Pressable style={({ pressed }) => [styles.row, pressed && { backgroundColor: color.surfaceSunken }]} onPress={() => setIssue(p)}>
                <View style={[styles.radio, issue?.title === p.title && styles.radioOn]} />
                <T size="base" style={{ flex: 1, marginLeft: space[3] }}>
                  {p.title}
                </T>
              </Pressable>
              {i < ISSUES.length - 1 ? <Divider inset={48} /> : null}
            </View>
          ))}
        </Card>
        {issue ? (
          <Card>
            <TextInput value={detail} onChangeText={setDetail} multiline placeholder="Tell us more (optional)" placeholderTextColor={color.textMuted} style={styles.input} />
            <Button title="Raise ticket" loading={busy} style={{ marginTop: space[4] }} onPress={raise} />
          </Card>
        ) : null}
        {(data?.tickets || []).length ? (
          <Card padded={false}>
            <T size="base" weight="semibold" style={{ padding: space[4] }}>
              My tickets
            </T>
            {data!.tickets.map((k, i, arr) => (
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
  input: { minHeight: 88, borderRadius: radius.sm, borderWidth: 1, borderColor: '#C9CDD6', padding: space[3], fontFamily: 'Inter_400Regular', fontSize: 15, color: color.text, textAlignVertical: 'top' },
});

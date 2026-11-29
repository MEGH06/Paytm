import React, { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, CircleCheck, EllipsisVertical, IndianRupee, Landmark, Plus } from 'lucide-react-native';
import { Avatar, T, color, dateLabel, inr, radius, space, time12 } from '@paytm-clone/ui';
import type { Thread, Txn } from '@paytm-clone/ui';
import { useApi } from '../../lib/useApi';
import { encodeParty } from '../../lib/pay';

export default function ThreadScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { data } = useApi<Thread>(`/c/thread?id=${id}`);
  const [text, setText] = useState('');
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const party = data?.party;

  const pay = (amount?: string, note?: string) => {
    if (!party) return;
    router.push({ pathname: '/amount', params: { to: encodeParty(party), amount: amount || '', note: note || '', method: 'contact' } });
  };

  const submit = () => {
    const m = text.trim().match(/^(\d+(?:\.\d{1,2})?)\s*(.*)$/);
    if (m) pay(m[1], m[2]);
    else pay(undefined, text.trim());
    setText('');
  };

  // group by date
  const groups: { day: string; txns: Txn[] }[] = [];
  for (const t of data?.txns || []) {
    const day = dateLabel(t.createdAt);
    const g = groups[groups.length - 1];
    if (g && g.day === day) g.txns.push(t);
    else groups.push({ day, txns: [t] });
  }
  const last = data?.txns[data.txns.length - 1];

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: color.surface }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={[styles.header, { paddingTop: insets.top + space[1] }]}>
        <Pressable onPress={() => router.back()} hitSlop={8} style={{ padding: space[2] }}>
          <ArrowLeft size={24} color={color.text} strokeWidth={1.75} />
        </Pressable>
        {party ? <Avatar name={party.name} size={40} /> : null}
        <View style={{ flex: 1, marginLeft: space[3] }}>
          <T size="base" weight="semibold" numberOfLines={1}>
            {party?.name || ' '}
          </T>
          <T size="sm" color={color.textSecondary} numberOfLines={1}>
            {party?.phone || party?.upiId || ''}
          </T>
        </View>
        <EllipsisVertical size={22} color={color.text} strokeWidth={1.75} />
      </View>

      <ScrollView ref={scroll} style={{ flex: 1, backgroundColor: color.bg }} contentContainerStyle={{ padding: space[4], paddingBottom: space[6] }} onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: false })}>
        {groups.length === 0 && data ? (
          <T size="md" color={color.textSecondary} align="center" style={{ marginTop: space[10] }}>
            Start by sending money to {party?.name}
          </T>
        ) : null}
        {groups.map((g) => (
          <View key={g.day}>
            <View style={styles.dateChip}>
              <T size="sm" weight="medium" color={color.textSecondary}>
                {g.day}
              </T>
            </View>
            {g.txns.map((t) => (
              <Bubble key={t.id} t={t} isLast={t.id === last?.id} onPayAgain={() => pay(String(t.amount), t.note)} />
            ))}
          </View>
        ))}
      </ScrollView>

      <View style={styles.quick}>
        {['Thanks 🙏', 'Done 👍'].map((s) => (
          <View key={s} style={styles.quickChip}>
            <T size="md" color={color.textSecondary}>
              {s}
            </T>
          </View>
        ))}
      </View>
      <View style={[styles.composer, { paddingBottom: insets.bottom + space[2] }]}>
        <Pressable onPress={() => pay()} style={({ pressed }) => [styles.payBtn, pressed && { opacity: 0.85 }]}>
          <IndianRupee size={16} color="#FFFFFF" strokeWidth={2.25} />
          <T size="base" weight="semibold" color="#FFFFFF">
            Pay
          </T>
        </Pressable>
        <View style={styles.inputWrap}>
          <Plus size={18} color={color.textSecondary} />
          <TextInput value={text} onChangeText={setText} placeholder="Enter amount or message" placeholderTextColor={color.textMuted} style={styles.input} onSubmitEditing={submit} returnKeyType="send" />
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

function Bubble({ t, isLast, onPayAgain }: { t: Txn; isLast: boolean; onPayAgain: () => void }) {
  const sent = t.direction === 'debit';
  return (
    <Pressable onPress={() => router.push({ pathname: '/txn/[id]', params: { id: t.id } })} style={[styles.bubble, sent ? styles.sent : styles.recv]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}>
        <T size={30} weight="bold" tabular style={{ lineHeight: 38 }}>
          {inr(t.amount)}
        </T>
        <CircleCheck size={22} color="#FFFFFF" fill={color.success} strokeWidth={2.25} />
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 }}>
        <T size="base" weight="medium">
          {sent ? 'Sent to' : 'Received in'}
        </T>
        <Landmark size={14} color={color.navy} />
        <T size="base" weight="medium">
          Bank
        </T>
      </View>
      {t.note ? (
        <T size="sm" color={color.textSecondary} style={{ marginTop: space[1] }}>
          {t.note}
        </T>
      ) : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: space[3] }}>
        {sent && isLast ? (
          <Pressable onPress={onPayAgain} style={styles.payAgain}>
            <T size="sm" weight="semibold" color={color.cyanInk}>
              Pay Again
            </T>
          </Pressable>
        ) : (
          <View />
        )}
        <T size={11} color={color.textMuted}>
          {time12(new Date(t.createdAt))}
        </T>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space[2], paddingBottom: space[2], backgroundColor: color.surface },
  dateChip: { alignSelf: 'center', backgroundColor: color.surface, borderRadius: radius.pill, paddingHorizontal: space[3], paddingVertical: space[1], marginVertical: space[3] },
  bubble: { width: '72%', padding: space[4], borderRadius: radius.md, marginBottom: space[3], borderBottomWidth: 4 },
  sent: { alignSelf: 'flex-end', backgroundColor: '#E3F5FD', borderBottomColor: '#1468C4' },
  recv: { alignSelf: 'flex-start', backgroundColor: color.surface, borderBottomColor: '#1468C4' },
  payAgain: { borderWidth: 1, borderColor: color.cyan, borderRadius: radius.pill, paddingHorizontal: space[3], height: 28, justifyContent: 'center' },
  quick: { flexDirection: 'row', justifyContent: 'flex-end', gap: space[2], paddingHorizontal: space[4], paddingVertical: space[2], backgroundColor: color.bg },
  quickChip: { borderWidth: 1, borderStyle: 'dashed', borderColor: '#B6BBC6', borderRadius: radius.pill, paddingHorizontal: space[4], height: 36, justifyContent: 'center' },
  composer: { flexDirection: 'row', alignItems: 'center', gap: space[3], paddingHorizontal: space[4], paddingTop: space[2], backgroundColor: color.surface, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.hairline },
  payBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 44, paddingHorizontal: space[6], borderRadius: radius.pill, backgroundColor: '#2BA6E8' },
  inputWrap: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space[2], height: 44, borderRadius: radius.pill, borderWidth: 1, borderColor: color.hairline, paddingHorizontal: space[3] },
  input: { flex: 1, fontFamily: 'Inter_400Regular', fontSize: 15, color: color.text },
});

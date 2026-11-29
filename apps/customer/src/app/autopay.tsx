import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { CirclePause } from 'lucide-react-native';
import { Avatar, Button, Card, Divider, FlowScreen, KeyValue, PillTabs, ResultCard, T, api, color, dateLabel, inr, radius, space } from '@paytm-clone/ui';
import { useApi } from '../lib/useApi';
import { usePinPay } from '../lib/usePinPay';

type M = { id: string; name: string; amount: number; frequency: string; nextDebit: string; status: 'active' | 'paused' | 'cancelled'; bank: string; since: string };

export default function AutoPay() {
  const { data, reload } = useApi<{ mandates: M[] }>('/c/mandates');
  const [tab, setTab] = useState<'active' | 'paused'>('active');
  const [openId, setOpenId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const pin = usePinPay();
  const all = data?.mandates || [];
  const open = all.find((m) => m.id === openId) || null;
  const count = (s: string) => all.filter((m) => m.status === s).length;

  const act = (m: M, action: 'pause' | 'resume' | 'cancel') =>
    pin.start({
      payee: m.name,
      title: `Enter UPI PIN to ${action} this AutoPay`,
      run: () => api.post('/c/mandates/update', { id: m.id, action }),
      onDone: () => {
        reload();
        setNotice(action === 'pause' ? 'AutoPay Paused' : action === 'resume' ? 'AutoPay Resumed' : 'AutoPay Cancelled');
      },
    });

  if (notice && open)
    return (
      <FlowScreen title="Mandate Details" onBack={() => { setNotice(null); setOpenId(null); }}>
        <ResultCard
          title={notice}
          body={notice === 'AutoPay Paused' ? `Payments to ${open.name} are paused. You can resume anytime.` : notice === 'AutoPay Resumed' ? `${open.name} will be debited on schedule again.` : `${open.name} can no longer debit your account.`}
          action={notice === 'AutoPay Paused' ? 'Resume AutoPay' : 'Back to AutoPay'}
          onAction={() => (notice === 'AutoPay Paused' ? (setNotice(null), act(open, 'resume')) : (setNotice(null), setOpenId(null)))}
        />
        {pin.sheet}
      </FlowScreen>
    );

  if (open)
    return (
      <FlowScreen title="Mandate Details" onBack={() => setOpenId(null)}>
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[3], marginBottom: space[4] }}>
            <Avatar name={open.name} size={44} />
            <View style={{ flex: 1 }}>
              <T size="base" weight="semibold">
                {open.name}
              </T>
              <T size="sm" color={color.textSecondary} tabular>
                {inr(open.amount)} / {open.frequency.toLowerCase()}
              </T>
            </View>
            <Status s={open.status} />
          </View>
          <KeyValue k="Frequency" v={open.frequency} />
          <KeyValue k="Amount cap" v={inr(open.amount)} />
          <KeyValue k="Next debit" v={open.status === 'active' ? dateLabel(open.nextDebit) : '—'} />
          <KeyValue k="Debited from" v={open.bank} />
          <KeyValue k="Active since" v={dateLabel(open.since)} />
          <T size="xs" color={color.textMuted} style={{ marginTop: space[2] }}>
            You get a notification 24 hours before each debit.
          </T>
        </Card>
        {open.status !== 'cancelled' ? (
          <View style={{ flexDirection: 'row', gap: space[3] }}>
            <Button title={open.status === 'paused' ? 'Resume' : 'Pause'} kind="secondary" style={{ flex: 1 }} onPress={() => act(open, open.status === 'paused' ? 'resume' : 'pause')} />
            <Pressable style={styles.cancel} onPress={() => act(open, 'cancel')}>
              <T size="base" weight="semibold" color={color.danger}>
                Cancel
              </T>
            </Pressable>
          </View>
        ) : null}
        {pin.sheet}
      </FlowScreen>
    );

  const list = all.filter((m) => m.status === tab);
  return (
    <FlowScreen title="UPI AutoPay" subtitle="View, manage, pause or cancel" onBack={() => router.back()}>
      <PillTabs tabs={[{ key: 'active', label: `Active (${count('active')})` }, { key: 'paused', label: `Paused (${count('paused')})` }]} value={tab} onChange={setTab} />
      <Card padded={false}>
        {list.map((m, i) => (
          <View key={m.id}>
            <Pressable style={({ pressed }) => [styles.row, pressed && { backgroundColor: color.surfaceSunken }]} onPress={() => setOpenId(m.id)}>
              <Avatar name={m.name} size={40} />
              <View style={{ flex: 1, marginLeft: space[3] }}>
                <T size="base" weight="medium">
                  {m.name}
                </T>
                <T size="sm" color={color.textSecondary} tabular>
                  {inr(m.amount)} / {m.frequency.toLowerCase()} · next {dateLabel(m.nextDebit)}
                </T>
              </View>
              <Status s={m.status} />
            </Pressable>
            {i < list.length - 1 ? <Divider inset={68} /> : null}
          </View>
        ))}
        {data && !list.length ? (
          <View style={{ alignItems: 'center', padding: space[8] }}>
            <CirclePause size={28} color={color.textMuted} />
            <T size="md" color={color.textSecondary} style={{ marginTop: space[2] }}>
              No {tab} mandates
            </T>
          </View>
        ) : null}
      </Card>
    </FlowScreen>
  );
}

function Status({ s }: { s: string }) {
  const tint = s === 'active' ? color.success : s === 'paused' ? color.warning : color.danger;
  return (
    <View style={[styles.status, { backgroundColor: s === 'active' ? color.successTint : s === 'paused' ? color.goldTint : color.dangerTint }]}>
      <T size="xs" weight="semibold" color={tint}>
        {s[0].toUpperCase() + s.slice(1)}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space[4], paddingVertical: space[3] },
  status: { borderRadius: radius.pill, paddingHorizontal: space[2], paddingVertical: 2 },
  cancel: { flex: 1, height: 52, borderRadius: radius.md, borderWidth: 1, borderColor: color.danger, alignItems: 'center', justifyContent: 'center' },
});

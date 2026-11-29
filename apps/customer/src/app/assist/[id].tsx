import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ban, Eye, FileText, ShieldCheck } from 'lucide-react-native';
import { AssistMark, Button, Card, FlowScreen, Pill, ResultCard, SimulatedNote, T, Timeline, api, color, inr, radius, space } from '@paytm-clone/ui';
import type { Assist } from '../../lib/intel';
import { useApi } from '../../lib/useApi';
import { usePinPay } from '../../lib/usePinPay';

export default function TaskDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, reload } = useApi<Assist>('/c/assist');
  const pin = usePinPay();
  const t = data?.tasks.find((x) => x.id === id);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  useEffect(() => {
    if (t?.draft && !draft) setDraft(t.draft);
  }, [t?.draft, draft]);

  if (!t) return <FlowScreen title="Paytm Assist" onBack={() => router.back()}>{null}</FlowScreen>;

  const decide = async (decision: string) => {
    setBusy(true);
    try {
      await api.post('/c/assist/task', { id: t.id, decision });
      if (decision === 'approve') setSent(true);
      else router.back();
    } finally {
      setBusy(false);
    }
  };

  const approve = () => {
    const a = t.approval;
    if (a.kind === 'pay' && a.obligationId)
      pin.start({ amount: a.amount, payee: a.payee || '', title: a.title, run: (accountId) => api.post('/c/intel/obligation/pay', { id: a.obligationId, accountId }) });
    else if (a.kind === 'mandate')
      pin.start({
        payee: 'Pause AutoPay',
        title: t.title,
        run: () => api.post('/c/assist/mandate', { mandateId: a.mandateId }),
        onDone: () => {
          setSent(true);
          reload();
        },
      });
    else if (a.kind === 'review' && a.route) router.push(a.route as never);
    else decide('approve');
  };

  const closed = t.status === 'done' || t.status === 'dismissed';
  const primary = t.approval.kind === 'pay' ? `Approve and pay ${inr(t.approval.amount || 0)}` : t.approval.kind === 'mandate' ? 'Approve with UPI PIN' : t.approval.kind === 'send' ? 'Approve and send' : 'Review now';

  if (sent)
    return (
      <FlowScreen title="Paytm Assist" onBack={() => router.back()}>
        <ResultCard
          title={t.approval.kind === 'send' ? 'Message sent' : 'Done'}
          body={t.approval.kind === 'send' ? `Sent to ${t.approval.to}. Assist will tell you when there's a reply or a payment.` : 'Assist will keep an eye on it.'}
          action="Back to tasks"
          onAction={() => router.back()}
        />
      </FlowScreen>
    );

  return (
    <FlowScreen
      title="Paytm Assist"
      subtitle={t.status === 'needs-approval' ? 'Waiting for your approval' : t.status === 'review' ? 'Ready for you to review' : t.status === 'done' ? 'Completed' : 'Snoozed'}
      onBack={() => router.back()}
      footer={
        closed ? null : (
          <View style={{ gap: space[2] }}>
            <Button title={primary} onPress={approve} loading={busy} />
            <View style={{ flexDirection: 'row', gap: space[2] }}>
              <Button title="Remind later" kind="secondary" style={{ flex: 1 }} onPress={() => decide('snooze')} />
              <Button title="Not needed" kind="ghost" style={{ flex: 1 }} onPress={() => decide('dismiss')} />
            </View>
          </View>
        )
      }
    >
      <View style={{ flexDirection: 'row', gap: space[3], alignItems: 'flex-start' }}>
        <AssistMark size={28} />
        <View style={{ flex: 1 }}>
          <T size="xl" weight="semibold">
            {t.title}
          </T>
          <T size="md" color={color.textSecondary} style={{ marginTop: space[1] }}>
            {t.summary}
          </T>
        </View>
      </View>

      {t.draft ? (
        <Card>
          <T size="sm" weight="semibold" color={color.textSecondary}>
            Message to {t.approval.to} · edit before sending
          </T>
          <TextInput value={draft} onChangeText={setDraft} multiline style={styles.draft} editable={!closed} />
        </Card>
      ) : null}

      <Card style={{ gap: space[4] }}>
        <Row Icon={Eye} title="Why Assist suggests this" body={t.why} />
        <Row Icon={ShieldCheck} title="What happens when you approve" body={t.willDo} />
        <Row Icon={Ban} title="What it won't do" body={t.wontDo} />
        <View style={{ flexDirection: 'row', gap: space[2], alignItems: 'center' }}>
          <T size="sm" color={color.textSecondary}>
            Confidence
          </T>
          <Pill label={t.confidence} tone={t.confidence === 'High' ? 'ok' : 'warn'} />
        </View>
      </Card>

      <Card>
        <T size="base" weight="semibold" style={{ marginBottom: space[3] }}>
          What it looked at
        </T>
        {t.sources.map((s) => (
          <Pressable key={s.label} onPress={s.docId ? () => router.push(`/docs/${s.docId}`) : undefined} style={styles.source}>
            <FileText size={16} color={s.docId ? color.cyanInk : color.textSecondary} />
            <T size="md" color={s.docId ? color.cyanInk : color.text} style={{ flex: 1 }}>
              {s.label}
            </T>
          </Pressable>
        ))}
      </Card>

      <Card>
        <T size="base" weight="semibold" style={{ marginBottom: space[4] }}>
          How Assist got here
        </T>
        <Timeline steps={t.stages.map((s) => ({ label: s.label, sub: s.detail || undefined, state: s.state }))} />
      </Card>
      {pin.sheet}
    </FlowScreen>
  );
}

function Row({ Icon, title, body }: { Icon: typeof Eye; title: string; body: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: space[3] }}>
      <Icon size={18} color={color.navy} strokeWidth={1.75} style={{ marginTop: 2 }} />
      <View style={{ flex: 1 }}>
        <T size="md" weight="semibold">
          {title}
        </T>
        <T size="sm" color={color.textSecondary}>
          {body}
        </T>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  draft: { marginTop: space[2], minHeight: 128, borderRadius: radius.md, backgroundColor: color.surfaceSunken, padding: space[3], fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 20, color: color.text, textAlignVertical: 'top' },
  source: { flexDirection: 'row', alignItems: 'center', gap: space[2], paddingVertical: space[2] },
});

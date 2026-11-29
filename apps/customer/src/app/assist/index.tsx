import React, { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Switch, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Speech from 'expo-speech';
import { ArrowUp, ChevronRight, CircleCheck, Lock, Volume2, VolumeX } from 'lucide-react-native';
import { AssistMark, Card, Divider, Pill, SegTabs, SimulatedNote, T, TopBar, api, color, radius, space, when } from '@paytm-clone/ui';
import type { Tone } from '@paytm-clone/ui';
import type { AskReply, Assist, Task } from '../../lib/intel';
import { useApi } from '../../lib/useApi';

type Tab = 'tasks' | 'ask' | 'activity' | 'controls';
const STATUS: Record<Task['status'], { label: string; tone: Tone }> = {
  'needs-approval': { label: 'Needs your OK', tone: 'warn' },
  review: { label: 'Ready to review', tone: 'info' },
  snoozed: { label: 'Snoozed', tone: 'muted' },
  done: { label: 'Done', tone: 'ok' },
  dismissed: { label: 'Dismissed', tone: 'muted' },
};
const LOOP = ['Observe', 'Predict', 'Prepare', 'You approve', 'Act', 'Monitor'];

export default function AssistHome() {
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<Tab>('tasks');
  const { data, reload, setData } = useApi<Assist>('/c/assist', { pollMs: 5000 });

  return (
    <View style={{ flex: 1, backgroundColor: color.bg, paddingTop: insets.top }}>
      <TopBar
        onBack={() => router.back()}
        title="Paytm Assist"
        subtitle="Watches your money, prepares the next step, waits for you"
        right={
          <View style={{ paddingHorizontal: space[3] }}>
            <AssistMark size={26} />
          </View>
        }
      />
      <View style={{ paddingHorizontal: space[4], paddingBottom: space[3] }}>
        <SegTabs
          tabs={[
            { key: 'tasks', label: 'Tasks' },
            { key: 'ask', label: 'Ask' },
            { key: 'activity', label: 'Activity' },
            { key: 'controls', label: 'Controls' },
          ]}
          value={tab}
          onChange={setTab}
        />
      </View>
      {tab === 'ask' ? (
        <Ask voice={data?.controls.voice !== 'off'} bottom={insets.bottom} />
      ) : (
        <ScrollView contentContainerStyle={{ padding: space[4], paddingTop: 0, gap: space[3], paddingBottom: insets.bottom + space[8] }}>
          {!data ? null : tab === 'tasks' ? (
            <Tasks data={data} />
          ) : tab === 'activity' ? (
            <Activity data={data} />
          ) : (
            <Controls
              data={data}
              onChange={async (id, value) => {
                const r = await api.post<{ controls: Assist['controls'] }>('/c/assist/control', { id, value });
                setData({ ...data, controls: r.controls });
                reload();
              }}
            />
          )}
        </ScrollView>
      )}
    </View>
  );
}

function Tasks({ data }: { data: Assist }) {
  const open = data.tasks.filter((t) => t.status === 'needs-approval' || t.status === 'review');
  const rest = data.tasks.filter((t) => !open.includes(t));
  return (
    <>
      <View style={styles.loop}>
        {LOOP.map((s, i) => (
          <React.Fragment key={s}>
            <T size={11} weight={s === 'You approve' ? 'bold' : 'medium'} color={s === 'You approve' ? color.navy : color.textSecondary}>
              {s}
            </T>
            {i < LOOP.length - 1 ? <ChevronRight size={11} color={color.textMuted} /> : null}
          </React.Fragment>
        ))}
      </View>
      {data.controls.paused === true ? (
        <Card style={{ backgroundColor: '#FFF4DA' }}>
          <T size="md" weight="semibold">
            Assist is paused
          </T>
          <T size="sm" color={color.textSecondary}>
            It isn't watching for new bills or risks. Resume it in Controls.
          </T>
        </Card>
      ) : null}
      <T size="lg" weight="semibold" style={{ marginTop: space[1] }}>
        {open.length ? `${open.length} waiting for you` : 'All caught up'}
      </T>
      {open.map((t) => (
        <TaskCard key={t.id} t={t} />
      ))}
      {rest.length ? (
        <T size="lg" weight="semibold" style={{ marginTop: space[3] }}>
          Earlier
        </T>
      ) : null}
      {rest.map((t) => (
        <TaskCard key={t.id} t={t} />
      ))}
      <SimulatedNote text="Assist never moves money, messages anyone or buys anything without your approval." />
    </>
  );
}

function TaskCard({ t }: { t: Task }) {
  const s = STATUS[t.status];
  const quiet = t.status === 'done' || t.status === 'dismissed';
  return (
    <Pressable onPress={() => router.push(`/assist/${t.id}`)} style={({ pressed }) => [styles.task, quiet && { opacity: 0.65 }, pressed && { opacity: 0.85 }]}>
      <View style={{ flexDirection: 'row', gap: space[2], alignItems: 'center', marginBottom: space[2] }}>
        <Pill label={s.label} tone={s.tone} Icon={t.status === 'done' ? CircleCheck : undefined} />
        {t.priority === 'high' && !quiet ? <Pill label="Urgent" tone="danger" /> : null}
        <View style={{ flex: 1 }} />
        {t.due && !quiet ? (
          <T size="xs" color={color.textMuted}>
            by {new Date(t.due).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
          </T>
        ) : null}
      </View>
      <T size="base" weight="semibold">
        {t.title}
      </T>
      <T size="sm" color={color.textSecondary} style={{ marginTop: 2 }}>
        {t.summary}
      </T>
      {!quiet ? (
        <View style={styles.taskFoot}>
          <T size="sm" weight="semibold" color={color.cyanInk}>
            {t.status === 'needs-approval' ? (t.approval.kind === 'pay' || t.approval.kind === 'mandate' ? 'Review and approve with UPI PIN' : 'Review and approve') : 'Review'}
          </T>
          <ChevronRight size={16} color={color.cyanInk} />
        </View>
      ) : null}
    </Pressable>
  );
}

const SUGGEST = ['Why is my balance low on 12 Dec?', 'What bills are due this week?', 'Can I afford ₹12,000 for a phone?', 'Is my mother covered?', 'Is a private room covered?'];

function Ask({ voice, bottom }: { voice: boolean; bottom: number }) {
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const [speak, setSpeak] = useState(voice);
  const [log, setLog] = useState<{ q: string; r: AskReply }[]>([]);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const send = async (text: string) => {
    const question = text.trim();
    if (!question || busy) return;
    setBusy(true);
    setQ('');
    try {
      const r = await api.post<AskReply>('/c/assist/ask', { q: question });
      setLog((l) => [...l, { q: question, r }]);
      if (speak) {
        Speech.stop();
        Speech.speak(r.answer, { language: 'en-IN', rate: 0.98 });
      }
      setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 80);
    } finally {
      setBusy(false);
    }
  };
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={60}>
      <ScrollView ref={scroll} contentContainerStyle={{ padding: space[4], paddingTop: 0, gap: space[3] }} keyboardShouldPersistTaps="handled">
        {!log.length ? (
          <Card>
            <T size="base" weight="semibold">
              Ask about your money
            </T>
            <T size="sm" color={color.textSecondary} style={{ marginTop: 2 }}>
              Answers come from your balances, bills and documents, with the source shown. To speak, tap the mic on your keyboard.
            </T>
            <View style={{ gap: space[2], marginTop: space[3] }}>
              {SUGGEST.map((s) => (
                <Pressable key={s} onPress={() => send(s)} style={styles.suggest}>
                  <T size="md" color={color.navy}>
                    {s}
                  </T>
                </Pressable>
              ))}
            </View>
          </Card>
        ) : null}
        {log.map((m, i) => (
          <View key={i} style={{ gap: space[2] }}>
            <View style={styles.qBubble}>
              <T size="md" color="#FFFFFF">
                {m.q}
              </T>
            </View>
            <View style={styles.aBubble}>
              <View style={{ flexDirection: 'row', gap: space[2], alignItems: 'flex-start' }}>
                <AssistMark size={18} />
                <T size="md" style={{ flex: 1 }}>
                  {m.r.answer}
                </T>
              </View>
              {m.r.sources.length ? (
                <T size="xs" color={color.textMuted} style={{ marginTop: space[2] }}>
                  Source: {m.r.sources.join(' · ')}
                </T>
              ) : null}
              {m.r.links.length ? (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[2], marginTop: space[3] }}>
                  {m.r.links.map((l) => (
                    <Pressable key={l.label} onPress={() => router.push(l.route as never)} style={styles.link}>
                      <T size="sm" weight="semibold" color={color.navy}>
                        {l.label}
                      </T>
                    </Pressable>
                  ))}
                </View>
              ) : null}
            </View>
          </View>
        ))}
      </ScrollView>
      <View style={[styles.askBar, { paddingBottom: bottom + space[2] }]}>
        <Pressable
          onPress={() => {
            if (speak) Speech.stop();
            setSpeak(!speak);
          }}
          hitSlop={8}
          style={styles.iconBtn}
          accessibilityLabel={speak ? 'Turn off read aloud' : 'Read answers aloud'}
        >
          {speak ? <Volume2 size={20} color={color.navy} /> : <VolumeX size={20} color={color.textMuted} />}
        </Pressable>
        <TextInput
          value={q}
          onChangeText={setQ}
          onSubmitEditing={() => send(q)}
          placeholder="Ask Paytm Assist"
          placeholderTextColor={color.textMuted}
          style={styles.input}
          returnKeyType="send"
        />
        <Pressable onPress={() => send(q)} style={[styles.send, !q.trim() && { opacity: 0.4 }]} accessibilityLabel="Send question">
          <ArrowUp size={18} color="#FFFFFF" strokeWidth={2.5} />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

function Activity({ data }: { data: Assist }) {
  return (
    <>
      <T size="sm" color={color.textSecondary}>
        Everything Assist read, prepared or did, newest first.
      </T>
      <Card padded={false}>
        {data.activity.map((a, i) => (
          <View key={a.id}>
            {i ? <Divider inset={space[4]} /> : null}
            <View style={{ padding: space[4], flexDirection: 'row', gap: space[3] }}>
              <View style={[styles.kind, { backgroundColor: a.kind === 'act' ? color.successTint : a.kind === 'control' ? '#FFF4DA' : color.cyanTint }]} />
              <View style={{ flex: 1 }}>
                <T size="md">{a.text}</T>
                <T size="xs" color={color.textMuted} style={{ marginTop: 2 }}>
                  {when(a.at)} · {{ observe: 'Observed', understand: 'Understood', prepare: 'Prepared', act: 'Acted, with your approval', control: 'Your setting', answer: 'Answered' }[a.kind] || a.kind}
                </T>
              </View>
            </View>
          </View>
        ))}
      </Card>
    </>
  );
}

const CONTROLS: { id: string; title: string; body: string }[] = [
  { id: 'observe', title: 'Read my balances and payments', body: 'Needed for forecasts and reminders. Read-only.' },
  { id: 'remind', title: 'Remind me about bills and renewals', body: 'Notifications before due dates and expiries.' },
  { id: 'prepare', title: 'Prepare payments and forms', body: 'Fills in details so you only review and approve.' },
  { id: 'contact', title: 'Message others for me', body: 'Drafts reminders to clients or your landlord. Each one needs your OK before it is sent.' },
  { id: 'voice', title: 'Read answers aloud', body: 'Voice can answer questions. It can never approve a payment.' },
];

function Controls({ data, onChange }: { data: Assist; onChange: (id: string, value: string | boolean) => void }) {
  const c = data.controls;
  return (
    <>
      <Card padded={false}>
        {CONTROLS.map((x, i) => {
          const on = c[x.id] !== 'off';
          return (
            <View key={x.id}>
              {i ? <Divider inset={space[4]} /> : null}
              <View style={styles.ctrl}>
                <View style={{ flex: 1 }}>
                  <T size="base" weight="medium">
                    {x.title}
                  </T>
                  <T size="sm" color={color.textSecondary}>
                    {x.body}
                  </T>
                </View>
                <Switch value={on} onValueChange={(v) => onChange(x.id, v ? (x.id === 'contact' ? 'ask' : 'on') : 'off')} trackColor={{ true: color.cyan, false: '#D5D9E0' }} />
              </View>
            </View>
          );
        })}
      </Card>
      <Card style={{ flexDirection: 'row', gap: space[3], alignItems: 'flex-start' }}>
        <Lock size={20} color={color.navy} strokeWidth={1.75} />
        <View style={{ flex: 1 }}>
          <T size="base" weight="semibold">
            Moving money always needs your UPI PIN
          </T>
          <T size="sm" color={color.textSecondary}>
            Assist can prepare a payment, a renewal or an AutoPay change. It cannot complete one. This setting can't be turned off.
          </T>
        </View>
      </Card>
      <Card padded={false}>
        <View style={styles.ctrl}>
          <View style={{ flex: 1 }}>
            <T size="base" weight="medium">
              Pause Assist
            </T>
            <T size="sm" color={color.textSecondary}>
              Stops watching and preparing. Your bills and AutoPay are not affected.
            </T>
          </View>
          <Switch value={c.paused === true} onValueChange={(v) => onChange('paused', v)} trackColor={{ true: color.cyan, false: '#D5D9E0' }} />
        </View>
      </Card>
    </>
  );
}

const styles = StyleSheet.create({
  loop: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 4, padding: space[3], borderRadius: radius.md, backgroundColor: color.surface },
  task: { backgroundColor: color.surface, borderRadius: radius.lg, padding: space[4], borderWidth: 1, borderColor: color.hairline },
  taskFoot: { flexDirection: 'row', alignItems: 'center', gap: 2, marginTop: space[3], paddingTop: space[3], borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.hairline },
  suggest: { padding: space[3], borderRadius: radius.md, backgroundColor: color.cyanTint },
  qBubble: { alignSelf: 'flex-end', maxWidth: '85%', backgroundColor: color.navy, borderRadius: radius.lg, borderBottomRightRadius: 4, paddingHorizontal: space[4], paddingVertical: space[3] },
  aBubble: { alignSelf: 'flex-start', maxWidth: '92%', backgroundColor: color.surface, borderRadius: radius.lg, borderBottomLeftRadius: 4, padding: space[4] },
  link: { height: 30, paddingHorizontal: space[3], borderRadius: radius.pill, borderWidth: 1, borderColor: color.navy, justifyContent: 'center' },
  askBar: { flexDirection: 'row', alignItems: 'center', gap: space[2], paddingHorizontal: space[3], paddingTop: space[2], backgroundColor: color.surface, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.hairline },
  iconBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  input: { flex: 1, height: 42, borderRadius: radius.pill, backgroundColor: color.surfaceSunken, paddingHorizontal: space[4], fontFamily: 'Inter_400Regular', fontSize: 15, color: color.text },
  send: { width: 38, height: 38, borderRadius: 19, backgroundColor: color.navy, alignItems: 'center', justifyContent: 'center' },
  kind: { width: 8, height: 8, borderRadius: 4, marginTop: 6 },
  ctrl: { flexDirection: 'row', alignItems: 'center', gap: space[3], padding: space[4] },
});

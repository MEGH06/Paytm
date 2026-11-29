import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check, CheckCircle2, Circle, CircleAlert, Pause, Play, Send, Volume2, X } from 'lucide-react-native';
import { AssistMark, Button, Card, JodMark, MessageBoard, Pill, SegTabs, SimulatedNote, T, TopBar, api, color, label, radius, rs, space, speakJod, useJodData } from '@paytm-clone/ui';
import type { JodMission, JodNegotiation, JodOrder, Tone } from '@paytm-clone/ui';
import { usePinPay } from '../../lib/usePinPay';

type Tab = 'board' | 'offers' | 'orders';
const STEPS = [
  ['UNDERSTANDING_REQUIREMENTS', 'Understand'],
  ['DISCOVERING_MERCHANTS', 'Discover'],
  ['NEGOTIATING', 'Negotiate'],
  ['OFFERS_READY', 'Choose'],
  ['AWAITING_AUTHORIZATION', 'Authorize'],
  ['EXECUTING_ORDERS', 'Order'],
  ['FULFILMENT_IN_PROGRESS', 'Deliver'],
  ['COMPLETED', 'Pakka'],
] as const;
const ORDER_FLOW = ['CONFIRMED', 'PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED', 'COMPLETED'];
const PAKKA: [string, string][] = [
  ['agreement', 'Terms agreed'],
  ['reservation', 'Stock reserved'],
  ['confirmation', 'Order confirmed'],
  ['payment', 'Payment confirmed'],
  ['preparation', 'Prepared'],
  ['delivery', 'Delivered'],
  ['receipt', 'Receipt verified'],
  ['noDisputes', 'No disputes'],
];
const negTone = (s: string): Tone => (['AGREED', 'ORDERED'].includes(s) ? 'ok' : ['REJECTED', 'EXPIRED', 'TERMINATED', 'FAILED', 'RELEASED'].includes(s) ? 'muted' : 'info');
const missionTone = (s: string): Tone => (s === 'COMPLETED' ? 'ok' : ['OFFERS_READY', 'AWAITING_AUTHORIZATION', 'REQUIRES_HUMAN_INTERVENTION', 'REPLANNING'].includes(s) ? 'warn' : ['CANCELLED', 'REJECTED', 'EXPIRED'].includes(s) ? 'muted' : 'info');

export default function MissionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { data: m, reload } = useJodData<JodMission>(id ? `/jod/c/mission?id=${id}` : null, (e) => e.missionId === id);
  const [tab, setTab] = useState<Tab>('board');
  const [thread, setThread] = useState<string>('all');
  const [note, setNote] = useState('');
  const pin = usePinPay();

  const negs = m?.negotiations || [];
  const nameOf = useMemo(() => {
    const map: Record<string, string> = { ca_neha: 'Your agent', jod: 'Jod network' };
    for (const n of negs) map['ma_' + n.merchant.id] = `${n.merchant.name} agent`;
    return (a: string) => map[a] || a;
  }, [negs]);

  if (!m) return <View style={{ flex: 1, backgroundColor: color.bg, paddingTop: insets.top }}><TopBar title="Mission" onBack={() => router.back()} /></View>;

  const stepIdx = Math.max(0, STEPS.findIndex(([s]) => s === m.status));
  const pendingPay = m.orders.filter((o) => o.payment?.status === 'AWAITING_APPROVAL');
  // In the all-merchants view, a request broadcast to several merchants shows once.
  const msgs =
    thread === 'all'
      ? m.messages.reduce<typeof m.messages>((acc, x) => {
          const prev = acc.find((y) => y.type === 'REQUEST_QUOTE' && x.type === 'REQUEST_QUOTE' && y.text === x.text && y.from === x.from);
          if (prev) prev.payload = { ...prev.payload, _broadcast: (prev.payload._broadcast || 1) + 1 };
          else acc.push({ ...x, payload: { ...x.payload } });
          return acc;
        }, [])
      : m.messages.filter((x) => x.negotiationId === thread);
  const thinking = negs.filter((n) => n.thinking && (thread === 'all' || n.id === thread)).map((n) => ({ name: n.thinking === 'customer' ? `Your agent (to ${n.merchant.name.split(' ')[0]})` : `${n.merchant.name} agent`, mine: n.thinking === 'customer' }));

  const control = async (action: string) => {
    await api.post('/jod/c/mission/control', { id: m.id, action });
    reload();
  };
  const instruct = async () => {
    if (!note.trim()) return;
    await api.post('/jod/c/mission/instruct', { id: m.id, text: note });
    setNote('');
    reload();
  };
  const approvePay = (o: JodOrder) =>
    pin.start({
      amount: o.totalPaise / 100,
      payee: o.merchant?.name || 'Merchant',
      title: `Paytm Jod order · ${o.id.slice(-6).toUpperCase()}`,
      run: async () => {
        const r = await api.post<{ payment: { status: string; failure?: string } }>('/jod/c/payments/approve', { id: o.payment!.id });
        if (r.payment.status !== 'PAID') throw new Error(r.payment.failure || 'Payment failed');
        return undefined;
      },
      onDone: () => reload(),
    });

  return (
    <View style={{ flex: 1, backgroundColor: color.bg, paddingTop: insets.top }}>
      <TopBar
        title={m.title}
        subtitle={m.paused ? 'Paused' : label(m.status)}
        onBack={() => router.back()}
        right={
          !['COMPLETED', 'CANCELLED'].includes(m.status) ? (
            <Pressable onPress={() => control(m.paused ? 'resume' : 'pause')} hitSlop={8} style={{ padding: space[3] }} accessibilityLabel={m.paused ? 'Resume' : 'Pause'}>
              {m.paused ? <Play size={22} color={color.navy} /> : <Pause size={22} color={color.navy} />}
            </Pressable>
          ) : null
        }
      />
      <ScrollView contentContainerStyle={{ padding: space[4], paddingTop: 0, gap: space[3], paddingBottom: insets.bottom + 120 }} keyboardShouldPersistTaps="handled">
        <Card>
          <View style={{ flexDirection: 'row', gap: space[2], alignItems: 'flex-start' }}>
            <JodMark size={20} />
            <T size="md" style={{ flex: 1, lineHeight: 20 }}>
              “{m.text}”
            </T>
          </View>
          {m.requirement ? (
            <View style={styles.chips}>
              {m.requirement.items.map((i) => (
                <View key={i.id} style={styles.chip}>
                  <T size="xs" weight="semibold">
                    {i.qty} {i.unit} {i.name}
                    {i.quality ? ` · ${i.quality}` : ''}
                  </T>
                </View>
              ))}
              {m.requirement.budgetPaise ? <Pill label={`Budget ${rs(m.requirement.budgetPaise)} · private`} tone="muted" /> : null}
              <Pill label={{ today: 'Needed today', tomorrow: 'Needed tomorrow', this_week: 'This week', flexible: 'No rush' }[m.requirement.deadline] || m.requirement.deadline} tone="muted" />
              {m.requirement.deliveryRequired ? <Pill label="Delivery" tone="muted" /> : null}
            </View>
          ) : null}
          {/* Eight stages in two rows of four, so each label has room on a phone */}
          <View style={styles.steps}>
            {[STEPS.slice(0, 4), STEPS.slice(4)].map((row, r) => (
              <View key={r} style={styles.stepRow}>
                {row.map(([s, l], j) => {
                  const i = r * 4 + j;
                  const complete = m.status === 'COMPLETED';
                  const done = i < stepIdx || complete;
                  const cur = i === stepIdx && !complete;
                  const lineIn = i <= stepIdx || complete ? color.success : '#E1E4EA';
                  const lineOut = i < stepIdx || complete ? color.success : '#E1E4EA';
                  return (
                    <View key={s} style={styles.stepCol}>
                      <View style={styles.nodeRow}>
                        <View style={[styles.conn, { backgroundColor: lineIn, opacity: j === 0 ? 0 : 1 }]} />
                        <View style={[styles.step, done && { backgroundColor: color.success, borderColor: color.success }, cur && { borderColor: color.navy, backgroundColor: color.cyanTint }]}>
                          {done ? (
                            <Check size={12} color="#FFFFFF" strokeWidth={3} />
                          ) : cur ? (
                            <View style={styles.stepDot} />
                          ) : (
                            <T size={10} weight="semibold" color={color.textMuted}>
                              {i + 1}
                            </T>
                          )}
                        </View>
                        <View style={[styles.conn, { backgroundColor: lineOut, opacity: j === row.length - 1 ? 0 : 1 }]} />
                      </View>
                      <T size={11} color={cur ? color.navy : done ? color.text : color.textMuted} weight={cur ? 'bold' : done ? 'medium' : 'regular'} align="center" style={{ marginTop: 4 }}>
                        {l}
                      </T>
                    </View>
                  );
                })}
              </View>
            ))}
          </View>
          <View style={styles.metrics}>
            <Metric k="Merchants" v={m.merchantsFound} />
            <Metric k="Negotiating" v={m.negotiating} />
            <Metric k="Offers" v={m.offers} />
            <Metric k="Saved" v={rs(m.savingsPaise)} />
          </View>
        </Card>

        {/* pending decisions */}
        {m.status === 'REQUIRES_HUMAN_INTERVENTION' ? (
          <Banner tone="warn" title="Your agent needs you" body={m.question || m.history[m.history.length - 1]?.note || 'Please review.'} />
        ) : null}
        {m.status === 'OFFERS_READY' && tab !== 'offers' ? <Banner tone="info" title="Offers are ready" body={m.plan?.explanation || 'Compare and choose.'} action="Compare offers" onAction={() => setTab('offers')} /> : null}
        {m.status === 'AWAITING_AUTHORIZATION' ? (
          <Banner tone="warn" title="Authorize your agent" body={m.history[m.history.length - 1]?.note && m.history[m.history.length - 1]?.note !== 'Authorized' ? m.history[m.history.length - 1].note! : 'Set a spending limit for the selected merchants.'} action="Set spending limit" onAction={() => router.push({ pathname: '/jod/authorize', params: { id: m.id } })} />
        ) : null}
        {/* Deliver stage: say exactly what Pakka is waiting for */}
        {m.orders
          .filter((o) => o.paymentStatus === 'PAID' && !['COMPLETED', 'CANCELLED'].includes(o.status))
          .map((o) =>
            o.status === 'DELIVERED' && !o.pakka.receipt ? (
              <Banner
                key={o.id}
                tone="warn"
                title={`${o.merchant?.name} has delivered`}
                body="Confirm you received everything. That is the last Pakka check, and it completes the order."
                action="I received everything"
                onAction={async () => {
                  await api.post('/jod/c/orders/received', { id: o.id });
                  reload();
                }}
              />
            ) : (
              <Banner
                key={o.id}
                tone="info"
                title={`${o.merchant?.name}: ${label(o.status).toLowerCase()}`}
                body={o.demo ? 'On its way. You’ll be asked to confirm receipt when it arrives.' : `Waiting for the shop to deliver. Share delivery code ${o.otp} only when you have the items; that completes the order.`}
              />
            ),
          )}
        {pendingPay.map((o) => (
          <Banner key={o.id} tone="warn" title={`Approve ${rs(o.totalPaise)} to ${o.merchant?.name}`} body="Your agent placed the order and is waiting for your approval to pay." action="Approve with UPI PIN" onAction={() => approvePay(o)} />
        ))}
        {m.exceptions.length ? (
          <Card style={{ backgroundColor: '#FFF6E0' }}>
            <T size="sm" weight="semibold">
              Zimma · exceptions handled
            </T>
            {m.exceptions.map((e, i) => (
              <T key={i} size="xs" color={color.textSecondary} style={{ marginTop: 2 }}>
                • {e.text}
              </T>
            ))}
          </Card>
        ) : null}

        <SegTabs
          tabs={[
            { key: 'board', label: 'Live board' },
            { key: 'offers', label: `Offers${m.agreed ? ` · ${m.agreed}` : ''}` },
            { key: 'orders', label: `Orders${m.orders.length ? ` · ${m.orders.length}` : ''}` },
          ]}
          value={tab}
          onChange={setTab}
        />

        {tab === 'board' ? (
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space[2] }}>
              <ThreadChip active={thread === 'all'} label="All merchants" onPress={() => setThread('all')} />
              {negs.map((n) => (
                <ThreadChip key={n.id} active={thread === n.id} label={n.merchant.name} status={n.status} busy={!!n.thinking} onPress={() => setThread(n.id)} />
              ))}
            </ScrollView>
            {thread !== 'all' ? <ThreadHeader n={negs.find((x) => x.id === thread)!} onReject={async () => { await api.post('/jod/c/negotiation/reject', { id: thread }); reload(); }} /> : null}
            <MessageBoard messages={msgs} self={(f) => f === 'ca_neha'} nameOf={nameOf} thinking={thinking} showRecipient={thread === 'all'} empty={m.status === 'UNDERSTANDING_REQUIREMENTS' ? 'Your agent is reading your request…' : undefined} />
            {negs.flatMap((n) => n.decisions.map((d) => ({ ...d, merchant: n.merchant.name, nid: n.id }))).filter((d) => thread === 'all' || d.nid === thread).length ? (
              <Card style={{ gap: space[1] }}>
                <T size="sm" weight="semibold">
                  Your agent’s decisions
                </T>
                {negs
                  .flatMap((n) => n.decisions.map((d) => ({ ...d, merchant: n.merchant.name, nid: n.id })))
                  .filter((d) => thread === 'all' || d.nid === thread)
                  .sort((a, b) => a.at.localeCompare(b.at))
                  .map((d, i) => (
                    <T key={i} size="xs" color={color.textSecondary}>
                      {d.merchant}: {d.text}
                    </T>
                  ))}
              </Card>
            ) : null}
          </>
        ) : tab === 'offers' ? (
          <Offers m={m} reload={reload} />
        ) : (
          <Orders m={m} reload={reload} onApprove={approvePay} />
        )}
      </ScrollView>

      {!['COMPLETED', 'CANCELLED'].includes(m.status) ? (
        <View style={[styles.footer, { paddingBottom: insets.bottom + space[2] }]}>
          <TextInput value={note} onChangeText={setNote} onSubmitEditing={instruct} placeholder={m.question ? 'Answer your agent…' : 'Tell your agent… (e.g. prefer Fortune oil)'} placeholderTextColor={color.textMuted} style={styles.note} returnKeyType="send" />
          <Pressable onPress={instruct} style={[styles.sendBtn, !note.trim() && { opacity: 0.4 }]} accessibilityLabel="Send instruction">
            <Send size={16} color="#FFFFFF" />
          </Pressable>
        </View>
      ) : null}
      {pin.sheet}
    </View>
  );
}

function Metric({ k, v }: { k: string; v: number | string }) {
  return (
    <View style={{ flex: 1 }}>
      <T size="base" weight="bold" tabular>
        {v}
      </T>
      <T size="xs" color={color.textMuted}>
        {k}
      </T>
    </View>
  );
}

function Banner({ tone, title, body, action, onAction }: { tone: 'warn' | 'info'; title: string; body: string; action?: string; onAction?: () => void }) {
  return (
    <View style={[styles.banner, { backgroundColor: tone === 'warn' ? '#FFF4DA' : color.cyanTint }]}>
      <View style={{ flexDirection: 'row', gap: space[2], alignItems: 'flex-start' }}>
        {tone === 'warn' ? <CircleAlert size={18} color="#8A5A00" /> : <AssistMark size={18} />}
        <View style={{ flex: 1 }}>
          <T size="md" weight="semibold">
            {title}
          </T>
          <T size="sm" color={color.textSecondary} style={{ marginTop: 2 }}>
            {body}
          </T>
        </View>
      </View>
      {action ? <Button title={action} kind="navy" onPress={onAction} style={{ marginTop: space[3] }} /> : null}
    </View>
  );
}

function ThreadChip({ label: l, active, status, busy, onPress }: { label: string; active: boolean; status?: string; busy?: boolean; onPress: () => void }) {
  const dot = !status ? null : ['AGREED', 'ORDERED'].includes(status) ? color.success : ['REJECTED', 'EXPIRED', 'TERMINATED', 'FAILED', 'RELEASED'].includes(status) ? color.textMuted : color.cyan;
  return (
    <Pressable onPress={onPress} style={[styles.thread, active && styles.threadOn]}>
      {dot ? <View style={[styles.tdot, { backgroundColor: dot }, busy && { backgroundColor: color.warning }]} /> : null}
      <T size="sm" weight={active ? 'semibold' : 'medium'} color={active ? color.navy : color.text}>
        {l}
      </T>
    </Pressable>
  );
}

function ThreadHeader({ n, onReject }: { n: JodNegotiation; onReject: () => void }) {
  const st = [...n.offers].reverse().find((o) => o.by === 'merchant');
  const open = !['AGREED', 'ORDERED', 'REJECTED', 'EXPIRED', 'TERMINATED', 'FAILED', 'RELEASED'].includes(n.status);
  return (
    <Card style={{ gap: space[2] }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}>
        <T size="md" weight="semibold" style={{ flex: 1 }}>
          {n.merchant.name}
        </T>
        <Pill label={label(n.status)} tone={negTone(n.status)} />
      </View>
      <T size="xs" color={color.textSecondary}>
        ★ {n.merchant.rating} · {n.merchant.onTimePct}% on time · {n.merchant.distanceKm} km · agent ma_{n.merchant.id}
      </T>
      {st ? (
        <T size="sm">
          First quote {rs(n.firstQuotePaise || 0)} → now {rs(st.totalPaise)}
          {n.firstQuotePaise && n.firstQuotePaise > st.totalPaise ? `  (−${rs(n.firstQuotePaise - st.totalPaise)})` : ''}
        </T>
      ) : null}
      {open ? (
        <Pressable onPress={onReject} style={styles.reject}>
          <X size={14} color={color.danger} />
          <T size="sm" weight="semibold" color={color.danger}>
            Stop negotiating with this merchant
          </T>
        </Pressable>
      ) : null}
    </Card>
  );
}

function Offers({ m, reload }: { m: JodMission; reload: () => void }) {
  const agreed = m.negotiations.filter((n) => n.agreed && ['AGREED', 'ORDERED'].includes(n.status));
  const rec = m.plan?.options.find((o) => o.id === m.plan?.recommendedId);
  const [pick, setPick] = useState<string[]>(m.selection.length ? m.selection : rec?.negotiationIds || []);
  const [err, setErr] = useState<string | null>(null);
  const total = agreed.filter((n) => pick.includes(n.id)).reduce((s, n) => s + n.offers.find((o) => o.version === n.agreed!.version)!.totalPaise, 0);
  const covered = new Set(agreed.filter((n) => pick.includes(n.id)).flatMap((n) => n.offers.find((o) => o.version === n.agreed!.version)!.lines.map((l) => l.itemId)));
  const missing = (m.requirement?.items || []).filter((i) => !covered.has(i.id));
  const canChoose = m.status === 'OFFERS_READY';
  const choose = async () => {
    setErr(null);
    try {
      await api.post('/jod/c/mission/select', { id: m.id, negotiationIds: pick });
      reload();
      router.push({ pathname: '/jod/authorize', params: { id: m.id } });
    } catch (e: any) {
      setErr(e.message);
    }
  };
  if (!m.plan && !agreed.length)
    return (
      <Card>
        <T size="sm" color={color.textSecondary}>
          Offers appear here as your agent agrees terms. Negotiations are still running.
        </T>
      </Card>
    );
  return (
    <>
      {m.plan ? (
        <Card style={{ backgroundColor: color.cyanTint }}>
          <View style={{ flexDirection: 'row', gap: space[2], alignItems: 'center', marginBottom: space[2] }}>
            <AssistMark size={18} />
            <T size="md" weight="semibold" style={{ flex: 1 }}>
              Your agent recommends
            </T>
            <Pressable onPress={() => speakJod(m.plan!.explanation)} hitSlop={8} accessibilityLabel="Read aloud">
              <Volume2 size={18} color={color.navy} />
            </Pressable>
          </View>
          {rec ? (
            <T size="base" weight="bold">
              {rec.label} · {rs(rec.totalPaise)}
            </T>
          ) : null}
          <T size="sm" color={color.textSecondary} style={{ marginTop: space[1], lineHeight: 19 }}>
            {m.plan.explanation}
          </T>
          <View style={{ gap: space[2], marginTop: space[3] }}>
            {m.plan.options.map((o) => (
              <Pressable key={o.id} disabled={!canChoose} onPress={() => setPick(o.negotiationIds)} style={[styles.opt, pick.join() === o.negotiationIds.join() && styles.optOn]}>
                <View style={{ flex: 1 }}>
                  <T size="sm" weight="semibold">
                    {o.label}
                  </T>
                  <T size="xs" color={o.complete ? color.textSecondary : color.warning}>
                    {o.complete ? 'Covers everything' : `Missing ${o.missing.join(', ')}`}
                    {o.meetsDeadline ? '' : ' · misses deadline'}
                    {o.withinBudget ? '' : ' · over budget'}
                  </T>
                </View>
                <T size="sm" weight="bold" tabular>
                  {rs(o.totalPaise)}
                </T>
              </Pressable>
            ))}
          </View>
        </Card>
      ) : null}

      <T size="lg" weight="semibold">
        Compare offers
      </T>
      {m.negotiations.map((n) => {
        const o = n.agreed ? n.offers.find((x) => x.version === n.agreed!.version) : [...n.offers].reverse().find((x) => x.by === 'merchant');
        const on = pick.includes(n.id);
        const isAgreed = !!n.agreed && ['AGREED', 'ORDERED'].includes(n.status);
        return (
          <Pressable key={n.id} disabled={!canChoose || !isAgreed} onPress={() => setPick((p) => (p.includes(n.id) ? p.filter((x) => x !== n.id) : [...p, n.id]))} style={[styles.offer, on && isAgreed && styles.offerOn, !isAgreed && { opacity: 0.6 }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}>
              {canChoose && isAgreed ? on ? <CheckCircle2 size={20} color={color.navy} /> : <Circle size={20} color={color.textMuted} /> : null}
              <T size="base" weight="semibold" style={{ flex: 1 }}>
                {n.merchant.name}
              </T>
              <Pill label={isAgreed ? 'Agreed' : n.outcome || label(n.status)} tone={negTone(n.status)} />
            </View>
            <T size="xs" color={color.textSecondary} style={{ marginTop: 2 }}>
              ★ {n.merchant.rating} · {n.merchant.onTimePct}% on time · {n.merchant.completedOrders} orders · {n.merchant.distanceKm} km
            </T>
            {o ? (
              <>
                <View style={{ marginTop: space[2], gap: 2 }}>
                  {o.lines.map((l) => (
                    <View key={l.sku} style={{ flexDirection: 'row', gap: space[2] }}>
                      <T size="sm" style={{ flex: 1 }}>
                        {l.qty} {l.unit} · {l.name}
                        {l.substitute ? '  (substitute)' : ''}
                      </T>
                      <T size="sm" tabular color={color.textSecondary}>
                        {rs(l.linePaise)}
                      </T>
                    </View>
                  ))}
                </View>
                <View style={styles.offerFoot}>
                  <Cell k="First quote" v={rs(n.firstQuotePaise || o.totalPaise)} />
                  <Cell k="Delivery" v={o.delivery === 'pickup' ? 'Pickup' : o.deliveryPaise ? rs(o.deliveryPaise) : 'Free'} />
                  <Cell k={isAgreed ? 'You pay' : 'Last offer'} v={rs(o.totalPaise)} strong />
                </View>
                <T size="xs" color={color.success} style={{ marginTop: space[1] }}>
                  {n.firstQuotePaise && n.firstQuotePaise > o.totalPaise ? `Saved ${rs(n.firstQuotePaise - o.totalPaise)} · ` : ''}
                  {o.delivery === 'today' ? 'Arrives today' : o.delivery === 'pickup' ? 'Pickup today' : 'Arrives tomorrow'}
                  {isAgreed ? ` · held until ${new Date(o.validUntil).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}` : ''}
                </T>
              </>
            ) : (
              <T size="sm" color={color.textMuted} style={{ marginTop: space[1] }}>
                {n.outcome || 'No quote'}
              </T>
            )}
          </Pressable>
        );
      })}
      {canChoose ? (
        <>
          {missing.length ? (
            <T size="sm" color={color.warning}>
              Your selection doesn’t cover: {missing.map((i) => i.name).join(', ')}
            </T>
          ) : null}
          {err ? (
            <T size="sm" color={color.danger}>
              {err}
            </T>
          ) : null}
          <Button title={pick.length ? `Continue with ${pick.length} merchant${pick.length > 1 ? 's' : ''} · ${rs(total)}` : 'Select at least one offer'} disabled={!pick.length} onPress={choose} />
        </>
      ) : null}
    </>
  );
}

function Cell({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
  return (
    <View style={{ flex: 1 }}>
      <T size="xs" color={color.textMuted}>
        {k}
      </T>
      <T size={strong ? 'base' : 'sm'} weight={strong ? 'bold' : 'medium'} tabular>
        {v}
      </T>
    </View>
  );
}

function Orders({ m, reload, onApprove }: { m: JodMission; reload: () => void; onApprove: (o: JodOrder) => void }) {
  if (!m.orders.length)
    return (
      <Card>
        <T size="sm" color={color.textSecondary}>
          Orders appear here after you choose offers and authorize your agent.
        </T>
      </Card>
    );
  return (
    <>
      {m.orders.map((o) => {
        const idx = ORDER_FLOW.indexOf(o.status);
        const pakka = Object.values(o.pakka).every(Boolean);
        return (
          <Card key={o.id} style={{ gap: space[3] }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}>
              <View style={{ flex: 1 }}>
                <T size="base" weight="semibold">
                  {o.merchant?.name}
                </T>
                <T size="xs" color={color.textSecondary}>
                  Order {o.id.slice(-6).toUpperCase()} · {o.lines.map((l) => `${l.qty} ${l.unit} ${l.name.split(' · ')[0]}`).join(', ')}
                </T>
              </View>
              <Pressable
                delayLongPress={1200}
                onLongPress={async () => {
                  if (!o.demo || !['CONFIRMED', 'PREPARING'].includes(o.status)) return;
                  await api.post('/jod/demo/cancel', { id: o.id });
                  reload();
                }}
              >
                <T size="lg" weight="bold" tabular>
                  {rs(o.totalPaise)}
                </T>
              </Pressable>
            </View>
            <View style={{ flexDirection: 'row', gap: space[2], flexWrap: 'wrap' }}>
              <Pill label={o.status === 'CANCELLED' ? 'Cancelled' : label(o.status)} tone={o.status === 'COMPLETED' ? 'ok' : o.status === 'CANCELLED' ? 'danger' : 'info'} />
              <Pill label={`Payment: ${label(o.paymentStatus)}`} tone={o.paymentStatus === 'PAID' ? 'ok' : o.paymentStatus === 'REFUNDED' ? 'warn' : o.paymentStatus === 'FAILED' ? 'danger' : 'muted'} />
              {pakka && o.status !== 'COMPLETED' ? <Pill label="Pakka ✓" tone="ok" /> : null}
              {o.replacementFor ? <Pill label="Replacement" tone="info" /> : null}
            </View>
            {o.status !== 'CANCELLED' ? (
              <View style={styles.flow}>
                {ORDER_FLOW.map((s, i) => (
                  <View key={s} style={{ flex: 1, alignItems: 'center' }}>
                    <View style={[styles.fdot, i <= idx && { backgroundColor: color.success }]} />
                    <T size={9} color={i <= idx ? color.text : color.textMuted} align="center">
                      {s === 'COMPLETED' ? 'Pakka' : label(s)}
                    </T>
                  </View>
                ))}
              </View>
            ) : (
              <T size="sm" color={color.danger}>
                Cancelled by merchant: {o.cancelReason}. {o.paymentStatus === 'REFUNDED' ? 'Refunded in full by Zimma.' : ''}
              </T>
            )}
            {!o.demo && o.otp && !['DELIVERED', 'COMPLETED', 'CANCELLED'].includes(o.status) ? (
              <View style={styles.otp}>
                <T size="xs" color={color.textSecondary}>
                  Delivery code · share only when you receive the order
                </T>
                <T size={26} weight="bold" tabular style={{ letterSpacing: 8, lineHeight: 34 }}>
                  {o.otp}
                </T>
              </View>
            ) : null}
            <View style={styles.pakka}>
              {PAKKA.map(([k, l]) => (
                <View key={k} style={styles.pk}>
                  {o.pakka[k] ? <Check size={12} color={color.success} strokeWidth={3} /> : <Circle size={10} color={color.textMuted} />}
                  <T size={11} color={o.pakka[k] ? color.text : color.textMuted}>
                    {l}
                  </T>
                </View>
              ))}
            </View>
            {o.payment?.status === 'AWAITING_APPROVAL' ? <Button title={`Approve ${rs(o.totalPaise)} with UPI PIN`} kind="navy" onPress={() => onApprove(o)} /> : null}
            {o.status === 'DELIVERED' && !o.pakka.receipt ? (
              <Button
                title="I received everything"
                onPress={async () => {
                  await api.post('/jod/c/orders/received', { id: o.id });
                  reload();
                }}
              />
            ) : null}
          </Card>
        );
      })}
      {m.authorization ? (
        <Card>
          <T size="sm" weight="semibold">
            Spending authorization
          </T>
          <T size="xs" color={color.textSecondary} style={{ marginTop: 2 }}>
            {rs(m.authorization.spentPaise)} spent of {rs(m.authorization.maxTotalPaise)} · {m.authorization.mode === 'auto' ? 'automatic within limits' : 'approval for each payment'} · {m.authorization.revoked ? 'revoked' : `until ${new Date(m.authorization.expiresAt).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}`}
          </T>
        </Card>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2], marginTop: space[3] },
  chip: { paddingHorizontal: space[2], height: 22, borderRadius: radius.pill, backgroundColor: color.cyanTint, justifyContent: 'center' },
  steps: { marginTop: space[4], gap: space[3] },
  stepRow: { flexDirection: 'row' },
  stepCol: { flex: 1, alignItems: 'center' },
  nodeRow: { flexDirection: 'row', alignItems: 'center', alignSelf: 'stretch' },
  conn: { flex: 1, height: 2, borderRadius: 1 },
  step: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: '#D3D7DF', backgroundColor: color.surface, alignItems: 'center', justifyContent: 'center' },
  stepDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: color.navy },
  metrics: { flexDirection: 'row', marginTop: space[3], paddingTop: space[3], borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.hairline },
  banner: { borderRadius: radius.lg, padding: space[4] },
  thread: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 32, paddingHorizontal: space[3], borderRadius: radius.pill, backgroundColor: color.surface, borderWidth: 1, borderColor: color.hairline },
  threadOn: { borderColor: color.navy, backgroundColor: color.cyanTint },
  tdot: { width: 7, height: 7, borderRadius: 4 },
  reject: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start' },
  opt: { flexDirection: 'row', alignItems: 'center', gap: space[2], padding: space[3], borderRadius: radius.md, backgroundColor: color.surface, borderWidth: 1, borderColor: color.hairline },
  optOn: { borderColor: color.navy, borderWidth: 2 },
  offer: { backgroundColor: color.surface, borderRadius: radius.lg, padding: space[4], borderWidth: 1, borderColor: color.hairline },
  offerOn: { borderColor: color.navy, borderWidth: 2 },
  offerFoot: { flexDirection: 'row', marginTop: space[3], paddingTop: space[3], borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.hairline },
  flow: { flexDirection: 'row' },
  fdot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#D3D7DF', marginBottom: 3 },
  otp: { alignItems: 'center', padding: space[3], borderRadius: radius.md, backgroundColor: color.cyanTint },
  pakka: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 6 },
  pk: { width: '50%', flexDirection: 'row', alignItems: 'center', gap: 6 },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', alignItems: 'center', gap: space[2], paddingHorizontal: space[3], paddingTop: space[2], backgroundColor: color.surface, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.hairline },
  note: { flex: 1, height: 42, borderRadius: radius.pill, backgroundColor: color.surfaceSunken, paddingHorizontal: space[4], fontFamily: 'Inter_400Regular', fontSize: 14, color: color.text },
  sendBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: color.navy, alignItems: 'center', justifyContent: 'center' },
});

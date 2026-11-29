import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { ArrowDownLeft, ArrowUpRight, ChevronDown, ChevronRight, ChevronUp, LifeBuoy, PiggyBank, Timer } from 'lucide-react-native';
import {
  Button,
  Card,
  Divider,
  FlowScreen,
  ForecastChart,
  Pill,
  SegTabs,
  SimulatedNote,
  T,
  WeatherGlyph,
  api,
  color,
  dayLabel,
  inr,
  radius,
  space,
} from '@paytm-clone/ui';
import type { Tone } from '@paytm-clone/ui';
import type { MoneyEvent, Weather, WeatherAction } from '../lib/intel';
import { useApi } from '../lib/useApi';
import { usePinPay } from '../lib/usePinPay';

type Tab = 'forecast' | 'calendar' | 'budget';
const HORIZONS = [7, 30, 90];
const SUIT: Record<WeatherAction['suitability'], { label: string; tone: Tone }> = {
  good: { label: 'Best fit', tone: 'ok' },
  ok: { label: 'Has a cost', tone: 'warn' },
  last: { label: 'Last resort', tone: 'muted' },
};
const short = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

export default function MoneyWeather() {
  const params = useLocalSearchParams<{ tab?: Tab }>();
  const [tab, setTab] = useState<Tab>(params.tab || 'forecast');
  const [days, setDays] = useState(30);
  const { data: w, reload, setData } = useApi<Weather>(`/c/intel/weather?days=${days}`, { pollMs: 6000 });
  const pin = usePinPay();

  const payEvent = (e: MoneyEvent) =>
    pin.start({
      amount: e.amount,
      payee: e.title,
      title: e.note ? `${e.title} · ${e.note}` : e.title,
      run: (accountId) => api.post('/c/intel/obligation/pay', { id: e.base, accountId }),
    });

  const setMode = async (mode: string) => {
    const next = await api.post<Weather>('/c/intel/mode', { mode });
    if (days === 30) setData(next);
    else reload();
  };

  return (
    <FlowScreen title="Money Weather" subtitle="Your balance forecast across all bank accounts" onBack={() => router.back()}>
      <SegTabs
        tabs={[
          { key: 'forecast', label: 'Forecast' },
          { key: 'calendar', label: 'Calendar' },
          { key: 'budget', label: 'Budget' },
        ]}
        value={tab}
        onChange={setTab}
      />
      {!w ? null : tab === 'forecast' ? (
        <Forecast w={w} days={days} setDays={setDays} />
      ) : tab === 'calendar' ? (
        <Calendar w={w} onPay={payEvent} />
      ) : (
        <Budget w={w} onMode={setMode} />
      )}
      <SimulatedNote text="Based on your balances, bills and past payments. It’s an estimate, not a promise." />
      {pin.sheet}
    </FlowScreen>
  );
}

// ─── forecast ────────────────────────────────────────────────────────────────

function Forecast({ w, days, setDays }: { w: Weather; days: number; setDays: (n: number) => void }) {
  const [why, setWhy] = useState(false);
  const s = w.shortfall;
  return (
    <>
      <Card>
        <View style={{ flexDirection: 'row', gap: space[3], alignItems: 'center' }}>
          <WeatherGlyph condition={w.condition} size={48} />
          <View style={{ flex: 1 }}>
            <T size="lg" weight="semibold">
              {w.headline}
            </T>
            <T size="sm" color={color.textSecondary}>
              {w.sub}
            </T>
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: space[2], marginTop: space[4], marginBottom: space[2] }}>
          {HORIZONS.map((h) => (
            <Pressable key={h} onPress={() => setDays(h)} style={[styles.hz, days === h && styles.hzOn]}>
              <T size="sm" weight={days === h ? 'semibold' : 'medium'} color={days === h ? color.navy : color.textSecondary}>
                {h} days
              </T>
            </Pressable>
          ))}
        </View>
        <ForecastChart series={w.series} marker={s && s.day <= days ? s.day : null} events={w.events.filter((e) => e.amount >= 2000).map((e) => ({ day: e.day, direction: e.direction }))} />
        <View style={styles.legend}>
          <View style={[styles.swatch, { backgroundColor: color.navy, height: 3 }]} />
          <T size="xs" color={color.textSecondary}>
            Expected
          </T>
          <View style={[styles.swatch, { backgroundColor: color.cyanTintStrong, height: 10 }]} />
          <T size="xs" color={color.textSecondary}>
            Likely range
          </T>
          <View style={[styles.dot, { backgroundColor: color.success }]} />
          <T size="xs" color={color.textSecondary}>
            Income
          </T>
        </View>
        <Pressable onPress={() => setWhy(!why)} style={styles.whyRow}>
          <T size="sm" weight="semibold" color={color.cyanInk}>
            How this is worked out
          </T>
          {why ? <ChevronUp size={16} color={color.cyanInk} /> : <ChevronDown size={16} color={color.cyanInk} />}
        </Pressable>
        {why ? (
          <View style={{ gap: space[2] }}>
            {[...w.assumptions, ...w.uncertainty].map((a) => (
              <T key={a} size="sm" color={color.textSecondary}>
                • {a}
              </T>
            ))}
          </View>
        ) : null}
      </Card>

      {s ? (
        <Card>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <T size="base" weight="semibold">
              Why you may run short
            </T>
            <Pill label={`${s.confidence} confidence`} tone={s.confidence === 'High' ? 'danger' : 'warn'} />
          </View>
          <T size="sm" color={color.textSecondary} style={{ marginTop: space[1] }}>
            Expected gap {inr(s.amount)} on {short(s.date)}. Likely between {inr(s.range[0])} and {inr(s.range[1])}.
          </T>
          <View style={{ marginTop: space[3], gap: space[3] }}>
            {s.factors.map((f) => (
              <View key={f.label} style={{ flexDirection: 'row', gap: space[3], alignItems: 'flex-start' }}>
                {f.kind === 'in' ? <ArrowDownLeft size={18} color={color.success} /> : <ArrowUpRight size={18} color={color.textSecondary} />}
                <View style={{ flex: 1 }}>
                  <T size="md">{f.label}</T>
                  {f.note ? (
                    <T size="xs" color={color.warning}>
                      {f.note}
                    </T>
                  ) : f.date ? (
                    <T size="xs" color={color.textMuted}>
                      {short(f.date)}
                    </T>
                  ) : null}
                </View>
                <T size="md" weight="semibold" tabular color={f.kind === 'in' ? color.success : color.text}>
                  {f.kind === 'in' ? '+' : '−'}
                  {inr(f.amount)}
                </T>
              </View>
            ))}
          </View>
        </Card>
      ) : null}

      {w.actions.length ? (
        <>
          <T size="lg" weight="semibold">
            Ways to close the gap
          </T>
          <T size="sm" color={color.textSecondary} style={{ marginTop: -space[3] }}>
            Free options first. Nothing happens until you choose.
          </T>
          {w.actions.map((a) => (
            <ActionCard key={a.id} a={a} />
          ))}
        </>
      ) : null}

      <View style={{ flexDirection: 'row', gap: space[3] }}>
        <Card style={{ flex: 1 }}>
          <Timer size={20} color={color.navy} strokeWidth={1.75} />
          <T size="xl" weight="bold" tabular style={{ marginTop: space[2] }}>
            {w.runway.days} days
          </T>
          <T size="sm" color={color.textSecondary}>
            Runway without new income
          </T>
        </Card>
        <Card style={{ flex: 1 }}>
          <LifeBuoy size={20} color={color.navy} strokeWidth={1.75} />
          <T size="xl" weight="bold" tabular style={{ marginTop: space[2] }}>
            {inr(w.emergency.current)}
          </T>
          <T size="sm" color={color.textSecondary}>
            Spare after this month's bills
          </T>
        </Card>
      </View>
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[3] }}>
          <PiggyBank size={22} color={color.navy} strokeWidth={1.75} />
          <T size="base" weight="semibold" style={{ flex: 1 }}>
            Emergency fund
          </T>
          <T size="sm" color={color.textSecondary} tabular>
            {inr(w.emergency.current)} of {inr(w.emergency.target)}
          </T>
        </View>
        <View style={styles.bar}>
          <View style={[styles.barFill, { width: `${Math.max(2, Math.min(100, (w.emergency.current / w.emergency.target) * 100))}%` }]} />
        </View>
        <T size="sm" color={color.textSecondary}>
          {w.emergency.text} Once your next payment lands, setting aside {inr(w.emergency.weekly)} a week gets you there in about {Math.ceil((w.emergency.target - w.emergency.current) / w.emergency.weekly / 4.3)} months.
        </T>
      </Card>
    </>
  );
}

function ActionCard({ a }: { a: WeatherAction }) {
  const s = SUIT[a.suitability];
  const go = () => {
    if (a.kind === 'remind') router.push('/assist/t_remind');
    else if (a.kind === 'split') router.push('/assist/t_rent');
    else if (a.kind === 'minimum') router.push({ pathname: '/simulate', params: { product: 'card', amount: '17480', tenure: '1' } });
    else if (a.route) router.push(a.route as never);
  };
  return (
    <Pressable onPress={go} style={({ pressed }) => [styles.action, pressed && { opacity: 0.9 }, a.done && { opacity: 0.6 }]}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space[2] }}>
        <T size="base" weight="semibold" style={{ flex: 1 }}>
          {a.title}
        </T>
        {a.done ? <Pill label="Done" tone="ok" /> : <Pill label={s.label} tone={s.tone} />}
      </View>
      <T size="sm" color={color.textSecondary} style={{ marginTop: space[1] }}>
        {a.body}
      </T>
      <View style={styles.effect}>
        <View style={{ flex: 1 }}>
          <T size="xs" color={color.textMuted}>
            Effect
          </T>
          <T size="sm" weight="medium">
            {a.effect}
          </T>
        </View>
        <View style={{ flex: 1 }}>
          <T size="xs" color={color.textMuted}>
            Cost to you
          </T>
          <T size="sm" weight="medium">
            {a.cost}
          </T>
        </View>
        <ChevronRight size={18} color={color.textMuted} style={{ alignSelf: 'center' }} />
      </View>
    </Pressable>
  );
}

// ─── calendar ────────────────────────────────────────────────────────────────

function Calendar({ w, onPay }: { w: Weather; onPay: (e: MoneyEvent) => void }) {
  const groups: { date: string; day: number; items: MoneyEvent[] }[] = [];
  for (const e of w.events) {
    const g = groups.find((x) => x.day === e.day);
    if (g) g.items.push(e);
    else groups.push({ date: e.date, day: e.day, items: [e] });
  }
  const totalOut = w.events.filter((e) => e.direction === 'out' && e.status !== 'paid').reduce((s, e) => s + e.amount, 0);
  const totalIn = w.events.filter((e) => e.direction === 'in').reduce((s, e) => s + e.amount, 0);
  return (
    <>
      <View style={{ flexDirection: 'row', gap: space[3] }}>
        <Card style={{ flex: 1 }}>
          <T size="xs" color={color.textSecondary}>
            Going out · {w.horizon} days
          </T>
          <T size="lg" weight="bold" tabular>
            {inr(totalOut)}
          </T>
        </Card>
        <Card style={{ flex: 1 }}>
          <T size="xs" color={color.textSecondary}>
            Expected in
          </T>
          <T size="lg" weight="bold" tabular color={color.success}>
            {inr(totalIn)}
          </T>
        </Card>
      </View>
      <Card padded={false}>
        {groups.map((g, gi) => {
          const bal = w.series[Math.min(g.day, w.series.length - 1)]?.p50 ?? 0;
          return (
            <View key={g.day}>
              {gi ? <Divider /> : null}
              <View style={styles.dayHead}>
                <T size="sm" weight="semibold">
                  {g.day === 0 ? 'Today' : dayLabel(g.date)}
                </T>
                <T size="xs" color={bal < 0 ? color.danger : color.textSecondary} tabular>
                  Expected balance {bal < 0 ? '−' : ''}
                  {inr(Math.abs(bal))}
                </T>
              </View>
              {g.items.map((e) => (
                <View key={e.id} style={styles.evRow}>
                  <View style={[styles.evIcon, { backgroundColor: e.direction === 'in' ? color.successTint : color.surfaceSunken }]}>
                    {e.direction === 'in' ? <ArrowDownLeft size={16} color={color.success} /> : <ArrowUpRight size={16} color={color.textSecondary} />}
                  </View>
                  <View style={{ flex: 1 }}>
                    <T size="md" weight="medium" numberOfLines={1}>
                      {e.title}
                    </T>
                    <T size="xs" color={e.certainty === 'uncertain' ? color.warning : color.textMuted}>
                      {e.status === 'paid'
                        ? 'Paid'
                        : e.direction === 'in'
                          ? e.certainty === 'uncertain'
                            ? `Uncertain · paid late before, by up to ${e.lateBy} days`
                            : 'Likely on time'
                          : e.certainty === 'estimated'
                            ? 'Estimated from your usual amount'
                            : e.kind === 'autopay'
                              ? 'AutoPay'
                              : e.minDue
                                ? `Minimum due ${inr(e.minDue)}`
                                : 'Due'}
                    </T>
                  </View>
                  <View style={{ alignItems: 'flex-end', gap: 4 }}>
                    <T size="md" weight="semibold" tabular color={e.direction === 'in' ? color.success : e.status === 'paid' ? color.textMuted : color.text}>
                      {e.direction === 'in' ? '+' : ''}
                      {inr(e.amount)}
                    </T>
                    {e.payable && e.status === 'due' ? (
                      <Pressable onPress={() => onPay(e)} hitSlop={6} style={styles.payBtn}>
                        <T size="xs" weight="semibold" color="#FFFFFF">
                          Pay
                        </T>
                      </Pressable>
                    ) : null}
                  </View>
                </View>
              ))}
            </View>
          );
        })}
      </Card>
    </>
  );
}

// ─── budget and modes ────────────────────────────────────────────────────────

function Budget({ w, onMode }: { w: Weather; onMode: (m: string) => void }) {
  const active = w.mode === 'auto' ? w.recommendedMode : w.mode;
  return (
    <>
      <Card style={{ alignItems: 'center' }}>
        <T size="sm" color={color.textSecondary}>
          Safe to spend each day{w.budget.untilDate ? ` until ${short(w.budget.untilDate)}` : ''}
        </T>
        <T size={36} weight="bold" tabular style={{ lineHeight: 44, marginTop: space[1] }}>
          {inr(w.budget.safePerDay || w.budget.essentialPerDay)}
        </T>
        <T size="sm" color={color.textSecondary} align="center">
          {w.budget.text} You usually spend {inr(w.spendPerDay)} a day.
        </T>
      </Card>

      <T size="lg" weight="semibold">
        Spending mode
      </T>
      {w.modes.map((m) => (
        <Pressable key={m.id} onPress={() => onMode(m.id)} style={[styles.mode, active === m.id && styles.modeOn]}>
          <View style={[styles.radio, active === m.id && styles.radioOn]} />
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', gap: space[2], alignItems: 'center' }}>
              <T size="base" weight="semibold">
                {m.label}
              </T>
              {w.recommendedMode === m.id ? <Pill label="Suggested" tone="info" /> : null}
            </View>
            <T size="sm" color={color.textSecondary}>
              {m.text}
            </T>
          </View>
        </Pressable>
      ))}
      {w.mode !== 'auto' ? (
        <Button title="Let Money Weather choose" kind="ghost" onPress={() => onMode('auto')} />
      ) : null}

      <Card>
        <T size="base" weight="semibold" style={{ marginBottom: space[3] }}>
          This week's budget · {w.modes.find((m) => m.id === active)?.label}
        </T>
        {w.budget.categories.map((c) => (
          <View key={c.name} style={{ marginBottom: space[3] }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <T size="md">{c.name}</T>
              <T size="md" weight="semibold" tabular>
                {inr(c.budget)}
              </T>
            </View>
            <View style={styles.bar}>
              <View style={[styles.barFill, { width: `${(c.budget / Math.max(1, c.usual)) * 100}%` }]} />
            </View>
            <T size="xs" color={color.textMuted}>
              Usually {inr(c.usual)} a week
            </T>
          </View>
        ))}
      </Card>

      <Card padded={false}>
        <View style={{ padding: space[4], paddingBottom: space[2], flexDirection: 'row', justifyContent: 'space-between' }}>
          <T size="base" weight="semibold">
            Subscriptions
          </T>
          <Pressable onPress={() => router.push('/autopay')}>
            <T size="sm" weight="semibold" color={color.cyanInk}>
              Manage
            </T>
          </Pressable>
        </View>
        {w.subscriptions.map((s) => (
          <View key={s.id} style={styles.evRow}>
            <View style={{ flex: 1 }}>
              <T size="md" weight="medium">
                {s.name}
              </T>
              <T size="xs" color={s.suggestion ? color.warning : color.textMuted}>
                {s.status === 'paused' ? 'Paused' : `${s.usage} · next ${short(s.nextDebit)}`}
              </T>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <T size="md" weight="semibold" tabular>
                {inr(s.amount)}
              </T>
              <T size="xs" color={color.textMuted}>
                {s.frequency.toLowerCase()}
              </T>
            </View>
          </View>
        ))}
      </Card>
    </>
  );
}

const styles = StyleSheet.create({
  hz: { height: 30, paddingHorizontal: space[3], borderRadius: radius.pill, backgroundColor: color.surfaceSunken, justifyContent: 'center' },
  hzOn: { backgroundColor: color.cyanTint },
  legend: { flexDirection: 'row', alignItems: 'center', gap: space[2], marginTop: space[2] },
  swatch: { width: 14, borderRadius: 2 },
  dot: { width: 6, height: 6, borderRadius: 3, marginLeft: space[1] },
  whyRow: { flexDirection: 'row', alignItems: 'center', gap: space[1], marginTop: space[3], marginBottom: space[1] },
  action: { backgroundColor: color.surface, borderRadius: radius.lg, padding: space[4], borderWidth: 1, borderColor: color.hairline },
  effect: { flexDirection: 'row', gap: space[3], marginTop: space[3], paddingTop: space[3], borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.hairline },
  bar: { height: 6, borderRadius: 3, backgroundColor: color.surfaceSunken, marginVertical: space[2], overflow: 'hidden' },
  barFill: { height: 6, borderRadius: 3, backgroundColor: color.cyan },
  dayHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: space[4], paddingTop: space[3], paddingBottom: space[1] },
  evRow: { flexDirection: 'row', alignItems: 'center', gap: space[3], paddingHorizontal: space[4], paddingVertical: space[3] },
  evIcon: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  payBtn: { backgroundColor: color.navy, borderRadius: radius.pill, paddingHorizontal: space[3], height: 24, justifyContent: 'center' },
  mode: { flexDirection: 'row', gap: space[3], alignItems: 'flex-start', padding: space[4], borderRadius: radius.md, borderWidth: 1, borderColor: color.hairline, backgroundColor: color.surface },
  modeOn: { borderColor: color.navy, backgroundColor: color.cyanTint },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: '#B6BBC6', marginTop: 2 },
  radioOn: { borderColor: color.navy, borderWidth: 6 },
});

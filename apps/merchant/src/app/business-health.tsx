import React, { useState } from 'react';
import { Alert, Platform, Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { ArrowUpRight, ChevronRight, Info, Send, TrendingDown, TrendingUp } from 'lucide-react-native';
import { Card, Divider, FlowScreen, ForecastChart, Pill, ScoreRing, SegTabs, SimulatedNote, T, WeatherGlyph, api, color, inr, radius, space } from '@paytm-clone/ui';
import type { Tone } from '@paytm-clone/ui';
import type { BizHealth, BizWeather, Intervention } from '../lib/intel';
import { useApi } from '../lib/useApi';

type Tab = 'cash' | 'health';
const SUIT: Record<Intervention['suitability'], { label: string; tone: Tone }> = {
  good: { label: 'Best fit', tone: 'ok' },
  ok: { label: 'Has a trade-off', tone: 'warn' },
  last: { label: 'Last resort', tone: 'muted' },
};
const short = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
const DRAFTS: Record<string, string> = {
  defer: 'Namaste Sunil ji, this is Ramesh from Sharma Kirana. Can the HUL order of 8 Dec be on 7 days credit this time? Payment will be on 15 Dec. I have paid every bill on time for 8 months. Dhanyavaad.',
  collect: 'Payment links will be sent by SMS to Sunita, Vikas and Farah for the amounts they owe. Each link opens their UPI app.',
  festive: 'Order half the Christmas and New Year stock (₹11,000) now and the rest on 20 Dec, when weekend sales pick up.',
};

export default function BusinessHealth() {
  const [tab, setTab] = useState<Tab>('cash');
  const { data: w, setData } = useApi<BizWeather>('/m/intel/weather?days=14', { pollMs: 6000 });
  const { data: h } = useApi<BizHealth>('/m/intel/health');

  const act = (i: Intervention) => {
    if (i.route) return router.push(i.route as never);
    const go = async () => setData(await api.post<BizWeather>('/m/intel/action', { id: i.id }));
    const text = DRAFTS[i.id] || i.body;
    if (Platform.OS === 'web') return go();
    Alert.alert(i.title, `${text}\n\nNothing is sent until you tap Approve.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Approve', onPress: go },
    ]);
  };

  return (
    <FlowScreen title="Business Health" subtitle="Sharma Kirana Store · from your Paytm collections" onBack={() => router.back()}>
      <SegTabs
        tabs={[
          { key: 'cash', label: 'Cash flow' },
          { key: 'health', label: 'Health score' },
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === 'cash' && w ? (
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
            <T size="xs" weight="semibold" color={color.textSecondary} style={{ marginTop: space[4], marginBottom: space[1] }}>
              BANK BALANCE, NEXT 14 DAYS
            </T>
            <ForecastChart series={w.series} marker={w.shortfall ? w.shortfall.day : null} events={w.expenses.filter((e) => e.status === 'due').map((e) => ({ day: e.deferred ? e.day + 7 : e.day, direction: 'out' as const }))} />
            <View style={styles.kpis}>
              <Kpi label="In bank now" value={inr(w.bank)} />
              <Kpi label="Settling tomorrow" value={inr(w.unsettled)} />
              <Kpi label="Sales trend" value={`${w.trendPct > 0 ? '+' : ''}${Math.round(w.trendPct)}%`} Icon={w.trendPct >= 0 ? TrendingUp : TrendingDown} tint={w.trendPct >= 0 ? color.success : color.danger} />
            </View>
          </Card>

          {w.interventions.length ? (
            <>
              <T size="lg" weight="semibold">
                Fix it before it happens
              </T>
              {w.interventions.map((i) => (
                <Pressable key={i.id} onPress={() => (i.done ? null : act(i))} style={[styles.int, i.done && { opacity: 0.6 }]}>
                  <View style={{ flexDirection: 'row', gap: space[2], alignItems: 'flex-start' }}>
                    <T size="base" weight="semibold" style={{ flex: 1 }}>
                      {i.title}
                    </T>
                    {i.done ? <Pill label="Done" tone="ok" /> : <Pill label={SUIT[i.suitability].label} tone={SUIT[i.suitability].tone} />}
                  </View>
                  <T size="sm" color={color.textSecondary} style={{ marginTop: 2 }}>
                    {i.body}
                  </T>
                  <View style={styles.eff}>
                    <View style={{ flex: 1 }}>
                      <T size="xs" color={color.textMuted}>
                        Effect
                      </T>
                      <T size="sm" weight="medium">
                        {i.effect}
                      </T>
                    </View>
                    <View style={{ flex: 1 }}>
                      <T size="xs" color={color.textMuted}>
                        Cost
                      </T>
                      <T size="sm" weight="medium">
                        {i.cost}
                      </T>
                    </View>
                    {!i.done ? <ChevronRight size={18} color={color.textMuted} style={{ alignSelf: 'center' }} /> : null}
                  </View>
                </Pressable>
              ))}
            </>
          ) : null}

          <Card padded={false}>
            <T size="base" weight="semibold" style={{ padding: space[4], paddingBottom: space[2] }}>
              Money going out
            </T>
            {w.expenses.map((e, i) => (
              <View key={e.id}>
                {i ? <Divider inset={space[4]} /> : null}
                <View style={styles.row}>
                  <ArrowUpRight size={16} color={color.textSecondary} />
                  <View style={{ flex: 1 }}>
                    <T size="md" weight="medium">
                      {e.title}
                    </T>
                    <T size="xs" color={e.deferred ? color.success : color.textMuted}>
                      {e.deferred ? `Moved to ${short(new Date(new Date(e.date).getTime() + 7 * 86400000).toISOString())}` : short(e.date)}
                    </T>
                  </View>
                  <T size="md" weight="semibold" tabular>
                    {inr(e.amount)}
                  </T>
                </View>
              </View>
            ))}
          </Card>

          {w.udhaar.length ? (
            <Card padded={false}>
              <T size="base" weight="semibold" style={{ padding: space[4], paddingBottom: space[2] }}>
                Udhaar to collect
              </T>
              {w.udhaar.map((u) => (
                <View key={u.id} style={styles.row}>
                  <View style={{ flex: 1 }}>
                    <T size="md" weight="medium">
                      {u.name}
                    </T>
                    <T size="xs" color={u.days > 14 ? color.warning : color.textMuted}>
                      {u.days} days pending
                    </T>
                  </View>
                  <T size="md" weight="semibold" tabular>
                    {inr(u.amount)}
                  </T>
                  <Pressable onPress={async () => setData(await api.post<BizWeather>('/m/intel/action', { id: 'collect_one', udhaarId: u.id }))} style={styles.link}>
                    <Send size={12} color={color.navy} />
                    <T size="xs" weight="semibold" color={color.navy}>
                      Send link
                    </T>
                  </Pressable>
                </View>
              ))}
            </Card>
          ) : null}

          <Card>
            <View style={{ flexDirection: 'row', gap: space[2], alignItems: 'center', marginBottom: space[2] }}>
              <Info size={16} color={color.textSecondary} />
              <T size="sm" weight="semibold">
                How this is worked out
              </T>
            </View>
            {w.assumptions.map((a) => (
              <T key={a} size="sm" color={color.textSecondary}>
                • {a}
              </T>
            ))}
            <T size="sm" color={color.textSecondary}>
              • Busiest day {w.bestDay}, slowest {w.slowDay}
            </T>
          </Card>
        </>
      ) : null}

      {tab === 'health' && h ? (
        <>
          <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space[4] }}>
            <ScoreRing score={h.score} label="of 100" />
            <View style={{ flex: 1 }}>
              <T size="lg" weight="semibold">
                {h.band}
              </T>
              <T size="sm" color={color.textSecondary}>
                About {inr(h.monthlySales)} a month through Paytm. {h.watch.length ? `Watch: ${h.watch.join(', ').toLowerCase()}.` : 'No weak spots.'}
              </T>
            </View>
          </Card>
          <Card>
            {h.components.map((c) => (
              <View key={c.id} style={{ marginBottom: space[4] }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <T size="md" weight="medium">
                    {c.label}
                  </T>
                  <T size="md" weight="semibold" tabular>
                    {c.score}
                  </T>
                </View>
                <View style={styles.bar}>
                  <View style={[styles.fill, { width: `${c.score}%`, backgroundColor: c.score >= 70 ? color.success : c.score >= 50 ? color.warning : color.danger }]} />
                </View>
                <T size="xs" color={color.textMuted}>
                  {c.detail}
                </T>
              </View>
            ))}
          </Card>
          <T size="lg" weight="semibold">
            Alerts
          </T>
          {h.alerts.map((a) => (
            <Pressable key={a.id} onPress={() => (a.route === '/business-health' ? setTab('cash') : router.push(a.route as never))} style={[styles.alert, a.tone === 'warn' && { backgroundColor: '#FFF4DA' }]}>
              <View style={{ flex: 1 }}>
                <T size="md" weight="semibold">
                  {a.title}
                </T>
                <T size="sm" color={color.textSecondary}>
                  {a.body}
                </T>
              </View>
              <ChevronRight size={18} color={color.textMuted} />
            </Pressable>
          ))}
        </>
      ) : null}
      <SimulatedNote text="Forecasts use your Paytm collections. Cash sales and other accounts aren’t included." />
    </FlowScreen>
  );
}

function Kpi({ label, value, Icon, tint }: { label: string; value: string; Icon?: typeof TrendingUp; tint?: string }) {
  return (
    <View style={{ flex: 1 }}>
      <T size="xs" color={color.textSecondary}>
        {label}
      </T>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        {Icon ? <Icon size={14} color={tint} /> : null}
        <T size="md" weight="semibold" tabular color={tint || color.text}>
          {value}
        </T>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  kpis: { flexDirection: 'row', marginTop: space[3], paddingTop: space[3], borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.hairline },
  int: { backgroundColor: color.surface, borderRadius: radius.lg, padding: space[4], borderWidth: 1, borderColor: color.hairline },
  eff: { flexDirection: 'row', gap: space[3], marginTop: space[3], paddingTop: space[3], borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.hairline },
  row: { flexDirection: 'row', alignItems: 'center', gap: space[3], paddingHorizontal: space[4], paddingVertical: space[3] },
  link: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 28, paddingHorizontal: space[3], borderRadius: radius.pill, backgroundColor: color.cyanTint },
  bar: { height: 6, borderRadius: 3, backgroundColor: color.surfaceSunken, marginVertical: space[2], overflow: 'hidden' },
  fill: { height: 6, borderRadius: 3 },
  alert: { flexDirection: 'row', alignItems: 'center', gap: space[3], padding: space[4], borderRadius: radius.lg, backgroundColor: color.surface },
});

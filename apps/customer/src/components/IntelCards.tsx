// Home-screen entry points for Money Weather and Paytm Assist. They sit inside the existing
// home layout as ordinary Paytm cards, not as a separate AI area.
import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { AssistMark, JodMark, Pill, Sparkline, T, WEATHER, WeatherGlyph, color, inr, label, radius, shadow, space, useJodData } from '@paytm-clone/ui';
import type { JodMissionSummary } from '@paytm-clone/ui';
import type { Assist, Weather } from '../lib/intel';
import { useApi } from '../lib/useApi';

export function MoneyWeatherCard() {
  const { data: w } = useApi<Weather>('/c/intel/weather?days=30', { pollMs: 5000 });
  if (!w) return null;
  const tone = w.condition === 'storm' ? 'danger' : w.condition === 'cloudy' ? 'warn' : 'ok';
  return (
    <Pressable onPress={() => router.push('/money-weather')} style={({ pressed }) => [styles.weather, pressed && { opacity: 0.9 }]}>
      <View style={styles.row}>
        <WeatherGlyph condition={w.condition} size={40} />
        <View style={{ flex: 1 }}>
          <View style={[styles.row, { gap: space[2] }]}>
            <T size="sm" weight="semibold" color={color.textSecondary}>
              Money Weather
            </T>
            <Pill label={WEATHER[w.condition].label} tone={tone} />
          </View>
          <T size="base" weight="semibold" numberOfLines={1} style={{ marginTop: 2 }}>
            {w.headline}
          </T>
        </View>
        <Sparkline values={w.series.map((s) => s.p50)} width={72} height={30} danger={w.condition === 'storm'} />
      </View>
      <View style={styles.split}>
        <Stat label="In your banks" value={inr(w.liquid)} />
        <Stat label="Safe to spend / day" value={inr(w.budget.safePerDay || w.budget.essentialPerDay)} />
        <Stat label="Runway" value={`${w.runway.days} days`} />
      </View>
    </Pressable>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1 }}>
      <T size="xs" color={color.textSecondary}>
        {label}
      </T>
      <T size="md" weight="semibold" tabular>
        {value}
      </T>
    </View>
  );
}

export function AssistStrip() {
  const { data } = useApi<Assist>('/c/assist', { pollMs: 5000 });
  if (!data) return null;
  const open = data.tasks.filter((t) => t.status === 'needs-approval' || t.status === 'review');
  if (!open.length) return null;
  const first = open[0];
  return (
    <Pressable onPress={() => router.push('/assist')} style={({ pressed }) => [styles.assist, pressed && { opacity: 0.9 }]}>
      <AssistMark size={22} />
      <View style={{ flex: 1 }}>
        <T size="sm" weight="semibold" color={color.navy}>
          Paytm Assist · {open.length} {open.length === 1 ? 'thing needs' : 'things need'} you
        </T>
        <T size="sm" color={color.textSecondary} numberOfLines={1}>
          {first.title}
        </T>
      </View>
      <ChevronRight size={18} color={color.navy} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space[3] },
  weather: { marginHorizontal: space[4], marginTop: space[4], padding: space[4], borderRadius: radius.lg, backgroundColor: color.surface, ...shadow.card },
  split: { flexDirection: 'row', marginTop: space[4], paddingTop: space[3], borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.hairline, gap: space[2] },
  assist: { flexDirection: 'row', alignItems: 'center', gap: space[3], marginHorizontal: space[4], marginTop: space[3], paddingHorizontal: space[4], paddingVertical: space[3], borderRadius: radius.lg, backgroundColor: color.cyanTint, borderWidth: 1, borderColor: color.cyanTintStrong },
});

/** Next bills and expected income, shown in Balance & History. */
export function UpcomingStrip() {
  const { data: w } = useApi<Weather>('/c/intel/weather?days=30', { pollMs: 6000 });
  if (!w) return null;
  const next = w.events.filter((e) => e.status !== 'paid').slice(0, 6);
  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space[4], marginTop: space[6], marginBottom: space[3] }}>
        <T size="lg" weight="semibold">
          Upcoming
        </T>
        <Pressable onPress={() => router.push({ pathname: '/money-weather', params: { tab: 'calendar' } })} hitSlop={6}>
          <T size="sm" weight="semibold" color={color.cyanInk}>
            Money Weather
          </T>
        </Pressable>
      </View>
      {w.shortfall ? (
        <Pressable onPress={() => router.push('/money-weather')} style={upStyles.warn}>
          <WeatherGlyph condition={w.condition} size={28} />
          <T size="sm" weight="medium" style={{ flex: 1 }}>
            {w.shortfall.text}
          </T>
          <ChevronRight size={16} color={color.textSecondary} />
        </Pressable>
      ) : null}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: space[4], gap: space[3] }}>
        {next.map((e) => (
          <Pressable key={e.id} onPress={() => router.push({ pathname: '/money-weather', params: { tab: 'calendar' } })} style={upStyles.up}>
            <T size="xs" color={color.textSecondary}>
              {e.day === 0 ? 'Today' : new Date(e.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
            </T>
            <T size="md" weight="semibold" numberOfLines={1} style={{ marginTop: 2 }}>
              {e.title.split(' · ')[0]}
            </T>
            <T size="md" weight="bold" tabular color={e.direction === 'in' ? color.success : color.text} style={{ marginTop: space[2] }}>
              {e.direction === 'in' ? '+' : ''}
              {inr(e.amount)}
            </T>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

const upStyles = StyleSheet.create({
  up: { width: 150, padding: space[3], borderRadius: radius.lg, backgroundColor: color.surface, ...shadow.card },
  warn: { flexDirection: 'row', alignItems: 'center', gap: space[3], marginHorizontal: space[4], marginBottom: space[3], padding: space[3], borderRadius: radius.md, backgroundColor: color.dangerTint },
});

/** "See the effect first" row placed inside credit and insurance flows. */
export function SimulateLink({ product, amount, tenure, title, subtitle }: { product: string; amount?: number; tenure?: number; title?: string; subtitle?: string }) {
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/simulate', params: { product, ...(amount ? { amount: String(amount) } : {}), ...(tenure ? { tenure: String(tenure) } : {}) } })}
      style={({ pressed }) => [simStyles.row, pressed && { opacity: 0.85 }]}
    >
      <AssistMark size={22} />
      <View style={{ flex: 1 }}>
        <T size="md" weight="semibold" color={color.navy}>
          {title || 'See how this fits your money'}
        </T>
        <T size="sm" color={color.textSecondary}>
          {subtitle || 'Best, expected and worst case, credit score effect, cheaper options'}
        </T>
      </View>
      <ChevronRight size={18} color={color.navy} />
    </Pressable>
  );
}

const simStyles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space[3], padding: space[4], borderRadius: radius.lg, backgroundColor: color.cyanTint, borderWidth: 1, borderColor: color.cyanTintStrong },
});

/** Paytm Jod entry on home: the customer's own AI agent, with the latest mission live. */
export function JodHomeCard() {
  const { data } = useJodData<{ missions: JodMissionSummary[] }>('/jod/c/missions', (e) => e.type === 'mission' || e.type === 'notify');
  const active = (data?.missions || []).find((m) => !['COMPLETED', 'CANCELLED', 'REJECTED', 'EXPIRED'].includes(m.status));
  return (
    <Pressable onPress={() => router.push(active ? { pathname: '/jod/[id]', params: { id: active.id } } : '/jod')} style={({ pressed }) => [jodStyles.card, pressed && { opacity: 0.92 }]}>
      <View style={jodStyles.mark}>
        <JodMark size={22} />
      </View>
      <View style={{ flex: 1 }}>
        <T size="base" weight="semibold" color="#FFFFFF">
          My AI Agent
        </T>
        <T size="sm" color="rgba(255,255,255,0.8)" numberOfLines={1}>
          {active ? `${active.title} · ${label(active.status)}` : 'Tell it what to buy. It negotiates with nearby shops.'}
        </T>
      </View>
      <Pressable onPress={() => router.push('/jod')} style={jodStyles.ask} hitSlop={6}>
        <T size="sm" weight="semibold" color={color.navy}>
          {active ? 'Open' : 'Ask'}
        </T>
      </Pressable>
    </Pressable>
  );
}

const jodStyles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: space[3], marginHorizontal: space[4], marginTop: space[4], padding: space[4], borderRadius: radius.lg, backgroundColor: color.navy },
  mark: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  ask: { height: 32, paddingHorizontal: space[4], borderRadius: radius.pill, backgroundColor: '#FFFFFF', justifyContent: 'center' },
});

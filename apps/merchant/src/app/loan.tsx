import React, { useRef, useState } from 'react';
import { LayoutChangeEvent, PanResponder, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, Check, CircleAlert, HandCoins } from 'lucide-react-native';
import { Button, Card, Divider, Pill, ScoreRing, T, api, color, inr, radius, space } from '@paytm-clone/ui';
import type { LoanReadiness } from '../lib/intel';
import type { LoanOffer } from '@paytm-clone/ui';
import { useApi } from '../lib/useApi';

type App = { id: string; amount: number; at: string; status: string };

export default function BusinessLoan() {
  const insets = useSafeAreaInsets();
  const { data, reload } = useApi<{ offer: LoanOffer; applications: App[] }>('/m/loan');
  const offer = data?.offer;
  const [amount, setAmount] = useState(550000 / 1.1);
  const [busy, setBusy] = useState(false);
  const max = offer?.max ?? 500000;
  const min = offer?.min ?? 25000;
  const a = Math.round(Math.min(max, Math.max(min, amount)) / 5000) * 5000;
  const months = (offer?.tenureDays ?? 365) / 30.4;
  const payable = Math.round(a * (1 + ((offer?.ratePerMonth ?? 1.53) / 100) * months));
  const daily = Math.round(payable / (offer?.tenureDays ?? 365));
  const fee = Math.round(a * ((offer?.processingFee ?? 2.5) / 100) * 1.18);

  const apply = async () => {
    setBusy(true);
    try {
      await api.post('/m/loan/apply', { amount: a });
      reload();
    } finally {
      setBusy(false);
    }
  };
  const latest = data?.applications[0];
  const ready = useApi<LoanReadiness>('/m/intel/loan').data;
  const share = ready ? (daily / ready.slowDay) * 100 : 0;
  const fit = share <= 12 ? 'comfortable' : share <= 20 ? 'stretch' : 'risky';

  return (
    <View style={{ flex: 1, backgroundColor: '#F2F6FD' }}>
      <View style={[styles.hero, { paddingTop: insets.top + space[2] }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Pressable onPress={() => router.back()} hitSlop={8} style={{ padding: space[1] }}>
            <ArrowLeft size={24} color="#FFFFFF" strokeWidth={1.75} />
          </Pressable>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2], marginLeft: space[3], flex: 1 }}>
            <View style={styles.badge}>
              <HandCoins size={16} color={color.navy} />
            </View>
            <T size="md" weight="semibold" color="#FFFFFF">
              Business Loan
            </T>
          </View>
          <View style={styles.help}>
            <T size="sm" weight="medium" color="#FFFFFF">
              Get Help
            </T>
          </View>
        </View>
        <T size="sm" weight="medium" color="rgba(255,255,255,0.85)" style={{ marginTop: space[5] }}>
          Congratulations
        </T>
        <T size="xl" weight="semibold" color="#FFFFFF">
          You have a pre-qualified loan{'\n'}up to {inr(max)}
        </T>
        <T size="xs" color="rgba(255,255,255,0.7)" style={{ marginTop: space[1] }}>
          From our lending partner, based on your Paytm collections
        </T>
      </View>

      <ScrollView contentContainerStyle={{ padding: space[4], gap: space[4], paddingBottom: space[8] }} style={{ marginTop: -space[6] }}>
        <Card>
          <T size="sm" color={color.textSecondary} align="center">
            Move the slider or tap the amount you want
          </T>
          <T size="h1" weight="bold" align="center" tabular style={{ marginVertical: space[2] }}>
            {inr(a)}
          </T>
          <Slider value={(a - min) / (max - min)} onChange={(f) => setAmount(min + f * (max - min))} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: space[1] }}>
            <T size="xs" color={color.textSecondary} tabular>
              {inr(min)}
            </T>
            <T size="xs" color={color.textSecondary} tabular>
              {inr(max)}
            </T>
          </View>
          <Divider style={{ marginVertical: space[4] }} />
          <Pair k="Amount you get" v={inr(a - fee)} />
          <Pair k={`Amount you pay at ${offer?.ratePerMonth ?? 1.53}% per month`} v={inr(payable)} />
          <Pair k="Daily installment" v={inr(daily)} />
          <Pair k="Tenure" v={`${offer?.tenureDays ?? 365} days`} />
          <T size="xs" color={color.textMuted} style={{ marginTop: space[2] }}>
            Installments are deducted from your daily settlement. The lender shares a Key Fact Statement before you accept.
          </T>
        </Card>

        {ready ? (
          <Card>
            <View style={{ flexDirection: 'row', gap: space[2], alignItems: 'center' }}>
              <T size="base" weight="semibold" style={{ flex: 1 }}>
                Can your shop repay {inr(a)}?
              </T>
              <Pill label={fit === 'comfortable' ? 'Comfortable' : fit === 'stretch' ? 'A stretch' : 'Risky'} tone={fit === 'comfortable' ? 'ok' : fit === 'stretch' ? 'warn' : 'danger'} />
            </View>
            <T size="sm" color={color.textSecondary} style={{ marginTop: space[2], lineHeight: 19 }}>
              The daily installment of {inr(daily)} is {Math.round(share)}% of a slow day's collections ({inr(ready.slowDay)}). Up to about 12% is comfortable. For your shop that is about {inr(ready.comfortable)}.
            </T>
            {a > ready.comfortable ? (
              <Pressable onPress={() => setAmount(ready.comfortable)} style={{ marginTop: space[2] }}>
                <T size="sm" weight="semibold" color="#1765D8">
                  Set to {inr(ready.comfortable)}
                </T>
              </Pressable>
            ) : null}
          </Card>
        ) : null}

        {ready ? (
          <Card>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[4], marginBottom: space[3] }}>
              <ScoreRing score={ready.readiness} size={64} tint="#1765D8" />
              <View style={{ flex: 1 }}>
                <T size="base" weight="semibold">
                  Loan readiness
                </T>
                <T size="sm" color={color.textSecondary}>
                  {ready.checks.filter((c) => !c.ok).length ? `${ready.checks.filter((c) => !c.ok).length} things would make your application stronger` : 'Your application is ready'}
                </T>
              </View>
            </View>
            {ready.checks.map((c) => (
              <Pressable key={c.label} onPress={c.route ? () => router.push(c.route as never) : undefined} style={{ flexDirection: 'row', gap: space[2], paddingVertical: 6 }}>
                {c.ok ? <Check size={16} color={color.success} strokeWidth={2.5} /> : <CircleAlert size={16} color={color.warning} />}
                <T size="sm" weight="medium" style={{ flex: 1 }}>
                  {c.label}
                </T>
                <T size="xs" color={c.route ? '#1765D8' : color.textMuted} align="right" style={{ maxWidth: 170 }}>
                  {c.detail}
                </T>
              </Pressable>
            ))}
            <T size="xs" color={color.textMuted} style={{ marginTop: space[2] }}>
              {ready.disclaimer}
            </T>
          </Card>
        ) : null}

        <Card>
          <T size="base" weight="semibold" style={{ marginBottom: space[3] }}>
            Tips to increase your loan amount
          </T>
          {['Keep accepting payments on Paytm for 3 months', 'Accept payments from more customers', 'Accept 200+ payments on Paytm Soundbox every month'].map((t) => (
            <View key={t} style={{ flexDirection: 'row', gap: space[2], marginBottom: space[2] }}>
              <View style={styles.dot} />
              <T size="sm" color={color.textSecondary} style={{ flex: 1 }}>
                {t}
              </T>
            </View>
          ))}
        </Card>

        {latest ? (
          <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space[3] }}>
            <Check size={20} color={color.success} />
            <View style={{ flex: 1 }}>
              <T size="md" weight="semibold">
                Application {latest.id} · {inr(latest.amount)}
              </T>
              <T size="sm" color={color.textSecondary}>
                {latest.status}
              </T>
            </View>
          </Card>
        ) : null}
      </ScrollView>
      <View style={{ padding: space[4], paddingBottom: insets.bottom + space[3], backgroundColor: color.surface }}>
        <Button title={`Apply for ${inr(a)}`} loading={busy} onPress={apply} />
      </View>
    </View>
  );
}

function Slider({ value, onChange }: { value: number; onChange: (f: number) => void }) {
  const width = useRef(1);
  const startX = useRef(0);
  const clamp = (f: number) => Math.min(1, Math.max(0, f));
  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (e) => {
        startX.current = e.nativeEvent.locationX;
        onChange(clamp(startX.current / width.current));
      },
      onPanResponderMove: (_e, g) => onChange(clamp((startX.current + g.dx) / width.current)),
    }),
  ).current;
  return (
    <View onLayout={(e: LayoutChangeEvent) => (width.current = e.nativeEvent.layout.width)} style={styles.track} {...pan.panHandlers}>
      <View style={[styles.fill, { width: `${value * 100}%` }]} />
      <View style={[styles.thumb, { left: `${value * 100}%` }]} />
    </View>
  );
}

function Pair({ k, v }: { k: string; v: string }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: space[2] }}>
      <T size="md" color={color.textSecondary} style={{ flex: 1 }}>
        {k}
      </T>
      <T size="md" weight="semibold" tabular>
        {v}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { backgroundColor: '#1765D8', paddingHorizontal: space[4], paddingBottom: space[10] },
  badge: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  help: { borderWidth: 1, borderColor: 'rgba(255,255,255,0.5)', borderRadius: radius.pill, paddingHorizontal: space[3], height: 28, justifyContent: 'center' },
  track: { height: 28, justifyContent: 'center' },
  fill: { position: 'absolute', left: 0, height: 6, borderRadius: 3, backgroundColor: '#1765D8' },
  thumb: { position: 'absolute', width: 24, height: 24, borderRadius: 12, marginLeft: -12, backgroundColor: '#1765D8', borderWidth: 3, borderColor: '#FFFFFF' },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#1765D8', marginTop: 6 },
});

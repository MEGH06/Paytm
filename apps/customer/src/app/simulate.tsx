import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { CircleAlert, CircleCheck, Lightbulb, TriangleAlert } from 'lucide-react-native';
import { Button, Card, Divider, FlowScreen, KeyValue, Pill, PillTabs, SimulatedNote, T, api, color, inr, radius, space } from '@paytm-clone/ui';
import type { Simulation } from '../lib/intel';

type Product = 'loan' | 'card' | 'postpaid' | 'purchase' | 'insurance';
const PRODUCTS: { key: Product; label: string }[] = [
  { key: 'loan', label: 'Personal loan' },
  { key: 'card', label: 'Card balance' },
  { key: 'postpaid', label: 'Postpaid' },
  { key: 'purchase', label: 'Buy on EMI' },
  { key: 'insurance', label: 'Insurance premium' },
];
const AMOUNTS: Record<Product, number[]> = {
  loan: [25000, 50000, 100000, 200000, 300000],
  card: [5000, 10000, 17480, 20000, 40000],
  postpaid: [3000, 5000, 8000, 15000],
  purchase: [12000, 30000, 60000, 100000],
  insurance: [420, 1050, 2480, 3150],
};
const TENURES: Record<Product, number[]> = {
  loan: [6, 12, 24, 36],
  card: [1, 3, 6, 12],
  postpaid: [1],
  purchase: [3, 6, 9, 12],
  insurance: [12],
};
const NEXT: Record<Product, { label: string; route: string } | null> = {
  loan: { label: 'Continue to loan application', route: '/loan/apply' },
  card: { label: 'See credit card options', route: '/cards' },
  postpaid: { label: 'Go to Paytm Postpaid', route: '/postpaid' },
  purchase: null,
  insurance: { label: 'Back to Protection check', route: '/insurance/advisor' },
};
const VERDICT = {
  fits: { Icon: CircleCheck, tint: color.success, bg: color.successTint, label: 'Fits your cash flow' },
  stretch: { Icon: TriangleAlert, tint: '#8A5A00', bg: '#FFF4DA', label: 'A stretch' },
  risky: { Icon: CircleAlert, tint: color.danger, bg: color.dangerTint, label: 'Not advisable now' },
};
const short = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

export default function Simulate() {
  const p = useLocalSearchParams<{ product?: Product; amount?: string; tenure?: string }>();
  const [product, setProduct] = useState<Product>(p.product && PRODUCTS.some((x) => x.key === p.product) ? p.product : 'loan');
  const [amount, setAmount] = useState(Number(p.amount) || 0);
  const [tenure, setTenure] = useState(Number(p.tenure) || 0);
  const [sim, setSim] = useState<Simulation | null>(null);

  useEffect(() => {
    let live = true;
    api.post<Simulation>('/c/intel/simulate', { product, amount: amount || undefined, tenure: tenure || undefined }).then((s) => {
      if (!live) return;
      setSim(s);
      if (!amount) setAmount(s.amount);
      if (!tenure) setTenure(s.months);
    });
    return () => {
      live = false;
    };
  }, [product, amount, tenure]);

  const amounts = Array.from(new Set([...AMOUNTS[product], amount].filter(Boolean))).sort((a, b) => a - b);
  const next = NEXT[product];
  const v = sim ? VERDICT[sim.verdict] : null;
  const recurring = product === 'insurance';

  return (
    <FlowScreen
      title="Decision simulator"
      subtitle="See the effect before you commit"
      onBack={() => router.back()}
      footer={next ? <Button title={next.label} onPress={() => router.push(next.route as never)} /> : undefined}
    >
      <PillTabs
        tabs={PRODUCTS}
        value={product}
        onChange={(k) => {
          setProduct(k);
          setAmount(0);
          setTenure(0);
        }}
      />

      <Card>
        <T size="sm" weight="semibold" color={color.textSecondary}>
          {recurring ? 'Monthly premium' : product === 'card' ? 'Balance you carry' : 'Amount'}
        </T>
        <View style={styles.chips}>
          {amounts.map((a) => (
            <Pressable key={a} onPress={() => setAmount(a)} style={[styles.chip, a === amount && styles.chipOn]}>
              <T size="md" weight={a === amount ? 'semibold' : 'medium'} color={a === amount ? color.navy : color.text} tabular>
                {inr(a)}
              </T>
            </Pressable>
          ))}
        </View>
        {TENURES[product].length > 1 ? (
          <>
            <T size="sm" weight="semibold" color={color.textSecondary} style={{ marginTop: space[4] }}>
              Repay over
            </T>
            <View style={styles.chips}>
              {TENURES[product].map((t) => (
                <Pressable key={t} onPress={() => setTenure(t)} style={[styles.chip, t === tenure && styles.chipOn]}>
                  <T size="md" weight={t === tenure ? 'semibold' : 'medium'} color={t === tenure ? color.navy : color.text}>
                    {t} {t === 1 ? 'month' : 'months'}
                  </T>
                </Pressable>
              ))}
            </View>
          </>
        ) : null}
      </Card>

      {sim && v ? (
        <>
          <Card style={{ alignItems: 'center' }}>
            <T size="sm" color={color.textSecondary}>
              {recurring ? 'You pay each month' : product === 'postpaid' ? 'You repay next month' : 'Monthly EMI'}
            </T>
            <T size={36} weight="bold" tabular style={{ lineHeight: 44 }}>
              {inr(sim.emi)}
            </T>
            {!recurring ? (
              <View style={styles.triple}>
                <Mini label="Interest" value={inr(sim.totalInterest)} />
                <Mini label="Fees" value={inr(sim.fee)} />
                <Mini label="True yearly cost" value={`${sim.apr}%`} />
              </View>
            ) : null}
          </Card>

          <View style={[styles.verdict, { backgroundColor: v.bg }]}>
            <v.Icon size={22} color={v.tint} strokeWidth={2} />
            <View style={{ flex: 1 }}>
              <T size="base" weight="semibold" color={v.tint}>
                {v.label}
              </T>
              <T size="sm" style={{ marginTop: 2 }}>
                {sim.verdictText}
              </T>
            </View>
          </View>
          {sim.insight ? (
            <Card style={{ flexDirection: 'row', gap: space[3] }}>
              <Lightbulb size={20} color={color.gold} strokeWidth={1.75} />
              <T size="md" style={{ flex: 1 }}>
                {sim.insight}
              </T>
            </Card>
          ) : null}

          <Card padded={false}>
            <T size="base" weight="semibold" style={{ padding: space[4], paddingBottom: space[2] }}>
              Your lowest balance in 90 days
            </T>
            {sim.scenarios.map((s, i) => (
              <View key={s.id}>
                {i ? <Divider inset={space[4]} /> : null}
                <View style={styles.scen}>
                  <View style={{ flex: 1 }}>
                    <T size="md" weight="medium">
                      {s.label}
                    </T>
                    <T size="xs" color={color.textMuted}>
                      {s.note}
                    </T>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <T size="md" weight="semibold" tabular color={s.ok ? color.text : color.danger}>
                      {s.minBalance < 0 ? '−' : ''}
                      {inr(Math.abs(s.minBalance))}
                    </T>
                    <T size="xs" color={s.ok ? color.success : color.danger}>
                      {s.ok ? 'Stays above zero' : `Short from ${short(s.firstShort as string)}`}
                    </T>
                  </View>
                </View>
              </View>
            ))}
            <T size="xs" color={color.textMuted} style={{ padding: space[4], paddingTop: space[1] }}>
              Without this, your expected low is {sim.baseMin < 0 ? '−' : ''}
              {inr(Math.abs(sim.baseMin))}.
            </T>
          </Card>

          {sim.tenures.length > 1 ? (
            <Card>
              <T size="base" weight="semibold" style={{ marginBottom: space[3] }}>
                Shorter or longer
              </T>
              <View style={styles.thead}>
                <T size="xs" color={color.textMuted} style={{ flex: 1 }}>
                  Tenure
                </T>
                <T size="xs" color={color.textMuted} style={{ flex: 1 }} align="right">
                  EMI
                </T>
                <T size="xs" color={color.textMuted} style={{ flex: 1 }} align="right">
                  Total interest
                </T>
              </View>
              {sim.tenures.map((t) => (
                <Pressable key={t.months} onPress={() => setTenure(t.months)} style={[styles.trow, t.months === sim.months && { backgroundColor: color.cyanTint }]}>
                  <T size="md" weight={t.months === sim.months ? 'semibold' : 'regular'} style={{ flex: 1 }}>
                    {t.months} months
                  </T>
                  <T size="md" tabular style={{ flex: 1 }} align="right">
                    {inr(t.emi)}
                  </T>
                  <T size="md" tabular style={{ flex: 1 }} align="right">
                    {inr(t.interest)}
                  </T>
                </Pressable>
              ))}
            </Card>
          ) : null}

          {sim.creditScore.factors.length ? (
            <Card>
              <T size="base" weight="semibold">
                Credit score what-if
              </T>
              <View style={styles.triple}>
                <Mini label="Today" value={String(sim.creditScore.now)} />
                <Mini label="In 3 months" value={String(sim.creditScore.after3m)} />
                <Mini label="After a year on time" value={String(sim.creditScore.after12m)} />
              </View>
              <View style={{ gap: space[2], marginTop: space[3] }}>
                {sim.creditScore.factors.map((f) => (
                  <View key={f.label} style={{ flexDirection: 'row', gap: space[3] }}>
                    <T size="md" weight="semibold" tabular color={f.effect >= 0 ? color.success : color.danger} style={{ width: 40 }}>
                      {f.effect > 0 ? '+' : ''}
                      {f.effect}
                    </T>
                    <View style={{ flex: 1 }}>
                      <T size="md">{f.label}</T>
                      <T size="xs" color={color.textMuted}>
                        {f.detail}
                      </T>
                    </View>
                  </View>
                ))}
              </View>
            </Card>
          ) : null}

          {sim.alternatives.length ? (
            <Card padded={false}>
              <T size="base" weight="semibold" style={{ padding: space[4], paddingBottom: space[1] }}>
                Alternatives worth comparing
              </T>
              {sim.alternatives.map((a) => (
                <Pressable key={a.title} onPress={a.route ? () => router.push(a.route as never) : undefined} style={styles.alt}>
                  <T size="md" weight="medium">
                    {a.title}
                  </T>
                  <T size="sm" color={color.textSecondary}>
                    {a.detail}
                  </T>
                </Pressable>
              ))}
            </Card>
          ) : null}

          {!recurring ? (
            <Card>
              <KeyValue k="You receive" v={inr(sim.amount - sim.fee)} />
              <KeyValue k="Total you repay" v={inr(sim.totalPayable)} strong />
              <View style={{ flexDirection: 'row', gap: space[2], marginTop: space[1] }}>
                <Pill label={`EMIs take ${Math.round(sim.emiShare)}% of usual income`} tone={sim.emiShare > 40 ? 'danger' : sim.emiShare > 25 ? 'warn' : 'ok'} />
              </View>
            </Card>
          ) : null}
          <SimulatedNote text={sim.disclaimer} />
        </>
      ) : null}
    </FlowScreen>
  );
}

function Mini({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <T size="base" weight="semibold" tabular>
        {value}
      </T>
      <T size="xs" color={color.textSecondary} align="center">
        {label}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2], marginTop: space[2] },
  chip: { height: 36, paddingHorizontal: space[3], borderRadius: radius.pill, borderWidth: 1, borderColor: color.hairline, justifyContent: 'center' },
  chipOn: { borderColor: color.navy, backgroundColor: color.cyanTint },
  triple: { flexDirection: 'row', marginTop: space[4], alignSelf: 'stretch' },
  verdict: { flexDirection: 'row', gap: space[3], padding: space[4], borderRadius: radius.lg, alignItems: 'flex-start' },
  scen: { flexDirection: 'row', alignItems: 'center', gap: space[3], paddingHorizontal: space[4], paddingVertical: space[3] },
  thead: { flexDirection: 'row', paddingHorizontal: space[2], marginBottom: space[1] },
  trow: { flexDirection: 'row', paddingHorizontal: space[2], paddingVertical: space[2], borderRadius: radius.sm },
  alt: { paddingHorizontal: space[4], paddingVertical: space[3], borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.hairline },
});

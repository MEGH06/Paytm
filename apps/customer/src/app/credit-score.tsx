import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';
import { CircleCheck, TriangleAlert } from 'lucide-react-native';
import { Card, Divider, T, TopBar, color, dateLabel, space } from '@paytm-clone/ui';
import { useApi } from '../lib/useApi';
import { SimulateLink } from '../components/IntelCards';

type Score = { score: number; bureau: string; updatedAt: string; factors: { name: string; value: string; impact: string; good: boolean }[] };

const MIN = 300;
const MAX = 900;

function band(s: number) {
  if (s >= 750) return { label: 'Excellent', tint: color.success };
  if (s >= 700) return { label: 'Good', tint: '#5AAE3C' };
  if (s >= 650) return { label: 'Fair', tint: color.warning };
  return { label: 'Needs work', tint: color.danger };
}

/** Semicircle gauge; the one coloured moment on this screen. */
function Gauge({ score }: { score: number }) {
  const r = 110;
  const cx = 130;
  const cy = 130;
  const f = (score - MIN) / (MAX - MIN);
  const a = Math.PI * (1 - f);
  const x = cx + r * Math.cos(a);
  const y = cy - r * Math.sin(a);
  const arc = (t: number) => `M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r * Math.cos(Math.PI * (1 - t))} ${cy - r * Math.sin(Math.PI * (1 - t))}`;
  return (
    <Svg width={260} height={150}>
      <Path d={arc(1)} stroke="#E7EAF0" strokeWidth={16} strokeLinecap="round" fill="none" />
      <Path d={arc(f)} stroke={band(score).tint} strokeWidth={16} strokeLinecap="round" fill="none" />
      <Circle cx={x} cy={y} r={11} fill="#FFFFFF" stroke={band(score).tint} strokeWidth={4} />
    </Svg>
  );
}

export default function CreditScore() {
  const insets = useSafeAreaInsets();
  const { data } = useApi<Score>('/c/credit-score');
  const b = data ? band(data.score) : null;
  return (
    <View style={{ flex: 1, backgroundColor: color.bg, paddingTop: insets.top }}>
      <TopBar title="Free Credit Score" onBack={() => router.back()} />
      <ScrollView contentContainerStyle={{ padding: space[4], gap: space[4], paddingBottom: insets.bottom + space[8] }}>
        <Card style={{ alignItems: 'center' }}>
          {data ? <Gauge score={data.score} /> : <View style={{ height: 150 }} />}
          <View style={{ marginTop: -70, alignItems: 'center' }}>
            <T size={40} weight="bold" tabular style={{ lineHeight: 48 }}>
              {data?.score ?? '—'}
            </T>
            <T size="md" weight="semibold" color={b?.tint}>
              {b?.label}
            </T>
          </View>
          <View style={styles.scale}>
            <T size="xs" color={color.textMuted} tabular>
              {MIN}
            </T>
            <T size="xs" color={color.textMuted} tabular>
              {MAX}
            </T>
          </View>
          <T size="xs" color={color.textSecondary} style={{ marginTop: space[3] }}>
            {data ? `Updated ${dateLabel(data.updatedAt)} · ${data.bureau}` : ''}
          </T>
        </Card>
        <SimulateLink product="loan" amount={100000} tenure={24} title="What would a new loan do to your score?" subtitle="See the short dip, the long-term effect and the cost of one missed EMI" />
        <Card padded={false}>
          <T size="base" weight="semibold" style={{ padding: space[4] }}>
            What affects your score
          </T>
          {(data?.factors || []).map((f, i, arr) => (
            <View key={f.name}>
              <View style={styles.row}>
                {f.good ? <CircleCheck size={20} color={color.success} /> : <TriangleAlert size={20} color={color.warning} />}
                <View style={{ flex: 1, marginLeft: space[3] }}>
                  <T size="base" weight="medium">
                    {f.name}
                  </T>
                  <T size="sm" color={color.textSecondary}>
                    {f.impact} impact
                  </T>
                </View>
                <T size="md" weight="semibold" tabular>
                  {f.value}
                </T>
              </View>
              {i < arr.length - 1 ? <Divider inset={48} /> : null}
            </View>
          ))}
        </Card>
        <T size="xs" color={color.textMuted} align="center">
          Checking your score here does not affect it.
        </T>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  scale: { flexDirection: 'row', justifyContent: 'space-between', width: 240, marginTop: space[2] },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space[4], paddingVertical: space[3] },
});

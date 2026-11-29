import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BedDouble, ChevronRight, Hospital, ReceiptText, ShieldCheck } from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import { AssistMark, Button, T, TopBar, color, inr, radius, shadow, space } from '@paytm-clone/ui';
import type { InsurancePlan } from '@paytm-clone/ui';
import { useApi } from '../../lib/useApi';
import { encodeParty } from '../../lib/pay';
import type { Afford } from '../../lib/intel';

const COVERS = [300000, 500000, 1000000, 2000000];
const ICONS: LucideIcon[] = [ReceiptText, Hospital, BedDouble];
const lakh = (n: number) => `₹${n / 100000} Lakh`;

export default function Plan() {
  const { members = 'self', age = '18-35' } = useLocalSearchParams<{ members: string; age: string }>();
  const insets = useSafeAreaInsets();
  const { data } = useApi<{ plans: InsurancePlan[] }>(`/c/insurance/plans?members=${members}&age=${age}`);
  const [cover, setCover] = useState(500000);
  const [idx, setIdx] = useState(0);
  const plan = data?.plans[idx];
  const monthly = plan ? Math.round(plan.monthly * (0.55 + (0.45 * cover) / 500000)) : 0;
  const afford = useApi<Afford>(monthly ? `/c/intel/afford?monthly=${monthly}` : null);

  return (
    <View style={{ flex: 1, backgroundColor: color.surface, paddingTop: insets.top }}>
      <TopBar onBack={() => router.back()} title="Health plans" subtitle={`${members.split(',').length} member${members.includes(',') ? 's' : ''} · ${age} years`} />
      <ScrollView contentContainerStyle={{ paddingBottom: space[8] }}>
        {plan ? (
          <View style={styles.benefitsCard}>
            <T size="lg" weight="semibold" color="#9C2C6B">
              Top Benefits
            </T>
            {plan.benefits.map((b, i) => {
              const Icon = ICONS[i % ICONS.length];
              return (
                <View key={b.title} style={styles.benefitRow}>
                  <Icon size={30} color={color.text} strokeWidth={1.4} />
                  <View style={{ flex: 1 }}>
                    <T size="md" weight="semibold">
                      {b.title}
                    </T>
                    <T size="sm" color={color.textSecondary}>
                      {b.detail}
                    </T>
                  </View>
                </View>
              );
            })}
            <T size="md" weight="semibold" color={color.cyanInk} style={{ marginTop: space[2] }}>
              View all details
            </T>
          </View>
        ) : null}

        <T size="lg" weight="semibold" style={styles.h}>
          Select cover amount
        </T>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space[2], paddingHorizontal: space[4] }}>
          {COVERS.map((c) => (
            <Pressable key={c} onPress={() => setCover(c)} style={[styles.cover, c === cover && styles.coverOn]}>
              <T size="base" weight={c === cover ? 'semibold' : 'regular'}>
                {lakh(c)}
              </T>
            </Pressable>
          ))}
        </ScrollView>

        <T size="lg" weight="semibold" style={styles.h}>
          Your insurer
        </T>
        {(data?.plans || []).map((p, i) => (
          <Pressable key={p.id} onPress={() => setIdx(i)} style={[styles.insurer, i === idx && styles.insurerOn]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <View>
                <T size="lg" weight="semibold" tabular>
                  {inr(i === idx ? monthly : Math.round(p.monthly * (0.55 + (0.45 * cover) / 500000)))} monthly
                </T>
                <T size="sm" color={color.textSecondary} style={{ marginTop: space[2] }}>
                  Cashless Hospitals
                </T>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <T size="lg" weight="semibold" tabular>
                    {p.cashlessHospitals.toLocaleString('en-IN')}
                  </T>
                  <ChevronRight size={16} color={color.text} />
                </View>
              </View>
              <View style={{ alignItems: 'flex-end', maxWidth: 140 }}>
                <T size="sm" weight="semibold" color="#B3262E" align="right">
                  {p.insurer}
                </T>
                <T size="xs" color={color.textSecondary} align="right">
                  {p.name}
                </T>
              </View>
            </View>
            <View style={styles.settle}>
              <T size="sm" weight="medium" tabular>
                {p.claimSettlement}% claim settlement
              </T>
            </View>
          </Pressable>
        ))}

        <Pressable style={styles.compare} onPress={() => router.push('/insurance/compare')}>
          <ShieldCheck size={28} color={color.cyanInk} strokeWidth={1.5} />
          <T size="base" weight="medium" style={{ flex: 1 }}>
            Compare your plan against other plans
          </T>
          <View style={styles.compareGo}>
            <ChevronRight size={18} color="#FFFFFF" />
          </View>
        </Pressable>

        {afford.data ? (
          <View style={[styles.before, { backgroundColor: afford.data.verdict === 'comfortable' ? color.successTint : '#FFF4DA' }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}>
              <AssistMark size={18} />
              <T size="base" weight="semibold">
                Before you buy
              </T>
            </View>
            <T size="sm" style={{ marginTop: space[2], lineHeight: 19 }}>
              {afford.data.text}
            </T>
            <View style={{ flexDirection: 'row', gap: space[4], marginTop: space[3] }}>
              <Pressable onPress={() => router.push({ pathname: '/simulate', params: { product: 'insurance', amount: String(monthly) } })}>
                <T size="sm" weight="semibold" color={color.cyanInk}>
                  Simulate the premium
                </T>
              </Pressable>
              <Pressable onPress={() => router.push('/insurance/covered')}>
                <T size="sm" weight="semibold" color={color.cyanInk}>
                  What you're already covered for
                </T>
              </Pressable>
            </View>
          </View>
        ) : null}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + space[3] }]}>
        <View style={{ flex: 1 }}>
          <T size="sm" color={color.textSecondary}>
            Premium (Inc. of GST)
          </T>
          <T size="xl" weight="semibold" tabular>
            {inr(monthly)}/month
          </T>
        </View>
        <Button
          title="Proceed"
          style={{ flex: 1 }}
          disabled={!plan}
          onPress={() =>
            plan &&
            router.push({
              pathname: '/amount',
              params: {
                to: encodeParty({ id: `ins_${plan.id}`, name: plan.insurer, kind: 'insurer' }),
                amount: String(monthly),
                lock: '1',
                method: 'insurance',
                category: 'Insurance',
                title: `${plan.name} · ${lakh(cover)} cover`,
                planId: plan.id,
                members,
              },
            })
          }
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  benefitsCard: { marginHorizontal: space[4], marginTop: space[2], padding: space[5], borderRadius: radius.xl, backgroundColor: '#F2F7FC', gap: space[4] },
  benefitRow: { flexDirection: 'row', alignItems: 'center', gap: space[4] },
  h: { paddingHorizontal: space[4], marginTop: space[6], marginBottom: space[3] },
  cover: { height: 48, paddingHorizontal: space[5], borderRadius: radius.pill, borderWidth: 1, borderColor: color.hairline, justifyContent: 'center' },
  coverOn: { borderColor: '#8E3FB8', borderWidth: 2 },
  insurer: { marginHorizontal: space[4], marginBottom: space[3], borderRadius: radius.lg, borderWidth: 1, borderColor: color.hairline, padding: space[4], paddingBottom: 0, overflow: 'hidden' },
  insurerOn: { borderColor: '#8E3FB8', borderWidth: 2 },
  settle: { marginTop: space[3], marginHorizontal: -space[4], backgroundColor: color.successTint, alignItems: 'center', paddingVertical: space[2] },
  compare: { flexDirection: 'row', alignItems: 'center', gap: space[3], marginHorizontal: space[4], marginTop: space[3], padding: space[4], borderRadius: radius.lg, backgroundColor: color.surface, ...shadow.card },
  before: { marginHorizontal: space[4], marginTop: space[3], padding: space[4], borderRadius: radius.lg },
  compareGo: { width: 32, height: 32, borderRadius: 16, backgroundColor: color.cyan, alignItems: 'center', justifyContent: 'center' },
  footer: { flexDirection: 'row', alignItems: 'center', gap: space[4], paddingHorizontal: space[4], paddingTop: space[3], backgroundColor: '#F2F7FC' },
});

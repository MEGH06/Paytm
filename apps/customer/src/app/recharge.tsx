import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Contact, Smartphone } from 'lucide-react-native';
import { Avatar, Chip, T, TopBar, color, inr, radius, shadow, space } from '@paytm-clone/ui';
import type { CustomerHome, RechargePlan } from '@paytm-clone/ui';
import { useApi } from '../lib/useApi';
import { encodeParty } from '../lib/pay';

const TABS = ['Popular', 'Unlimited', 'Data'] as const;

export default function Recharge() {
  const insets = useSafeAreaInsets();
  const home = useApi<CustomerHome>('/c/home');
  const plans = useApi<{ operator: string; circle: string; plans: RechargePlan[] }>('/c/recharge/plans');
  const params = useLocalSearchParams<{ number?: string }>();
  const [num, setNum] = useState((params.number || '').replace(/\D/g, '').slice(-10));
  const [tab, setTab] = useState<(typeof TABS)[number]>('Popular');
  const mine = (home.data?.user.phone || '').replace(/\D/g, '').slice(-10);
  const number = num || mine;
  const valid = /^\d{10}$/.test(number);

  const choose = (p: RechargePlan) =>
    router.push({
      pathname: '/amount',
      params: {
        to: encodeParty({ id: 'b_jio', name: plans.data?.operator || 'Jio Prepaid', kind: 'biller' }),
        amount: String(p.price),
        lock: '1',
        method: 'recharge',
        category: 'Recharge',
        title: `Recharge ${number.slice(0, 5)} ${number.slice(5)}`,
        note: `${p.validity} · ${p.data}`,
      },
    });

  return (
    <View style={{ flex: 1, backgroundColor: color.bg, paddingTop: insets.top }}>
      <TopBar title="Mobile Recharge" onBack={() => router.back()} />
      <View style={{ paddingHorizontal: space[4] }}>
        <View style={styles.input}>
          <TextInput value={num} onChangeText={(t) => setNum(t.replace(/\D/g, '').slice(0, 10))} placeholder={mine ? `${mine.slice(0, 5)} ${mine.slice(5)} (My number)` : 'Enter Mobile Number'} placeholderTextColor={color.textSecondary} keyboardType="number-pad" style={styles.inputText} />
          <Contact size={22} color={color.navy} strokeWidth={1.6} />
        </View>
        {valid && plans.data ? (
          <View style={styles.operator}>
            <Avatar name="Jio" size={40} Icon={Smartphone} />
            <View style={{ flex: 1 }}>
              <T size="base" weight="semibold">
                {number.slice(0, 5)} {number.slice(5)}
              </T>
              <T size="sm" color={color.textSecondary}>
                {plans.data.operator} · {plans.data.circle}
              </T>
            </View>
            <T size="sm" weight="semibold" color={color.cyanInk}>
              Change
            </T>
          </View>
        ) : null}
        <View style={{ flexDirection: 'row', gap: space[2], marginTop: space[4] }}>
          {TABS.map((t) => (
            <Chip key={t} label={t} active={t === tab} onPress={() => setTab(t)} />
          ))}
        </View>
      </View>
      <ScrollView contentContainerStyle={{ padding: space[4], gap: space[3], paddingBottom: insets.bottom + space[8] }}>
        {(plans.data?.plans || [])
          .filter((p) => p.tag === tab)
          .map((p) => (
            <Pressable key={p.id} onPress={() => valid && choose(p)} style={({ pressed }) => [styles.plan, pressed && { opacity: 0.85 }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <T size="xl" weight="bold" tabular>
                  {inr(p.price)}
                </T>
                <View style={styles.buy}>
                  <T size="md" weight="semibold" color={color.navy}>
                    Buy
                  </T>
                </View>
              </View>
              <View style={{ flexDirection: 'row', marginTop: space[3] }}>
                <Spec k="Validity" v={p.validity} />
                <Spec k="Data" v={p.data} />
                <Spec k="Calls" v={p.calls} />
              </View>
            </Pressable>
          ))}
      </ScrollView>
    </View>
  );
}

function Spec({ k, v }: { k: string; v: string }) {
  return (
    <View style={{ flex: 1 }}>
      <T size="xs" color={color.textSecondary}>
        {k}
      </T>
      <T size="md" weight="semibold">
        {v}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  input: { flexDirection: 'row', alignItems: 'center', height: 52, borderRadius: radius.md, borderWidth: 1, borderColor: '#C9CDD6', backgroundColor: color.surface, paddingHorizontal: space[4] },
  inputText: { flex: 1, fontFamily: 'Inter_500Medium', fontSize: 16, color: color.text },
  operator: { flexDirection: 'row', alignItems: 'center', gap: space[3], marginTop: space[3], padding: space[3], backgroundColor: color.surface, borderRadius: radius.md },
  plan: { backgroundColor: color.surface, borderRadius: radius.lg, padding: space[4], ...shadow.card },
  buy: { height: 32, paddingHorizontal: space[4], borderRadius: radius.pill, backgroundColor: color.cyanTint, justifyContent: 'center' },
});

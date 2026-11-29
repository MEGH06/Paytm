import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Flame, HeartPulse, ShieldPlus, Store } from 'lucide-react-native';
import { Button, Card, FlowScreen, KeyValue, Pill, ResultCard, SimulatedNote, T, color, inr, radius, space } from '@paytm-clone/ui';
import type { Tone } from '@paytm-clone/ui';
import type { ShopInsurance } from '../lib/intel';
import { useApi } from '../lib/useApi';

const ICON = { shop: Flame, health: HeartPulse, pmsby: ShieldPlus };
const SEV: Record<string, { label: string; tone: Tone }> = { high: { label: 'Important', tone: 'danger' }, medium: { label: 'Worth doing', tone: 'warn' }, low: { label: 'Optional', tone: 'muted' } };

export default function ShopInsuranceScreen() {
  const { data } = useApi<ShopInsurance>('/m/intel/insurance');
  const [pick, setPick] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const chosen = data?.gaps.find((g) => g.id === pick);

  if (done && chosen)
    return (
      <FlowScreen title="Shop insurance" onBack={() => router.back()}>
        <ResultCard
          title="Quote saved"
          body={`${chosen.title} for ${inr(chosen.premium)} a ${chosen.per}. We’ll send it to your registered number; pay from your settlement balance once you confirm the details.`}
          action="Done"
          onAction={() => router.back()}
        />
      </FlowScreen>
    );

  return (
    <FlowScreen
      title="Shop insurance"
      subtitle="Protect your stock, yourself and your staff"
      onBack={() => router.back()}
      footer={chosen ? <Button title={`Get quote · ${inr(chosen.premium)} a ${chosen.per}`} onPress={() => setDone(true)} /> : undefined}
    >
      {data ? (
        <>
          <Card style={{ flexDirection: 'row', gap: space[3], alignItems: 'center' }}>
            <Store size={28} color={color.navy} strokeWidth={1.5} />
            <View style={{ flex: 1 }}>
              <T size="base" weight="semibold">
                About {inr(data.stockValue + data.fixtures)} at risk
              </T>
              <T size="sm" color={color.textSecondary}>
                {data.stockEstimate}
              </T>
            </View>
          </Card>
          <Card>
            <KeyValue k="Stock on shelves" v={inr(data.stockValue)} />
            <KeyValue k="Fridge, racks and fixtures" v={inr(data.fixtures)} />
            <KeyValue k="Insured today" v="₹0" strong />
          </Card>
          {data.gaps.map((g) => {
            const Icon = ICON[g.id as keyof typeof ICON] || ShieldPlus;
            return (
              <Pressable key={g.id} onPress={() => setPick(g.id)} style={[styles.gap, pick === g.id && styles.gapOn]}>
                <View style={{ flexDirection: 'row', gap: space[3], alignItems: 'flex-start' }}>
                  <Icon size={22} color={color.navy} strokeWidth={1.6} />
                  <View style={{ flex: 1 }}>
                    <T size="base" weight="semibold">
                      {g.title}
                    </T>
                    <T size="xs" color={color.textSecondary}>
                      {g.cover}
                    </T>
                  </View>
                  <Pill label={SEV[g.severity].label} tone={SEV[g.severity].tone} />
                </View>
                <T size="sm" color={color.textSecondary} style={{ marginTop: space[2], lineHeight: 19 }}>
                  {g.why}
                </T>
                <T size="md" weight="semibold" tabular style={{ marginTop: space[2] }}>
                  {inr(g.premium)} a {g.per}
                </T>
              </Pressable>
            );
          })}
          <Card style={{ backgroundColor: color.successTint }}>
            <T size="sm" style={{ lineHeight: 19 }}>
              {data.affordability}
            </T>
          </Card>
          <SimulatedNote text="Premiums are indicative. The insurer confirms cover and price." />
        </>
      ) : null}
    </FlowScreen>
  );
}

const styles = StyleSheet.create({
  gap: { backgroundColor: color.surface, borderRadius: radius.lg, padding: space[4], borderWidth: 1, borderColor: color.hairline },
  gapOn: { borderColor: color.navy, borderWidth: 2 },
});

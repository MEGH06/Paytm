import React, { useState } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Card, T, TopBar, api, color, inr, radius, space } from '@paytm-clone/ui';

const PERIODS = [
  { label: 'Today', days: 1 },
  { label: 'Last 7 days', days: 7 },
  { label: 'Last 30 days', days: 30 },
];

export default function MerchantStatement() {
  const insets = useSafeAreaInsets();
  const [days, setDays] = useState(7);
  const [busy, setBusy] = useState(false);
  const [summary, setSummary] = useState<string | null>(null);

  const make = async () => {
    setBusy(true);
    try {
      const r = await api.get<{ count: number; total: number; csv: string }>(`/m/statement?days=${days}`);
      setSummary(`${r.count} payments · ${inr(r.total)}`);
      await Share.share({ title: 'Payments statement', message: r.csv }).catch(() => {});
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: color.bg, paddingTop: insets.top }}>
      <TopBar title="Download statement" subtitle="Payments and settlements" onBack={() => router.back()} />
      <ScrollView contentContainerStyle={{ padding: space[4], gap: space[4] }}>
        <Card>
          <T size="base" weight="semibold" style={{ marginBottom: space[3] }}>
            Select period
          </T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[2] }}>
            {PERIODS.map((p) => (
              <Pressable key={p.days} onPress={() => setDays(p.days)} style={[styles.chip, p.days === days && styles.chipOn]}>
                <T size="md" weight={p.days === days ? 'semibold' : 'regular'}>
                  {p.label}
                </T>
              </Pressable>
            ))}
          </View>
        </Card>
        {summary ? (
          <T size="sm" color={color.success} align="center">
            Statement ready · {summary}
          </T>
        ) : null}
        <T size="xs" color={color.textMuted} align="center">
          Shared as a CSV file
        </T>
      </ScrollView>
      <View style={{ padding: space[4], paddingBottom: insets.bottom + space[3] }}>
        <Button title="Download" loading={busy} onPress={make} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: { height: 40, paddingHorizontal: space[4], borderRadius: radius.pill, borderWidth: 1, borderColor: color.hairline, justifyContent: 'center' },
  chipOn: { borderColor: color.navy, backgroundColor: color.cyanTint },
});

import React, { useState } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FileSpreadsheet, FileText } from 'lucide-react-native';
import { Button, Card, T, TopBar, api, color, radius, space } from '@paytm-clone/ui';

const PERIODS = [
  { label: 'Last 7 days', days: 7 },
  { label: 'Last 30 days', days: 30 },
  { label: 'Last 3 months', days: 90 },
  { label: 'Last 6 months', days: 180 },
];

export default function Statement() {
  const insets = useSafeAreaInsets();
  const [days, setDays] = useState(30);
  const [format, setFormat] = useState<'Excel' | 'PDF'>('Excel');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);

  const make = async () => {
    setBusy(true);
    try {
      const r = await api.get<{ count: number; csv: string }>(`/c/statement?days=${days}`);
      setDone(`${r.count} payments`);
      await Share.share({ title: 'UPI statement', message: r.csv }).catch(() => {});
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: color.bg, paddingTop: insets.top }}>
      <TopBar title="Download Statement" subtitle="UPI payments from all linked accounts" onBack={() => router.back()} />
      <ScrollView contentContainerStyle={{ padding: space[4], gap: space[4] }}>
        <Card>
          <T size="base" weight="semibold" style={{ marginBottom: space[3] }}>
            Select period
          </T>
          <View style={styles.wrap}>
            {PERIODS.map((p) => (
              <Pressable key={p.days} onPress={() => setDays(p.days)} style={[styles.chip, p.days === days && styles.chipOn]}>
                <T size="md" weight={p.days === days ? 'semibold' : 'regular'}>
                  {p.label}
                </T>
              </Pressable>
            ))}
          </View>
          <T size="base" weight="semibold" style={{ marginTop: space[5], marginBottom: space[3] }}>
            Format
          </T>
          <View style={{ flexDirection: 'row', gap: space[3] }}>
            {(['Excel', 'PDF'] as const).map((f) => (
              <Pressable key={f} onPress={() => setFormat(f)} style={[styles.format, f === format && styles.chipOn]}>
                {f === 'Excel' ? <FileSpreadsheet size={22} color={color.success} /> : <FileText size={22} color={color.danger} />}
                <T size="md" weight="medium">
                  {f}
                </T>
              </Pressable>
            ))}
          </View>
        </Card>
        {done ? (
          <T size="sm" color={color.success} align="center">
            Statement ready · {done}
          </T>
        ) : null}
        <T size="xs" color={color.textMuted} align="center">
          Your statement is shared as a CSV file you can open in any spreadsheet.
        </T>
      </ScrollView>
      <View style={{ padding: space[4], paddingBottom: insets.bottom + space[3] }}>
        <Button title="Download" loading={busy} onPress={make} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2] },
  chip: { height: 40, paddingHorizontal: space[4], borderRadius: radius.pill, borderWidth: 1, borderColor: color.hairline, justifyContent: 'center' },
  chipOn: { borderColor: color.navy, backgroundColor: color.cyanTint },
  format: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space[2], height: 52, paddingHorizontal: space[4], borderRadius: radius.md, borderWidth: 1, borderColor: color.hairline },
});

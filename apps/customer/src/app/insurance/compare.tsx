import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Check } from 'lucide-react-native';
import { Button, Card, FlowScreen, T, color, inr, radius, space } from '@paytm-clone/ui';

const PLANS = [
  { id: 'a', name: 'Plan A · Activ One Max', price: 8499, cover: '₹5 Lakh', hospitals: '11,229', room: 'No capping', claim: '96%' },
  { id: 'b', name: 'Plan B · Care Supreme', price: 9999, cover: '₹5 Lakh', hospitals: '11,400', room: 'Single private', claim: '94%' },
  { id: 'c', name: 'Plan C · Optima Secure', price: 11499, cover: '₹10 Lakh', hospitals: '13,000', room: 'No capping', claim: '98%' },
];

export default function Compare() {
  const [sel, setSel] = useState<string[]>(['a', 'b']);
  const [shown, setShown] = useState(false);
  const picked = PLANS.filter((p) => sel.includes(p.id));

  return (
    <FlowScreen title="Compare Health Plans" subtitle="Find the best plan for your needs" onBack={() => router.back()} footer={!shown ? <Button title="Compare Selected" disabled={sel.length < 2} onPress={() => setShown(true)} /> : <Button title="Choose a plan" onPress={() => router.replace('/insurance/health')} />}>
      {!shown ? (
        PLANS.map((p) => {
          const on = sel.includes(p.id);
          return (
            <Pressable key={p.id} onPress={() => setSel((s) => (on ? s.filter((x) => x !== p.id) : [...s, p.id]))}>
              <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space[3] }}>
                <View style={[styles.box, on && styles.boxOn]}>{on ? <Check size={14} color="#FFFFFF" strokeWidth={3} /> : null}</View>
                <T size="base" weight="medium" style={{ flex: 1 }}>
                  {p.name}
                </T>
                <T size="md" weight="semibold" tabular>
                  {inr(p.price)} / year
                </T>
              </Card>
            </Pressable>
          );
        })
      ) : (
        <Card padded={false}>
          {[
            ['Premium / year', (p: (typeof PLANS)[number]) => inr(p.price)],
            ['Cover', (p: (typeof PLANS)[number]) => p.cover],
            ['Cashless hospitals', (p: (typeof PLANS)[number]) => p.hospitals],
            ['Room rent', (p: (typeof PLANS)[number]) => p.room],
            ['Claim settlement', (p: (typeof PLANS)[number]) => p.claim],
          ].map(([k, f], i) => (
            <View key={k as string} style={[styles.row, i > 0 && styles.line]}>
              <T size="sm" color={color.textSecondary} style={{ width: 96 }}>
                {k as string}
              </T>
              {picked.map((p) => (
                <T key={p.id} size="sm" weight="semibold" style={{ flex: 1 }} align="center">
                  {(f as (p: (typeof PLANS)[number]) => string)(p)}
                </T>
              ))}
            </View>
          ))}
        </Card>
      )}
    </FlowScreen>
  );
}

const styles = StyleSheet.create({
  box: { width: 22, height: 22, borderRadius: 5, borderWidth: 2, borderColor: '#B6BBC6', alignItems: 'center', justifyContent: 'center' },
  boxOn: { backgroundColor: color.navy, borderColor: color.navy },
  row: { flexDirection: 'row', alignItems: 'center', padding: space[3] },
  line: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.hairline },
});

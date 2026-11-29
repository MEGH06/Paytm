import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CircleCheck, Minus, Plus } from 'lucide-react-native';
import { Button, Card, T, TopBar, api, color, dateLabel, radius, space } from '@paytm-clone/ui';
import { useApi } from '../lib/useApi';

type Order = { id: string; item: string; qty: number; status: string; eta: string };
const ITEMS = ['QR standee', 'QR sticker (pack of 2)', 'Table-top QR stand'];

export default function OrderStandee() {
  const insets = useSafeAreaInsets();
  const { data, reload } = useApi<{ orders: Order[] }>('/m/orders');
  const [item, setItem] = useState(ITEMS[0]);
  const [qty, setQty] = useState(1);
  const [address, setAddress] = useState('Shop 4, Saki Naka Road, Andheri East, Mumbai 400072');
  const [busy, setBusy] = useState(false);

  const order = async () => {
    setBusy(true);
    try {
      await api.post('/m/orders', { item, qty, address });
      reload();
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: color.bg, paddingTop: insets.top }}>
      <TopBar title="Order QR" subtitle="Free for Paytm merchants" onBack={() => router.back()} />
      <ScrollView contentContainerStyle={{ padding: space[4], gap: space[4], paddingBottom: insets.bottom + space[8] }}>
        {(data?.orders || []).slice(0, 2).map((o) => (
          <Card key={o.id} style={{ flexDirection: 'row', alignItems: 'center', gap: space[3] }}>
            <CircleCheck size={24} color="#FFFFFF" fill={color.success} />
            <View style={{ flex: 1 }}>
              <T size="md" weight="semibold">
                {o.qty} × {o.item}
              </T>
              <T size="sm" color={color.textSecondary}>
                {o.status} · arrives by {dateLabel(o.eta)}
              </T>
            </View>
          </Card>
        ))}
        <Card>
          <T size="base" weight="semibold" style={{ marginBottom: space[3] }}>
            Choose item
          </T>
          {ITEMS.map((i) => (
            <Pressable key={i} onPress={() => setItem(i)} style={styles.roleRow}>
              <View style={[styles.radio, item === i && styles.radioOn]} />
              <T size="md">{i}</T>
            </Pressable>
          ))}
          <View style={styles.qtyRow}>
            <T size="md" style={{ flex: 1 }}>
              Quantity
            </T>
            <Pressable style={styles.step} onPress={() => setQty((q) => Math.max(1, q - 1))}>
              <Minus size={16} color={color.navy} />
            </Pressable>
            <T size="lg" weight="semibold" tabular style={{ width: 32, textAlign: 'center' }}>
              {qty}
            </T>
            <Pressable style={styles.step} onPress={() => setQty((q) => Math.min(5, q + 1))}>
              <Plus size={16} color={color.navy} />
            </Pressable>
          </View>
          <T size="sm" color={color.textSecondary} style={{ marginTop: space[4], marginBottom: space[1] }}>
            Delivery address
          </T>
          <TextInput value={address} onChangeText={setAddress} multiline style={styles.input} />
        </Card>
      </ScrollView>
      <View style={{ padding: space[4], paddingBottom: insets.bottom + space[3] }}>
        <Button title="Place order" loading={busy} onPress={order} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  roleRow: { flexDirection: 'row', alignItems: 'center', gap: space[3], paddingVertical: space[2] },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: '#B6BBC6' },
  radioOn: { borderColor: color.navy, borderWidth: 6 },
  qtyRow: { flexDirection: 'row', alignItems: 'center', gap: space[2], marginTop: space[3] },
  step: { width: 36, height: 36, borderRadius: 18, backgroundColor: color.cyanTint, alignItems: 'center', justifyContent: 'center' },
  input: { minHeight: 64, borderRadius: radius.sm, borderWidth: 1, borderColor: '#C9CDD6', padding: space[3], fontFamily: 'Inter_400Regular', fontSize: 15, color: color.text, textAlignVertical: 'top' },
});

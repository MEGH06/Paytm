import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, Search as SearchIcon } from 'lucide-react-native';
import { Avatar, Divider, IconButton, T, api, color, inr, radius, space, when } from '@paytm-clone/ui';
import type { MerchantPayment } from '@paytm-clone/ui';

export default function Search() {
  const insets = useSafeAreaInsets();
  const [q, setQ] = useState('');
  const [results, setResults] = useState<MerchantPayment[] | null>(null);

  useEffect(() => {
    if (!q.trim()) {
      setResults(null);
      return;
    }
    const t = setTimeout(() => {
      api.get<{ payments: MerchantPayment[] }>(`/m/search?q=${encodeURIComponent(q.trim())}`).then((r) => setResults(r.payments)).catch(() => {});
    }, 250);
    return () => clearTimeout(t);
  }, [q]);

  return (
    <View style={{ flex: 1, backgroundColor: color.surface, paddingTop: insets.top }}>
      <View style={styles.bar}>
        <IconButton Icon={ArrowLeft} onPress={() => router.back()} />
        <View style={styles.box}>
          <SearchIcon size={18} color={color.textMuted} />
          <TextInput autoFocus value={q} onChangeText={setQ} placeholder="Search by name, UPI ID, amount or UPI Ref" placeholderTextColor={color.textMuted} style={styles.input} autoCapitalize="none" />
        </View>
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: insets.bottom + space[6] }}>
        {(results || []).map((p, i, arr) => (
          <View key={p.id}>
            <Pressable style={({ pressed }) => [styles.row, pressed && { backgroundColor: color.surfaceSunken }]} onPress={() => router.replace({ pathname: '/payment/[id]', params: { id: p.id } })}>
              <Avatar name={p.payerName} size={40} />
              <View style={{ flex: 1, marginLeft: space[3] }}>
                <T size="base" weight="medium">
                  {p.payerName}
                </T>
                <T size="sm" color={color.textSecondary}>
                  {when(p.createdAt)} · {p.payerVpa}
                </T>
              </View>
              <T size="base" weight="semibold" tabular>
                {inr(p.amount)}
              </T>
            </Pressable>
            {i < arr.length - 1 ? <Divider inset={68} /> : null}
          </View>
        ))}
        {results && results.length === 0 ? (
          <T size="md" color={color.textSecondary} align="center" style={{ padding: space[8] }}>
            No payments match "{q}"
          </T>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', gap: space[2], paddingHorizontal: space[2], paddingVertical: space[2] },
  box: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space[2], height: 44, borderRadius: radius.md, backgroundColor: color.surfaceSunken, paddingHorizontal: space[3], marginRight: space[2] },
  input: { flex: 1, fontFamily: 'Inter_400Regular', fontSize: 15, color: color.text },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space[4], paddingVertical: space[3] },
});

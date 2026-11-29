import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EyeOff } from 'lucide-react-native';
import { Avatar, Card, Divider, T, TopBar, api, color, inr, radius, space, when } from '@paytm-clone/ui';
import type { Txn } from '@paytm-clone/ui';
import { useApi } from '../lib/useApi';

export default function Hidden() {
  const insets = useSafeAreaInsets();
  const { data, reload } = useApi<{ txns: Txn[] }>('/c/transactions?hidden=1');
  const list = data?.txns || [];
  const unhide = async (id: string) => {
    await api.post('/c/hide', { id });
    reload();
  };
  return (
    <View style={{ flex: 1, backgroundColor: color.bg, paddingTop: insets.top }}>
      <TopBar title="Hidden Payments" onBack={() => router.back()} />
      <ScrollView contentContainerStyle={{ padding: space[4] }}>
        <Card padded={false}>
          {list.map((t, i) => (
            <View key={t.id}>
              <View style={styles.row}>
                <Avatar name={t.party.name} size={44} />
                <View style={{ flex: 1, marginLeft: space[3] }}>
                  <T size="base" weight="medium">
                    {t.party.name}
                  </T>
                  <T size="sm" color={color.textSecondary}>
                    {inr(t.amount)} · {when(t.createdAt)}
                  </T>
                </View>
                <Pressable style={styles.unhide} onPress={() => unhide(t.id)}>
                  <T size="sm" weight="semibold" color={color.navy}>
                    Unhide
                  </T>
                </Pressable>
              </View>
              {i < list.length - 1 ? <Divider inset={72} /> : null}
            </View>
          ))}
          {data && list.length === 0 ? (
            <View style={{ alignItems: 'center', padding: space[8] }}>
              <EyeOff size={28} color={color.textMuted} />
              <T size="md" color={color.textSecondary} align="center" style={{ marginTop: space[2] }}>
                No hidden payments. Long-press a payment in Balance & History to hide it.
              </T>
            </View>
          ) : null}
        </Card>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space[4], paddingVertical: space[3] },
  unhide: { height: 32, paddingHorizontal: space[3], borderRadius: radius.pill, backgroundColor: color.cyanTint, justifyContent: 'center' },
});

import React from 'react';
import { Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Copy, Gift, Share2 } from 'lucide-react-native';
import { Avatar, Button, Card, Divider, T, TopBar, color, inr, radius, space } from '@paytm-clone/ui';
import { useApi } from '../lib/useApi';

type Referral = { code: string; earned: number; invited: { name: string; status: string }[] };

export default function Refer() {
  const insets = useSafeAreaInsets();
  const { data } = useApi<Referral>('/c/referral');
  const share = () =>
    Share.share({ message: `Pay with Paytm UPI and we both get up to ₹200. Use my code ${data?.code} when you make your first payment. (Concept demo)` }).catch(() => {});

  return (
    <View style={{ flex: 1, backgroundColor: color.bg, paddingTop: insets.top }}>
      <TopBar title="Refer & Win" onBack={() => router.back()} />
      <ScrollView contentContainerStyle={{ padding: space[4], gap: space[4] }}>
        <View style={styles.hero}>
          <Gift size={40} color={color.navy} strokeWidth={1.5} />
          <T size="h2" weight="semibold" align="center" style={{ marginTop: space[3] }}>
            Get up to ₹200 for every friend
          </T>
          <T size="md" color={color.textSecondary} align="center" style={{ marginTop: space[1] }}>
            When a friend makes their first UPI payment on Paytm
          </T>
          <Pressable style={styles.code} onPress={share}>
            <T size="sm" color={color.textSecondary}>
              Your code
            </T>
            <T size="lg" weight="bold" style={{ letterSpacing: 2 }}>
              {data?.code || '—'}
            </T>
            <Copy size={16} color={color.cyanInk} />
          </Pressable>
        </View>
        <Card padded={false}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', padding: space[4] }}>
            <T size="base" weight="semibold">
              Your referrals
            </T>
            <T size="base" weight="semibold" color={color.success} tabular>
              Earned {data ? inr(data.earned) : '—'}
            </T>
          </View>
          {(data?.invited || []).map((p, i, arr) => (
            <View key={p.name}>
              <View style={styles.row}>
                <Avatar name={p.name} size={40} />
                <T size="base" weight="medium" style={{ flex: 1, marginLeft: space[3] }}>
                  {p.name}
                </T>
                <T size="sm" color={p.status.startsWith('Earned') ? color.success : color.textSecondary}>
                  {p.status}
                </T>
              </View>
              {i < arr.length - 1 ? <Divider inset={68} /> : null}
            </View>
          ))}
        </Card>
      </ScrollView>
      <View style={{ padding: space[4], paddingBottom: insets.bottom + space[3] }}>
        <Button title="Invite friends" Icon={Share2} onPress={share} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', backgroundColor: color.surface, borderRadius: radius.xl, padding: space[6] },
  code: { flexDirection: 'row', alignItems: 'center', gap: space[3], marginTop: space[5], borderWidth: 1, borderStyle: 'dashed', borderColor: color.navy, borderRadius: radius.md, paddingHorizontal: space[4], height: 48 },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space[4], paddingVertical: space[3] },
});

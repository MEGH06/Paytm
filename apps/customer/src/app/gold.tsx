import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, ChevronRight, Equal } from 'lucide-react-native';
import { Button, PaytmWordmark, T, color, inr, radius, shadow, space } from '@paytm-clone/ui';
import type { CustomerHome } from '@paytm-clone/ui';
import { useApi } from '../lib/useApi';

export default function Gold() {
  const insets = useSafeAreaInsets();
  const { data } = useApi<CustomerHome>('/c/home');
  const coins = data?.user.goldCoins ?? 0;
  return (
    <View style={{ flex: 1, backgroundColor: '#F6F6F8', paddingTop: insets.top }}>
      <View style={styles.top}>
        <Pressable onPress={() => router.back()} hitSlop={8} style={{ padding: space[2] }}>
          <ArrowLeft size={24} color={color.text} strokeWidth={1.75} />
        </Pressable>
        <View style={{ flex: 1, alignItems: 'center' }}>
          <PaytmWordmark height={20} />
          <T size={9} weight="bold" color={color.gold} style={{ letterSpacing: 1 }}>
            GOLD COINS
          </T>
        </View>
        <T size="md" weight="semibold" color={color.cyanInk} style={{ paddingHorizontal: space[2] }}>
          Help
        </T>
      </View>
      <ScrollView contentContainerStyle={{ padding: space[4], paddingBottom: space[8] }}>
        <T size="h2" weight="semibold" align="center">
          Get up to <T size="h2" weight="semibold" color={color.gold}>10,000 Gold Coins</T>
        </T>
        <T size="h2" weight="semibold" align="center">
          on every payment
        </T>
        <T size="md" color={color.textSecondary} align="center" style={{ marginTop: space[1] }}>
          100 Gold Coins = ₹1 Real Gold
        </T>

        {/* Coin jar drawn in code */}
        <View style={styles.jar}>
          {Array.from({ length: 14 }).map((_, i) => (
            <View
              key={i}
              style={[
                styles.bigCoin,
                { left: 24 + ((i * 37) % 150), top: 70 + Math.floor(i / 4) * 22 - (i % 3) * 6, transform: [{ rotate: `${(i * 23) % 40 - 20}deg` }] },
              ]}
            >
              <T size={9} weight="bold" color="#8A6410">
                paytm
              </T>
            </View>
          ))}
        </View>

        <View style={styles.card}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ flex: 1, alignItems: 'center' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}>
                <View style={styles.coinDot} />
                <T size="h2" weight="bold" tabular>
                  {coins.toLocaleString('en-IN')}
                </T>
              </View>
              <T size="sm" color={color.textSecondary}>
                Gold Coins Balance
              </T>
            </View>
            <View style={styles.eq}>
              <Equal size={14} color={color.textSecondary} />
            </View>
            <View style={{ flex: 1, alignItems: 'center' }}>
              <T size="h2" weight="bold" tabular>
                {inr(coins / 100, { paise: true })}
              </T>
              <T size="sm" color={color.textSecondary}>
                Real Gold
              </T>
            </View>
          </View>
          <Button title="Convert to Real Gold" kind="navy" style={{ marginTop: space[5] }} disabled={coins < 1500} onPress={() => router.push({ pathname: '/gold-locker', params: { tab: 'convert' } })} />
          <T size="xs" color={color.textSecondary} align="center" style={{ marginTop: space[2] }}>
            Min. 1500 Gold Coins required to convert
          </T>
        </View>

        <Pressable style={styles.balance}>
          <T size="md" weight="medium" style={{ flex: 1 }}>
            Your Paytm Gold balance{' '}
            <T size="md" weight="semibold" color={color.gold} tabular>
              {data ? inr(data.user.goldBalance) : ''}
            </T>
          </T>
          <ChevronRight size={18} color={color.textSecondary} />
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space[2], height: 56 },
  jar: { alignSelf: 'center', width: 230, height: 170, marginVertical: space[6], borderRadius: 90, backgroundColor: 'rgba(205,225,240,0.35)', borderWidth: 2, borderColor: 'rgba(160,185,210,0.6)', overflow: 'hidden' },
  bigCoin: { position: 'absolute', width: 46, height: 46, borderRadius: 23, backgroundColor: '#F2C34A', borderWidth: 3, borderColor: '#DDA82C', alignItems: 'center', justifyContent: 'center' },
  card: { backgroundColor: color.surface, borderRadius: radius.xl, padding: space[5], borderBottomWidth: 6, borderBottomColor: color.cyan, ...shadow.card },
  coinDot: { width: 22, height: 22, borderRadius: 11, backgroundColor: '#F3C64A', borderWidth: 2, borderColor: '#E0AE2E' },
  eq: { width: 28, height: 28, borderRadius: 14, borderWidth: 1, borderColor: color.hairline, alignItems: 'center', justifyContent: 'center' },
  balance: { flexDirection: 'row', alignItems: 'center', marginTop: space[4], backgroundColor: color.surface, borderRadius: radius.pill, paddingHorizontal: space[5], height: 52, ...shadow.card },
});

import React, { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Button, Card, Divider, FlowScreen, KeyValue, ResultCard, SegTabs, T, api, color, inr, radius, space } from '@paytm-clone/ui';
import type { Txn } from '@paytm-clone/ui';
import { useApi } from '../lib/useApi';
import { usePinPay } from '../lib/usePinPay';

type Locker = { goldPrice: number; silverPrice: number; goldGrams: number; silverGrams: number; coins: number };
type Tab = 'buy' | 'sell' | 'convert' | 'silver';

export default function GoldLocker() {
  const params = useLocalSearchParams<{ tab?: Tab }>();
  const { data, reload } = useApi<Locker>('/c/gold-locker');
  const [tab, setTab] = useState<Tab>(params.tab || 'buy');
  const [amount, setAmount] = useState('1000');
  const [sellG, setSellG] = useState('0.1');
  const [result, setResult] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const pin = usePinPay();

  const metal = tab === 'silver' ? 'silver' : 'gold';
  const price = metal === 'gold' ? data?.goldPrice ?? 7230 : data?.silverPrice ?? 92.1;
  const grams = (Number(amount) || 0) / 1.03 / price;

  const buy = () =>
    pin.start({
      amount: Number(amount),
      payee: metal === 'gold' ? 'Paytm Gold' : 'Paytm Silver',
      run: (accountId) => api.post<{ txn: Txn; coins: number }>('/c/gold-locker/buy', { metal, amount: Number(amount), accountId }),
    });

  const sell = async () => {
    setErr(null);
    try {
      const r = await api.post<{ amount: number }>('/c/gold-locker/sell', { grams: Number(sellG) });
      setResult(`${inr(r.amount)} credited to HDFC Bank ••4453 for ${sellG} g of gold`);
      reload();
    } catch (e: any) {
      setErr(e.message);
    }
  };

  const convert = async () => {
    setErr(null);
    try {
      const r = await api.post<{ grams: number; coins: number }>('/c/gold-locker/convert');
      setResult(`${r.coins.toLocaleString('en-IN')} gold coins converted to ${r.grams} g of 24K gold`);
      reload();
    } catch (e: any) {
      setErr(e.message);
    }
  };

  if (result)
    return (
      <FlowScreen title="Digital Gold" onBack={() => router.back()}>
        <ResultCard title="Done" body={result} action="Back to Digital Gold" onAction={() => setResult(null)} />
      </FlowScreen>
    );

  return (
    <FlowScreen
      title="Digital Gold"
      subtitle="24K gold, stored in insured vaults"
      onBack={() => router.back()}
      footer={
        tab === 'buy' || tab === 'silver' ? (
          <Button title={tab === 'silver' ? 'Start Saving' : 'Buy Gold'} disabled={!Number(amount)} onPress={buy} />
        ) : tab === 'sell' ? (
          <Button title="Sell Gold" disabled={!Number(sellG)} onPress={sell} />
        ) : (
          <Button title="Convert Now" disabled={(data?.coins ?? 0) < 1500} onPress={convert} />
        )
      }
    >
      <SegTabs
        tabs={[
          { key: 'buy', label: 'Buy' },
          { key: 'sell', label: 'Sell' },
          { key: 'convert', label: 'Convert' },
          { key: 'silver', label: 'Silver' },
        ]}
        value={tab}
        onChange={(t) => {
          setTab(t);
          setErr(null);
        }}
      />

      <Card>
        <T size="base" weight="semibold" style={{ marginBottom: space[3] }}>
          My Holdings
        </T>
        <KeyValue k="Gold" v={`${(data?.goldGrams ?? 0).toFixed(4)} g · ≈ ${inr((data?.goldGrams ?? 0) * (data?.goldPrice ?? 0))}`} />
        <KeyValue k="Silver" v={`${(data?.silverGrams ?? 0).toFixed(2)} g · ≈ ${inr((data?.silverGrams ?? 0) * (data?.silverPrice ?? 0))}`} />
      </Card>

      {tab === 'buy' || tab === 'silver' ? (
        <Card>
          <T size="sm" color={color.textSecondary}>
            Live {metal === 'gold' ? 'Gold' : 'Silver'} Price (24K, illustrative)
          </T>
          <T size="h2" weight="bold" tabular>
            {inr(price, { paise: metal === 'silver' })} / g
          </T>
          <Divider style={{ marginVertical: space[4] }} />
          <T size="sm" color={color.textSecondary}>
            Amount
          </T>
          <View style={styles.amountRow}>
            <T size="xl" weight="semibold">
              ₹
            </T>
            <TextInput value={amount} onChangeText={(t) => setAmount(t.replace(/\D/g, '').slice(0, 6))} keyboardType="number-pad" style={styles.amount} />
          </View>
          <T size="sm" color={color.textSecondary} tabular>
            ≈ {grams.toFixed(4)} g (incl. 3% GST)
          </T>
          <View style={{ flexDirection: 'row', gap: space[2], marginTop: space[3] }}>
            {[500, 1000, 5000].map((v) => (
              <Pressable key={v} onPress={() => setAmount(String(v))} style={[styles.chip, Number(amount) === v && styles.chipOn]}>
                <T size="md" tabular>
                  {inr(v)}
                </T>
              </Pressable>
            ))}
          </View>
        </Card>
      ) : null}

      {tab === 'sell' ? (
        <Card>
          <T size="sm" color={color.textSecondary}>
            Grams to sell (sell price ₹7,110/g, illustrative)
          </T>
          <View style={styles.amountRow}>
            <TextInput value={sellG} onChangeText={(t) => setSellG(t.replace(/[^\d.]/g, '').slice(0, 6))} keyboardType="decimal-pad" style={styles.amount} />
            <T size="xl" weight="semibold">
              g
            </T>
          </View>
          <T size="sm" color={color.textSecondary} tabular>
            You get ≈ {inr((Number(sellG) || 0) * 7110)} in your bank
          </T>
        </Card>
      ) : null}

      {tab === 'convert' ? (
        <Card>
          <T size="base" weight="semibold">
            Convert Gold Coins to gold
          </T>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[3], marginTop: space[3] }}>
            <View style={styles.coin} />
            <View>
              <T size="sm" color={color.textSecondary}>
                Your Gold Coins
              </T>
              <T size="h2" weight="bold" tabular>
                {(data?.coins ?? 0).toLocaleString('en-IN')}
              </T>
            </View>
          </View>
          <T size="sm" color={color.textSecondary} style={{ marginTop: space[3] }} tabular>
            Convert to ≈ {(((data?.coins ?? 0) / 100) / (data?.goldPrice ?? 7230)).toFixed(4)} g of gold
          </T>
          <T size="xs" color={color.textMuted} style={{ marginTop: space[1] }}>
            Min. 1500 Gold Coins required to convert
          </T>
        </Card>
      ) : null}

      {err ? (
        <T size="sm" color={color.danger} align="center">
          {err}
        </T>
      ) : null}
      {pin.sheet}
    </FlowScreen>
  );
}

const styles = StyleSheet.create({
  amountRow: { flexDirection: 'row', alignItems: 'center', gap: space[1], marginVertical: space[2] },
  amount: { flex: 1, fontFamily: 'Inter_600SemiBold', fontSize: 28, color: color.text, padding: 0 },
  chip: { height: 36, paddingHorizontal: space[3], borderRadius: radius.pill, borderWidth: 1, borderColor: color.hairline, justifyContent: 'center' },
  chipOn: { borderColor: color.navy, backgroundColor: color.cyanTint },
  coin: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#F3C64A', borderWidth: 3, borderColor: '#E0AE2E' },
});

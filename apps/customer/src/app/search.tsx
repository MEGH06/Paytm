import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, Search as SearchIcon } from 'lucide-react-native';
import { Divider, IconButton, ListRow, T, color, radius, space } from '@paytm-clone/ui';

const ITEMS: { title: string; to: string }[] = [
  { title: 'Scan any QR', to: '/scan' },
  { title: 'Pay Anyone', to: '/pay-anyone' },
  { title: 'Bank Transfer', to: '/bank-transfer' },
  { title: 'Balance & History', to: '/balance' },
  { title: 'Mobile Recharge', to: '/recharge' },
  { title: 'Electricity Bill', to: '/bills/electricity' }, { title: 'FASTag Recharge', to: '/bills/fastag' }, { title: 'DTH Recharge', to: '/bills/dth' }, { title: 'UPI Lite', to: '/upi-lite' }, { title: 'Free Credit Score', to: '/credit-score' }, { title: 'Refer & Win', to: '/refer' }, { title: 'Help & support', to: '/help' },
  { title: 'My Bills & Recharges', to: '/bills' },
  { title: 'Health Insurance', to: '/insurance/health' },
  { title: 'Insurance and Protection', to: '/insurance' },
  { title: 'Personal Loan', to: '/loan' },
  { title: 'Paytm Postpaid', to: '/postpaid' },
  { title: 'Gold Coins', to: '/gold' },
  { title: 'My UPI QR', to: '/profile' },
  { title: 'Train, Flight, Bus & Hotel', to: '/travel' },
  { title: 'Paytm Money: Stocks & Mutual Funds', to: '/wealth' },
  { title: 'Start a SIP', to: '/wealth/sip' },
  { title: 'Credit Cards', to: '/cards' },
  { title: 'Link RuPay Credit Card', to: '/rupay' },
  { title: 'Fingerprint Payments', to: '/fingerprint' },
  { title: 'Cashback & Rewards', to: '/cashback' },
  { title: 'Digital Gold', to: '/gold-locker' },
  { title: 'Car & Bike Insurance', to: '/insurance/motor' },
  { title: 'Traffic Challan & Parking', to: '/challan' },
  { title: 'UPI AutoPay', to: '/autopay' },
];

export default function Search() {
  const insets = useSafeAreaInsets();
  const [q, setQ] = useState('');
  const results = useMemo(() => ITEMS.filter((i) => i.title.toLowerCase().includes(q.toLowerCase())), [q]);
  return (
    <View style={{ flex: 1, backgroundColor: color.surface, paddingTop: insets.top }}>
      <View style={styles.bar}>
        <IconButton Icon={ArrowLeft} onPress={() => router.back()} />
        <View style={styles.box}>
          <SearchIcon size={18} color={color.textMuted} />
          <TextInput autoFocus value={q} onChangeText={setQ} placeholder="Search" placeholderTextColor={color.textMuted} style={styles.input} />
        </View>
      </View>
      <ScrollView keyboardShouldPersistTaps="handled">
        {results.map((r, i) => (
          <View key={r.title}>
            <ListRow title={r.title} chevron onPress={() => router.replace(r.to as any)} />
            {i < results.length - 1 ? <Divider inset={16} /> : null}
          </View>
        ))}
        {results.length === 0 ? (
          <T size="md" color={color.textSecondary} align="center" style={{ padding: space[8] }}>
            Nothing found for "{q}"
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
});

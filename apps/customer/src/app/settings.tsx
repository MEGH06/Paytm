import React, { useState } from 'react';
import { ScrollView, StyleSheet, Switch, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CalendarClock, Fingerprint, KeyRound, Landmark, Lock, ShieldCheck, Zap } from 'lucide-react-native';
import { Card, Divider, ListRow, T, TopBar, color, space } from '@paytm-clone/ui';
import type { CustomerHome } from '@paytm-clone/ui';
import { useApi } from '../lib/useApi';

export default function Settings() {
  const insets = useSafeAreaInsets();
  const { data } = useApi<CustomerHome>('/c/home');
  const [appLock, setAppLock] = useState(true);
  const [hideBal, setHideBal] = useState(false);
  const [screenshot, setScreenshot] = useState(true);
  const soon = (title: string) => router.push({ pathname: '/not-in-demo', params: { title } });

  return (
    <View style={{ flex: 1, backgroundColor: color.bg, paddingTop: insets.top }}>
      <TopBar title="Settings" onBack={() => router.back()} />
      <ScrollView contentContainerStyle={{ padding: space[4], gap: space[4], paddingBottom: insets.bottom + space[8] }}>
        <T size="md" weight="semibold" color={color.textSecondary}>
          Payment settings
        </T>
        <Card padded={false}>
          {(data?.accounts || [])
            .filter((a) => a.kind === 'bank')
            .map((a) => (
              <View key={a.id}>
                <ListRow
                  title={a.bank}
                  subtitle={`${a.label}${a.primary ? ' · Primary for UPI' : ''}`}
                  left={<Landmark size={20} color={color.navy} />}
                  right={
                    <T size="sm" weight="semibold" color={color.cyanInk}>
                      Change PIN
                    </T>
                  }
                  onPress={() => soon('Change UPI PIN')}
                />
                <Divider inset={52} />
              </View>
            ))}
          <ListRow title="UPI Lite" subtitle="PIN-free payments up to ₹1,000" left={<Zap size={20} color={color.navy} />} chevron onPress={() => router.push('/upi-lite')} />
          <Divider inset={52} />
          <ListRow title="Automatic payments" subtitle="UPI AutoPay mandates" left={<CalendarClock size={20} color={color.navy} />} chevron onPress={() => router.push('/autopay')} />
        </Card>

        <T size="md" weight="semibold" color={color.textSecondary}>
          Security & privacy
        </T>
        <Card padded={false}>
          <Toggle Icon={Lock} title="App lock" sub="Ask for phone lock when opening Paytm" value={appLock} onChange={setAppLock} />
          <Divider inset={52} />
          <Toggle Icon={ShieldCheck} title="Hide balance on home" sub="Show balances only after UPI PIN" value={hideBal} onChange={setHideBal} />
          <Divider inset={52} />
          <Toggle Icon={KeyRound} title="Block screenshots on payment screens" sub="Protects your PIN and payment details" value={screenshot} onChange={setScreenshot} />
          <Divider inset={52} />
          <ListRow title="Fingerprint payments" subtitle="Approve UPI payments with Face ID or fingerprint" left={<Fingerprint size={20} color={color.navy} />} chevron onPress={() => router.push('/fingerprint')} />
        </Card>
      </ScrollView>
    </View>
  );
}

function Toggle({ Icon, title, sub, value, onChange }: { Icon: typeof Lock; title: string; sub: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <View style={styles.row}>
      <Icon size={20} color={color.navy} />
      <View style={{ flex: 1, marginHorizontal: space[3] }}>
        <T size="base" weight="medium">
          {title}
        </T>
        <T size="sm" color={color.textSecondary}>
          {sub}
        </T>
      </View>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: color.cyan, false: '#D5D9E0' }} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space[4], paddingVertical: space[3], minHeight: 64 },
});

import React from 'react';
import { Alert, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import QRCode from 'react-native-qrcode-svg';
import { CircleHelp, CloudSun, Copy, FolderOpen, Landmark, Lock, RotateCcw, Settings, ShieldCheck } from 'lucide-react-native';
import { AssistMark, Avatar, Card, Divider, ListRow, PaytmUpiLogo, T, TopBar, api, color, radius, space } from '@paytm-clone/ui';
import type { CustomerHome } from '@paytm-clone/ui';
import { useApi } from '../lib/useApi';

const soon = (title: string) => router.push({ pathname: '/not-in-demo', params: { title } });

export default function Profile() {
  const insets = useSafeAreaInsets();
  const { data } = useApi<CustomerHome>('/c/home');
  const u = data?.user;
  const qr = u ? `upi://pay?pa=${u.upiId}&pn=${encodeURIComponent(u.name)}&cu=INR` : 'upi://pay';

  const reset = async () => {
    const go = async () => {
      await api.post('/reset');
      router.dismissTo('/');
    };
    if (Platform.OS === 'web') go();
    else Alert.alert('Reset app data?', 'Payments, orders and missions will be cleared on both apps.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Reset', style: 'destructive', onPress: go },
    ]);
  };

  return (
    <View style={{ flex: 1, backgroundColor: color.bg, paddingTop: insets.top }}>
      <TopBar title="Profile" onBack={() => router.back()} />
      <ScrollView contentContainerStyle={{ padding: space[4], gap: space[4], paddingBottom: insets.bottom + space[8] }}>
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space[4] }}>
          <Avatar name={u?.name || 'Vansh Momaya'} size={56} />
          <View style={{ flex: 1 }}>
            <T size="lg" weight="semibold">
              {u?.name}
            </T>
            <T size="sm" color={color.textSecondary}>
              {u?.phone}
            </T>
          </View>
        </Card>

        <Card style={{ alignItems: 'center' }}>
          <PaytmUpiLogo height={18} />
          <View style={styles.qr}>
            <QRCode value={qr} size={180} color={color.navy} />
          </View>
          <T size="base" weight="semibold">
            {u?.name}
          </T>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2], marginTop: 2 }}>
            <T size="md" color={color.textSecondary}>
              UPI ID: {u?.upiId}
            </T>
            <Copy size={14} color={color.cyanInk} />
          </View>
          <T size="xs" color={color.textMuted} style={{ marginTop: space[2] }}>
            Scan with any UPI app to pay {u?.name.split(' ')[0]}
          </T>
        </Card>

        <Card padded={false}>
          <ListRow title="My Documents" subtitle="Policies, loan papers, statements · explained" left={<FolderOpen size={20} color={color.navy} />} chevron onPress={() => router.push('/docs')} />
          <Divider inset={52} />
          <ListRow title="Paytm Assist" subtitle="Tasks, activity and permissions" left={<AssistMark size={20} />} chevron onPress={() => router.push('/assist')} />
          <Divider inset={52} />
          <ListRow title="Money Weather" subtitle="Balance forecast and budget" left={<CloudSun size={20} color={color.navy} />} chevron onPress={() => router.push('/money-weather')} />
        </Card>

        <Card padded={false}>
          <ListRow title="Bank accounts & UPI" left={<Landmark size={20} color={color.navy} />} chevron onPress={() => router.push('/balance')} />
          <Divider inset={52} />
          <ListRow title="Security & privacy" left={<Lock size={20} color={color.navy} />} chevron onPress={() => router.push('/settings')} />
          <Divider inset={52} />
          <ListRow title="Payment settings" left={<Settings size={20} color={color.navy} />} chevron onPress={() => router.push('/settings')} />
          <Divider inset={52} />
          <ListRow title="Help & support" left={<CircleHelp size={20} color={color.navy} />} chevron onPress={() => router.push('/help')} />
          <Divider inset={52} />
          <ListRow title="Reset app data" subtitle="Clears payments and orders on both apps" left={<RotateCcw size={20} color={color.danger} />} onPress={reset} />
        </Card>

      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  qr: { padding: space[4], marginVertical: space[4], borderRadius: radius.lg, borderWidth: 1, borderColor: color.hairline, backgroundColor: '#FFFFFF' },
  note: { flexDirection: 'row', gap: space[2], paddingHorizontal: space[2] },
});

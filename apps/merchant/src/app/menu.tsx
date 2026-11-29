import React from 'react';
import { Alert, Platform, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Activity, BadgeCheck, CircleHelp, CreditCard, HandCoins, Landmark, QrCode, Receipt, RotateCcw, ShieldCheck, ShieldPlus, Speaker, Store, Users } from 'lucide-react-native';
import { Avatar, Card, Divider, ListRow, T, TopBar, api, color, space } from '@paytm-clone/ui';
import { useSoundbox } from '../lib/soundbox';


export default function MenuScreen() {
  const insets = useSafeAreaInsets();
  const { home, refresh } = useSoundbox();
  const m = home?.merchant;

  const reset = async () => {
    const go = async () => {
      await api.post('/reset');
      await refresh();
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
      <TopBar title="Menu" onBack={() => router.back()} />
      <ScrollView contentContainerStyle={{ padding: space[4], gap: space[4], paddingBottom: insets.bottom + space[8] }}>
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space[4] }}>
          <Avatar name={m?.name || 'Shop'} size={56} Icon={Store} />
          <View style={{ flex: 1 }}>
            <T size="lg" weight="semibold">
              {m?.name}
            </T>
            <T size="sm" color={color.textSecondary}>
              {m?.ownerName} · {m?.category}
            </T>
          </View>
        </Card>
        <Card padded={false}>
          <ListRow title="My Business Agent · Paytm Jod" subtitle="Negotiations, orders, policies, performance" left={<HandCoins size={20} color={color.navy} />} chevron onPress={() => router.push('/jod')} />
          <Divider inset={52} />
          <ListRow title="Business Health" subtitle="Cash-flow forecast, health score, alerts" left={<Activity size={20} color={color.navy} />} chevron onPress={() => router.push('/business-health')} />
          <Divider inset={52} />
          <ListRow title="Tax, GST & schemes" subtitle="GST threshold, 44AD, MSME schemes" left={<Receipt size={20} color={color.navy} />} chevron onPress={() => router.push('/tax')} />
          <Divider inset={52} />
          <ListRow title="Shop insurance" subtitle="Stock, health and accident cover" left={<ShieldPlus size={20} color={color.navy} />} chevron onPress={() => router.push('/shop-insurance')} />
        </Card>
        <Card padded={false}>
          <ListRow title="My QR" left={<QrCode size={20} color={color.navy} />} chevron onPress={() => router.push('/qr')} />
          <Divider inset={52} />
          <ListRow title="Soundbox" subtitle={m?.soundbox.model} left={<Speaker size={20} color={color.navy} />} chevron onPress={() => router.push('/soundbox')} />
          <Divider inset={52} />
          <ListRow title="Settlement bank account" subtitle={m?.bankLabel} left={<Landmark size={20} color={color.navy} />} chevron onPress={() => router.push({ pathname: '/payments', params: { tab: 'settlements' } })} />
          <Divider inset={52} />
          <ListRow title="Business Loan" left={<HandCoins size={20} color={color.navy} />} chevron onPress={() => router.push('/loan')} />
          <Divider inset={52} />
          <ListRow title="Card Machine (POS)" subtitle="Accept cards at your store" left={<CreditCard size={20} color={color.navy} />} chevron onPress={() => router.push('/card-machine')} />
          <Divider inset={52} />
          <ListRow title="Business profile & KYC" subtitle="Onboarding, KYC and settlement account" left={<BadgeCheck size={20} color={color.navy} />} chevron onPress={() => router.push('/onboarding')} />
          <Divider inset={52} />
          <ListRow title="Staff access" left={<Users size={20} color={color.navy} />} chevron onPress={() => router.push('/staff')} />
          <Divider inset={52} />
          <ListRow title="Help & support" left={<CircleHelp size={20} color={color.navy} />} chevron onPress={() => router.push('/help')} />
          <Divider inset={52} />
          <ListRow title="Reset app data" subtitle="Clears payments and orders on both apps" left={<RotateCcw size={20} color={color.danger} />} onPress={reset} />
        </Card>
      </ScrollView>
    </View>
  );
}

import React from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Building2,
  CalendarClock,
  CarFront,
  CircleParking,
  CreditCard,
  Droplets,
  Flame,
  GraduationCap,
  HandCoins,
  Landmark,
  Lightbulb,
  Router,
  Search,
  ShieldCheck,
  SmartphoneCharging,
  TrainFront,
  Tv,
  Umbrella,
  Wifi,
} from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import { ActionGrid, Card, LineAction, T, TopBar, color, radius, space } from '@paytm-clone/ui';

type Item = { label: string; Icon: LucideIcon; to?: string };
const go = (it: Item) => (it.to ? router.push(it.to as any) : router.push({ pathname: '/not-in-demo', params: { title: it.label } }));

const SECTIONS: { title: string; items: Item[] }[] = [
  {
    title: 'Recharges',
    items: [
      { label: 'Mobile Recharge', Icon: SmartphoneCharging, to: '/recharge' },
      { label: 'DTH Recharge', Icon: Tv, to: '/bills/dth' },
      { label: 'FASTag Recharge', Icon: CarFront, to: '/bills/fastag' },
      { label: 'Metro Card', Icon: TrainFront, to: '/bills/metro' },
    ],
  },
  {
    title: 'Home Bills',
    items: [
      { label: 'Electricity', Icon: Lightbulb, to: '/bills/electricity' },
      { label: 'Education Fees', Icon: GraduationCap, to: '/bills/education' },
      { label: 'Book Gas Cylinder', Icon: Flame, to: '/bills/gas-cylinder' },
      { label: 'Broadband / Landline', Icon: Router, to: '/bills/broadband' },
      { label: 'Apartment', Icon: Building2, to: '/bills/apartment' },
      { label: 'Cable TV', Icon: Tv, to: '/bills/cable-tv' },
      { label: 'Piped Gas', Icon: Flame, to: '/bills/piped-gas' },
      { label: 'Water', Icon: Droplets, to: '/bills/water' },
    ],
  },
  {
    title: 'Financial Services',
    items: [
      { label: 'Credit Card Payment', Icon: CreditCard, to: '/bills/credit-card' },
      { label: 'Pay Loan', Icon: HandCoins, to: '/bills/loan-emi' },
      { label: 'LIC / Insurance', Icon: Umbrella, to: '/bills/insurance-premium' },
      { label: 'Municipal Tax', Icon: Landmark, to: '/bills/municipal-tax' },
      { label: 'Loan EMI', Icon: CalendarClock, to: '/bills/loan-emi' },
      { label: 'Insurance Premium', Icon: ShieldCheck, to: '/bills/insurance-premium' },
    ],
  },
  {
    title: 'Transit',
    items: [
      { label: 'FASTag', Icon: CarFront, to: '/bills/fastag' },
      { label: 'Challan', Icon: ShieldCheck, to: '/challan?mode=challan' },
      { label: 'Metro', Icon: TrainFront, to: '/bills/metro' },
      { label: 'Parking', Icon: CircleParking, to: '/challan?mode=parking' },
    ],
  },
];

export default function Bills() {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: color.bg, paddingTop: insets.top }}>
      <TopBar
        title="My Bills & Recharges"
        onBack={() => router.back()}
        right={
          <Pressable onPress={() => router.push('/help')} style={{ paddingHorizontal: space[3] }}>
            <T size="md" weight="semibold" color={color.cyanInk}>
              Help
            </T>
          </Pressable>
        }
      />
      <ScrollView contentContainerStyle={{ padding: space[4], paddingBottom: insets.bottom + space[8], gap: space[4] }}>
        <View style={styles.search}>
          <Search size={20} color={color.cyanInk} />
          <TextInput placeholder="Search for Airtel" placeholderTextColor={color.textMuted} style={styles.searchInput} />
        </View>
        {SECTIONS.map((s) => (
          <Card key={s.title}>
            <T size="lg" weight="semibold" style={{ marginBottom: space[5] }}>
              {s.title}
            </T>
            <ActionGrid>
              {s.items.map((it) => (
                <LineAction key={it.label} Icon={it.Icon} label={it.label} onPress={() => go(it)} />
              ))}
            </ActionGrid>
            {s.title === 'Home Bills' ? (
              <View style={styles.reward}>
                <T size="sm" color={color.textSecondary}>
                  Exciting rewards on Electricity bill payments
                </T>
              </View>
            ) : null}
          </Card>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  search: { flexDirection: 'row', alignItems: 'center', gap: space[2], height: 48, borderRadius: radius.md, borderWidth: 1, borderColor: '#AEB4C0', backgroundColor: color.surface, paddingHorizontal: space[3] },
  searchInput: { flex: 1, fontFamily: 'Inter_400Regular', fontSize: 15, color: color.text },
  reward: { marginTop: space[5], marginHorizontal: -space[5], marginBottom: -space[5], paddingHorizontal: space[5], paddingVertical: space[3], backgroundColor: color.surfaceSunken, borderBottomLeftRadius: radius.xl, borderBottomRightRadius: radius.xl },
});

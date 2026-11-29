import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Baby, Heart, HeartPulse, Hospital, Phone, ShieldCheck, User, Users } from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import { Button, T, TopBar, color, radius, shadow, space } from '@paytm-clone/ui';

const MEMBERS: { id: string; label: string; Icon: LucideIcon }[] = [
  { id: 'self', label: 'Myself', Icon: User },
  { id: 'spouse', label: 'Spouse', Icon: Heart },
  { id: 'children', label: 'Children', Icon: Baby },
  { id: 'parents', label: 'Parents', Icon: Users },
];
const AGES = ['18-35', '36-45', '46-55', '56-65'];

export default function HealthStart() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ members?: string; age?: string }>();
  const [members, setMembers] = useState<string[]>(params.members ? params.members.split(',') : ['self']);
  const [age, setAge] = useState(params.age && AGES.includes(params.age) ? params.age : '18-35');
  const toggle = (id: string) => setMembers((m) => (m.includes(id) ? (m.length > 1 ? m.filter((x) => x !== id) : m) : [...m, id]));

  return (
    <View style={{ flex: 1, backgroundColor: color.surface, paddingTop: insets.top }}>
      <TopBar onBack={() => router.back()} />
      <ScrollView contentContainerStyle={{ paddingBottom: space[8] }}>
        <View style={styles.hero}>
          <T size="md" weight="medium" color={color.navy} align="center">
            Get Paytm exclusive benefits
          </T>
          <T size="h2" weight="semibold" color={color.navy} align="center">
            save ₹15,000+ yearly
          </T>
          <View style={styles.benefits}>
            <Benefit Icon={ShieldCheck} label="Instant policy issuance" />
            <Benefit Icon={HeartPulse} label="Doctor visits & health check ups" big />
            <Benefit Icon={Phone} label="Unlimited doctor & specialists on call" />
          </View>
        </View>

        <T size="lg" weight="semibold" align="center" style={{ marginTop: space[6] }}>
          Select members to cover in plan
        </T>
        <View style={styles.row}>
          {MEMBERS.map((m) => {
            const on = members.includes(m.id);
            return (
              <Pressable key={m.id} onPress={() => toggle(m.id)} style={[styles.pill, on && styles.pillOn]}>
                <m.Icon size={18} color={on ? color.navy : color.cyanInk} fill={on ? color.cyanTintStrong : 'transparent'} strokeWidth={1.75} />
                <T size="base" weight={on ? 'semibold' : 'medium'}>
                  {m.label}
                </T>
              </Pressable>
            );
          })}
        </View>

        <T size="lg" weight="semibold" align="center" style={{ marginTop: space[6] }}>
          What age group do you fall into?
        </T>
        <View style={styles.row}>
          {AGES.map((a) => (
            <Pressable key={a} onPress={() => setAge(a)} style={[styles.pill, a === age && styles.pillOn]}>
              <T size="base" weight={a === age ? 'semibold' : 'medium'}>
                {a} years
              </T>
            </Pressable>
          ))}
        </View>
      </ScrollView>
      <View style={{ padding: space[4], paddingBottom: insets.bottom + space[3] }}>
        <Button title="View Plans" onPress={() => router.push({ pathname: '/insurance/plan', params: { members: members.join(','), age } })} />
      </View>
    </View>
  );
}

function Benefit({ Icon, label, big }: { Icon: LucideIcon; label: string; big?: boolean }) {
  return (
    <View style={[styles.benefit, big && styles.benefitBig]}>
      <Icon size={big ? 36 : 26} color={big ? color.heart : color.navy} strokeWidth={1.5} />
      <T size={big ? 'sm' : 'xs'} weight={big ? 'semibold' : 'regular'} align="center" color={big ? color.text : color.textSecondary} style={{ marginTop: space[2] }}>
        {label}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { backgroundColor: '#EAF6FD', marginHorizontal: space[4], borderRadius: radius.xl, padding: space[5] },
  benefits: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space[2], marginTop: space[5] },
  benefit: { width: 92, alignItems: 'center', padding: space[2], borderRadius: radius.md, backgroundColor: 'rgba(255,255,255,0.6)' },
  benefitBig: { width: 128, paddingVertical: space[4], backgroundColor: color.surface, ...shadow.card },
  row: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', gap: space[2], marginTop: space[4], paddingHorizontal: space[4] },
  pill: { flexDirection: 'row', alignItems: 'center', gap: space[2], height: 48, paddingHorizontal: space[4], borderRadius: radius.pill, borderWidth: 1, borderColor: color.hairline, backgroundColor: color.surface },
  pillOn: { borderColor: color.navy, backgroundColor: color.cyanTint },
});

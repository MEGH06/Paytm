import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Bike, Car, CarTaxiFront, ChevronRight, ClipboardCheck, FileQuestion, HandCoins, HeartHandshake, HeartPulse, Landmark, PersonStanding, Ribbon, ShieldCheck, Stethoscope } from 'lucide-react-native';
import { ActionGrid, Card, LineAction, Pill, ScoreRing, T, TopBar, color, radius, space } from '@paytm-clone/ui';
import type { Protection } from '../../lib/intel';
import { useApi } from '../../lib/useApi';


export default function Insurance() {
  const insets = useSafeAreaInsets();
  const { data: p } = useApi<Protection>('/c/intel/protection');
  const high = p ? p.gaps.filter((g) => g.severity === 'high') : [];
  return (
    <View style={{ flex: 1, backgroundColor: color.bg, paddingTop: insets.top }}>
      <TopBar title="Insurance and Protection" onBack={() => router.back()} />
      <ScrollView contentContainerStyle={{ padding: space[4], gap: space[4], paddingBottom: insets.bottom + space[8] }}>
        {p ? (
          <Pressable onPress={() => router.push('/insurance/advisor')} style={styles.check}>
            <ScoreRing score={p.score} size={64} />
            <View style={{ flex: 1 }}>
              <T size="sm" weight="semibold" color={color.textSecondary}>
                Protection check
              </T>
              <T size="base" weight="semibold" style={{ marginTop: 2 }}>
                {high.length ? `${high.length} important gaps in your family's cover` : 'Your family is well covered'}
              </T>
              {high[0] ? (
                <View style={{ marginTop: space[2] }}>
                  <Pill label={high[0].title} tone="danger" />
                </View>
              ) : null}
            </View>
            <ChevronRight size={18} color={color.textMuted} />
          </Pressable>
        ) : null}
        <Card padded={false}>
          <View style={{ padding: space[5] }}>
            <T size="xl" weight="semibold" style={{ marginBottom: space[5] }}>
              Motor Insurance
            </T>
            <ActionGrid>
              <LineAction Icon={Car} label="Car" tint onPress={() => router.push({ pathname: '/insurance/motor', params: { type: 'car' } })} />
              <LineAction Icon={Bike} label="Bike" tint onPress={() => router.push({ pathname: '/insurance/motor', params: { type: 'bike' } })} />
              <LineAction Icon={CarTaxiFront} label="Taxi" tint onPress={() => router.push({ pathname: '/insurance/motor', params: { type: 'taxi' } })} />
              <LineAction Icon={PersonStanding} label="Personal Accident" tint onPress={() => router.push({ pathname: '/insurance/motor', params: { type: 'accident' } })} />
            </ActionGrid>
          </View>
          <Pressable style={styles.challan} onPress={() => router.push({ pathname: '/challan', params: { mode: 'challan' } })}>
            <T size="md" weight="medium" style={{ flex: 1 }}>
              Check your traffic challan
            </T>
            <ChevronRight size={18} color={color.text} />
          </Pressable>
        </Card>

        <Card>
          <T size="xl" weight="semibold" style={{ marginBottom: space[5] }}>
            Health Insurance
          </T>
          <ActionGrid>
            <LineAction Icon={HeartPulse} label="Health" tint onPress={() => router.push('/insurance/health')} />
            <LineAction Icon={HeartHandshake} label="Super Top-Up" tint onPress={() => router.push({ pathname: '/insurance/cover', params: { type: 'topup' } })} />
            <LineAction Icon={Ribbon} label="Cancer Care" tint onPress={() => router.push({ pathname: '/insurance/cover', params: { type: 'cancer' } })} />
            <LineAction Icon={Stethoscope} label="Critical Illness" tint onPress={() => router.push({ pathname: '/insurance/cover', params: { type: 'critical' } })} />
          </ActionGrid>
        </Card>

        <Card>
          <T size="xl" weight="semibold" style={{ marginBottom: space[4] }}>
            For your policies and claims help
          </T>
          <View style={{ flexDirection: 'row' }}>
            <Pressable style={styles.help} onPress={() => router.push('/insurance/policies')}>
              <T size="base" weight="medium" style={{ flex: 1 }}>
                My Policies & Plans
              </T>
              <ShieldCheck size={30} color={color.navy} strokeWidth={1.5} />
            </Pressable>
            <View style={styles.vDivider} />
            <Pressable style={styles.help} onPress={() => router.push('/bills/insurance-premium')}>
              <T size="base" weight="medium" style={{ flex: 1 }}>
                Pay Premium
              </T>
              <HandCoins size={30} color={color.navy} strokeWidth={1.5} />
            </Pressable>
          </View>
          <View style={styles.hDivider} />
          <View style={{ flexDirection: 'row' }}>
            <Pressable style={styles.help} onPress={() => router.push('/insurance/claim')}>
              <T size="base" weight="medium" style={{ flex: 1 }}>
                Claim Assistant
              </T>
              <ClipboardCheck size={30} color={color.navy} strokeWidth={1.5} />
            </Pressable>
            <View style={styles.vDivider} />
            <Pressable style={styles.help} onPress={() => router.push('/insurance/covered')}>
              <T size="base" weight="medium" style={{ flex: 1 }}>
                Is It Covered?
              </T>
              <FileQuestion size={30} color={color.navy} strokeWidth={1.5} />
            </Pressable>
          </View>
          <View style={styles.hDivider} />
          <Pressable style={styles.help} onPress={() => router.push('/insurance/schemes')}>
            <T size="base" weight="medium" style={{ flex: 1 }}>
              Government schemes · PMJJBY, PMSBY, PM-JAY
            </T>
            <Landmark size={26} color={color.navy} strokeWidth={1.5} />
          </Pressable>
        </Card>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  challan: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#EEF1F8', paddingHorizontal: space[5], height: 52, borderBottomLeftRadius: radius.xl, borderBottomRightRadius: radius.xl },
  help: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space[2], paddingVertical: space[2] },
  vDivider: { width: 1, backgroundColor: color.hairline, marginHorizontal: space[4] },
  hDivider: { height: 1, backgroundColor: color.hairline, marginVertical: space[3] },
  check: { flexDirection: 'row', alignItems: 'center', gap: space[4], padding: space[4], borderRadius: radius.xl, backgroundColor: color.surface },
});

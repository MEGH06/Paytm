import React, { useMemo, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, ChevronDown, ChevronRight, CircleCheck, Download, Landmark } from 'lucide-react-native';
import { Avatar, Divider, T, api, color, dayLabel, inr, radius, shadow, space, time12 } from '@paytm-clone/ui';
import type { MerchantPayment, Settlement } from '@paytm-clone/ui';
import { useApi } from '../lib/useApi';
import { useSoundbox } from '../lib/soundbox';

const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export default function Payments() {
  const params = useLocalSearchParams<{ tab?: string; day?: string }>();
  const insets = useSafeAreaInsets();
  const { home } = useSoundbox();
  const [tab, setTab] = useState<'payments' | 'settlements'>(params.tab === 'settlements' ? 'settlements' : 'payments');
  const days = useMemo(() => Array.from({ length: 7 }).map((_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - i);
    return d;
  }), []);
  const [day, setDay] = useState(params.day === 'yesterday' ? 1 : 0);
  const pay = useApi<{ payments: MerchantPayment[]; total: number; count: number }>(`/m/payments?date=${ymd(days[day])}`, { pollMs: 3000 });
  const st = useApi<{ settlements: Settlement[]; available: number; availableCount: number; bankLabel: string }>('/m/settlements', { pollMs: 3000 });
  const [settling, setSettling] = useState(false);

  const daySettlement = st.data?.settlements.find((s) => s.date === ymd(days[day]));
  const isToday = day === 0;

  const settleNow = async () => {
    setSettling(true);
    try {
      const r = await api.post<{ settlement: Settlement }>('/m/settle-now');
      const msg = `${inr(r.settlement.net)} sent to ${st.data?.bankLabel}. UTR ${r.settlement.utr}`;
      if (Platform.OS === 'web') console.log(msg);
      else Alert.alert('Settled', msg);
      st.reload();
      pay.reload();
    } catch (e: any) {
      if (Platform.OS !== 'web') Alert.alert('Could not settle', e.message);
    } finally {
      setSettling(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: color.surface }}>
      <View style={[styles.top, { paddingTop: insets.top + space[1] }]}>
        <Pressable onPress={() => router.back()} hitSlop={8} style={{ padding: space[2] }}>
          <ArrowLeft size={24} color={color.text} strokeWidth={1.75} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <T size="xs" weight="semibold" color={color.textSecondary}>
            DAILY ONCE PAYMENT SETTLEMENT IN
          </T>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Landmark size={14} color={color.navy} />
            <T size="md" weight="semibold">
              {home?.merchant.bankLabel || 'Bank account'}
            </T>
            <ChevronRight size={14} color={color.text} />
          </View>
        </View>
        <Pressable hitSlop={8} style={{ padding: space[2] }} onPress={() => router.push('/statement')}>
          <Download size={22} color={color.text} strokeWidth={1.75} />
        </Pressable>
      </View>

      <View style={styles.segment}>
        {(['payments', 'settlements'] as const).map((t) => (
          <Pressable key={t} onPress={() => setTab(t)} style={[styles.segBtn, tab === t && styles.segOn]}>
            <T size="md" weight={tab === t ? 'semibold' : 'medium'} color={tab === t ? color.navy : color.textSecondary}>
              {t === 'payments' ? 'Payments' : 'Bank Settlements'}
            </T>
          </Pressable>
        ))}
      </View>

      {tab === 'payments' ? (
        <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + space[8] }} stickyHeaderIndices={[0]}>
          <View style={{ backgroundColor: color.surface }}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space[2], paddingHorizontal: space[4], paddingVertical: space[3] }}>
              {days.map((d, i) => (
                <Pressable key={i} onPress={() => setDay(i)} style={[styles.filter, i === day && styles.filterOn]}>
                  <T size="sm" weight={i === day ? 'semibold' : 'medium'} color={i === day ? color.navy : color.text}>
                    {i === 0 ? 'Today' : i === 1 ? 'Yesterday' : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                  </T>
                </Pressable>
              ))}
              <View style={styles.filter}>
                <T size="sm" weight="medium">
                  Payment Source
                </T>
                <ChevronDown size={14} color={color.text} />
              </View>
            </ScrollView>
          </View>

          <View style={{ paddingHorizontal: space[4], flexDirection: 'row', alignItems: 'center', marginTop: space[1] }}>
            <T size="base" weight="semibold" style={{ flex: 1 }}>
              {dayLabel(days[day])}
            </T>
          </View>

          {/* Settlement summary */}
          <View style={styles.summary}>
            <T size="base" weight="semibold">
              Settlement Summary
            </T>
            <T size="sm" color={color.textSecondary}>
              Total Payments: {pay.data?.count ?? '—'}
            </T>
            <View style={{ flexDirection: 'row', marginTop: space[4] }}>
              <Stat label="Collection" value={inr(pay.data?.total ?? 0)} />
              <Stat label="Deduction" value={inr(daySettlement?.deduction ?? 0)} />
              <Stat label="Net Settlement" value={inr((pay.data?.total ?? 0) - (daySettlement?.deduction ?? 0))} />
            </View>
            {daySettlement?.status === 'settled' ? (
              <View style={styles.settledRow}>
                <View style={{ flex: 1 }}>
                  <T size="md" weight="medium">
                    Settled at {time12(new Date(daySettlement.settledAt!))}, {dayLabel(daySettlement.settledAt!).replace('Today, ', '')}
                  </T>
                  <T size="xs" color={color.textSecondary}>
                    UTR: {daySettlement.utr}
                  </T>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    <T size="md" weight="semibold" tabular>
                      {inr(daySettlement.net)}
                    </T>
                    <CircleCheck size={16} color="#FFFFFF" fill={color.success} />
                  </View>
                </View>
              </View>
            ) : null}
            {isToday && (st.data?.available ?? 0) > 0 ? (
              <View style={styles.available}>
                <View style={{ flex: 1 }}>
                  <T size="md" weight="semibold">
                    Available for Settlement
                  </T>
                  <T size="xs" color={color.textSecondary}>
                    Will be settled by 10 AM tomorrow
                  </T>
                </View>
                <T size="md" weight="semibold" tabular style={{ marginRight: space[3] }}>
                  {inr(st.data!.available)}
                </T>
                <Pressable style={styles.settleBtn} onPress={settleNow} disabled={settling}>
                  <T size="sm" weight="semibold" color="#FFFFFF">
                    {settling ? 'Settling' : 'Settle Now'}
                  </T>
                </Pressable>
              </View>
            ) : null}
          </View>

          <T size="md" weight="semibold" color={color.textSecondary} style={{ paddingHorizontal: space[4], marginTop: space[5], marginBottom: space[2] }}>
            Total {inr(pay.data?.total ?? 0)} from {pay.data?.count ?? 0} Payments
          </T>
          {(pay.data?.payments || []).map((p, i, arr) => (
            <View key={p.id}>
              <Pressable style={({ pressed }) => [styles.row, pressed && { backgroundColor: color.surfaceSunken }]} onPress={() => router.push({ pathname: '/payment/[id]', params: { id: p.id } })}>
                <Avatar name={p.payerName} size={40} />
                <View style={{ flex: 1, marginLeft: space[3] }}>
                  <T size="base" weight="medium" numberOfLines={1}>
                    {p.payerName}
                  </T>
                  <T size="sm" color={color.textSecondary} numberOfLines={1}>
                    {time12(new Date(p.createdAt))} · {p.payerVpa}
                  </T>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <T size="base" weight="semibold" tabular>
                    {inr(p.amount)}
                  </T>
                  <T size="xs" color={p.settlementId ? color.success : color.warning}>
                    {p.settlementId ? 'Settled' : 'To be settled'}
                  </T>
                </View>
              </Pressable>
              {i < arr.length - 1 ? <Divider inset={68} /> : null}
            </View>
          ))}
          {pay.data && pay.data.count === 0 ? (
            <T size="md" color={color.textSecondary} align="center" style={{ padding: space[8] }}>
              No payments on this day
            </T>
          ) : null}
        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={{ padding: space[4], paddingBottom: insets.bottom + space[8], gap: space[3] }}>
          {(st.data?.available ?? 0) > 0 ? (
            <View style={[styles.available, { marginTop: 0, borderRadius: radius.lg }]}>
              <View style={{ flex: 1 }}>
                <T size="md" weight="semibold">
                  Available for Settlement
                </T>
                <T size="xs" color={color.textSecondary}>
                  {st.data!.availableCount} payments · auto-settles 10 AM tomorrow
                </T>
              </View>
              <T size="md" weight="semibold" tabular style={{ marginRight: space[3] }}>
                {inr(st.data!.available)}
              </T>
              <Pressable style={styles.settleBtn} onPress={settleNow} disabled={settling}>
                <T size="sm" weight="semibold" color="#FFFFFF">
                  {settling ? 'Settling' : 'Settle Now'}
                </T>
              </Pressable>
            </View>
          ) : null}
          {(st.data?.settlements || []).map((s) => (
            <View key={s.id} style={styles.stCard}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <T size="base" weight="semibold">
                  Payments of {dayLabel(s.date + 'T12:00:00').replace('Today, ', 'today, ')}
                </T>
                <T size="base" weight="semibold" tabular>
                  {inr(s.net)}
                </T>
              </View>
              <T size="sm" color={color.textSecondary} style={{ marginTop: 2 }}>
                {s.count} payments · collection {inr(s.collection)}
                {s.deduction ? ` · Soundbox rental ${inr(s.deduction)}` : ''}
              </T>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: space[2] }}>
                {s.status === 'settled' ? <CircleCheck size={14} color="#FFFFFF" fill={color.success} /> : null}
                <T size="xs" color={s.status === 'settled' ? color.success : color.warning}>
                  {s.status === 'settled' ? `Settled ${dayLabel(s.settledAt!)} ${time12(new Date(s.settledAt!))} · UTR ${s.utr}` : 'Scheduled for 10:00 AM'}
                </T>
              </View>
            </View>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1 }}>
      <T size="sm" color={color.textSecondary}>
        {label}
      </T>
      <T size="lg" weight="semibold" tabular>
        {value}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space[2], paddingBottom: space[2] },
  segment: { flexDirection: 'row', marginHorizontal: space[4], borderRadius: radius.sm, backgroundColor: color.surfaceSunken, padding: 3 },
  segBtn: { flex: 1, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 6 },
  segOn: { backgroundColor: color.surface, ...shadow.card },
  filter: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 32, paddingHorizontal: space[3], borderRadius: radius.pill, borderWidth: 1, borderColor: color.hairline },
  filterOn: { borderColor: color.navy, backgroundColor: color.cyanTint },
  summary: { marginHorizontal: space[4], marginTop: space[3], padding: space[4], borderRadius: radius.lg, borderWidth: 1, borderColor: color.hairline },
  settledRow: { flexDirection: 'row', alignItems: 'center', marginTop: space[4], padding: space[3], borderRadius: radius.sm, borderWidth: 1, borderColor: color.hairline },
  available: { flexDirection: 'row', alignItems: 'center', marginTop: space[3], padding: space[3], borderRadius: radius.sm, backgroundColor: color.cyanTint },
  settleBtn: { height: 32, paddingHorizontal: space[3], borderRadius: radius.pill, backgroundColor: color.cyan, justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space[4], paddingVertical: space[3] },
  stCard: { padding: space[4], borderRadius: radius.lg, backgroundColor: color.surface, borderWidth: 1, borderColor: color.hairline },
});

import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { JodMark, T, color, radius, rs, space, useJodData } from '@paytm-clone/ui';

type Overview = { opportunities: { id: string; status: string; thinking: string | null }[]; orders: { id: string; status: string }[]; metrics: { salesPaise: number; orders: number } };

/** Paytm Jod on merchant home: what the business agent is doing right now. */
export function JodBusinessCard() {
  const { data } = useJodData<Overview>('/jod/m/overview', () => true);
  const active = data?.opportunities.filter((o) => !['AGREED', 'ORDERED', 'REJECTED', 'EXPIRED', 'TERMINATED', 'RELEASED', 'FAILED'].includes(o.status)).length || 0;
  const approve = data?.opportunities.filter((o) => o.status === 'AWAITING_MERCHANT_APPROVAL').length || 0;
  const prep = data?.orders.filter((o) => ['CONFIRMED', 'PREPARING', 'OUT_FOR_DELIVERY'].includes(o.status)).length || 0;
  const live = data?.opportunities.some((o) => o.thinking);
  return (
    <Pressable onPress={() => router.push('/jod')} style={({ pressed }) => [styles.card, pressed && { opacity: 0.92 }]}>
      <View style={styles.head}>
        <View style={styles.mark}>
          <JodMark size={20} />
        </View>
        <View style={{ flex: 1 }}>
          <T size="base" weight="semibold" color="#FFFFFF">
            My Business Agent
          </T>
          <T size="sm" color="rgba(255,255,255,0.8)" numberOfLines={1}>
            {approve ? `${approve} deal${approve > 1 ? 's' : ''} need your approval` : live ? 'Negotiating with a customer agent now…' : active ? `${active} negotiation${active > 1 ? 's' : ''} in progress` : 'Paytm Jod · finds and negotiates orders for you'}
          </T>
        </View>
        <ChevronRight size={18} color="#FFFFFF" />
      </View>
      <View style={styles.row}>
        <Stat k="Requests" v={String(data?.opportunities.length ?? '—')} />
        <Stat k="To prepare" v={String(prep)} />
        <Stat k="Jod sales" v={data ? rs(data.metrics.salesPaise) : '—'} />
      </View>
    </Pressable>
  );
}

function Stat({ k, v }: { k: string; v: string }) {
  return (
    <View style={{ flex: 1 }}>
      <T size="md" weight="bold" color="#FFFFFF" tabular>
        {v}
      </T>
      <T size="xs" color="rgba(255,255,255,0.7)">
        {k}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: color.navy, borderRadius: radius.xl, padding: space[4], gap: space[3] },
  head: { flexDirection: 'row', alignItems: 'center', gap: space[3] },
  mark: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', paddingTop: space[3], borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: 'rgba(255,255,255,0.2)' },
});

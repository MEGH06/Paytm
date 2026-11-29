import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Hotel, Star } from 'lucide-react-native';
import { Button, Card, FlowScreen, KeyValue, T, api, color, inr, radius, space } from '@paytm-clone/ui';
import type { Txn } from '@paytm-clone/ui';
import { useApi } from '../../lib/useApi';
import { usePinPay } from '../../lib/usePinPay';

type R = { id: string; title: string; sub?: string; dep?: string; arr?: string; dur?: string; stops?: string; board?: string; fare?: number; fares?: Record<string, number>; rating?: number; booked?: number[] };

export default function TravelResults() {
  const p = useLocalSearchParams<{ mode: 'train' | 'flight' | 'bus' | 'hotel'; from: string; to: string; date: string; cls: string; pax: string }>();
  const { data } = useApi<{ results: R[] }>(`/c/travel/search?mode=${p.mode}`);
  const [sel, setSel] = useState<R | null>(null);
  const [seats, setSeats] = useState<number[]>([]);
  const pin = usePinPay();
  const pax = Number(p.pax) || 1;

  const fareOf = (r: R) => (r.fares ? r.fares[p.cls] ?? Object.values(r.fares)[0] : r.fare || 0);
  const total = sel ? (p.mode === 'bus' ? seats.length : p.mode === 'hotel' ? 3 : pax) * fareOf(sel) : 0;

  const book = () =>
    sel &&
    pin.start({
      amount: total,
      payee: sel.title,
      run: (accountId) =>
        api.post<{ txn: Txn; coins: number }>('/c/travel/book', {
          mode: p.mode,
          title: p.mode === 'hotel' ? sel.title : `${sel.title}${sel.sub ? ' ' + sel.sub : ''}`,
          amount: total,
          accountId,
          note: p.mode === 'hotel' ? `${p.from} · 3 nights from ${p.date}` : `${p.from} → ${p.to} · ${p.date}${p.mode === 'bus' ? ` · seats ${seats.map((s) => s + 1).join(', ')}` : ''}`,
        }),
    });

  const title = p.mode === 'train' ? 'Trains' : p.mode === 'flight' ? 'Flights' : p.mode === 'bus' ? 'Buses' : 'Hotels';
  const subtitle = p.mode === 'hotel' ? `${p.from} · ${p.date} · 3 nights` : `${p.from} → ${p.to} · ${p.date}`;

  // bus seat selection step
  if (p.mode === 'bus' && sel) {
    return (
      <FlowScreen
        title={sel.title}
        subtitle={`${sel.sub} · ${sel.dep} → ${sel.arr}`}
        onBack={() => setSel(null)}
        footer={<Button title={seats.length ? `Book ${seats.length} seat${seats.length > 1 ? 's' : ''} · ${inr(total)}` : 'Select your seats'} disabled={!seats.length} onPress={book} />}
      >
        <Card>
          <T size="lg" weight="semibold">
            Select Your Seat
          </T>
          <View style={{ flexDirection: 'row', gap: space[4], marginVertical: space[3] }}>
            <Legend tint="#FFFFFF" label="Available" />
            <Legend tint={color.cyan} label="Selected" />
            <Legend tint="#D5D9E0" label="Booked" />
          </View>
          <View style={styles.seats}>
            {Array.from({ length: 32 }).map((_, i) => {
              const booked = sel.booked?.includes(i);
              const on = seats.includes(i);
              return (
                <Pressable
                  key={i}
                  disabled={booked}
                  onPress={() => setSeats((s) => (on ? s.filter((x) => x !== i) : s.length < 6 ? [...s, i] : s))}
                  style={[styles.seat, i % 4 === 1 && { marginRight: space[6] }, booked && styles.seatBooked, on && styles.seatOn]}
                >
                  <T size="xs" weight="semibold" color={on ? '#FFFFFF' : booked ? color.textMuted : color.navy}>
                    {String.fromCharCode(65 + Math.floor(i / 4))}
                    {(i % 4) + 1}
                  </T>
                </Pressable>
              );
            })}
          </View>
          <T size="xs" color={color.textMuted} style={{ marginTop: space[3] }}>
            Boarding at {sel.board} · {inr(fareOf(sel))} per seat
          </T>
        </Card>
        {pin.sheet}
      </FlowScreen>
    );
  }

  return (
    <FlowScreen
      title={title}
      subtitle={subtitle}
      onBack={() => router.back()}
      footer={sel && p.mode !== 'bus' ? <Button title={`Book · ${inr(total)}`} onPress={book} /> : undefined}
    >
      {(data?.results || []).map((r) => {
        const on = sel?.id === r.id;
        return (
          <Pressable key={r.id} onPress={() => setSel(r)}>
            <Card style={[on && { borderWidth: 2, borderColor: color.navy }]}>
              {p.mode === 'hotel' ? (
                <View style={{ flexDirection: 'row', gap: space[4] }}>
                  <View style={styles.thumb}>
                    <Hotel size={30} color="#FFFFFF" strokeWidth={1.5} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <T size="base" weight="semibold">
                      {r.title}
                    </T>
                    <T size="sm" color={color.textSecondary}>
                      {r.sub}
                    </T>
                    <View style={styles.rating}>
                      <Star size={12} color="#FFFFFF" fill="#FFFFFF" />
                      <T size="xs" weight="semibold" color="#FFFFFF">
                        {r.rating}
                      </T>
                    </View>
                    <T size="lg" weight="bold" tabular style={{ marginTop: space[2] }}>
                      {inr(r.fare || 0)}
                      <T size="sm" color={color.textSecondary}>
                        {' '}
                        / night
                      </T>
                    </T>
                  </View>
                </View>
              ) : (
                <>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <View style={{ flex: 1 }}>
                      <T size="base" weight="semibold">
                        {r.title}
                      </T>
                      {r.sub ? (
                        <T size="sm" color={color.textSecondary}>
                          {r.sub}
                        </T>
                      ) : null}
                    </View>
                    <T size="lg" weight="bold" tabular>
                      {inr(fareOf(r))}
                    </T>
                  </View>
                  <View style={styles.times}>
                    <T size="xl" weight="semibold" tabular>
                      {r.dep}
                    </T>
                    <View style={{ flex: 1, alignItems: 'center' }}>
                      <T size="xs" color={color.textSecondary}>
                        {r.dur || ''}
                      </T>
                      <View style={styles.rule} />
                      <T size="xs" color={color.textSecondary}>
                        {r.stops || (p.mode === 'train' ? `Class ${p.cls}` : 'Seats available')}
                      </T>
                    </View>
                    <T size="xl" weight="semibold" tabular>
                      {r.arr}
                    </T>
                  </View>
                </>
              )}
            </Card>
          </Pressable>
        );
      })}
      {sel && p.mode !== 'bus' ? (
        <Card>
          <KeyValue k={p.mode === 'hotel' ? 'Stay' : 'Travellers'} v={p.mode === 'hotel' ? '3 nights · 1 room' : `${pax} adult${pax > 1 ? 's' : ''}`} />
          <KeyValue k="Total" v={inr(total)} strong />
        </Card>
      ) : null}
      {pin.sheet}
    </FlowScreen>
  );
}

function Legend({ tint, label }: { tint: string; label: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <View style={{ width: 14, height: 14, borderRadius: 3, borderWidth: 1, borderColor: '#B6BBC6', backgroundColor: tint }} />
      <T size="xs" color={color.textSecondary}>
        {label}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  times: { flexDirection: 'row', alignItems: 'center', gap: space[3], marginTop: space[3] },
  rule: { height: 1, alignSelf: 'stretch', backgroundColor: color.hairline, marginVertical: 4 },
  thumb: { width: 96, height: 96, borderRadius: radius.md, backgroundColor: '#3E8FB0', alignItems: 'center', justifyContent: 'center' },
  rating: { flexDirection: 'row', alignItems: 'center', gap: 3, alignSelf: 'flex-start', backgroundColor: color.success, borderRadius: 4, paddingHorizontal: 6, paddingVertical: 1, marginTop: space[1] },
  seats: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2], justifyContent: 'center' },
  seat: { width: 48, height: 40, borderRadius: 6, borderWidth: 1, borderColor: color.navy, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF' },
  seatBooked: { backgroundColor: '#E4E7EC', borderColor: '#D5D9E0' },
  seatOn: { backgroundColor: color.cyan, borderColor: color.cyan },
});

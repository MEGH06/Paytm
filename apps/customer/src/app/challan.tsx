import React, { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Check, ChevronRight, CircleParking, TrafficCone } from 'lucide-react-native';
import { Button, Card, FlowScreen, KeyValue, PillTabs, T, api, color, dateLabel, inr, radius, space } from '@paytm-clone/ui';
import type { Txn } from '@paytm-clone/ui';
import { useApi } from '../lib/useApi';
import { usePinPay } from '../lib/usePinPay';

type Ch = { id: string; offence: string; date: string; place: string; amount: number };
const LOTS = ['Connaught Place, Delhi', 'Phoenix Marketcity, Mumbai', 'Select Citywalk, Saket', 'Brigade Road, Bengaluru'];

export default function Challan() {
  const params = useLocalSearchParams<{ mode?: 'challan' | 'parking' }>();
  const [mode, setMode] = useState<'hub' | 'challan' | 'parking'>(params.mode || 'hub');
  const [num, setNum] = useState('DL10AB1234');
  const [searched, setSearched] = useState(false);
  const [sel, setSel] = useState<string[]>([]);
  const [lot, setLot] = useState(LOTS[0]);
  const [hours, setHours] = useState(2);
  const list = useApi<{ challans: Ch[] }>(searched ? `/c/challans?number=${num}` : null);
  const pin = usePinPay();
  const chosen = (list.data?.challans || []).filter((c) => sel.includes(c.id));
  const total = chosen.reduce((s, c) => s + c.amount, 0);
  const parkFee = 30 + hours * 20;

  if (mode === 'hub')
    return (
      <FlowScreen title="Traffic & Parking" onBack={() => router.back()}>
        {[
          { key: 'challan' as const, title: 'Traffic Challan', sub: 'Check & pay challan', Icon: TrafficCone, tint: color.danger },
          { key: 'parking' as const, title: 'Parking', sub: 'Find & pay for parking', Icon: CircleParking, tint: color.navy },
        ].map((x) => (
          <Pressable key={x.key} onPress={() => setMode(x.key)}>
            <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space[4] }}>
              <x.Icon size={32} color={x.tint} strokeWidth={1.5} />
              <View style={{ flex: 1 }}>
                <T size="base" weight="semibold">
                  {x.title}
                </T>
                <T size="sm" color={color.textSecondary}>
                  {x.sub}
                </T>
              </View>
              <ChevronRight size={18} color={color.textMuted} />
            </Card>
          </Pressable>
        ))}
      </FlowScreen>
    );

  if (mode === 'parking')
    return (
      <FlowScreen
        title="Book Parking"
        onBack={() => setMode('hub')}
        footer={
          <Button
            title={`Pay & Book · ${inr(parkFee)}`}
            onPress={() =>
              pin.start({
                amount: parkFee,
                payee: lot,
                run: (accountId) => api.post<{ txn: Txn; coins: number }>('/c/parking/book', { location: lot, hours, vehicle: num, amount: parkFee, accountId }),
              })
            }
          />
        }
      >
        <T size="sm" color={color.textSecondary}>
          Select location
        </T>
        <PillTabs tabs={LOTS.map((l) => ({ key: l, label: l }))} value={lot} onChange={setLot} />
        <Card>
          <KeyValue k="Vehicle" v={num} />
          <View style={styles.hours}>
            <T size="md" style={{ flex: 1 }}>
              Duration
            </T>
            {[1, 2, 4, 8].map((h) => (
              <Pressable key={h} onPress={() => setHours(h)} style={[styles.chip, hours === h && styles.chipOn]}>
                <T size="sm" weight={hours === h ? 'semibold' : 'regular'}>
                  {h} h
                </T>
              </Pressable>
            ))}
          </View>
          <KeyValue k="Amount (illustrative)" v={inr(parkFee)} strong />
        </Card>
        {pin.sheet}
      </FlowScreen>
    );

  return (
    <FlowScreen
      title="Check Traffic Challan"
      onBack={() => setMode('hub')}
      footer={
        !searched ? (
          <Button title="Check Challan" disabled={num.length < 8} onPress={() => setSearched(true)} />
        ) : (
          <Button
            title={total ? `Pay ${inr(total)}` : 'Select challans to pay'}
            disabled={!total}
            onPress={() =>
              pin.start({
                amount: total,
                payee: 'Delhi Traffic Police',
                run: (accountId) => api.post<{ txn: Txn; coins: number }>('/c/challans/pay', { ids: sel, number: num, amount: total, accountId }),
              })
            }
          />
        )
      }
    >
      <Card>
        <T size="sm" color={color.textSecondary}>
          Enter Vehicle Number
        </T>
        <TextInput
          value={num}
          onChangeText={(t) => {
            setNum(t.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10));
            setSearched(false);
            setSel([]);
          }}
          style={styles.input}
        />
      </Card>
      {searched ? (
        <>
          <T size="base" weight="semibold">
            Pending Challans
          </T>
          {(list.data?.challans || []).map((c) => {
            const on = sel.includes(c.id);
            return (
              <Pressable key={c.id} onPress={() => setSel((s) => (on ? s.filter((x) => x !== c.id) : [...s, c.id]))}>
                <Card style={{ flexDirection: 'row', gap: space[3] }}>
                  <View style={[styles.box, on && styles.boxOn]}>{on ? <Check size={14} color="#FFFFFF" strokeWidth={3} /> : null}</View>
                  <View style={{ flex: 1 }}>
                    <T size="base" weight="semibold">
                      Challan #{c.id}
                    </T>
                    <T size="sm" color={color.textSecondary}>
                      {c.offence} · {dateLabel(c.date)}
                    </T>
                    <T size="xs" color={color.textMuted}>
                      {c.place}
                    </T>
                  </View>
                  <T size="base" weight="semibold" tabular>
                    {inr(c.amount)}
                  </T>
                </Card>
              </Pressable>
            );
          })}
        </>
      ) : null}
      {pin.sheet}
    </FlowScreen>
  );
}

const styles = StyleSheet.create({
  input: { marginTop: space[2], height: 52, borderRadius: radius.sm, borderWidth: 1, borderColor: '#C9CDD6', paddingHorizontal: space[3], fontFamily: 'Inter_600SemiBold', fontSize: 18, letterSpacing: 1, color: color.text },
  box: { width: 22, height: 22, borderRadius: 5, borderWidth: 2, borderColor: '#B6BBC6', alignItems: 'center', justifyContent: 'center', marginTop: 2 },
  boxOn: { backgroundColor: color.navy, borderColor: color.navy },
  hours: { flexDirection: 'row', alignItems: 'center', gap: space[2], marginVertical: space[3] },
  chip: { height: 32, paddingHorizontal: space[3], borderRadius: radius.pill, borderWidth: 1, borderColor: color.hairline, justifyContent: 'center' },
  chipOn: { borderColor: color.navy, backgroundColor: color.cyanTint },
});

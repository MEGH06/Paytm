import React, { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { ArrowUpDown, Bus, CalendarDays, Hotel, Plane, TrainFront, Users } from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import { Button, Card, FlowScreen, SegTabs, T, color, radius, space } from '@paytm-clone/ui';

type Mode = 'train' | 'flight' | 'bus' | 'hotel';
const MODES: { key: Mode; label: string; Icon: LucideIcon }[] = [
  { key: 'train', label: 'Train', Icon: TrainFront },
  { key: 'flight', label: 'Flight', Icon: Plane },
  { key: 'bus', label: 'Bus', Icon: Bus },
  { key: 'hotel', label: 'Hotel', Icon: Hotel },
];
const DEFAULTS: Record<Mode, { from: string; to: string }> = {
  train: { from: 'New Delhi (NDLS)', to: 'Mumbai Central (BCT)' },
  flight: { from: 'Delhi (DEL)', to: 'Mumbai (BOM)' },
  bus: { from: 'Delhi', to: 'Jaipur' },
  hotel: { from: 'Goa', to: '' },
};
const nextDate = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
};

export default function Travel() {
  const params = useLocalSearchParams<{ mode?: Mode }>();
  const [mode, setMode] = useState<Mode>(params.mode || 'train');
  const [trip, setTrip] = useState<'one' | 'round'>('one');
  const [from, setFrom] = useState(DEFAULTS[mode].from);
  const [to, setTo] = useState(DEFAULTS[mode].to);
  const [day, setDay] = useState(7);
  const [cls, setCls] = useState('3A');
  const [pax, setPax] = useState(1);

  const pick = (m: Mode) => {
    setMode(m);
    setFrom(DEFAULTS[m].from);
    setTo(DEFAULTS[m].to);
  };
  const search = () => router.push({ pathname: '/travel/[mode]', params: { mode, from, to, date: nextDate(day), cls, pax: String(pax) } });

  return (
    <FlowScreen title="Paytm Travel" subtitle="Hotels in partnership with Agoda" onBack={() => router.back()} footer={<Button title={mode === 'hotel' ? 'Search Hotels' : mode === 'train' ? 'Search Trains' : mode === 'flight' ? 'Search Flights' : 'Search Buses'} onPress={search} />}>
      <Card>
        <View style={{ flexDirection: 'row' }}>
          {MODES.map((m) => (
            <Pressable key={m.key} onPress={() => pick(m.key)} style={styles.mode}>
              <View style={[styles.modeIcon, mode === m.key && styles.modeOn]}>
                <m.Icon size={24} color={mode === m.key ? '#FFFFFF' : color.navy} strokeWidth={1.6} />
              </View>
              <T size="sm" weight={mode === m.key ? 'semibold' : 'medium'}>
                {m.label}
              </T>
            </Pressable>
          ))}
        </View>
      </Card>

      <Card>
        <T size="lg" weight="semibold" style={{ marginBottom: space[4] }}>
          {mode === 'train' ? 'Book Train Tickets' : mode === 'flight' ? 'Flights' : mode === 'bus' ? 'Buses' : 'Hotels'}
        </T>
        {mode === 'flight' ? (
          <View style={{ marginBottom: space[4] }}>
            <SegTabs tabs={[{ key: 'one', label: 'One Way' }, { key: 'round', label: 'Round Trip' }]} value={trip} onChange={setTrip} />
          </View>
        ) : null}
        <Field label={mode === 'hotel' ? 'City, area or hotel' : 'From'} value={from} onChange={setFrom} />
        {mode !== 'hotel' ? (
          <>
            <Pressable
              style={styles.swap}
              onPress={() => {
                setFrom(to);
                setTo(from);
              }}
            >
              <ArrowUpDown size={16} color={color.navy} />
            </Pressable>
            <Field label="To" value={to} onChange={setTo} />
          </>
        ) : null}
        <T size="xs" color={color.textSecondary} style={{ marginTop: space[3] }}>
          {mode === 'hotel' ? 'Check-in' : mode === 'flight' ? 'Departure' : 'Date'}
        </T>
        <View style={{ flexDirection: 'row', gap: space[2], marginTop: space[2] }}>
          {[1, 2, 7].map((n) => (
            <Pressable key={n} onPress={() => setDay(n)} style={[styles.chip, day === n && styles.chipOn]}>
              <CalendarDays size={14} color={color.navy} />
              <T size="sm" weight={day === n ? 'semibold' : 'regular'}>
                {nextDate(n)}
              </T>
            </Pressable>
          ))}
        </View>
        {mode === 'train' ? (
          <>
            <T size="xs" color={color.textSecondary} style={{ marginTop: space[4] }}>
              Class
            </T>
            <View style={{ flexDirection: 'row', gap: space[2], marginTop: space[2] }}>
              {['SL', '3A', '2A', '1A'].map((c) => (
                <Pressable key={c} onPress={() => setCls(c)} style={[styles.chip, cls === c && styles.chipOn]}>
                  <T size="sm" weight={cls === c ? 'semibold' : 'regular'}>
                    {c === 'SL' ? 'Sleeper (SL)' : c}
                  </T>
                </Pressable>
              ))}
            </View>
          </>
        ) : null}
        <View style={styles.pax}>
          <Users size={18} color={color.navy} />
          <T size="md" style={{ flex: 1 }}>
            {mode === 'hotel' ? `${pax + 1} Adults · 1 Room` : `${pax} ${mode === 'bus' ? 'Seat' : 'Adult'}${pax > 1 ? 's' : ''}`}
          </T>
          <Pressable onPress={() => setPax((p) => Math.max(1, p - 1))} style={styles.step}>
            <T size="lg">−</T>
          </Pressable>
          <Pressable onPress={() => setPax((p) => Math.min(6, p + 1))} style={styles.step}>
            <T size="lg">+</T>
          </Pressable>
        </View>
      </Card>
    </FlowScreen>
  );
}

function Field({ label, value, onChange }: { label: string; value: string; onChange: (s: string) => void }) {
  return (
    <View style={styles.field}>
      <T size="xs" color={color.textSecondary}>
        {label}
      </T>
      <TextInput value={value} onChangeText={onChange} style={styles.input} />
    </View>
  );
}

const styles = StyleSheet.create({
  mode: { flex: 1, alignItems: 'center', gap: space[2] },
  modeIcon: { width: 52, height: 52, borderRadius: 26, backgroundColor: color.cyanTint, alignItems: 'center', justifyContent: 'center' },
  modeOn: { backgroundColor: color.navy },
  field: { borderWidth: 1, borderColor: '#D5D9E0', borderRadius: radius.sm, paddingHorizontal: space[3], paddingTop: space[2], paddingBottom: space[1] },
  input: { fontFamily: 'Inter_600SemiBold', fontSize: 16, color: color.text, paddingVertical: 4 },
  swap: { alignSelf: 'flex-end', width: 32, height: 32, borderRadius: 16, backgroundColor: color.cyanTint, alignItems: 'center', justifyContent: 'center', marginVertical: -space[2], marginRight: space[4], zIndex: 2 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 36, paddingHorizontal: space[3], borderRadius: radius.pill, borderWidth: 1, borderColor: color.hairline },
  chipOn: { borderColor: color.navy, backgroundColor: color.cyanTint },
  pax: { flexDirection: 'row', alignItems: 'center', gap: space[3], marginTop: space[4], paddingTop: space[3], borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.hairline },
  step: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, borderColor: color.hairline, alignItems: 'center', justifyContent: 'center' },
});

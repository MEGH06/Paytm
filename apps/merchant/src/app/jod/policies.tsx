import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Switch, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { Minus, Plus } from 'lucide-react-native';
import { Button, Card, Divider, FlowScreen, SimulatedNote, T, api, color, radius, space, useJodData } from '@paytm-clone/ui';

type Product = { sku: string; name: string; unit: string; pricePaise: number; costPaise: number; stock: number; reserved: number };
type Policy = { maxDiscountPct: number; minMarginPct: number; maxOrderQty: number; autoAccept: boolean; approvalAbovePaise: number; maxRounds: number; allowSubstitutions: boolean };
type Business = { merchant: { name: string }; policy: Policy; instructions: string; delivery: { available: boolean; sameDay: boolean; feePaise: number; radiusKm: number }; hours: [number, number]; capacityPerDay: number; catalogue: Product[] };

export default function Policies() {
  const { data, reload } = useJodData<Business>('/jod/m/business', (e) => e.type === 'policy' || e.type === 'order');
  const [p, setP] = useState<Policy | null>(null);
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    if (data && !p) setP(data.policy);
  }, [data, p]);
  if (!data || !p) return <FlowScreen title="Policies & inventory" onBack={() => router.back()}>{null}</FlowScreen>;
  const set = (k: keyof Policy, v: any) => {
    setSaved(false);
    setP({ ...p, [k]: v });
  };
  const save = async () => {
    await api.post('/jod/m/policy', { policy: { ...p, approvalAboveRupees: p.approvalAbovePaise / 100 } });
    setSaved(true);
    reload();
  };
  return (
    <FlowScreen title="Policies & inventory" subtitle={`${data.merchant.name} · rules your agent cannot break`} onBack={() => router.back()} footer={<Button title={saved ? 'Saved' : 'Save policies'} disabled={saved} onPress={save} />}>
      <Card style={{ gap: space[3] }}>
        <Stepper label="Maximum discount" suffix="%" value={p.maxDiscountPct} step={1} min={0} max={50} onChange={(v) => set('maxDiscountPct', v)} />
        <Stepper label="Minimum profit margin" suffix="%" value={p.minMarginPct} step={1} min={0} max={60} onChange={(v) => set('minMarginPct', v)} />
        <Stepper label="Maximum quantity per item" value={p.maxOrderQty} step={5} min={1} max={1000} onChange={(v) => set('maxOrderQty', v)} />
        <Stepper label="Negotiation rounds" value={p.maxRounds} step={1} min={1} max={6} onChange={(v) => set('maxRounds', v)} />
        <Stepper label="Ask me for orders above" prefix="₹" value={p.approvalAbovePaise / 100} step={500} min={0} max={100000} onChange={(v) => set('approvalAbovePaise', v * 100)} />
        <Toggle label="Accept orders automatically" body="Within the limits above. Off means you approve every deal." value={p.autoAccept} onChange={(v) => set('autoAccept', v)} />
        <Toggle label="Allow product substitutions" body="Offer a similar product from your shelf when the customer allows it." value={p.allowSubstitutions} onChange={(v) => set('allowSubstitutions', v)} />
      </Card>
      <Card>
        <T size="sm" weight="semibold">
          Delivery and capacity
        </T>
        <T size="sm" color={color.textSecondary} style={{ marginTop: 2 }}>
          {data.delivery.available ? `Same-day delivery within ${data.delivery.radiusKm} km, usual fee ₹${data.delivery.feePaise / 100}` : 'Pickup only'} · open {data.hours[0]}:00–{data.hours[1]}:00 · up to {data.capacityPerDay} orders a day
        </T>
        <T size="xs" color={color.textMuted} style={{ marginTop: space[2] }}>
          Agent guidance: {data.instructions}
        </T>
      </Card>
      <T size="lg" weight="semibold">
        Catalogue, prices and stock
      </T>
      <Card padded={false}>
        {data.catalogue.map((x, i) => (
          <View key={x.sku}>
            {i ? <Divider /> : null}
            <ProductRow p={x} onSaved={reload} />
          </View>
        ))}
      </Card>
      <SimulatedNote text="Your agent reads these exact numbers when it quotes. It cannot invent stock or prices." />
    </FlowScreen>
  );
}

function ProductRow({ p, onSaved }: { p: Product; onSaved: () => void }) {
  const [price, setPrice] = useState(String(p.pricePaise / 100));
  const [cost, setCost] = useState(String(p.costPaise / 100));
  const [stock, setStock] = useState(String(p.stock));
  const [err, setErr] = useState<string | null>(null);
  const dirty = price !== String(p.pricePaise / 100) || cost !== String(p.costPaise / 100) || stock !== String(p.stock);
  const margin = Number(price) > 0 ? Math.round(((Number(price) - Number(cost)) / Number(price)) * 100) : 0;
  const save = async () => {
    setErr(null);
    try {
      await api.post('/jod/m/catalogue', { sku: p.sku, price: Number(price), cost: Number(cost), stock: Number(stock) });
      onSaved();
    } catch (e: any) {
      setErr(e.message);
    }
  };
  return (
    <View style={{ padding: space[4], gap: space[2] }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <T size="md" weight="semibold" style={{ flex: 1 }}>
          {p.name}
        </T>
        <T size="xs" color={margin >= 10 ? color.success : color.warning}>
          {margin}% margin
        </T>
      </View>
      <View style={{ flexDirection: 'row', gap: space[2] }}>
        <Mini label={`Price / ${p.unit}`} value={price} onChange={setPrice} />
        <Mini label={`Cost / ${p.unit}`} value={cost} onChange={setCost} />
        <Mini label={`Stock${p.reserved ? ` (${p.reserved} held)` : ''}`} value={stock} onChange={setStock} />
      </View>
      {err ? (
        <T size="xs" color={color.danger}>
          {err}
        </T>
      ) : null}
      {dirty ? <Button title="Update" kind="secondary" onPress={save} /> : null}
    </View>
  );
}

function Mini({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <View style={{ flex: 1 }}>
      <T size={10} color={color.textMuted} numberOfLines={1}>
        {label}
      </T>
      <TextInput value={value} onChangeText={(t) => onChange(t.replace(/[^0-9.]/g, ''))} keyboardType="decimal-pad" style={styles.mini} />
    </View>
  );
}

function Stepper({ label, value, step, min, max, onChange, prefix = '', suffix = '' }: { label: string; value: number; step: number; min: number; max: number; onChange: (v: number) => void; prefix?: string; suffix?: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[3] }}>
      <T size="md" style={{ flex: 1 }}>
        {label}
      </T>
      <Pressable onPress={() => onChange(Math.max(min, value - step))} style={styles.step} accessibilityLabel={`Decrease ${label}`}>
        <Minus size={14} color={color.navy} />
      </Pressable>
      <T size="md" weight="semibold" tabular style={{ minWidth: 64, textAlign: 'center' }}>
        {prefix}
        {value.toLocaleString('en-IN')}
        {suffix}
      </T>
      <Pressable onPress={() => onChange(Math.min(max, value + step))} style={styles.step} accessibilityLabel={`Increase ${label}`}>
        <Plus size={14} color={color.navy} />
      </Pressable>
    </View>
  );
}

function Toggle({ label, body, value, onChange }: { label: string; body: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[3] }}>
      <View style={{ flex: 1 }}>
        <T size="md">{label}</T>
        <T size="xs" color={color.textSecondary}>
          {body}
        </T>
      </View>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: color.cyan, false: '#D5D9E0' }} />
    </View>
  );
}

const styles = StyleSheet.create({
  step: { width: 32, height: 32, borderRadius: 16, backgroundColor: color.cyanTint, alignItems: 'center', justifyContent: 'center' },
  mini: { height: 38, borderRadius: radius.sm, backgroundColor: color.surfaceSunken, paddingHorizontal: space[2], fontFamily: 'Inter_600SemiBold', fontSize: 15, color: color.text },
});

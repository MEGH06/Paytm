import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BadgePercent, ChevronRight, MapPin, Search } from 'lucide-react-native';
import { Avatar, Divider, T, TopBar, billCategory, color, radius, space } from '@paytm-clone/ui';
import type { Biller } from '@paytm-clone/ui';
import { useApi } from '../../../lib/useApi';

export default function BillerList() {
  const { category } = useLocalSearchParams<{ category: string }>();
  const cat = billCategory(category);
  const insets = useSafeAreaInsets();
  const [state, setState] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const { data } = useApi<{ billers: Biller[]; states: string[] }>(`/c/bills/billers?category=${category}`);

  useEffect(() => {
    if (!state && data?.states.length) setState(data.states.includes('Maharashtra') ? 'Maharashtra' : data.states[0]);
  }, [data, state]);

  const billers = useMemo(() => {
    const all = data?.billers || [];
    if (q) {
      const s = q.toLowerCase();
      return all.filter((b) => b.name.toLowerCase().includes(s) || b.state.toLowerCase().includes(s));
    }
    return state ? all.filter((b) => b.state === state) : all;
  }, [data, q, state]);

  if (!cat) return null;
  const Icon = cat.Icon;

  return (
    <View style={{ flex: 1, backgroundColor: color.surface, paddingTop: insets.top }}>
      <TopBar
        title={cat.title}
        onBack={() => router.back()}
        right={
          <Pressable onPress={() => router.push({ pathname: '/help', params: { topic: cat.label } })} style={{ paddingHorizontal: space[3] }}>
            <T size="md" weight="semibold" color={color.cyanInk}>
              Help
            </T>
          </Pressable>
        }
      />
      {state ? (
        <View style={styles.stateRow}>
          <MapPin size={14} color={color.text} />
          <T size="sm" weight="medium">
            {state}
          </T>
        </View>
      ) : null}
      <View style={{ paddingHorizontal: space[4], gap: space[3] }}>
        <View style={styles.search}>
          <Search size={20} color={color.cyanInk} />
          <TextInput value={q} onChangeText={setQ} placeholder={state ? 'Search by biller name or state' : 'Search by biller name'} placeholderTextColor={color.textMuted} style={styles.searchInput} />
        </View>
        <View style={styles.offer}>
          <BadgePercent size={20} color={color.success} strokeWidth={1.75} />
          <T size="sm" weight="medium" style={{ flex: 1 }} numberOfLines={1}>
            Get flat 1000 cashback points on your first {cat.billing === 'Recharge' ? 'recharge' : 'bill'}
          </T>
          <ChevronRight size={16} color={color.textSecondary} />
        </View>
      </View>
      {data?.states.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ gap: space[2], padding: space[4] }}>
          {data.states.map((s) => (
            <Pressable key={s} onPress={() => setState(s)} style={[styles.statePill, s === state && styles.statePillOn]}>
              <T size="sm" weight={s === state ? 'semibold' : 'medium'} color={s === state ? color.navy : color.text}>
                {s}
              </T>
            </Pressable>
          ))}
        </ScrollView>
      ) : (
        <View style={{ height: space[4] }} />
      )}
      <View style={styles.groupHead}>
        <T size="md" weight="semibold" color={color.textSecondary}>
          {q ? 'Search results' : state || 'All billers'}
        </T>
      </View>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + space[6] }} keyboardShouldPersistTaps="handled">
        {billers.map((b, i) => (
          <View key={b.id}>
            <Pressable
              style={({ pressed }) => [styles.row, pressed && { backgroundColor: color.cyanTint }]}
              onPress={() => router.push({ pathname: '/bills/[category]/[biller]', params: { category: cat.id, biller: b.id, name: b.name, state: b.state } })}
            >
              <Avatar name={b.short || b.name} size={44} Icon={Icon} />
              <T size="base" weight="medium" style={{ flex: 1, marginLeft: space[3] }}>
                {b.name}
              </T>
            </Pressable>
            {i < billers.length - 1 ? <Divider inset={76} /> : null}
          </View>
        ))}
        <View style={styles.bbps}>
          <T size="xs" weight="bold" color="#E36B1E">
            B
          </T>
          <T size="xs" color={color.textMuted}>
            Secure bill payments · instant confirmation
          </T>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  stateRow: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: space[5], marginTop: -space[3], marginBottom: space[3] },
  search: { flexDirection: 'row', alignItems: 'center', gap: space[2], height: 48, borderRadius: radius.md, borderWidth: 1, borderColor: '#AEB4C0', paddingHorizontal: space[3] },
  searchInput: { flex: 1, fontFamily: 'Inter_400Regular', fontSize: 15, color: color.text },
  offer: { flexDirection: 'row', alignItems: 'center', gap: space[2], height: 44, borderRadius: radius.sm, backgroundColor: color.successTint, paddingHorizontal: space[3] },
  statePill: { height: 32, paddingHorizontal: space[3], borderRadius: radius.pill, borderWidth: 1, borderColor: color.hairline, justifyContent: 'center' },
  statePillOn: { borderColor: color.navy, backgroundColor: color.cyanTint },
  groupHead: { backgroundColor: color.surfaceSunken, paddingHorizontal: space[4], paddingVertical: space[2] },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space[4], paddingVertical: space[4] },
  bbps: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space[1], padding: space[6] },
});

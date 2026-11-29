import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowRight, Contact, Grid3x3, Search } from 'lucide-react-native';
import { Avatar, Divider, ListRow, T, TopBar, api, color, radius, space } from '@paytm-clone/ui';
import type { CustomerHome, Party } from '@paytm-clone/ui';
import { useApi } from '../lib/useApi';
import { encodeParty } from '../lib/pay';

export default function PayAnyone() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ q?: string }>();
  const [q, setQ] = useState(params.q || '');
  const home = useApi<CustomerHome>('/c/home');
  const people = useApi<{ people: Party[]; merchants: Party[] }>('/c/people');

  const recents = (home.data?.recentPeople || []).slice(0, 11);
  const contacts = useMemo(() => {
    const all = [...(people.data?.people || [])].sort((a, b) => a.name.localeCompare(b.name));
    if (!q) return all;
    const s = q.toLowerCase();
    return all.filter((p) => p.name.toLowerCase().includes(s) || (p.phone || '').replace(/\D/g, '').includes(s) || (p.upiId || '').includes(s));
  }, [people.data, q]);

  const open = (p: Party) =>
    p.kind === 'person'
      ? router.replace({ pathname: '/thread/[id]', params: { id: p.id } })
      : router.replace({ pathname: '/amount', params: { to: encodeParty(p), method: 'scan' } });

  const payNew = async () => {
    const v = q.trim();
    if (v.includes('@')) {
      try {
        const r = await api.get<{ party: Party }>(`/c/resolve?upi=${encodeURIComponent(v)}`);
        router.replace({ pathname: '/amount', params: { to: encodeParty(r.party), method: 'contact' } });
      } catch {}
    } else if (/^\d{10}$/.test(v)) {
      router.replace({ pathname: '/amount', params: { to: encodeParty({ name: `+91 ${v.slice(0, 5)} ${v.slice(5)}`, kind: 'person', upiId: `${v}@ptyes`, id: `x_${v}` }), method: 'contact' } });
    }
  };

  const looksNew = (q.includes('@') && q.length > 4) || /^\d{10}$/.test(q);

  return (
    <View style={{ flex: 1, backgroundColor: color.surface }}>
      <View style={{ paddingTop: space[3] }}>
        <TopBar title="UPI Money Transfer" subtitle="Pay to any UPI App" onBack={() => router.back()} close />
      </View>
      <View style={styles.searchRow}>
        <View style={styles.search}>
          <Search size={20} color={color.cyanInk} strokeWidth={1.75} />
          <TextInput
            autoFocus={!!params.q}
            value={q}
            onChangeText={setQ}
            placeholder="Enter Name or Mobile Number"
            placeholderTextColor={color.textMuted}
            style={styles.searchText}
            autoCapitalize="none"
          />
          <Grid3x3 size={18} color={color.navy} strokeWidth={1.75} />
        </View>
        <Contact size={26} color={color.navy} strokeWidth={1.5} />
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + space[6] }} keyboardShouldPersistTaps="handled">
        {looksNew ? (
          <ListRow
            title={`Pay ${q}`}
            subtitle="UPI ID or mobile number"
            left={<Avatar name={q} size={44} />}
            right={<ArrowRight size={18} color={color.navy} />}
            onPress={payNew}
          />
        ) : null}

        {!q ? (
          <>
            <T size="base" weight="semibold" style={styles.section}>
              Pay Again
            </T>
            <View style={styles.grid}>
              {recents.map((p) => (
                <Pressable key={p.id} style={styles.cell} onPress={() => open(p)}>
                  <Avatar name={p.name} size={52} />
                  <T size="sm" align="center" numberOfLines={2} style={{ marginTop: space[1] }}>
                    {p.name}
                  </T>
                </Pressable>
              ))}
              <Pressable style={styles.cell} onPress={() => setQ(' ')}>
                <View style={styles.seeAll}>
                  <ArrowRight size={22} color={color.cyanInk} strokeWidth={1.75} />
                </View>
                <T size="sm" color={color.cyanInk} style={{ marginTop: space[1] }}>
                  See All
                </T>
              </Pressable>
            </View>
          </>
        ) : null}

        <T size="base" weight="semibold" style={styles.section}>
          Contacts
        </T>
        {contacts.map((p, i) => (
          <View key={p.id}>
            <ListRow title={p.name} subtitle={p.phone} left={<Avatar name={p.name} size={44} />} onPress={() => open(p)} />
            {i < contacts.length - 1 ? <Divider inset={76} /> : null}
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: space[3], paddingHorizontal: space[4], marginTop: space[2] },
  search: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space[2], height: 48, borderRadius: radius.md, borderWidth: 1, borderColor: '#AEB4C0', paddingHorizontal: space[3] },
  searchText: { flex: 1, fontFamily: 'Inter_400Regular', fontSize: 15, color: color.text },
  section: { paddingHorizontal: space[4], marginTop: space[5], marginBottom: space[3] },
  grid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: space[2], rowGap: space[4] },
  cell: { width: '25%', alignItems: 'center', paddingHorizontal: space[1] },
  seeAll: { width: 52, height: 52, borderRadius: 26, backgroundColor: color.cyanTint, alignItems: 'center', justifyContent: 'center' },
});

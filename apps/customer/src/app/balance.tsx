import React, { useMemo, useState } from 'react';
import { Alert, Modal, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, ChevronRight, Download, EyeOff, Gem, Landmark, Search, SlidersHorizontal, X } from 'lucide-react-native';
import { Avatar, Divider, T, Tag, api, color, inr, monthLabel, radius, shadow, space, when } from '@paytm-clone/ui';
import type { Account, CustomerHome, Txn } from '@paytm-clone/ui';
import { useApi } from '../lib/useApi';
import { UpcomingStrip } from '../components/IntelCards';
import { CATEGORY_ICON } from '../lib/categories';
import { PinSheet } from '../components/PinSheet';

export default function Balance() {
  const insets = useSafeAreaInsets();
  const home = useApi<CustomerHome>('/c/home', { pollMs: 3000 });
  const [q, setQ] = useState('');
  const [searching, setSearching] = useState(false);
  const list = useApi<{ txns: Txn[] }>(`/c/transactions${q ? `?q=${encodeURIComponent(q)}` : ''}`, { pollMs: 3000 });
  const [revealed, setRevealed] = useState<Record<string, number>>({});
  const [checking, setChecking] = useState<Account | null>(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const [dir, setDir] = useState<'all' | 'debit' | 'credit'>('all');
  const [cats, setCats] = useState<string[]>([]);
  const activeFilters = (dir !== 'all' ? 1 : 0) + cats.length;

  const groups = useMemo(() => {
    const out: { month: string; spend: number; txns: Txn[] }[] = [];
    const src = (list.data?.txns || []).filter((t) => (dir === 'all' || t.direction === dir) && (!cats.length || cats.includes(t.category)));
    for (const t of src) {
      const m = monthLabel(t.createdAt);
      let g = out[out.length - 1];
      if (!g || g.month !== m) out.push((g = { month: m, spend: 0, txns: [] }));
      g.txns.push(t);
      if (t.direction === 'debit') g.spend += t.amount;
    }
    return out;
  }, [list.data, dir, cats]);

  const short = (id: string) => (id === 'lite' ? 'UPI Lite' : home.data?.accounts.find((a) => a.id === id)?.short || '');

  const hide = (t: Txn) => {
    const doHide = async () => {
      await api.post('/c/hide', { id: t.id });
      list.reload();
    };
    if (Platform.OS === 'web') doHide();
    else Alert.alert('Hide this payment?', `${t.party.name} · ${inr(t.amount)} will move to Hidden Payments.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Hide', onPress: doHide },
    ]);
  };

  return (
    <View style={{ flex: 1, backgroundColor: color.bg }}>
      <View style={[styles.top, { paddingTop: insets.top + space[1] }]}>
        <Pressable onPress={() => router.back()} hitSlop={8} style={{ padding: space[2] }}>
          <ArrowLeft size={24} color={color.text} strokeWidth={1.75} />
        </Pressable>
        <View style={{ flex: 1 }} />
        <Pressable style={styles.coins} onPress={() => router.push('/gold')}>
          <View style={styles.coinDot} />
          <T size="md" weight="semibold" tabular>
            {home.data ? home.data.user.goldCoins.toLocaleString('en-IN') : '—'}
          </T>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + space[8] }} stickyHeaderIndices={[4]}>
        <T size={30} weight="bold" style={{ paddingHorizontal: space[4], lineHeight: 38 }}>
          Balance & History
        </T>

        {/* Accounts */}
        <View>
          <T size="lg" weight="semibold" style={styles.h}>
            Accounts
          </T>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: space[4], gap: space[3] }}>
            {[...(home.data?.accounts || [])].sort((a, b) => (a.kind === 'postpaid' ? -1 : b.kind === 'postpaid' ? 1 : 0)).map((a) => {
              const shown = revealed[a.id];
              return (
                <View key={a.id} style={styles.accCard}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <View style={{ flex: 1 }}>
                      <T size="base" weight="semibold" numberOfLines={1}>
                        {a.bank}
                      </T>
                      <T size="sm" color={color.textSecondary} numberOfLines={1}>
                        {a.kind === 'postpaid' ? 'Credit line on UPI' : a.label}
                      </T>
                    </View>
                    <Landmark size={18} color={color.navy} strokeWidth={1.6} />
                  </View>
                  {shown !== undefined ? (
                    <View style={styles.revealed}>
                      <T size="lg" weight="semibold" tabular>
                        {inr(shown)}
                      </T>
                      <T size="xs" color={color.textSecondary}>
                        {a.kind === 'postpaid' ? `of ${inr(a.limit || 0)} limit` : 'Available balance'}
                      </T>
                    </View>
                  ) : (
                    <Pressable style={styles.checkBtn} onPress={() => (a.active === false ? router.push('/postpaid') : setChecking(a))}>
                      <T size="md" weight="semibold" color={color.navy}>
                        {a.active === false ? 'Activate' : a.kind === 'postpaid' ? 'Check Limit' : 'Check Balance'}
                      </T>
                    </Pressable>
                  )}
                </View>
              );
            })}
          </ScrollView>
        </View>

        {/* Portfolio */}
        <View>
          <T size="lg" weight="semibold" style={styles.h}>
            Portfolio
          </T>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: space[4], gap: space[3] }}>
            <Pressable style={styles.portCard} onPress={() => router.push({ pathname: '/gold-locker', params: { tab: 'silver' } })}>
              <View style={[styles.portIcon, { backgroundColor: '#EEF0F3' }]}>
                <Gem size={20} color="#7D8595" strokeWidth={1.6} />
              </View>
              <View>
                <T size="base" weight="medium">
                  Save in Silver
                </T>
                <T size="sm" color={color.textSecondary}>
                  Start Now
                </T>
              </View>
            </Pressable>
            <Pressable style={styles.portCard} onPress={() => router.push('/gold')}>
              <View style={[styles.portIcon, { backgroundColor: color.goldTint }]}>
                <Gem size={20} color={color.gold} strokeWidth={1.6} />
              </View>
              <View>
                <T size="base" weight="medium">
                  Gold Balance
                </T>
                <T size="sm" color={color.textSecondary} tabular>
                  {home.data ? inr(home.data.user.goldBalance) : '—'}
                </T>
              </View>
            </Pressable>
          </ScrollView>
        </View>

        <UpcomingStrip />

        {/* Sticky history header */}
        <View style={styles.histHead}>
          {searching ? (
            <View style={styles.searchBox}>
              <Search size={18} color={color.textMuted} />
              <TextInput autoFocus value={q} onChangeText={setQ} placeholder="Search or filter your payments" placeholderTextColor={color.textMuted} style={styles.searchInput} />
              <Pressable
                onPress={() => {
                  setQ('');
                  setSearching(false);
                }}
                hitSlop={8}
              >
                <X size={18} color={color.textSecondary} />
              </Pressable>
            </View>
          ) : (
            <>
              <T size="lg" weight="semibold" style={{ flex: 1 }}>
                Payment History
              </T>
              <Pressable onPress={() => setSearching(true)} hitSlop={8} style={styles.histIcon}>
                <Search size={22} color={color.text} strokeWidth={1.6} />
              </Pressable>
              <Pressable onPress={() => setFilterOpen(true)} hitSlop={8} style={styles.histIcon}>
                <SlidersHorizontal size={22} color={activeFilters ? color.cyanInk : color.text} strokeWidth={1.6} />
                {activeFilters ? <View style={styles.filterDot} /> : null}
              </Pressable>
              <Pressable onPress={() => router.push('/statement')} hitSlop={8} style={styles.histIcon}>
                <Download size={22} color={color.text} strokeWidth={1.6} />
              </Pressable>
            </>
          )}
        </View>

        <View style={{ backgroundColor: color.surface }}>
          {groups.map((g) => (
            <View key={g.month}>
              <View style={styles.monthRow}>
                <T size="base" weight="semibold">
                  {g.month}
                </T>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <View style={{ alignItems: 'flex-end' }}>
                    <T size="xs" color={color.textSecondary}>
                      Total Spend
                    </T>
                    <T size="md" weight="semibold" tabular>
                      {inr(g.spend)}
                    </T>
                  </View>
                  <ChevronRight size={18} color={color.cyanInk} />
                </View>
              </View>
              {g.txns.map((t, i) => {
                const Icon = CATEGORY_ICON[t.category];
                const credit = t.direction === 'credit';
                return (
                  <View key={t.id}>
                    <Pressable
                      onPress={() => router.push({ pathname: '/txn/[id]', params: { id: t.id } })}
                      onLongPress={() => hide(t)}
                      style={({ pressed }) => [styles.txRow, pressed && { backgroundColor: color.surfaceSunken }]}
                    >
                      <Avatar name={t.party.name} size={44} Icon={t.party.kind === 'person' ? undefined : Icon} />
                      <View style={{ flex: 1, marginLeft: space[3] }}>
                        <T size="base" weight="medium" numberOfLines={1}>
                          {t.party.name}
                        </T>
                        <T size="sm" color={color.textSecondary}>
                          {credit ? 'Received ' : 'Paid '}
                          {when(t.createdAt)}
                        </T>
                        <Tag label={t.category} Icon={Icon} />
                      </View>
                      <View style={{ alignItems: 'flex-end' }}>
                        <T size="base" weight="semibold" tabular color={credit ? color.success : color.text}>
                          {credit ? '+ ' : '- '}
                          {inr(t.amount)}
                        </T>
                        <T size="xs" color={color.textSecondary} style={{ marginTop: 2 }}>
                          {credit ? 'In ' : 'From '}
                          {short(t.accountId)}
                        </T>
                      </View>
                    </Pressable>
                    {i < g.txns.length - 1 ? <Divider inset={72} /> : null}
                  </View>
                );
              })}
            </View>
          ))}
          {list.data && groups.length === 0 ? (
            <T size="md" color={color.textSecondary} align="center" style={{ padding: space[8] }}>
              No payments match "{q}"
            </T>
          ) : null}
          <Pressable style={styles.hiddenLink} onPress={() => router.push('/hidden')}>
            <EyeOff size={16} color={color.textSecondary} />
            <T size="sm" color={color.textSecondary}>
              Long-press a payment to hide it
            </T>
          </Pressable>
        </View>
      </ScrollView>

      <Modal visible={filterOpen} transparent animationType="slide" onRequestClose={() => setFilterOpen(false)}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(10,14,28,0.45)' }} onPress={() => setFilterOpen(false)} />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + space[4] }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: space[4] }}>
            <T size="lg" weight="semibold" style={{ flex: 1 }}>
              Filter payments
            </T>
            <Pressable
              onPress={() => {
                setDir('all');
                setCats([]);
              }}
              hitSlop={8}
            >
              <T size="md" weight="semibold" color={color.cyanInk}>
                Clear all
              </T>
            </Pressable>
          </View>
          <T size="md" weight="semibold" color={color.textSecondary} style={{ marginBottom: space[2] }}>
            Payment type
          </T>
          <View style={styles.wrap}>
            {([['all', 'All'], ['debit', 'Paid'], ['credit', 'Received']] as const).map(([k, l]) => (
              <Pressable key={k} onPress={() => setDir(k)} style={[styles.fchip, dir === k && styles.fchipOn]}>
                <T size="md" weight={dir === k ? 'semibold' : 'regular'}>
                  {l}
                </T>
              </Pressable>
            ))}
          </View>
          <T size="md" weight="semibold" color={color.textSecondary} style={{ marginTop: space[5], marginBottom: space[2] }}>
            Category
          </T>
          <View style={styles.wrap}>
            {Object.keys(CATEGORY_ICON).map((c) => {
              const on = cats.includes(c);
              const Icon = CATEGORY_ICON[c];
              return (
                <Pressable key={c} onPress={() => setCats((x) => (on ? x.filter((y) => y !== c) : [...x, c]))} style={[styles.fchip, on && styles.fchipOn]}>
                  <Icon size={14} color={on ? color.navy : color.textSecondary} />
                  <T size="md" weight={on ? 'semibold' : 'regular'}>
                    {c}
                  </T>
                </Pressable>
              );
            })}
          </View>
          <Pressable style={styles.apply} onPress={() => setFilterOpen(false)}>
            <T size="base" weight="semibold" color="#FFFFFF">
              Apply
            </T>
          </Pressable>
        </View>
      </Modal>

      <PinSheet
        visible={!!checking}
        title={checking?.kind === 'postpaid' ? 'Enter UPI PIN to see your limit' : 'Enter UPI PIN to check balance'}
        bankLabel={checking ? `${checking.bank} ${checking.label.replace(/^.*(••\d+)$/, '$1')}` : ''}
        onCancel={() => setChecking(null)}
        onSubmit={async () => {
          if (!checking) return;
          const r = await api.post<{ balance: number }>('/c/check-balance', { accountId: checking.id });
          setRevealed((s) => ({ ...s, [checking.id]: r.balance }));
          setChecking(null);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space[2] },
  coins: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: color.surface, borderRadius: radius.pill, paddingHorizontal: space[3], height: 32, marginRight: space[2], ...shadow.card },
  coinDot: { width: 16, height: 16, borderRadius: 8, backgroundColor: '#F3C64A', borderWidth: 1.5, borderColor: '#E0AE2E' },
  h: { paddingHorizontal: space[4], marginTop: space[6], marginBottom: space[3] },
  accCard: { width: 168, backgroundColor: color.surface, borderRadius: radius.lg, padding: space[4], ...shadow.card },
  checkBtn: { marginTop: space[4], height: 36, borderRadius: radius.sm, backgroundColor: '#EEF1F6', alignItems: 'center', justifyContent: 'center' },
  revealed: { marginTop: space[3], minHeight: 40 },
  portCard: { flexDirection: 'row', alignItems: 'center', gap: space[3], width: 200, backgroundColor: color.surface, borderRadius: radius.lg, padding: space[4], ...shadow.card },
  portIcon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  histHead: { flexDirection: 'row', alignItems: 'center', backgroundColor: color.surface, paddingHorizontal: space[4], height: 64, marginTop: space[6], borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl },
  histIcon: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  searchBox: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space[2], height: 44, borderRadius: radius.md, borderWidth: 1, borderColor: '#C9CDD6', paddingHorizontal: space[3] },
  searchInput: { flex: 1, fontFamily: 'Inter_400Regular', fontSize: 15, color: color.text },
  monthRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: color.surfaceSunken, paddingHorizontal: space[4], paddingVertical: space[3] },
  txRow: { flexDirection: 'row', alignItems: 'flex-start', paddingHorizontal: space[4], paddingVertical: space[4] },
  filterDot: { position: 'absolute', top: 8, right: 8, width: 8, height: 8, borderRadius: 4, backgroundColor: color.cyan },
  sheet: { width: '100%', backgroundColor: color.surface, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, padding: space[5] },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2] },
  fchip: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 36, paddingHorizontal: space[3], borderRadius: radius.pill, borderWidth: 1, borderColor: color.hairline },
  fchipOn: { borderColor: color.navy, backgroundColor: color.cyanTint },
  apply: { marginTop: space[6], height: 52, borderRadius: radius.md, backgroundColor: color.cyan, alignItems: 'center', justifyContent: 'center' },
  hiddenLink: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space[2], padding: space[5] },
});

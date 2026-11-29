import React, { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Bell,
  ChevronRight,
  HandCoins,
  Landmark,
  LayoutGrid,
  Link2,
  Menu,
  QrCode,
  Search,
  Speaker,
  Wallet,
} from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import { Avatar, Divider, PaytmBusinessLogo, SaathiFab, T, VoiceNavButton, color, inr, radius, shadow, space, time12 } from '@paytm-clone/ui';
import { useSoundbox } from '../lib/soundbox';
import { BusinessWeatherCard } from '../components/BusinessWeatherCard';
import { JodBusinessCard } from '../components/JodBusinessCard';

const TOOLS: { label: string; Icon: LucideIcon; to: string }[] = [
  { label: 'My QR', Icon: QrCode, to: '/qr' },
  { label: 'Soundbox', Icon: Speaker, to: '/soundbox' },
  { label: 'Settlements', Icon: Landmark, to: '/payments?tab=settlements' },
  { label: 'Request Money', Icon: Link2, to: '/request-money' },
  { label: 'Business Loan', Icon: HandCoins, to: '/loan' },
  { label: 'More', Icon: LayoutGrid, to: '/menu' },
];

export default function MerchantHome() {
  const insets = useSafeAreaInsets();
  const { home, error, refresh } = useSoundbox();
  const [tab, setTab] = useState<'today' | 'yesterday'>('today');
  const [refreshing, setRefreshing] = useState(false);
  const now = new Date();
  const todayLabel = `Today, ${now.getDate()}${ordinal(now.getDate())} ${now.toLocaleString('en-IN', { month: 'long' })}`;

  return (
    <View style={{ flex: 1, backgroundColor: '#F7F8FA' }}>
      <View style={[styles.header, { paddingTop: insets.top + space[2] }]}>
        <Pressable onPress={() => router.push('/menu')} hitSlop={8} style={{ padding: space[1] }}>
          <Menu size={26} color={color.text} strokeWidth={1.75} />
        </Pressable>
        <View style={{ flex: 1, marginLeft: space[3] }}>
          <PaytmBusinessLogo height={20} />
        </View>
        <View style={styles.round}>
          <VoiceNavButton size={20} />
        </View>
        <Pressable style={styles.round} onPress={() => router.push('/search')}>
          <Search size={20} color={color.text} strokeWidth={1.75} />
        </Pressable>
        <Pressable style={styles.round} onPress={() => router.push('/notifications')}>
          <Bell size={20} color={color.text} strokeWidth={1.75} />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingHorizontal: space[4], paddingBottom: insets.bottom + space[8], gap: space[4] }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => {
              setRefreshing(true);
              await refresh();
              setRefreshing(false);
            }}
          />
        }
      >
        {error ? (
          <View style={styles.offline}>
            <T size="sm" color={color.danger}>
              Can't connect right now. Check your internet connection.
            </T>
          </View>
        ) : null}

        {/* Collections card */}
        <View style={styles.collect}>
          <View style={{ flexDirection: 'row' }}>
            <Pressable style={{ flex: 1 }} onPress={() => setTab('today')}>
              <T size={30} weight="bold" tabular color={tab === 'today' ? color.text : '#A7ADB9'} style={{ lineHeight: 38 }}>
                {home ? inr(home.today.total) : '—'}
              </T>
              <T size="md" weight="medium" color={tab === 'today' ? color.text : color.textMuted}>
                {todayLabel}
              </T>
              <View style={[styles.underline, tab === 'today' && styles.underlineOn]} />
            </Pressable>
            <Pressable style={{ flex: 1, alignItems: 'flex-end' }} onPress={() => setTab('yesterday')}>
              <T size={30} weight="bold" tabular color={tab === 'yesterday' ? color.text : '#A7ADB9'} style={{ lineHeight: 38 }}>
                {home ? inr(home.yesterday.total) : '—'}
              </T>
              <T size="md" weight="medium" color={tab === 'yesterday' ? color.text : color.textMuted}>
                Yesterday
              </T>
              <View style={[styles.underline, { alignSelf: 'stretch' }, tab === 'yesterday' && styles.underlineOn]} />
            </Pressable>
          </View>
          <Divider style={{ marginTop: space[3], marginHorizontal: -space[5], backgroundColor: 'rgba(23,43,117,0.10)' }} />
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: space[3] }}>
            <T size="md" weight="semibold" style={{ flex: 1 }}>
              {home ? `${tab === 'today' ? home.today.count : home.yesterday.count} payments received ${tab === 'today' ? 'today' : 'yesterday'}` : 'Payments Received Today'}
            </T>
            <Pressable onPress={() => router.push({ pathname: '/payments', params: { day: tab } })} hitSlop={8}>
              <T size="md" weight="semibold" color={color.cyanInk}>
                View Past Payments
              </T>
            </Pressable>
          </View>
        </View>

        <JodBusinessCard />

        {/* Tools */}
        <View style={styles.tools}>
          {TOOLS.map((t) => (
            <Pressable key={t.label} style={({ pressed }) => [styles.tool, pressed && { opacity: 0.6 }]} onPress={() => router.push(t.to as any)}>
              <View style={styles.toolIcon}>
                <t.Icon size={30} color={color.navy} strokeWidth={1.5} />
              </View>
              <T size="sm" weight="medium" align="center">
                {t.label}
              </T>
            </Pressable>
          ))}
        </View>

        {/* Settlement strip */}
        {home ? (
          <Pressable style={styles.settle} onPress={() => router.push({ pathname: '/payments', params: { tab: 'settlements' } })}>
            <View style={styles.settleIcon}>
              <Wallet size={20} color={color.navy} strokeWidth={1.75} />
            </View>
            <View style={{ flex: 1 }}>
              <T size="md" weight="semibold" tabular>
                {inr(home.available)} available for settlement
              </T>
              <T size="sm" color={color.textSecondary}>
                Auto-settles to {home.merchant.bankLabel} at 10:00 AM tomorrow
              </T>
            </View>
            <ChevronRight size={18} color={color.textMuted} />
          </Pressable>
        ) : null}

        <BusinessWeatherCard />

        {/* Live payments */}
        <View style={styles.list}>
          <View style={{ flexDirection: 'row', alignItems: 'center', padding: space[4] }}>
            <T size="lg" weight="semibold" style={{ flex: 1 }}>
              Recent payments
            </T>
            <View style={styles.live}>
              <View style={styles.liveDot} />
              <T size="xs" weight="semibold" color={color.success}>
                Soundbox on
              </T>
            </View>
          </View>
          {(home?.recent || []).slice(0, 8).map((p, i) => (
            <View key={p.id}>
              <Pressable style={({ pressed }) => [styles.row, pressed && { backgroundColor: color.surfaceSunken }]} onPress={() => router.push({ pathname: '/payment/[id]', params: { id: p.id } })}>
                <Avatar name={p.payerName} size={40} />
                <View style={{ flex: 1, marginLeft: space[3] }}>
                  <T size="base" weight="medium" numberOfLines={1}>
                    {p.payerName}
                  </T>
                  <T size="sm" color={color.textSecondary} numberOfLines={1}>
                    {sameDay(p.createdAt) ? time12(new Date(p.createdAt)) : new Date(p.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} · {p.app} · {p.source}
                  </T>
                </View>
                <T size="base" weight="semibold" tabular color={color.success}>
                  + {inr(p.amount)}
                </T>
              </Pressable>
              {i < 7 ? <Divider inset={68} /> : null}
            </View>
          ))}
          <Pressable style={styles.more} onPress={() => router.push('/payments')}>
            <T size="md" weight="semibold" color={color.cyanInk}>
              See all payments
            </T>
          </Pressable>
        </View>

      </ScrollView>
      <SaathiFab bottom={insets.bottom + space[6]} />
    </View>
  );
}

function ordinal(n: number) {
  if (n % 100 >= 11 && n % 100 <= 13) return 'th';
  return ['th', 'st', 'nd', 'rd'][n % 10] || 'th';
}
function sameDay(iso: string) {
  const d = new Date(iso);
  const n = new Date();
  return d.toDateString() === n.toDateString();
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space[4], paddingBottom: space[3], gap: space[2] },
  round: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#EDEFF3', alignItems: 'center', justifyContent: 'center' },
  offline: { padding: space[3], borderRadius: radius.md, backgroundColor: color.dangerTint },
  collect: { backgroundColor: color.cyanTint, borderRadius: radius.xl, padding: space[5], paddingBottom: space[4] },
  underline: { height: 3, borderRadius: 2, marginTop: space[3], backgroundColor: 'transparent', width: '86%' },
  underlineOn: { backgroundColor: color.cyan },
  tools: { flexDirection: 'row', flexWrap: 'wrap', backgroundColor: color.surface, borderRadius: radius.xl, borderWidth: 1, borderColor: color.hairline, paddingVertical: space[5], rowGap: space[5] },
  tool: { width: '33.33%', alignItems: 'center', gap: space[2] },
  toolIcon: { width: 52, height: 52, alignItems: 'center', justifyContent: 'center' },
  settle: { flexDirection: 'row', alignItems: 'center', gap: space[3], backgroundColor: color.surface, borderRadius: radius.lg, padding: space[4], ...shadow.card },
  settleIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: color.cyanTint, alignItems: 'center', justifyContent: 'center' },
  list: { backgroundColor: color.surface, borderRadius: radius.xl, overflow: 'hidden', ...shadow.card },
  live: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: color.successTint, borderRadius: radius.pill, paddingHorizontal: space[3], height: 26 },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: color.success },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space[4], paddingVertical: space[3] },
  more: { alignItems: 'center', paddingVertical: space[4] },
});

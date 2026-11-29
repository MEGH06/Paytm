import React, { useState } from 'react';
import { Dimensions, NativeScrollEvent, NativeSyntheticEvent, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  BadgePercent,
  Banknote,
  Bell,
  BookUser,
  Bus,
  CalendarClock,
  Car,
  CarFront,
  ChevronRight,
  CreditCard,
  Gauge,
  Gift,
  HandCoins,
  HeartPulse,
  Hotel,
  Landmark,
  Lightbulb,
  Plane,
  QrCode,
  ReceiptText,
  ScanQrCode,
  Search,
  ShieldCheck,
  ShieldPlus,
  SmartphoneCharging,
  TrainFront,
  TrendingUp,
  Umbrella,
  Users,
  Zap,
} from 'lucide-react-native';
import {
  ActionGrid,
  Avatar,
  Card,
  CircleAction,
  LineAction,
  PaytmUpiLogo,
  SaathiFab,
  SectionTitle,
  VoiceNavButton,
  T,
  color,
  inr,
  radius,
  shadow,
  space,
} from '@paytm-clone/ui';
import type { CustomerHome } from '@paytm-clone/ui';
import { useApi } from '../lib/useApi';
import { AssistStrip, JodHomeCard, MoneyWeatherCard } from '../components/IntelCards';

const W = Dimensions.get('window').width;
const go = (title: string) => router.push({ pathname: '/not-in-demo', params: { title } });

export default function Home() {
  const insets = useSafeAreaInsets();
  const { data, error } = useApi<CustomerHome>('/c/home', { pollMs: 3000 });
  const user = data?.user;

  return (
    <View style={{ flex: 1, backgroundColor: color.bg }}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + space[2] }]}>
        <Pressable onPress={() => router.push('/profile')} hitSlop={6}>
          <Avatar name={user?.name || 'Vansh Momaya'} size={44} />
        </Pressable>
        <View style={{ flex: 1, alignItems: 'center' }}>
          <PaytmUpiLogo height={22} />
        </View>
        <VoiceNavButton />
        <Pressable onPress={() => router.push('/search')} hitSlop={8} style={styles.headerIcon}>
          <Search size={24} color={color.text} strokeWidth={1.75} />
        </Pressable>
        <Pressable onPress={() => router.push('/notifications')} hitSlop={8} style={styles.headerIcon}>
          <Bell size={24} color={color.text} strokeWidth={1.75} />
          {data?.unread ? <View style={styles.unreadDot} /> : null}
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 120 + insets.bottom }} showsVerticalScrollIndicator={false}>
        {error ? (
          <View style={styles.offline}>
            <T size="sm" color={color.danger}>
              Can't connect right now. Check your internet connection.
            </T>
          </View>
        ) : null}

        <PromoCarousel />

        {/* UPI Money Transfer */}
        <Card style={styles.block}>
          <SectionTitle title="UPI Money Transfer" />
          <ActionGrid>
            <CircleAction Icon={ScanQrCode} label="Scan any QR" onPress={() => router.push('/scan')} />
            <CircleAction Icon={BookUser} label="Pay Anyone" onPress={() => router.push('/pay-anyone')} />
            <CircleAction Icon={Landmark} label="Bank Transfer" onPress={() => router.push('/bank-transfer')} />
            <CircleAction Icon={ReceiptText} label="Balance & History" onPress={() => router.push('/balance')} />
          </ActionGrid>
        </Card>

        <JodHomeCard />
        <MoneyWeatherCard />
        <AssistStrip />

        {/* Recharge & Bills */}
        <Card style={styles.block}>
          <SectionTitle title="Recharge & Bills" action="View More" onAction={() => router.push('/bills')} />
          <ActionGrid>
            <LineAction Icon={SmartphoneCharging} label="Mobile Recharge" onPress={() => router.push('/recharge')} />
            <LineAction Icon={CarFront} label="FASTag Recharge" onPress={() => router.push('/bills/fastag')} />
            <LineAction Icon={Lightbulb} label="Electricity Bill" onPress={() => router.push('/bills/electricity')} />
            <LineAction Icon={CalendarClock} label="Loan EMI Payment" onPress={() => router.push('/bills/loan-emi')} />
          </ActionGrid>
          <View style={styles.pager}>
            <View style={styles.pagerOn} />
          </View>
        </Card>

        {/* Postpaid / Refer / SIP tiles */}
        <View style={[styles.block, styles.tileRow]}>
          <Pressable style={[styles.tile, styles.tileTall]} onPress={() => router.push('/postpaid')}>
            <T size="base" weight="semibold">
              Paytm Postpaid
            </T>
            <T size="sm" color={color.textSecondary} style={{ marginTop: space[1] }}>
              Get upto ₹60K credit limit without paperwork
            </T>
            <View style={{ flex: 1 }} />
            <View style={{ alignSelf: 'flex-end' }}>
              <CreditCard size={28} color={color.textMuted} strokeWidth={1.5} />
            </View>
          </Pressable>
          <View style={{ flex: 1, gap: space[3] }}>
            <Pressable style={[styles.tile, styles.tileSmall]} onPress={() => router.push('/refer')}>
              <T size="base" weight="medium" style={{ flex: 1 }}>
                Refer & Win{'\n'}upto ₹200
              </T>
              <Users size={26} color={color.textMuted} strokeWidth={1.5} />
            </Pressable>
            <Pressable style={[styles.tile, styles.tileSmall]} onPress={() => router.push('/wealth/sip')}>
              <T size="base" weight="medium" style={{ flex: 1 }}>
                ₹21 per day{'\n'}SIP
              </T>
              <TrendingUp size={26} color={color.textMuted} strokeWidth={1.5} />
            </Pressable>
          </View>
        </View>

        {/* Quick chips */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          <Pressable style={styles.quickChip} onPress={() => router.push('/rupay')}>
            <CreditCard size={16} color={color.navy} strokeWidth={1.75} />
            <T size="md" weight="medium">
              Link RuPay CC
            </T>
          </Pressable>
          <Pressable style={styles.quickChip} onPress={() => router.push('/profile')}>
            <QrCode size={16} color={color.navy} strokeWidth={1.75} />
            <T size="md" weight="medium">
              UPI ID: {user?.upiId ?? '—'}
            </T>
          </Pressable>
          <Pressable style={styles.quickChip} onPress={() => router.push('/upi-lite')}>
            <Zap size={16} color={color.navy} strokeWidth={1.75} />
            <T size="md" weight="medium" tabular>
              UPI Lite: {user ? inr(user.upiLite) : '—'}
            </T>
          </Pressable>
        </ScrollView>

        {/* Insurance */}
        <Card style={styles.block}>
          <SectionTitle title="Insurance" action="View All" onAction={() => router.push('/insurance')} />
          <ActionGrid>
            <LineAction Icon={Car} label="Car Insurance" onPress={() => router.push({ pathname: '/insurance/motor', params: { type: 'car' } })} />
            <LineAction Icon={HeartPulse} label="Health Insurance" onPress={() => router.push('/insurance/health')} />
            <LineAction Icon={ShieldPlus} label="Accident Insurance" onPress={() => router.push({ pathname: '/insurance/motor', params: { type: 'accident' } })} />
            <LineAction Icon={Umbrella} label="All Insurance" onPress={() => router.push('/insurance')} />
          </ActionGrid>
        </Card>

        {/* Loans & Credit Cards */}
        <Card style={styles.block}>
          <SectionTitle title="Loans & Credit Cards" />
          <ActionGrid>
            <LineAction Icon={HandCoins} label="Personal Loan" onPress={() => router.push('/loan')} />
            <LineAction Icon={CreditCard} label="Credit Cards" onPress={() => router.push('/cards')} />
            <LineAction Icon={CalendarClock} label="Pay Loan EMI" onPress={() => router.push('/bills/loan-emi')} />
            <LineAction Icon={Gauge} label="Free Credit Score" onPress={() => router.push('/credit-score')} />
          </ActionGrid>
        </Card>

        {/* Travel & Tickets */}
        <Card style={styles.block}>
          <SectionTitle title="Travel & Tickets" />
          <ActionGrid>
            <LineAction Icon={TrainFront} label="Train" onPress={() => router.push({ pathname: '/travel', params: { mode: 'train' } })} />
            <LineAction Icon={Plane} label="Flight" onPress={() => router.push({ pathname: '/travel', params: { mode: 'flight' } })} />
            <LineAction Icon={Bus} label="Bus" onPress={() => router.push({ pathname: '/travel', params: { mode: 'bus' } })} />
            <LineAction Icon={Hotel} label="Hotel" onPress={() => router.push({ pathname: '/travel', params: { mode: 'hotel' } })} />
          </ActionGrid>
        </Card>

        {/* Gold coins banner */}
        <Pressable onPress={() => router.push('/gold')} style={[styles.block, styles.goldStrip]}>
          <View style={styles.coin}>
            <T size={10} weight="bold" color="#7A5A0B">
              ₹
            </T>
          </View>
          <View style={{ flex: 1 }}>
            <T size="md" weight="semibold">
              {user ? user.goldCoins.toLocaleString('en-IN') : '—'} Gold Coins
            </T>
            <T size="sm" color={color.textSecondary}>
              Earn on every payment · 100 coins = ₹1 of gold
            </T>
          </View>
          <ChevronRight size={18} color={color.textMuted} />
        </Pressable>

      </ScrollView>

      <SaathiFab bottom={insets.bottom + 92} />
      <BottomBar bottom={insets.bottom} />
    </View>
  );
}

// ─── Promo carousel ──────────────────────────────────────────────────────────

const PROMOS = [
  { title: 'Super Secure Payments\nwith ', accent: 'Fingerprint', cta: 'Activate Now', Icon: ShieldCheck },
  { title: 'Scan & Pay\nwherever ', accent: 'you go', cta: 'Use Paytm UPI', Icon: ScanQrCode },
  { title: 'Gold coins on\n', accent: 'every payment', cta: 'View Coins', Icon: BadgePercent },
];

function PromoCarousel() {
  const [page, setPage] = useState(0);
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => setPage(Math.round(e.nativeEvent.contentOffset.x / W));
  return (
    <View>
      <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} onMomentumScrollEnd={onScroll} onScroll={onScroll} scrollEventThrottle={64}>
        {PROMOS.map((p, i) => (
          <View key={i} style={{ width: W, paddingHorizontal: space[5], paddingVertical: space[4], flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ flex: 1 }}>
              <T size="xl" weight="semibold" style={{ lineHeight: 28 }}>
                {p.title}
                <T size="xl" weight="semibold" color={i === 0 ? color.success : color.cyanInk}>
                  {p.accent}
                </T>
              </T>
              <Pressable
                style={styles.promoCta}
                onPress={() => (i === 2 ? router.push('/gold') : i === 1 ? router.push('/scan') : router.push('/fingerprint'))}
              >
                <T size="md" weight="semibold" color={color.navy}>
                  {p.cta}
                </T>
                <ChevronRight size={16} color={color.navy} strokeWidth={2} />
              </Pressable>
            </View>
            <PromoArt Icon={p.Icon} />
          </View>
        ))}
      </ScrollView>
      <View style={styles.dots}>
        {PROMOS.map((_, i) => (
          <View key={i} style={[styles.dot, i === page && styles.dotOn]} />
        ))}
      </View>
    </View>
  );
}

/** A phone and a QR standee drawn in code, standing in for Paytm's banner illustrations. */
function PromoArt({ Icon }: { Icon: typeof ShieldCheck }) {
  return (
    <View style={{ width: 132, height: 120 }}>
      <View style={styles.standee}>
        <QrCode size={34} color={color.navy} strokeWidth={1.5} />
      </View>
      <View style={styles.phone}>
        <View style={styles.phoneScreen}>
          <Icon size={36} color={color.navy} strokeWidth={1.5} />
        </View>
      </View>
    </View>
  );
}

// ─── Floating bottom bar ─────────────────────────────────────────────────────

function BottomBar({ bottom }: { bottom: number }) {
  const items = [
    { label: 'Wealth', Icon: TrendingUp, onPress: () => router.push('/wealth') },
    { label: 'Insurance', Icon: Umbrella, onPress: () => router.push('/insurance') },
    null,
    { label: 'Cashback', Icon: Gift, onPress: () => router.push('/cashback') },
    { label: 'Loan', Icon: Banknote, onPress: () => router.push('/loan') },
  ];
  return (
    <View style={[styles.bottomWrap, { bottom: bottom + space[3] }]} pointerEvents="box-none">
      <View style={styles.bottomBar}>
        {items.map((it, i) =>
          it ? (
            <Pressable key={i} onPress={it.onPress} style={styles.bottomItem} hitSlop={4}>
              <it.Icon size={22} color={color.text} strokeWidth={1.6} />
              <T size={11} weight="medium" style={{ marginTop: 2 }}>
                {it.label}
              </T>
            </Pressable>
          ) : (
            <View key={i} style={styles.bottomItem} />
          ),
        )}
      </View>
      <Pressable onPress={() => router.push('/scan')} style={({ pressed }) => [styles.scanFab, pressed && { opacity: 0.9 }]}>
        <ScanQrCode size={34} color="#FFFFFF" strokeWidth={1.75} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space[4], paddingBottom: space[2], backgroundColor: color.bg, gap: space[1] },
  headerIcon: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  unreadDot: { position: 'absolute', top: 8, right: 9, width: 8, height: 8, borderRadius: 4, backgroundColor: color.heart, borderWidth: 1.5, borderColor: color.bg },
  offline: { marginHorizontal: space[4], marginTop: space[2], padding: space[3], borderRadius: radius.md, backgroundColor: color.dangerTint },
  block: { marginHorizontal: space[4], marginTop: space[4] },
  pager: { alignSelf: 'center', width: 32, height: 4, borderRadius: 2, backgroundColor: '#E4E6EB', marginTop: space[5] },
  pagerOn: { width: 16, height: 4, borderRadius: 2, backgroundColor: '#7D8392' },
  tileRow: { flexDirection: 'row', gap: space[3] },
  tile: { backgroundColor: color.surface, borderRadius: radius.lg, padding: space[4], ...shadow.card },
  tileTall: { flex: 1, minHeight: 184 },
  tileSmall: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  chips: { paddingHorizontal: space[4], gap: space[2], marginTop: space[4] },
  quickChip: { flexDirection: 'row', alignItems: 'center', gap: space[2], height: 40, paddingHorizontal: space[4], borderRadius: radius.pill, backgroundColor: color.surface, ...shadow.card },
  promoCta: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 2, marginTop: space[4], height: 36, paddingHorizontal: space[4], borderRadius: radius.pill, backgroundColor: color.surface, ...shadow.card },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: -space[1] },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#D3D7DF' },
  dotOn: { width: 16, backgroundColor: color.navy },
  standee: { position: 'absolute', right: 0, top: 18, width: 58, height: 76, borderRadius: 8, backgroundColor: '#FFFFFF', borderWidth: 2, borderColor: color.cyan, alignItems: 'center', justifyContent: 'center', ...shadow.card },
  phone: { position: 'absolute', left: 8, top: 6, width: 70, height: 108, borderRadius: 14, backgroundColor: color.cyan, padding: 4, transform: [{ rotate: '-8deg' }], ...shadow.float },
  phoneScreen: { flex: 1, borderRadius: 10, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  goldStrip: { flexDirection: 'row', alignItems: 'center', gap: space[3], padding: space[4], borderRadius: radius.lg, backgroundColor: color.goldTint },
  coin: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#F3C64A', borderWidth: 2, borderColor: '#E0AE2E', alignItems: 'center', justifyContent: 'center' },
  bottomWrap: { position: 'absolute', left: space[4], right: space[4], alignItems: 'center' },
  bottomBar: { width: '100%', height: 64, borderRadius: radius.pill, backgroundColor: color.surface, flexDirection: 'row', alignItems: 'center', paddingHorizontal: space[2], ...shadow.float },
  bottomItem: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scanFab: { position: 'absolute', top: -14, width: 72, height: 72, borderRadius: 36, backgroundColor: color.navy, alignItems: 'center', justifyContent: 'center', borderWidth: 4, borderColor: color.surface, ...shadow.float },
});

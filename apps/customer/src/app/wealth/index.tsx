import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import Svg, { Polyline } from 'react-native-svg';
import { ChartCandlestick, ChevronRight, Layers, PiggyBank, Repeat, Shield } from 'lucide-react-native';
import { Card, Divider, FlowScreen, Hero, PillTabs, SegTabs, T, color, inr, radius, space } from '@paytm-clone/ui';
import { useApi } from '../../lib/useApi';

type Stock = { sym: string; name: string; price: number; chg: number; spark: number[]; hot: boolean; watch: boolean };
type Fund = { cat: string; sub: string; top: string; ret3y: number };
type W = { stocks: Stock[]; funds: Fund[]; sips: { id: string; fund: string; perDay: number; status: string }[] };

function Spark({ data, w = 72, h = 28, up }: { data: number[]; w?: number; h?: number; up: boolean }) {
  const min = Math.min(...data);
  const max = Math.max(...data);
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * w},${h - ((v - min) / (max - min || 1)) * h}`).join(' ');
  return (
    <Svg width={w} height={h}>
      <Polyline points={pts} fill="none" stroke={up ? color.success : color.danger} strokeWidth={1.75} />
    </Svg>
  );
}

export default function Wealth() {
  const { data } = useApi<W>('/c/wealth');
  const [tab, setTab] = useState<'home' | 'stocks' | 'mf'>('home');
  const [list, setList] = useState<'watch' | 'hot'>('watch');
  const stocks = (data?.stocks || []).filter((s) => (list === 'watch' ? s.watch : s.hot));
  const lead = data?.stocks.find((s) => s.sym === 'RELIANCE');

  return (
    <FlowScreen title="Paytm Money" subtitle="Stocks, mutual funds and SIPs" onBack={() => router.back()}>
      <SegTabs
        tabs={[
          { key: 'home', label: 'Home' },
          { key: 'stocks', label: 'Stocks' },
          { key: 'mf', label: 'Mutual Funds' },
        ]}
        value={tab}
        onChange={setTab}
      />

      {tab === 'home' ? (
        <>
          <Card>
            <T size="lg" weight="semibold" style={{ marginBottom: space[4] }}>
              Build Your Wealth
            </T>
            <View style={{ flexDirection: 'row' }}>
              {[
                { label: 'Stocks', Icon: ChartCandlestick, on: () => setTab('stocks') },
                { label: 'Mutual Funds', Icon: Layers, on: () => setTab('mf') },
                { label: 'SIPs', Icon: Repeat, on: () => router.push('/wealth/sip') },
              ].map((x) => (
                <Pressable key={x.label} onPress={x.on} style={{ flex: 1, alignItems: 'center', gap: space[2] }}>
                  <View style={styles.icon}>
                    <x.Icon size={24} color={color.navy} strokeWidth={1.5} />
                  </View>
                  <T size="sm" weight="medium">
                    {x.label}
                  </T>
                </Pressable>
              ))}
            </View>
          </Card>
          <Pressable onPress={() => router.push('/wealth/sip')}>
            <Hero>
              <T size="md" color={color.navy}>
                Start SIP from
              </T>
              <T size="h2" weight="bold" color={color.navy}>
                ₹21 per day
              </T>
              <T size="sm" color={color.textSecondary}>
                Invest in mutual funds, pause any time
              </T>
              <View style={{ position: 'absolute', right: space[5], bottom: space[4] }}>
                <PiggyBank size={44} color={color.cyanInk} strokeWidth={1.25} />
              </View>
            </Hero>
          </Pressable>
          {data?.sips.length ? (
            <Card>
              <T size="base" weight="semibold" style={{ marginBottom: space[2] }}>
                Your SIPs
              </T>
              {data.sips.map((s) => (
                <T key={s.id} size="md" color={color.textSecondary}>
                  {s.fund} · ₹{s.perDay}/day · {s.status}
                </T>
              ))}
            </Card>
          ) : null}
        </>
      ) : null}

      {tab === 'stocks' ? (
        <>
          {lead ? (
            <Card>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <View>
                  <T size="base" weight="semibold">
                    {lead.sym}
                  </T>
                  <T size="sm" color={color.textSecondary}>
                    NSE · {lead.name}
                  </T>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <T size="lg" weight="bold" tabular>
                    {inr(lead.price, { paise: true })}
                  </T>
                  <T size="sm" weight="semibold" color={lead.chg >= 0 ? color.success : color.danger} tabular>
                    {lead.chg >= 0 ? '+' : ''}
                    {lead.chg}%
                  </T>
                </View>
              </View>
              <View style={{ marginTop: space[3] }}>
                <Spark data={lead.spark} w={320} h={110} up={lead.chg >= 0} />
              </View>
            </Card>
          ) : null}
          <PillTabs
            tabs={[
              { key: 'watch', label: 'Watchlist' },
              { key: 'hot', label: 'Hot Stocks' },
            ]}
            value={list}
            onChange={setList}
          />
          <Card padded={false}>
            {stocks.map((s, i) => (
              <View key={s.sym}>
                <View style={styles.row}>
                  <View style={{ flex: 1 }}>
                    <T size="base" weight="semibold">
                      {s.sym}
                    </T>
                    <T size="sm" color={color.textSecondary} numberOfLines={1}>
                      {s.name}
                    </T>
                  </View>
                  <Spark data={s.spark} up={s.chg >= 0} />
                  <View style={{ alignItems: 'flex-end', width: 96 }}>
                    <T size="base" weight="semibold" tabular>
                      {inr(s.price, { paise: true })}
                    </T>
                    <T size="sm" weight="medium" tabular color={s.chg >= 0 ? color.success : color.danger}>
                      {s.chg >= 0 ? '+' : ''}
                      {s.chg}%
                    </T>
                  </View>
                </View>
                {i < stocks.length - 1 ? <Divider inset={16} /> : null}
              </View>
            ))}
          </Card>
          <T size="xs" color={color.textMuted} align="center">
            Prices may be delayed by up to 15 minutes.
          </T>
        </>
      ) : null}

      {tab === 'mf' ? (
        <>
          <PillTabs tabs={[{ key: 'explore', label: 'Explore' }, { key: 'top', label: 'Top Funds' }]} value="explore" onChange={() => {}} />
          {(data?.funds || []).map((f) => (
            <Pressable key={f.cat} onPress={() => router.push({ pathname: '/wealth/sip', params: { fund: f.top } })}>
              <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space[4] }}>
                <View style={styles.icon}>
                  <Shield size={22} color={color.navy} strokeWidth={1.5} />
                </View>
                <View style={{ flex: 1 }}>
                  <T size="base" weight="semibold">
                    {f.cat}
                  </T>
                  <T size="sm" color={color.textSecondary}>
                    {f.sub}
                  </T>
                  <T size="xs" color={color.textMuted} style={{ marginTop: 2 }}>
                    Top pick: {f.top} · {f.ret3y}% 3Y return (illustrative)
                  </T>
                </View>
                <ChevronRight size={18} color={color.textMuted} />
              </Card>
            </Pressable>
          ))}
        </>
      ) : null}
    </FlowScreen>
  );
}

const styles = StyleSheet.create({
  icon: { width: 52, height: 52, borderRadius: radius.md, backgroundColor: color.cyanTint, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: space[3], paddingHorizontal: space[4], paddingVertical: space[3] },
});

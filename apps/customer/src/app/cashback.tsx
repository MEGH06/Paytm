import React, { useRef, useState } from 'react';
import { Animated, Modal, Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Coins, Gift, IndianRupee, Plane, ShoppingBag, Sparkle, Ticket, UtensilsCrossed, X } from 'lucide-react-native';
import { Button, Card, FlowScreen, PillTabs, T, api, color, inr, radius, shadow, space } from '@paytm-clone/ui';
import { useApi } from '../lib/useApi';

type SC = { id: string; state: 'new' | 'revealed'; prize: number; coins?: number; from: string };
type Offer = { id: string; tag: string; title: string; sub: string; code: string };
type CB = { balance: number; cards: SC[]; offers: Offer[]; goldCoins: number };

export default function Cashback() {
  const { data, reload } = useApi<CB>('/c/cashback');
  const [tab, setTab] = useState<'rewards' | 'offers'>('rewards');
  const [otag, setOtag] = useState('All');
  const [open, setOpen] = useState<SC | null>(null);
  const fresh = (data?.cards || []).filter((c) => c.state === 'new');

  return (
    <FlowScreen title="Cashback" onBack={() => router.back()}>
      <Card style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ flex: 1 }}>
          <T size="sm" color={color.textSecondary}>
            Cashback balance
          </T>
          <T size="h1" weight="bold" tabular>
            {data ? inr(data.balance) : '—'}
          </T>
          <T size="xs" color={color.textMuted}>
            Continue using Paytm to earn more
          </T>
        </View>
        <View style={styles.coin}>
          <IndianRupee size={26} color="#7A5A0B" />
        </View>
      </Card>

      <PillTabs tabs={[{ key: 'rewards', label: 'My Rewards' }, { key: 'offers', label: 'Offers for You' }]} value={tab} onChange={setTab} />

      {tab === 'rewards' ? (
        <>
          <Card>
            <View style={{ flexDirection: 'row' }}>
              {[
                { label: 'Scratch Cards', Icon: Ticket, n: fresh.length },
                { label: 'Gold Coins', Icon: Coins, n: data?.goldCoins, to: '/gold' },
                { label: 'Vouchers', Icon: Gift },
                { label: 'Offers', Icon: ShoppingBag, on: () => setTab('offers') },
              ].map((x) => (
                <Pressable key={x.label} style={{ flex: 1, alignItems: 'center', gap: space[1] }} onPress={x.on || (x.to ? () => router.push(x.to as any) : undefined)}>
                  <View style={styles.tile}>
                    <x.Icon size={22} color={color.navy} strokeWidth={1.6} />
                  </View>
                  <T size="xs" weight="medium" align="center">
                    {x.label}
                  </T>
                  {x.n !== undefined ? (
                    <T size="xs" color={color.textSecondary} tabular>
                      {Number(x.n).toLocaleString('en-IN')}
                    </T>
                  ) : null}
                </Pressable>
              ))}
            </View>
          </Card>
          <T size="base" weight="semibold">
            Scratch cards
          </T>
          <View style={styles.grid}>
            {(data?.cards || []).map((c) => (
              <Pressable key={c.id} onPress={() => setOpen(c)} style={[styles.sc, c.state === 'revealed' && styles.scOpen]}>
                {c.state === 'new' ? (
                  <>
                    <Sparkle size={28} color="#FFFFFF" fill="#FFD84D" />
                    <T size="sm" weight="semibold" color="#FFFFFF" align="center">
                      Scratch & win
                    </T>
                  </>
                ) : (
                  <>
                    <T size="xl" weight="bold" tabular>
                      {c.prize ? inr(c.prize) : `${c.coins} coins`}
                    </T>
                    <T size="xs" color={color.textSecondary} align="center">
                      Won on {c.from}
                    </T>
                  </>
                )}
              </Pressable>
            ))}
          </View>
        </>
      ) : (
        <>
          <PillTabs tabs={['All', 'Shopping', 'Travel', 'Food'].map((k) => ({ key: k, label: k }))} value={otag} onChange={setOtag} />
          {(data?.offers || [])
            .filter((o) => otag === 'All' || o.tag === otag)
            .map((o) => {
              const Icon = o.tag === 'Travel' ? Plane : o.tag === 'Food' ? UtensilsCrossed : ShoppingBag;
              return (
                <Card key={o.id} style={{ flexDirection: 'row', gap: space[3] }}>
                  <View style={styles.tile}>
                    <Icon size={20} color={color.navy} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <T size="base" weight="semibold">
                      {o.title}
                    </T>
                    <T size="sm" color={color.textSecondary}>
                      {o.sub} · code {o.code}
                    </T>
                  </View>
                </Card>
              );
            })}
        </>
      )}

      <ScratchModal
        card={open}
        onClose={() => {
          setOpen(null);
          reload();
        }}
      />
    </FlowScreen>
  );
}

function ScratchModal({ card, onClose }: { card: SC | null; onClose: () => void }) {
  const cover = useRef(new Animated.Value(1)).current;
  const [revealed, setRevealed] = useState<SC | null>(null);

  const scratch = async () => {
    if (!card) return;
    const r = await api.post<{ card: SC }>('/c/cashback/scratch', { id: card.id });
    setRevealed(r.card);
    Animated.timing(cover, { toValue: 0, duration: 600, useNativeDriver: true }).start();
  };
  const shown = revealed || (card?.state === 'revealed' ? card : null);

  return (
    <Modal
      visible={!!card}
      transparent
      animationType="fade"
      onShow={() => {
        cover.setValue(card?.state === 'revealed' ? 0 : 1);
        setRevealed(null);
      }}
      onRequestClose={onClose}
    >
      <View style={styles.scrim}>
        <Pressable style={styles.close} onPress={onClose}>
          <X size={20} color="#FFFFFF" />
        </Pressable>
        <T size="lg" weight="semibold" color="#FFFFFF" style={{ marginBottom: space[4] }}>
          {shown ? (shown.prize || shown.coins ? 'Yay! You won' : 'Better luck next time') : 'Scratch the card and win a reward'}
        </T>
        <View style={styles.big}>
          <T size={44} weight="bold" tabular>
            {card ? (card.prize ? inr(card.prize) : `${card.coins} coins`) : ''}
          </T>
          <T size="md" color={color.textSecondary}>
            {card?.prize ? 'Cashback credited to your Paytm account' : 'Gold coins added'}
          </T>
          <Animated.View pointerEvents={shown ? 'none' : 'auto'} style={[StyleSheet.absoluteFill, styles.cover, { opacity: cover }]}>
            <Pressable style={styles.coverInner} onPress={scratch}>
              <View style={styles.medal}>
                <IndianRupee size={40} color="#7A5A0B" />
              </View>
              <View style={styles.scratchBtn}>
                <T size="md" weight="semibold" color={color.navy}>
                  Scratch Now
                </T>
              </View>
            </Pressable>
          </Animated.View>
        </View>
        {shown ? <Button title="Done" style={{ alignSelf: 'stretch', marginTop: space[6] }} onPress={onClose} /> : null}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  coin: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#F3C64A', borderWidth: 3, borderColor: '#E0AE2E', alignItems: 'center', justifyContent: 'center' },
  tile: { width: 48, height: 48, borderRadius: radius.md, backgroundColor: color.cyanTint, alignItems: 'center', justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space[3] },
  sc: { width: '47%', aspectRatio: 1, borderRadius: radius.lg, backgroundColor: '#6A4BD8', alignItems: 'center', justifyContent: 'center', gap: space[2], padding: space[3] },
  scOpen: { backgroundColor: color.surface, ...shadow.card },
  scrim: { flex: 1, backgroundColor: 'rgba(10,14,28,0.85)', alignItems: 'center', justifyContent: 'center', padding: space[6] },
  close: { position: 'absolute', top: 60, right: space[5], width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  big: { width: 260, height: 260, borderRadius: radius.xl, backgroundColor: color.surface, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  cover: { backgroundColor: '#6A4BD8' },
  coverInner: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space[5] },
  medal: { width: 96, height: 96, borderRadius: 48, backgroundColor: '#F3C64A', borderWidth: 5, borderColor: '#E0AE2E', alignItems: 'center', justifyContent: 'center' },
  scratchBtn: { backgroundColor: '#FFFFFF', borderRadius: radius.pill, paddingHorizontal: space[5], height: 40, justifyContent: 'center' },
});

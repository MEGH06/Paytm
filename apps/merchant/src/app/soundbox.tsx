import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BatteryMedium, Check, Signal, Volume2, Zap } from 'lucide-react-native';
import { Button, Card, Divider, PaytmWordmark, T, TopBar, api, color, inr, radius, space, time12 } from '@paytm-clone/ui';
import { LANGUAGES, useSoundbox } from '../lib/soundbox';

export default function Soundbox() {
  const insets = useSafeAreaInsets();
  const { home, announce, muted, setMuted, refresh } = useSoundbox();
  const sb = home?.merchant.soundbox;
  const [busy, setBusy] = useState(false);

  const setLanguage = async (language: string) => {
    await api.post('/m/soundbox', { language });
    await refresh();
    announce(100, language);
  };

  const simulate = async () => {
    setBusy(true);
    try {
      await api.post('/m/simulate', {});
      await refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: color.bg, paddingTop: insets.top }}>
      <TopBar title="Soundbox" subtitle="Instant transaction updates" onBack={() => router.back()} />
      <ScrollView contentContainerStyle={{ padding: space[4], gap: space[4], paddingBottom: insets.bottom + space[8] }}>
        {/* Device */}
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space[4] }}>
          <View style={styles.device}>
            <View style={styles.deviceScreen}>
              <PaytmWordmark height={12} onDark />
            </View>
            <View style={styles.grille}>
              {Array.from({ length: 12 }).map((_, i) => (
                <View key={i} style={styles.hole} />
              ))}
            </View>
          </View>
          <View style={{ flex: 1 }}>
            <T size="base" weight="semibold">
              {sb?.model || 'Soundbox'}
            </T>
            <T size="sm" color={color.textSecondary}>
              Serial {sb?.serial}
            </T>
            <View style={{ flexDirection: 'row', gap: space[3], marginTop: space[2] }}>
              <Meta Icon={Zap} label={sb?.status === 'active' ? 'Active' : 'Offline'} tint={color.success} />
              <Meta Icon={Signal} label={sb?.network || ''} />
              <Meta Icon={BatteryMedium} label={`${sb?.battery ?? 0}%`} />
            </View>
          </View>
        </Card>

        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ flex: 1 }}>
              <T size="base" weight="semibold">
                Announce payments
              </T>
              <T size="sm" color={color.textSecondary}>
                Also plays on this phone
              </T>
            </View>
            <Switch value={!muted} onValueChange={(v) => setMuted(!v)} trackColor={{ true: color.cyan, false: '#D5D9E0' }} />
          </View>
          <View style={{ flexDirection: 'row', gap: space[3], marginTop: space[4] }}>
            <Button title="Test" kind="secondary" Icon={Volume2} style={{ flex: 1 }} onPress={() => announce(200)} />
            <Button title="Test payment" style={{ flex: 1.4 }} loading={busy} onPress={simulate} />
          </View>
          <T size="xs" color={color.textMuted} style={{ marginTop: space[2] }}>
            Sends a small test payment so you can hear the Soundbox.
          </T>
        </Card>

        <Card padded={false}>
          <T size="base" weight="semibold" style={{ padding: space[4], paddingBottom: space[2] }}>
            Choose from 11 language options
          </T>
          {LANGUAGES.map((l, i) => {
            const on = sb?.language === l.name;
            return (
              <View key={l.name}>
                <Pressable style={({ pressed }) => [styles.lang, pressed && { backgroundColor: color.surfaceSunken }]} onPress={() => setLanguage(l.name)}>
                  <T size="base" weight={on ? 'semibold' : 'regular'} style={{ flex: 1 }}>
                    {l.name}
                  </T>
                  {on ? <Check size={20} color={color.cyanInk} strokeWidth={2.25} /> : null}
                </Pressable>
                {i < LANGUAGES.length - 1 ? <Divider inset={16} /> : null}
              </View>
            );
          })}
        </Card>

        <Card padded={false}>
          <T size="base" weight="semibold" style={{ padding: space[4], paddingBottom: space[2] }}>
            Recent announcements
          </T>
          {(home?.recent || []).slice(0, 5).map((p, i) => (
            <View key={p.id}>
              <Pressable style={styles.lang} onPress={() => announce(p.amount)}>
                <Volume2 size={18} color={color.textSecondary} />
                <T size="md" style={{ flex: 1, marginLeft: space[3] }}>
                  Received {inr(p.amount)} on Paytm
                </T>
                <T size="sm" color={color.textMuted}>
                  {time12(new Date(p.createdAt))}
                </T>
              </Pressable>
              {i < 4 ? <Divider inset={16} /> : null}
            </View>
          ))}
        </Card>
      </ScrollView>
    </View>
  );
}

function Meta({ Icon, label, tint }: { Icon: typeof Zap; label: string; tint?: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      <Icon size={14} color={tint || color.textSecondary} />
      <T size="sm" color={tint || color.textSecondary}>
        {label}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  device: { width: 72, height: 96, borderRadius: 14, backgroundColor: '#1D2A6B', padding: 6, alignItems: 'center' },
  deviceScreen: { width: '100%', height: 30, borderRadius: 6, backgroundColor: '#0F1747', alignItems: 'center', justifyContent: 'center' },
  grille: { flexDirection: 'row', flexWrap: 'wrap', gap: 5, width: 44, marginTop: 10, justifyContent: 'center' },
  hole: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#3A4A9A' },
  lang: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space[4], height: 52 },
});

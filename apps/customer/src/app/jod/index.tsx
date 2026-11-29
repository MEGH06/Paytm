import React, { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { ChevronRight, KeyRound, Send, ShieldCheck } from 'lucide-react-native';
import { Card, FlowScreen, JodMark, Pill, SimulatedNote, T, VoiceButton, api, color, label, radius, rs, space, useJodConnected, useJodData } from '@paytm-clone/ui';
import type { JodMissionSummary, Tone } from '@paytm-clone/ui';

const EXAMPLE = 'I need 10 kg of basmati rice, 5 kg of sugar and 3 litres of cooking oil. Find me the best deals. My budget is ₹2,500, and I need everything today.';
const missionTone = (s: string): Tone => (['COMPLETED'].includes(s) ? 'ok' : ['OFFERS_READY', 'AWAITING_AUTHORIZATION', 'REQUIRES_HUMAN_INTERVENTION'].includes(s) ? 'warn' : ['CANCELLED', 'REJECTED', 'EXPIRED'].includes(s) ? 'muted' : 'info');

export default function JodHome() {
  const params = useLocalSearchParams<{ text?: string }>();
  const [text, setText] = useState(params.text || '');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const live = useJodConnected();
  const { data } = useJodData<{ missions: JodMissionSummary[] }>('/jod/c/missions', (e) => e.type === 'mission' || e.type === 'notify' || e.type === 'negotiation');
  const missions = data?.missions || [];

  const send = async () => {
    if (!text.trim() || busy) return;
    setBusy(true);
    setErr(null);
    try {
      const m = await api.post<JodMissionSummary>('/jod/c/missions', { text });
      setText('');
      router.push({ pathname: '/jod/[id]', params: { id: m.id } });
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <FlowScreen
      title="My AI Agent"
      subtitle="Paytm Jod · your agent negotiates with merchants for you"
      onBack={() => router.back()}
      right={
        <View style={styles.live}>
          <View style={[styles.dot, { backgroundColor: live ? color.success : color.textMuted }]} />
          <T size={11} weight="semibold" color={live ? color.success : color.textMuted}>
            {live ? 'Live' : 'Offline'}
          </T>
        </View>
      }
    >
      <View style={styles.composer}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2], marginBottom: space[2] }}>
          <JodMark size={20} onDark />
          <T size="sm" weight="semibold" color="#FFFFFF">
            What should your agent get done?
          </T>
        </View>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder="Type, or tap the mic and speak in any language"
          placeholderTextColor="rgba(255,255,255,0.55)"
          multiline
          style={styles.input}
        />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[3], marginTop: space[3] }}>
          <VoiceButton onText={(t) => setText((x) => (x ? x + ' ' : '') + t)} tint={color.cyan} />
          <Pressable onPress={() => setText(EXAMPLE)} style={{ flex: 1 }}>
            <T size="xs" color="rgba(255,255,255,0.75)" numberOfLines={2}>
              Try: “{EXAMPLE.slice(0, 70)}…”
            </T>
          </Pressable>
          <Pressable onPress={send} disabled={!text.trim() || busy} style={[styles.send, (!text.trim() || busy) && { opacity: 0.45 }]} accessibilityLabel="Send to my agent">
            <Send size={18} color={color.navy} />
          </Pressable>
        </View>
        {err ? (
          <T size="xs" color="#FFD2D2" style={{ marginTop: space[2] }}>
            {err}
          </T>
        ) : null}
      </View>

      <Pressable onPress={() => router.push('/jod/permissions')} style={styles.row}>
        <KeyRound size={20} color={color.navy} />
        <View style={{ flex: 1 }}>
          <T size="md" weight="semibold">
            Spending permissions
          </T>
          <T size="xs" color={color.textSecondary}>
            Limits you give your agent. It never sees your UPI PIN or bank login.
          </T>
        </View>
        <ChevronRight size={18} color={color.textMuted} />
      </Pressable>

      <T size="lg" weight="semibold">
        {missions.length ? 'Missions' : 'No missions yet'}
      </T>
      {missions.map((m) => (
        <Pressable key={m.id} onPress={() => router.push({ pathname: '/jod/[id]', params: { id: m.id } })}>
          <Card>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}>
              <T size="base" weight="semibold" style={{ flex: 1 }} numberOfLines={1}>
                {m.title}
              </T>
              <Pill label={m.paused ? 'Paused' : label(m.status)} tone={m.paused ? 'muted' : missionTone(m.status)} />
            </View>
            <T size="sm" color={color.textSecondary} numberOfLines={2} style={{ marginTop: 2 }}>
              {m.text}
            </T>
            <View style={styles.stats}>
              <Stat k="Merchants" v={String(m.merchantsFound)} />
              <Stat k="Offers" v={String(m.offers)} />
              <Stat k="Agreed" v={String(m.agreed)} />
              <Stat k="Saved" v={rs(m.savingsPaise)} />
            </View>
          </Card>
        </Pressable>
      ))}

      <Card style={{ gap: space[2] }}>
        <View style={{ flexDirection: 'row', gap: space[2], alignItems: 'center' }}>
          <ShieldCheck size={18} color={color.navy} />
          <T size="md" weight="semibold">
            How your agent works
          </T>
        </View>
        <T size="sm" color={color.textSecondary}>
          It finds merchants on Paytm, negotiates with each merchant’s own agent, and shortlists deals. You choose, set a spending limit, and approve with your UPI PIN. Pakka marks an order complete only after delivery is verified.
        </T>
      </Card>
    </FlowScreen>
  );
}

function Stat({ k, v }: { k: string; v: string }) {
  return (
    <View style={{ flex: 1 }}>
      <T size="md" weight="semibold" tabular>
        {v}
      </T>
      <T size="xs" color={color.textMuted}>
        {k}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  live: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: space[3] },
  dot: { width: 8, height: 8, borderRadius: 4 },
  composer: { backgroundColor: color.navy, borderRadius: radius.xl, padding: space[4] },
  input: { minHeight: 88, maxHeight: 160, color: '#FFFFFF', fontFamily: 'Inter_500Medium', fontSize: 16, lineHeight: 22, textAlignVertical: 'top' },
  send: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: space[3], padding: space[4], borderRadius: radius.lg, backgroundColor: color.surface },
  stats: { flexDirection: 'row', marginTop: space[3], paddingTop: space[3], borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.hairline },
});

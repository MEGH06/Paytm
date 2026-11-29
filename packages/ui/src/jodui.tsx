// Jod UI shared by both apps: the live agent message board, the voice button
// (ElevenLabs transcription) and the notification banner.
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RecordingPresets, requestRecordingPermissionsAsync, setAudioModeAsync, useAudioRecorder } from 'expo-audio';
import { Mic, Square, Zap } from 'lucide-react-native';
import { T } from './components';
import { color, radius, shadow, space } from './theme';
import { transcribeRecording } from './voice';
import type { JodEvent, JodMessage } from './jod';
import { rs, useJodEvent } from './jod';

const TYPE_LABEL: Record<string, string> = {
  REQUEST_QUOTE: 'Request for quote',
  QUOTE: 'Quote',
  COUNTER_OFFER: 'Counter-offer',
  ACCEPT_OFFER: 'Accepted',
  REJECT_OFFER: 'Rejected',
  REQUEST_CLARIFICATION: 'Question',
  CLARIFICATION: 'Answer',
  PROPOSE_SUBSTITUTION: 'Substitute',
  RESERVE_INVENTORY: 'Stock reserved',
  RELEASE_INVENTORY: 'Stock released',
  CREATE_ORDER: 'Order',
  REQUEST_AUTHORIZATION: 'Authorization',
  REQUEST_PAYMENT: 'Payment request',
  PAYMENT_CONFIRMED: 'Payment confirmed',
  PAYMENT_FAILED: 'Payment failed',
  FULFILMENT_UPDATE: 'Fulfilment',
  EXCEPTION: 'Exception',
  CANCEL_ORDER: 'Cancelled',
  ORDER_COMPLETED: 'Pakka',
};
const TYPE_TINT: Record<string, string> = { ACCEPT_OFFER: color.success, REJECT_OFFER: color.danger, PAYMENT_CONFIRMED: color.success, PAYMENT_FAILED: color.danger, ORDER_COMPLETED: color.success, EXCEPTION: color.warning, CANCEL_ORDER: color.danger, QUOTE: color.cyanInk, COUNTER_OFFER: '#8A5A00' };
const NETWORK_TYPES = new Set(['RESERVE_INVENTORY', 'RELEASE_INVENTORY', 'PAYMENT_CONFIRMED', 'PAYMENT_FAILED', 'ORDER_COMPLETED', 'REQUEST_AUTHORIZATION', 'EXCEPTION']);
const time = (iso: string) => new Date(iso).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', second: '2-digit' });

/**
 * Agent-to-agent conversation. `self` is the agent whose bubbles sit on the right.
 * `annotate` lets the merchant app add private margin notes under its own offers.
 */
export function MessageBoard({
  messages,
  self,
  nameOf,
  thinking,
  annotate,
  empty,
  showRecipient,
}: {
  messages: JodMessage[];
  self: (from: string) => boolean;
  nameOf: (agentId: string) => string;
  thinking?: { name: string; mine: boolean }[];
  annotate?: (m: JodMessage) => React.ReactNode;
  empty?: string;
  showRecipient?: boolean;
}) {
  return (
    <View style={{ gap: space[3] }}>
      {!messages.length ? (
        <T size="sm" color={color.textMuted} align="center" style={{ paddingVertical: space[6] }}>
          {empty || 'Waiting for the first message…'}
        </T>
      ) : null}
      {messages.map((m) => {
        if (m.from === 'jod' || (NETWORK_TYPES.has(m.type) && !m.payload?.totalPaise)) {
          return (
            <View key={m.id} style={styles.sys}>
              <View style={[styles.sysDot, { backgroundColor: TYPE_TINT[m.type] || color.textMuted }]} />
              <T size="xs" color={color.textSecondary} style={{ flexShrink: 1 }}>
                <T size="xs" weight="semibold" color={TYPE_TINT[m.type] || color.textSecondary}>
                  {TYPE_LABEL[m.type] || m.type}
                </T>
                {'  '}
                {m.text}
              </T>
            </View>
          );
        }
        const mine = self(m.from);
        const p = m.payload || {};
        return (
          <View key={m.id} style={{ alignItems: mine ? 'flex-end' : 'flex-start' }}>
            <T size={11} color={color.textMuted} style={{ marginBottom: 2, marginHorizontal: space[1] }}>
              {nameOf(m.from)}
              {showRecipient ? ` → ${p._broadcast ? `${p._broadcast} merchants` : nameOf(m.to)}` : ''} · {time(m.at)}
            </T>
            <View style={[styles.bubble, mine ? styles.mine : styles.theirs]}>
              <View style={[styles.type, { backgroundColor: mine ? 'rgba(255,255,255,0.16)' : color.surfaceSunken }]}>
                <T size={10} weight="bold" color={mine ? '#FFFFFF' : TYPE_TINT[m.type] || color.textSecondary}>
                  {(TYPE_LABEL[m.type] || m.type).toUpperCase()}
                </T>
              </View>
              <T size="md" color={mine ? '#FFFFFF' : color.text} style={{ lineHeight: 20 }}>
                {m.text}
              </T>
              {p.totalPaise ? (
                <View style={[styles.offer, { borderTopColor: mine ? 'rgba(255,255,255,0.2)' : color.hairline }]}>
                  <T size="sm" weight="bold" color={mine ? '#FFFFFF' : color.text} tabular>
                    {rs(p.totalPaise)}
                  </T>
                  <T size="xs" color={mine ? 'rgba(255,255,255,0.8)' : color.textSecondary} style={{ flexShrink: 1 }}>
                    {p.lines ? `${p.lines.length} item${p.lines.length > 1 ? 's' : ''} · ` : ''}
                    {p.deliveryPaise ? `delivery ${rs(p.deliveryPaise)}` : p.delivery === 'pickup' ? 'pickup' : 'free delivery'}
                    {p.version ? ` · v${p.version}` : ''}
                  </T>
                </View>
              ) : null}
            </View>
            {annotate ? annotate(m) : null}
          </View>
        );
      })}
      {(thinking || []).map((t) => (
        <View key={t.name} style={{ alignItems: t.mine ? 'flex-end' : 'flex-start' }}>
          <View style={[styles.typing, t.mine && { backgroundColor: color.cyanTint }]}>
            <ActivityIndicator size="small" color={color.navy} />
            <T size="xs" color={color.textSecondary}>
              {t.name} is thinking…
            </T>
          </View>
        </View>
      ))}
    </View>
  );
}

/** Record, transcribe with ElevenLabs (via the demo server), hand the text back. */
export function VoiceButton({ onText, size = 44, tint = color.navy }: { onText: (text: string) => void; size?: number; tint?: string }) {
  const rec = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const [state, setState] = useState<'idle' | 'recording' | 'working'>('idle');
  const [err, setErr] = useState<string | null>(null);
  const pulse = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (state !== 'recording') return;
    const a = Animated.loop(Animated.sequence([Animated.timing(pulse, { toValue: 1.15, duration: 500, useNativeDriver: true }), Animated.timing(pulse, { toValue: 1, duration: 500, useNativeDriver: true })]));
    a.start();
    return () => a.stop();
  }, [state, pulse]);

  const start = async () => {
    setErr(null);
    const perm = await requestRecordingPermissionsAsync();
    if (!perm.granted) return setErr('Microphone permission is off');
    await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
    await rec.prepareToRecordAsync();
    rec.record();
    setState('recording');
  };
  const stop = async () => {
    setState('working');
    try {
      await rec.stop();
      await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true }).catch(() => {});
      const uri = rec.uri;
      if (!uri) throw new Error('No recording');
      const { text } = await transcribeRecording(uri);
      if (text) onText(text);
    } catch (e: any) {
      setErr(e.message || 'Voice failed');
    } finally {
      setState('idle');
    }
  };
  return (
    <View style={{ alignItems: 'center' }}>
      <Animated.View style={{ transform: [{ scale: pulse }] }}>
        <Pressable
          onPress={state === 'recording' ? stop : state === 'idle' ? start : undefined}
          accessibilityLabel={state === 'recording' ? 'Stop recording' : 'Speak your request'}
          style={[styles.mic, { width: size, height: size, borderRadius: size / 2, backgroundColor: state === 'recording' ? color.danger : tint }]}
        >
          {state === 'working' ? <ActivityIndicator color="#FFFFFF" /> : state === 'recording' ? <Square size={size * 0.36} color="#FFFFFF" fill="#FFFFFF" /> : <Mic size={size * 0.45} color="#FFFFFF" />}
        </Pressable>
      </Animated.View>
      {err ? (
        <T size={10} color={color.danger} style={{ marginTop: 2, maxWidth: 120 }} align="center">
          {err}
        </T>
      ) : null}
    </View>
  );
}

/** Banner for meaningful Jod milestones, driven by 'notify' events. */
export function JodBanner({ audience, onOpen, onArrive }: { audience: string; onOpen: (n: any) => void; onArrive?: (n: any) => void }) {
  const insets = useSafeAreaInsets();
  const [n, setN] = useState<any>(null);
  const y = useRef(new Animated.Value(-160)).current;
  const hide = useRef<ReturnType<typeof setTimeout> | null>(null);
  useJodEvent((e: JodEvent) => {
    if (e.type !== 'notify' || !e.aud.includes(audience)) return;
    setN(e.data);
    onArrive?.(e.data);
    Animated.spring(y, { toValue: 0, useNativeDriver: true, friction: 8 }).start();
    if (hide.current) clearTimeout(hide.current);
    hide.current = setTimeout(() => Animated.timing(y, { toValue: -160, duration: 250, useNativeDriver: true }).start(), 4500);
  });
  if (!n) return null;
  return (
    <Animated.View pointerEvents="box-none" style={[styles.bannerWrap, { top: insets.top + space[2], transform: [{ translateY: y }] }]}>
      <Pressable
        onPress={() => {
          Animated.timing(y, { toValue: -160, duration: 200, useNativeDriver: true }).start();
          onOpen(n);
        }}
        style={styles.banner}
      >
        <View style={styles.bannerIcon}>
          <Zap size={16} color={color.navy} fill={color.cyan} />
        </View>
        <View style={{ flex: 1 }}>
          <T size="sm" weight="semibold" color="#FFFFFF" numberOfLines={1}>
            {n.title}
          </T>
          <T size="xs" color="rgba(255,255,255,0.85)" numberOfLines={2}>
            {n.body}
          </T>
        </View>
      </Pressable>
    </Animated.View>
  );
}

/** "Jod" mark: two linked nodes, used wherever the agent network appears. */
export function JodMark({ size = 22, onDark = false }: { size?: number; onDark?: boolean }) {
  const c1 = onDark ? '#FFFFFF' : color.navy;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ position: 'absolute', left: 0, top: size * 0.18, width: size * 0.56, height: size * 0.56, borderRadius: size, borderWidth: size * 0.12, borderColor: c1 }} />
      <View style={{ position: 'absolute', right: 0, bottom: size * 0.18, width: size * 0.56, height: size * 0.56, borderRadius: size, borderWidth: size * 0.12, borderColor: color.cyan }} />
    </View>
  );
}

const styles = StyleSheet.create({
  sys: { flexDirection: 'row', alignItems: 'center', gap: space[2], alignSelf: 'center', maxWidth: '92%', paddingHorizontal: space[3], paddingVertical: 6, borderRadius: radius.pill, backgroundColor: color.surfaceSunken },
  sysDot: { width: 6, height: 6, borderRadius: 3 },
  bubble: { maxWidth: '86%', borderRadius: radius.lg, paddingHorizontal: space[3], paddingVertical: space[3], gap: 6 },
  mine: { backgroundColor: color.navy, borderBottomRightRadius: 4 },
  theirs: { backgroundColor: color.surface, borderBottomLeftRadius: 4, borderWidth: StyleSheet.hairlineWidth, borderColor: color.hairline },
  type: { alignSelf: 'flex-start', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  offer: { flexDirection: 'row', alignItems: 'center', gap: space[2], paddingTop: 6, borderTopWidth: StyleSheet.hairlineWidth },
  typing: { flexDirection: 'row', alignItems: 'center', gap: space[2], paddingHorizontal: space[3], paddingVertical: space[2], borderRadius: radius.pill, backgroundColor: color.surface },
  mic: { alignItems: 'center', justifyContent: 'center' },
  bannerWrap: { position: 'absolute', left: space[3], right: space[3], zIndex: 100 },
  banner: { flexDirection: 'row', alignItems: 'center', gap: space[3], padding: space[3], borderRadius: radius.lg, backgroundColor: color.navy, ...shadow.float },
  bannerIcon: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
});

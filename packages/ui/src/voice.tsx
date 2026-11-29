// Paytm Saathi: one continuous voice conversation that lives above the whole app.
// Listen → (user pauses) → transcribe (ElevenLabs) → understand and act (OpenAI on the demo
// server) → speak (ElevenLabs, streamed) → listen again, turn after turn.
//   • Talk while Saathi speaks: it stops and listens.
//   • Pause mid-sentence and carry on while Saathi is still thinking: it drops that half-turn
//     and waits for the whole sentence.
//   • When Saathi opens a screen it shrinks to a floating orb and the conversation continues.
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Animated, Easing, KeyboardAvoidingView, PanResponder, Platform, Pressable, ScrollView, StyleSheet, TextInput, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import { router, useGlobalSearchParams, usePathname } from 'expo-router';
import { RecordingPresets, createAudioPlayer, requestRecordingPermissionsAsync, setAudioModeAsync, useAudioRecorder, useAudioRecorderState } from 'expo-audio';
import { File } from 'expo-file-system';
import { ArrowUpRight, Check, ChevronDown, Keyboard, Mic, Play, Send, X } from 'lucide-react-native';
import { T } from './components';
import { color, radius, shadow, space } from './theme';
import { API_BASE, api } from './api';

export type VoiceAction = { screen: string; pathname: string; params?: Record<string, string> };
export type VoiceState = 'idle' | 'listening' | 'transcribing' | 'thinking' | 'speaking';
type Turn = { role: 'user' | 'assistant'; text: string; lang?: string; action?: VoiceAction | null };
type Reply = { say: string; lang: string; action: VoiceAction | null };

const LANG_NAME: Record<string, string> = { en: 'English', hi: 'हिन्दी', bn: 'বাংলা', mr: 'मराठी', ta: 'தமிழ்', te: 'తెలుగు', gu: 'ગુજરાતી', kn: 'ಕನ್ನಡ', ml: 'മലയാളം', pa: 'ਪੰਜਾਬੀ', or: 'ଓଡ଼ିଆ', ur: 'اردو' };
const SILENCE_MS = 1200; // pause that ends a turn
const RESUME_SAMPLES = 2; // ~0.2 s of speech while thinking = user is still talking

// ─── audio helpers ───────────────────────────────────────────────────────────
let selectedVoice = 'assistant';
export const setSaathiVoice = (id: string) => (selectedVoice = id);
export const getSaathiVoice = () => selectedVoice;

let player: ReturnType<typeof createAudioPlayer> | null = null;
let pending: ((how: 'done' | 'stopped') => void) | null = null;
function stopVoice() {
  try {
    player?.pause();
    player?.remove();
  } catch {}
  player = null;
  pending?.('stopped');
  pending = null;
}
/** Play speech; resolves 'done' when it ends or 'stopped' if interrupted. */
async function playVoice(text: string, lang: string, { keepMic = false, voice }: { keepMic?: boolean; voice?: string } = {}): Promise<'done' | 'stopped'> {
  stopVoice();
  if (!keepMic) await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true }).catch(() => {});
  return new Promise((resolve) => {
    pending = resolve;
    const finish = (how: 'done' | 'stopped') => {
      if (pending !== resolve) return;
      pending = null;
      resolve(how);
    };
    try {
      const p = createAudioPlayer({ uri: `${API_BASE}/jod/tts?voice=${encodeURIComponent(voice || selectedVoice)}&lang=${encodeURIComponent(lang)}&text=${encodeURIComponent(text.slice(0, 600))}` });
      player = p;
      const sub = p.addListener('playbackStatusUpdate', (s: any) => {
        if (s.didJustFinish) {
          sub.remove();
          finish('done');
        }
      });
      p.play();
      setTimeout(() => finish('done'), 5000 + text.length * 95); // safety net
    } catch {
      finish('done');
    }
  });
}

async function toBase64(uri: string): Promise<string> {
  if (Platform.OS === 'web') {
    const bytes = new Uint8Array(await (await fetch(uri)).arrayBuffer());
    let s = '';
    for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(s);
  }
  return new File(uri).base64();
}
/**
 * Transcribe a recording with ElevenLabs via the demo server. The audio travels as base64 JSON:
 * Expo's fetch does not accept React Native `{ uri }` file parts in FormData.
 */
export async function transcribeRecording(uri: string): Promise<{ text: string; language: string | null }> {
  return transcribeAudio(await toBase64(uri));
}
async function transcribeAudio(audio: string): Promise<{ text: string; language: string | null }> {
  const web = Platform.OS === 'web';
  const r = await api.post<{ text: string; language: string | null }>('/voice/stt', { audio, mime: web ? 'audio/webm' : 'audio/m4a', name: web ? 'voice.webm' : 'voice.m4a' });
  return { text: (r.text || '').replace(/\(.*?\)/g, '').replace(/\s+/g, ' ').trim(), language: r.language };
}
const join = (a?: string | null, b?: string | null) => [a, b].filter(Boolean).join(' ').trim();

// ─── the session ─────────────────────────────────────────────────────────────
export function useVoiceSession({ app, mode, screen, onAction, continuous }: { app: 'customer' | 'merchant'; mode: 'nav' | 'chat'; screen?: string; onAction: (a: VoiceAction) => void; continuous?: boolean }) {
  const rec = useAudioRecorder({ ...RecordingPresets.HIGH_QUALITY, isMeteringEnabled: true });
  const recState = useAudioRecorderState(rec, 90);
  const [state, setState] = useState<VoiceState>('idle');
  const [turns, setTurns] = useState<Turn[]>([]);
  const [lang, setLang] = useState<string>('hi');
  const [error, setError] = useState<string | null>(null);
  const [level, setLevel] = useState(0);
  const stateRef = useRef<VoiceState>('idle');
  const turnsRef = useRef<Turn[]>([]);
  const screenRef = useRef(screen);
  const onActionRef = useRef(onAction);
  const recording = useRef(false);
  const vad = useRef({ floor: -60, spoke: false, quietSince: 0, startedAt: 0, run: 0, speechAt: 0 });
  const monitor = useRef({ on: false, startedAt: 0, samples: [] as number[] }); // barge-in while speaking
  const follow = useRef({ on: false, floor: -60, hot: 0 }); // user resumes while Saathi thinks
  const turnId = useRef(0);
  const asking = useRef<{ text: string; id: number } | null>(null);
  const carry = useRef<{ text: string; bubble: boolean } | null>(null);
  const alive = useRef(true);
  const busy = useRef(false); // guards against double-finishing a turn
  turnsRef.current = turns;
  screenRef.current = screen;
  onActionRef.current = onAction;
  const set = (s: VoiceState) => {
    stateRef.current = s;
    setState(s);
  };
  useEffect(
    () => () => {
      alive.current = false;
      monitor.current.on = false;
      follow.current.on = false;
    },
    [],
  );

  const startRec = useCallback(async () => {
    if (recording.current) {
      recording.current = false;
      await rec.stop().catch(() => {});
    }
    await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true, shouldRouteThroughEarpiece: false });
    await rec.prepareToRecordAsync();
    rec.record();
    recording.current = true;
  }, [rec]);
  const stopRec = useCallback(async () => {
    if (!recording.current) return null;
    recording.current = false;
    await rec.stop().catch(() => {});
    return rec.uri;
  }, [rec]);

  const beginListening = (spoke = false) => {
    follow.current.on = false;
    monitor.current.on = false;
    vad.current = { floor: -60, spoke, quietSince: 0, startedAt: Date.now(), run: 0, speechAt: spoke ? Date.now() : 0 };
    set('listening');
  };

  const listen = useCallback(async () => {
    setError(null);
    stopVoice();
    const perm = await requestRecordingPermissionsAsync();
    if (!perm.granted) {
      setError('Allow microphone access to talk');
      set('idle');
      return;
    }
    try {
      await startRec();
    } catch (e: any) {
      setError(e?.message || 'Microphone unavailable');
      set('idle');
      return;
    }
    beginListening();
  }, [startRec]);

  /** Speak, keeping the mic open (when continuous) so the user can talk over Saathi. */
  const speak = useCallback(
    async (text: string, l: string, after: 'listen' | 'idle') => {
      follow.current.on = false;
      set('speaking');
      const duplex = !!continuous;
      if (duplex) {
        try {
          await startRec(); // fresh recording: anything said before the reply is not resent
          monitor.current = { on: true, startedAt: Date.now(), samples: [] };
        } catch {
          monitor.current.on = false;
        }
      }
      const how = await playVoice(text, l, { keepMic: duplex });
      monitor.current.on = false;
      if (how === 'stopped' || !alive.current || stateRef.current !== 'speaking') return;
      if (after === 'listen') {
        if (duplex && recording.current) {
          // restart so Saathi's own voice is not in the next recording
          await startRec().catch(() => {});
          beginListening();
        } else await listen();
      } else {
        await stopRec();
        set('idle');
      }
    },
    [continuous, startRec, stopRec, listen],
  );

  const ask = useCallback(
    async (text: string, heard?: string | null, opts: { id?: number; merge?: boolean; typed?: boolean } = {}) => {
      setError(null);
      if (opts.typed) {
        monitor.current.on = false;
        follow.current.on = false;
        stopVoice();
        await stopRec();
      }
      const id = opts.id ?? ++turnId.current;
      const hist = turnsRef.current.slice(-8).map((t) => ({ role: t.role, text: t.text }));
      setTurns((t) => {
        if (opts.merge) {
          const i = t.map((x) => x.role).lastIndexOf('user');
          if (i >= 0) return [...t.slice(0, i), { role: 'user', text, lang: heard || undefined }, ...t.slice(i + 1)];
        }
        return [...t, { role: 'user', text, lang: heard || undefined }];
      });
      asking.current = { text, id };
      set('thinking');
      try {
        const r = await api.post<Reply>('/voice/turn', { app, mode, text, lang: heard, history: opts.merge ? hist.slice(0, -1) : hist, screen: screenRef.current });
        if (!alive.current || id !== turnId.current) return; // user kept talking: this reply is stale
        asking.current = null;
        setLang(r.lang);
        setTurns((t) => [...t, { role: 'assistant', text: r.say, lang: r.lang, action: r.action }]);
        if (r.action) onActionRef.current(r.action);
        await speak(r.say, r.lang, continuous ? 'listen' : 'idle');
      } catch (e: any) {
        if (!alive.current || id !== turnId.current) return;
        asking.current = null;
        setError(e.message || 'Something went wrong');
        if (continuous) listen();
        else set('idle');
      }
    },
    [app, mode, continuous, speak, stopRec, listen],
  );

  const finishListening = useCallback(async () => {
    if (stateRef.current !== 'listening' || busy.current) return;
    busy.current = true;
    set('transcribing');
    const id = ++turnId.current;
    const uri = await stopRec();
    // Read the audio before reopening the mic: a new recording can invalidate the old file.
    let audio: string | null = null;
    try {
      audio = uri ? await toBase64(uri) : null;
    } catch {}
    // Keep listening while we transcribe and think, in case the user carries on.
    if (continuous) {
      try {
        await startRec();
        follow.current = { on: true, floor: vad.current.floor, hot: 0 };
      } catch {}
    }
    busy.current = false;
    try {
      if (!audio) throw new Error('No recording');
      const { text, language } = await transcribeAudio(audio);
      if (!alive.current) return;
      if (id !== turnId.current) {
        carry.current = { text: join(carry.current?.text, text), bubble: !!carry.current?.bubble };
        return;
      }
      if (!text) {
        if (continuous && recording.current) beginListening();
        else set('idle');
        return;
      }
      const c = carry.current;
      carry.current = null;
      await ask(join(c?.text, text), language, { id, merge: !!c?.bubble });
    } catch (e: any) {
      if (!alive.current || id !== turnId.current) return;
      setError(e.message || 'Could not hear that');
      if (continuous && recording.current) beginListening();
      else set('idle');
    }
  }, [stopRec, startRec, ask, continuous]);

  // Microphone level drives the whole conversation.
  useEffect(() => {
    const m = recState.metering;
    const now = Date.now();
    const s = stateRef.current;
    if (__DEV__) (globalThis as any).__saathi = { state: s, m: typeof m === 'number' ? Math.round(m) : m, floor: Math.round(vad.current.floor), spoke: vad.current.spoke, recording: recState.isRecording };
    if (s === 'listening') {
      const v = vad.current;
      if (typeof m === 'number') {
        v.floor = m < v.floor ? m : Math.min(v.floor + 0.03, -30); // background-noise floor
        const speechAt = Math.max(-42, v.floor + 14);
        setLevel(Math.max(0, Math.min(1, (m + 55) / 45)));
        if (m > speechAt) {
          v.run += 1;
          if (v.run >= 3 && !v.spoke) {
            v.spoke = true; // ~0.3 s of sound, so clicks and spikes don't start a turn
            v.speechAt = now;
          }
          v.quietSince = 0;
        } else if (((v.run = 0), v.spoke)) {
          if (!v.quietSince) v.quietSince = now;
          if (now - v.quietSince > SILENCE_MS) finishListening();
        }
      }
      if (v.spoke && now - v.speechAt > 20000) finishListening(); // very long turn
      if (!v.spoke && now - v.startedAt > (continuous ? 30000 : 8000)) {
        if (continuous) startRec().then(() => beginListening()).catch(() => {}); // keep listening, fresh file
        else {
          stopRec();
          set('idle');
        }
      }
    } else if ((s === 'transcribing' || s === 'thinking') && follow.current.on && typeof m === 'number') {
      // The user paused, Saathi started working, and the user carried on talking.
      const f = follow.current;
      f.floor = m < f.floor ? m : Math.min(f.floor + 0.05, -30);
      if (m > Math.max(-40, f.floor + 15)) f.hot += 1;
      else f.hot = 0;
      if (f.hot >= RESUME_SAMPLES) {
        f.on = false;
        if (asking.current) carry.current = { text: asking.current.text, bubble: true };
        turnId.current += 1; // drops the pending transcription or reply
        asking.current = null;
        beginListening(true);
      }
    } else if (s === 'speaking' && monitor.current.on && typeof m === 'number') {
      // Barge-in: Saathi's own voice reaches the mic too, so the user must be clearly louder
      // than the recent playback level for ~0.3 s.
      const mo = monitor.current;
      mo.samples.push(m);
      if (mo.samples.length > 45) mo.samples.shift();
      if (now - mo.startedAt < 900 || mo.samples.length < 10) return;
      const base = mo.samples.slice(0, -4).sort((a, b) => a - b);
      const p90 = base[Math.floor(base.length * 0.9)] ?? -50;
      // above both the playback echo and the room's noise floor
      const thr = Math.max(p90 + 7, vad.current.floor + 16, -45);
      if (__DEV__) (globalThis as any).__saathi = { state: s, m, thr, p90 };
      const recent = mo.samples.slice(-3);
      if (recent.length === 3 && recent.every((x) => x > thr)) {
        mo.on = false;
        stopVoice();
        // restart the recording so Saathi's own words are not transcribed with the user's
        startRec()
          .then(() => beginListening(true))
          .catch(() => listen());
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recState]);

  /** Tap on the orb: interrupt, end a turn, or start listening. */
  const toggle = useCallback(() => {
    const s = stateRef.current;
    if (s === 'listening') return finishListening();
    if (s === 'speaking') {
      stopVoice();
      return startRec()
        .then(() => beginListening())
        .catch(() => listen());
    }
    if (s === 'idle') return listen();
  }, [finishListening, listen]);

  const end = useCallback(() => {
    monitor.current.on = false;
    follow.current.on = false;
    turnId.current += 1;
    stopVoice();
    stopRec();
    set('idle');
  }, [stopRec]);

  const greet = useCallback(
    async (text: string, l: string) => {
      setTurns((t) => [...t, { role: 'assistant', text, lang: l }]);
      await speak(text, l, 'listen');
    },
    [speak],
  );

  return { state, turns, lang, error, level, listen, toggle, end, ask, greet };
}
type Session = ReturnType<typeof useVoiceSession>;

// ─── app-wide provider ───────────────────────────────────────────────────────
type SaathiCtx = { start: (expanded?: boolean) => void; end: () => void; active: boolean };
const Ctx = createContext<SaathiCtx>({ start: () => {}, end: () => {}, active: false });
export const useSaathi = () => useContext(Ctx);

/** Mount once at the app root: the conversation then survives navigation. */
export function SaathiProvider({ app, suggestions, children }: { app: 'customer' | 'merchant'; suggestions: string[]; children: React.ReactNode }) {
  const pathname = usePathname();
  const params = useGlobalSearchParams();
  const pathRef = useRef(pathname);
  pathRef.current = pathname;
  // What is on screen right now, so "make it 700" can change the open payment.
  const screenDesc = (() => {
    const bits: string[] = [];
    for (const [k, v] of Object.entries(params)) {
      if (typeof v !== 'string' || !v) continue;
      if (k === 'to') {
        try {
          const p = JSON.parse(v);
          bits.push(`paying ${p.name}${p.id ? ` (contact_id ${p.id})` : ''}`);
        } catch {}
      } else if (['amount', 'note', 'category', 'tab', 'mode', 'number', 'type', 'id', 'day', 'title'].includes(k)) bits.push(`${k} ${v}`);
    }
    return bits.length ? `${pathname} (${bits.join(', ')})` : pathname;
  })();
  const [active, setActive] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const greeted = useRef(false);
  const onAction = useCallback((a: VoiceAction) => {
    setExpanded(false);
    const target = { pathname: a.pathname as never, params: a.params };
    setTimeout(() => (a.pathname === pathRef.current ? router.replace(target) : router.push(target)), 80);
  }, []);
  const v = useVoiceSession({ app, mode: 'chat', screen: screenDesc, onAction, continuous: true });
  const vRef = useRef(v);
  vRef.current = v;
  const start = useCallback(
    async (exp = true) => {
      setActive(true);
      setExpanded(exp);
      const s = vRef.current;
      if (s.state !== 'idle') return;
      if (!greeted.current && exp) {
        greeted.current = true;
        try {
          const g = await api.get<{ say: string; lang: string }>(`/voice/greeting?app=${app}`);
          return vRef.current.greet(g.say, g.lang);
        } catch {}
      }
      vRef.current.listen();
    },
    [app],
  );
  const end = useCallback(() => {
    vRef.current.end();
    setActive(false);
    setExpanded(false);
  }, []);
  return (
    <Ctx.Provider value={{ start, end, active }}>
      {children}
      {active ? expanded ? <SaathiPanel v={v} suggestions={suggestions} onMinimize={() => setExpanded(false)} onEnd={end} onOpen={onAction} /> : <FloatingSaathi v={v} onExpand={() => setExpanded(true)} onEnd={end} /> : null}
    </Ctx.Provider>
  );
}

// ─── the orb ─────────────────────────────────────────────────────────────────
export function VoiceOrb({ state, level, size = 220, onPress }: { state: VoiceState; level: number; size?: number; onPress?: () => void }) {
  const spin = useRef(new Animated.Value(0)).current;
  const breathe = useRef(new Animated.Value(0)).current;
  const voice = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const a = Animated.loop(Animated.timing(spin, { toValue: 1, duration: state === 'thinking' || state === 'transcribing' ? 1600 : 9000, easing: Easing.linear, useNativeDriver: true }));
    spin.setValue(0);
    a.start();
    return () => a.stop();
  }, [state, spin]);
  useEffect(() => {
    const a = Animated.loop(Animated.sequence([Animated.timing(breathe, { toValue: 1, duration: state === 'speaking' ? 420 : 1800, easing: Easing.inOut(Easing.sin), useNativeDriver: true }), Animated.timing(breathe, { toValue: 0, duration: state === 'speaking' ? 480 : 1800, easing: Easing.inOut(Easing.sin), useNativeDriver: true })]));
    a.start();
    return () => a.stop();
  }, [state, breathe]);
  useEffect(() => {
    Animated.spring(voice, { toValue: state === 'listening' ? level : 0, useNativeDriver: true, speed: 30, bounciness: 6 }).start();
  }, [level, state, voice]);

  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const rotateBack = spin.interpolate({ inputRange: [0, 1], outputRange: ['360deg', '0deg'] });
  const amp = state === 'speaking' ? 0.07 : state === 'idle' ? 0.02 : 0.035;
  const scale = Animated.add(breathe.interpolate({ inputRange: [0, 1], outputRange: [1, 1 + amp] }), voice.interpolate({ inputRange: [0, 1], outputRange: [0, 0.22] }));
  const glow = Animated.add(breathe.interpolate({ inputRange: [0, 1], outputRange: [0.35, 0.6] }), voice.interpolate({ inputRange: [0, 1], outputRange: [0, 0.4] }));
  const blob = (c1: string, c2: string, dx: number, dy: number, rot: Animated.AnimatedInterpolation<string>, k: number) => (
    <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ rotate: rot }, { translateX: dx }, { translateY: dy }, { scale: k }] }]}>
      <Svg width={size} height={size}>
        <Defs>
          <RadialGradient id={`g${c1}${dx}${size}`} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={c1} stopOpacity="0.95" />
            <Stop offset="0.7" stopColor={c2} stopOpacity="0.55" />
            <Stop offset="1" stopColor={c2} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Circle cx={size / 2} cy={size / 2} r={size * 0.42} fill={`url(#g${c1}${dx}${size})`} />
      </Svg>
    </Animated.View>
  );
  const body = (
    <>
      <Animated.View style={{ position: 'absolute', width: size * 1.2, height: size * 1.2, borderRadius: size, backgroundColor: color.cyan, opacity: Animated.multiply(glow, 0.35), transform: [{ scale }] }} />
      <Animated.View style={{ width: size, height: size, transform: [{ scale }] }}>
        {blob('#00BCF1', '#0A6FD6', size * 0.06, 0, rotate, 1)}
        {blob('#3D5BFF', '#172B75', -size * 0.07, size * 0.04, rotateBack, 0.95)}
        {blob('#7FE3FF', '#00BCF1', 0, -size * 0.06, rotate, 0.7)}
        <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
          <View style={{ width: size * 0.5, height: size * 0.5, borderRadius: size, backgroundColor: 'rgba(255,255,255,0.18)' }} />
        </View>
      </Animated.View>
    </>
  );
  if (!onPress) return <View style={{ width: size * 1.3, height: size * 1.3, alignItems: 'center', justifyContent: 'center' }}>{body}</View>;
  return (
    <Pressable onPress={onPress} accessibilityLabel={state === 'listening' ? 'Stop listening' : 'Talk to Paytm Saathi'} style={{ width: size * 1.3, height: size * 1.3, alignItems: 'center', justifyContent: 'center' }}>
      {body}
    </Pressable>
  );
}

const STATUS: Record<VoiceState, string> = { idle: 'Tap the orb to talk', listening: 'Listening…', transcribing: 'Got it…', thinking: 'Thinking…', speaking: 'Speaking · just talk to interrupt' };

// ─── voice picker ────────────────────────────────────────────────────────────
function VoicePicker({ onClose }: { onClose: () => void }) {
  const [voices, setVoices] = useState<{ id: string; label: string }[]>([]);
  const [current, setCurrent] = useState(getSaathiVoice());
  const [def, setDef] = useState('');
  useEffect(() => {
    api
      .get<{ voices: { id: string; label: string }[]; default: string }>('/voice/voices')
      .then((v) => {
        setVoices(v.voices);
        setDef(v.default);
      })
      .catch(() => {});
  }, []);
  const active = current === 'assistant' ? def : current;
  const sample = (id: string) => playVoice('नमस्ते! आज आपकी दुकान में 5,815 रुपये की बिक्री हुई। कुछ और जानना है?', 'hi', { voice: id });
  return (
    <View style={styles.picker}>
      <T size="sm" weight="semibold" color="#FFFFFF" style={{ marginBottom: space[2] }}>
        Choose Saathi’s voice · Indian voices from ElevenLabs
      </T>
      {voices.map((v) => (
        <View key={v.id} style={styles.voiceRow}>
          <Pressable onPress={() => sample(v.id)} style={styles.playBtn} accessibilityLabel={`Play ${v.label}`}>
            <Play size={14} color={color.navy} fill={color.navy} />
          </Pressable>
          <Pressable
            style={{ flex: 1 }}
            onPress={() => {
              setSaathiVoice(v.id);
              setCurrent(v.id);
              sample(v.id);
            }}
          >
            <T size="md" color="#FFFFFF" weight={active === v.id ? 'semibold' : 'regular'}>
              {v.label}
              {v.id === def ? '  (default)' : ''}
            </T>
          </Pressable>
          {active === v.id ? <Check size={18} color={color.cyan} /> : null}
        </View>
      ))}
      <Pressable onPress={onClose} style={{ alignSelf: 'flex-end', marginTop: space[2] }}>
        <T size="sm" weight="semibold" color={color.cyan}>
          Done
        </T>
      </Pressable>
    </View>
  );
}

// ─── expanded conversation ───────────────────────────────────────────────────
function SaathiPanel({ v, suggestions, onMinimize, onEnd, onOpen }: { v: Session; suggestions: string[]; onMinimize: () => void; onEnd: () => void; onOpen: (a: VoiceAction) => void }) {
  const insets = useSafeAreaInsets();
  const [typing, setTyping] = useState(false);
  const [picking, setPicking] = useState(false);
  const [text, setText] = useState('');
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  useEffect(() => {
    setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 60);
  }, [v.turns.length]);
  const send = () => {
    if (!text.trim()) return;
    v.ask(text.trim(), null, { typed: true });
    setText('');
  };
  return (
    <View style={[StyleSheet.absoluteFill, styles.full, { paddingTop: insets.top, zIndex: 1000 }]}>
      <View style={styles.topRow}>
        <Pressable onPress={onMinimize} style={styles.roundBtnSm} accessibilityLabel="Minimise assistant">
          <ChevronDown size={20} color="#FFFFFF" />
        </Pressable>
        <View style={[styles.langChip, { marginLeft: space[2] }]}>
          <View style={[styles.dot, { backgroundColor: v.state === 'listening' ? '#5CF29A' : 'rgba(255,255,255,0.5)' }]} />
          <T size="xs" weight="semibold" color="#FFFFFF">
            Paytm Saathi · {LANG_NAME[v.lang] || v.lang}
          </T>
        </View>
        <View style={{ flex: 1 }} />
        <Pressable onPress={() => setPicking((p) => !p)} style={styles.langChip} accessibilityLabel="Change voice">
          <T size="xs" weight="semibold" color="#FFFFFF">
            Voice
          </T>
        </Pressable>
      </View>
      {picking ? <VoicePicker onClose={() => setPicking(false)} /> : null}

      <View style={{ alignItems: 'center', marginTop: space[3] }}>
        <VoiceOrb state={v.state} level={v.level} size={180} onPress={v.toggle} />
        <T size="sm" weight="medium" color="rgba(255,255,255,0.8)" style={{ marginTop: space[1] }} align="center">
          {v.error || STATUS[v.state]}
        </T>
      </View>

      <ScrollView ref={scroll} style={{ flex: 1 }} contentContainerStyle={{ padding: space[4], gap: space[3] }}>
        {v.turns.map((t, i) => (
          <View key={i} style={{ alignItems: t.role === 'user' ? 'flex-end' : 'flex-start' }}>
            <View style={[styles.bubble, t.role === 'user' ? styles.userBubble : styles.botBubble]}>
              <T size="md" color={t.role === 'user' ? color.navy : '#FFFFFF'} style={{ lineHeight: 21 }}>
                {t.text}
              </T>
            </View>
            {t.action ? (
              <Pressable onPress={() => onOpen(t.action!)} style={styles.actionChip}>
                <ArrowUpRight size={14} color={color.cyan} />
                <T size="xs" weight="semibold" color={color.cyan}>
                  Opened {t.action.screen.replace(/_/g, ' ')}
                </T>
              </Pressable>
            ) : null}
          </View>
        ))}
        {v.turns.length <= 1 ? (
          <View style={{ gap: space[2], marginTop: space[2] }}>
            {suggestions.map((s) => (
              <Pressable key={s} onPress={() => v.ask(s, null, { typed: true })} style={styles.sugg}>
                <T size="sm" color="#FFFFFF">
                  {s}
                </T>
              </Pressable>
            ))}
          </View>
        ) : null}
      </ScrollView>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {typing ? (
          <View style={[styles.typeRow, { marginBottom: insets.bottom + space[2] }]}>
            <TextInput autoFocus value={text} onChangeText={setText} onSubmitEditing={send} placeholder="Type in any language" placeholderTextColor="rgba(255,255,255,0.5)" style={styles.typeInput} returnKeyType="send" />
            <Pressable onPress={send} style={styles.sendBtn} accessibilityLabel="Send">
              <Send size={18} color={color.navy} />
            </Pressable>
          </View>
        ) : (
          <View style={[styles.controls, { marginBottom: insets.bottom + space[3] }]}>
            <Pressable onPress={() => { v.end(); setTyping(true); }} style={styles.roundBtn} accessibilityLabel="Type instead">
              <Keyboard size={20} color="#FFFFFF" />
            </Pressable>
            <Pressable onPress={v.toggle} style={[styles.micBig, v.state === 'listening' && { backgroundColor: '#FFFFFF' }]} accessibilityLabel={v.state === 'listening' ? 'Stop' : 'Talk'}>
              <Mic size={28} color={v.state === 'listening' ? color.navy : '#FFFFFF'} />
            </Pressable>
            <Pressable onPress={onEnd} style={[styles.roundBtn, { backgroundColor: '#E5484D' }]} accessibilityLabel="End conversation">
              <X size={20} color="#FFFFFF" />
            </Pressable>
          </View>
        )}
      </KeyboardAvoidingView>
    </View>
  );
}

// ─── floating orb that follows you around the app ────────────────────────────
function FloatingSaathi({ v, onExpand, onEnd }: { v: Session; onExpand: () => void; onEnd: () => void }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const pos = useRef(new Animated.ValueXY({ x: width - 84, y: height * 0.55 })).current;
  const last = useRef({ x: width - 84, y: height * 0.55 });
  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderMove: (_e, g) => pos.setValue({ x: last.current.x + g.dx, y: last.current.y + g.dy }),
      onPanResponderRelease: (_e, g) => {
        if (Math.abs(g.dx) < 6 && Math.abs(g.dy) < 6) {
          pos.setValue(last.current);
          return onExpand();
        }
        // snap to the nearest side
        const x = last.current.x + g.dx < width / 2 ? 12 : width - 84;
        const y = Math.min(height - insets.bottom - 110, Math.max(insets.top + 60, last.current.y + g.dy));
        last.current = { x, y };
        Animated.spring(pos, { toValue: { x, y }, useNativeDriver: false, friction: 7 }).start();
      },
    }),
  ).current;
  const lastTurn = v.turns[v.turns.length - 1];
  const caption = v.error || (v.state === 'listening' ? 'Listening…' : v.state === 'transcribing' || v.state === 'thinking' ? (lastTurn?.role === 'user' ? `“${lastTurn.text}”` : 'Thinking…') : v.state === 'speaking' ? lastTurn?.text : 'Tap to talk');
  const onLeft = last.current.x < width / 2;
  return (
    <Animated.View style={[styles.floatWrap, { transform: pos.getTranslateTransform() }]} pointerEvents="box-none">
      {caption ? (
        <View style={[styles.caption, onLeft ? { left: 76 } : { right: 76 }]} pointerEvents="none">
          <T size="xs" weight="semibold" color={color.cyanInk}>
            Saathi · {STATUS[v.state].split(' ·')[0]}
          </T>
          <T size="sm" numberOfLines={3}>
            {caption}
          </T>
        </View>
      ) : null}
      <View {...pan.panHandlers} accessibilityLabel="Paytm Saathi, tap to open" style={styles.floatOrb}>
        <VoiceOrb state={v.state} level={v.level} size={46} />
      </View>
      <Pressable onPress={onEnd} style={styles.floatEnd} hitSlop={8} accessibilityLabel="End Saathi conversation">
        <X size={12} color="#FFFFFF" strokeWidth={3} />
      </Pressable>
    </Animated.View>
  );
}

// ─── entry points ────────────────────────────────────────────────────────────
/** Mic button: starts the conversation as a floating orb, listening straight away. */
export function VoiceNavButton({ tint = color.text, size = 24 }: { tint?: string; size?: number }) {
  const s = useSaathi();
  return (
    <Pressable onPress={() => s.start(false)} hitSlop={8} accessibilityLabel="Voice navigation" style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}>
      <Mic size={size} color={tint} strokeWidth={1.75} />
    </Pressable>
  );
}

/** Floating orb on home that opens the full conversation. */
export function SaathiFab({ bottom = 96 }: { bottom?: number }) {
  const s = useSaathi();
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const a = Animated.loop(Animated.sequence([Animated.timing(pulse, { toValue: 1, duration: 1600, useNativeDriver: true }), Animated.timing(pulse, { toValue: 0, duration: 1600, useNativeDriver: true })]));
    a.start();
    return () => a.stop();
  }, [pulse]);
  if (s.active) return null; // the floating conversation orb takes over
  return (
    <Pressable onPress={() => s.start(true)} accessibilityLabel="Open Paytm Saathi voice assistant" style={[styles.fab, { bottom }]}>
      <Animated.View style={{ position: 'absolute', width: 64, height: 64, borderRadius: 32, backgroundColor: color.cyan, opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.15, 0.4] }), transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.25] }) }] }} />
      <View style={styles.fabCore}>
        <Svg width={52} height={52}>
          <Defs>
            <RadialGradient id="fab" cx="35%" cy="35%" r="70%">
              <Stop offset="0" stopColor="#7FE3FF" />
              <Stop offset="0.55" stopColor="#00BCF1" />
              <Stop offset="1" stopColor="#172B75" />
            </RadialGradient>
          </Defs>
          <Circle cx={26} cy={26} r={26} fill="url(#fab)" />
        </Svg>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  full: { backgroundColor: '#0B1638' },
  topRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space[4], paddingTop: space[2] },
  langChip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: space[3], height: 30, borderRadius: radius.pill, backgroundColor: 'rgba(255,255,255,0.1)' },
  dot: { width: 8, height: 8, borderRadius: 4 },
  roundBtn: { width: 48, height: 48, borderRadius: 24, backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center' },
  roundBtnSm: { width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center' },
  bubble: { maxWidth: '86%', paddingHorizontal: space[4], paddingVertical: space[3], borderRadius: radius.xl },
  userBubble: { backgroundColor: '#FFFFFF', borderBottomRightRadius: 6 },
  botBubble: { backgroundColor: 'rgba(255,255,255,0.1)', borderBottomLeftRadius: 6 },
  actionChip: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 6, paddingHorizontal: space[3], height: 26, borderRadius: radius.pill, borderWidth: 1, borderColor: 'rgba(0,188,241,0.5)' },
  sugg: { alignSelf: 'flex-start', paddingHorizontal: space[4], paddingVertical: space[2], borderRadius: radius.pill, borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)' },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-evenly', paddingTop: space[2] },
  micBig: { width: 72, height: 72, borderRadius: 36, backgroundColor: color.cyan, alignItems: 'center', justifyContent: 'center' },
  typeRow: { flexDirection: 'row', alignItems: 'center', gap: space[2], marginHorizontal: space[4], paddingLeft: space[4], paddingRight: space[1], height: 52, borderRadius: radius.pill, backgroundColor: 'rgba(255,255,255,0.12)' },
  typeInput: { flex: 1, color: '#FFFFFF', fontFamily: 'Inter_500Medium', fontSize: 15, height: 50 },
  sendBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  picker: { marginHorizontal: space[4], marginTop: space[3], padding: space[4], borderRadius: radius.lg, backgroundColor: 'rgba(255,255,255,0.08)' },
  voiceRow: { flexDirection: 'row', alignItems: 'center', gap: space[3], paddingVertical: 6 },
  playBtn: { width: 30, height: 30, borderRadius: 15, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  floatWrap: { position: 'absolute', left: 0, top: 0, zIndex: 900 },
  floatOrb: { width: 72, height: 72, borderRadius: 36, backgroundColor: '#0B1638', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', ...shadow.float },
  floatEnd: { position: 'absolute', top: -2, right: -2, width: 22, height: 22, borderRadius: 11, backgroundColor: '#E5484D', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#FFFFFF' },
  caption: { position: 'absolute', top: 6, width: 210, padding: space[3], borderRadius: radius.lg, backgroundColor: '#FFFFFF', ...shadow.float },
  fab: { position: 'absolute', right: space[4], width: 64, height: 64, alignItems: 'center', justifyContent: 'center', zIndex: 50 },
  fabCore: { width: 52, height: 52, borderRadius: 26, overflow: 'hidden', ...shadow.float },
});

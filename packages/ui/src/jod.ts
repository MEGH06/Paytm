// Paytm Jod client: types, the live WebSocket feed shared by both apps, data hooks that
// refresh on relevant events, and ElevenLabs playback.
import { useCallback, useEffect, useRef, useState } from 'react';
import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { API_BASE, api } from './api';

// ─── types ───────────────────────────────────────────────────────────────────
export type JodEvent = { seq: number; ep: string; at: string; type: string; aud: string[]; missionId?: string; negotiationId?: string; orderId?: string; data?: any };
export type JodLine = { itemId: string; sku: string; name: string; qty: number; unit: string; linePaise: number; listPaise: number; substitute: boolean };
export type JodOffer = { version: number; by: 'merchant' | 'customer'; lines: JodLine[]; goodsPaise: number; deliveryPaise: number; totalPaise: number; delivery: 'today' | 'tomorrow' | 'pickup'; validUntil: string; private?: { costPaise: number; profitPaise: number; marginPct: number; discountPct: number; floorPaise: number; valid: boolean; reasons: string[] } | null };
export type JodMessage = { id: string; missionId: string; negotiationId: string; from: string; to: string; type: string; text: string; payload: any; offerVersion?: number; at: string; expiresAt?: string };
export type JodMerchant = { id: string; name: string; area: string; distanceKm: number; rating: number; onTimePct: number; completedOrders: number; demo: boolean; phone: boolean; delivers: boolean };
export type JodNegotiation = { id: string; merchant: JodMerchant; status: string; outcome: string | null; thinking: 'merchant' | 'customer' | null; offers: JodOffer[]; firstQuotePaise: number | null; agreed: { version: number } | null; decisions: { side: string; text: string; at: string }[]; replacementFor: string | null; fallbacks: number; turns: number };
export type JodPayment = { id: string; orderId: string; amountPaise: number; status: string; failure?: string; ref?: string; paidAt?: string };
export type JodOrder = { id: string; missionId: string; negotiationId: string; merchantId: string; merchant?: JodMerchant; lines: JodLine[]; goodsPaise: number; deliveryPaise: number; totalPaise: number; delivery: string; status: string; paymentStatus: string; otp?: string; timeline: { status: string; at: string; by?: string; note?: string }[]; pakka: Record<string, boolean>; evidence: { kind: string; at: string }[]; payment: JodPayment | null; demo: boolean; cancelReason?: string; replacementFor?: string | null; createdAt: string; costPaise?: number; profitPaise?: number; marginPct?: number; listPaise?: number };
export type JodAuthorization = { id: string; missionId: string; purpose: string; maxTotalPaise: number; maxPerTxnPaise: number; merchants: string[]; merchantNames?: string[]; categories: string[]; allowAlternatives: boolean; mode: 'auto' | 'approve'; expiresAt: string; reservedPaise: number; spentPaise: number; revoked: boolean; expired?: boolean; missionTitle?: string; createdAt: string };
export type JodPlanOption = { id: string; negotiationIds: string[]; merchants: string[]; label: string; totalPaise: number; deliveryPaise: number; savingsPaise: number; complete: boolean; missing: string[]; meetsDeadline: boolean; withinBudget: boolean; substitutes: string[] };
export type JodMissionSummary = { id: string; title: string; text: string; status: string; paused: boolean; createdAt: string; merchantsFound: number; negotiating: number; offers: number; agreed: number; savingsPaise: number; orders: number; question: string | null; budgetPaise: number; deadline: string | null };
export type JodMission = JodMissionSummary & {
  requirement: { items: { id: string; name: string; qty: number; unit: string; quality: string; flexible: boolean }[]; budgetPaise: number; deadline: string; deliveryRequired: boolean; hard: string[]; preferences: string[] } | null;
  discovery: { merchantId: string; name: string; covered: string[]; skip: string | null; distanceKm: number; demo: boolean }[];
  history: { status: string; at: string; note?: string }[];
  instructions: { text: string; at: string }[];
  exceptions: { at: string; text: string }[];
  plan: { options: JodPlanOption[]; recommendedId: string; explanation: string; replacement?: { options: JodPlanOption[]; recommendedId: string } } | null;
  selection: string[];
  usage: { calls: number; prompt: number; completion: number };
  negotiations: JodNegotiation[];
  messages: JodMessage[];
  orders: JodOrder[];
  authorization: JodAuthorization | null;
};

export const STATUS_LABEL: Record<string, string> = {
  CREATED: 'Starting',
  UNDERSTANDING_REQUIREMENTS: 'Understanding your request',
  DISCOVERING_MERCHANTS: 'Finding merchants',
  NEGOTIATING: 'Negotiating',
  OFFERS_READY: 'Offers ready',
  AWAITING_AUTHORIZATION: 'Needs your authorization',
  EXECUTING_ORDERS: 'Placing orders',
  FULFILMENT_IN_PROGRESS: 'On the way',
  COMPLETED: 'Completed · Pakka',
  PARTIALLY_COMPLETED: 'Partly completed',
  REPLANNING: 'Finding an alternative',
  REQUIRES_HUMAN_INTERVENTION: 'Needs you',
  CANCELLED: 'Cancelled',
  EXPIRED: 'Expired',
  REJECTED: 'No deal',
  PAUSED: 'Paused',
  // negotiation states
  AWAITING_MERCHANT: 'Merchant’s turn',
  AWAITING_CUSTOMER: 'Customer agent’s turn',
  AWAITING_MERCHANT_APPROVAL: 'Waiting for owner approval',
  AGREED: 'Agreed',
  ORDERED: 'Ordered',
  RELEASED: 'Not chosen',
  TERMINATED: 'Ended',
  FAILED: 'Failed',
  // orders
  CONFIRMED: 'Confirmed',
  PREPARING: 'Preparing',
  OUT_FOR_DELIVERY: 'Out for delivery',
  DELIVERED: 'Delivered',
  PAID: 'Paid',
  PENDING: 'Pending',
  AWAITING_APPROVAL: 'Awaiting your approval',
  PROCESSING: 'Processing',
  REFUNDED: 'Refunded',
};
export const label = (s: string) => STATUS_LABEL[s] || s.replace(/_/g, ' ').toLowerCase();
export const rs = (paise: number) => '₹' + Math.round(paise / 100).toLocaleString('en-IN');

// ─── live feed (one socket per app) ──────────────────────────────────────────
type Listener = (e: JodEvent) => void;
const listeners = new Set<Listener>();
const connListeners = new Set<(c: boolean) => void>();
let socket: WebSocket | null = null;
let audience = '';
let lastSeq = -1;
let epoch = '';
let connected = false;
let retry: ReturnType<typeof setTimeout> | null = null;
let backoff = 1000;

const setConnected = (c: boolean) => {
  connected = c;
  connListeners.forEach((l) => l(c));
};
const dispatch = (e: JodEvent) => {
  if (e.ep && e.ep !== epoch) {
    epoch = e.ep;
    lastSeq = -1;
  }
  if (e.seq <= lastSeq) return;
  lastSeq = e.seq;
  listeners.forEach((l) => {
    try {
      l(e);
    } catch {}
  });
};
function connect() {
  if (retry) clearTimeout(retry);
  retry = null;
  try {
    const url = `${API_BASE.replace(/^http/, 'ws')}/jod/ws?aud=${encodeURIComponent(audience)}&since=${lastSeq}${epoch ? `&ep=${epoch}` : ''}`;
    const ws = new WebSocket(url);
    socket = ws;
    ws.onopen = () => {
      backoff = 1000;
      setConnected(true);
    };
    ws.onmessage = (m) => {
      try {
        const d = JSON.parse(String(m.data));
        if (d.kind === 'hello') {
          const reset = d.ep !== epoch;
          epoch = d.ep;
          if (reset) lastSeq = -1;
          for (const e of d.missed || []) dispatch(e);
          lastSeq = Math.max(lastSeq, d.seq);
          // tell screens to refetch after a (re)connect
          listeners.forEach((l) => l({ seq: d.seq, ep: d.ep, at: new Date().toISOString(), type: 'resync', aud: [audience] }));
        } else if (d.kind === 'event') dispatch(d.event);
      } catch {}
    };
    ws.onclose = () => {
      if (socket === ws) socket = null;
      setConnected(false);
      retry = setTimeout(connect, backoff);
      backoff = Math.min(backoff * 2, 10000);
    };
    ws.onerror = () => {};
  } catch {
    retry = setTimeout(connect, backoff);
  }
}
/** Start (or keep) the live feed for this app: 'customer' or 'merchant:<id>'. */
export function startJodLive(aud: string) {
  if (audience === aud && socket) return;
  audience = aud;
  socket?.close();
  connect();
}

export function useJodEvent(cb: Listener) {
  const ref = useRef(cb);
  ref.current = cb;
  useEffect(() => {
    const l: Listener = (e) => ref.current(e);
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  }, []);
}
export function useJodConnected() {
  const [c, setC] = useState(connected);
  useEffect(() => {
    connListeners.add(setC);
    return () => {
      connListeners.delete(setC);
    };
  }, []);
  return c;
}

/** Fetch a Jod resource and refetch when a matching live event arrives. */
export function useJodData<T>(path: string | null, match: (e: JodEvent) => boolean = () => true) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const live = useRef(true);
  const load = useCallback(async () => {
    if (!path) return;
    try {
      const d = await api.get<T>(path);
      if (live.current) {
        setData(d);
        setError(null);
      }
    } catch (e: any) {
      if (live.current) setError(e?.message || 'Could not connect');
    }
  }, [path]);
  useEffect(() => {
    live.current = true;
    load();
    // slow safety poll in case the socket is down
    const t = setInterval(() => !connected && load(), 6000);
    return () => {
      live.current = false;
      clearInterval(t);
    };
  }, [load]);
  useJodEvent((e) => {
    if (e.type !== 'resync' && !match(e)) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(load, 250);
  });
  return { data, error, reload: load, setData };
}

// ─── ElevenLabs playback ─────────────────────────────────────────────────────
let current: ReturnType<typeof createAudioPlayer> | null = null;
/** Speak through ElevenLabs via the demo server. Resolves false if playback failed. */
export async function speakJod(text: string): Promise<boolean> {
  try {
    await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: false }).catch(() => {});
    current?.remove();
    const p = createAudioPlayer({ uri: `${API_BASE}/jod/tts?text=${encodeURIComponent(text.slice(0, 380))}` });
    current = p;
    p.play();
    return true;
  } catch {
    return false;
  }
}
export function stopSpeaking() {
  try {
    current?.pause();
  } catch {}
}

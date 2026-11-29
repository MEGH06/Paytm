// Live payments + Soundbox voice for the merchant app.
// Polls the demo server; when a new payment arrives it speaks the Soundbox line in the
// merchant's chosen language and raises a "Received on Paytm" toast.
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import * as Speech from 'expo-speech';
import * as Haptics from 'expo-haptics';
import { api } from '@paytm-clone/ui';
import type { MerchantHome, MerchantPayment } from '@paytm-clone/ui';

// Soundbox phrases. Approximate translations for a concept demo; verify with native speakers.
export const LANGUAGES: { name: string; code: string; say: (amt: number) => string }[] = [
  { name: 'Hindi', code: 'hi-IN', say: (a) => `पेटीएम पर ${a} रुपये प्राप्त हुए` },
  { name: 'English', code: 'en-IN', say: (a) => `Received ${a} rupees on Paytm` },
  { name: 'Marathi', code: 'mr-IN', say: (a) => `पेटीएमवर ${a} रुपये मिळाले` },
  { name: 'Gujarati', code: 'gu-IN', say: (a) => `પેટીએમ પર ${a} રૂપિયા મળ્યા` },
  { name: 'Bengali', code: 'bn-IN', say: (a) => `পেটিএম-এ ${a} টাকা পাওয়া গেছে` },
  { name: 'Tamil', code: 'ta-IN', say: (a) => `பேடிஎம்-இல் ${a} ரூபாய் பெறப்பட்டது` },
  { name: 'Telugu', code: 'te-IN', say: (a) => `పేటీఎం లో ${a} రూపాయలు అందాయి` },
  { name: 'Kannada', code: 'kn-IN', say: (a) => `ಪೇಟಿಎಂ ನಲ್ಲಿ ${a} ರೂಪಾಯಿ ಸ್ವೀಕರಿಸಲಾಗಿದೆ` },
  { name: 'Malayalam', code: 'ml-IN', say: (a) => `പേടിഎമ്മിൽ ${a} രൂപ ലഭിച്ചു` },
  { name: 'Punjabi', code: 'pa-IN', say: (a) => `ਪੇਟੀਐਮ ਤੇ ${a} ਰੁਪਏ ਪ੍ਰਾਪਤ ਹੋਏ` },
  { name: 'Odia', code: 'or-IN', say: (a) => `ପେଟିଏମ ରେ ${a} ଟଙ୍କା ମିଳିଲା` },
];

type Ctx = {
  home: MerchantHome | null;
  error: string | null;
  toast: MerchantPayment | null;
  muted: boolean;
  setMuted: (m: boolean) => void;
  announce: (amount: number, language?: string) => void;
  refresh: () => Promise<void>;
};

const SoundboxContext = createContext<Ctx | null>(null);

export function SoundboxProvider({ children }: { children: React.ReactNode }) {
  const [home, setHome] = useState<MerchantHome | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<MerchantPayment | null>(null);
  const [muted, setMuted] = useState(false);
  const seen = useRef<Set<string> | null>(null);
  const langRef = useRef('Hindi');
  const mutedRef = useRef(false);
  mutedRef.current = muted;

  const announce = useCallback((amount: number, language?: string) => {
    const l = LANGUAGES.find((x) => x.name === (language || langRef.current)) || LANGUAGES[0];
    Speech.stop();
    Speech.speak(l.say(Math.round(amount)), { language: l.code, rate: 0.95 });
  }, []);

  const refresh = useCallback(async () => {
    try {
      const h = await api.get<MerchantHome>('/m/home');
      langRef.current = h.merchant.soundbox.language;
      if (seen.current === null) {
        seen.current = new Set(h.recent.map((p) => p.id));
      } else {
        const fresh = h.recent.filter((p) => !seen.current!.has(p.id)).reverse();
        for (const p of fresh) {
          seen.current.add(p.id);
          setToast(p);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
          if (!mutedRef.current) announce(p.amount);
        }
      }
      setHome(h);
      setError(null);
    } catch (e: any) {
      setError(e?.message || 'Could not connect');
    }
  }, [announce]);

  useEffect(() => {
    refresh();
    const t = setInterval(refresh, 2500);
    return () => clearInterval(t);
  }, [refresh]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  return (
    <SoundboxContext.Provider value={{ home, error, toast, muted, setMuted, announce, refresh }}>{children}</SoundboxContext.Provider>
  );
}

export function useSoundbox() {
  const c = useContext(SoundboxContext);
  if (!c) throw new Error('useSoundbox must be used inside SoundboxProvider');
  return c;
}

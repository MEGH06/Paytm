import React, { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as Speech from 'expo-speech';
import { ArrowUp, Check, Quote, SearchX, Volume2 } from 'lucide-react-native';
import { AssistMark, Card, Divider, FlowScreen, Pill, SegTabs, SimulatedNote, T, api, color, radius, space } from '@paytm-clone/ui';
import type { Doc, DocAnswer } from '../../lib/intel';
import { useApi } from '../../lib/useApi';

type Tab = 'summary' | 'ask' | 'full';

// Hindi versions of the plain-language summaries, written for this demo.
const HINDI: Record<string, string[]> = {
  doc_health: [
    'आपके और आरव के लिए 24 घंटे या उससे ज़्यादा अस्पताल में भर्ती होने का खर्च, साल में कुल ₹5 लाख तक कवर है।',
    'आपकी माँ इस पॉलिसी में शामिल नहीं हैं। वे सिर्फ़ नॉमिनी हैं।',
    'कमरे का किराया बीमा राशि के 1% (₹5,000) प्रति दिन तक सीमित है। महँगा कमरा लेने पर पूरा क्लेम उसी अनुपात में कम हो जाता है।',
    'पहले से मौजूद बीमारियाँ 3 साल बाद कवर होती हैं; कुछ तय सर्जरी 2 साल बाद।',
    'ओपीडी डॉक्टर विज़िट, दाँत का इलाज और चश्मा कवर नहीं हैं।',
  ],
  doc_motor: [
    'आपकी क्रेटा के लिए कॉम्प्रिहेंसिव कवर: आपकी कार का नुकसान और थर्ड-पार्टी देयता।',
    'पॉलिसी 7 दिन में ख़त्म हो रही है। थर्ड-पार्टी कवर के बिना गाड़ी चलाना ग़ैरक़ानूनी है।',
    'आपका 35% नो-क्लेम बोनस तभी बचेगा जब आप एक्सपायरी के 90 दिन के अंदर रिन्यू करें।',
    'ज़ीरो-डेप्रिसिएशन शामिल नहीं है, इसलिए प्लास्टिक और रबर के पार्ट्स का 50% ही मिलेगा।',
  ],
  doc_kfs: [
    'यह एक ऑफ़र है, मंज़ूरी नहीं: ₹1 लाख, 24 महीने, 16% सालाना ब्याज, EMI ₹4,896।',
    '₹2,360 प्रोसेसिंग फ़ीस मिलाकर असली सालाना लागत (APR) 18.4% है।',
    'पैसा मिलने के 3 दिन के अंदर मूलधन और उन दिनों का ब्याज लौटाकर लोन रद्द कर सकते हैं; फ़ीस वापस नहीं मिलती।',
    'पहले 12 महीनों में लोन जल्दी बंद करने पर बकाया राशि का 3% लगता है।',
    'EMI देर से भरने पर ₹500 और बकाया पर 2% प्रति माह लगता है, और यह क्रेडिट ब्यूरो को रिपोर्ट होता है।',
  ],
  doc_card: [
    'कुल बकाया ₹18,400; न्यूनतम बकाया ₹920।',
    'सिर्फ़ न्यूनतम राशि भरने पर बची राशि पर 3.6% प्रति माह ब्याज लगता है और नई ख़रीद पर ब्याज-मुक्त अवधि ख़त्म हो जाती है।',
    'नियत तारीख़ चूकने पर ₹600 लेट फ़ीस लगती है।',
  ],
  doc_aadhaar: ['आपकी सहमति से DigiLocker से लिया गया पहचान और पते का प्रमाण।'],
};

export default function DocDetail() {
  const { id, q, tab: startTab } = useLocalSearchParams<{ id: string; q?: string; tab?: Tab }>();
  const { data } = useApi<{ doc: Doc; suggested: string[] }>(`/c/intel/doc?id=${id}`);
  const [tab, setTab] = useState<Tab>(q ? 'ask' : startTab || 'summary');
  const [lang, setLang] = useState<'en' | 'hi'>('en');
  const doc = data?.doc;
  if (!doc) return <FlowScreen title="Document" onBack={() => router.back()}>{null}</FlowScreen>;
  const summary = lang === 'hi' && HINDI[doc.id] ? HINDI[doc.id] : doc.summary;

  return (
    <FlowScreen title={doc.kind} subtitle={`${doc.issuer} · ${doc.ref}`} onBack={() => router.back()}>
      <T size="xl" weight="semibold">
        {doc.title}
      </T>
      <SegTabs
        tabs={[
          { key: 'summary', label: 'Summary' },
          { key: 'ask', label: 'Ask' },
          { key: 'full', label: 'Full text' },
        ]}
        value={tab}
        onChange={setTab}
      />

      {tab === 'summary' ? (
        <>
          <Card>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2], marginBottom: space[3] }}>
              <AssistMark size={18} />
              <T size="base" weight="semibold" style={{ flex: 1 }}>
                {lang === 'hi' ? 'आसान भाषा में' : 'In plain words'}
              </T>
              <Pressable onPress={() => setLang(lang === 'en' ? 'hi' : 'en')} style={styles.lang}>
                <T size="sm" weight="semibold" color={color.navy}>
                  {lang === 'en' ? 'हिंदी' : 'English'}
                </T>
              </Pressable>
              <Pressable
                hitSlop={8}
                onPress={() => {
                  Speech.stop();
                  Speech.speak(summary.join(' '), { language: lang === 'hi' ? 'hi-IN' : 'en-IN' });
                }}
                accessibilityLabel="Read summary aloud"
              >
                <Volume2 size={20} color={color.navy} />
              </Pressable>
            </View>
            <View style={{ gap: space[3] }}>
              {summary.map((s) => (
                <View key={s} style={{ flexDirection: 'row', gap: space[3] }}>
                  <View style={styles.bullet} />
                  <T size="md" style={{ flex: 1, lineHeight: 21 }}>
                    {s}
                  </T>
                </View>
              ))}
            </View>
          </Card>

          {doc.keyTerms.length ? (
            <Card padded={false}>
              <T size="base" weight="semibold" style={{ padding: space[4], paddingBottom: space[2] }}>
                Fees, limits and exclusions
              </T>
              {doc.keyTerms.map((k, i) => (
                <View key={k.label}>
                  {i ? <Divider inset={space[4]} /> : null}
                  <View style={styles.term}>
                    <T size="md" color={color.textSecondary} style={{ flex: 1 }}>
                      {k.label}
                    </T>
                    <Pill label={k.value} tone={k.tone === 'warn' ? 'warn' : k.tone === 'ok' ? 'ok' : 'info'} />
                  </View>
                </View>
              ))}
            </Card>
          ) : null}

          <Card>
            <T size="base" weight="semibold">
              Ready to autofill
            </T>
            <T size="sm" color={color.textSecondary} style={{ marginBottom: space[3] }}>
              Used to fill renewal, claim and application forms so you don't type them again.
            </T>
            {Object.entries(doc.fields).map(([k, v]) => (
              <View key={k} style={styles.field}>
                <Check size={14} color={color.success} strokeWidth={3} />
                <T size="sm" color={color.textSecondary} style={{ width: 120 }}>
                  {k}
                </T>
                <T size="sm" weight="medium" style={{ flex: 1 }}>
                  {v}
                </T>
              </View>
            ))}
          </Card>
        </>
      ) : tab === 'ask' ? (
        <AskDoc docId={doc.id} suggested={data?.suggested || []} initial={q} />
      ) : (
        <Card>
          {doc.sections.map((s, i) => (
            <View key={s.id} style={{ marginTop: i ? space[4] : 0 }}>
              <T size="sm" weight="bold" color={color.navy}>
                {s.id} · {s.title}
              </T>
              <T size="sm" style={{ marginTop: space[1], lineHeight: 20 }}>
                {s.text}
              </T>
            </View>
          ))}
        </Card>
      )}
      <SimulatedNote text="Always check the insurer's or lender's final wording." />
    </FlowScreen>
  );
}

function AskDoc({ docId, suggested, initial }: { docId: string; suggested: string[]; initial?: string }) {
  const [q, setQ] = useState('');
  const [log, setLog] = useState<{ q: string; a: DocAnswer }[]>([]);
  const ask = async (text: string) => {
    const question = text.trim();
    if (!question) return;
    setQ('');
    const a = await api.post<DocAnswer>('/c/intel/docs/ask', { docId, question });
    setLog((l) => [{ q: question, a }, ...l]);
  };
  React.useEffect(() => {
    if (initial) ask(initial);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <>
      <View style={styles.askBox}>
        <TextInput value={q} onChangeText={setQ} onSubmitEditing={() => ask(q)} placeholder="Ask about this document" placeholderTextColor={color.textMuted} style={styles.input} returnKeyType="search" />
        <Pressable onPress={() => ask(q)} style={styles.send} accessibilityLabel="Ask">
          <ArrowUp size={18} color="#FFFFFF" strokeWidth={2.5} />
        </Pressable>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[2] }}>
        {suggested.map((s) => (
          <Pressable key={s} onPress={() => ask(s)} style={styles.sugg}>
            <T size="sm" color={color.navy}>
              {s}
            </T>
          </Pressable>
        ))}
      </View>
      {log.map((m, i) => (
        <Card key={i}>
          <T size="sm" weight="semibold" color={color.textSecondary}>
            {m.q}
          </T>
          <View style={{ flexDirection: 'row', gap: space[2], marginTop: space[2] }}>
            {m.a.found ? <AssistMark size={18} /> : <SearchX size={18} color={color.warning} />}
            <T size="md" style={{ flex: 1, lineHeight: 21 }}>
              {m.a.answer}
            </T>
          </View>
          {m.a.citations.map((c) => (
            <View key={c.section} style={styles.cite}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[1] }}>
                <Quote size={12} color={color.navy} />
                <T size="xs" weight="bold" color={color.navy}>
                  Section {c.section} · {c.title}
                </T>
              </View>
              <T size="xs" color={color.textSecondary} style={{ marginTop: 2, lineHeight: 17 }}>
                “{c.quote}”
              </T>
            </View>
          ))}
        </Card>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  lang: { height: 28, paddingHorizontal: space[3], borderRadius: radius.pill, backgroundColor: color.cyanTint, justifyContent: 'center' },
  bullet: { width: 6, height: 6, borderRadius: 3, backgroundColor: color.cyan, marginTop: 8 },
  term: { flexDirection: 'row', alignItems: 'center', gap: space[3], paddingHorizontal: space[4], paddingVertical: space[3] },
  field: { flexDirection: 'row', alignItems: 'flex-start', gap: space[2], paddingVertical: 6 },
  askBox: { flexDirection: 'row', alignItems: 'center', gap: space[2], backgroundColor: color.surface, borderRadius: radius.pill, paddingLeft: space[4], paddingRight: space[1], height: 48, borderWidth: 1, borderColor: color.hairline },
  input: { flex: 1, fontFamily: 'Inter_400Regular', fontSize: 15, color: color.text, height: 46 },
  send: { width: 38, height: 38, borderRadius: 19, backgroundColor: color.navy, alignItems: 'center', justifyContent: 'center' },
  sugg: { paddingHorizontal: space[3], paddingVertical: space[2], borderRadius: radius.pill, backgroundColor: color.cyanTint },
  cite: { marginTop: space[3], padding: space[3], borderRadius: radius.sm, backgroundColor: color.surfaceSunken, borderLeftWidth: 3, borderLeftColor: color.cyan },
});

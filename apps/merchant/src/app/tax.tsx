import React from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { CalendarDays, Landmark, Receipt } from 'lucide-react-native';
import { Card, Divider, FlowScreen, KeyValue, Pill, SimulatedNote, T, color, inr, space } from '@paytm-clone/ui';
import type { Tax } from '../lib/intel';
import { useApi } from '../lib/useApi';

export default function TaxScreen() {
  const { data: t } = useApi<Tax>('/m/intel/tax');
  return (
    <FlowScreen title="Tax, GST & schemes" subtitle="Worked out from your Paytm collections" onBack={() => router.back()}>
      {t ? (
        <>
          <Card>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}>
              <Receipt size={20} color={color.navy} />
              <T size="base" weight="semibold" style={{ flex: 1 }}>
                GST
              </T>
              <Pill label={t.gst.status} tone={t.gst.monthsToThreshold === 0 ? 'warn' : 'ok'} />
            </View>
            <T size="h2" weight="bold" tabular style={{ marginTop: space[3] }}>
              {inr(t.annualised)}
            </T>
            <T size="sm" color={color.textSecondary}>
              Paytm collections, annualised · limit {inr(t.gst.threshold)}
            </T>
            <View style={{ height: 8, borderRadius: 4, backgroundColor: color.surfaceSunken, marginVertical: space[3], overflow: 'hidden' }}>
              <View style={{ height: 8, borderRadius: 4, width: `${Math.min(100, (t.annualised / t.gst.threshold) * 100)}%`, backgroundColor: t.annualised >= t.gst.threshold ? color.warning : color.cyan }} />
            </View>
            <T size="sm" style={{ lineHeight: 19 }}>
              {t.gst.text}
            </T>
            <T size="sm" color={color.textSecondary} style={{ marginTop: space[2], lineHeight: 19 }}>
              {t.gst.composition}
            </T>
          </Card>

          <Card>
            <T size="base" weight="semibold">
              Income tax · {t.incomeTax.scheme}
            </T>
            <T size="sm" style={{ marginTop: space[2], lineHeight: 19 }}>
              {t.incomeTax.text}
            </T>
            <Divider style={{ marginVertical: space[3] }} />
            <KeyValue k="Deemed profit on UPI sales" v={inr(t.incomeTax.profit)} strong />
            <T size="xs" color={color.textMuted}>
              {t.incomeTax.advance}
            </T>
          </Card>

          <Card>
            <T size="base" weight="semibold">
              TDS
            </T>
            <T size="sm" color={color.textSecondary} style={{ marginTop: space[1], lineHeight: 19 }}>
              {t.tds.text}
            </T>
          </Card>

          <Card>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2], marginBottom: space[3] }}>
              <CalendarDays size={18} color={color.navy} />
              <T size="base" weight="semibold">
                Dates to remember
              </T>
            </View>
            {t.calendar.map((c) => (
              <View key={c.title} style={{ flexDirection: 'row', gap: space[3], marginBottom: space[3] }}>
                <T size="sm" weight="bold" color={color.navy} style={{ width: 96 }}>
                  {c.date}
                </T>
                <View style={{ flex: 1 }}>
                  <T size="md">{c.title}</T>
                  <T size="xs" color={color.textMuted}>
                    {c.note}
                  </T>
                </View>
              </View>
            ))}
          </Card>

          <T size="lg" weight="semibold">
            MSME schemes for you
          </T>
          {t.schemes.map((s) => (
            <Card key={s.id}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}>
                <Landmark size={18} color={color.navy} />
                <T size="base" weight="semibold" style={{ flex: 1 }}>
                  {s.name}
                </T>
              </View>
              <T size="sm" color={color.textSecondary} style={{ marginTop: space[1], lineHeight: 19 }}>
                {s.what}
              </T>
              <View style={{ marginTop: space[2] }}>
                <Pill label={s.fit} tone="info" />
              </View>
              <T size="xs" color={color.textMuted} style={{ marginTop: space[2] }}>
                {s.action}
              </T>
            </Card>
          ))}
          <SimulatedNote text={t.note} />
        </>
      ) : null}
    </FlowScreen>
  );
}

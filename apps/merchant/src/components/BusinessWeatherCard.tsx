import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { Pill, Sparkline, T, WEATHER, WeatherGlyph, color, inr, radius, shadow, space } from '@paytm-clone/ui';
import type { BizHealth, BizWeather } from '../lib/intel';
import { useApi } from '../lib/useApi';

/** Business Weather on merchant home: cash forecast plus the most important alert. */
export function BusinessWeatherCard() {
  const { data: w } = useApi<BizWeather>('/m/intel/weather?days=14', { pollMs: 6000 });
  const { data: h } = useApi<BizHealth>('/m/intel/health', { pollMs: 15000 });
  if (!w) return null;
  const tone = w.condition === 'storm' ? 'danger' : w.condition === 'cloudy' ? 'warn' : 'ok';
  const alert = h?.alerts.find((a) => a.id !== 'al_short');
  return (
    <View style={styles.card}>
      <Pressable onPress={() => router.push('/business-health')} style={({ pressed }) => [{ padding: space[4] }, pressed && { opacity: 0.9 }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[3] }}>
          <WeatherGlyph condition={w.condition} size={40} />
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}>
              <T size="sm" weight="semibold" color={color.textSecondary}>
                Business Weather
              </T>
              <Pill label={WEATHER[w.condition].label} tone={tone} />
            </View>
            <T size="base" weight="semibold" style={{ marginTop: 2 }}>
              {w.headline}
            </T>
          </View>
          <Sparkline values={w.series.map((s) => s.p50)} width={72} height={30} danger={w.condition === 'storm'} />
        </View>
        <View style={styles.split}>
          <Stat label="Next 14 days" value={inr(w.forecastTotal)} />
          <Stat label="Avg per day" value={inr(w.avgDaily)} />
          <Stat label="Health score" value={h ? `${h.score}/100` : '—'} />
        </View>
      </Pressable>
      {alert ? (
        <Pressable onPress={() => router.push(alert.route as never)} style={styles.alert}>
          <T size="sm" weight="medium" style={{ flex: 1 }} numberOfLines={1}>
            {alert.title}
          </T>
          <ChevronRight size={16} color={color.textSecondary} />
        </Pressable>
      ) : null}
    </View>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1 }}>
      <T size="xs" color={color.textSecondary}>
        {label}
      </T>
      <T size="md" weight="semibold" tabular>
        {value}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: color.surface, borderRadius: radius.xl, overflow: 'hidden', ...shadow.card },
  split: { flexDirection: 'row', marginTop: space[4], paddingTop: space[3], borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.hairline },
  alert: { flexDirection: 'row', alignItems: 'center', gap: space[2], paddingHorizontal: space[4], paddingVertical: space[3], backgroundColor: '#FFF6E0' },
});

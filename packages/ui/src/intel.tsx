// Shared pieces for the intelligence features: forecast chart, score ring, status pills,
// the "simulated" note and the weather glyph. One rich object per screen (the chart);
// everything around it stays quiet.
import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { Cloud, CloudLightning, Info, Sun } from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import { T } from './components';
import { color, font, radius, space } from './theme';

export type BandPoint = { day: number; date: string; p10: number; p50: number; p90: number };
export type Condition = 'clear' | 'cloudy' | 'storm';

const compact = (n: number) => {
  const a = Math.abs(n);
  const s = n < 0 ? '−' : '';
  if (a >= 100000) return `${s}₹${(a / 100000).toFixed(a >= 1000000 ? 0 : 1)}L`;
  if (a >= 1000) return `${s}₹${Math.round(a / 1000)}k`;
  return `${s}₹${Math.round(a)}`;
};
const short = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

/**
 * Balance forecast: an uncertainty band (p10–p90), the expected line (p50), a zero line and
 * an optional marker on the shortfall day. Area below zero is tinted red.
 */
export function ForecastChart({
  series,
  height = 168,
  marker,
  events = [],
  tint = color.navy,
  bandTint = color.cyanTintStrong,
}: {
  series: BandPoint[];
  height?: number;
  marker?: number | null;
  events?: { day: number; direction: 'in' | 'out' }[];
  tint?: string;
  bandTint?: string;
}) {
  const [w, setW] = useState(0);
  const padL = 40;
  const padR = 8;
  const padT = 10;
  const padB = 22;
  const n = series.length;
  const lo = Math.min(0, ...series.map((s) => s.p10));
  const hi = Math.max(1, ...series.map((s) => s.p90));
  const span = hi - lo || 1;
  const x = (i: number) => padL + ((w - padL - padR) * i) / Math.max(1, n - 1);
  const y = (v: number) => padT + ((height - padT - padB) * (hi - v)) / span;
  const line = (k: 'p10' | 'p50' | 'p90') => series.map((s, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(s[k]).toFixed(1)}`).join(' ');
  const band = w
    ? `${line('p90')} ${series
        .slice()
        .reverse()
        .map((s, j) => `L${x(n - 1 - j).toFixed(1)},${y(s.p10).toFixed(1)}`)
        .join(' ')} Z`
    : '';
  const zeroY = y(0);
  const ticks = [hi, (hi + lo) / 2, lo].map((v) => Math.round(v / 1000) * 1000);
  const xl = n > 1 ? [0, Math.floor((n - 1) / 2), n - 1] : [0];

  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ height }} accessibilityLabel="Balance forecast chart">
      {w > 0 ? (
        <Svg width={w} height={height}>
          <Defs>
            <LinearGradient id="neg" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={color.danger} stopOpacity="0.14" />
              <Stop offset="1" stopColor={color.danger} stopOpacity="0.04" />
            </LinearGradient>
          </Defs>
          {lo < 0 ? <Rect x={padL} y={zeroY} width={w - padL - padR} height={height - padB - zeroY} fill="url(#neg)" /> : null}
          {ticks.map((t, i) => (
            <React.Fragment key={i}>
              <Line x1={padL} x2={w - padR} y1={y(t)} y2={y(t)} stroke="rgba(23,27,38,0.06)" strokeWidth={1} />
              <SvgText x={padL - 6} y={y(t) + 4} fontSize={10} fill={color.textMuted} textAnchor="end" fontFamily={font.regular}>
                {compact(t)}
              </SvgText>
            </React.Fragment>
          ))}
          <Path d={band} fill={bandTint} opacity={0.75} />
          {lo < 0 ? <Line x1={padL} x2={w - padR} y1={zeroY} y2={zeroY} stroke={color.danger} strokeWidth={1} strokeDasharray="4 3" /> : null}
          <Path d={line('p50')} stroke={tint} strokeWidth={2.25} fill="none" strokeLinejoin="round" />
          {events.map((e, i) =>
            e.day < n ? <Circle key={i} cx={x(e.day)} cy={height - padB + 6} r={2.5} fill={e.direction === 'in' ? color.success : color.textMuted} /> : null,
          )}
          {marker != null && marker < n ? (
            <>
              <Line x1={x(marker)} x2={x(marker)} y1={padT} y2={height - padB} stroke={color.danger} strokeWidth={1} opacity={0.5} />
              <Circle cx={x(marker)} cy={y(series[marker].p50)} r={5} fill={color.surface} stroke={color.danger} strokeWidth={2.5} />
            </>
          ) : null}
          {xl.map((i) => (
            <SvgText key={i} x={x(i)} y={height - 2} fontSize={10} fill={color.textMuted} textAnchor={i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'} fontFamily={font.regular}>
              {i === 0 ? 'Today' : short(series[i].date)}
            </SvgText>
          ))}
        </Svg>
      ) : null}
    </View>
  );
}

/** Tiny line for cards on home screens. */
export function Sparkline({ values, width = 96, height = 32, tint = color.navy, danger }: { values: number[]; width?: number; height?: number; tint?: string; danger?: boolean }) {
  if (values.length < 2) return null;
  const lo = Math.min(0, ...values);
  const hi = Math.max(...values);
  const span = hi - lo || 1;
  const x = (i: number) => (width * i) / (values.length - 1);
  const y = (v: number) => 3 + ((height - 6) * (hi - v)) / span;
  const d = values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  return (
    <Svg width={width} height={height}>
      {lo < 0 ? <Line x1={0} x2={width} y1={y(0)} y2={y(0)} stroke={color.danger} strokeWidth={1} strokeDasharray="3 3" /> : null}
      <Path d={d} stroke={danger ? color.danger : tint} strokeWidth={2} fill="none" strokeLinejoin="round" />
    </Svg>
  );
}

/** Ring gauge for 0–100 scores (protection, business health, loan readiness). */
export function ScoreRing({ score, size = 84, label, tint }: { score: number; size?: number; label?: string; tint?: string }) {
  const stroke = 8;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const t = tint || (score >= 75 ? color.success : score >= 50 ? color.warning : color.danger);
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(23,27,38,0.08)" strokeWidth={stroke} fill="none" />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={t}
          strokeWidth={stroke}
          fill="none"
          strokeDasharray={`${(c * Math.max(0, Math.min(100, score))) / 100} ${c}`}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <T size={size > 70 ? 'xl' : 'lg'} weight="bold" tabular>
        {Math.round(score)}
      </T>
      {label ? (
        <T size={10} color={color.textSecondary}>
          {label}
        </T>
      ) : null}
    </View>
  );
}

const TONES = {
  ok: { bg: color.successTint, fg: '#137A40' },
  warn: { bg: '#FFF4DA', fg: '#8A5A00' },
  danger: { bg: color.dangerTint, fg: '#B22A2A' },
  info: { bg: color.cyanTint, fg: color.navy },
  muted: { bg: color.surfaceSunken, fg: color.textSecondary },
};
export type Tone = keyof typeof TONES;

export function Pill({ label, tone = 'info', Icon }: { label: string; tone?: Tone; Icon?: LucideIcon }) {
  const t = TONES[tone];
  return (
    <View style={[styles.pill, { backgroundColor: t.bg }]}>
      {Icon ? <Icon size={12} color={t.fg} strokeWidth={2.25} /> : null}
      <T size={11} weight="semibold" color={t.fg}>
        {label}
      </T>
    </View>
  );
}

export const toneColor = (tone: Tone) => TONES[tone];

/** Small information note at the end of a screen (estimates, who decides). Renders nothing without text. */
export function SimulatedNote({ text, onPress }: { text?: string; onPress?: () => void }) {
  if (!text) return null;
  return (
    <Pressable onPress={onPress} style={styles.note} disabled={!onPress}>
      <Info size={14} color={color.textMuted} strokeWidth={2} />
      <T size="xs" color={color.textMuted} style={{ flex: 1 }}>
        {text}
      </T>
    </Pressable>
  );
}

export const WEATHER: Record<Condition, { Icon: LucideIcon; tint: string; bg: string; label: string }> = {
  clear: { Icon: Sun, tint: '#D98E04', bg: '#FFF6DF', label: 'Clear' },
  cloudy: { Icon: Cloud, tint: '#5B6B8C', bg: '#EEF1F7', label: 'Cloudy' },
  storm: { Icon: CloudLightning, tint: '#C0392B', bg: '#FDECEC', label: 'Storm' },
};

export function WeatherGlyph({ condition, size = 40 }: { condition: Condition; size?: number }) {
  const w = WEATHER[condition];
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: w.bg, alignItems: 'center', justifyContent: 'center' }}>
      <w.Icon size={size * 0.55} color={w.tint} strokeWidth={1.75} />
    </View>
  );
}

/** Small "Assist" mark: the brand cyan spark used wherever the agent speaks. */
export function AssistMark({ size = 20 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Defs>
        <LinearGradient id="am" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={color.cyan} />
          <Stop offset="1" stopColor={color.navy} />
        </LinearGradient>
      </Defs>
      <Path d="M12 2 L14.2 9.8 L22 12 L14.2 14.2 L12 22 L9.8 14.2 L2 12 L9.8 9.8 Z" fill="url(#am)" />
      <Circle cx={19} cy={5} r={2} fill={color.cyan} />
    </Svg>
  );
}

const styles = StyleSheet.create({
  pill: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: space[2], height: 22, borderRadius: radius.pill, alignSelf: 'flex-start' },
  note: { flexDirection: 'row', alignItems: 'center', gap: space[2], paddingVertical: space[2] },
});

// Building blocks for multi-step journeys: tabs, checklists, timelines, success states.
import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check, CircleCheck, Clock } from 'lucide-react-native';
import { Button, T, TopBar } from './components';
import { color, radius, shadow, space } from './theme';

/** Screen with a top bar, scrolling body and an optional pinned footer. */
export function FlowScreen({
  title,
  subtitle,
  onBack,
  right,
  footer,
  children,
  bg = color.bg,
}: {
  title?: string;
  subtitle?: string;
  onBack: () => void;
  right?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
  bg?: string;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: bg, paddingTop: insets.top }}>
      <TopBar title={title} subtitle={subtitle} onBack={onBack} right={right} />
      <ScrollView contentContainerStyle={{ padding: space[4], gap: space[4], paddingBottom: space[8] }} keyboardShouldPersistTaps="handled">
        {children}
      </ScrollView>
      {footer ? <View style={{ paddingHorizontal: space[4], paddingTop: space[3], paddingBottom: insets.bottom + space[3], backgroundColor: color.surface, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.hairline }}>{footer}</View> : null}
    </View>
  );
}

export function SegTabs<K extends string>({ tabs, value, onChange }: { tabs: { key: K; label: string }[]; value: K; onChange: (k: K) => void }) {
  return (
    <View style={styles.seg}>
      {tabs.map((t) => (
        <Pressable key={t.key} onPress={() => onChange(t.key)} style={[styles.segBtn, value === t.key && styles.segOn]}>
          <T size="md" weight={value === t.key ? 'semibold' : 'medium'} color={value === t.key ? color.navy : color.textSecondary}>
            {t.label}
          </T>
        </Pressable>
      ))}
    </View>
  );
}

export function PillTabs<K extends string>({ tabs, value, onChange }: { tabs: { key: K; label: string }[]; value: K; onChange: (k: K) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space[2] }} style={{ flexGrow: 0 }}>
      {tabs.map((t) => (
        <Pressable key={t.key} onPress={() => onChange(t.key)} style={[styles.pill, value === t.key && styles.pillOn]}>
          <T size="md" weight={value === t.key ? 'semibold' : 'medium'} color={value === t.key ? color.navy : color.text}>
            {t.label}
          </T>
        </Pressable>
      ))}
    </ScrollView>
  );
}

export function CheckList({ items, tint = color.success }: { items: string[]; tint?: string }) {
  return (
    <View style={{ gap: space[3] }}>
      {items.map((i) => (
        <View key={i} style={{ flexDirection: 'row', gap: space[3], alignItems: 'flex-start' }}>
          <Check size={18} color={tint} strokeWidth={2.5} style={{ marginTop: 1 }} />
          <T size="md" style={{ flex: 1 }}>
            {i}
          </T>
        </View>
      ))}
    </View>
  );
}

export type Step = { label: string; sub?: string; state: 'done' | 'progress' | 'pending' };

/** Vertical status timeline (application status, activation progress). */
export function Timeline({ steps }: { steps: Step[] }) {
  return (
    <View>
      {steps.map((s, i) => {
        const tint = s.state === 'done' ? color.success : s.state === 'progress' ? color.cyan : '#C4C9D2';
        return (
          <View key={s.label} style={{ flexDirection: 'row', gap: space[3] }}>
            <View style={{ alignItems: 'center' }}>
              <View style={[styles.node, { borderColor: tint, backgroundColor: s.state === 'done' ? tint : color.surface }]}>
                {s.state === 'done' ? <Check size={12} color="#FFFFFF" strokeWidth={3} /> : s.state === 'progress' ? <View style={[styles.inner, { backgroundColor: tint }]} /> : null}
              </View>
              {i < steps.length - 1 ? <View style={[styles.line, { backgroundColor: s.state === 'done' ? color.success : '#E1E4EA' }]} /> : null}
            </View>
            <View style={{ flex: 1, paddingBottom: space[5] }}>
              <T size="base" weight={s.state === 'pending' ? 'regular' : 'semibold'} color={s.state === 'pending' ? color.textSecondary : color.text}>
                {s.label}
              </T>
              <T size="sm" color={s.state === 'done' ? color.success : s.state === 'progress' ? color.cyanInk : color.textMuted}>
                {s.sub || (s.state === 'done' ? 'Completed' : s.state === 'progress' ? 'In progress' : 'Pending')}
              </T>
            </View>
          </View>
        );
      })}
    </View>
  );
}

/** Full-card success or pending state with one action. */
export function ResultCard({ title, body, action, onAction, pending, children }: { title: string; body?: string; action?: string; onAction?: () => void; pending?: boolean; children?: React.ReactNode }) {
  return (
    <View style={styles.result}>
      {pending ? <Clock size={48} color={color.cyan} strokeWidth={1.5} /> : <CircleCheck size={56} color="#FFFFFF" fill={color.success} strokeWidth={1.75} />}
      <T size="xl" weight="semibold" align="center" style={{ marginTop: space[4] }}>
        {title}
      </T>
      {body ? (
        <T size="md" color={color.textSecondary} align="center" style={{ marginTop: space[2] }}>
          {body}
        </T>
      ) : null}
      {children}
      {action ? <Button title={action} onPress={onAction} style={{ alignSelf: 'stretch', marginTop: space[6] }} /> : null}
    </View>
  );
}

export function KeyValue({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space[3], marginBottom: space[2] }}>
      <T size="md" color={color.textSecondary} style={{ flexShrink: 1 }}>
        {k}
      </T>
      <T size={strong ? 'base' : 'md'} weight={strong ? 'bold' : 'medium'} align="right" tabular style={{ flexShrink: 1 }}>
        {v}
      </T>
    </View>
  );
}

/** Radio row used for single-choice lists (banks, cards, plans). */
export function RadioRow({ title, subtitle, selected, onPress, left, right }: { title: string; subtitle?: string; selected: boolean; onPress: () => void; left?: React.ReactNode; right?: React.ReactNode }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.radioRow, selected && styles.radioRowOn, pressed && { opacity: 0.85 }]}>
      <View style={[styles.radio, selected && styles.radioOn]} />
      {left}
      <View style={{ flex: 1 }}>
        <T size="base" weight="medium">
          {title}
        </T>
        {subtitle ? (
          <T size="sm" color={color.textSecondary}>
            {subtitle}
          </T>
        ) : null}
      </View>
      {right}
    </Pressable>
  );
}

export function Hero({ children, tint = color.cyanTint }: { children: React.ReactNode; tint?: string }) {
  return <View style={[styles.hero, { backgroundColor: tint }]}>{children}</View>;
}

const styles = StyleSheet.create({
  seg: { flexDirection: 'row', borderRadius: radius.sm, backgroundColor: color.surfaceSunken, padding: 3 },
  segBtn: { flex: 1, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 6 },
  segOn: { backgroundColor: color.surface, ...shadow.card },
  pill: { height: 34, paddingHorizontal: space[4], borderRadius: radius.pill, borderWidth: 1, borderColor: color.hairline, backgroundColor: color.surface, justifyContent: 'center' },
  pillOn: { borderColor: color.navy, backgroundColor: color.cyanTint },
  node: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  inner: { width: 10, height: 10, borderRadius: 5 },
  line: { width: 2, flex: 1, marginVertical: 2 },
  result: { alignItems: 'center', backgroundColor: color.surface, borderRadius: radius.xl, padding: space[6], ...shadow.card },
  radioRow: { flexDirection: 'row', alignItems: 'center', gap: space[3], padding: space[4], borderRadius: radius.md, borderWidth: 1, borderColor: color.hairline, backgroundColor: color.surface },
  radioRowOn: { borderColor: color.navy, backgroundColor: color.cyanTint },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: '#B6BBC6' },
  radioOn: { borderColor: color.navy, borderWidth: 6 },
  hero: { borderRadius: radius.xl, padding: space[5] },
});

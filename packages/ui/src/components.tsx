import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  TextProps,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import { ArrowLeft, ChevronRight, Heart, X } from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import { avatarTints, color, font, icon, radius, shadow, size, space } from './theme';
import { hashIndex, initials } from './format';

// ─── Text ────────────────────────────────────────────────────────────────────

type Weight = 'regular' | 'medium' | 'semibold' | 'bold';
type TProps = TextProps & {
  size?: keyof typeof size | number;
  weight?: Weight;
  color?: string;
  align?: TextStyle['textAlign'];
  tabular?: boolean;
};

export function T({ size: s = 'md', weight = 'regular', color: c = color.text, align, tabular, style, ...rest }: TProps) {
  const fontSize = typeof s === 'number' ? s : size[s];
  return (
    <Text
      {...rest}
      style={[
        {
          fontFamily: font[weight],
          fontSize,
          lineHeight: Math.round(fontSize * 1.35),
          color: c,
          textAlign: align,
          fontVariant: tabular ? ['tabular-nums'] : undefined,
        },
        style,
      ]}
    />
  );
}

// ─── Surfaces ────────────────────────────────────────────────────────────────

export function Card({ children, style, padded = true }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; padded?: boolean }) {
  return <View style={[styles.card, padded && { padding: space[5] }, style]}>{children}</View>;
}

export function SectionTitle({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <View style={styles.sectionTitle}>
      <T size="lg" weight="semibold">
        {title}
      </T>
      {action ? (
        <Pressable onPress={onAction} hitSlop={8}>
          <T size="md" weight="medium" color={color.navy}>
            {action}
          </T>
        </Pressable>
      ) : null}
    </View>
  );
}

export function Divider({ inset = 0, style }: { inset?: number; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ height: StyleSheet.hairlineWidth, backgroundColor: color.hairline, marginLeft: inset }, style]} />;
}

// ─── Actions ─────────────────────────────────────────────────────────────────

/** Navy filled circle with a white line icon: the "UPI Money Transfer" row. */
export function CircleAction({ Icon, label, onPress, badge }: { Icon: LucideIcon; label: string; onPress?: () => void; badge?: string }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.action, pressed && { opacity: 0.7 }]}>
      <View style={styles.circle}>
        <Icon size={26} color={color.onNavy} strokeWidth={icon.stroke} />
      </View>
      {badge ? (
        <View style={styles.badge}>
          <T size={9} weight="semibold" color={color.text}>
            {badge}
          </T>
        </View>
      ) : null}
      <T size="sm" align="center" color={color.textSecondary} style={styles.actionLabel} numberOfLines={2}>
        {label}
      </T>
    </Pressable>
  );
}

/** Navy line icon on white: the "Recharge & Bills" and service grids. */
export function LineAction({ Icon, label, onPress, tint }: { Icon: LucideIcon; label: string; onPress?: () => void; tint?: boolean }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.action, pressed && { opacity: 0.7 }]}>
      <View style={[styles.lineIcon, tint && { backgroundColor: color.cyanTint, borderRadius: radius.pill }]}>
        <Icon size={28} color={color.navy} strokeWidth={1.5} />
      </View>
      <T size="sm" align="center" color={color.textSecondary} style={styles.actionLabel} numberOfLines={2}>
        {label}
      </T>
    </Pressable>
  );
}

export function ActionGrid({ children }: { children: React.ReactNode }) {
  return <View style={styles.grid}>{children}</View>;
}

// ─── People ──────────────────────────────────────────────────────────────────

export function Avatar({ name, size: d = 44, Icon }: { name: string; size?: number; Icon?: LucideIcon }) {
  const tint = avatarTints[hashIndex(name, avatarTints.length)];
  return (
    <View style={{ width: d, height: d, borderRadius: d / 2, backgroundColor: tint.bg, alignItems: 'center', justifyContent: 'center' }}>
      {Icon ? (
        <Icon size={d * 0.48} color={tint.fg} strokeWidth={icon.stroke} />
      ) : (
        <T size={Math.round(d * 0.36)} weight="medium" color={tint.fg}>
          {initials(name)}
        </T>
      )}
    </View>
  );
}

// ─── Brand ───────────────────────────────────────────────────────────────────

/** Wordmark set in type: "pay" in navy, "tm" in cyan. */
export function PaytmWordmark({ height = 24, onDark = false }: { height?: number; onDark?: boolean }) {
  const s = height * 1.1;
  return (
    <Text style={{ fontFamily: font.bold, fontSize: s, lineHeight: s * 1.1, letterSpacing: -0.04 * s, includeFontPadding: false }}>
      <Text style={{ color: onDark ? color.onNavy : color.navy }}>pay</Text>
      <Text style={{ color: color.cyan }}>tm</Text>
    </Text>
  );
}

/** "paytm ♥ UPI" lock-up used in the consumer app header. */
export function PaytmUpiLogo({ height = 24, onDark = false }: { height?: number; onDark?: boolean }) {
  const s = height * 1.05;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      <PaytmWordmark height={height} onDark={onDark} />
      <Heart size={height * 0.62} color={color.heart} fill={color.heart} style={{ marginHorizontal: 4 }} />
      <Text
        style={{
          fontFamily: font.bold,
          fontStyle: 'italic',
          fontSize: s,
          lineHeight: s * 1.1,
          letterSpacing: -0.02 * s,
          color: onDark ? color.onNavy : color.navy,
        }}
      >
        UPI
      </Text>
      <View style={{ flexDirection: 'row', marginLeft: 2 }}>
        <View style={[styles.tri, { borderLeftColor: '#F58220' }]} />
        <View style={[styles.tri, { borderLeftColor: '#2E9E46', marginLeft: -3 }]} />
      </View>
    </View>
  );
}

export function PaytmBusinessLogo({ height = 22 }: { height?: number }) {
  return (
    <View style={{ alignItems: 'flex-start' }}>
      <PaytmWordmark height={height} />
      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: -2 }}>
        <View style={{ height: 1.5, width: 10, backgroundColor: color.navy, marginRight: 3 }} />
        <T size={9} weight="semibold" color={color.navy}>
          for Business
        </T>
      </View>
    </View>
  );
}

// ─── Buttons & chrome ────────────────────────────────────────────────────────

type BtnKind = 'primary' | 'navy' | 'secondary' | 'ghost';
export function Button({
  title,
  onPress,
  kind = 'primary',
  Icon,
  disabled,
  loading,
  style,
}: {
  title: string;
  onPress?: () => void;
  kind?: BtnKind;
  Icon?: LucideIcon;
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const bg = kind === 'primary' ? color.cyan : kind === 'navy' ? color.navy : kind === 'secondary' ? color.cyanTint : 'transparent';
  const fg = kind === 'primary' || kind === 'navy' ? '#FFFFFF' : color.navy;
  return (
    <Pressable
      onPress={disabled || loading ? undefined : onPress}
      style={({ pressed }) => [
        styles.btn,
        { backgroundColor: bg, opacity: disabled ? 0.45 : pressed ? 0.85 : 1 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}>
          {Icon ? <Icon size={icon.sm} color={fg} strokeWidth={2} /> : null}
          <T size="base" weight="semibold" color={fg}>
            {title}
          </T>
        </View>
      )}
    </Pressable>
  );
}

export function IconButton({ Icon, onPress, filled, size: d = 40, tint = color.text }: { Icon: LucideIcon; onPress?: () => void; filled?: boolean; size?: number; tint?: string }) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      style={({ pressed }) => [
        { width: d, height: d, borderRadius: d / 2, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 },
        filled && { backgroundColor: color.surfaceSunken },
      ]}
    >
      <Icon size={icon.md + 2} color={tint} strokeWidth={icon.stroke} />
    </Pressable>
  );
}

/** Screen header: back arrow, title, optional right element. */
export function TopBar({ title, onBack, right, subtitle, close, large }: { title?: string; subtitle?: string; onBack?: () => void; right?: React.ReactNode; close?: boolean; large?: boolean }) {
  return (
    <View style={styles.topBar}>
      {onBack && !close ? <IconButton Icon={ArrowLeft} onPress={onBack} /> : <View style={{ width: 4 }} />}
      <View style={{ flex: 1, marginLeft: onBack && !close ? space[1] : space[3] }}>
        {title ? (
          <T size={large ? 'h2' : 'lg'} weight="semibold" numberOfLines={1}>
            {title}
          </T>
        ) : null}
        {subtitle ? (
          <T size="sm" color={color.textSecondary} numberOfLines={1}>
            {subtitle}
          </T>
        ) : null}
      </View>
      {right}
      {close ? (
        <Pressable onPress={onBack} hitSlop={8} style={styles.closeBtn}>
          <X size={16} color="#FFFFFF" strokeWidth={2.5} />
        </Pressable>
      ) : null}
    </View>
  );
}

export function Chip({ label, Icon, onPress, active, style }: { label: string; Icon?: LucideIcon; onPress?: () => void; active?: boolean; style?: StyleProp<ViewStyle> }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        active && { borderColor: color.navy, backgroundColor: color.cyanTint },
        pressed && { opacity: 0.7 },
        style,
      ]}
    >
      {Icon ? <Icon size={16} color={color.navy} strokeWidth={icon.stroke} /> : null}
      <T size="md" weight={active ? 'semibold' : 'medium'} color={active ? color.navy : color.text}>
        {label}
      </T>
    </Pressable>
  );
}

/** Small category tag under a payment ("Groceries", "Travel"). */
export function Tag({ label, Icon }: { label: string; Icon?: LucideIcon }) {
  return (
    <View style={styles.tag}>
      {Icon ? <Icon size={11} color={color.textSecondary} strokeWidth={2} /> : null}
      <T size={11} weight="medium" color={color.textSecondary}>
        {label}
      </T>
    </View>
  );
}

export function ListRow({
  title,
  subtitle,
  left,
  right,
  onPress,
  chevron,
}: {
  title: string;
  subtitle?: string;
  left?: React.ReactNode;
  right?: React.ReactNode;
  onPress?: () => void;
  chevron?: boolean;
}) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.listRow, pressed && onPress && { backgroundColor: color.surfaceSunken }]}>
      {left ? <View style={{ marginRight: space[3] }}>{left}</View> : null}
      <View style={{ flex: 1 }}>
        <T size="base" weight="medium" numberOfLines={1}>
          {title}
        </T>
        {subtitle ? (
          <T size="sm" color={color.textSecondary} numberOfLines={1} style={{ marginTop: 2 }}>
            {subtitle}
          </T>
        ) : null}
      </View>
      {right}
      {chevron ? <ChevronRight size={icon.sm} color={color.textMuted} strokeWidth={icon.stroke} /> : null}
    </Pressable>
  );
}

/** Placeholder for features that are not available yet. */
export function NotInDemo({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <View style={{ flex: 1, backgroundColor: color.bg }}>
      <TopBar title={title} onBack={onBack} />
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: space[8] }}>
        <T size="lg" weight="semibold" align="center">
          {title} is coming soon
        </T>
        <T size="md" color={color.textSecondary} align="center" style={{ marginTop: space[2] }}>
          We’re working on it. Meanwhile you can pay, recharge, pay bills and more from the home screen.
        </T>
      </View>
    </View>
  );
}

export function PoweredByUpi() {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
      <T size={10} color={color.textMuted}>
        Powered by
      </T>
      <Text style={{ fontFamily: font.bold, fontStyle: 'italic', fontSize: 12, color: color.textSecondary }}>UPI</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: color.surface, borderRadius: radius.xl, ...shadow.card },
  sectionTitle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: space[5] },
  action: { width: '25%', alignItems: 'center' },
  circle: { width: 56, height: 56, borderRadius: 28, backgroundColor: color.navy, alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', top: -6, backgroundColor: '#FFD84D', borderRadius: 4, paddingHorizontal: 4, paddingVertical: 1 },
  lineIcon: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  actionLabel: { marginTop: space[2], paddingHorizontal: 2 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: space[5] },
  tri: { width: 0, height: 0, borderTopWidth: 6, borderBottomWidth: 6, borderLeftWidth: 7, borderTopColor: 'transparent', borderBottomColor: 'transparent' },
  btn: { height: 52, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space[5] },
  topBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space[2], height: 56 },
  closeBtn: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#9AA0AC', alignItems: 'center', justifyContent: 'center', marginRight: space[3] },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
    height: 40,
    paddingHorizontal: space[4],
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: color.hairline,
    backgroundColor: color.surface,
  },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 3, alignSelf: 'flex-start', backgroundColor: color.surfaceSunken, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2, marginTop: 4 },
  listRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space[4], paddingVertical: space[3], minHeight: 64 },
});

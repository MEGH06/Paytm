import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Wifi } from 'lucide-react-native';
import { T, color, radius } from '@paytm-clone/ui';

const TINTS: Record<string, [string, string]> = {
  'paytm-sbi': ['#172B75', '#00BCF1'],
  'hdfc-money': ['#1F3B73', '#3E5C9A'],
  'axis-travel': ['#7A1F45', '#A8325E'],
  'icici-rupay': ['#B3541E', '#D9783A'],
};

/** A credit card drawn in code: the one rich object on the card screens. */
export function CardArt({ id, name, issuer, width = 260 }: { id: string; name: string; issuer: string; width?: number }) {
  const [a, b] = TINTS[id] || ['#2A3550', '#46536F'];
  const h = width * 0.63;
  return (
    <View style={[styles.card, { width, height: h, backgroundColor: a }]}>
      <View style={[styles.glow, { backgroundColor: b, width: width * 0.9, height: width * 0.9, right: -width * 0.35, top: -width * 0.3 }]} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <T size="sm" weight="semibold" color="#FFFFFF">
          {issuer}
        </T>
        <Wifi size={16} color="#FFFFFF" style={{ transform: [{ rotate: '90deg' }] }} />
      </View>
      <View style={[styles.chip, width < 150 && { width: 22, height: 16 }]} />
      {width >= 150 ? (
        <>
          <T size="md" weight="semibold" color="#FFFFFF" numberOfLines={1}>
            {name}
          </T>
          <T size="xs" color="rgba(255,255,255,0.8)" tabular>
            •••• •••• •••• 4331
          </T>
        </>
      ) : (
        <T size={9} color="rgba(255,255,255,0.85)" tabular>
          •••• 4331
        </T>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg, padding: 16, justifyContent: 'space-between', overflow: 'hidden' },
  glow: { position: 'absolute', borderRadius: 999, opacity: 0.55 },
  chip: { width: 34, height: 24, borderRadius: 5, backgroundColor: '#E8C46A', opacity: 0.9 },
});

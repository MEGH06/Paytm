import React, { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Delete, Landmark, Lock } from 'lucide-react-native';
import { T, color, inr, radius, space } from '@paytm-clone/ui';

/**
 * Demo UPI PIN pad. This is a concept prototype: it accepts any 6 digits and never
 * collects or transmits a real PIN.
 */
export function PinSheet({
  visible,
  bankLabel,
  payeeName,
  amount,
  onCancel,
  onSubmit,
  busy,
  error,
  title = 'Enter UPI PIN',
}: {
  visible: boolean;
  bankLabel: string;
  payeeName?: string;
  amount?: number;
  onCancel: () => void;
  onSubmit: () => void;
  busy?: boolean;
  error?: string | null;
  title?: string;
}) {
  const insets = useSafeAreaInsets();
  const [pin, setPin] = useState('');

  useEffect(() => {
    if (visible) setPin('');
  }, [visible]);

  useEffect(() => {
    if (pin.length === 6 && !busy) onSubmit();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pin]);

  useEffect(() => {
    if (error) setPin('');
  }, [error]);

  const press = (k: string) => {
    if (busy) return;
    if (k === 'del') setPin((p) => p.slice(0, -1));
    else if (pin.length < 6) setPin((p) => p + k);
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onCancel}>
      <Pressable style={styles.scrim} onPress={onCancel} />
      <View style={[styles.sheet, { paddingBottom: insets.bottom + space[2] }]}>
        <View style={styles.bankRow}>
          <View style={styles.bankIcon}>
            <Landmark size={18} color={color.navy} strokeWidth={1.75} />
          </View>
          <View style={{ flex: 1 }}>
            <T size="md" weight="semibold">
              {bankLabel}
            </T>
            {payeeName ? (
              <T size="sm" color={color.textSecondary}>
                To {payeeName}
              </T>
            ) : null}
          </View>
          {amount ? (
            <T size="lg" weight="semibold" tabular>
              {inr(amount)}
            </T>
          ) : null}
        </View>

        <T size="md" weight="semibold" align="center" style={{ marginTop: space[6] }}>
          {title}
        </T>
        <View style={styles.dots}>
          {Array.from({ length: 6 }).map((_, i) => (
            <View key={i} style={[styles.dot, i < pin.length && styles.dotOn]} />
          ))}
        </View>
        <View style={{ minHeight: 20, alignItems: 'center', marginTop: space[2] }}>
          {error ? (
            <T size="sm" color={color.danger}>
              {error}
            </T>
          ) : busy ? (
            <T size="sm" color={color.textSecondary}>
              Processing payment
            </T>
          ) : (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: space[4] }}>
              <Lock size={12} color={color.textMuted} />
              <T size="xs" color={color.textMuted} style={{ flexShrink: 1 }}>
                Never share your UPI PIN with anyone
              </T>
            </View>
          )}
        </View>

        <View style={styles.pad}>
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'].map((k, i) => (
            <Pressable
              key={i}
              disabled={!k}
              accessibilityRole="button"
              accessibilityLabel={k === 'del' ? 'Delete digit' : k ? `Digit ${k}` : undefined}
              onPress={() => press(k)}
              style={({ pressed }) => [styles.key, pressed && k ? { backgroundColor: color.surfaceSunken } : null]}
            >
              {k === 'del' ? <Delete size={22} color={color.text} strokeWidth={1.75} /> : <T size={24} weight="medium">{k}</T>}
            </Pressable>
          ))}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: { flex: 1, backgroundColor: 'rgba(10,14,28,0.45)' },
  sheet: { width: '100%', alignSelf: 'stretch', backgroundColor: color.surface, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, paddingTop: space[5] },
  bankRow: { flexDirection: 'row', alignItems: 'center', gap: space[3], paddingHorizontal: space[5] },
  bankIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: color.cyanTint, alignItems: 'center', justifyContent: 'center' },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: space[4], marginTop: space[4] },
  dot: { width: 14, height: 14, borderRadius: 7, borderWidth: 1.5, borderColor: color.textMuted },
  dotOn: { backgroundColor: color.navy, borderColor: color.navy },
  pad: { flexDirection: 'row', flexWrap: 'wrap', marginTop: space[4], paddingHorizontal: space[4] },
  key: { width: '33.33%', height: 60, alignItems: 'center', justifyContent: 'center', borderRadius: radius.md },
});

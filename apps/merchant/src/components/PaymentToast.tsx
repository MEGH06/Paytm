import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CircleCheck } from 'lucide-react-native';
import { T, color, inr, radius, shadow, space } from '@paytm-clone/ui';
import { useSoundbox } from '../lib/soundbox';

/** "Received ₹200 on Paytm" card that drops in when a payment lands. */
export function PaymentToast() {
  const { toast } = useSoundbox();
  const insets = useSafeAreaInsets();
  const y = useRef(new Animated.Value(-160)).current;

  useEffect(() => {
    Animated.spring(y, { toValue: toast ? 0 : -160, useNativeDriver: true, friction: 8 }).start();
  }, [toast, y]);

  return (
    <Animated.View pointerEvents="none" style={[styles.wrap, { top: insets.top + space[2], transform: [{ translateY: y }] }]}>
      <CircleCheck size={28} color="#FFFFFF" fill={color.success} strokeWidth={2} />
      <T size="lg" weight="semibold" color={color.success} style={{ marginTop: space[1] }}>
        Received {toast ? inr(toast.amount) : ''}
      </T>
      <T size="md" weight="semibold">
        on Paytm
      </T>
      {toast ? (
        <T size="xs" color={color.textSecondary} style={{ marginTop: 2 }}>
          from {toast.payerName} · {toast.app}
        </T>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', alignSelf: 'center', alignItems: 'center', backgroundColor: color.surface, borderRadius: radius.lg, paddingVertical: space[3], paddingHorizontal: space[6], zIndex: 100, ...shadow.float },
});

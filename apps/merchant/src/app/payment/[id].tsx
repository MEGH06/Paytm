import React from 'react';
import { ScrollView, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CircleCheck, Volume2 } from 'lucide-react-native';
import { Avatar, Button, Card, Divider, T, TopBar, color, inr, inrWords, radius, space, when } from '@paytm-clone/ui';
import type { MerchantPayment, Settlement } from '@paytm-clone/ui';
import { useApi } from '../../lib/useApi';
import { useSoundbox } from '../../lib/soundbox';

export default function PaymentDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { announce } = useSoundbox();
  const { data } = useApi<{ payment: MerchantPayment; settlement: Settlement | null }>(`/m/payment?id=${id}`);
  const p = data?.payment;
  return (
    <View style={{ flex: 1, backgroundColor: color.bg, paddingTop: insets.top }}>
      <TopBar title="Payment Details" onBack={() => router.back()} />
      {p ? (
        <ScrollView contentContainerStyle={{ padding: space[4], gap: space[4] }}>
          <Card style={{ alignItems: 'center' }}>
            <Avatar name={p.payerName} size={56} />
            <T size="base" weight="semibold" style={{ marginTop: space[3] }}>
              From {p.payerName}
            </T>
            <T size="sm" color={color.textSecondary}>
              {p.payerVpa}
            </T>
            <T size={36} weight="bold" tabular style={{ lineHeight: 46, marginTop: space[3] }}>
              {inr(p.amount)}
            </T>
            <T size="sm" color={color.textSecondary}>
              {inrWords(p.amount)}
            </T>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: space[3], backgroundColor: color.successTint, borderRadius: radius.pill, paddingHorizontal: space[3], height: 30 }}>
              <CircleCheck size={16} color="#FFFFFF" fill={color.success} />
              <T size="md" weight="medium" color={color.success}>
                Received
              </T>
            </View>
          </Card>
          <Card>
            <Line k="Time" v={when(p.createdAt)} />
            <Divider style={{ marginVertical: space[3] }} />
            <Line k="Paid using" v={`${p.app} · ${p.source}`} />
            <Divider style={{ marginVertical: space[3] }} />
            <Line k="UPI Ref No." v={p.upiRef} />
            <Divider style={{ marginVertical: space[3] }} />
            <Line k="Settlement" v={data?.settlement ? `Settled · UTR ${data.settlement.utr}` : 'To be settled at 10:00 AM tomorrow'} />
          </Card>
          <Button title="Replay on Soundbox" kind="secondary" Icon={Volume2} onPress={() => announce(p.amount)} />
        </ScrollView>
      ) : null}
    </View>
  );
}

function Line({ k, v }: { k: string; v: string }) {
  return (
    <View>
      <T size="sm" color={color.textSecondary}>
        {k}
      </T>
      <T size="base" weight="medium" tabular>
        {v}
      </T>
    </View>
  );
}

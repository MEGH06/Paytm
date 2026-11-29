import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CircleCheck, CircleHelp, Copy, Repeat, Share2 } from 'lucide-react-native';
import { Avatar, Card, Divider, T, TopBar, color, inr, inrWords, radius, space, when } from '@paytm-clone/ui';
import type { Account, Txn } from '@paytm-clone/ui';
import { useApi } from '../../lib/useApi';
import { encodeParty } from '../../lib/pay';

export default function TxnDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { data } = useApi<{ txn: Txn; account: Account }>(`/c/txn?id=${id}`);
  const t = data?.txn;
  const credit = t?.direction === 'credit';

  return (
    <View style={{ flex: 1, backgroundColor: color.bg, paddingTop: insets.top }}>
      <TopBar title={credit ? 'Money Received' : 'Payment Details'} onBack={() => router.back()} />
      {t ? (
        <ScrollView contentContainerStyle={{ padding: space[4], paddingBottom: insets.bottom + space[8], gap: space[4] }}>
          <Card style={{ alignItems: 'center' }}>
            <Avatar name={t.party.name} size={56} />
            <T size="base" weight="semibold" style={{ marginTop: space[3] }}>
              {credit ? `From ${t.party.name}` : `To ${t.party.name}`}
            </T>
            <T size="sm" color={color.textSecondary}>
              {t.party.upiId || t.party.phone || ''}
            </T>
            <T size={36} weight="bold" tabular style={{ lineHeight: 46, marginTop: space[3] }}>
              {inr(t.amount)}
            </T>
            <T size="sm" color={color.textSecondary}>
              {inrWords(t.amount)}
            </T>
            <View style={styles.status}>
              <CircleCheck size={16} color="#FFFFFF" fill={color.success} />
              <T size="md" weight="medium" color={color.success}>
                {credit ? 'Received' : 'Paid'} Successfully
              </T>
            </View>
            <T size="sm" color={color.textSecondary} style={{ marginTop: space[1] }}>
              {when(t.createdAt)}
            </T>
          </Card>

          <Card>
            <Line label={credit ? 'Credited to' : 'Debited from'} value={data?.account ? `${data.account.bank} ${data.account.label}` : ''} />
            <Divider style={{ marginVertical: space[3] }} />
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <View style={{ flex: 1 }}>
                <Line label="UPI Ref No." value={t.upiRef} />
              </View>
              <Copy size={18} color={color.textMuted} />
            </View>
            {t.note ? (
              <>
                <Divider style={{ marginVertical: space[3] }} />
                <Line label="Message" value={t.note} />
              </>
            ) : null}
            <Divider style={{ marginVertical: space[3] }} />
            <Line label="Category" value={t.category} />
          </Card>

          <View style={{ flexDirection: 'row', gap: space[3] }}>
            {!credit && (t.party.kind === 'person' || t.party.kind === 'merchant') ? (
              <Action Icon={Repeat} label="Pay Again" onPress={() => router.push({ pathname: '/amount', params: { to: encodeParty(t.party), amount: String(t.amount), method: t.method } })} />
            ) : null}
            <Action Icon={Share2} label="Share" onPress={() => {}} />
            <Action Icon={CircleHelp} label="Need Help?" onPress={() => router.push({ pathname: '/help', params: { txnId: t.id } })} />
          </View>
        </ScrollView>
      ) : null}
    </View>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <View>
      <T size="sm" color={color.textSecondary}>
        {label}
      </T>
      <T size="base" weight="medium" tabular>
        {value}
      </T>
    </View>
  );
}

function Action({ Icon, label, onPress }: { Icon: typeof Share2; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.action, pressed && { opacity: 0.7 }]}>
      <Icon size={20} color={color.navy} strokeWidth={1.75} />
      <T size="sm" weight="medium" color={color.navy}>
        {label}
      </T>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  status: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: space[4], backgroundColor: color.successTint, borderRadius: radius.pill, paddingHorizontal: space[3], height: 30 },
  action: { flex: 1, height: 64, borderRadius: radius.md, backgroundColor: color.surface, alignItems: 'center', justifyContent: 'center', gap: 4 },
});

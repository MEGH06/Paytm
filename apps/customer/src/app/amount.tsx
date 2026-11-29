import React, { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, BadgeCheck, Check, ChevronDown, Landmark, Lightbulb, ShieldCheck, Zap } from 'lucide-react-native';
import { Avatar, Button, PoweredByUpi, T, api, color, inr, inrWords, radius, space } from '@paytm-clone/ui';
import type { Account, CustomerHome, Txn } from '@paytm-clone/ui';
import { useApi } from '../lib/useApi';
import { PinSheet } from '../components/PinSheet';
import { PayParams, decodeParty } from '../lib/pay';

export default function Amount() {
  const p = useLocalSearchParams<PayParams>();
  const insets = useSafeAreaInsets();
  const party = decodeParty(p.to);
  const locked = p.lock === '1';
  const [amount, setAmount] = useState(p.amount || '');
  const [note, setNote] = useState(p.note || '');
  const [noteOpen, setNoteOpen] = useState(!!p.note);
  const [pinOpen, setPinOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [pickAccount, setPickAccount] = useState(false);
  const { data } = useApi<CustomerHome>('/c/home');
  const [accountId, setAccountId] = useState<string | null>(null);

  const value = Number(amount) || 0;
  const liteBal = data?.user.upiLite ?? 0;
  const liteOk = value > 0 && value <= 1000 && value <= liteBal && !locked;
  const LITE: Account = { id: 'lite', kind: 'bank', bank: 'UPI Lite', label: `Balance ${inr(liteBal)} ••PIN-free`, short: 'UPI Lite', balance: liteBal };
  const accounts = useMemo(() => [...(liteOk ? [LITE] : []), ...(data?.accounts || []).filter((a) => a.active !== false)], [data, liteOk, liteBal]);
  const account: Account | undefined = useMemo(
    () => accounts.find((a) => a.id === accountId) || accounts.find((a) => a.primary) || accounts[0],
    [accounts, accountId],
  );
  const usingLite = account?.id === 'lite';
  const verified = party?.kind === 'merchant' || party?.upiId?.endsWith('@ptys');

  const pay = async () => {
    if (!party || !account) return;
    setBusy(true);
    setErr(null);
    try {
      const r = await api.post<{ txn: Txn; coins: number; policy?: { id: string } | null }>('/c/pay', {
        to: party,
        amount: value,
        note,
        accountId: account.id,
        method: p.method || 'scan',
        category: p.category,
        planId: p.planId,
        members: p.members ? String(p.members).split(',') : undefined,
      });
      setPinOpen(false);
      router.replace({
        pathname: '/success',
        params: { id: r.txn.id, coins: String(r.coins), policy: r.policy?.id || '' },
      });
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };

  if (!party) return null;

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: color.surface }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={[styles.header, { paddingTop: insets.top + space[1] }]}>
        <Pressable onPress={() => router.back()} hitSlop={8} style={{ padding: space[2] }}>
          <ArrowLeft size={24} color={color.text} strokeWidth={1.75} />
        </Pressable>
      </View>

      <View style={{ alignItems: 'center', paddingHorizontal: space[6] }}>
        <Avatar name={party.name} size={56} Icon={party.kind === 'biller' ? Lightbulb : undefined} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: space[3] }}>
          <T size="lg" weight="semibold" align="center">
            {p.title ? `${p.title}` : `To ${party.name}`}
          </T>
          {verified ? <BadgeCheck size={18} color="#FFFFFF" fill={color.cyan} /> : null}
        </View>
        <T size="sm" color={color.textSecondary} style={{ marginTop: 2 }}>
          {p.title ? party.name : party.upiId || party.phone || ''}
        </T>
      </View>

      <View style={styles.amountBlock}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
          <T size={28} weight="semibold" style={{ marginRight: 2, marginTop: -10 }}>
            ₹
          </T>
          {locked ? (
            <T size={48} weight="semibold" tabular>
              {value.toLocaleString('en-IN')}
            </T>
          ) : (
            <TextInput
              value={amount}
              onChangeText={(t) => setAmount(t.replace(/[^\d.]/g, '').replace(/^0+(?=\d)/, '').slice(0, 9))}
              placeholder="0"
              placeholderTextColor="#C5CAD3"
              keyboardType="decimal-pad"
              autoFocus
              style={[styles.amountInput, { width: Math.max(1, (amount || '0').length) * 30 + 12 }]}
            />
          )}
        </View>
        <T size="sm" color={color.textSecondary} align="center" style={{ minHeight: 18 }}>
          {inrWords(value)}
        </T>
        {noteOpen ? (
          <TextInput value={note} onChangeText={setNote} placeholder="Add a message" placeholderTextColor={color.textMuted} style={styles.note} maxLength={50} />
        ) : (
          <Pressable style={styles.addMsg} onPress={() => setNoteOpen(true)}>
            <T size="md" color={color.textSecondary}>
              Add Message
            </T>
          </Pressable>
        )}
      </View>

      <View style={{ flex: 1 }} />

      <View style={[styles.footer, { paddingBottom: insets.bottom + space[3] }]}>
        {liteOk && !usingLite ? (
          <Pressable style={styles.hint} onPress={() => setAccountId('lite')}>
            <Lightbulb size={14} color={color.warning} strokeWidth={2} />
            <T size="xs" color={color.textSecondary}>
              Use UPI Lite for super fast payments. No PIN needed.
            </T>
          </Pressable>
        ) : null}
        <Pressable style={styles.account} onPress={() => setPickAccount(true)}>
          <View style={styles.bankDot}>
            <Landmark size={16} color={color.navy} strokeWidth={1.75} />
          </View>
          <View style={{ flex: 1 }}>
            <T size="sm" color={color.textSecondary}>
              Pay from
            </T>
            <T size="md" weight="semibold">
              {account ? (usingLite ? `UPI Lite · ${inr(liteBal)}` : `${account.bank} · ${account.label.replace(/^.*(••\d+)$/, '$1')}`) : 'Loading accounts'}
            </T>
          </View>
          <ChevronDown size={18} color={color.textSecondary} />
        </Pressable>
        {usingLite ? (
          <Button title={`Pay ${inr(value)} with UPI Lite`} Icon={Zap} loading={busy} disabled={!value} onPress={pay} />
        ) : (
          <Button title="Proceed Securely" Icon={ShieldCheck} disabled={!value || !account} onPress={() => setPinOpen(true)} />
        )}
        {err && !pinOpen ? (
          <T size="sm" color={color.danger} align="center">
            {err}
          </T>
        ) : null}
        <View style={{ marginTop: space[3] }}>
          <PoweredByUpi />
        </View>
      </View>

      <PinSheet
        visible={pinOpen}
        bankLabel={account ? `${account.bank} ${account.label.replace(/^.*(••\d+)$/, '$1')}` : ''}
        payeeName={party.name}
        amount={value}
        busy={busy}
        error={err}
        onCancel={() => {
          setPinOpen(false);
          setErr(null);
        }}
        onSubmit={pay}
      />

      <Modal visible={pickAccount} transparent animationType="slide" onRequestClose={() => setPickAccount(false)}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(10,14,28,0.45)' }} onPress={() => setPickAccount(false)} />
        <View style={[styles.picker, { paddingBottom: insets.bottom + space[4] }]}>
          <T size="lg" weight="semibold" style={{ marginBottom: space[3] }}>
            Choose payment method
          </T>
          {accounts.map((a) => (
            <Pressable
              key={a.id}
              style={styles.pickRow}
              onPress={() => {
                setAccountId(a.id);
                setPickAccount(false);
              }}
            >
              <View style={styles.bankDot}>
                <Landmark size={16} color={color.navy} strokeWidth={1.75} />
              </View>
              <View style={{ flex: 1 }}>
                <T size="base" weight="medium">
                  {a.bank}
                </T>
                <T size="sm" color={color.textSecondary}>
                  {a.id === 'lite' ? 'PIN-free up to ₹1,000' : a.kind === 'postpaid' ? `Available limit ${inr(a.balance)}` : a.label}
                </T>
              </View>
              {account?.id === a.id ? <Check size={20} color={color.cyanInk} strokeWidth={2.25} /> : null}
            </Pressable>
          ))}
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space[2] },
  amountBlock: { alignItems: 'center', marginTop: space[8], paddingHorizontal: space[6] },
  amountInput: { fontFamily: 'Inter_600SemiBold', fontSize: 48, color: color.text, minWidth: 40, textAlign: 'center', padding: 0 },
  addMsg: { marginTop: space[5], backgroundColor: color.surfaceSunken, borderRadius: radius.sm, paddingHorizontal: space[4], height: 36, justifyContent: 'center' },
  note: { marginTop: space[5], minWidth: 200, textAlign: 'center', fontFamily: 'Inter_400Regular', fontSize: 15, color: color.text, borderBottomWidth: 1, borderBottomColor: color.hairline, paddingVertical: space[2] },
  footer: { paddingHorizontal: space[4], gap: space[3] },
  hint: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space[1] },
  account: { flexDirection: 'row', alignItems: 'center', gap: space[3], padding: space[3], borderRadius: radius.md, borderWidth: 1, borderColor: color.hairline },
  bankDot: { width: 36, height: 36, borderRadius: 18, backgroundColor: color.cyanTint, alignItems: 'center', justifyContent: 'center' },
  picker: { width: '100%', backgroundColor: color.surface, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, padding: space[5] },
  pickRow: { flexDirection: 'row', alignItems: 'center', gap: space[3], paddingVertical: space[3] },
});

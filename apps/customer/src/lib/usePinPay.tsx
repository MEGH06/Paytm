import React, { useState } from 'react';
import { router } from 'expo-router';
import type { CustomerHome, Txn } from '@paytm-clone/ui';
import { PinSheet } from '../components/PinSheet';
import { useApi } from './useApi';

type Result = { txn?: Txn; coins?: number; policy?: { id: string } | null } | void;
type Request = {
  amount?: number;
  payee: string;
  title?: string;
  run: (accountId: string) => Promise<Result>;
  onDone?: (r: Result) => void; // when set, stay on the screen instead of opening the receipt
};

/**
 * Demo UPI PIN step shared by every purchase flow. Debits the primary bank account through
 * the flow's own endpoint, then opens the standard success receipt.
 */
export function usePinPay() {
  const home = useApi<CustomerHome>('/c/home');
  const [req, setReq] = useState<Request | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const account = home.data?.accounts.find((a) => a.primary);

  const submit = async () => {
    if (!req || !account) return;
    setBusy(true);
    setErr(null);
    try {
      const r = await req.run(account.id);
      const done = req.onDone;
      setReq(null);
      if (done) done(r);
      else if (r && r.txn) router.replace({ pathname: '/success', params: { id: r.txn.id, coins: String(r.coins ?? ''), policy: r.policy?.id || '' } });
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };

  const sheet = (
    <PinSheet
      visible={!!req}
      title={req?.title}
      bankLabel={account ? `${account.bank} ${account.label.replace(/^.*(••\d+)$/, '$1')}` : ''}
      payeeName={req?.payee}
      amount={req?.amount}
      busy={busy}
      error={err}
      onCancel={() => {
        setReq(null);
        setErr(null);
      }}
      onSubmit={submit}
    />
  );

  return {
    start: (r: Request) => {
      setErr(null);
      setReq(r);
    },
    sheet,
    account,
  };
}

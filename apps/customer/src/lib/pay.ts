import type { Party } from '@paytm-clone/ui';

/** Parameters that travel through the pay flow: payee → amount → PIN → success. */
export type PayParams = {
  to: string; // JSON of Party
  amount?: string;
  lock?: '1'; // amount fixed (bill, plan, recharge)
  method?: string;
  category?: string;
  note?: string;
  title?: string; // label above the amount, e.g. "Electricity bill"
  planId?: string;
  members?: string;
};

export function encodeParty(p: Partial<Party> & { name: string }): string {
  return JSON.stringify(p);
}

export function decodeParty(s?: string | string[]): Party | null {
  if (!s || Array.isArray(s)) return null;
  try {
    return JSON.parse(s) as Party;
  } catch {
    return null;
  }
}

/** Parse "upi://pay?pa=xyz@ptys&pn=Name&am=10" from a scanned QR. */
export function parseUpiQr(data: string): { upiId: string; name?: string; amount?: string } | null {
  try {
    if (!data.toLowerCase().startsWith('upi://')) return null;
    const q = data.split('?')[1] || '';
    const params = Object.fromEntries(q.split('&').map((kv) => kv.split('=').map(decodeURIComponent)));
    if (!params.pa) return null;
    return { upiId: params.pa, name: params.pn, amount: params.am };
  } catch {
    return null;
  }
}

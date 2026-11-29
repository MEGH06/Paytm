// Shapes returned by the local demo server. All data is synthetic.

export type Account = {
  id: string;
  kind: 'bank' | 'postpaid' | 'credit';
  active?: boolean;
  activating?: boolean;
  bank: string; // "HDFC Bank"
  label: string; // "Savings A/c ••4453"
  short: string; // "HDFC"
  balance: number;
  limit?: number;
  primary?: boolean;
};

export type User = {
  id: string;
  name: string;
  phone: string;
  upiId: string;
  goldCoins: number;
  goldBalance: number;
  upiLite: number;
};

export type Party = {
  id: string;
  name: string;
  kind: 'person' | 'merchant' | 'biller' | 'insurer' | 'bank';
  upiId?: string;
  phone?: string;
  category?: string;
};

export type Txn = {
  id: string;
  direction: 'debit' | 'credit';
  amount: number;
  party: Party;
  note?: string;
  category: string;
  accountId: string;
  status: 'success' | 'pending' | 'failed';
  createdAt: string;
  upiRef: string;
  method: 'scan' | 'contact' | 'bank' | 'bill' | 'recharge' | 'insurance' | 'collect';
  hidden?: boolean;
};

export type CustomerHome = {
  user: User;
  accounts: Account[];
  recentPeople: Party[];
  unread: number;
};

export type Thread = { party: Party; txns: Txn[] };

export type Merchant = {
  id: string;
  name: string;
  ownerName: string;
  upiId: string;
  category: string;
  bankLabel: string;
  soundbox: { model: string; serial: string; status: 'active' | 'offline'; language: string; battery: number; network: string };
  goldCoins: number;
};

export type MerchantPayment = {
  id: string;
  amount: number;
  payerName: string;
  payerVpa: string;
  source: 'QR' | 'Soundbox' | 'Link';
  app: string;
  createdAt: string;
  status: 'success' | 'pending' | 'failed';
  upiRef: string;
  settlementId?: string;
};

export type Settlement = {
  id: string;
  date: string;
  collection: number;
  deduction: number;
  net: number;
  count: number;
  settledAt: string | null;
  utr: string | null;
  status: 'settled' | 'scheduled';
};

export type MerchantHome = {
  merchant: Merchant;
  today: { total: number; count: number };
  yesterday: { total: number; count: number };
  recent: MerchantPayment[];
  available: number;
  nextSettlementAt: string;
};

export type Biller = { id: string; name: string; state: string; short: string };

export type Bill = { billerId: string; billerName: string; serviceNumber: string; consumerName: string; amount: number; dueDate: string; billDate: string };

export type InsurancePlan = {
  id: string;
  insurer: string;
  name: string;
  monthly: number;
  cover: number;
  cashlessHospitals: number;
  claimSettlement: number;
  benefits: { title: string; detail: string }[];
};

export type RechargePlan = { id: string; price: number; validity: string; data: string; calls: string; tag: 'Popular' | 'Data' | 'Unlimited' };

export type LoanOffer = { max: number; min: number; ratePerMonth: number; tenureDays: number; processingFee: number };

// Paytm clone demo server — synthetic data only, no real payments or credentials.
// One customer (Vansh) and one merchant (Sharma Kirana Store). A customer payment to the
// merchant's UPI ID shows up in the merchant app and on its Soundbox.
// Run: node server/index.js   (port 4000)

const http = require('http');
const fs = require('fs');
const path = require('path');

try {
  process.loadEnvFile(path.join(__dirname, '..', '.env')); // OPENAI_API_KEY, ELEVENLABS_API_KEY
} catch {}
const PORT = Number(process.env.PORT || 4000);
const DATA_FILE = path.join(__dirname, 'data.json');

// ─── deterministic random so the seed looks the same every reset ─────────────
let seed = 20261129;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
const pick = (a) => a[Math.floor(rnd() * a.length)];
const between = (lo, hi) => Math.round(lo + rnd() * (hi - lo));
const ref = () => String(Math.floor(1e11 + Math.random() * 9e11));
const id = (p) => `${p}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const iso = (d) => d.toISOString();
const daysAgo = (n, h = 12, m = 0) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(h, m, between(0, 59), 0);
  return d;
};
const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const MERCHANT_UPI = 'sharmakirana@ptys';

function buildSeed() {
  seed = 20261129;
  const user = {
    id: 'u_neha',
    name: 'Vansh Momaya',
    phone: '+91 98201 45567',
    upiId: 'vanshmomaya@ptyes',
    goldCoins: 1198,
    goldBalance: 134.12,
    upiLite: 732,
  };
  const accounts = [
    { id: 'acc_hdfc', kind: 'bank', bank: 'HDFC Bank', label: 'Savings A/c ••4453', short: 'HDFC', balance: 48210.55, primary: true },
    { id: 'acc_axis', kind: 'bank', bank: 'Axis Bank', label: 'Current A/c ••7781', short: 'Axis', balance: 28140, primary: false },
    { id: 'acc_postpaid', kind: 'postpaid', bank: 'Paytm Postpaid', label: 'Credit line on UPI', short: 'Postpaid', balance: 60000, limit: 60000, active: false },
  ];

  const people = [
    ['Rahul Verma', 'rahulverma@okaxis', '+91 98190 11223'],
    ['Sonal Rajaram', 'sonal.r@ptyes', '+91 99300 44812'],
    ['Yogendra Kumar', 'yogendrak@ybl', '+91 97690 22190'],
    ['Dev Narayan', 'devnarayan@ptaxis', '+91 98674 55012'],
    ['Raju Kumar', 'rajukumar@okhdfcbank', '+91 90040 76321'],
    ['Himanshu Pal', 'himanshupal@ybl', '+91 98922 10765'],
    ['Mo Sameem', 'sameem.mo@ptyes', '+91 99205 83341'],
    ['Nikhil Kumar', 'nikhilk@okicici', '+91 98339 12054'],
    ['Aakriti Sharma', 'aakriti.s@ptsbi', '+91 98700 34567'],
    ['Aanchal Di', 'aanchal@okaxis', '+91 98111 90876'],
    ['Bhai', 'arjun.momaya@ptyes', '+91 98201 40001'],
  ].map(([name, upiId, phone], i) => ({ id: `p_${i}`, name, kind: 'person', upiId, phone }));

  const merchants = [
    { id: 'm_sharma', name: 'Sharma Kirana Store', kind: 'merchant', upiId: MERCHANT_UPI, category: 'Groceries' },
    { id: 'm_gupta', name: 'Gupta Sweets', kind: 'merchant', upiId: 'guptasweets@ptys', category: 'Food & Drinks' },
    { id: 'm_city', name: 'City Medicals', kind: 'merchant', upiId: 'citymedicals@ptys', category: 'Medical' },
    { id: 'm_metro', name: 'Metro Fuel Station', kind: 'merchant', upiId: 'metrofuel@ptys', category: 'Fuel' },
    { id: 'm_green', name: 'Green Basket Vegetables', kind: 'merchant', upiId: 'greenbasket@ptys', category: 'Groceries' },
    { id: 'm_gaurav', name: 'Gaurav Jewellers', kind: 'merchant', upiId: 'gauravjewellers@ptys', category: 'Shopping' },
    { id: 'm_aggarwal', name: 'Aggarwal Sweets', kind: 'merchant', upiId: 'aggarwalsweets@ptys', category: 'Food & Drinks' },
    { id: 'm_cafe', name: 'Chai Point Cafe', kind: 'merchant', upiId: 'chaipointcafe@ptys', category: 'Food & Drinks' },
  ];

  // Customer history
  const txns = [];
  const add = (daysBack, h, m, party, amount, direction, category, method, note, accountId = 'acc_hdfc') =>
    txns.push({
      id: id('t'),
      direction,
      amount,
      party,
      note,
      category,
      accountId,
      status: 'success',
      createdAt: iso(daysAgo(daysBack, h, m)),
      upiRef: ref(),
      method,
    });
  const P = (n) => people.find((p) => p.name === n);
  const M = (n) => merchants.find((p) => p.name === n);
  add(0, 9, 12, M('Chai Point Cafe'), 60, 'debit', 'Food & Drinks', 'scan');
  add(1, 19, 40, M('Sharma Kirana Store'), 486, 'debit', 'Groceries', 'scan');
  add(1, 13, 5, P('Rahul Verma'), 1450, 'credit', 'Transfers', 'contact', 'Lunch split');
  add(2, 18, 48, M('City Medicals'), 995, 'debit', 'Medical', 'scan', 'Medicine');
  add(3, 10, 30, { id: 'b_mseb', name: 'MSEDCL Electricity', kind: 'biller' }, 2140, 'debit', 'Bill Payments', 'bill');
  add(4, 20, 23, M('Gupta Sweets'), 320, 'debit', 'Food & Drinks', 'scan');
  add(5, 8, 15, M('Metro Fuel Station'), 2000, 'debit', 'Fuel', 'scan');
  add(6, 17, 50, P('Sonal Rajaram'), 2200, 'debit', 'Transfers', 'contact', 'Concert tickets');
  add(7, 11, 2, M('Green Basket Vegetables'), 142, 'debit', 'Groceries', 'scan');
  add(8, 21, 10, { id: 'b_jio', name: 'Jio Prepaid', kind: 'biller' }, 349, 'debit', 'Recharge', 'recharge', '98201 45567');
  add(9, 18, 22, P('Rahul Verma'), 995, 'debit', 'Transfers', 'contact', 'Medicine');
  add(10, 19, 5, M('Sharma Kirana Store'), 1270, 'debit', 'Groceries', 'scan');
  add(12, 16, 40, M('Gaurav Jewellers'), 5000, 'debit', 'Shopping', 'scan', undefined, 'acc_axis');
  add(13, 9, 55, P('Aanchal Di'), 5000, 'credit', 'Transfers', 'contact');
  add(15, 20, 35, M('Aggarwal Sweets'), 640, 'debit', 'Food & Drinks', 'scan');
  add(17, 12, 10, P('Dev Narayan'), 750, 'debit', 'Transfers', 'contact', 'Cricket kit');
  add(19, 19, 45, M('Sharma Kirana Store'), 832, 'debit', 'Groceries', 'scan');
  add(21, 10, 0, { id: 'b_hdfcins', name: 'HDFC ERGO Health', kind: 'insurer' }, 1840, 'debit', 'Insurance', 'insurance', 'Premium');
  add(24, 17, 30, P('Rahul Verma'), 2000, 'debit', 'Transfers', 'contact');
  add(27, 19, 12, M('City Medicals'), 412, 'debit', 'Medical', 'scan');
  add(30, 11, 20, P('Himanshu Pal'), 20000, 'debit', 'Transfers', 'bank', 'Rent', 'acc_axis');
  add(33, 18, 0, M('Green Basket Vegetables'), 188, 'debit', 'Groceries', 'scan');
  add(36, 9, 40, { id: 'b_tata', name: 'Tata Power Mumbai', kind: 'biller' }, 1980, 'debit', 'Bill Payments', 'bill');
  add(40, 20, 15, M('Chai Point Cafe'), 120, 'debit', 'Food & Drinks', 'scan');
  add(44, 13, 30, P('Nikhil Kumar'), 600, 'credit', 'Transfers', 'contact', 'Movie');
  txns.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  // Merchant
  const merchant = {
    id: 'mer_sharma',
    name: 'Sharma Kirana Store',
    ownerName: 'Ramesh Sharma',
    upiId: MERCHANT_UPI,
    category: 'Grocery store',
    bankLabel: 'HDFC Bank ••5443',
    soundbox: { model: 'Paytm Soundbox 7', serial: 'SBX7-2K91A', status: 'active', language: 'Hindi', battery: 78, network: '4G' },
    goldCoins: 4550,
  };
  const first = ['Rohit', 'Priya', 'Amit', 'Sunita', 'Vikas', 'Pooja', 'Imran', 'Kavita', 'Suresh', 'Anjali', 'Manoj', 'Rekha',
    'Deepak', 'Farah', 'Ajay', 'Meena', 'Karan', 'Lata', 'Sanjay', 'Nisha', 'Arif', 'Geeta', 'Ravi', 'Seema'];
  const last = ['Patil', 'Shah', 'Iyer', 'Khan', 'Gupta', 'Yadav', 'Joshi', 'Nair', 'Desai', 'Singh', 'More', 'Pawar'];
  const apps = ['Paytm', 'PhonePe', 'Google Pay', 'Paytm', 'BHIM', 'Paytm', 'PhonePe', 'Google Pay', 'Amazon Pay'];
  const mpayments = [];
  const now = new Date();
  for (let d = 44; d >= 0; d--) {
    const weekend = [0, 6].includes(daysAgo(d).getDay());
    const n = between(weekend ? 38 : 26, weekend ? 58 : 44);
    for (let i = 0; i < n; i++) {
      // morning and evening peaks
      const h = rnd() < 0.45 ? between(7, 11) : rnd() < 0.7 ? between(17, 21) : between(12, 16);
      const at = daysAgo(d, h, between(0, 59));
      if (at > now) continue;
      const fn = pick(first);
      const ln = pick(last);
      const amt = rnd() < 0.7 ? between(20, 260) : rnd() < 0.85 ? between(260, 700) : between(700, 1800);
      mpayments.push({
        id: id('mp'),
        amount: Math.round(amt / 5) * 5,
        payerName: `${fn} ${ln}`,
        payerVpa: `${fn.toLowerCase()}${between(10, 99)}@${pick(['ybl', 'okaxis', 'ptyes', 'okhdfcbank', 'ptsbi'])}`,
        source: rnd() < 0.85 ? 'QR' : 'Soundbox',
        app: pick(apps),
        createdAt: iso(at),
        status: 'success',
        upiRef: ref(),
      });
    }
  }
  mpayments.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  // Settlements: each past day settles at 10:00 the next morning. Soundbox rental on the 1st.
  const settlements = [];
  const byDay = {};
  for (const p of mpayments) (byDay[ymd(new Date(p.createdAt))] ||= []).push(p);
  const todayKey = ymd(now);
  for (const [day, list] of Object.entries(byDay)) {
    if (day === todayKey) continue;
    const collection = list.reduce((s, p) => s + p.amount, 0);
    const date = new Date(day + 'T00:00:00');
    const deduction = date.getDate() === 1 ? 125 : 0;
    const settledAt = new Date(date);
    settledAt.setDate(settledAt.getDate() + 1);
    settledAt.setHours(10, 0, 0, 0);
    const s = {
      id: id('st'),
      date: day,
      collection,
      deduction,
      net: collection - deduction,
      count: list.length,
      settledAt: settledAt <= now ? iso(settledAt) : null,
      utr: settledAt <= now ? 'HDFCN' + ref() : null,
      status: settledAt <= now ? 'settled' : 'scheduled',
    };
    list.forEach((p) => (p.settlementId = s.id));
    settlements.push(s);
  }
  settlements.sort((a, b) => b.date.localeCompare(a.date));

  return { user, accounts, people, merchants, txns, merchant, mpayments, settlements, notifications: seedNotifications(), policies: [], loanApplications: [] };
}

function seedNotifications() {
  return [
    { id: 'n1', title: 'Electricity bill due', body: 'MSEDCL bill of ₹2,310 is due on 5 Dec', at: iso(daysAgo(0, 8, 0)), read: false },
    { id: 'n2', title: 'Gold coins earned', body: 'You earned 24 gold coins on your last payment', at: iso(daysAgo(1, 19, 41)), read: false },
    { id: 'n3', title: 'Received ₹1,450', body: 'Rahul Verma sent you ₹1,450 · Lunch split', at: iso(daysAgo(1, 13, 5)), read: true },
  ];
}

// ─── state ───────────────────────────────────────────────────────────────────
let db;
try {
  db = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
} catch {
  db = buildSeed();
}
// Saves run one at a time and replace the file atomically (write a temp file, then rename),
// so overlapping writes can never leave a half-overwritten data.json behind.
let saving = false;
let saveAgain = false;
const save = () => {
  if (saving) {
    saveAgain = true;
    return;
  }
  saving = true;
  const tmp = DATA_FILE + '.tmp';
  fs.writeFile(tmp, JSON.stringify(db), (err) => {
    const done = () => {
      saving = false;
      if (saveAgain) {
        saveAgain = false;
        save();
      }
    };
    if (err) return done();
    fs.rename(tmp, DATA_FILE, done);
  });
};

const billers = [
  { id: 'apcpdcl', name: 'Central Power Distribution Corporation of A.P Ltd (APCPDCL)', state: 'Andhra Pradesh', short: 'APCPDCL' },
  { id: 'apepdcl', name: 'Eastern Power Distribution Company of A.P. Ltd.', state: 'Andhra Pradesh', short: 'APEPDCL' },
  { id: 'apspdcl', name: 'Southern Power Distribution Company of A.P Ltd (APSPDCL)', state: 'Andhra Pradesh', short: 'APSPDCL' },
  { id: 'msedcl', name: 'Maharashtra State Electricity Distribution Co. Ltd (MSEDCL)', state: 'Maharashtra', short: 'MSEDCL' },
  { id: 'tatapower', name: 'Tata Power - Mumbai', state: 'Maharashtra', short: 'Tata Power' },
  { id: 'best', name: 'B.E.S.T Mumbai', state: 'Maharashtra', short: 'BEST' },
  { id: 'bescom', name: 'Bangalore Electricity Supply Co. Ltd (BESCOM)', state: 'Karnataka', short: 'BESCOM' },
  { id: 'bses', name: 'BSES Rajdhani Power Limited', state: 'Delhi', short: 'BSES Rajdhani' },
  { id: 'tpddl', name: 'Tata Power-DDL', state: 'Delhi', short: 'TPDDL' },
  { id: 'tneb', name: 'TNPDCL (formerly TNEB)', state: 'Tamil Nadu', short: 'TNPDCL' },
];

const rechargePlans = [
  { id: 'r1', price: 349, validity: '28 days', data: '2 GB/day', calls: 'Unlimited', tag: 'Popular' },
  { id: 'r2', price: 299, validity: '28 days', data: '1.5 GB/day', calls: 'Unlimited', tag: 'Popular' },
  { id: 'r3', price: 859, validity: '84 days', data: '2 GB/day', calls: 'Unlimited', tag: 'Unlimited' },
  { id: 'r4', price: 3599, validity: '365 days', data: '2.5 GB/day', calls: 'Unlimited', tag: 'Unlimited' },
  { id: 'r5', price: 19, validity: '1 day', data: '1 GB', calls: '—', tag: 'Data' },
  { id: 'r6', price: 69, validity: 'Existing plan', data: '6 GB', calls: '—', tag: 'Data' },
];

const plansFor = (members, age) => {
  const base = { '18-35': 1, '36-45': 1.35, '46-55': 1.9, '56-65': 2.6 }[age] || 1;
  const mult = 1 + 0.6 * (members.length - 1);
  const m = (x) => Math.round((x * base * mult) / 1) ;
  return [
    {
      id: 'plan_abhi',
      insurer: 'Aditya Birla Health Insurance',
      name: 'Activ One Max',
      monthly: m(558),
      cover: 500000,
      cashlessHospitals: 11229,
      claimSettlement: 96,
      benefits: [
        { title: '100% hospital bills are covered', detail: 'From housekeeping to surgical essentials' },
        { title: 'Pre & post hospitalisation bills', detail: '30 days pre & 60 days post hospitalisation' },
        { title: 'No room rent capping', detail: 'Avail up to a private room' },
      ],
    },
    {
      id: 'plan_care',
      insurer: 'Care Health Insurance',
      name: 'Care Supreme',
      monthly: m(612),
      cover: 500000,
      cashlessHospitals: 11400,
      claimSettlement: 94,
      benefits: [
        { title: 'Unlimited automatic recharge', detail: 'Cover is restored if used up in a year' },
        { title: 'Annual health check-up', detail: 'For every insured member' },
        { title: 'Day care treatments covered', detail: 'Procedures that need less than 24 hours' },
      ],
    },
  ];
};

// ─── helpers ─────────────────────────────────────────────────────────────────
const json = (res, code, body) => {
  res.writeHead(code, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
  });
  res.end(JSON.stringify(body));
};
const readBody = (req) =>
  new Promise((resolve) => {
    let s = '';
    req.on('data', (c) => (s += c));
    req.on('end', () => {
      try {
        resolve(s ? JSON.parse(s) : {});
      } catch {
        resolve({});
      }
    });
  });

const sum = (list) => list.reduce((s, p) => s + p.amount, 0);
const isSameDay = (a, b) => ymd(a) === ymd(b);

function merchantHome() {
  const now = new Date();
  const y = new Date(now);
  y.setDate(y.getDate() - 1);
  const today = db.mpayments.filter((p) => isSameDay(new Date(p.createdAt), now) && p.status === 'success');
  const yest = db.mpayments.filter((p) => isSameDay(new Date(p.createdAt), y) && p.status === 'success');
  const unsettled = db.mpayments.filter((p) => !p.settlementId && p.status === 'success');
  const next = new Date(now);
  next.setDate(next.getDate() + 1);
  next.setHours(10, 0, 0, 0);
  return {
    merchant: db.merchant,
    today: { total: sum(today), count: today.length },
    yesterday: { total: sum(yest), count: yest.length },
    recent: db.mpayments.slice(0, 20),
    available: sum(unsettled),
    nextSettlementAt: iso(next),
  };
}

function recordMerchantPayment({ amount, payerName, payerVpa, app = 'Paytm', source = 'QR' }) {
  const p = { id: id('mp'), amount, payerName, payerVpa, source, app, createdAt: iso(new Date()), status: 'success', upiRef: ref() };
  db.mpayments.unshift(p);
  return p;
}

function partyFor(to) {
  if (!to) return null;
  if (to.upiId) {
    const known = [...db.people, ...db.merchants].find((p) => p.upiId === to.upiId);
    if (known) return known;
  }
  if (to.id) {
    const known = [...db.people, ...db.merchants].find((p) => p.id === to.id);
    if (known) return known;
  }
  return { id: id('x'), name: to.name || to.upiId || 'UPI user', kind: to.kind || 'person', upiId: to.upiId };
}

// ─── routes ──────────────────────────────────────────────────────────────────
const routes = {
  'GET /health': () => ({ ok: true }),
  'POST /reset': () => {
    db = buildSeed();
    save();
    return { ok: true };
  },

  // customer
  'GET /c/home': () => {
    const seen = new Set();
    const recentPeople = [];
    for (const t of db.txns) {
      if ((t.party.kind === 'person' || t.party.kind === 'merchant') && !seen.has(t.party.id)) {
        seen.add(t.party.id);
        recentPeople.push(t.party);
      }
    }
    for (const p of db.people) if (!seen.has(p.id)) recentPeople.push(p);
    return { user: db.user, accounts: db.accounts, recentPeople: recentPeople.slice(0, 16), unread: db.notifications.filter((n) => !n.read).length };
  },
  'GET /c/people': () => ({ people: db.people, merchants: db.merchants }),
  'GET /c/transactions': (q) => {
    let list = db.txns.filter((t) => (q.hidden === '1' ? t.hidden : !t.hidden));
    if (q.q) {
      const s = q.q.toLowerCase();
      list = list.filter((t) => t.party.name.toLowerCase().includes(s) || t.category.toLowerCase().includes(s) || String(t.amount).includes(s));
    }
    if (q.category) list = list.filter((t) => t.category === q.category);
    return { txns: list };
  },
  'GET /c/txn': (q) => {
    const t = db.txns.find((x) => x.id === q.id);
    if (!t) throw { code: 404, error: 'Payment not found' };
    const account =
      t.accountId === 'lite'
        ? { id: 'lite', kind: 'bank', bank: 'UPI Lite', label: 'PIN-free payments', short: 'UPI Lite', balance: db.user.upiLite }
        : db.accounts.find((a) => a.id === t.accountId);
    return { txn: t, account };
  },
  'GET /c/thread': (q) => {
    const party = [...db.people, ...db.merchants].find((p) => p.id === q.id);
    if (!party) throw { code: 404, error: 'Contact not found' };
    return { party, txns: db.txns.filter((t) => t.party.id === party.id).slice().reverse() };
  },
  'GET /c/resolve': (q) => {
    const upi = (q.upi || '').toLowerCase();
    const known = [...db.merchants, ...db.people].find((p) => p.upiId.toLowerCase() === upi);
    if (known) return { party: known, verified: true };
    if (/^[\w.\-]+@[\w]+$/.test(upi)) return { party: { id: id('x'), name: q.name || upi, kind: 'person', upiId: upi }, verified: false };
    throw { code: 400, error: 'Not a valid UPI ID' };
  },
  'POST /c/check-balance': (_q, b) => {
    const a = db.accounts.find((x) => x.id === b.accountId);
    if (!a) throw { code: 404, error: 'Account not found' };
    return { balance: a.balance, limit: a.limit ?? null };
  },
  'POST /c/pay': (_q, b) => {
    const amount = Math.round(Number(b.amount) * 100) / 100;
    if (!(amount > 0)) throw { code: 400, error: 'Enter a valid amount' };
    if (amount > 100000) throw { code: 400, error: 'UPI limit is ₹1,00,000 per payment' };
    // UPI Lite is modelled as a wallet-like account on the user record.
    const lite = b.accountId === 'lite';
    if (lite && amount > 1000) throw { code: 400, error: 'UPI Lite allows up to ₹1,000 per payment' };
    const account = lite
      ? {
          id: 'lite',
          bank: 'UPI Lite',
          get balance() {
            return db.user.upiLite;
          },
          set balance(v) {
            db.user.upiLite = v;
          },
        }
      : db.accounts.find((a) => a.id === b.accountId) || db.accounts.find((a) => a.primary);
    if (account.balance < amount) throw { code: 400, error: `Insufficient balance in ${account.bank}` };
    const party = partyFor(b.to);
    if (party.kind === 'merchant' || party.kind === 'person') {
      if (!db.people.find((p) => p.id === party.id) && !db.merchants.find((p) => p.id === party.id)) {
        if (party.kind === 'merchant') db.merchants.push(party);
        else db.people.push(party);
      }
    }
    account.balance = Math.round((account.balance - amount) * 100) / 100;
    const txn = {
      id: id('t'),
      direction: 'debit',
      amount,
      party,
      note: b.note || undefined,
      category: b.category || party.category || (party.kind === 'person' ? 'Transfers' : 'Payments'),
      accountId: account.id,
      status: 'success',
      createdAt: iso(new Date()),
      upiRef: ref(),
      method: b.method || 'scan',
    };
    db.txns.unshift(txn);
    const coins = Math.max(1, Math.round(amount / 25));
    db.user.goldCoins += coins;
    if (party.upiId === MERCHANT_UPI) {
      const masked = db.user.upiId.replace(/^(.{4}).*(@.*)$/, '$1****$2');
      recordMerchantPayment({ amount, payerName: db.user.name, payerVpa: masked, app: 'Paytm', source: 'QR' });
    }
    let policy = null;
    if (b.method === 'insurance' && b.planId) {
      policy = { id: 'POL' + ref().slice(0, 9), planId: b.planId, insurer: party.name, startsAt: iso(new Date()), members: b.members || [] };
      db.policies.push(policy);
    }
    save();
    return { txn, coins, policy };
  },
  'POST /c/hide': (_q, b) => {
    const t = db.txns.find((x) => x.id === b.id);
    if (t) t.hidden = !t.hidden;
    save();
    return { ok: true, hidden: !!t?.hidden };
  },
  'GET /c/notifications': () => ({ notifications: db.notifications }),
  'POST /c/notifications/read': () => {
    db.notifications.forEach((n) => (n.read = true));
    save();
    return { ok: true };
  },
  'GET /c/billers': (q) => ({ billers: q.state ? billers.filter((b) => b.state === q.state) : billers, states: [...new Set(billers.map((b) => b.state))] }),
  'POST /c/bills/fetch': (_q, b) => {
    const biller = billers.find((x) => x.id === b.billerId);
    if (!biller) throw { code: 404, error: 'Biller not found' };
    if (!/^\d{9,13}$/.test(String(b.serviceNumber || ''))) throw { code: 400, error: 'Please enter a valid service number' };
    const n = Number(String(b.serviceNumber).slice(-4));
    const due = new Date();
    due.setDate(due.getDate() + 6);
    const billDate = new Date();
    billDate.setDate(billDate.getDate() - 9);
    return {
      bill: { billerId: biller.id, billerName: biller.short, serviceNumber: b.serviceNumber, consumerName: db.user.name.toUpperCase(), amount: 1200 + (n % 1700), dueDate: iso(due), billDate: iso(billDate) },
    };
  },
  'GET /c/recharge/plans': () => ({ operator: 'Jio Prepaid', circle: 'Mumbai', plans: rechargePlans }),
  'GET /c/insurance/plans': (q) => ({ plans: plansFor((q.members || 'self').split(','), q.age || '18-35') }),
  'GET /c/policies': () => ({ policies: db.policies }),

  // merchant
  'GET /m/home': () => merchantHome(),
  'GET /m/payments': (q) => {
    const day = q.date || ymd(new Date());
    const list = db.mpayments.filter((p) => ymd(new Date(p.createdAt)) === day);
    return { date: day, payments: list, total: sum(list), count: list.length };
  },
  'GET /m/payment': (q) => {
    const p = db.mpayments.find((x) => x.id === q.id);
    if (!p) throw { code: 404, error: 'Payment not found' };
    return { payment: p, settlement: db.settlements.find((s) => s.id === p.settlementId) || null };
  },
  'GET /m/settlements': () => {
    const unsettled = db.mpayments.filter((p) => !p.settlementId && p.status === 'success');
    return { settlements: db.settlements.slice(0, 30), available: sum(unsettled), availableCount: unsettled.length, bankLabel: db.merchant.bankLabel };
  },
  'POST /m/settle-now': () => {
    const unsettled = db.mpayments.filter((p) => !p.settlementId && p.status === 'success');
    if (!unsettled.length) throw { code: 400, error: 'Nothing to settle right now' };
    const s = {
      id: id('st'),
      date: ymd(new Date()),
      collection: sum(unsettled),
      deduction: 0,
      net: sum(unsettled),
      count: unsettled.length,
      settledAt: iso(new Date()),
      utr: 'HDFCN' + ref(),
      status: 'settled',
    };
    unsettled.forEach((p) => (p.settlementId = s.id));
    db.settlements.unshift(s);
    save();
    return { settlement: s };
  },
  'POST /m/simulate': (_q, b) => {
    const names = ['Rohit Patil', 'Sunita Iyer', 'Imran Khan', 'Kavita Joshi', 'Ajay Yadav', 'Meena Nair'];
    const n = pick(names);
    const p = recordMerchantPayment({
      amount: Number(b.amount) || Math.round(between(30, 450) / 5) * 5,
      payerName: n,
      payerVpa: n.split(' ')[0].toLowerCase() + between(10, 99) + '@ybl',
      app: pick(['PhonePe', 'Google Pay', 'BHIM', 'Paytm']),
    });
    save();
    return { payment: p };
  },
  'POST /m/soundbox': (_q, b) => {
    if (b.language) db.merchant.soundbox.language = b.language;
    save();
    return { soundbox: db.merchant.soundbox };
  },
  'GET /m/loan': () => ({ offer: { max: 500000, min: 25000, ratePerMonth: 1.53, tenureDays: 365, processingFee: 2.5 }, applications: db.loanApplications }),
  'POST /m/loan/apply': (_q, b) => {
    const a = { id: 'LN' + ref().slice(0, 8), amount: Number(b.amount), at: iso(new Date()), status: 'Under review by lending partner' };
    db.loanApplications.unshift(a);
    save();
    return { application: a };
  },
  'POST /m/payment-link': (_q, b) => {
    const amount = Number(b.amount);
    if (!(amount > 0)) throw { code: 400, error: 'Enter a valid amount' };
    return { link: `https://paytm.me/demo-${Math.random().toString(36).slice(2, 8)}`, amount, note: b.note || '' };
  },
};

Object.assign(routes, require('./extra')({ db: () => db, save, electricityBillers: billers }));
Object.assign(routes, require('./extra2')({ db: () => db, save }));
Object.assign(routes, require('./intel')({ db: () => db, save, call: (k, q = {}, b = {}) => routes[k](q, b) }));

// Paytm Jod: agentic commerce network (customer agents ⇄ merchant agents)
const llm = require('./jod/llm');
const jod = require('./jod/engine')({ db: () => db, save, hooks: { recordMerchantPayment }, llm });
Object.assign(routes, require('./jod/routes')(jod, llm));
const voice = require('./jod/voice');
// Paytm Saathi: voice assistant and voice navigation for both apps
Object.assign(routes, require('./voice/assistant')({ routes, db: () => db, llm }));

const server = http
  .createServer(async (req, res) => {
    if (req.method === 'OPTIONS') return json(res, 204, {});
    const url = new URL(req.url, 'http://x');
    if (url.pathname.startsWith('/jod/') && (await voice.handle(req, res, url))) return;
    const handler = routes[`${req.method} ${url.pathname}`];
    if (!handler) return json(res, 404, { error: 'Not found' });
    try {
      const body = req.method === 'POST' ? await readBody(req) : {};
      const result = await handler(Object.fromEntries(url.searchParams), body);
      json(res, 200, result);
    } catch (e) {
      json(res, e.code || 500, { error: e.error || String(e) });
    }
  })
  .listen(PORT, '0.0.0.0', () => {
    console.log(`Paytm clone demo server on http://localhost:${PORT} (synthetic data)`);
    console.log(`Jod agents: model ${llm.MODEL()} · OpenAI key ${process.env.OPENAI_API_KEY ? 'loaded' : 'MISSING'} · ElevenLabs key ${process.env.ELEVENLABS_API_KEY ? 'loaded' : 'MISSING'}`);
    jod.resume();
  });
require('./jod/realtime')(server, jod);
setInterval(() => jod.sweep(), 3000);

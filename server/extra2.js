// Routes for the 14 secondary journeys (travel, wealth, cards, RuPay linking, fingerprint,
// cashback, Postpaid activation, personal loan, digital gold, motor & health covers,
// challan & parking, UPI AutoPay, merchant onboarding & card machine). Synthetic data only.

const ref = () => String(Math.floor(1e11 + Math.random() * 9e11));
const iso = (d) => d.toISOString();
const addDays = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d;
};
const r2 = (n) => Math.round(n * 100) / 100;
const hash = (s) => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
const spark = (seed, n = 20, base = 100) => {
  let v = base;
  return Array.from({ length: n }, (_, i) => (v = r2(v * (1 + (((hash(seed + i) % 200) - 92) / 4000)))));
};

module.exports = function extra2({ db, save }) {
  const D = () => {
    const d = db();
    d.cardApps ||= [];
    d.sips ||= [];
    d.cashback ||= { balance: 186, cards: [{ id: 'sc1', state: 'new', prize: 50, from: 'your payment at Sharma Kirana Store' }, { id: 'sc2', state: 'new', prize: 0, coins: 40, from: 'your electricity bill payment' }, { id: 'sc3', state: 'revealed', prize: 25, from: 'your mobile recharge' }] };
    d.gold ||= { goldGrams: 0.75, silverGrams: 15 };
    d.loanApps ||= [];
    d.challans ||= null;
    d.parking ||= [];
    d.mandates ||= [
      { id: 'md1', name: 'Netflix', amount: 649, frequency: 'Monthly', nextDebit: iso(addDays(12)), status: 'active', bank: 'HDFC Bank ••4453', since: iso(addDays(-210)) },
      { id: 'md2', name: 'Spotify', amount: 119, frequency: 'Monthly', nextDebit: iso(addDays(5)), status: 'active', bank: 'HDFC Bank ••4453', since: iso(addDays(-400)) },
      { id: 'md3', name: 'Airtel Postpaid', amount: 599, frequency: 'Monthly', nextDebit: iso(addDays(19)), status: 'active', bank: 'Axis Bank ••7781', since: iso(addDays(-90)) },
      { id: 'md4', name: 'LIC Premium', amount: 4200, frequency: 'Quarterly', nextDebit: iso(addDays(44)), status: 'paused', bank: 'HDFC Bank ••4453', since: iso(addDays(-700)) },
    ];
    d.fingerprint ??= false;
    d.merchantKyc ||= { business: 'done', identity: 'done', address: 'pending', bankChanged: false };
    d.edcOrders ||= [];
    const pp = d.accounts.find((a) => a.kind === 'postpaid');
    if (pp && pp.active === undefined) pp.active = true;
    return d;
  };

  /** Debit a linked account, record a customer transaction, award gold coins. */
  const debit = ({ accountId, amount, party, category, method, note }) => {
    const d = D();
    const acc = d.accounts.find((a) => a.id === accountId) || d.accounts.find((a) => a.primary);
    if (!(amount > 0)) throw { code: 400, error: 'Enter a valid amount' };
    if (acc.balance < amount) throw { code: 400, error: `Insufficient balance in ${acc.bank}` };
    acc.balance = r2(acc.balance - amount);
    const txn = { id: 't_' + ref().slice(0, 10), direction: 'debit', amount: r2(amount), party, note, category, accountId: acc.id, status: 'success', createdAt: iso(new Date()), upiRef: ref(), method };
    d.txns.unshift(txn);
    const coins = Math.max(1, Math.round(amount / 25));
    d.user.goldCoins += coins;
    return { txn, coins };
  };

  // ── travel ────────────────────────────────────────────────────────────────
  const TRAINS = [
    ['12951', 'Mumbai Rajdhani', '17:00', '08:32', '15h 32m', { '3A': 2945, '2A': 4110, '1A': 5120 }],
    ['12953', 'August Kranti Rajdhani', '17:40', '10:50', '17h 10m', { '3A': 2810, '2A': 3925, '1A': 4990 }],
    ['22209', 'Mumbai Duronto', '23:00', '15:55', '16h 55m', { SL: 815, '3A': 2210, '2A': 3150 }],
    ['12137', 'Punjab Mail', '19:35', '06:10', '34h 35m', { SL: 720, '3A': 1930, '2A': 2760 }],
  ];
  const FLIGHTS = [
    ['IndiGo', '6E 2134', '06:10', '08:25', '2h 15m', 'Non-stop', 5642],
    ['Air India', 'AI 805', '07:00', '09:15', '2h 15m', 'Non-stop', 6110],
    ['Akasa Air', 'QP 1131', '09:40', '11:55', '2h 15m', 'Non-stop', 5390],
    ['IndiGo', '6E 5321', '13:05', '17:40', '4h 35m', '1 stop · JAI', 4875],
    ['Air India Express', 'IX 1146', '20:30', '22:45', '2h 15m', 'Non-stop', 5210],
  ];
  const BUSES = [
    ['RSRTC Volvo', 'AC Seater (2+2)', '06:00', '11:30', 'Sindhi Camp', 650],
    ['Shrinath Travels', 'AC Sleeper (2+1)', '22:30', '05:00', 'Kashmere Gate', 1150],
    ['Zingbus', 'AC Seater/Sleeper', '23:15', '05:45', 'Majnu ka Tila', 899],
  ];
  const HOTELS = [
    ['The Park Goa', 'Calangute', 4.4, 5999],
    ['Novotel Goa Candolim', 'Candolim', 4.5, 8450],
    ['Taj Holiday Village', 'Sinquerim', 4.7, 14200],
    ['Hard Rock Hotel Goa', 'Calangute', 4.2, 6750],
  ];

  return {
    'GET /c/travel/search': (q) => {
      const mode = q.mode;
      if (mode === 'train') return { results: TRAINS.map(([no, name, dep, arr, dur, fares]) => ({ id: no, title: `${no} ${name}`, dep, arr, dur, fares })) };
      if (mode === 'flight') return { results: FLIGHTS.map(([air, no, dep, arr, dur, stops, fare]) => ({ id: no, title: air, sub: no, dep, arr, dur, stops, fare })) };
      if (mode === 'bus') return { results: BUSES.map(([op, type, dep, arr, board, fare], i) => ({ id: 'b' + i, title: op, sub: type, dep, arr, board, fare, booked: [3, 6, 7, 12, 15, 18, 22].map((x) => (x + i * 2) % 32) })) };
      return { results: HOTELS.map(([name, area, rating, price], i) => ({ id: 'h' + i, title: name, sub: area, rating, fare: price })) };
    },
    'POST /c/travel/book': (_q, b) => {
      const { txn, coins } = debit({ accountId: b.accountId, amount: Number(b.amount), party: { id: 'travel_' + b.mode, name: b.title, kind: 'merchant' }, category: 'Travel', method: 'scan', note: b.note });
      save();
      return { txn, coins, pnr: (b.mode === 'flight' ? '' : 'PNR ') + ref().slice(0, b.mode === 'flight' ? 6 : 10).toUpperCase() };
    },

    // ── wealth ──────────────────────────────────────────────────────────────
    'GET /c/wealth': () => {
      const stocks = [
        ['RELIANCE', 'Reliance Industries', 2945.1],
        ['TCS', 'Tata Consultancy Services', 4126.0],
        ['HDFCBANK', 'HDFC Bank', 1687.3],
        ['INFY', 'Infosys', 1902.45],
        ['ITC', 'ITC', 468.9],
        ['TATAMOTORS', 'Tata Motors', 1012.6],
        ['SBIN', 'State Bank of India', 842.15],
      ].map(([sym, name, px], i) => {
        const s = spark(sym, 24, px);
        const chg = r2(((s[s.length - 1] - s[0]) / s[0]) * 100);
        return { sym, name, price: s[s.length - 1], chg, spark: s, hot: i % 2 === 0, watch: i < 4 };
      });
      const funds = [
        ['Equity Funds', 'High growth potential', 'Paytm Growth Fund (Equity - Moderately High)', 18.4],
        ['Hybrid Funds', 'Balanced risk & returns', 'Balanced Advantage Fund', 12.1],
        ['Debt Funds', 'More stability', 'Short Duration Debt Fund', 7.3],
      ].map(([cat, sub, top, ret]) => ({ cat, sub, top, ret3y: ret }));
      return { stocks, funds, sips: D().sips };
    },
    'POST /c/wealth/sip': (_q, b) => {
      const d = D();
      const sip = { id: 'SIP' + ref().slice(0, 7), fund: b.fund, perDay: Number(b.perDay), startsAt: iso(addDays(1)), status: 'Active' };
      d.sips.unshift(sip);
      d.mandates.unshift({ id: 'md_' + sip.id, name: `SIP · ${b.fund}`, amount: Number(b.perDay), frequency: 'Daily', nextDebit: iso(addDays(1)), status: 'active', bank: 'HDFC Bank ••4453', since: iso(new Date()) });
      save();
      return { sip };
    },

    // ── credit cards ────────────────────────────────────────────────────────
    'GET /c/cards': () => ({
      cards: [
        { id: 'paytm-sbi', name: 'Paytm SBI Card', issuer: 'SBI Card', fee: 0, feeLabel: '₹0 (1st year)', rewards: '10X reward points on Paytm', welcome: '₹500 cashback', tags: ['Rewards'], perks: ['10X reward points on Paytm', 'No annual fee for 1st year', 'Airport lounge access'] },
        { id: 'hdfc-money', name: 'HDFC MoneyBack+', issuer: 'HDFC Bank', fee: 500, feeLabel: '₹500', rewards: '5X CashPoints on partners', welcome: '₹250 voucher', tags: ['Rewards'], perks: ['5X CashPoints on partner brands', 'Fuel surcharge waiver', 'Fee waived on ₹50,000 spend'] },
        { id: 'axis-travel', name: 'Axis Travel One', issuer: 'Axis Bank', fee: 999, feeLabel: '₹999', rewards: '5 EDGE Miles per ₹100', welcome: '2,500 EDGE Miles', tags: ['Travel'], perks: ['5 EDGE Miles per ₹100 on travel', '4 domestic lounge visits a year', 'Zero forex markup on travel portal'] },
        { id: 'icici-rupay', name: 'ICICI Coral RuPay', issuer: 'ICICI Bank', fee: 500, feeLabel: '₹500', rewards: '2 points per ₹100', welcome: 'Movie offers', tags: ['Rewards', 'UPI'], perks: ['Works on UPI with any QR', '2 reward points per ₹100', 'Buy one get one on movies'] },
      ],
      applications: D().cardApps,
    }),
    'POST /c/cards/apply': (_q, b) => {
      const d = D();
      const a = { id: 'CA' + ref().slice(0, 8), cardId: b.cardId, name: b.name, at: iso(new Date()), steps: [{ label: 'Application Submitted', state: 'done' }, { label: 'Verification & Review', state: 'progress' }, { label: 'Card Approval', state: 'pending' }, { label: 'Card Dispatch', state: 'pending' }] };
      d.cardApps.unshift(a);
      save();
      return { application: a };
    },

    // ── RuPay credit card on UPI ────────────────────────────────────────────
    'GET /c/rupay/cards': (q) => ({
      cards: [
        { id: 'rp1', bank: q.bank, name: `${q.bank} RuPay Credit Card`, last4: String(4331 + (hash(q.bank) % 900)).slice(-4), limit: 150000 },
        { id: 'rp2', bank: q.bank, name: `${q.bank} Platinum RuPay Credit Card`, last4: String(9876 - (hash(q.bank) % 900)).slice(-4), limit: 85000 },
      ],
    }),
    'POST /c/rupay/link': (_q, b) => {
      const d = D();
      const id = 'acc_rupay_' + b.last4;
      if (!d.accounts.find((a) => a.id === id))
        d.accounts.push({ id, kind: 'credit', bank: b.name, label: `Credit card ••${b.last4}`, short: 'RuPay CC', balance: b.limit, limit: b.limit });
      save();
      return { ok: true, accountId: id };
    },

    // ── fingerprint ─────────────────────────────────────────────────────────
    'GET /c/fingerprint': () => ({ enabled: D().fingerprint }),
    'POST /c/fingerprint': (_q, b) => {
      D().fingerprint = !!b.enabled;
      save();
      return { enabled: D().fingerprint };
    },

    // ── cashback & rewards ──────────────────────────────────────────────────
    'GET /c/cashback': () => ({
      ...D().cashback,
      offers: [
        { id: 'o1', tag: 'Shopping', title: 'Flat ₹50 Cashback on Mobile Recharge', sub: 'Min recharge ₹299', code: 'RECH50' },
        { id: 'o2', tag: 'Travel', title: 'Up to ₹500 Cashback on Flight Bookings', sub: 'Valid till 30 Jun', code: 'FLYPAYTM' },
        { id: 'o3', tag: 'Food', title: '20% off up to ₹100 at partner restaurants', sub: 'Pay with Paytm UPI', code: 'EAT20' },
        { id: 'o4', tag: 'Shopping', title: '₹25 Cashback on electricity bill', sub: 'First bill of the month', code: 'POWER25' },
      ],
      goldCoins: D().user.goldCoins,
    }),
    'POST /c/cashback/scratch': (_q, b) => {
      const d = D();
      const c = d.cashback.cards.find((x) => x.id === b.id);
      if (!c) throw { code: 404, error: 'Card not found' };
      if (c.state === 'new') {
        c.state = 'revealed';
        if (c.prize) d.cashback.balance += c.prize;
        if (c.coins) d.user.goldCoins += c.coins;
      }
      save();
      return { card: c, balance: d.cashback.balance };
    },

    // ── Postpaid activation ─────────────────────────────────────────────────
    'GET /c/postpaid/status': () => {
      const pp = D().accounts.find((a) => a.kind === 'postpaid');
      return { active: !!pp?.active, activating: !!pp?.activating, limit: pp?.limit || 60000, available: pp?.balance || 0 };
    },
    'POST /c/postpaid/activate': () => {
      const d = D();
      const pp = d.accounts.find((a) => a.kind === 'postpaid');
      pp.activating = true;
      setTimeout(() => {
        pp.active = true;
        pp.activating = false;
        pp.balance = pp.limit;
        save();
      }, 6000);
      save();
      return { activating: true };
    },
    'POST /c/postpaid/deactivate': () => {
      const pp = D().accounts.find((a) => a.kind === 'postpaid');
      pp.active = false;
      save();
      return { ok: true };
    },

    // ── personal loan application ───────────────────────────────────────────
    'POST /c/loan/apply': (_q, b) => {
      const d = D();
      const a = { id: 'PL' + ref().slice(0, 8), amount: Number(b.amount), months: Number(b.months), emi: Number(b.emi), status: 'Submitted · under review by the lending partner', at: iso(new Date()) };
      d.loanApps.unshift(a);
      save();
      return { application: a };
    },
    'GET /c/loan/apps': () => ({ applications: D().loanApps }),

    // ── digital gold & silver ───────────────────────────────────────────────
    'GET /c/gold-locker': () => ({ goldPrice: 7230, silverPrice: 92.1, ...D().gold, coins: D().user.goldCoins }),
    'POST /c/gold-locker/buy': (_q, b) => {
      const d = D();
      const metal = b.metal === 'silver' ? 'silver' : 'gold';
      const price = metal === 'gold' ? 7230 : 92.1;
      const amount = Number(b.amount);
      const grams = r2((amount / 1.03 / price) * 1000) / 1000;
      const { txn, coins } = debit({ accountId: b.accountId, amount, party: { id: 'paytm_gold', name: metal === 'gold' ? 'Paytm Gold' : 'Paytm Silver', kind: 'merchant' }, category: 'Investments', method: 'scan', note: `${grams} g ${metal} (incl. 3% GST)` });
      d.gold[metal === 'gold' ? 'goldGrams' : 'silverGrams'] = r2((d.gold[metal === 'gold' ? 'goldGrams' : 'silverGrams'] + grams) * 10000) / 10000;
      save();
      return { txn, coins, grams };
    },
    'POST /c/gold-locker/sell': (_q, b) => {
      const d = D();
      const grams = Number(b.grams);
      if (!(grams > 0) || grams > d.gold.goldGrams) throw { code: 400, error: 'Not enough gold to sell' };
      d.gold.goldGrams = r2((d.gold.goldGrams - grams) * 10000) / 10000;
      const amount = r2(grams * 7110);
      const acc = d.accounts.find((a) => a.primary);
      acc.balance = r2(acc.balance + amount);
      d.txns.unshift({ id: 't_' + ref().slice(0, 10), direction: 'credit', amount, party: { id: 'paytm_gold', name: 'Paytm Gold', kind: 'merchant' }, note: `Sold ${grams} g gold`, category: 'Investments', accountId: acc.id, status: 'success', createdAt: iso(new Date()), upiRef: ref(), method: 'scan' });
      save();
      return { amount };
    },
    'POST /c/gold-locker/convert': () => {
      const d = D();
      const coins = d.user.goldCoins;
      if (coins < 1500) throw { code: 400, error: 'Min. 1500 Gold Coins required to convert' };
      const grams = r2((coins / 100 / 7230) * 10000) / 10000;
      d.user.goldCoins = 0;
      d.gold.goldGrams = r2((d.gold.goldGrams + grams) * 10000) / 10000;
      save();
      return { grams, coins };
    },

    // ── motor & other insurance quotes ──────────────────────────────────────
    'GET /c/motor/quotes': (q) => {
      const base = { car: 7499, bike: 1899, taxi: 11200, accident: 749 }[q.type] || 7499;
      return {
        vehicle: q.type === 'accident' ? null : { number: (q.number || '').toUpperCase(), model: q.type === 'bike' ? 'Honda Activa 6G' : q.type === 'taxi' ? 'Maruti Dzire Tour S' : 'Hyundai Creta SX', year: 2022, idv: q.type === 'bike' ? 58000 : 845000 },
        quotes: [
          { id: 'q1', insurer: 'ICICI Lombard', plan: q.type === 'accident' ? 'Personal Protect' : 'Comprehensive Plan', price: base, cover: ['Own damage cover', 'Third-party liability', 'Engine protection', '24x7 claim support'] },
          { id: 'q2', insurer: 'Bajaj Allianz', plan: q.type === 'accident' ? 'Accident Shield' : 'Comprehensive Plan', price: Math.round(base * 1.05), cover: ['Own damage cover', 'Third-party liability', 'Roadside assistance', 'Zero depreciation add-on available'] },
          { id: 'q3', insurer: 'HDFC ERGO', plan: q.type === 'accident' ? 'Personal Accident Cover' : 'Comprehensive Plan', price: Math.round(base * 1.09), cover: ['Own damage cover', 'Third-party liability', 'Consumables cover', 'Cashless garages'] },
        ],
      };
    },
    'POST /c/insurance/purchase': (_q, b) => {
      const d = D();
      const { txn, coins } = debit({ accountId: b.accountId, amount: Number(b.amount), party: { id: 'ins_' + b.insurer, name: b.insurer, kind: 'insurer' }, category: 'Insurance', method: 'insurance', note: b.note });
      d.policies ||= [];
      const policy = { id: 'POL' + ref().slice(0, 9), planId: b.planId || b.note, insurer: b.insurer, startsAt: iso(new Date()), members: b.members || [] };
      d.policies.push(policy);
      save();
      return { txn, coins, policy };
    },

    // ── challan & parking ───────────────────────────────────────────────────
    'GET /c/challans': (q) => {
      const n = (q.number || '').toUpperCase();
      return {
        number: n,
        challans: [
          { id: 'CH' + (hash(n) % 900000 + 100000), offence: 'Overspeeding', date: iso(addDays(-17)), place: 'Ring Road, near AIIMS', amount: 1000 },
          { id: 'CH' + (hash(n + 'x') % 900000 + 100000), offence: 'Signal violation', date: iso(addDays(-31)), place: 'ITO crossing', amount: 500 },
        ],
      };
    },
    'POST /c/challans/pay': (_q, b) => {
      const { txn, coins } = debit({ accountId: b.accountId, amount: Number(b.amount), party: { id: 'challan', name: 'Delhi Traffic Police', kind: 'biller' }, category: 'Bill Payments', method: 'bill', note: `Challan ${b.ids.join(', ')} · ${b.number}` });
      save();
      return { txn, coins };
    },
    'POST /c/parking/book': (_q, b) => {
      const d = D();
      const { txn, coins } = debit({ accountId: b.accountId, amount: Number(b.amount), party: { id: 'parking', name: b.location, kind: 'merchant' }, category: 'Travel', method: 'scan', note: `Parking · ${b.hours} h · ${b.vehicle}` });
      d.parking.unshift({ id: 'PK' + ref().slice(0, 6), location: b.location, hours: b.hours, at: iso(new Date()) });
      save();
      return { txn, coins };
    },

    // ── UPI AutoPay mandates ────────────────────────────────────────────────
    'GET /c/mandates': () => ({ mandates: D().mandates }),
    'POST /c/mandates/update': (_q, b) => {
      const d = D();
      const m = d.mandates.find((x) => x.id === b.id);
      if (!m) throw { code: 404, error: 'Mandate not found' };
      m.status = b.action === 'pause' ? 'paused' : b.action === 'resume' ? 'active' : 'cancelled';
      save();
      return { mandate: m };
    },

    // ── merchant onboarding, KYC, settlement bank, card machine ─────────────
    'GET /m/kyc': () => ({ kyc: D().merchantKyc, bankLabel: db().merchant.bankLabel }),
    'POST /m/kyc': (_q, b) => {
      const d = D();
      if (b.step) d.merchantKyc[b.step] = 'done';
      if (b.bank) {
        d.merchant.bankLabel = b.bank;
        d.merchantKyc.bankChanged = true;
      }
      save();
      return { kyc: d.merchantKyc, bankLabel: d.merchant.bankLabel };
    },
    'POST /m/edc/order': (_q, b) => {
      const d = D();
      const o = { id: 'EDC' + ref().slice(0, 7), plan: b.plan, at: iso(new Date()), eta: iso(addDays(3)), status: 'Order placed · installation in 3 days' };
      d.edcOrders.unshift(o);
      save();
      return { order: o };
    },
    'GET /m/edc/orders': () => ({ orders: D().edcOrders }),
  };
};

// Additional demo routes: bill categories (BBPS-style), UPI Lite, help tickets, referrals,
// credit score, statements, merchant staff / notifications / standee orders.
// Synthetic data only.

const ref = () => String(Math.floor(1e11 + Math.random() * 9e11));
const iso = (d) => d.toISOString();
const hash = (s) => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
const addDays = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d;
};

// biller lists per category; electricity billers live in index.js
const BILLERS = {
  dth: ['Tata Play', 'Airtel Digital TV', 'Dish TV', 'Sun Direct', 'd2h'],
  fastag: ['ICICI Bank FASTag', 'HDFC Bank FASTag', 'SBI FASTag', 'Axis Bank FASTag', 'Kotak Mahindra Bank FASTag', 'IDFC FIRST Bank FASTag'],
  broadband: ['ACT Fibernet', 'Airtel Xstream Fiber', 'JioFiber', 'Hathway Broadband', 'Excitel'],
  'gas-cylinder': ['Bharat Gas', 'HP Gas', 'Indane Gas'],
  'piped-gas': ['Mahanagar Gas Limited', 'Indraprastha Gas Limited', 'Gujarat Gas', 'Adani Total Gas'],
  water: ['Delhi Jal Board', 'Municipal Corporation of Greater Mumbai - Water', 'Bangalore Water Supply and Sewerage Board', 'Pune Municipal Corporation - Water'],
  'credit-card': ['HDFC Bank Credit Card', 'SBI Card', 'ICICI Bank Credit Card', 'Axis Bank Credit Card', 'Kotak Mahindra Bank Credit Card'],
  'loan-emi': ['Bajaj Finance', 'HDFC Bank Loans', 'Tata Capital', 'Home Credit India', 'L&T Finance'],
  'municipal-tax': ['MCGM Property Tax', 'BBMP Property Tax', 'Pune Municipal Corporation Property Tax', 'Greater Hyderabad Municipal Corporation'],
  education: ['Delhi Public School, R.K. Puram', 'Ryan International School', 'Kendriya Vidyalaya No. 1', 'Podar International School'],
  'cable-tv': ['Hathway Digital Cable', 'DEN Networks', 'GTPL Hathway', 'Siti Networks'],
  landline: ['BSNL Landline', 'Airtel Landline', 'MTNL Mumbai'],
  metro: ['Mumbai Metro One', 'Delhi Metro Smart Card', 'Namma Metro (Bengaluru)', 'Hyderabad Metro Rail'],
  'insurance-premium': ['LIC of India', 'HDFC Life Insurance', 'ICICI Prudential Life', 'SBI Life Insurance', 'Max Life Insurance'],
  apartment: ['Sea Breeze CHS, Andheri West', 'Green Valley Residency', 'Palm Grove Apartments', 'Lodha Splendora Phase 2'],
};

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function billersFor(category, electricity) {
  if (category === 'electricity') return electricity.map((b) => ({ ...b, category }));
  return (BILLERS[category] || []).map((name) => ({ id: `${category}__${slug(name)}`, name, state: '', short: name.split(/[ ,(]/)[0], category }));
}

function fetchBill(category, biller, number, user) {
  const h = hash(number + biller.id);
  const due = addDays(3 + (h % 9));
  const base = { billerId: biller.id, billerName: biller.short || biller.name, serviceNumber: number, consumerName: user.name.toUpperCase(), dueDate: iso(due), billDate: iso(addDays(-9)) };
  switch (category) {
    case 'dth':
      return { ...base, amount: 0, mode: 'recharge', info: [['Current balance', `₹${(h % 180) + 20}`], ['Monthly pack', `₹${349 + (h % 4) * 50}`], ['Next recharge due', due.toDateString().slice(4)]], suggested: [349, 499, 699, 1099] };
    case 'fastag': {
      const plate = number.toUpperCase();
      return { ...base, serviceNumber: plate, amount: 0, mode: 'recharge', info: [['Vehicle', `${plate} · Car/Jeep/Van`], ['Tag holder', user.name], ['FASTag balance', `₹${(h % 400) + 35}`]], suggested: [200, 500, 1000, 2000] };
    }
    case 'metro':
      return { ...base, amount: 0, mode: 'recharge', info: [['Card balance', `₹${(h % 120) + 15}`]], suggested: [100, 200, 500] };
    case 'credit-card': {
      const total = 4000 + (h % 26000);
      return { ...base, serviceNumber: `XXXX XXXX XXXX ${number}`, amount: total, mode: 'editable', info: [['Total due', `₹${total.toLocaleString('en-IN')}`], ['Minimum due', `₹${Math.round(total * 0.05).toLocaleString('en-IN')}`]], suggested: [Math.round(total * 0.05), total] };
    }
    case 'gas-cylinder':
      return { ...base, amount: 853, mode: 'fixed', info: [['Cylinder', '14.2 kg domestic'], ['Distributor', 'Shree Gas Agency'], ['Delivery', 'Within 2 days of booking']] };
    case 'loan-emi': {
      const emi = 2500 + (h % 18000);
      return { ...base, amount: emi, mode: 'fixed', info: [['EMI amount', `₹${emi.toLocaleString('en-IN')}`], ['EMI due on', due.toDateString().slice(4)]] };
    }
    case 'insurance-premium': {
      const p = 6000 + (h % 30000);
      return { ...base, amount: p, mode: 'fixed', info: [['Policy holder', user.name], ['Premium due', `₹${p.toLocaleString('en-IN')}`], ['Mode', 'Annual']] };
    }
    case 'municipal-tax': {
      const t = 3000 + (h % 22000);
      return { ...base, amount: t, mode: 'fixed', info: [['Assessment year', '2026-27'], ['Property tax', `₹${t.toLocaleString('en-IN')}`]] };
    }
    case 'education': {
      const f = 15000 + (h % 40000);
      return { ...base, amount: f, mode: 'fixed', info: [['Student', 'AARAV MOMAYA · Class 5-B'], ['Term', 'Term 3 fees']] };
    }
    case 'apartment': {
      const m = 2500 + (h % 6000);
      return { ...base, amount: m, mode: 'fixed', info: [['Flat', number.toUpperCase()], ['Maintenance for', new Date().toLocaleString('en-IN', { month: 'long', year: 'numeric' })]] };
    }
    default: {
      const amt = 350 + (h % 2400);
      return { ...base, amount: amt, mode: 'fixed', info: [] };
    }
  }
}

module.exports = function extraRoutes({ db, save, electricityBillers }) {
  const D = () => {
    const d = db();
    d.tickets ||= [];
    d.mtickets ||= [];
    d.staff ||= [{ id: 'st1', name: 'Suresh (helper)', phone: '+91 98200 11450', role: 'Can view payments', addedAt: iso(addDays(-40)) }];
    d.orders ||= [];
    d.liteTxns ||= [];
    return d;
  };

  return {
    // ── bills ────────────────────────────────────────────────────────────────
    'GET /c/bills/billers': (q) => {
      const list = billersFor(q.category, electricityBillers);
      const states = [...new Set(list.map((b) => b.state).filter(Boolean))];
      return { billers: q.state ? list.filter((b) => b.state === q.state) : list, states };
    },
    'POST /c/bills/fetch2': (_q, b) => {
      const list = billersFor(b.category, electricityBillers);
      const biller = list.find((x) => x.id === b.billerId);
      if (!biller) throw { code: 404, error: 'Biller not found' };
      const num = String(b.number || '').trim();
      if (num.length < 4) throw { code: 400, error: 'Please enter a valid number' };
      return { bill: fetchBill(b.category, biller, num, D().user) };
    },

    // ── UPI Lite ─────────────────────────────────────────────────────────────
    'GET /c/lite': () => ({ balance: D().user.upiLite, limit: 5000, perPayment: 1000, txns: D().txns.filter((t) => t.accountId === 'lite').slice(0, 20), topups: D().liteTxns }),
    'POST /c/lite/add': (_q, b) => {
      const d = D();
      const amount = Number(b.amount);
      const acc = d.accounts.find((a) => a.id === b.accountId) || d.accounts.find((a) => a.primary);
      if (!(amount > 0)) throw { code: 400, error: 'Enter a valid amount' };
      if (d.user.upiLite + amount > 5000) throw { code: 400, error: 'UPI Lite balance cannot exceed ₹5,000' };
      if (acc.balance < amount) throw { code: 400, error: `Insufficient balance in ${acc.bank}` };
      acc.balance = Math.round((acc.balance - amount) * 100) / 100;
      d.user.upiLite = Math.round((d.user.upiLite + amount) * 100) / 100;
      d.liteTxns.unshift({ id: 'lt' + ref().slice(0, 6), amount, from: `${acc.bank} ${acc.label.replace(/^.*(••\d+)$/, '$1')}`, at: iso(new Date()) });
      save();
      return { balance: d.user.upiLite };
    },

    // ── help tickets (customer) ──────────────────────────────────────────────
    'GET /c/tickets': () => ({ tickets: D().tickets }),
    'POST /c/tickets': (_q, b) => {
      const d = D();
      const t = { id: 'TKT' + ref().slice(0, 8), txnId: b.txnId || null, issue: b.issue, detail: b.detail || '', status: 'Open', createdAt: iso(new Date()), expectedBy: iso(addDays(b.days || 2)) };
      d.tickets.unshift(t);
      save();
      return { ticket: t };
    },

    // ── statement (CSV text) ─────────────────────────────────────────────────
    'GET /c/statement': (q) => {
      const days = Number(q.days || 30);
      const since = addDays(-days);
      const rows = D().txns.filter((t) => new Date(t.createdAt) >= since);
      const csv = ['Date,Name,Category,Type,Amount,UPI Ref'].concat(rows.map((t) => [t.createdAt.slice(0, 10), `"${t.party.name}"`, t.category, t.direction, t.amount, t.upiRef].join(','))).join('\n');
      return { count: rows.length, csv };
    },

    // ── referral & credit score ──────────────────────────────────────────────
    'GET /c/referral': () => ({ code: 'VANSH200', earned: 400, invited: [{ name: 'Rahul Verma', status: 'Earned ₹200' }, { name: 'Sonal Rajaram', status: 'Earned ₹200' }, { name: 'Dev Narayan', status: 'Yet to make first payment' }] }),
    'GET /c/credit-score': () => ({
      score: 762,
      bureau: 'Powered by CIBIL',
      updatedAt: iso(addDays(-6)),
      factors: [
        { name: 'Payment history', value: '100% on time', impact: 'High', good: true },
        { name: 'Credit utilisation', value: '29%', impact: 'High', good: true },
        { name: 'Age of credit', value: '4 yrs 2 mos', impact: 'Medium', good: true },
        { name: 'Total accounts', value: '4', impact: 'Low', good: true },
        { name: 'Hard enquiries', value: '3 in 12 months', impact: 'Low', good: false },
      ],
    }),

    // ── merchant: notifications, staff, tickets, orders, statement, search ──
    'GET /m/notifications': () => {
      const d = D();
      const items = d.settlements.slice(0, 6).filter((s) => s.status === 'settled').map((s) => ({ id: 'n_' + s.id, title: `₹${s.net.toLocaleString('en-IN')} settled to your bank`, body: `${s.count} payments from ${s.date} · UTR ${s.utr}`, at: s.settledAt }));
      items.unshift({ id: 'n_loan', title: 'Your pre-qualified loan offer has increased', body: 'You can now get up to ₹5,00,000. Offer from a partner lender.', at: iso(addDays(-1)) });
      return { notifications: items.sort((a, b) => b.at.localeCompare(a.at)) };
    },
    'GET /m/staff': () => ({ staff: D().staff }),
    'POST /m/staff': (_q, b) => {
      const d = D();
      if (!b.name || !/^\d{10}$/.test(String(b.phone || ''))) throw { code: 400, error: 'Enter a name and a 10 digit mobile number' };
      const s = { id: 'st' + ref().slice(0, 5), name: b.name, phone: `+91 ${String(b.phone).slice(0, 5)} ${String(b.phone).slice(5)}`, role: b.role || 'Can view payments', addedAt: iso(new Date()) };
      d.staff.push(s);
      save();
      return { staff: s };
    },
    'POST /m/staff/remove': (_q, b) => {
      const d = D();
      d.staff = d.staff.filter((s) => s.id !== b.id);
      save();
      return { ok: true };
    },
    'GET /m/tickets': () => ({ tickets: D().mtickets }),
    'POST /m/tickets': (_q, b) => {
      const d = D();
      const t = { id: 'MTKT' + ref().slice(0, 7), issue: b.issue, detail: b.detail || '', status: 'Open', createdAt: iso(new Date()), expectedBy: iso(addDays(b.days || 2)) };
      d.mtickets.unshift(t);
      save();
      return { ticket: t };
    },
    'POST /m/orders': (_q, b) => {
      const d = D();
      const o = { id: 'ORD' + ref().slice(0, 7), item: b.item || 'QR standee', qty: Number(b.qty) || 1, address: b.address || '', status: 'Order placed', eta: iso(addDays(4)), at: iso(new Date()) };
      d.orders.unshift(o);
      save();
      return { order: o };
    },
    'GET /m/orders': () => ({ orders: D().orders }),
    'GET /m/statement': (q) => {
      const days = Number(q.days || 7);
      const since = addDays(-days);
      const rows = D().mpayments.filter((p) => new Date(p.createdAt) >= since);
      const csv = ['Date,Time,Payer,UPI ID,App,Amount,UPI Ref,Settled'].concat(rows.map((p) => [p.createdAt.slice(0, 10), p.createdAt.slice(11, 16), `"${p.payerName}"`, p.payerVpa, p.app, p.amount, p.upiRef, p.settlementId ? 'Yes' : 'No'].join(','))).join('\n');
      return { count: rows.length, total: rows.reduce((s, p) => s + p.amount, 0), csv };
    },
    'GET /m/search': (q) => {
      const s = String(q.q || '').toLowerCase().trim();
      if (!s) return { payments: [] };
      return { payments: D().mpayments.filter((p) => p.payerName.toLowerCase().includes(s) || p.payerVpa.includes(s) || String(p.amount) === s || p.upiRef.includes(s)).slice(0, 40) };
    },
  };
};

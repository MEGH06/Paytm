// Voice assistant and voice navigation for both apps ("Paytm Saathi").
// One model turn per utterance: read-only data tools over the app's own state, then a single
// `respond` call that says something and may open a screen. The screen registry is validated
// here, so the model can only open real screens with valid values. Nothing here moves money:
// a payment screen opens with the amount filled in and the user still confirms with a UPI PIN.
const { tool } = require('../jod/llm');

const LANGS = { en: 'English', hi: 'Hindi', bn: 'Bengali', mr: 'Marathi', ta: 'Tamil', te: 'Telugu', gu: 'Gujarati', kn: 'Kannada', ml: 'Malayalam', pa: 'Punjabi', or: 'Odia', ur: 'Urdu', as: 'Assamese' };
const ISO3 = { eng: 'en', hin: 'hi', ben: 'bn', mar: 'mr', tam: 'ta', tel: 'te', guj: 'gu', kan: 'kn', mal: 'ml', pan: 'pa', ori: 'or', ory: 'or', urd: 'ur', asm: 'as' };
// Script each language must be written in (checked on every reply).
const SCRIPT = { hi: /[ऀ-ॿ]/, mr: /[ऀ-ॿ]/, bn: /[ঀ-৿]/, as: /[ঀ-৿]/, pa: /[਀-੿]/, gu: /[઀-૿]/, or: /[଀-୿]/, ta: /[஀-௿]/, te: /[ఀ-౿]/, kn: /[ಀ-೿]/, ml: /[ഀ-ൿ]/, ur: /[؀-ۿ]/ };
/** Language of typed text: script first, then common Hindi words written in Latin letters. */
function detectLang(text) {
  for (const [l, re] of Object.entries(SCRIPT)) if (l !== 'mr' && l !== 'as' && re.test(text)) return l;
  if (/\b(hai|hain|karna|karo|mujhe|mera|meri|kya|kaisa|kitna|ko|se|paise|bhejna|bhejo|aaj|kal|chahiye|dikhao|kholo|batao|wala|bijli|dukaan|dhandha)\b/i.test(text)) return 'hi';
  return /[a-z]/i.test(text) ? 'en' : null;
}
const BILLS = ['electricity', 'dth', 'fastag', 'broadband', 'gas-cylinder', 'piped-gas', 'water', 'credit-card', 'loan-emi', 'municipal-tax', 'education', 'cable-tv', 'landline', 'metro', 'insurance-premium', 'apartment'];

module.exports = function voiceAssistant({ routes, db, llm }) {
  const call = (k, q = {}, b = {}) => routes[k](q, b);
  const D = () => db();
  const rupees = (n) => Math.round(n).toLocaleString('en-IN');

  // ─── screens each app can open ─────────────────────────────────────────────
  const party = (id) => [...D().people, ...D().merchants].find((p) => p.id === id);
  const CUSTOMER_SCREENS = {
    home: { d: 'Home', to: () => ({ pathname: '/' }) },
    pay_contact: {
      d: 'Pay a saved contact or a known shop. params: contact_id (from get_contacts), amount (rupees, optional), note (optional). Opens the amount screen pre-filled; the user confirms with UPI PIN.',
      to: (p) => {
        const c = party(p.contact_id);
        if (!c) throw new Error('Unknown contact_id; call get_contacts');
        const amount = p.amount ? Number(p.amount) : null;
        if (amount !== null && !(amount > 0 && amount <= 100000)) throw new Error('Amount must be between ₹1 and ₹1,00,000');
        return { pathname: '/amount', params: { to: JSON.stringify(c), ...(amount ? { amount: String(amount) } : {}), ...(p.note ? { note: String(p.note).slice(0, 40) } : {}), method: c.kind === 'merchant' ? 'scan' : 'contact' } };
      },
    },
    chat_with_contact: { d: 'Open the payment chat history with a contact. params: contact_id', to: (p) => (party(p.contact_id) ? { pathname: '/thread/[id]', params: { id: p.contact_id } } : (() => { throw new Error('Unknown contact_id'); })()) },
    pay_anyone: { d: 'Pay Anyone contact picker, optionally searching. params: query (optional). Use when the person is not in contacts.', to: (p) => ({ pathname: '/pay-anyone', params: p.query ? { q: String(p.query) } : {} }) },
    scan_qr: { d: 'Scan any QR code to pay', to: () => ({ pathname: '/scan' }) },
    bank_transfer: { d: 'Send money to a bank account with account number and IFSC', to: () => ({ pathname: '/bank-transfer' }) },
    balance_history: { d: 'Balance and payment history, bank accounts', to: () => ({ pathname: '/balance' }) },
    mobile_recharge: { d: 'Mobile recharge screen with plans. params: number (10 digits, optional; default is the user’s own number)', to: (p) => ({ pathname: '/recharge', params: p.number ? { number: String(p.number).replace(/\D/g, '').slice(-10) } : {} }) },
    recharge_plan: {
      d: 'Go straight to paying a specific recharge plan. params: plan_price (rupees, must match get_recharge_plans), number (optional)',
      to: (p) => {
        const plans = call('GET /c/recharge/plans');
        const plan = plans.plans.find((x) => x.price === Number(p.plan_price));
        if (!plan) throw new Error(`No ₹${p.plan_price} plan; call get_recharge_plans`);
        const number = (p.number ? String(p.number) : D().user.phone).replace(/\D/g, '').slice(-10);
        return { pathname: '/amount', params: { to: JSON.stringify({ id: 'b_jio', name: plans.operator, kind: 'biller' }), amount: String(plan.price), lock: '1', method: 'recharge', category: 'Recharge', title: `Recharge ${number.slice(0, 5)} ${number.slice(5)}`, note: `${plan.validity} · ${plan.data}` } };
      },
    },
    pay_bill: { d: `Pay a bill. params: category, one of ${BILLS.join(', ')}`, to: (p) => (BILLS.includes(p.category) ? { pathname: '/bills/[category]', params: { category: p.category } } : (() => { throw new Error('Unknown bill category'); })()) },
    all_bills: { d: 'All recharges and bill categories', to: () => ({ pathname: '/bills' }) },
    upi_lite: { d: 'UPI Lite wallet: PIN-free small payments, add money', to: () => ({ pathname: '/upi-lite' }) },
    money_weather: { d: 'Money Weather: balance forecast, upcoming bills, budget. params: tab (forecast | calendar | budget, optional)', to: (p) => ({ pathname: '/money-weather', params: p.tab ? { tab: p.tab } : {} }) },
    paytm_assist: { d: 'Paytm Assist: tasks the assistant prepared, such as renewals and reminders', to: () => ({ pathname: '/assist' }) },
    shopping_agent: { d: 'Paytm Jod shopping agent that negotiates with shops to buy things for the user. params: request (what to buy, optional, in the user’s words)', to: (p) => ({ pathname: '/jod', params: p.request ? { text: String(p.request).slice(0, 400) } : {} }) },
    jod_permissions: { d: 'Spending permissions given to the shopping agent', to: () => ({ pathname: '/jod/permissions' }) },
    insurance: { d: 'Insurance hub', to: () => ({ pathname: '/insurance' }) },
    health_insurance: { d: 'Buy health insurance. params: members (comma list of self,spouse,children,parents; optional)', to: (p) => ({ pathname: '/insurance/health', params: p.members ? { members: p.members } : {} }) },
    motor_insurance: { d: 'Car, bike, taxi or accident insurance. params: type (car|bike|taxi|accident)', to: (p) => ({ pathname: '/insurance/motor', params: { type: ['car', 'bike', 'taxi', 'accident'].includes(p.type) ? p.type : 'car' } }) },
    protection_check: { d: 'Protection check: what insurance the family is missing', to: () => ({ pathname: '/insurance/advisor' }) },
    my_policies: { d: 'My insurance policies and claims', to: () => ({ pathname: '/insurance/policies' }) },
    insurance_claim: { d: 'Make a health insurance claim', to: () => ({ pathname: '/insurance/claim' }) },
    is_it_covered: { d: 'Check what the health policy covers', to: () => ({ pathname: '/insurance/covered' }) },
    personal_loan: { d: 'Personal loan', to: () => ({ pathname: '/loan' }) },
    postpaid: { d: 'Paytm Postpaid buy now pay later', to: () => ({ pathname: '/postpaid' }) },
    credit_cards: { d: 'Credit cards', to: () => ({ pathname: '/cards' }) },
    credit_score: { d: 'Free credit score', to: () => ({ pathname: '/credit-score' }) },
    simulate: { d: 'Decision simulator for a loan, card, postpaid or purchase. params: product (loan|card|postpaid|purchase|insurance), amount (optional)', to: (p) => ({ pathname: '/simulate', params: { product: p.product || 'loan', ...(p.amount ? { amount: String(p.amount) } : {}) } }) },
    travel: { d: 'Book train, flight, bus or hotel. params: mode (train|flight|bus|hotel)', to: (p) => ({ pathname: '/travel', params: { mode: ['train', 'flight', 'bus', 'hotel'].includes(p.mode) ? p.mode : 'train' } }) },
    gold: { d: 'Buy, sell or convert digital gold and silver', to: () => ({ pathname: '/gold-locker' }) },
    gold_coins: { d: 'Gold coins balance', to: () => ({ pathname: '/gold' }) },
    wealth: { d: 'Stocks and mutual funds (Paytm Money)', to: () => ({ pathname: '/wealth' }) },
    sip: { d: 'Start a ₹21/day SIP', to: () => ({ pathname: '/wealth/sip' }) },
    cashback: { d: 'Cashback, scratch cards and offers', to: () => ({ pathname: '/cashback' }) },
    challan: { d: 'Traffic challan or parking', to: () => ({ pathname: '/challan' }) },
    autopay: { d: 'UPI AutoPay mandates and subscriptions', to: () => ({ pathname: '/autopay' }) },
    fingerprint: { d: 'Fingerprint payments setting', to: () => ({ pathname: '/fingerprint' }) },
    documents: { d: 'My Documents: policies and loan papers explained', to: () => ({ pathname: '/docs' }) },
    profile: { d: 'Profile, UPI ID and QR', to: () => ({ pathname: '/profile' }) },
    notifications: { d: 'Notifications', to: () => ({ pathname: '/notifications' }) },
    refer: { d: 'Refer and win', to: () => ({ pathname: '/refer' }) },
    help: { d: 'Help and support', to: () => ({ pathname: '/help' }) },
    settings: { d: 'Settings', to: () => ({ pathname: '/settings' }) },
    statement: { d: 'Download a statement', to: () => ({ pathname: '/statement' }) },
  };
  const MERCHANT_SCREENS = {
    home: { d: 'Home: today’s collections and recent payments', to: () => ({ pathname: '/' }) },
    payments: { d: 'Payments received. params: day (today|yesterday)', to: (p) => ({ pathname: '/payments', params: p.day === 'yesterday' ? { day: 'yesterday' } : {} }) },
    settlements: { d: 'Settlements to the bank and Settle Now', to: () => ({ pathname: '/payments', params: { tab: 'settlements' } }) },
    my_qr: { d: 'My QR code and payment link', to: () => ({ pathname: '/qr' }) },
    soundbox: { d: 'Soundbox settings and language', to: () => ({ pathname: '/soundbox' }) },
    request_money: { d: 'Request money with a payment link. params: amount (rupees, optional), note (optional)', to: (p) => ({ pathname: '/request-money', params: { ...(p.amount ? { amount: String(Math.round(p.amount)) } : {}), ...(p.note ? { note: String(p.note).slice(0, 40) } : {}) } }) },
    business_loan: { d: 'Business loan offer', to: () => ({ pathname: '/loan' }) },
    business_health: { d: 'Business health: cash-flow forecast, udhaar to collect, health score', to: () => ({ pathname: '/business-health' }) },
    tax_gst: { d: 'Tax, GST and MSME schemes', to: () => ({ pathname: '/tax' }) },
    shop_insurance: { d: 'Shop insurance', to: () => ({ pathname: '/shop-insurance' }) },
    business_agent: { d: 'Paytm Jod business agent: customer opportunities, negotiations, Jod orders', to: () => ({ pathname: '/jod' }) },
    agent_policies: { d: 'Business agent policies, prices and stock', to: () => ({ pathname: '/jod/policies' }) },
    card_machine: { d: 'Order a card machine', to: () => ({ pathname: '/card-machine' }) },
    kyc: { d: 'Business profile, KYC and settlement bank', to: () => ({ pathname: '/onboarding' }) },
    staff: { d: 'Staff access', to: () => ({ pathname: '/staff' }) },
    statement: { d: 'Download a statement', to: () => ({ pathname: '/statement' }) },
    notifications: { d: 'Notifications', to: () => ({ pathname: '/notifications' }) },
    menu: { d: 'Menu with all business tools', to: () => ({ pathname: '/menu' }) },
    help: { d: 'Help and support', to: () => ({ pathname: '/help' }) },
  };

  // ─── read-only data tools ──────────────────────────────────────────────────
  const today = () => new Date().toDateString();
  const CUSTOMER_TOOLS = {
    get_contacts: [
      tool('get_contacts', 'Saved contacts and shops the user has paid, with ids. Names may be spoken in any language or nickname; match them yourself.', {}),
      () => ({ people: D().people.map((p) => ({ id: p.id, name: p.name, upi: p.upiId })), shops: D().merchants.map((p) => ({ id: p.id, name: p.name })) }),
    ],
    get_recent_transactions: [
      tool('get_recent_transactions', 'Recent payments sent and received.', { limit: { type: 'integer' } }),
      (a) => ({ transactions: D().txns.filter((t) => !t.hidden).slice(0, Math.min(15, a.limit || 8)).map((t) => ({ to_or_from: t.party.name, amount: t.amount, direction: t.direction === 'debit' ? 'paid' : 'received', category: t.category, when: new Date(t.createdAt).toDateString() })) }),
    ],
    get_money_overview: [
      tool('get_money_overview', 'Bank balances across accounts, forecast, shortfall, safe daily spend and the next bills.', {}),
      () => {
        const w = call('GET /c/intel/weather', { days: '30' });
        return { in_banks: w.liquid, accounts: w.accounts.map((a) => ({ bank: a.bank, balance: a.balance })), forecast: w.headline, shortfall: w.shortfall ? { amount: w.shortfall.amount / 1, on: new Date(w.shortfall.date).toDateString() } : null, safe_to_spend_per_day: w.budget.safePerDay, next_bills: w.events.filter((e) => e.direction === 'out' && e.status !== 'paid').slice(0, 5).map((e) => ({ what: e.title, amount: e.amount, on: new Date(e.date).toDateString() })) };
      },
    ],
    get_financial_growth: [
      tool('get_financial_growth', 'The user’s financial growth: income, spending and savings over the last 30 days compared with the 30 days before, savings rate, and what they hold (banks, gold, investments).', {}),
      () => {
        const now = Date.now();
        const win = (from, to) => D().txns.filter((t) => { const a = now - new Date(t.createdAt).getTime(); return a >= from * 864e5 && a < to * 864e5; });
        const sum = (l, dir) => l.filter((t) => t.direction === dir).reduce((s, t) => s + t.amount, 0);
        const cur = win(0, 30);
        const prev = win(30, 60);
        const pct = (a, b) => (b ? Math.round(((a - b) / b) * 100) : null);
        const inc = sum(cur, 'credit');
        const spend = sum(cur, 'debit');
        const banks = D().accounts.filter((a) => a.kind === 'bank').reduce((s, a) => s + a.balance, 0);
        const gold = D().gold ? Math.round(D().gold.goldGrams * 7230 + D().gold.silverGrams * 92.1) : 0;
        return { last_30_days: { received: Math.round(inc), spent: Math.round(spend) }, previous_30_days: { received: Math.round(sum(prev, 'credit')), spent: Math.round(sum(prev, 'debit')) }, spending_change_pct: pct(spend, sum(prev, 'debit')), income_change_pct: pct(inc, sum(prev, 'credit')), net_saved_last_30_days: Math.round(inc - spend), holdings: { bank_balances: Math.round(banks), gold_and_silver: gold, sips: (D().sips || []).length }, note: 'Only payments made through this app are counted; salary or client payments received elsewhere are not visible. Percentages on a small base (previous figure under ₹3,000) are misleading: lead with amounts or net saved instead.' };
      },
    ],
    get_recharge_plans: [tool('get_recharge_plans', 'Mobile recharge plans for the user’s Jio number.', {}), () => ({ number: D().user.phone, plans: call('GET /c/recharge/plans').plans })],
    get_tasks: [tool('get_tasks', 'Tasks Paytm Assist has prepared (renewals, reminders).', {}), () => ({ tasks: call('GET /c/assist').tasks.filter((t) => ['needs-approval', 'review'].includes(t.status)).map((t) => ({ title: t.title, summary: t.summary })) })],
    get_shopping_missions: [tool('get_shopping_missions', 'Paytm Jod shopping missions and their status.', {}), () => ({ missions: call('GET /jod/c/missions').missions.slice(0, 5).map((m) => ({ title: m.title, status: m.status, offers: m.offers, saved_rupees: m.savingsPaise / 100 })) })],
    get_offers: [tool('get_offers', 'Cashback balance, scratch cards and gold coins.', {}), () => ({ cashback: call('GET /c/cashback'), gold_coins: D().user.goldCoins })],
  };
  const MERCHANT_TOOLS = {
    get_today_summary: [
      tool('get_today_summary', 'Use for TODAY or YESTERDAY: today’s and yesterday’s collections and payment counts, amount waiting for settlement, next settlement time.', {}),
      () => {
        const h = call('GET /m/home');
        return { business: h.merchant.name, today_total: h.today.total, today_payments: h.today.count, yesterday_total: h.yesterday.total, yesterday_payments: h.yesterday.count, awaiting_settlement: h.available, next_settlement: new Date(h.nextSettlementAt).toLocaleString('en-IN'), soundbox_language: h.merchant.soundbox.language };
      },
    ],
    get_growth: [
      tool('get_growth', 'Use for GROWTH or TRENDS over weeks (not for today or yesterday): last 7 days vs the 7 before, last 14 vs the 14 before, average bill, returning customers.', {}),
      () => {
        const day = (n) => {
          const d = new Date();
          d.setHours(0, 0, 0, 0);
          d.setDate(d.getDate() - n);
          return d.getTime();
        };
        const range = (a, b) => D().mpayments.filter((p) => p.status === 'success' && new Date(p.createdAt).getTime() >= day(b) && new Date(p.createdAt).getTime() < day(a));
        const tot = (l) => l.reduce((s, p) => s + p.amount, 0);
        const pct = (a, b) => (b ? Math.round(((a - b) / b) * 100) : null);
        const w1 = range(0, 7); // last 7 complete days
        const w0 = range(7, 14);
        const f1 = range(0, 14);
        const f0 = range(14, 28);
        const names = (l) => new Set(l.map((p) => p.payerName));
        const repeat = [...names(w1)].filter((n) => names(w0).has(n)).length;
        return { period_note: 'Weekly totals, not yesterday. For today or yesterday use get_today_summary.', last_7_days_sales: tot(w1), previous_7_days_sales: tot(w0), week_on_week_pct: pct(tot(w1), tot(w0)), last_14_days_vs_previous_pct: pct(tot(f1), tot(f0)), payments_last_7_days: w1.length, payments_previous_7_days: w0.length, average_bill_now: Math.round(tot(w1) / (w1.length || 1)), average_bill_before: Math.round(tot(w0) / (w0.length || 1)), returning_customers_this_week: repeat, note: 'Only Paytm collections; cash sales are not visible.' };
      },
    ],
    get_payments: [
      tool('get_payments', 'Payments received on a day, with payer, app and time; also biggest payment and repeat payers.', { day: { type: 'string', enum: ['today', 'yesterday'] } }),
      (a) => {
        const d = new Date();
        if (a.day === 'yesterday') d.setDate(d.getDate() - 1);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        const r = call('GET /m/payments', { date: key });
        const byApp = {};
        for (const p of r.payments) byApp[p.app] = (byApp[p.app] || 0) + p.amount;
        const biggest = [...r.payments].sort((x, y) => y.amount - x.amount)[0];
        return { day: a.day || 'today', total: r.total, count: r.count, by_app: byApp, biggest: biggest ? { from: biggest.payerName, amount: biggest.amount } : null, latest: r.payments.slice(0, 6).map((p) => ({ from: p.payerName, amount: p.amount, time: new Date(p.createdAt).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }), app: p.app })) };
      },
    ],
    get_settlements: [tool('get_settlements', 'Recent bank settlements and the amount available to settle now.', {}), () => { const s = call('GET /m/settlements'); return { available_now: s.available, bank: s.bankLabel, recent: s.settlements.slice(0, 5).map((x) => ({ date: x.date, amount: x.net, status: x.status })) }; }],
    get_pending_dues: [tool('get_pending_dues', 'Customers who owe the shop money (udhaar), how much and for how long.', {}), () => ({ dues: call('GET /m/intel/weather', { days: '14' }).udhaar.map((u) => ({ name: u.name, amount: u.amount, pending_days: u.days })) })],
    get_business_health: [
      tool('get_business_health', 'Business health score, sales trend, cash forecast and any expected cash shortfall.', {}),
      () => {
        const h = call('GET /m/intel/health');
        const w = call('GET /m/intel/weather', { days: '14' });
        return { score: h.score, band: h.band, monthly_sales: h.monthlySales, components: h.components.map((c) => ({ name: c.label, score: c.score, detail: c.detail })), cash_outlook: w.headline, shortfall: w.shortfall ? w.shortfall.text : null, busiest_day: w.bestDay, slowest_day: w.slowDay, alerts: h.alerts.map((x) => x.title) };
      },
    ],
    get_jod_status: [tool('get_jod_status', 'Paytm Jod business agent: customer requests, negotiations, orders to prepare, sales and profit through Jod.', {}), () => { const o = call('GET /jod/m/overview', {}); return { metrics: o.metrics, open_requests: o.opportunities.filter((x) => !['REJECTED', 'EXPIRED', 'TERMINATED', 'RELEASED'].includes(x.status)).slice(0, 5).map((x) => ({ items: x.requirement.items.map((i) => `${i.qty} ${i.unit} ${i.name}`).join(', '), status: x.status })), orders: o.orders.slice(0, 5).map((x) => ({ total: x.totalPaise / 100, status: x.status, payment: x.paymentStatus })) }; }],
    get_loan_offer: [tool('get_loan_offer', 'Business loan offer and loan readiness.', {}), () => { const r = call('GET /m/intel/loan'); return { pre_qualified_up_to: r.eligible, comfortable_amount: r.comfortable, readiness: r.readiness, missing: r.checks.filter((c) => !c.ok).map((c) => c.label) }; }],
  };

  const persona = (app) => {
    const u = app === 'merchant' ? `${D().merchant.ownerName}, owner of ${D().merchant.name}, a kirana shop in Andheri West, Mumbai` : `${D().user.name}, a Paytm user in Mumbai`;
    return `You are Paytm Saathi, the voice assistant inside the ${app === 'merchant' ? 'Paytm for Business' : 'Paytm'} app. You are talking out loud with ${u}.
This is a live voice call. Talk like a sharp, friendly person on the phone, not like someone reading a report.
How to answer:
- Answer exactly what was asked, first, in one short sentence: the key number, a yes or no, or what you just did. Usually that one sentence is the whole reply.
- Do not read out data. No lists, no runs of numbers, no "here is everything". Mention at most one extra fact if it really matters.
- If there is a useful next level, end with a tiny offer such as "Want the breakdown?" or "पूरा हिसाब बताऊँ?". Do not offer every time.
- When the user digs deeper ("why", "kaise", "details", "breakdown"), give the next level only, in two or three short sentences, then stop.
- Sound human and warm: plain words, contractions, no filler like "Sure, I'd be happy to help". No markdown or emojis.
- Example: "What's my business growth?" → "This week's sales are up 8% on last week. Want to see what drove it?"
Language: always reply in the language of the user's latest message. English in → English out. Hindi or Hinglish in → Hindi fully in Devanagari script (keep only names, "UPI", "PIN" and app names in Latin letters; never write Hindi words in Roman letters). Other Indian languages → that language in its own script.
Refer to yourself in gender-neutral Hindi ("मैंने खोल दिया है", "यह रहा", "देखिए"); avoid "रहा हूँ" and "रही हूँ".
Say amounts the way people say them, e.g. "1,250 रुपये" or "1,250 rupees"; round to whole rupees and percentages to whole numbers.
Use the data tools for any fact about money, payments, sales or dues; never guess numbers. If something is not available, say so.
You can open screens with respond.screen. When the user wants to do something (pay, recharge, check, open), open the screen with every value you know filled in, and tell them what you opened. Find people with get_contacts first; match spoken or Hindi names to contact names yourself. If two contacts match or a key detail is missing, ask one short question instead of guessing.
Never say you opened, changed or filled something unless you set respond.screen in that same reply. To change something on the screen the user is on (for example a different amount), open that same screen again with the new values; the current screen and its values are given to you.
You never complete payments or approvals. When you open a screen that pays money, it opens pre-filled and the user confirms with their UPI PIN; mention the PIN only for paying screens, and only the first time.
Today is ${today()}.`;
  };

  async function turn(b) {
    const app = b.app === 'merchant' ? 'merchant' : 'customer';
    const mode = b.mode === 'nav' ? 'nav' : 'chat';
    const text = String(b.text || '').trim().slice(0, 600);
    if (!text) throw { code: 400, error: 'I did not catch that' };
    const heard = ISO3[b.lang] || (LANGS[b.lang] ? b.lang : null) || detectLang(text);
    const screens = app === 'merchant' ? MERCHANT_SCREENS : CUSTOMER_SCREENS;
    const data = app === 'merchant' ? MERCHANT_TOOLS : CUSTOMER_TOOLS;
    const history = (Array.isArray(b.history) ? b.history : []).slice(-8).map((h) => `${h.role === 'user' ? 'User' : 'You'}: ${String(h.text).slice(0, 300)}`);
    const respond = tool('respond', 'Say your reply out loud, and optionally open a screen.', {
      say: { type: 'string', description: 'What you say, in the user’s language and script' },
      language: { type: 'string', enum: Object.keys(LANGS), description: 'Language of `say`' },
      screen: { type: 'string', enum: ['none', ...Object.keys(screens)] },
      params: { type: 'object', description: 'Values for the screen (see screen list); {} if none', additionalProperties: true },
    });
    let action = null;
    let navError = null;
    const handlers = Object.fromEntries(Object.entries(data).map(([k, [, fn]]) => [k, async (a) => ({ ok: true, result: { data: await fn(a || {}) } })]));
    handlers.respond = (a) => {
      const wrong = heard && SCRIPT[heard] && !SCRIPT[heard].test(String(a.say || ''));
      const englishLeak = heard === 'en' && /[ऀ-ൿ]/.test(String(a.say || ''));
      if (wrong || englishLeak) return { ok: false, error: `Rewrite "say" in ${LANGS[heard]}${heard === 'en' ? ' (English words only)' : ` using ${LANGS[heard]} script`}. Keep the same meaning and screen.` };
      if (a.screen && a.screen !== 'none') {
        try {
          action = { screen: a.screen, ...screens[a.screen].to(a.params || {}) };
        } catch (e) {
          navError = e.message;
          return { ok: false, error: `Cannot open ${a.screen}: ${e.message}` };
        }
      }
      return { ok: true, terminal: true, result: {} };
    };
    const t0 = Date.now();
    const out = await llm.runAgent({
      system: `${persona(app)}
${mode === 'nav' ? 'This is quick voice navigation: the user wants to get somewhere fast. Prefer opening the right screen with values filled in, and keep the reply to one short sentence.' : 'This is a spoken conversation. Answer questions from data; open a screen only if the user asks to go somewhere or do something.'}
Screens you can open (screen: description):
${Object.entries(screens).map(([k, v]) => `- ${k}: ${v.d}`).join('\n')}`,
      user: `${b.screen ? `The user is currently on screen: ${String(b.screen).slice(0, 200)}.\n` : ''}${history.length ? `Conversation so far:\n${history.join('\n')}\n` : ''}User just said: """${text}"""${heard ? `\nReply language: ${LANGS[heard]}${heard === 'hi' ? ' in Devanagari' : ''}.` : ''}`,
      tools: [...Object.values(data).map(([t]) => t), respond],
      handlers,
      maxSteps: 5,
    });
    if (!out.terminal) throw { code: 502, error: navError || 'Sorry, I could not work that out' };
    const lang = LANGS[out.args.language] ? out.args.language : heard || 'en';
    return { say: String(out.args.say || '').slice(0, 500), lang, action, ms: Date.now() - t0, calls: out.spent.calls };
  }

  return {
    'POST /voice/turn': (_q, b) => turn(b),
    // Recordings arrive as base64 JSON: Expo's fetch cannot send React Native file parts in FormData.
    'POST /voice/stt': async (_q, b) => {
      const buf = Buffer.from(String(b.audio || ''), 'base64');
      if (buf.length < 800) throw { code: 400, error: 'Recording was empty' };
      if (buf.length > 12e6) throw { code: 400, error: 'Recording is too long' };
      const fd = new FormData();
      fd.append('model_id', 'scribe_v1');
      fd.append('tag_audio_events', 'false');
      fd.append('file', new Blob([buf], { type: b.mime || 'audio/m4a' }), b.name || 'voice.m4a');
      const r = await fetch('https://api.elevenlabs.io/v1/speech-to-text', { method: 'POST', headers: { 'xi-api-key': process.env.ELEVENLABS_API_KEY || '' }, body: fd });
      const j = await r.json();
      if (!r.ok) throw { code: 502, error: j.detail?.message || `Speech recognition failed (${r.status})` };
      return { text: (j.text || '').trim(), language: ISO3[j.language_code] || j.language_code || null };
    },
    'GET /voice/greeting': (q) => {
      const merchant = q.app === 'merchant';
      const name = merchant ? D().merchant.ownerName.split(' ')[0] : D().user.name.split(' ')[0];
      return { say: `नमस्ते ${name} जी! बताइए, क्या मदद करूँ?`, lang: 'hi' };
    },
    'GET /voice/voices': () => ({ voices: require('../jod/voice').SAATHI_VOICES.map((id, i) => ({ id, label: `Voice ${String.fromCharCode(65 + i)}` })), default: require('../jod/voice').SAATHI_VOICES[0] }),
  };
};

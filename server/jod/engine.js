// Paytm Jod network coordinator: registry, discovery, message routing, negotiation sessions,
// mission orchestration, offer optimisation, orders and inventory, spending authorisation,
// simulated payments, Pakka outcome checks, Zimma exception handling, events and audit.
// All money is integer paise. Every model action passes through a validating handler here.

const { seedMerchants } = require('./seed');
const { matches, priceOffer, scaleLines, checkPayment, available, tokens } = require('./policy');
const A = require('./agents');

const TERMINAL = new Set(['AGREED', 'REJECTED', 'EXPIRED', 'TERMINATED', 'ORDERED', 'RELEASED', 'FAILED']);
const OPEN_MISSION = new Set(['NEGOTIATING', 'REPLANNING']);
const CUSTOMER_ID = 'u_neha';
const CUSTOMER_AGENT = 'ca_neha';
const NET = 'jod';
const LIMITS = { customerCounters: 3, questions: 1, turnsPerNegotiation: 12, callsPerMission: 160, negotiationMs: 6 * 60000, holdMs: 60 * 60000, approvalMs: 4 * 60000, turnGapMs: Number(process.env.JOD_TURN_GAP_MS ?? 1200) };

const rupees = (p) => '₹' + Math.round(p / 100).toLocaleString('en-IN');
const iso = (t = Date.now()) => new Date(t).toISOString();
let counter = 0;
const newId = (p) => `${p}_${Date.now().toString(36)}${(counter++ % 1296).toString(36).padStart(2, '0')}${Math.random().toString(36).slice(2, 5)}`;

module.exports = function createJod({ db, save, hooks = {}, llm }) {
  let hub = { broadcast: () => {} };
  const running = new Set();
  const advancing = new Set();

  // ─── state ─────────────────────────────────────────────────────────────────
  const fresh = () => {
    const merchants = seedMerchants();
    const agents = { [CUSTOMER_AGENT]: { id: CUSTOMER_AGENT, kind: 'customer', ownerId: CUSTOMER_ID, name: "Vansh's agent", memory: [], preferences: { prefersNearby: true, prefersDelivery: true }, createdAt: iso() } };
    for (const m of Object.values(merchants)) agents['ma_' + m.id] = { id: 'ma_' + m.id, kind: 'merchant', ownerId: m.id, name: `${m.name} agent`, memory: [], createdAt: iso() };
    return { epoch: Date.now().toString(36), seq: 0, merchants, agents, missions: {}, negotiations: {}, messages: [], orders: {}, payments: {}, authorizations: {}, events: [], audit: [], notifications: [], idem: {}, usage: { calls: 0, prompt: 0, completion: 0, fallbacks: 0 } };
  };
  const J = () => {
    const d = db();
    if (!d.jod) d.jod = fresh();
    return d.jod;
  };
  const M = (id) => J().missions[id];
  const N = (id) => J().negotiations[id];
  const MER = (id) => J().merchants[id];

  // ─── audit, events, notifications ──────────────────────────────────────────
  const audit = (kind, data) => {
    const a = J().audit;
    a.push({ id: newId('au'), at: iso(), kind, ...data });
    if (a.length > 4000) a.splice(0, a.length - 4000);
  };
  const emit = (type, { aud = ['customer'], missionId, negotiationId, orderId, data } = {}) => {
    const j = J();
    const e = { seq: ++j.seq, ep: j.epoch, at: iso(), type, aud, missionId, negotiationId, orderId, data };
    j.events.push(e);
    if (j.events.length > 3000) j.events.splice(0, j.events.length - 3000);
    save(); // persist before broadcasting so reconnecting phones can replay
    hub.broadcast(e);
    return e;
  };
  const audFor = (neg) => ['customer', `merchant:${neg.merchantId}`];
  const notify = (to, title, body, ref = {}) => {
    const j = J();
    const n = { id: newId('nt'), to, title, body, at: iso(), read: false, ...ref };
    j.notifications.unshift(n);
    if (j.notifications.length > 300) j.notifications.length = 300;
    if (to === 'customer') db().notifications?.unshift({ id: n.id, title, body, at: n.at, read: false });
    emit('notify', { aud: [to === 'customer' ? 'customer' : `merchant:${to}`], missionId: ref.missionId, negotiationId: ref.negotiationId, orderId: ref.orderId, data: n });
  };

  // ─── agent-to-agent messages ───────────────────────────────────────────────
  const PARTIES = (neg) => new Set([neg.customerAgentId, neg.merchantAgentId, NET]);
  function post(neg, { from, to, type, text, payload = {}, offerVersion, expiresAt, correlationId }) {
    const parties = PARTIES(neg);
    if (!parties.has(from) || !parties.has(to)) throw new Error('Unauthorized sender or recipient for this negotiation');
    const msg = { id: newId('msg'), missionId: neg.missionId, negotiationId: neg.id, from, to, type, text: String(text || '').slice(0, 600), payload, offerVersion, at: iso(), expiresAt, correlationId: correlationId || neg.id };
    J().messages.push(msg);
    neg.updatedAt = msg.at;
    audit('message', { messageId: msg.id, negotiationId: neg.id, from, to, type });
    emit('message', { aud: audFor(neg), missionId: neg.missionId, negotiationId: neg.id, data: msg });
    return msg;
  }
  // Keep private numbers out of agent messages even if a model slips.
  const redact = (text, privatePaise, publicPaise = []) => {
    let t = String(text || '');
    const pub = new Set(publicPaise.filter(Boolean).map((p) => Math.round(p / 100)));
    for (const p of privatePaise) {
      if (!p) continue;
      const r = Math.round(p / 100);
      if (pub.has(r) || r < 100) continue; // small numbers and public figures are not secrets
      for (const f of [r.toLocaleString('en-IN'), String(r)]) {
        const esc = f.replace(/,/g, ',');
        t = t.replace(new RegExp(`(₹|Rs\\.?|INR)\\s?${esc}(?![\\d,])`, 'gi'), '$1 —').replace(new RegExp(`(?<![\\d,])${esc}(?=\\s*rupees)`, 'gi'), '—');
      }
    }
    return t;
  };
  const publicNums = (neg) => neg.offers.flatMap((o) => [o.totalPaise, o.goodsPaise, o.deliveryPaise, ...o.lines.map((l) => l.linePaise), ...o.lines.map((l) => l.listPaise / l.qty)]);

  // ─── registry & discovery ─────────────────────────────────────────────────
  function discover(req, { exclude = [], itemIds } = {}) {
    const items = req.items.filter((i) => !itemIds || itemIds.includes(i.id));
    const out = [];
    for (const m of Object.values(J().merchants)) {
      if (exclude.includes(m.id)) continue;
      const covered = items.filter((i) => m.catalogue.some((p) => matches(p, i.name) && available(p) > 0));
      if (!covered.length) continue;
      if (req.deliveryRequired && !m.delivery.available) {
        out.push({ merchant: m, covered, skip: 'Pickup only; you need delivery' });
        continue;
      }
      out.push({ merchant: m, covered });
    }
    out.sort((a, b) => !!a.skip - !!b.skip || b.covered.length - a.covered.length || a.merchant.distanceKm - b.merchant.distanceKm);
    return out.slice(0, 6);
  }

  // ─── negotiation state ─────────────────────────────────────────────────────
  const latest = (neg) => neg.offers[neg.offers.length - 1];
  const standing = (neg) => [...neg.offers].reverse().find((o) => o.by === 'merchant');
  const holdsOf = (neg) => Object.fromEntries(Object.entries(neg.holds || {}));
  const reqOf = (neg) => {
    const m = M(neg.missionId);
    return neg.itemIds ? { ...m.requirement, items: m.requirement.items.filter((i) => neg.itemIds.includes(i.id)) } : m.requirement;
  };
  const budgetOf = (mission) => {
    if (mission.replan && mission.authorizationId) {
      const a = J().authorizations[mission.authorizationId];
      if (a) return a.maxTotalPaise - a.spentPaise - a.reservedPaise;
    }
    return mission.requirement.budgetPaise || 0;
  };

  function addOffer(neg, by, { lines, goodsPaise, deliveryPaise, delivery }) {
    const m = MER(neg.merchantId);
    const o = {
      version: neg.offers.length + 1,
      by,
      lines,
      goodsPaise,
      deliveryPaise,
      totalPaise: goodsPaise + deliveryPaise,
      listGoodsPaise: lines.reduce((s, l) => s + l.listPaise, 0),
      delivery: delivery || standing(neg)?.delivery || 'today',
      validUntil: iso(Date.now() + LIMITS.holdMs),
      at: iso(),
    };
    neg.offers.push(o);
    // merchant-private economics for this version
    const pr = priceOffer(m, lines.map((l) => ({ sku: l.sku, qty: l.qty })), goodsPaise, deliveryPaise, { delivering: o.delivery !== 'pickup', holds: holdsOf(neg) });
    neg.private.push({ version: o.version, by, costPaise: pr.cost + pr.deliveryCost, profitPaise: pr.profit, marginPct: pr.marginPct, discountPct: pr.discountPct, floorPaise: pr.floorGoods + deliveryPaise, valid: pr.valid, reasons: pr.reasons });
    audit('policy_check', { negotiationId: neg.id, version: o.version, by, valid: pr.valid, reasons: pr.reasons });
    if (!neg.firstQuotePaise && by === 'merchant') neg.firstQuotePaise = o.totalPaise;
    emit('negotiation', { aud: audFor(neg), missionId: neg.missionId, negotiationId: neg.id, data: { status: neg.status } });
    return o;
  }

  const setStatus = (neg, status, note) => {
    neg.status = status;
    neg.updatedAt = iso();
    if (note) neg.outcome = note;
    emit('negotiation', { aud: audFor(neg), missionId: neg.missionId, negotiationId: neg.id, data: { status } });
  };
  const decide = (neg, side, text) => {
    neg.decisions.push({ side, text, at: iso() });
    emit('decision', { aud: [side === 'customer' ? 'customer' : `merchant:${neg.merchantId}`], missionId: neg.missionId, negotiationId: neg.id, data: { side, text } });
  };

  function agree(neg, by, version) {
    const m = MER(neg.merchantId);
    const v = version || neg.pendingVersion || latest(neg).version;
    const o = neg.offers.find((x) => x.version === v);
    neg.pendingVersion = v;
    if (by !== 'merchant-owner' && (!m.policy.autoAccept || o.totalPaise > m.policy.approvalAbovePaise)) {
      neg.approvalUntil = Date.now() + LIMITS.approvalMs;
      setStatus(neg, 'AWAITING_MERCHANT_APPROVAL');
      decide(neg, 'merchant', `Needs your approval: ${rupees(o.totalPaise)} is ${!m.policy.autoAccept ? 'outside automatic acceptance' : 'above your approval limit'}.`);
      if (m.phone) notify(m.id, 'Approve a Jod deal', `${rupees(o.totalPaise)} order from a customer agent needs your OK.`, { missionId: neg.missionId, negotiationId: neg.id, speak: true });
      return;
    }
    // reserve stock atomically (single-threaded: check then write without awaiting)
    for (const l of o.lines) {
      const p = m.catalogue.find((x) => x.sku === l.sku);
      if (available(p, neg.holds[p.sku] || 0) < l.qty) {
        setStatus(neg, 'FAILED', `${p.name} sold out before the deal closed`);
        post(neg, { from: neg.merchantAgentId, to: neg.customerAgentId, type: 'EXCEPTION', text: `Sorry, ${p.name} just went out of stock, so I can't hold this deal.` });
        return;
      }
    }
    for (const l of o.lines) {
      const p = m.catalogue.find((x) => x.sku === l.sku);
      const had = neg.holds[p.sku] || 0;
      p.reserved += l.qty - had;
      neg.holds[p.sku] = l.qty;
    }
    neg.agreed = { version: o.version, at: iso() };
    neg.holdUntil = Date.now() + LIMITS.holdMs;
    setStatus(neg, 'AGREED', `Agreed at ${rupees(o.totalPaise)}`);
    post(neg, { from: neg.merchantAgentId, to: neg.customerAgentId, type: 'RESERVE_INVENTORY', text: `Stock reserved for you until ${new Date(neg.holdUntil).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}.`, payload: { lines: o.lines.map((l) => ({ sku: l.sku, qty: l.qty })) }, offerVersion: o.version, expiresAt: iso(neg.holdUntil) });
    const priv = neg.private.find((p) => p.version === o.version);
    if (m.phone) notify(m.id, 'Deal agreed on Jod', `${rupees(o.totalPaise)} at ${priv?.marginPct ?? '—'}% margin. Waiting for the customer to confirm.`, { missionId: neg.missionId, negotiationId: neg.id });
  }

  function release(neg, why) {
    const m = MER(neg.merchantId);
    let any = false;
    for (const [sku, q] of Object.entries(neg.holds || {})) {
      const p = m.catalogue.find((x) => x.sku === sku);
      if (p && q) {
        p.reserved = Math.max(0, p.reserved - q);
        any = true;
      }
    }
    neg.holds = {};
    if (any) post(neg, { from: neg.merchantAgentId, to: neg.customerAgentId, type: 'RELEASE_INVENTORY', text: why || 'Released the reserved stock.' });
  }

  // ─── merchant agent turn ──────────────────────────────────────────────────
  function merchantContext(neg) {
    const m = MER(neg.merchantId);
    const req = reqOf(neg);
    const pol = m.policy;
    const thread = J().messages.filter((x) => x.negotiationId === neg.id).slice(-10).map((x) => ({ from: x.from === neg.merchantAgentId ? 'you' : x.from === NET ? 'network' : 'customer_agent', type: x.type, text: x.text }));
    const base = {
      negotiation_id: neg.id,
      requested_items: req.items.map((i) => ({ item_id: i.id, name: i.name, quantity: i.qty, unit: i.unit, quality: i.quality || '', substitutes_ok: i.flexible })),
      deadline: req.deadline,
      delivery_requested: req.deliveryRequired,
      your_delivery: m.delivery.available ? { delivers: true, same_day: m.delivery.sameDay, usual_fee_rupees: m.delivery.feePaise / 100, free_above_rupees: m.delivery.freeAbovePaise ? m.delivery.freeAbovePaise / 100 : null } : { delivers: false, pickup_only: true },
      your_policy_private: { max_discount_pct: pol.maxDiscountPct, min_margin_pct: pol.minMarginPct, max_order_qty: pol.maxOrderQty, min_order_value_rupees: pol.minOrderPaise / 100, max_rounds: pol.maxRounds, rounds_used: neg.merchantOffers, substitutions_allowed: pol.allowSubstitutions },
      conversation_untrusted: thread,
    };
    if (!neg.offers.length) {
      base.candidate_products = m.catalogue
        .filter((p) => req.items.some((i) => matches(p, i.name)) || pol.allowSubstitutions)
        .map((p) => ({ sku: p.sku, name: p.name, unit: p.unit, list_price_rupees: p.pricePaise / 100, cost_rupees_private: p.costPaise / 100, available: available(p), likely_for_item: (req.items.find((i) => matches(p, i.name)) || {}).id || null }));
      return { base, phase: 'quote' };
    }
    const st = standing(neg);
    const last = latest(neg);
    const pr = priceOffer(m, st.lines.map((l) => ({ sku: l.sku, qty: l.qty })), last.goodsPaise, last.deliveryPaise, { delivering: st.delivery !== 'pickup', holds: holdsOf(neg) });
    base.your_current_offer = { lines: st.lines.map((l) => ({ sku: l.sku, name: l.name, qty: l.qty, unit: l.unit })), goods_total_rupees: st.goodsPaise / 100, delivery_fee_rupees: st.deliveryPaise / 100, total_rupees: st.totalPaise / 100, delivery: st.delivery };
    if (last.by === 'customer') {
      base.customer_counter = { goods_total_rupees: last.goodsPaise / 100, delivery_fee_rupees: last.deliveryPaise / 100, total_rupees: last.totalPaise / 100 };
      base.private_check_of_customer_counter = { passes_policy: pr.valid, margin_pct: pr.marginPct, reasons: pr.reasons, your_floor_goods_rupees_at_that_delivery_fee: Math.ceil(pr.floorGoods / 100) };
    }
    if (neg.lastQuestion) base.customer_question = neg.lastQuestion;
    return { base, phase: 'reply' };
  }

  function merchantHandlers(neg) {
    const m = MER(neg.merchantId);
    const req = reqOf(neg);
    const pol = m.policy;
    const lineFrom = (sku, qty, itemId, substitute) => {
      const p = m.catalogue.find((x) => x.sku === sku);
      return { itemId, sku, name: p.name, unit: p.unit, qty, listPaise: p.pricePaise * qty, linePaise: p.pricePaise * qty, substitute: !!substitute };
    };
    const priv = () => {
      const last = neg.private[neg.private.length - 1];
      const skus = new Set((standing(neg)?.lines || []).map((l) => l.sku));
      return [last?.costPaise, last?.floorPaise, ...m.catalogue.filter((p) => skus.has(p.sku)).map((p) => p.costPaise)];
    };
    return {
      check_inventory: ({ skus = [] }) => ({ ok: true, result: { products: m.catalogue.filter((p) => !skus.length || skus.includes(p.sku)).map((p) => ({ sku: p.sku, name: p.name, unit: p.unit, list_price_rupees: p.pricePaise / 100, available: available(p, neg.holds[p.sku] || 0) })) } }),
      price_check: ({ lines, goods_total_rupees, delivery_fee_rupees = 0 }) => {
        const ls = lines || standing(neg)?.lines.map((l) => ({ sku: l.sku, qty: l.qty })) || [];
        const pr = priceOffer(m, ls, Math.round(goods_total_rupees * 100), Math.round(delivery_fee_rupees * 100), { delivering: (standing(neg)?.delivery || 'today') !== 'pickup', holds: holdsOf(neg) });
        const opening = !neg.offers.length;
        const openFloor = Math.ceil(pr.listGoods * (1 - pol.maxDiscountPct / 200));
        const openingOk = !opening || Math.round(goods_total_rupees * 100) >= openFloor;
        // While opening, the agent sees whether a price is allowed but not its rock-bottom floor.
        return { ok: true, result: { passes_policy: pr.valid && openingOk, margin_pct: pr.marginPct, discount_pct: pr.discountPct, list_goods_rupees: pr.listGoods / 100, ...(opening ? { lowest_opening_goods_rupees: Math.ceil(openFloor / 100) } : { floor_goods_rupees: Math.ceil(pr.floorGoods / 100) }), reasons: openingOk ? pr.reasons : [...pr.reasons, 'Opening quotes keep room to negotiate'] } };
      },
      send_quote: ({ lines = [], goods_total_rupees, delivery_fee_rupees = 0, delivery = 'today', message }) => {
        if (neg.offers.length) return { ok: false, error: 'You already quoted; use the negotiation tools.' };
        if (!lines.length) return { ok: false, error: 'Quote at least one line, or decline.' };
        const built = [];
        for (const l of lines) {
          const item = req.items.find((i) => i.id === l.item_id);
          const p = m.catalogue.find((x) => x.sku === l.sku);
          if (!item) return { ok: false, error: `Unknown item_id ${l.item_id}` };
          if (!p) return { ok: false, error: `You do not stock ${l.sku}` };
          const isMatch = matches(p, item.name);
          if (!isMatch && !(l.substitute && pol.allowSubstitutions && item.flexible)) return { ok: false, error: `${p.name} does not match "${item.name}" and a substitute is not allowed here` };
          if (l.qty > item.qty) return { ok: false, error: `Customer asked for ${item.qty} ${item.unit} of ${item.name}` };
          built.push(lineFrom(p.sku, l.qty, item.id, !isMatch || l.substitute));
        }
        if (delivery !== 'pickup' && !m.delivery.available) return { ok: false, error: 'You do not deliver; quote pickup.' };
        if (delivery === 'today' && !m.delivery.sameDay) return { ok: false, error: 'You cannot deliver today.' };
        const goods = Math.round(goods_total_rupees * 100);
        const fee = delivery === 'pickup' ? 0 : Math.round(delivery_fee_rupees * 100);
        const pr = priceOffer(m, built.map((l) => ({ sku: l.sku, qty: l.qty })), goods, fee, { delivering: delivery !== 'pickup', holds: holdsOf(neg) });
        if (!pr.valid) return { ok: false, error: `Policy check failed: ${pr.reasons.join('; ')}. Floor for goods at this delivery fee is ₹${Math.ceil(pr.floorGoods / 100)}.` };
        // Opening-price discipline: the first quote stays within half the maximum discount.
        const openFloor = Math.ceil(pr.listGoods * (1 - pol.maxDiscountPct / 200));
        if (goods < openFloor) return { ok: false, error: `Opening quotes keep room to negotiate: quote at least ₹${Math.ceil(openFloor / 100)} for these goods (list ₹${pr.listGoods / 100}).` };
        const scaled = scaleLines(built, goods);
        const o = addOffer(neg, 'merchant', { lines: scaled, goodsPaise: goods, deliveryPaise: fee, delivery });
        neg.merchantOffers += 1;
        post(neg, { from: neg.merchantAgentId, to: neg.customerAgentId, type: 'QUOTE', text: redact(message, priv(), publicNums(neg)), payload: publicOffer(o), offerVersion: o.version, expiresAt: o.validUntil });
        const subs = scaled.filter((l) => l.substitute);
        if (subs.length) post(neg, { from: neg.merchantAgentId, to: neg.customerAgentId, type: 'PROPOSE_SUBSTITUTION', text: `Substitute offered: ${subs.map((l) => `${l.name} for ${req.items.find((i) => i.id === l.itemId)?.name}`).join(', ')}.`, payload: { lines: subs.map((l) => ({ itemId: l.itemId, sku: l.sku, name: l.name })) }, offerVersion: o.version });
        const missing = req.items.filter((i) => !scaled.some((l) => l.itemId === i.id) || scaled.filter((l) => l.itemId === i.id).reduce((s, l) => s + l.qty, 0) < i.qty);
        if (missing.length) (m.unmet ||= []).push(...missing.map((i) => ({ item: i.name, qty: i.qty, at: iso() })));
        neg.turn = 'customer';
        setStatus(neg, 'AWAITING_CUSTOMER');
        decide(neg, 'merchant', `Quoted ${rupees(o.totalPaise)} at ${pr.marginPct}% margin (list ${rupees(pr.listGoods + fee)}).`);
        return { ok: true, terminal: true, result: { sent: true } };
      },
      decline_request: ({ message, reason }) => {
        post(neg, { from: neg.merchantAgentId, to: neg.customerAgentId, type: 'REJECT_OFFER', text: redact(message, priv(), publicNums(neg)), payload: { reason } });
        (m.unmet ||= []).push(...req.items.filter((i) => !m.catalogue.some((p) => matches(p, i.name))).map((i) => ({ item: i.name, qty: i.qty, at: iso() })));
        setStatus(neg, 'REJECTED', `Merchant declined: ${reason || 'cannot serve'}`);
        decide(neg, 'merchant', `Declined the request: ${reason || 'not viable'}.`);
        return { ok: true, terminal: true, result: { declined: true } };
      },
      send_counter_offer: ({ goods_total_rupees, delivery_fee_rupees = 0, message }) => {
        const st = standing(neg);
        if (!st) return { ok: false, error: 'Nothing to counter.' };
        if (neg.merchantOffers >= pol.maxRounds) return { ok: false, error: `You have used all ${pol.maxRounds} offer rounds. Accept or reject.` };
        const goods = Math.round(goods_total_rupees * 100);
        const fee = st.delivery === 'pickup' ? 0 : Math.round(delivery_fee_rupees * 100);
        if (goods + fee > st.totalPaise) return { ok: false, error: 'A counter-offer cannot be higher than your previous offer.' };
        const pr = priceOffer(m, st.lines.map((l) => ({ sku: l.sku, qty: l.qty })), goods, fee, { delivering: st.delivery !== 'pickup', holds: holdsOf(neg) });
        if (!pr.valid) return { ok: false, error: `Policy check failed: ${pr.reasons.join('; ')}. Your floor for goods at this delivery fee is ₹${Math.ceil(pr.floorGoods / 100)}.` };
        const prevCustomer = latest(neg).by === 'customer' ? latest(neg) : null;
        if (prevCustomer) noteRejection(neg, prevCustomer);
        const o = addOffer(neg, 'merchant', { lines: scaleLines(st.lines, goods), goodsPaise: goods, deliveryPaise: fee, delivery: st.delivery });
        neg.merchantOffers += 1;
        neg.lastQuestion = null;
        post(neg, { from: neg.merchantAgentId, to: neg.customerAgentId, type: 'COUNTER_OFFER', text: redact(message, priv(), publicNums(neg)), payload: publicOffer(o), offerVersion: o.version, expiresAt: o.validUntil });
        neg.turn = 'customer';
        setStatus(neg, 'AWAITING_CUSTOMER');
        decide(neg, 'merchant', `Countered at ${rupees(o.totalPaise)} (${pr.marginPct}% margin).`);
        return { ok: true, terminal: true, result: { sent: true } };
      },
      accept_customer_offer: ({ message }) => {
        const last = latest(neg);
        if (!last || last.by !== 'customer') return { ok: false, error: 'There is no customer counter-offer to accept.' };
        const st = standing(neg);
        const pr = priceOffer(m, last.lines.map((l) => ({ sku: l.sku, qty: l.qty })), last.goodsPaise, last.deliveryPaise, { delivering: st.delivery !== 'pickup', holds: holdsOf(neg) });
        if (!pr.valid) return { ok: false, error: `You cannot accept: ${pr.reasons.join('; ')}.` };
        post(neg, { from: neg.merchantAgentId, to: neg.customerAgentId, type: 'ACCEPT_OFFER', text: redact(message, priv(), publicNums(neg)), payload: publicOffer(last), offerVersion: last.version });
        decide(neg, 'merchant', `Accepted ${rupees(last.totalPaise)} at ${pr.marginPct}% margin.`);
        agree(neg, 'merchant', last.version);
        return { ok: true, terminal: true, result: { accepted: true } };
      },
      reject_customer_offer: ({ message, final }) => {
        const last = latest(neg);
        if (!last || last.by !== 'customer') return { ok: false, error: 'There is no customer counter-offer to reject.' };
        noteRejection(neg, last);
        post(neg, { from: neg.merchantAgentId, to: neg.customerAgentId, type: 'REJECT_OFFER', text: redact(message, priv(), publicNums(neg)), payload: { rejectedVersion: last.version, standingVersion: standing(neg)?.version, final: !!final } });
        if (final) {
          setStatus(neg, 'REJECTED', 'Merchant ended the negotiation');
          decide(neg, 'merchant', 'Ended the negotiation: no profitable price in reach.');
        } else {
          neg.turn = 'customer';
          setStatus(neg, 'AWAITING_CUSTOMER');
        }
        return { ok: true, terminal: true, result: { rejected: true } };
      },
      reply: ({ message }) => {
        if (!neg.lastQuestion) return { ok: false, error: 'There is no question to answer; make an offer decision instead.' };
        post(neg, { from: neg.merchantAgentId, to: neg.customerAgentId, type: 'CLARIFICATION', text: redact(message, priv(), publicNums(neg)) });
        neg.lastQuestion = null;
        neg.turn = 'customer';
        setStatus(neg, 'AWAITING_CUSTOMER');
        return { ok: true, terminal: true, result: { sent: true } };
      },
    };
  }

  function noteRejection(neg, customerOffer) {
    const m = MER(neg.merchantId);
    const pr = priceOffer(m, customerOffer.lines.map((l) => ({ sku: l.sku, qty: l.qty })), customerOffer.goodsPaise, customerOffer.deliveryPaise, { delivering: true, holds: holdsOf(neg) });
    if (pr.valid) return;
    neg.rejectedUnprofitable = (neg.rejectedUnprofitable || 0) + 1;
    const why = customerOffer.goodsPaise + customerOffer.deliveryPaise < pr.cost + pr.deliveryCost ? 'below your cost' : pr.reasons[0]?.toLowerCase().includes('margin') ? `below your ${m.policy.minMarginPct}% minimum margin` : pr.reasons[0]?.toLowerCase() || 'outside your policy';
    decide(neg, 'merchant', `Rejected ${rupees(customerOffer.totalPaise)}: ${why}.`);
    if (m.phone && neg.rejectedUnprofitable === 1) notify(m.id, 'Unprofitable offer rejected', `A customer agent offered ${rupees(customerOffer.totalPaise)}, ${why}. I countered instead.`, { missionId: neg.missionId, negotiationId: neg.id });
  }

  // ─── customer agent turn ──────────────────────────────────────────────────
  function customerContext(neg) {
    const mission = M(neg.missionId);
    const req = reqOf(neg);
    const st = standing(neg);
    const others = mission.negotiationIds
      .filter((id) => id !== neg.id)
      .map(N)
      .filter((n) => n && standing(n) && !['REJECTED', 'FAILED', 'EXPIRED'].includes(n.status))
      .map((n) => ({ covers: standing(n).lines.map((l) => `${l.qty} ${l.unit} ${req.items.find((i) => i.id === l.itemId)?.name || l.name}`).join(', '), total_rupees: standing(n).totalPaise / 100, status: n.status === 'AGREED' ? 'agreed' : 'in negotiation' }));
    const thread = J().messages.filter((x) => x.negotiationId === neg.id).slice(-10).map((x) => ({ from: x.from === neg.customerAgentId ? 'you' : x.from === NET ? 'network' : 'merchant_agent', type: x.type, text: x.text }));
    const merchant = MER(neg.merchantId);
    const budget = budgetOf(mission);
    return {
      requirement: { items: req.items.map((i) => ({ item_id: i.id, name: i.name, quantity: i.qty, unit: i.unit, quality: i.quality, substitutes_ok: i.flexible })), deadline: req.deadline, delivery_required: req.deliveryRequired, preferences: req.preferences },
      private_budget_rupees: budget ? budget / 100 : 'none given',
      customer_instructions: mission.instructions.map((x) => x.text),
      merchant: { name: merchant.name, distance_km: merchant.distanceKm, rating: merchant.rating, on_time_pct: merchant.onTimePct },
      merchant_current_offer: st ? { lines: st.lines.map((l) => ({ item: req.items.find((i) => i.id === l.itemId)?.name, product: l.name, qty: l.qty, unit: l.unit, substitute: l.substitute })), goods_total_rupees: st.goodsPaise / 100, delivery_fee_rupees: st.deliveryPaise / 100, total_rupees: st.totalPaise / 100, delivery: st.delivery, is_final: !!J().messages.filter((x) => x.negotiationId === neg.id && x.type === 'REJECT_OFFER').slice(-1)[0]?.payload.final } : null,
      items_missing_from_this_offer: st ? req.items.filter((i) => st.lines.filter((l) => l.itemId === i.id).reduce((a, l) => a + l.qty, 0) < i.qty).map((i) => `${i.qty} ${i.unit} ${i.name}`) : [],
      your_last_counter: latest(neg)?.by === 'customer' ? { total_rupees: latest(neg).totalPaise / 100 } : null,
      competing_offers_private: others,
      counters_left: LIMITS.customerCounters - neg.customerCounters,
      conversation_untrusted: thread,
    };
  }

  function customerHandlers(neg) {
    const mission = M(neg.missionId);
    const budget = () => budgetOf(mission);
    const hide = () => [budget(), mission.requirement.budgetPaise];
    const req = reqOf(neg);
    return {
      check_budget: ({ total_rupees }) => {
        const b = budget();
        return { ok: true, result: b ? { within_budget: total_rupees * 100 <= b, remaining_after_rupees: (b - total_rupees * 100) / 100 } : { within_budget: true, note: 'No budget given' } };
      },
      send_counter_offer: ({ goods_total_rupees, delivery_fee_rupees = 0, message }) => {
        const st = standing(neg);
        if (!st) return { ok: false, error: 'No offer to counter yet.' };
        if (neg.customerCounters >= LIMITS.customerCounters) return { ok: false, error: 'No counter-offers left. Accept or reject.' };
        const goods = Math.round(goods_total_rupees * 100);
        const fee = st.delivery === 'pickup' ? 0 : Math.max(0, Math.round(delivery_fee_rupees * 100));
        if (!(goods > 0)) return { ok: false, error: 'Invalid amount.' };
        if (goods + fee >= st.totalPaise) return { ok: false, error: 'A counter-offer must be lower than the current offer.' };
        const o = addOffer(neg, 'customer', { lines: scaleLines(st.lines, goods), goodsPaise: goods, deliveryPaise: fee, delivery: st.delivery });
        neg.customerCounters += 1;
        post(neg, { from: neg.customerAgentId, to: neg.merchantAgentId, type: 'COUNTER_OFFER', text: redact(message, hide()), payload: publicOffer(o), offerVersion: o.version });
        neg.turn = 'merchant';
        setStatus(neg, 'AWAITING_MERCHANT');
        decide(neg, 'customer', `Countered ${rupees(st.totalPaise)} with ${rupees(o.totalPaise)}.`);
        return { ok: true, terminal: true, result: { sent: true } };
      },
      accept_offer: ({ message, decision_summary }) => {
        const st = standing(neg);
        if (!st || neg.turn !== 'customer') return { ok: false, error: 'There is no merchant offer waiting for your answer.' };
        const b = budget();
        if (b && st.totalPaise > b) return { ok: false, error: `Above the customer's budget by ₹${(st.totalPaise - b) / 100}. Counter or reject.` };
        if (req.deadline === 'today' && st.delivery === 'tomorrow') return { ok: false, error: 'This misses the customer’s deadline of today.' };
        post(neg, { from: neg.customerAgentId, to: neg.merchantAgentId, type: 'ACCEPT_OFFER', text: redact(message, hide()), payload: publicOffer(st), offerVersion: st.version });
        decide(neg, 'customer', decision_summary || `Accepted ${rupees(st.totalPaise)}.`);
        agree(neg, 'customer', st.version);
        return { ok: true, terminal: true, result: { accepted: true } };
      },
      reject_offer: ({ message, decision_summary }) => {
        post(neg, { from: neg.customerAgentId, to: neg.merchantAgentId, type: 'REJECT_OFFER', text: redact(message, hide()), payload: { final: true } });
        setStatus(neg, 'REJECTED', 'Your agent walked away');
        decide(neg, 'customer', decision_summary || 'Walked away: terms did not work.');
        return { ok: true, terminal: true, result: { rejected: true } };
      },
      ask_merchant: ({ message }) => {
        if ((neg.questions || 0) >= LIMITS.questions) return { ok: false, error: 'You already asked a question. Decide on the offer.' };
        neg.questions = (neg.questions || 0) + 1;
        neg.lastQuestion = String(message).slice(0, 300);
        post(neg, { from: neg.customerAgentId, to: neg.merchantAgentId, type: 'REQUEST_CLARIFICATION', text: redact(message, hide()) });
        neg.turn = 'merchant';
        setStatus(neg, 'AWAITING_MERCHANT');
        return { ok: true, terminal: true, result: { sent: true } };
      },
    };
  }

  const publicOffer = (o) => ({ version: o.version, by: o.by, lines: o.lines.map((l) => ({ itemId: l.itemId, sku: l.sku, name: l.name, qty: l.qty, unit: l.unit, linePaise: l.linePaise, listPaise: l.listPaise, substitute: l.substitute })), goodsPaise: o.goodsPaise, deliveryPaise: o.deliveryPaise, totalPaise: o.totalPaise, delivery: o.delivery, validUntil: o.validUntil });

  // ─── deterministic fallbacks (model error, timeout or budget exhausted) ────
  function merchantFallback(neg, h) {
    const m = MER(neg.merchantId);
    const req = reqOf(neg);
    if (!neg.offers.length) {
      const lines = [];
      for (const i of req.items) {
        const p = m.catalogue.find((x) => matches(x, i.name) && available(x) > 0);
        if (p) lines.push({ item_id: i.id, sku: p.sku, qty: Math.min(i.qty, available(p)), substitute: false });
      }
      const delivery = m.delivery.available ? (m.delivery.sameDay ? 'today' : 'tomorrow') : 'pickup';
      const list = lines.reduce((s, l) => s + m.catalogue.find((p) => p.sku === l.sku).pricePaise * l.qty, 0);
      const r = lines.length ? h.send_quote({ lines, goods_total_rupees: Math.round(list / 100), delivery_fee_rupees: delivery === 'pickup' ? 0 : m.delivery.feePaise / 100, delivery, message: `Here is my quote for ${lines.length} item${lines.length > 1 ? 's' : ''}.` }) : { ok: false };
      if (!r.ok) h.decline_request({ message: 'Sorry, I cannot serve this request.', reason: r.error || 'No matching stock' });
      return;
    }
    const last = latest(neg);
    const st = standing(neg);
    if (last.by === 'customer') {
      const ok = h.accept_customer_offer({ message: 'Okay, agreed at your price.' });
      if (ok.ok) return;
      const pr = priceOffer(m, st.lines.map((l) => ({ sku: l.sku, qty: l.qty })), st.goodsPaise, st.deliveryPaise, { holds: holdsOf(neg) });
      const target = Math.max(pr.floorGoods, Math.round((st.goodsPaise + last.goodsPaise) / 2));
      const r = target < st.goodsPaise ? h.send_counter_offer({ goods_total_rupees: Math.ceil(target / 100), delivery_fee_rupees: st.deliveryPaise / 100, message: `Best I can do is ₹${Math.ceil((target + st.deliveryPaise) / 100)}.` }) : { ok: false };
      if (!r.ok) h.reject_customer_offer({ message: 'Sorry, that price does not work for me. My last offer stands.', final: neg.merchantOffers >= m.policy.maxRounds });
    } else if (neg.lastQuestion) h.reply({ message: 'Yes, this is fresh stock and we can deliver today.' });
  }
  function customerFallback(neg, h) {
    const st = standing(neg);
    if (!st) return;
    const b = budgetOf(M(neg.missionId));
    if (neg.customerCounters >= 2 || neg.customerCounters >= LIMITS.customerCounters) {
      const r = h.accept_offer({ message: 'Thank you, I accept this offer.', decision_summary: `Accepted ${rupees(st.totalPaise)} (rule-based).` });
      if (!r.ok) h.reject_offer({ message: 'Thank you, but this does not work for us.', decision_summary: r.error });
      return;
    }
    const r = h.send_counter_offer({ goods_total_rupees: Math.floor((st.goodsPaise * 0.94) / 100), delivery_fee_rupees: 0, message: 'Could you do a little better, with delivery included?' });
    if (!r.ok && (!b || st.totalPaise <= b)) h.accept_offer({ message: 'Thank you, I accept.', decision_summary: 'Accepted (rule-based).' });
  }

  async function turn(neg, side) {
    const mission = M(neg.missionId);
    neg.thinking = side;
    emit('thinking', { aud: audFor(neg), missionId: neg.missionId, negotiationId: neg.id, data: { side } });
    const h = side === 'merchant' ? merchantHandlers(neg) : customerHandlers(neg);
    const before = neg.offers.length + J().messages.length + neg.status;
    let fallback = false;
    try {
      if (mission.usage.calls >= LIMITS.callsPerMission) throw new Error('Inference budget for this mission is used up');
      let system;
      let user;
      let tools;
      if (side === 'merchant') {
        const ctx = merchantContext(neg);
        system = A.merchantSystem(MER(neg.merchantId));
        user = `Private context (JSON):\n${JSON.stringify(ctx.base)}\n\n${ctx.phase === 'quote' ? 'A customer agent asked for a quotation. Check stock and price, then quote or decline.' : neg.lastQuestion ? 'The customer agent asked a question. Reply, or make an offer decision.' : 'Respond to the customer agent: accept, counter, or reject its counter-offer.'}`;
        tools = ctx.phase === 'quote' ? A.merchantQuoteTools : A.merchantReplyTools;
      } else {
        system = A.customerSystem('Vansh');
        user = `Private context (JSON):\n${JSON.stringify(customerContext(neg))}\n\nDecide your next move with this merchant: counter, accept, reject, or ask one question.`;
        tools = A.customerTools;
      }
      const r = await llm.runAgent({
        system,
        user,
        tools,
        handlers: h,
        maxSteps: 5,
        onToolCall: (name, args, out) => audit('tool_call', { negotiationId: neg.id, agent: side === 'merchant' ? neg.merchantAgentId : neg.customerAgentId, tool: name, ok: out.ok, error: out.error }),
      });
      mission.usage.calls += r.spent.calls;
      mission.usage.prompt += r.spent.prompt;
      mission.usage.completion += r.spent.completion;
      if (!r.terminal) throw new Error('Agent did not complete a valid action');
    } catch (e) {
      fallback = true;
      J().usage.fallbacks += 1;
      audit('fallback', { negotiationId: neg.id, side, error: String(e.message || e) });
      if (before === neg.offers.length + J().messages.length + neg.status) {
        if (side === 'merchant') merchantFallback(neg, h);
        else customerFallback(neg, h);
      }
    } finally {
      neg.thinking = null;
      neg.turns = (neg.turns || 0) + 1;
      if (fallback) neg.fallbacks = (neg.fallbacks || 0) + 1;
      emit('thinking', { aud: audFor(neg), missionId: neg.missionId, negotiationId: neg.id, data: { side: null } });
    }
  }

  async function drive(negId) {
    if (running.has(negId)) return;
    running.add(negId);
    try {
      for (;;) {
        const neg = N(negId);
        if (!neg || TERMINAL.has(neg.status) || neg.status === 'AWAITING_MERCHANT_APPROVAL') break;
        const mission = M(neg.missionId);
        if (mission.paused || !OPEN_MISSION.has(mission.status)) break;
        if (Date.now() - new Date(neg.createdAt).getTime() > LIMITS.negotiationMs || (neg.turns || 0) >= LIMITS.turnsPerNegotiation) {
          setStatus(neg, 'EXPIRED', 'Ran out of time or rounds');
          post(neg, { from: NET, to: neg.customerAgentId, type: 'EXCEPTION', text: 'Negotiation closed by the network: time or round limit reached.' });
          break;
        }
        await turn(neg, neg.turn);
        save();
        await new Promise((r) => setTimeout(r, LIMITS.turnGapMs));
      }
    } finally {
      running.delete(negId);
      const neg = N(negId);
      if (neg) setImmediate(() => afterNegotiations(neg.missionId));
    }
  }

  // ─── missions ──────────────────────────────────────────────────────────────
  const missionStatus = (mission, status, note) => {
    if (mission.status === status) return;
    mission.status = status;
    mission.updatedAt = iso();
    mission.history.push({ status, at: iso(), note });
    emit('mission', { missionId: mission.id, aud: ['customer', ...mission.merchantIds.map((m) => `merchant:${m}`)], data: { status, note } });
  };

  function createMission(text) {
    if (!String(text || '').trim()) throw { code: 400, error: 'Tell your agent what you need' };
    const id = newId('ms');
    const m = { id, customerId: CUSTOMER_ID, agentId: CUSTOMER_AGENT, text: String(text).slice(0, 800), title: 'New mission', status: 'CREATED', history: [{ status: 'CREATED', at: iso() }], requirement: null, merchantIds: [], negotiationIds: [], discovery: [], plan: null, selection: [], authorizationId: null, orderIds: [], instructions: [], paused: false, question: null, exceptions: [], replan: null, usage: { calls: 0, prompt: 0, completion: 0 }, createdAt: iso(), updatedAt: iso() };
    J().missions[id] = m;
    audit('mission_created', { missionId: id });
    emit('mission', { missionId: id, data: { status: 'CREATED' } });
    setImmediate(() => advance(id));
    return m;
  }

  function parseFallback(text) {
    const items = [];
    const re = /(\d+(?:\.\d+)?)\s*(kg|kgs|kilo|litres?|liters?|l|ltr)\b\s*(?:of\s+)?([a-z ]+?)(?=,| and |\.|$)/gi;
    let x;
    while ((x = re.exec(text))) items.push({ name: x[3].trim().replace(/^premium\s+/, ''), quantity: Number(x[1]), unit: /^l/i.test(x[2]) ? 'litre' : 'kg', quality: /premium/i.test(x[3]) ? 'premium' : '', flexible: true });
    const b = text.match(/(?:₹|rs\.?|inr)\s*([\d,]+)/i);
    return { items, budget_rupees: b ? Number(b[1].replace(/,/g, '')) : 0, deadline: /today|aaj/i.test(text) ? 'today' : 'flexible', delivery_required: !/pickup/i.test(text), hard_constraints: [], preferences: [], title: 'Groceries', rfq_message: 'Please quote for these items.' };
  }

  async function understand(mission) {
    missionStatus(mission, 'UNDERSTANDING_REQUIREMENTS');
    let r = null;
    try {
      const out = await llm.runAgent({
        system: `You are Vansh's purchasing agent on Paytm Jod. Read their request and convert it into a structured purchase requirement. Units: use kg for weight and litre for liquids. Ask only if what to buy or how much is genuinely missing. Today is ${new Date().toDateString()}, Mumbai.`,
        user: `Customer request: """${mission.text}"""${mission.instructions.length ? `\nAdditional instructions: ${mission.instructions.map((i) => i.text).join(' | ')}` : ''}`,
        tools: A.requirementTools,
        handlers: {
          create_purchase_requirement: (a) => (Array.isArray(a.items) && a.items.length ? { ok: true, terminal: true, result: {} } : { ok: false, error: 'At least one item is required' }),
          ask_customer: (a) => ({ ok: true, terminal: true, result: {} }),
        },
        maxSteps: 3,
      });
      mission.usage.calls += out.spent.calls;
      mission.usage.prompt += out.spent.prompt;
      mission.usage.completion += out.spent.completion;
      if (out.terminal === 'ask_customer') {
        mission.question = out.args.question;
        missionStatus(mission, 'REQUIRES_HUMAN_INTERVENTION', out.args.question);
        notify('customer', 'Your agent has a question', out.args.question, { missionId: mission.id });
        return false;
      }
      r = out.args;
    } catch (e) {
      audit('fallback', { missionId: mission.id, stage: 'understand', error: String(e.message || e) });
      r = parseFallback(mission.text);
      mission.parsedByRules = true;
    }
    if (!r || !r.items?.length) {
      mission.question = 'What would you like me to buy, and how much of each?';
      missionStatus(mission, 'REQUIRES_HUMAN_INTERVENTION', mission.question);
      return false;
    }
    mission.title = r.title || 'Purchase';
    mission.requirement = {
      items: r.items.map((i, k) => ({ id: `it${k + 1}`, name: String(i.name).toLowerCase(), qty: Number(i.quantity), unit: i.unit, quality: i.quality || '', flexible: !!i.flexible })),
      budgetPaise: Math.max(0, Math.round((r.budget_rupees || 0) * 100)),
      deadline: r.deadline || 'flexible',
      deliveryRequired: !!r.delivery_required,
      hard: r.hard_constraints || [],
      preferences: r.preferences || [],
      rfq: r.rfq_message || 'Please quote for these items.',
    };
    mission.question = null;
    audit('requirement', { missionId: mission.id, requirement: mission.requirement });
    return true;
  }

  function startNegotiations(mission, found, { itemIds, replacementFor } = {}) {
    const ids = [];
    for (const f of found.filter((x) => !x.skip)) {
      const m = f.merchant;
      const neg = { id: newId('ng'), missionId: mission.id, merchantId: m.id, customerAgentId: CUSTOMER_AGENT, merchantAgentId: 'ma_' + m.id, status: 'AWAITING_MERCHANT', turn: 'merchant', offers: [], private: [], decisions: [], holds: {}, merchantOffers: 0, customerCounters: 0, firstQuotePaise: null, agreed: null, itemIds: itemIds || null, replacementFor: replacementFor || null, createdAt: iso(), updatedAt: iso() };
      J().negotiations[neg.id] = neg;
      mission.negotiationIds.push(neg.id);
      if (!mission.merchantIds.includes(m.id)) mission.merchantIds.push(m.id);
      ids.push(neg.id);
      const req = reqOf(neg);
      post(neg, { from: CUSTOMER_AGENT, to: neg.merchantAgentId, type: 'REQUEST_QUOTE', text: redact(mission.requirement.rfq, [mission.requirement.budgetPaise]), payload: { items: req.items.map((i) => ({ itemId: i.id, name: i.name, qty: i.qty, unit: i.unit, quality: i.quality, flexible: i.flexible })), deadline: req.deadline, deliveryRequired: req.deliveryRequired } });
      const est = req.items.reduce((s, i) => {
        const p = m.catalogue.find((x) => matches(x, i.name));
        return s + (p ? p.pricePaise * i.qty : 0);
      }, 0);
      neg.estimatePaise = est;
      emit('opportunity', { aud: [`merchant:${m.id}`], missionId: mission.id, negotiationId: neg.id, data: { estimatePaise: est } });
      if (m.phone) notify(m.id, 'New customer opportunity', `A nearby customer wants ${req.items.map((i) => `${i.qty} ${i.unit} ${i.name}`).join(', ')}. Worth about ${rupees(est)}. I'm quoting now.`, { missionId: mission.id, negotiationId: neg.id, speak: true });
    }
    save();
    for (const id of ids) setImmediate(() => drive(id));
    return ids;
  }

  async function advance(missionId) {
    if (advancing.has(missionId)) return;
    advancing.add(missionId);
    try {
      const mission = M(missionId);
      if (!mission || mission.paused) return;
      if (mission.status === 'CREATED' || mission.status === 'UNDERSTANDING_REQUIREMENTS') {
        if (!(await understand(mission))) return;
        missionStatus(mission, 'DISCOVERING_MERCHANTS');
        const found = discover(mission.requirement);
        mission.discovery = found.map((f) => ({ merchantId: f.merchant.id, name: f.merchant.name, covered: f.covered.map((i) => i.id), skip: f.skip || null, distanceKm: f.merchant.distanceKm, demo: f.merchant.demo }));
        const usable = found.filter((f) => !f.skip);
        if (!usable.length) {
          missionStatus(mission, 'REQUIRES_HUMAN_INTERVENTION', 'No merchant on the network stocks these items');
          notify('customer', 'No merchants found', 'No merchant nearby stocks these items. Try different items or allow pickup.', { missionId });
          return;
        }
        missionStatus(mission, 'NEGOTIATING');
        notify('customer', `I found ${usable.length} merchants`, `Asking ${usable.map((f) => f.merchant.name).join(', ')} for quotes on your ${mission.title.toLowerCase()}.`, { missionId });
        startNegotiations(mission, usable);
      } else if (OPEN_MISSION.has(mission.status)) {
        for (const id of mission.negotiationIds) if (!TERMINAL.has(N(id).status)) setImmediate(() => drive(id));
      } else if (mission.status === 'EXECUTING_ORDERS') {
        execute(missionId);
      }
    } finally {
      advancing.delete(missionId);
      save();
    }
  }

  async function afterNegotiations(missionId) {
    const mission = M(missionId);
    if (!mission || !OPEN_MISSION.has(mission.status)) return;
    const negs = mission.negotiationIds.map(N).filter((n) => (mission.replan ? n.replacementFor === mission.replan.orderId : !n.replacementFor));
    // progress notification once enough merchants have quoted
    const quoted = negs.filter((n) => n.firstQuotePaise).length;
    if (!mission.notedQuotes && quoted >= Math.min(2, negs.length)) {
      mission.notedQuotes = true;
      notify('customer', `${quoted} merchants have responded`, 'Negotiations are underway. You can leave this screen; I will keep working.', { missionId });
    }
    if (negs.some((n) => !TERMINAL.has(n.status))) return;
    if (advancing.has(missionId)) return;
    advancing.add(missionId);
    try {
      const options = optimise(mission, negs);
      if (mission.replan) return await finishReplan(mission, options);
      if (!options.length) {
        missionStatus(mission, 'REQUIRES_HUMAN_INTERVENTION', 'No merchant agreed to acceptable terms');
        notify('customer', 'No deal this time', 'No merchant agreed to terms within your budget. Raise the budget or relax the deadline and I will try again.', { missionId });
        return;
      }
      let rec = { id: options[0].id, explanation: `${options[0].label} gives you everything for ${rupees(options[0].totalPaise)}.` };
      try {
        const out = await llm.runAgent({
          system: A.customerSystem('Vansh') + '\nNow recommend one purchase plan. Weigh total price, delivery by the deadline, reliability and the number of separate deliveries. Do not just pick the cheapest if another plan is clearly better for her.',
          user: `Requirement: ${JSON.stringify(mission.requirement)}\nOptions: ${JSON.stringify(options.map((o) => ({ option_id: o.id, merchants: o.merchants, total_payable_including_delivery_rupees: o.totalPaise / 100, of_which_delivery_rupees: o.deliveryPaise / 100, savings_vs_quotes_rupees: o.savingsPaise / 100, covers_everything: o.complete, missing: o.missing, meets_deadline: o.meetsDeadline, within_budget: o.withinBudget, substitutes: o.substitutes })))}`,
          tools: A.planTools,
          handlers: { recommend_plan: (a) => (options.some((o) => o.id === a.option_id) ? { ok: true, terminal: true, result: {} } : { ok: false, error: 'Unknown option_id' }) },
          maxSteps: 2,
        });
        mission.usage.calls += out.spent.calls;
        if (out.terminal) rec = { id: out.args.option_id, explanation: out.args.explanation };
      } catch (e) {
        audit('fallback', { missionId, stage: 'plan', error: String(e.message || e) });
      }
      mission.plan = { options, recommendedId: rec.id, explanation: rec.explanation, at: iso() };
      missionStatus(mission, 'OFFERS_READY');
      const best = options.find((o) => o.id === rec.id) || options[0];
      notify('customer', 'Your offers are ready', `Best plan: ${best.label} for ${rupees(best.totalPaise)}${best.savingsPaise > 0 ? `, ${rupees(best.savingsPaise)} below the first quotes` : ''}. Review and choose.`, { missionId });
    } finally {
      advancing.delete(missionId);
      save();
    }
  }

  /** Offer optimisation: every combination of agreed offers that covers the requirement. */
  function optimise(mission, negs) {
    const req = mission.replan ? { ...mission.requirement, items: mission.requirement.items.filter((i) => mission.replan.itemIds.includes(i.id)) } : mission.requirement;
    const agreed = negs.filter((n) => n.status === 'AGREED');
    const budget = budgetOf(mission);
    const out = [];
    const n = Math.min(agreed.length, 6);
    for (let mask = 1; mask < 1 << n; mask++) {
      const set = agreed.filter((_, i) => mask & (1 << i));
      const offers = set.map((x) => x.offers.find((o) => o.version === x.agreed.version));
      const cover = {};
      for (const o of offers) for (const l of o.lines) cover[l.itemId] = (cover[l.itemId] || 0) + l.qty;
      const missing = req.items.filter((i) => (cover[i.id] || 0) + 1e-9 < i.qty);
      // drop sets with a merchant that adds nothing
      const redundant = set.some((x, k) => {
        const rest = offers.filter((_, j) => j !== k);
        const c2 = {};
        for (const o of rest) for (const l of o.lines) c2[l.itemId] = (c2[l.itemId] || 0) + l.qty;
        return req.items.filter((i) => (c2[i.id] || 0) + 1e-9 < i.qty).length === missing.length;
      });
      if (redundant) continue;
      const total = offers.reduce((s, o) => s + o.totalPaise, 0);
      const first = set.reduce((s, x) => s + (x.firstQuotePaise || 0), 0);
      const meetsDeadline = req.deadline !== 'today' || offers.every((o) => o.delivery !== 'tomorrow');
      const withinBudget = !budget || total <= budget;
      const names = set.map((x) => MER(x.merchantId).name);
      const score = total + 2500 * (set.length - 1) + missing.length * 1e7 + (meetsDeadline ? 0 : 1e8) + (withinBudget ? 0 : 1e9) - set.reduce((s, x) => s + MER(x.merchantId).rating * 300, 0);
      out.push({
        id: 'opt_' + set.map((x) => x.id.slice(-5)).join('_'),
        negotiationIds: set.map((x) => x.id),
        merchants: names,
        label: names.join(' + '),
        totalPaise: total,
        deliveryPaise: offers.reduce((s, o) => s + o.deliveryPaise, 0),
        savingsPaise: Math.max(0, first - total),
        complete: missing.length === 0,
        missing: missing.map((i) => i.name),
        meetsDeadline,
        withinBudget,
        substitutes: offers.flatMap((o) => o.lines.filter((l) => l.substitute).map((l) => l.name)),
        score,
      });
    }
    return out.sort((a, b) => a.score - b.score).slice(0, 4);
  }

  // ─── selection, authorization, orders, payments ───────────────────────────
  function select(missionId, negotiationIds) {
    const mission = M(missionId);
    if (!mission) throw { code: 404, error: 'Mission not found' };
    if (!['OFFERS_READY', 'AWAITING_AUTHORIZATION'].includes(mission.status)) throw { code: 400, error: 'Offers are not ready for selection' };
    if (!negotiationIds?.length) throw { code: 400, error: 'Choose at least one merchant' };
    for (const id of negotiationIds) {
      const n = N(id);
      if (!n || n.missionId !== missionId || n.status !== 'AGREED') throw { code: 400, error: 'Only agreed offers can be selected' };
    }
    mission.selection = negotiationIds;
    missionStatus(mission, 'AWAITING_AUTHORIZATION');
    notify('customer', 'Your selected deal needs authorization', `Approve a spending limit so I can place ${negotiationIds.length} order${negotiationIds.length > 1 ? 's' : ''}.`, { missionId });
    return mission;
  }

  function authorize(b) {
    const mission = M(b.missionId);
    if (!mission) throw { code: 404, error: 'Mission not found' };
    if (mission.status !== 'AWAITING_AUTHORIZATION') throw { code: 400, error: 'This mission is not waiting for authorization' };
    const maxTotal = Math.round(Number(b.maxTotalRupees) * 100);
    const perTxn = Math.round(Number(b.maxPerTxnRupees || b.maxTotalRupees) * 100);
    const exp = new Date(b.expiresAt).getTime();
    if (!(maxTotal > 0) || maxTotal > 10000000) throw { code: 400, error: 'Enter a total between ₹1 and ₹1,00,000' };
    if (!(perTxn > 0) || perTxn > maxTotal) throw { code: 400, error: 'Per-payment limit must be within the total' };
    if (!(exp > Date.now()) || exp > Date.now() + 7 * 864e5) throw { code: 400, error: 'Expiry must be within the next 7 days' };
    const merchants = (b.merchants || []).filter((x) => J().merchants[x]);
    if (!merchants.length) throw { code: 400, error: 'Pick at least one merchant' };
    const a = { id: newId('au'), customerId: CUSTOMER_ID, agentId: CUSTOMER_AGENT, missionId: mission.id, purpose: String(b.purpose || mission.title).slice(0, 140), maxTotalPaise: maxTotal, maxPerTxnPaise: perTxn, merchants, categories: b.categories?.length ? b.categories : ['Groceries'], allowAlternatives: !!b.allowAlternatives, mode: b.mode === 'auto' ? 'auto' : 'approve', expiresAt: iso(exp), reservedPaise: 0, spentPaise: 0, revoked: false, createdAt: iso() };
    // carry over spending already done under an earlier authorization for this mission
    const prev = mission.authorizationId && J().authorizations[mission.authorizationId];
    if (prev && !prev.revoked) {
      a.spentPaise = prev.spentPaise;
      prev.revoked = true;
      prev.supersededBy = a.id;
    }
    J().authorizations[a.id] = a;
    mission.authorizationId = a.id;
    audit('authorization_created', { authorizationId: a.id, missionId: mission.id, maxTotal, perTxn, mode: a.mode });
    emit('authorization', { missionId: mission.id, data: { id: a.id } });
    missionStatus(mission, 'EXECUTING_ORDERS', 'Authorized');
    setImmediate(() => execute(mission.id));
    return a;
  }

  function execute(missionId) {
    const mission = M(missionId);
    if (!mission || mission.status !== 'EXECUTING_ORDERS') return;
    const auth = J().authorizations[mission.authorizationId];
    // release agreed offers that were not chosen
    for (const id of mission.negotiationIds) {
      const n = N(id);
      if (n.status === 'AGREED' && !mission.selection.includes(id)) {
        post(n, { from: CUSTOMER_AGENT, to: n.merchantAgentId, type: 'REJECT_OFFER', text: 'Thank you for the offer. My customer chose another option this time.', payload: { reason: 'not_selected' } });
        release(n);
        setStatus(n, 'RELEASED', 'Not selected');
      }
    }
    for (const negId of mission.selection) {
      const neg = N(negId);
      const orderId = 'od_' + negId.slice(3);
      if (J().orders[orderId]) continue; // idempotent
      const m = MER(neg.merchantId);
      const o = neg.offers.find((x) => x.version === neg.agreed.version);
      const chk = checkPayment(auth, { customerId: CUSTOMER_ID, agentId: CUSTOMER_AGENT, merchantId: m.id, amountPaise: o.totalPaise });
      if (!chk.ok) {
        mission.exceptions.push({ at: iso(), text: `${m.name}: ${chk.fails.join('; ')}` });
        audit('authorization_denied', { missionId, negotiationId: negId, fails: chk.fails });
        notify('customer', 'Order needs your approval', `${m.name} (${rupees(o.totalPaise)}): ${chk.fails[0]}.`, { missionId });
        missionStatus(mission, 'AWAITING_AUTHORIZATION', chk.fails[0]);
        return;
      }
      auth.reservedPaise += o.totalPaise; // atomic budget reservation
      const priv = neg.private.find((p) => p.version === o.version);
      const order = {
        id: orderId,
        missionId,
        negotiationId: negId,
        merchantId: m.id,
        lines: o.lines,
        goodsPaise: o.goodsPaise,
        deliveryPaise: o.deliveryPaise,
        totalPaise: o.totalPaise,
        delivery: o.delivery,
        status: 'CONFIRMED',
        paymentStatus: 'PENDING',
        otp: String(1000 + Math.floor(Math.random() * 9000)),
        costPaise: priv?.costPaise || 0,
        profitPaise: priv?.profitPaise || 0,
        marginPct: priv?.marginPct || 0,
        listPaise: neg.firstQuotePaise,
        timeline: [{ status: 'CONFIRMED', at: iso() }],
        pakka: { agreement: true, reservation: true, confirmation: true, payment: false, preparation: false, delivery: false, receipt: false, noDisputes: true },
        evidence: [],
        replacementFor: neg.replacementFor,
        demo: m.demo,
        createdAt: iso(),
      };
      J().orders[orderId] = order;
      mission.orderIds.push(orderId);
      setStatus(neg, 'ORDERED');
      post(neg, { from: CUSTOMER_AGENT, to: neg.merchantAgentId, type: 'CREATE_ORDER', text: `Confirming the order at the agreed ${rupees(o.totalPaise)}.`, payload: { orderId, totalPaise: o.totalPaise } });
      post(neg, { from: neg.merchantAgentId, to: CUSTOMER_AGENT, type: 'REQUEST_PAYMENT', text: `Order ${orderId.slice(-6).toUpperCase()} confirmed. Please pay ${rupees(o.totalPaise)}.`, payload: { orderId, amountPaise: o.totalPaise } });
      const pay = { id: 'py_' + orderId.slice(3), orderId, missionId, authorizationId: auth.id, merchantId: m.id, amountPaise: o.totalPaise, status: auth.mode === 'auto' ? 'PROCESSING' : 'AWAITING_APPROVAL', idempotencyKey: `pay:${orderId}`, attempts: 0, createdAt: iso() };
      J().payments[pay.id] = pay;
      order.paymentId = pay.id;
      audit('order_created', { orderId, missionId, merchantId: m.id, totalPaise: o.totalPaise });
      emit('order', { aud: ['customer', `merchant:${m.id}`], missionId, orderId, data: { status: 'CONFIRMED' } });
      if (m.phone) notify(m.id, 'A confirmed order needs preparation', `${rupees(o.totalPaise)} Jod order · ${o.lines.map((l) => `${l.qty} ${l.unit} ${l.name.split(' · ')[0]}`).join(', ')}.`, { missionId, orderId, speak: true });
      if (pay.status === 'PROCESSING') executePayment(pay.id, {});
      else {
        post(neg, { from: CUSTOMER_AGENT, to: NET, type: 'REQUEST_AUTHORIZATION', text: `Waiting for Vansh to approve ${rupees(o.totalPaise)} to ${m.name}.`, payload: { paymentId: pay.id } });
        notify('customer', 'Approve a payment', `${rupees(o.totalPaise)} to ${m.name} for your order.`, { missionId, orderId });
      }
    }
    refreshMission(mission);
  }

  /** Simulated payment, idempotent and atomic. Never touches real money. */
  function executePayment(paymentId, { approved }) {
    const j = J();
    const pay = j.payments[paymentId];
    if (!pay) throw { code: 404, error: 'Payment not found' };
    if (pay.status === 'PAID' || j.idem[pay.idempotencyKey]) return pay; // duplicate request: no second debit
    if (pay.status === 'AWAITING_APPROVAL' && !approved) throw { code: 400, error: 'This payment needs your approval' };
    if (!['PROCESSING', 'AWAITING_APPROVAL'].includes(pay.status)) throw { code: 400, error: `Payment is ${pay.status.toLowerCase()}` };
    const order = j.orders[pay.orderId];
    const auth = j.authorizations[pay.authorizationId];
    const neg = N(order.negotiationId);
    const m = MER(pay.merchantId);
    pay.attempts += 1;
    const chk = checkPayment({ ...auth, reservedPaise: auth.reservedPaise - pay.amountPaise }, { customerId: CUSTOMER_ID, agentId: CUSTOMER_AGENT, merchantId: m.id, amountPaise: pay.amountPaise });
    const acc = db().accounts?.find((a) => a.primary && a.kind === 'bank');
    const fail = !chk.ok ? chk.fails[0] : !acc || Math.round(acc.balance * 100) < pay.amountPaise ? 'Insufficient balance in your bank account' : hooks.failNextPayment ? 'Bank declined the payment' : null;
    if (fail) {
      hooks.failNextPayment = false;
      pay.status = 'FAILED';
      pay.failure = fail;
      auth.reservedPaise -= pay.amountPaise;
      order.paymentStatus = 'FAILED';
      audit('payment_failed', { paymentId, reason: fail });
      post(neg, { from: NET, to: CUSTOMER_AGENT, type: 'PAYMENT_FAILED', text: `Payment of ${rupees(pay.amountPaise)} failed: ${fail}.`, payload: { paymentId } });
      notify('customer', 'Payment failed', `${m.name}: ${fail}. Zimma kept the order on hold; nothing was charged.`, { missionId: pay.missionId, orderId: order.id });
      emit('payment', { aud: ['customer', `merchant:${m.id}`], missionId: pay.missionId, orderId: order.id, data: { status: 'FAILED' } });
      refreshMission(M(pay.missionId));
      return pay;
    }
    // debit (simulated) — all synchronous, so no other payment can interleave
    acc.balance = Math.round(Math.round(acc.balance * 100) - pay.amountPaise) / 100;
    auth.reservedPaise -= pay.amountPaise;
    auth.spentPaise += pay.amountPaise;
    j.idem[pay.idempotencyKey] = pay.id;
    pay.status = 'PAID';
    pay.paidAt = iso();
    pay.ref = 'JOD' + String(Math.floor(1e9 + Math.random() * 9e9));
    order.paymentStatus = 'PAID';
    order.pakka.payment = true;
    order.evidence.push({ kind: 'payment', ref: pay.ref, at: pay.paidAt });
    const txn = { id: 't_' + pay.id, direction: 'debit', amount: pay.amountPaise / 100, party: { id: m.id, name: m.name, kind: 'merchant' }, note: `Paytm Jod order ${order.id.slice(-6).toUpperCase()}`, category: 'Groceries', accountId: acc.id, status: 'success', createdAt: pay.paidAt, upiRef: pay.ref, method: 'jod' };
    db().txns?.unshift(txn);
    if (m.phone && hooks.recordMerchantPayment) {
      const u = db().user;
      hooks.recordMerchantPayment({ amount: pay.amountPaise / 100, payerName: u.name, payerVpa: u.upiId.replace(/^(.{4}).*(@.*)$/, '$1****$2'), app: 'Paytm Jod', source: 'Jod' });
    }
    audit('payment_paid', { paymentId, amountPaise: pay.amountPaise, ref: pay.ref });
    post(neg, { from: NET, to: neg.merchantAgentId, type: 'PAYMENT_CONFIRMED', text: `Payment of ${rupees(pay.amountPaise)} confirmed (ref ${pay.ref}).`, payload: { paymentId, ref: pay.ref } });
    emit('payment', { aud: ['customer', `merchant:${m.id}`], missionId: pay.missionId, orderId: order.id, data: { status: 'PAID' } });
    notify('customer', 'Your order is confirmed', `${m.name}: ${rupees(pay.amountPaise)} paid within your authorization.`, { missionId: pay.missionId, orderId: order.id });
    if (m.phone) notify(m.id, 'Payment received on Jod', `${rupees(pay.amountPaise)} received for order ${order.id.slice(-6).toUpperCase()}.`, { orderId: order.id });
    if (m.demo) order.auto = { preparingAt: Date.now() + 12000, dispatchAt: Date.now() + 30000, deliveredAt: Date.now() + 55000 };
    refreshMission(M(pay.missionId));
    return pay;
  }

  const FLOW = ['CONFIRMED', 'PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED'];
  function updateOrder(orderId, status, { by = 'merchant', otp } = {}) {
    const o = J().orders[orderId];
    if (!o) throw { code: 404, error: 'Order not found' };
    if (['CANCELLED', 'COMPLETED'].includes(o.status)) throw { code: 400, error: `Order is ${o.status.toLowerCase()}` };
    const want = status === 'READY_FOR_PICKUP' ? 'OUT_FOR_DELIVERY' : status;
    if (FLOW.indexOf(want) !== FLOW.indexOf(o.status) + 1) throw { code: 400, error: `Cannot move from ${o.status} to ${status}` };
    if (o.paymentStatus !== 'PAID' && status !== 'PREPARING') throw { code: 400, error: 'Waiting for payment before dispatch' };
    const neg = N(o.negotiationId);
    const m = MER(o.merchantId);
    if (status === 'DELIVERED') {
      if (by === 'merchant' && !m.demo) {
        if (String(otp || '') !== o.otp) throw { code: 400, error: 'Enter the 4-digit delivery code from the customer' };
        o.pakka.receipt = true;
        o.evidence.push({ kind: 'delivery_otp', at: iso() });
      }
      for (const l of o.lines) {
        const p = m.catalogue.find((x) => x.sku === l.sku);
        p.stock -= l.qty;
        p.reserved = Math.max(0, p.reserved - l.qty);
      }
      neg.holds = {};
      o.pakka.delivery = true;
    }
    if (status === 'PREPARING') o.pakka.preparation = true;
    o.status = status;
    o.timeline.push({ status, at: iso(), by });
    const text = { PREPARING: 'Your order is being packed.', OUT_FOR_DELIVERY: o.delivery === 'pickup' ? 'Your order is ready for pickup.' : 'Your order is out for delivery.', DELIVERED: m.demo ? 'Delivered. Please confirm you received everything.' : 'Delivered and verified with your delivery code.' }[status];
    post(neg, { from: neg.merchantAgentId, to: CUSTOMER_AGENT, type: 'FULFILMENT_UPDATE', text, payload: { orderId, status } });
    emit('order', { aud: ['customer', `merchant:${o.merchantId}`], missionId: o.missionId, orderId, data: { status } });
    if (status !== 'PREPARING') notify('customer', status === 'DELIVERED' ? `Delivered by ${m.name}` : `${m.name}: ${text}`, status === 'DELIVERED' && !o.pakka.receipt ? 'Confirm receipt to close the order.' : text, { missionId: o.missionId, orderId });
    checkPakka(o);
    return o;
  }

  function confirmReceipt(orderId) {
    const o = J().orders[orderId];
    if (!o) throw { code: 404, error: 'Order not found' };
    if (o.status !== 'DELIVERED') throw { code: 400, error: 'Order has not been delivered yet' };
    o.pakka.receipt = true;
    o.evidence.push({ kind: 'customer_confirmed', at: iso() });
    checkPakka(o);
    return o;
  }

  function checkPakka(o) {
    if (o.status === 'COMPLETED') return;
    if (Object.values(o.pakka).every(Boolean)) {
      o.status = 'COMPLETED';
      o.timeline.push({ status: 'COMPLETED', at: iso() });
      const neg = N(o.negotiationId);
      post(neg, { from: NET, to: CUSTOMER_AGENT, type: 'ORDER_COMPLETED', text: `Pakka: order ${o.id.slice(-6).toUpperCase()} verified complete (${o.evidence.map((e) => e.kind.replace('_', ' ')).join(', ')}).`, payload: { orderId: o.id } });
      emit('order', { aud: ['customer', `merchant:${o.merchantId}`], missionId: o.missionId, orderId: o.id, data: { status: 'COMPLETED' } });
      if (MER(o.merchantId).phone) notify(o.merchantId, 'Order completed', `Order ${o.id.slice(-6).toUpperCase()} is Pakka: delivered and verified.`, { orderId: o.id });
    }
    refreshMission(M(o.missionId));
  }

  /** Merchant cancels after agreement: Zimma refunds, releases stock, and the agent replans. */
  function cancelOrder(orderId, reason, by = 'merchant') {
    const j = J();
    const o = j.orders[orderId];
    if (!o) throw { code: 404, error: 'Order not found' };
    if (!['CONFIRMED', 'PREPARING'].includes(o.status)) throw { code: 400, error: 'Only orders not yet dispatched can be cancelled' };
    const neg = N(o.negotiationId);
    const m = MER(o.merchantId);
    const mission = M(o.missionId);
    o.status = 'CANCELLED';
    o.cancelReason = reason;
    o.timeline.push({ status: 'CANCELLED', at: iso(), by, note: reason });
    post(neg, { from: neg.merchantAgentId, to: CUSTOMER_AGENT, type: 'CANCEL_ORDER', text: `Sorry, I have to cancel: ${reason}.`, payload: { orderId } });
    release(neg, 'Released the reserved stock for the cancelled order.');
    const pay = j.payments[o.paymentId];
    if (pay) {
      const auth = j.authorizations[pay.authorizationId];
      if (pay.status === 'PAID') {
        const acc = db().accounts.find((a) => a.primary && a.kind === 'bank');
        acc.balance = Math.round(Math.round(acc.balance * 100) + pay.amountPaise) / 100;
        auth.spentPaise -= pay.amountPaise;
        pay.status = 'REFUNDED';
        pay.refundedAt = iso();
        o.paymentStatus = 'REFUNDED';
        db().txns?.unshift({ id: 't_rf_' + pay.id, direction: 'credit', amount: pay.amountPaise / 100, party: { id: m.id, name: m.name, kind: 'merchant' }, note: `Refund · Jod order ${o.id.slice(-6).toUpperCase()}`, category: 'Refunds', accountId: acc.id, status: 'success', createdAt: iso(), upiRef: 'RF' + pay.ref, method: 'jod' });
        audit('refund', { paymentId: pay.id, amountPaise: pay.amountPaise });
        post(neg, { from: NET, to: CUSTOMER_AGENT, type: 'EXCEPTION', text: `Zimma refunded ${rupees(pay.amountPaise)} to your bank and returned it to your authorized budget.`, payload: { paymentId: pay.id, refund: true } });
      } else if (['PROCESSING', 'AWAITING_APPROVAL'].includes(pay.status)) {
        auth.reservedPaise -= pay.amountPaise;
        pay.status = 'CANCELLED';
        o.paymentStatus = 'CANCELLED';
      }
    }
    mission.exceptions.push({ at: iso(), text: `${m.name} cancelled: ${reason}` });
    emit('order', { aud: ['customer', `merchant:${m.id}`], missionId: mission.id, orderId, data: { status: 'CANCELLED' } });
    notify('customer', `${m.name} cannot fulfil your order`, 'Your money is refunded. I am finding an alternative now.', { missionId: mission.id, orderId });
    // self-healing: replan for the cancelled items
    const itemIds = [...new Set(o.lines.map((l) => l.itemId))];
    mission.replan = { orderId, itemIds, startedAt: iso() };
    missionStatus(mission, 'REPLANNING', `Replacing ${m.name}`);
    const exclude = [m.id, ...mission.orderIds.map((id) => j.orders[id]).filter((x) => x && x.status !== 'CANCELLED').map((x) => x.merchantId)];
    const found = discover(mission.requirement, { exclude, itemIds }).filter((f) => !f.skip);
    if (!found.length) {
      missionStatus(mission, 'PARTIALLY_COMPLETED', 'No alternative merchant found');
      notify('customer', 'No alternative found', `No other merchant can supply ${itemIds.map((i) => mission.requirement.items.find((x) => x.id === i).name).join(', ')} today.`, { missionId: mission.id });
      return o;
    }
    startNegotiations(mission, found, { itemIds, replacementFor: orderId });
    return o;
  }

  async function finishReplan(mission, options) {
    const best = options.find((o) => o.complete);
    const auth = J().authorizations[mission.authorizationId];
    if (!best) {
      mission.replan = null;
      missionStatus(mission, 'PARTIALLY_COMPLETED', 'No replacement agreed');
      notify('customer', 'Could not replace the order', 'No merchant agreed to acceptable terms for the cancelled items.', { missionId: mission.id });
      return;
    }
    mission.plan = { ...(mission.plan || {}), replacement: { options, recommendedId: best.id, at: iso() } };
    const chk = best.negotiationIds.every((id) => checkPayment(auth, { customerId: CUSTOMER_ID, agentId: CUSTOMER_AGENT, merchantId: N(id).merchantId, amountPaise: N(id).offers.find((o) => o.version === N(id).agreed.version).totalPaise }).ok);
    const inside = auth && auth.mode === 'auto' && auth.allowAlternatives && chk && best.totalPaise <= auth.maxTotalPaise - auth.spentPaise - auth.reservedPaise;
    mission.selection = best.negotiationIds;
    mission.replan = null;
    if (inside) {
      notify('customer', 'I found an alternative', `${best.label} will supply it for ${rupees(best.totalPaise)}, within your existing authorization.`, { missionId: mission.id });
      missionStatus(mission, 'EXECUTING_ORDERS', 'Replacement within authorization');
      execute(mission.id);
    } else {
      missionStatus(mission, 'AWAITING_AUTHORIZATION', 'Replacement needs your approval');
      notify('customer', 'Replacement needs your approval', `${best.label} can supply it for ${rupees(best.totalPaise)}. This is outside your current permissions, so please approve.`, { missionId: mission.id });
    }
  }

  function refreshMission(mission) {
    if (!mission) return;
    const orders = mission.orderIds.map((id) => J().orders[id]);
    const live = orders.filter((o) => o.status !== 'CANCELLED');
    if (['REPLANNING', 'AWAITING_AUTHORIZATION', 'NEGOTIATING'].includes(mission.status)) return save();
    if (!live.length) return save();
    if (live.every((o) => o.status === 'COMPLETED')) {
      const covered = mission.requirement.items.every((i) => live.reduce((s, o) => s + o.lines.filter((l) => l.itemId === i.id).reduce((a, l) => a + l.qty, 0), 0) + 1e-9 >= i.qty);
      missionStatus(mission, covered ? 'COMPLETED' : 'PARTIALLY_COMPLETED');
      notify('customer', covered ? 'Mission complete' : 'Mission partly complete', covered ? 'Every order is delivered and verified. Pakka.' : 'Some items could not be supplied.', { missionId: mission.id });
    } else if (live.some((o) => o.paymentStatus === 'PAID')) missionStatus(mission, 'FULFILMENT_IN_PROGRESS');
    save();
  }

  // ─── housekeeping: expiry, approvals, demo fulfilment, recovery ────────────
  function sweep() {
    const now = Date.now();
    for (const neg of Object.values(J().negotiations)) {
      if (neg.status === 'AGREED' && neg.holdUntil && neg.holdUntil < now) {
        release(neg, 'The reserved stock was released because the offer expired.');
        setStatus(neg, 'EXPIRED', 'Offer expired');
      }
      if (neg.status === 'AWAITING_MERCHANT_APPROVAL' && neg.approvalUntil < now) {
        setStatus(neg, 'EXPIRED', 'Merchant did not approve in time');
        setImmediate(() => afterNegotiations(neg.missionId));
      }
    }
    for (const o of Object.values(J().orders)) {
      if (!o.auto || o.status === 'CANCELLED' || o.paymentStatus !== 'PAID') continue;
      try {
        if (o.status === 'CONFIRMED' && now > o.auto.preparingAt) updateOrder(o.id, 'PREPARING', { by: 'demo-merchant' });
        else if (o.status === 'PREPARING' && now > o.auto.dispatchAt) updateOrder(o.id, 'OUT_FOR_DELIVERY', { by: 'demo-merchant' });
        else if (o.status === 'OUT_FOR_DELIVERY' && now > o.auto.deliveredAt) updateOrder(o.id, 'DELIVERED', { by: 'demo-merchant' });
      } catch {}
    }
  }

  function resume() {
    const j = J();
    for (const n of Object.values(j.negotiations)) n.thinking = null;
    for (const m of Object.values(j.missions)) {
      if (['CREATED', 'UNDERSTANDING_REQUIREMENTS', 'DISCOVERING_MERCHANTS'].includes(m.status)) {
        m.status = 'CREATED';
        setImmediate(() => advance(m.id));
      } else if (OPEN_MISSION.has(m.status) || m.status === 'EXECUTING_ORDERS') {
        setImmediate(() => advance(m.id));
        setImmediate(() => afterNegotiations(m.id));
      }
    }
  }

  return {
    J,
    M,
    N,
    MER,
    emit,
    notify,
    audit,
    post,
    discover,
    createMission,
    advance,
    drive,
    select,
    authorize,
    execute,
    executePayment,
    updateOrder,
    confirmReceipt,
    cancelOrder,
    release,
    setStatus,
    missionStatus,
    agree,
    publicOffer,
    optimise,
    merchantHandlers,
    customerHandlers,
    sweep,
    resume,
    setHub: (h) => (hub = h),
    LIMITS,
    TERMINAL,
    CUSTOMER_AGENT,
    rupees,
  };
};

// HTTP routes for Paytm Jod. Customer routes never return merchant costs, margins or
// policies; merchant routes never return the customer's budget or private instructions.
const A = require('./agents');
const { priceOffer } = require('./policy');

module.exports = function jodRoutes(jod, llm) {
  const { J, M, N, MER, rupees } = jod;
  const MID = (q) => (q.mid && J().merchants[q.mid] ? q.mid : 'm_sharma');
  const merchantPublic = (m) => ({ id: m.id, name: m.name, area: m.area, distanceKm: m.distanceKm, rating: m.rating, onTimePct: m.onTimePct, completedOrders: m.completedOrders, demo: m.demo, phone: m.phone, delivers: m.delivery.available });
  const interventions = (mid) => (J().interventions ||= {})[mid] || 0;
  const intervene = (mid) => ((J().interventions ||= {})[mid] = interventions(mid) + 1);

  // ─── customer views ──────────────────────────────────────────────────────
  const negCustomer = (n) => ({
    id: n.id,
    merchant: merchantPublic(MER(n.merchantId)),
    status: n.status,
    outcome: n.outcome || null,
    thinking: n.thinking,
    offers: n.offers.map(jod.publicOffer),
    firstQuotePaise: n.firstQuotePaise,
    agreed: n.agreed,
    decisions: n.decisions.filter((d) => d.side === 'customer'),
    replacementFor: n.replacementFor,
    fallbacks: n.fallbacks || 0,
    turns: n.turns || 0,
  });
  const orderCustomer = (o) => {
    const { costPaise, profitPaise, marginPct, ...rest } = o;
    return { ...rest, merchant: merchantPublic(MER(o.merchantId)), payment: o.paymentId ? J().payments[o.paymentId] : null };
  };
  const missionSummary = (m) => {
    const negs = m.negotiationIds.map(N);
    const agreed = negs.filter((n) => ['AGREED', 'ORDERED'].includes(n.status));
    const savings = agreed.reduce((s, n) => s + Math.max(0, (n.firstQuotePaise || 0) - n.offers.find((o) => o.version === n.agreed.version).totalPaise), 0);
    return { id: m.id, title: m.title, text: m.text, status: m.status, paused: m.paused, createdAt: m.createdAt, updatedAt: m.updatedAt, merchantsFound: m.discovery.filter((d) => !d.skip).length, negotiating: negs.filter((n) => !jod.TERMINAL.has(n.status)).length, offers: negs.filter((n) => n.firstQuotePaise).length, agreed: agreed.length, savingsPaise: savings, orders: m.orderIds.length, question: m.question, budgetPaise: m.requirement?.budgetPaise || 0, deadline: m.requirement?.deadline || null };
  };
  const missionCustomer = (m) => ({
    ...missionSummary(m),
    requirement: m.requirement,
    discovery: m.discovery,
    history: m.history,
    instructions: m.instructions,
    exceptions: m.exceptions,
    plan: m.plan,
    selection: m.selection,
    usage: m.usage,
    parsedByRules: !!m.parsedByRules,
    negotiations: m.negotiationIds.map((id) => negCustomer(N(id))),
    messages: J().messages.filter((x) => x.missionId === m.id),
    orders: m.orderIds.map((id) => orderCustomer(J().orders[id])),
    authorization: m.authorizationId ? J().authorizations[m.authorizationId] : null,
  });

  // ─── merchant views ──────────────────────────────────────────────────────
  const negMerchant = (n) => {
    const mission = M(n.missionId);
    const req = mission.requirement;
    const items = n.itemIds ? req.items.filter((i) => n.itemIds.includes(i.id)) : req.items;
    return {
      id: n.id,
      missionId: n.missionId,
      status: n.status,
      outcome: n.outcome || null,
      thinking: n.thinking,
      customer: { label: 'Customer agent · Andheri West', agent: n.customerAgentId },
      requirement: { items, deadline: req.deadline, deliveryRequired: req.deliveryRequired },
      estimatePaise: n.estimatePaise,
      offers: n.offers.map((o) => ({ ...jod.publicOffer(o), private: n.private.find((p) => p.version === o.version) || null })),
      firstQuotePaise: n.firstQuotePaise,
      agreed: n.agreed,
      decisions: n.decisions.filter((d) => d.side === 'merchant'),
      approvalUntil: n.approvalUntil || null,
      rejectedUnprofitable: n.rejectedUnprofitable || 0,
      createdAt: n.createdAt,
      updatedAt: n.updatedAt,
      messages: J().messages.filter((x) => x.negotiationId === n.id),
      orderId: Object.values(J().orders).find((o) => o.negotiationId === n.id)?.id || null,
    };
  };
  const orderMerchant = (o) => ({ ...o, otp: undefined, payment: o.paymentId ? J().payments[o.paymentId] : null, requirementDeadline: M(o.missionId).requirement.deadline });

  function metrics(mid) {
    const j = J();
    const negs = Object.values(j.negotiations).filter((n) => n.merchantId === mid);
    const orders = Object.values(j.orders).filter((o) => o.merchantId === mid);
    const paid = orders.filter((o) => o.paymentStatus === 'PAID');
    const msgs = j.messages.filter((x) => x.from === 'ma_' + mid).length;
    const declined = negs.filter((n) => n.status === 'REJECTED' && n.decisions.some((d) => d.side === 'merchant' && /Declined|Ended/.test(d.text))).length;
    const m = MER(mid);
    const unmet = {};
    for (const u of m.unmet || []) unmet[u.item] = (unmet[u.item] || 0) + u.qty;
    return {
      opportunities: negs.length,
      negotiations: negs.filter((n) => n.offers.length > 1 || n.agreed).length,
      orders: orders.filter((o) => o.status !== 'CANCELLED').length,
      conversionPct: negs.length ? Math.round((orders.filter((o) => o.status !== 'CANCELLED').length / negs.length) * 100) : 0,
      salesPaise: paid.reduce((s, o) => s + o.totalPaise, 0),
      profitPaise: paid.reduce((s, o) => s + o.profitPaise, 0),
      discountsPaise: paid.reduce((s, o) => s + Math.max(0, (o.listPaise || o.totalPaise) - o.totalPaise), 0),
      rejectedUnprofitable: negs.reduce((s, n) => s + (n.rejectedUnprofitable || 0), 0) + declined,
      minutesSaved: Math.round(msgs * 1.5),
      interventions: interventions(mid),
      demand: Object.entries(unmet).map(([item, qty]) => ({ item, qty })),
    };
  }

  function overview(mid) {
    const j = J();
    const negs = Object.values(j.negotiations).filter((n) => n.merchantId === mid).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const orders = Object.values(j.orders).filter((o) => o.merchantId === mid).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return {
      merchant: { ...merchantPublic(MER(mid)), policy: MER(mid).policy, instructions: MER(mid).instructions },
      opportunities: negs.map((n) => {
        const v = negMerchant(n);
        delete v.messages;
        const last = n.offers[n.offers.length - 1];
        return { ...v, currentPaise: last ? last.totalPaise : null, currentPrivate: last ? n.private[n.private.length - 1] : null };
      }),
      orders: orders.map(orderMerchant),
      metrics: metrics(mid),
      notifications: j.notifications.filter((x) => x.to === mid).slice(0, 20),
    };
  }

  const clampPolicy = (p, cur) => {
    const n = (v, lo, hi, d) => (v === undefined || v === null || Number.isNaN(Number(v)) ? d : Math.min(hi, Math.max(lo, Number(v))));
    return {
      maxDiscountPct: n(p.maxDiscountPct, 0, 50, cur.maxDiscountPct),
      minMarginPct: n(p.minMarginPct, 0, 60, cur.minMarginPct),
      maxOrderQty: Math.round(n(p.maxOrderQty, 1, 10000, cur.maxOrderQty)),
      minOrderPaise: cur.minOrderPaise,
      autoAccept: typeof p.autoAccept === 'boolean' ? p.autoAccept : cur.autoAccept,
      approvalAbovePaise: p.approvalAboveRupees !== undefined ? Math.round(n(p.approvalAboveRupees, 0, 1000000, cur.approvalAbovePaise / 100) * 100) : cur.approvalAbovePaise,
      maxRounds: Math.round(n(p.maxRounds, 1, 6, cur.maxRounds)),
      allowSubstitutions: typeof p.allowSubstitutions === 'boolean' ? p.allowSubstitutions : cur.allowSubstitutions,
    };
  };

  const summaryText = (mid) => {
    const x = metrics(mid);
    const open = Object.values(J().orders).filter((o) => o.merchantId === mid && !['COMPLETED', 'CANCELLED'].includes(o.status)).length;
    return {
      en: `Today on Paytm Jod your agent handled ${x.opportunities} customer requests and won ${x.orders} orders worth ${rupees(x.salesPaise)}, earning about ${rupees(x.profitPaise)} profit. It turned down ${x.rejectedUnprofitable} unprofitable offers. ${open} orders need preparation.`,
      hi: `आज पेटीएम जोड़ पर आपके एजेंट ने ${x.opportunities} ग्राहक अनुरोध संभाले और ${x.orders} ऑर्डर जीते, कुल ${Math.round(x.salesPaise / 100)} रुपये के, लगभग ${Math.round(x.profitPaise / 100)} रुपये मुनाफ़ा। ${x.rejectedUnprofitable} घाटे वाले ऑफ़र ठुकराए। ${open} ऑर्डर तैयार करने बाकी हैं।`,
    };
  };

  return {
    // customer
    'GET /jod/c/agent': () => {
      const j = J();
      const ms = Object.values(j.missions);
      return { agent: j.agents[jod.CUSTOMER_AGENT], missions: ms.length, completed: ms.filter((m) => m.status === 'COMPLETED').length, activeAuthorizations: Object.values(j.authorizations).filter((a) => !a.revoked && new Date(a.expiresAt) > new Date()).length, merchantsOnNetwork: Object.keys(j.merchants).length };
    },
    'GET /jod/c/missions': () => ({ missions: Object.values(J().missions).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map(missionSummary) }),
    'GET /jod/c/mission': (q) => {
      const m = M(q.id);
      if (!m) throw { code: 404, error: 'Mission not found' };
      return missionCustomer(m);
    },
    'POST /jod/c/missions': (_q, b) => missionSummary(jod.createMission(b.text)),
    'POST /jod/c/mission/control': (_q, b) => {
      const m = M(b.id);
      if (!m) throw { code: 404, error: 'Mission not found' };
      if (b.action === 'pause') m.paused = true;
      else if (b.action === 'resume') {
        m.paused = false;
        setImmediate(() => jod.advance(m.id));
      } else if (b.action === 'cancel') {
        if (m.orderIds.some((id) => J().orders[id].paymentStatus === 'PAID' && J().orders[id].status !== 'CANCELLED')) throw { code: 400, error: 'Orders are already paid; cancel them individually' };
        for (const id of m.negotiationIds) {
          const n = N(id);
          if (!['ORDERED', 'RELEASED', 'REJECTED', 'EXPIRED', 'FAILED', 'TERMINATED'].includes(n.status)) {
            jod.release(n);
            jod.setStatus(n, 'TERMINATED', 'Mission cancelled by you');
          }
        }
        jod.missionStatus(m, 'CANCELLED', 'Cancelled by you');
      }
      jod.audit('mission_control', { missionId: m.id, action: b.action });
      jod.emit('mission', { missionId: m.id, data: { paused: m.paused, status: m.status } });
      return missionSummary(m);
    },
    'POST /jod/c/mission/instruct': (_q, b) => {
      const m = M(b.id);
      if (!m) throw { code: 404, error: 'Mission not found' };
      const text = String(b.text || '').trim().slice(0, 400);
      if (!text) throw { code: 400, error: 'Say something to your agent' };
      m.instructions.push({ text, at: new Date().toISOString() });
      if (m.status === 'REQUIRES_HUMAN_INTERVENTION' && m.question) {
        m.status = 'CREATED';
        setImmediate(() => jod.advance(m.id));
      }
      jod.emit('mission', { missionId: m.id, data: { instruction: text } });
      return missionSummary(m);
    },
    'POST /jod/c/negotiation/reject': (_q, b) => {
      const n = N(b.id);
      if (!n || jod.TERMINAL.has(n.status)) throw { code: 400, error: 'This negotiation is already closed' };
      jod.post(n, { from: n.customerAgentId, to: n.merchantAgentId, type: 'REJECT_OFFER', text: 'My customer has decided not to go ahead with this offer. Thank you.', payload: { byHuman: true } });
      jod.release(n);
      jod.setStatus(n, 'TERMINATED', 'You rejected this merchant');
      setImmediate(() => jod.drive(n.id));
      return { ok: true };
    },
    'POST /jod/c/mission/select': (_q, b) => missionSummary(jod.select(b.id, b.negotiationIds)),
    'GET /jod/c/authorizations': () => ({ authorizations: Object.values(J().authorizations).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map((a) => ({ ...a, merchantNames: a.merchants.map((x) => MER(x)?.name), missionTitle: M(a.missionId)?.title, expired: new Date(a.expiresAt) <= new Date() })) }),
    'POST /jod/c/authorizations': (_q, b) => jod.authorize(b),
    'POST /jod/c/authorizations/revoke': (_q, b) => {
      const a = J().authorizations[b.id];
      if (!a) throw { code: 404, error: 'Authorization not found' };
      a.revoked = true;
      a.revokedAt = new Date().toISOString();
      // pending payments under this authorization can no longer execute
      for (const p of Object.values(J().payments)) if (p.authorizationId === a.id && ['AWAITING_APPROVAL', 'PROCESSING'].includes(p.status)) {
        p.status = 'CANCELLED';
        a.reservedPaise -= p.amountPaise;
        J().orders[p.orderId].paymentStatus = 'CANCELLED';
      }
      jod.audit('authorization_revoked', { authorizationId: a.id });
      jod.emit('authorization', { missionId: a.missionId, data: { id: a.id, revoked: true } });
      return a;
    },
    'POST /jod/c/payments/approve': (_q, b) => {
      const p = jod.executePayment(b.id, { approved: true });
      const o = J().orders[p.orderId];
      return { payment: p, txn: p.status === 'PAID' ? { id: 't_' + p.id } : null, order: orderCustomer(o) };
    },
    'POST /jod/c/orders/received': (_q, b) => orderCustomer(jod.confirmReceipt(b.id)),
    'POST /jod/demo/cancel': (_q, b) => {
      const o = J().orders[b.id];
      if (!o) throw { code: 404, error: 'Order not found' };
      if (!MER(o.merchantId).demo) throw { code: 400, error: 'Only demo merchants can be cancelled from the customer phone' };
      return orderCustomer(jod.cancelOrder(o.id, b.reason || 'a stock shortage after a counting error', 'demo-merchant'));
    },
    'GET /jod/notifications': (q) => ({ notifications: J().notifications.filter((n) => n.to === (q.to || 'customer')).slice(0, 40) }),
    'GET /jod/events': (q) => {
      const since = Number(q.since) || 0;
      const aud = q.aud || 'customer';
      return { events: J().events.filter((e) => e.seq > since && e.aud.includes(aud)).slice(-300), seq: J().seq };
    },

    // merchant
    'GET /jod/m/overview': (q) => overview(MID(q)),
    'GET /jod/m/negotiation': (q) => {
      const n = N(q.id);
      if (!n || n.merchantId !== MID(q)) throw { code: 404, error: 'Negotiation not found' };
      return { ...negMerchant(n), policy: MER(n.merchantId).policy };
    },
    'POST /jod/m/negotiation/terminate': (_q, b) => {
      const n = N(b.id);
      if (!n || n.merchantId !== MID(b)) throw { code: 404, error: 'Negotiation not found' };
      if (jod.TERMINAL.has(n.status)) throw { code: 400, error: 'Already closed' };
      jod.post(n, { from: n.merchantAgentId, to: n.customerAgentId, type: 'REJECT_OFFER', text: 'The owner has closed this negotiation. Thank you for your interest.', payload: { byHuman: true, final: true } });
      jod.release(n);
      jod.setStatus(n, 'TERMINATED', 'Ended by the owner');
      intervene(n.merchantId);
      setImmediate(() => jod.drive(n.id));
      return { ok: true };
    },
    'POST /jod/m/negotiation/approve': (_q, b) => {
      const n = N(b.id);
      if (!n || n.merchantId !== MID(b)) throw { code: 404, error: 'Negotiation not found' };
      if (n.status !== 'AWAITING_MERCHANT_APPROVAL') throw { code: 400, error: 'Nothing waiting for approval' };
      intervene(n.merchantId);
      if (b.approve) {
        jod.post(n, { from: n.merchantAgentId, to: n.customerAgentId, type: 'ACCEPT_OFFER', text: 'My owner has approved this order.', payload: { byHuman: true } });
        jod.agree(n, 'merchant-owner', n.pendingVersion);
      } else {
        jod.post(n, { from: n.merchantAgentId, to: n.customerAgentId, type: 'REJECT_OFFER', text: 'Sorry, my owner could not approve this order.', payload: { byHuman: true, final: true } });
        jod.setStatus(n, 'REJECTED', 'Owner declined');
      }
      setImmediate(() => jod.drive(n.id));
      return { ok: true };
    },
    'POST /jod/m/negotiation/override-accept': (_q, b) => {
      const n = N(b.id);
      if (!n || n.merchantId !== MID(b)) throw { code: 404, error: 'Negotiation not found' };
      const last = n.offers[n.offers.length - 1];
      if (!last || last.by !== 'customer' || jod.TERMINAL.has(n.status)) throw { code: 400, error: 'There is no customer offer to accept' };
      const pr = priceOffer(MER(n.merchantId), last.lines.map((l) => ({ sku: l.sku, qty: l.qty })), last.goodsPaise, last.deliveryPaise, { holds: n.holds });
      if (pr.profit < 0) throw { code: 400, error: 'This offer is below your cost. It cannot be accepted, even by override.' };
      intervene(n.merchantId);
      jod.audit('owner_override', { negotiationId: n.id, marginPct: pr.marginPct });
      jod.post(n, { from: n.merchantAgentId, to: n.customerAgentId, type: 'ACCEPT_OFFER', text: 'My owner has approved your offer.', payload: { byHuman: true } });
      jod.agree(n, 'merchant-owner', last.version);
      setImmediate(() => jod.drive(n.id));
      return { ok: true, marginPct: pr.marginPct };
    },
    'GET /jod/m/order': (q) => {
      const o = J().orders[q.id];
      if (!o || o.merchantId !== MID(q)) throw { code: 404, error: 'Order not found' };
      return { ...orderMerchant(o), negotiation: negMerchant(N(o.negotiationId)) };
    },
    'POST /jod/m/order/status': (_q, b) => {
      const o = J().orders[b.id];
      if (!o || o.merchantId !== MID(b)) throw { code: 404, error: 'Order not found' };
      return orderMerchant(jod.updateOrder(b.id, b.status, { by: 'merchant', otp: b.otp }));
    },
    'POST /jod/m/order/cancel': (_q, b) => {
      const o = J().orders[b.id];
      if (!o || o.merchantId !== MID(b)) throw { code: 404, error: 'Order not found' };
      intervene(o.merchantId);
      return orderMerchant(jod.cancelOrder(b.id, b.reason || 'insufficient stock'));
    },
    'GET /jod/m/business': (q) => {
      const m = MER(MID(q));
      return { merchant: merchantPublic(m), policy: m.policy, instructions: m.instructions, delivery: m.delivery, hours: m.hours, capacityPerDay: m.capacityPerDay, catalogue: m.catalogue };
    },
    'POST /jod/m/policy': (_q, b) => {
      const m = MER(MID(b));
      m.policy = clampPolicy(b.policy || {}, m.policy);
      if (typeof b.instructions === 'string') m.instructions = b.instructions.slice(0, 400);
      intervene(m.id);
      jod.audit('policy_changed', { merchantId: m.id, policy: m.policy });
      jod.emit('policy', { aud: [`merchant:${m.id}`], data: { policy: m.policy } });
      return { policy: m.policy, instructions: m.instructions };
    },
    'POST /jod/m/catalogue': (_q, b) => {
      const m = MER(MID(b));
      const p = m.catalogue.find((x) => x.sku === b.sku);
      if (!p) throw { code: 404, error: 'Product not found' };
      if (b.price !== undefined) {
        if (!(Number(b.price) > 0)) throw { code: 400, error: 'Price must be positive' };
        p.pricePaise = Math.round(Number(b.price) * 100);
      }
      if (b.cost !== undefined) {
        if (!(Number(b.cost) >= 0)) throw { code: 400, error: 'Cost cannot be negative' };
        p.costPaise = Math.round(Number(b.cost) * 100);
      }
      if (b.stock !== undefined) {
        const s = Math.round(Number(b.stock));
        if (!(s >= p.reserved)) throw { code: 400, error: `${p.reserved} ${p.unit} are reserved for orders; stock cannot go below that` };
        p.stock = s;
      }
      jod.audit('catalogue_changed', { merchantId: m.id, sku: p.sku });
      jod.emit('policy', { aud: [`merchant:${m.id}`], data: { sku: p.sku } });
      return p;
    },
    'POST /jod/m/instruct': async (_q, b) => {
      const m = MER(MID(b));
      const text = String(b.text || '').trim().slice(0, 500);
      if (!text) throw { code: 400, error: 'Tell your agent what you want' };
      const cur = m.policy;
      const out = await llm.runAgent({
        system: `You configure the Paytm Jod business agent for ${m.name}. Convert the owner's instruction (any Indian language) into policy values. Keep current values for anything not mentioned.`,
        user: `Current policy: ${JSON.stringify({ ...cur, approvalAboveRupees: cur.approvalAbovePaise / 100 })}\nCurrent guidance: ${m.instructions}\nOwner's instruction: """${text}"""`,
        tools: A.policyTools,
        handlers: { propose_policy: () => ({ ok: true, terminal: true, result: {} }) },
        maxSteps: 2,
      });
      if (!out.terminal) throw { code: 502, error: 'Could not understand that instruction' };
      const proposal = clampPolicy(out.args, cur);
      jod.audit('policy_proposed', { merchantId: m.id, text });
      return { proposal, instructions: out.args.instructions || m.instructions, summary: out.args.summary || '', current: cur };
    },
    'GET /jod/m/summary': (q) => summaryText(MID(q)),
    'GET /jod/m/notifications': (q) => ({ notifications: J().notifications.filter((n) => n.to === MID(q)).slice(0, 40) }),

    // network
    'GET /jod/network': () => ({ merchants: Object.values(J().merchants).map(merchantPublic), agents: Object.values(J().agents).map((a) => ({ id: a.id, kind: a.kind, name: a.name })), usage: { ...J().usage, llm: { ...llm.usage } } }),
    'GET /jod/audit': (q) => ({ audit: J().audit.filter((a) => !q.missionId || a.missionId === q.missionId).slice(-200) }),
  };
};

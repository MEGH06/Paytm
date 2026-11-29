// Policy engine: deterministic checks for merchant pricing, stock, customer budgets and
// spending authorizations. Agents can propose anything; only what passes here is executed.

const STOP = new Set(['kg', 'kgs', 'litre', 'litres', 'liter', 'l', 'ltr', 'pack', 'packet', 'of', 'and', 'the', 'premium', 'fresh', 'good', 'quality', 'best', 'pure', 'refined', 'organic', 'cooking', 'edible', 'loose', 'some', 'any']);
const tokens = (s) => String(s).toLowerCase().replace(/[^a-zऀ-ॿ ]/g, ' ').split(/\s+/).filter((t) => t.length > 1 && !STOP.has(t));

/** Does a catalogue product satisfy a requested item name? */
function matches(product, itemName) {
  const hay = (product.name + ' ' + product.tags.join(' ')).toLowerCase();
  const t = tokens(itemName);
  return t.length > 0 && t.every((w) => hay.includes(w));
}

const available = (p, ownHold = 0) => p.stock - p.reserved + ownHold;

/**
 * Price an offer for a merchant. lines: [{sku, qty}]. Returns the full picture, including
 * private cost and margin (never sent to the customer side).
 */
function priceOffer(merchant, lines, goodsPaise, deliveryPaise, { delivering = true, holds = {} } = {}) {
  const pol = merchant.policy;
  const reasons = [];
  let listGoods = 0;
  let cost = 0;
  let minPriceSum = 0;
  for (const l of lines) {
    const p = merchant.catalogue.find((x) => x.sku === l.sku);
    if (!p) {
      reasons.push(`Unknown product ${l.sku}`);
      continue;
    }
    if (!(l.qty > 0)) reasons.push(`Quantity for ${p.name} must be positive`);
    if (l.qty > pol.maxOrderQty) reasons.push(`${p.name}: ${l.qty} exceeds the maximum order quantity of ${pol.maxOrderQty}`);
    if (l.qty > available(p, holds[p.sku] || 0)) reasons.push(`${p.name}: only ${available(p, holds[p.sku] || 0)} ${p.unit} available`);
    listGoods += p.pricePaise * l.qty;
    cost += p.costPaise * l.qty;
    minPriceSum += (p.minPricePaise || 0) * l.qty;
  }
  const deliveryCost = delivering && merchant.delivery.available ? merchant.delivery.costPaise : 0;
  const revenue = goodsPaise + deliveryPaise;
  const profit = revenue - cost - deliveryCost;
  const margin = revenue > 0 ? profit / revenue : -1;
  const discount = listGoods > 0 ? 1 - goodsPaise / listGoods : 0;
  // Lowest goods price that satisfies every rule at this delivery fee.
  const floorByMargin = Math.ceil((cost + deliveryCost) / (1 - pol.minMarginPct / 100)) - deliveryPaise;
  const floorByDiscount = Math.ceil(listGoods * (1 - pol.maxDiscountPct / 100));
  const floorGoods = Math.max(floorByMargin, floorByDiscount, minPriceSum, cost);
  if (goodsPaise < cost) reasons.push('Below cost');
  else if (margin < pol.minMarginPct / 100 - 1e-9) reasons.push(`Margin ${(margin * 100).toFixed(1)}% is below the minimum ${pol.minMarginPct}%`);
  if (discount > pol.maxDiscountPct / 100 + 1e-9) reasons.push(`Discount ${(discount * 100).toFixed(1)}% exceeds the maximum ${pol.maxDiscountPct}%`);
  if (goodsPaise > listGoods) reasons.push('Price is above the list price');
  if (minPriceSum && goodsPaise < minPriceSum) reasons.push('Below the minimum selling price');
  if (pol.minOrderPaise && revenue < pol.minOrderPaise) reasons.push(`Below the minimum order value of ₹${pol.minOrderPaise / 100}`);
  if (deliveryPaise < 0) reasons.push('Delivery fee cannot be negative');
  return { valid: reasons.length === 0, reasons, listGoods, cost, deliveryCost, profit, marginPct: Math.round(margin * 1000) / 10, discountPct: Math.round(discount * 1000) / 10, floorGoods, revenue };
}

/** Scale an offer's lines so their sum equals a new goods total (integer paise). */
function scaleLines(lines, goodsPaise) {
  const base = lines.reduce((s, l) => s + l.linePaise, 0) || 1;
  let acc = 0;
  return lines.map((l, i) => {
    const v = i === lines.length - 1 ? goodsPaise - acc : Math.round((l.linePaise * goodsPaise) / base);
    acc += v;
    return { ...l, linePaise: v };
  });
}

/** Validate a payment against a spending authorization. Pure: no state changes. */
function checkPayment(auth, { customerId, agentId, merchantId, amountPaise, category = 'Groceries' }, now = Date.now()) {
  const fails = [];
  if (!auth) return { ok: false, fails: ['No spending authorization'] };
  if (auth.customerId !== customerId) fails.push('Authorization belongs to another customer');
  if (auth.agentId !== agentId) fails.push('Authorization was not granted to this agent');
  if (auth.revoked) fails.push('Authorization was revoked');
  if (new Date(auth.expiresAt).getTime() <= now) fails.push('Authorization has expired');
  if (!auth.merchants.includes(merchantId) && !auth.allowAlternatives) fails.push('Merchant is not in the authorized list');
  if (auth.categories.length && !auth.categories.includes(category)) fails.push(`Category ${category} is not authorized`);
  if (amountPaise > auth.maxPerTxnPaise) fails.push(`₹${amountPaise / 100} exceeds the per-payment limit of ₹${auth.maxPerTxnPaise / 100}`);
  if (auth.spentPaise + auth.reservedPaise + amountPaise > auth.maxTotalPaise) fails.push(`Would exceed the authorized total: ₹${(auth.maxTotalPaise - auth.spentPaise - auth.reservedPaise) / 100} left`);
  if (!(amountPaise > 0) || !Number.isInteger(amountPaise)) fails.push('Invalid amount');
  return { ok: fails.length === 0, fails };
}

module.exports = { matches, priceOffer, scaleLines, checkPayment, available, tokens };

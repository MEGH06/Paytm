// Indian number formatting and dates.

export function inr(n: number, opts: { paise?: boolean; sign?: boolean } = {}): string {
  const neg = n < 0;
  const abs = Math.abs(n);
  const hasPaise = opts.paise ?? !Number.isInteger(abs);
  const [whole, frac] = abs.toFixed(hasPaise ? 2 : 0).split('.');
  const last3 = whole.slice(-3);
  const rest = whole.slice(0, -3);
  const grouped = rest ? rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + last3 : last3;
  const sign = neg ? '- ' : opts.sign ? '+ ' : '';
  return `${sign}₹${grouped}${frac ? '.' + frac : ''}`;
}

const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve',
  'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

function two(n: number): string {
  if (n < 20) return ones[n];
  return (tens[Math.floor(n / 10)] + (n % 10 ? ' ' + ones[n % 10] : '')).trim();
}
function three(n: number): string {
  const h = Math.floor(n / 100);
  const r = n % 100;
  return [h ? ones[h] + ' Hundred' : '', r ? two(r) : ''].filter(Boolean).join(' ');
}

/** "Rupees Ten Thousand Only" in the Indian system (lakh, crore). */
export function inrWords(n: number): string {
  const v = Math.floor(Math.abs(n));
  if (v === 0) return '';
  const crore = Math.floor(v / 1e7);
  const lakh = Math.floor((v % 1e7) / 1e5);
  const thousand = Math.floor((v % 1e5) / 1e3);
  const rest = v % 1e3;
  const parts = [
    crore ? two(crore) + ' Crore' : '',
    lakh ? two(lakh) + ' Lakh' : '',
    thousand ? two(thousand) + ' Thousand' : '',
    rest ? three(rest) : '',
  ].filter(Boolean);
  return `Rupees ${parts.join(' ')} Only`;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October',
  'November', 'December'];

export function time12(d: Date): string {
  let h = d.getHours();
  const m = d.getMinutes();
  const ap = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${h}:${String(m).padStart(2, '0')} ${ap}`;
}

function sameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

/** "Today, 5:10 PM" / "Yesterday, 10:50 AM" / "24 Nov, 6:22 PM" */
export function when(iso: string | Date): string {
  const d = typeof iso === 'string' ? new Date(iso) : iso;
  const now = new Date();
  const y = new Date(now);
  y.setDate(now.getDate() - 1);
  if (sameDay(d, now)) return `Today, ${time12(d)}`;
  if (sameDay(d, y)) return `Yesterday, ${time12(d)}`;
  return `${d.getDate()} ${MONTHS[d.getMonth()]}, ${time12(d)}`;
}

/** "16 Dec 2025" */
export function dateLabel(iso: string | Date): string {
  const d = typeof iso === 'string' ? new Date(iso) : iso;
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

/** "Today, 29 Nov" style label used on merchant screens. */
export function dayLabel(iso: string | Date): string {
  const d = typeof iso === 'string' ? new Date(iso) : iso;
  const now = new Date();
  const prefix = sameDay(d, now) ? 'Today, ' : '';
  return `${prefix}${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

export function monthLabel(iso: string | Date): string {
  const d = typeof iso === 'string' ? new Date(iso) : iso;
  return `${MONTHS_LONG[d.getMonth()]} ${d.getFullYear()}`;
}

export function initials(name: string): string {
  const p = name.replace(/[^A-Za-z ]/g, ' ').trim().split(/\s+/);
  if (p.length === 0 || !p[0]) return '?';
  return ((p[0][0] || '') + (p.length > 1 ? p[p.length - 1][0] : '')).toUpperCase();
}

export function hashIndex(s: string, n: number): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h % n;
}

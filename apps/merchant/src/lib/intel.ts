// Response shapes of the merchant intelligence routes in server/intel.js.
import type { BandPoint, Condition } from '@paytm-clone/ui';

export type MExpense = { id: string; title: string; amount: number; day: number; date: string; kind: string; status: 'due' | 'paid'; deferred: boolean; creditable?: boolean };
export type Intervention = { id: string; title: string; body: string; effect: string; cost: string; suitability: 'good' | 'ok' | 'last'; done?: boolean; route?: string };
export type Udhaar = { id: string; name: string; amount: number; days: number; phone: string };

export type BizWeather = {
  condition: Condition;
  headline: string;
  sub: string;
  bank: number;
  unsettled: number;
  today: number;
  series: BandPoint[];
  revenue: (BandPoint & { festive: boolean })[];
  expenses: MExpense[];
  shortfall: { day: number; date: string; amount: number; expected: boolean; confidence: string; text: string; factors: { label: string; amount: number; date: string }[] } | null;
  interventions: Intervention[];
  avgDaily: number;
  trendPct: number;
  forecastTotal: number;
  bestDay: string;
  slowDay: string;
  udhaar: Udhaar[];
  assumptions: string[];
};

export type BizHealth = {
  score: number;
  band: string;
  components: { id: string; label: string; score: number; detail: string }[];
  strengths: string[];
  watch: string[];
  alerts: { id: string; tone: 'warn' | 'info'; title: string; body: string; route: string }[];
  monthlySales: number;
};

export type LoanReadiness = {
  readiness: number;
  eligible: number;
  comfortable: number;
  avgDaily: number;
  slowDay: number;
  checks: { label: string; ok: boolean; detail: string; route?: string }[];
  options: { amount: number; daily: number; share: number; verdict: 'comfortable' | 'stretch' | 'risky' }[];
  disclaimer: string;
};

export type Tax = {
  annualised: number;
  gst: { threshold: number; registered: boolean; monthsToThreshold: number; status: string; text: string; composition: string };
  incomeTax: { scheme: string; text: string; profit: number; advance: string };
  tds: { text: string; applies: boolean };
  calendar: { date: string; title: string; note: string }[];
  schemes: { id: string; name: string; what: string; fit: string; action: string }[];
  note: string;
};

export type ShopInsurance = {
  stockValue: number;
  fixtures: number;
  gaps: { id: string; title: string; cover: string; premium: number; per: string; why: string; severity: 'high' | 'medium' | 'low' }[];
  stockEstimate: string;
  affordability: string;
};

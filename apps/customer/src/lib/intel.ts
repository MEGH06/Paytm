// Response shapes of the intelligence routes in server/intel.js.
import type { BandPoint, Condition } from '@paytm-clone/ui';

export type MoneyEvent = {
  id: string;
  base: string;
  date: string;
  day: number;
  title: string;
  amount: number;
  direction: 'in' | 'out';
  kind: string;
  category: string;
  certainty: 'fixed' | 'estimated' | 'likely' | 'uncertain';
  status: 'due' | 'paid' | 'expected';
  payable?: boolean;
  note?: string;
  minDue?: number;
  prob?: number;
  lateBy?: number;
  mandateId?: string;
};

export type Shortfall = {
  date: string;
  day: number;
  amount: number;
  range: [number, number];
  confidence: 'High' | 'Medium' | 'Low';
  expected: boolean;
  text: string;
  factors: { label: string; amount: number; date?: string; kind: 'out' | 'in' | 'spend'; note?: string }[];
};

export type WeatherAction = {
  id: string;
  title: string;
  body: string;
  effect: string;
  cost: string;
  suitability: 'good' | 'ok' | 'last';
  kind: string;
  route?: string;
  done?: boolean;
};

export type Weather = {
  asOf: string;
  horizon: number;
  condition: Condition;
  headline: string;
  sub: string;
  liquid: number;
  accounts: { id: string; short: string; bank: string; balance: number }[];
  series: BandPoint[];
  events: MoneyEvent[];
  shortfall: Shortfall | null;
  actions: WeatherAction[];
  mode: 'auto' | 'normal' | 'careful' | 'saver';
  recommendedMode: 'normal' | 'careful' | 'saver';
  modes: { id: 'normal' | 'careful' | 'saver'; label: string; text: string; spendMul: number }[];
  runway: { days: number; perMonth: number; text: string };
  emergency: { target: number; current: number; months: number; weekly: number; text: string };
  budget: { mode: string; safePerDay: number; essentialPerDay: number; untilDate: string | null; daysLeft: number; categories: { name: string; usual: number; budget: number }[]; text: string };
  subscriptions: { id: string; name: string; amount: number; frequency: string; status: string; nextDebit: string; usage: string; suggestion: string | null }[];
  spendPerDay: number;
  assumptions: string[];
  uncertainty: string[];
};

export type Afford = { verdict: 'comfortable' | 'tight' | 'wait'; text: string; baseMin: number; newMin: number; firstNegative: string | null; startAfter: string | null };

export type Gap = {
  id: string;
  title: string;
  severity: 'high' | 'medium' | 'low';
  why: string;
  suggestion: string;
  estPremium: number;
  per: 'month' | 'year';
  route: string;
  source?: { docId: string; section: string };
  question?: { id: string; q: string } | null;
};

export type Protection = {
  score: number;
  band: string;
  members: { id: string; name: string; relation: string; age: number; covered: boolean; cover: string }[];
  existing: { id: string; type: string; insurer: string; name: string; cover: string; renews: string; status: 'active' | 'expiring' | 'paused'; docId?: string }[];
  gaps: Gap[];
  affordability: Afford & { monthly: number; plan: string };
  answers: Record<string, unknown>;
};

export type Citation = { section: string; title: string; quote: string };
export type DocAnswer = { found: boolean; answer: string; citations: Citation[]; docId: string };
export type DocSummary = { id: string; kind: string; title: string; issuer: string; ref: string; pages: number; added: string; summary: string };
export type Doc = DocSummary & {
  fields: Record<string, string>;
  summary: string[];
  keyTerms: { label: string; value: string; tone: 'ok' | 'warn' | 'info' }[];
  sections: { id: string; title: string; text: string; plain: string }[];
};

export type Scenario = { id: string; label: string; bill: number };
export type Covered = Scenario & { verdict: 'covered' | 'partly' | 'waiting' | 'not'; text: string; outOfPocket: number; paidByInsurer: number; citations: Citation[] };

export type Simulation = {
  product: string;
  insight: string | null;
  amount: number;
  months: number;
  rate: number;
  fee: number;
  apr: number;
  emi: number;
  totalInterest: number;
  totalPayable: number;
  tenures: { months: number; emi: number; interest: number }[];
  emiShare: number;
  verdict: 'fits' | 'stretch' | 'risky';
  verdictText: string;
  scenarios: { id: string; label: string; note: string; minBalance: number; firstShort: string | null; ok: boolean }[];
  baseMin: number;
  creditScore: { now: number; after3m: number; after12m: number; missed: number; factors: { label: string; effect: number; detail: string }[] };
  alternatives: { title: string; detail: string; route: string | null }[];
  disclaimer: string;
};

export type TaskStage = { label: string; detail: string; state: 'done' | 'progress' | 'pending' };
export type Task = {
  id: string;
  title: string;
  summary: string;
  priority: 'high' | 'medium' | 'low';
  due?: string;
  status: 'needs-approval' | 'review' | 'snoozed' | 'done' | 'dismissed';
  confidence: string;
  why: string;
  sources: { label: string; docId?: string }[];
  willDo: string;
  wontDo: string;
  draft?: string;
  approval: { kind: 'pay' | 'send' | 'review' | 'mandate'; obligationId?: string; amount?: number; payee?: string; title?: string; to?: string; route?: string; mandateId?: string };
  stages: TaskStage[];
};
export type Assist = {
  tasks: Task[];
  open: number;
  activity: { id: string; at: string; text: string; kind: string }[];
  controls: Record<string, string | boolean>;
};
export type AskReply = { answer: string; sources: string[]; links: { label: string; route: string }[] };

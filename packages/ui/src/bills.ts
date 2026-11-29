// Bill & recharge categories (BBPS-style). One generic flow serves all of them:
// pick biller → enter number → fetch bill → pay.
import {
  Building2,
  CalendarClock,
  CarFront,
  CreditCard,
  Droplets,
  Flame,
  GraduationCap,
  Landmark,
  Lightbulb,
  Phone,
  Router,
  ShieldCheck,
  TrainFront,
  Tv,
} from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';

export type BillCategory = {
  id: string;
  label: string; // tile label
  title: string; // screen title
  Icon: LucideIcon;
  field: string; // input label
  hint: string;
  pattern: string; // regex source for validation
  keyboard: 'default' | 'number-pad';
  uppercase?: boolean;
  billing: 'Bill Payments' | 'Recharge' | 'Insurance';
};

export const BILL_CATEGORIES: BillCategory[] = [
  { id: 'electricity', label: 'Electricity', title: 'Pay Electricity Bill', Icon: Lightbulb, field: 'Service Number', hint: 'Please enter your 9 to 13 digit Service Number', pattern: '^\\d{9,13}$', keyboard: 'number-pad', billing: 'Bill Payments' },
  { id: 'dth', label: 'DTH Recharge', title: 'DTH Recharge', Icon: Tv, field: 'Subscriber ID or Registered Mobile', hint: 'Subscriber ID is printed on your set-top box', pattern: '^\\d{8,12}$', keyboard: 'number-pad', billing: 'Recharge' },
  { id: 'fastag', label: 'FASTag Recharge', title: 'FASTag Recharge', Icon: CarFront, field: 'Vehicle Number', hint: 'For example MH02AB1234', pattern: '^[A-Za-z]{2}\\d{1,2}[A-Za-z]{0,3}\\d{4}$', keyboard: 'default', uppercase: true, billing: 'Recharge' },
  { id: 'broadband', label: 'Broadband / Landline', title: 'Pay Broadband Bill', Icon: Router, field: 'Account Number', hint: 'Find it on your broadband bill', pattern: '^\\w{6,14}$', keyboard: 'default', billing: 'Bill Payments' },
  { id: 'gas-cylinder', label: 'Book Gas Cylinder', title: 'Book Gas Cylinder', Icon: Flame, field: 'LPG ID or Registered Mobile', hint: '17 digit LPG ID or 10 digit mobile number', pattern: '^(\\d{10}|\\d{17})$', keyboard: 'number-pad', billing: 'Bill Payments' },
  { id: 'piped-gas', label: 'Piped Gas', title: 'Pay Piped Gas Bill', Icon: Flame, field: 'Customer Account Number', hint: 'Also called BP number on your bill', pattern: '^\\d{8,12}$', keyboard: 'number-pad', billing: 'Bill Payments' },
  { id: 'water', label: 'Water', title: 'Pay Water Bill', Icon: Droplets, field: 'Consumer Number', hint: 'Printed at the top of your water bill', pattern: '^\\w{6,14}$', keyboard: 'default', billing: 'Bill Payments' },
  { id: 'credit-card', label: 'Credit Card Payment', title: 'Credit Card Bill Payment', Icon: CreditCard, field: 'Last 4 digits of credit card', hint: 'Demo: only the last 4 digits are used', pattern: '^\\d{4}$', keyboard: 'number-pad', billing: 'Bill Payments' },
  { id: 'loan-emi', label: 'Loan EMI', title: 'Pay Loan EMI', Icon: CalendarClock, field: 'Loan Account Number', hint: 'From your loan agreement or lender app', pattern: '^\\w{6,16}$', keyboard: 'default', billing: 'Bill Payments' },
  { id: 'municipal-tax', label: 'Municipal Tax', title: 'Pay Property Tax', Icon: Landmark, field: 'Property ID', hint: 'From your property tax bill', pattern: '^[\\w/-]{5,20}$', keyboard: 'default', billing: 'Bill Payments' },
  { id: 'education', label: 'Education Fees', title: 'Pay Education Fees', Icon: GraduationCap, field: 'Student Enrolment Number', hint: 'Issued by the school', pattern: '^\\w{4,14}$', keyboard: 'default', billing: 'Bill Payments' },
  { id: 'cable-tv', label: 'Cable TV', title: 'Pay Cable TV Bill', Icon: Tv, field: 'Subscriber ID', hint: 'From your cable operator', pattern: '^\\w{6,14}$', keyboard: 'default', billing: 'Bill Payments' },
  { id: 'landline', label: 'Landline', title: 'Pay Landline Bill', Icon: Phone, field: 'Telephone Number with STD code', hint: 'For example 02226543210', pattern: '^\\d{10,11}$', keyboard: 'number-pad', billing: 'Bill Payments' },
  { id: 'metro', label: 'Metro Card', title: 'Metro Card Recharge', Icon: TrainFront, field: 'Metro Card Number', hint: 'Printed on the back of your card', pattern: '^\\d{8,16}$', keyboard: 'number-pad', billing: 'Recharge' },
  { id: 'insurance-premium', label: 'LIC / Insurance', title: 'Pay Insurance Premium', Icon: ShieldCheck, field: 'Policy Number', hint: 'From your policy document', pattern: '^\\w{6,16}$', keyboard: 'default', billing: 'Insurance' },
  { id: 'apartment', label: 'Apartment', title: 'Pay Maintenance', Icon: Building2, field: 'Flat Number', hint: 'For example B-1204', pattern: '^[\\w -]{2,10}$', keyboard: 'default', uppercase: true, billing: 'Bill Payments' },
];

export const billCategory = (id?: string | string[]) => BILL_CATEGORIES.find((c) => c.id === id);

export type FetchedBill = {
  billerId: string;
  billerName: string;
  serviceNumber: string;
  consumerName: string;
  amount: number;
  mode?: 'fixed' | 'editable' | 'recharge';
  info?: [string, string][];
  suggested?: number[];
  dueDate: string;
  billDate: string;
};

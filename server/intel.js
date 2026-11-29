// FinCognia intelligence layer — Money Weather, protection check, decision simulator,
// document intelligence, Paytm Assist and merchant financial intelligence.
// Deterministic maths over synthetic data: every number here can be traced to an input,
// every document answer quotes the section it came from. Nothing in this file moves money
// without an explicit approval call from the app (UPI PIN in the client).

const ref = () => String(Math.floor(1e11 + Math.random() * 9e11));
const iso = (d) => d.toISOString();
const r0 = (n) => Math.round(n);
const r2 = (n) => Math.round(n * 100) / 100;
const startOfDay = (d = new Date()) => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
};
const at = (offset, h = 10) => {
  const d = startOfDay();
  d.setDate(d.getDate() + offset);
  d.setHours(h, 0, 0, 0);
  return d;
};
const dayIndex = (date) => Math.round((startOfDay(new Date(date)) - startOfDay()) / 86400000);
const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const fmt = (n) => '₹' + Math.round(Math.abs(n)).toLocaleString('en-IN');
const dmy = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
const emiOf = (P, annualRate, months) => {
  const r = annualRate / 12 / 100;
  if (!r) return P / months;
  return (P * r * Math.pow(1 + r, months)) / (Math.pow(1 + r, months) - 1);
};

// ─── synthetic documents ──────────────────────────────────────────────────────
// Each section has the source wording and a plain-language line written for it.
const DOCS = [
  {
    id: 'doc_health',
    kind: 'Health policy',
    title: 'Family Health Shield — Policy wording',
    issuer: 'HDFC ERGO General Insurance',
    ref: 'Policy 2856 1420 7781 0000',
    pages: 38,
    added: -230,
    fields: { 'Policy number': '2856 1420 7781 0000', 'Proposer': 'Vansh Momaya', 'Insured members': 'Vansh Momaya (34), Aarav Momaya (8)', 'Sum insured': '₹5,00,000 family floater', 'Policy period': '29 Apr 2026 – 28 Apr 2027', 'Nominee': 'Asha Momaya (mother)', 'Premium': '₹1,840 / month' },
    summary: [
      'Covers hospital stays of 24 hours or more for you and Aarav, up to ₹5 lakh in total per year.',
      'Your mother is not on this policy. She is only the nominee.',
      'Room rent is capped at 1% of the sum insured a day (₹5,000). A costlier room cuts the whole claim proportionally.',
      'Pre-existing illnesses are covered after 3 years; some listed surgeries after 2 years.',
      'Outpatient doctor visits, dental and spectacles are not covered.',
    ],
    keyTerms: [
      { label: 'Room rent limit', value: '1% of sum insured per day', tone: 'warn' },
      { label: 'Co-payment', value: 'None below age 61', tone: 'ok' },
      { label: 'Pre-existing waiting period', value: '36 months', tone: 'warn' },
      { label: 'Specific illness waiting period', value: '24 months', tone: 'warn' },
      { label: 'Restore benefit', value: '100% once a year', tone: 'ok' },
      { label: 'Claim intimation', value: 'Within 48 hours of admission', tone: 'info' },
    ],
    sections: [
      { id: '1.1', title: 'Scope of cover — In-patient hospitalisation', text: 'The Company shall indemnify Medical Expenses incurred for In-patient Care for a minimum period of 24 consecutive hours, up to the Sum Insured, for each Insured Person named in the Schedule.', plain: 'Hospital stays of at least 24 hours are paid for, up to ₹5 lakh, for the people named on the policy.', tags: ['hospital', 'hospitalisation', 'admitted', 'stay', 'dengue', 'malaria', 'fever', 'covered', 'inpatient', 'surgery'] },
      { id: '1.2', title: 'Pre- and post-hospitalisation', text: 'Medical Expenses incurred during 60 days immediately before and 180 days immediately after the date of admission are payable, provided the In-patient claim is admissible.', plain: 'Tests and medicines from 60 days before and 180 days after an admitted hospital stay are also paid.', tags: ['before', 'after', 'pre', 'post', 'medicines', 'tests', 'follow-up'] },
      { id: '1.3', title: 'Day care treatment', text: 'Expenses for Day Care Treatment listed in Annexure II, which require less than 24 hours of hospitalisation due to technological advancement, are covered up to the Sum Insured.', plain: 'Listed procedures that need under 24 hours, such as cataract surgery or chemotherapy, are covered.', tags: ['day care', 'daycare', 'cataract', 'chemotherapy', 'dialysis', 'short'] },
      { id: '1.4', title: 'Room rent and associated expenses', text: 'Room, boarding and nursing expenses are payable up to 1% of the Sum Insured per day. Where the Insured Person occupies a room category above this limit, all Associated Medical Expenses shall be payable in the proportion that the eligible room rent bears to the actual room rent.', plain: 'Up to ₹5,000 a day for the room. Pick a costlier room and every bill in that stay is cut in the same ratio.', tags: ['room', 'rent', 'private room', 'icu', 'proportion', 'deduction', 'limit'] },
      { id: '1.5', title: 'Emergency ambulance', text: 'Expenses on road ambulance services up to ₹2,000 per hospitalisation are covered for transfer to the nearest hospital in an emergency.', plain: 'Up to ₹2,000 for a road ambulance in an emergency.', tags: ['ambulance', 'emergency', 'transport'] },
      { id: '1.6', title: 'Restore benefit', text: 'If the Sum Insured is exhausted during the Policy Year, it shall be restored once by 100% for subsequent unrelated claims in the same Policy Year.', plain: 'If ₹5 lakh is used up, it is refilled once in the same year for a different illness.', tags: ['restore', 'refill', 'exhausted', 'used up'] },
      { id: '2.1', title: 'Waiting period — Initial', text: 'Expenses related to any illness within the first 30 days from the first policy commencement date are excluded, except claims arising due to an accident.', plain: 'Illnesses in the first 30 days are not covered; accidents are.', tags: ['first month', '30 days', 'initial', 'new policy'] },
      { id: '2.2', title: 'Waiting period — Specified illnesses', text: 'Treatment of cataract, hernia, joint replacement, kidney stones and benign prostate conditions is covered only after 24 months of continuous coverage.', plain: 'Cataract, hernia, knee or hip replacement and kidney stones are covered only after 2 years on the policy.', tags: ['cataract', 'hernia', 'knee', 'joint', 'replacement', 'kidney', 'stone', 'waiting', '24 months', '2 years'] },
      { id: '2.3', title: 'Waiting period — Pre-existing diseases', text: 'Expenses related to pre-existing diseases declared in the proposal and accepted by the Company are covered after 36 months of continuous coverage.', plain: 'Illnesses you had before buying the policy, like diabetes or BP, are covered after 3 years.', tags: ['pre-existing', 'diabetes', 'bp', 'blood pressure', 'thyroid', 'existing', 'ped', '36 months', '3 years'] },
      { id: '3.1', title: 'Exclusions — Outpatient and routine care', text: 'Out-patient consultations, dental treatment unless requiring hospitalisation, spectacles, contact lenses and hearing aids are excluded.', plain: 'Doctor visits without admission, dental work, glasses and hearing aids are not covered.', tags: ['opd', 'outpatient', 'doctor visit', 'consultation', 'dental', 'teeth', 'spectacles', 'glasses', 'hearing'] },
      { id: '3.2', title: 'Exclusions — Maternity', text: 'Expenses for childbirth, including caesarean section, and pre- and post-natal care are excluded unless the optional Maternity Benefit is shown in the Schedule.', plain: 'Childbirth is not covered on your policy; it needs an add-on you do not have.', tags: ['maternity', 'pregnancy', 'delivery', 'childbirth', 'caesarean', 'baby'] },
      { id: '3.3', title: 'Exclusions — Consumables', text: 'Non-medical items such as gloves, masks, food charges, admission kits and toiletries listed in Annexure I are not payable.', plain: 'Gloves, masks, food and toiletries on the hospital bill are not paid; expect a few thousand rupees out of pocket.', tags: ['consumables', 'gloves', 'masks', 'non-medical', 'deduction', 'not paid'] },
      { id: '4.1', title: 'Claims — Cashless', text: 'For cashless treatment at a Network Hospital, the Insured Person shall intimate the Company at least 48 hours before a planned admission and within 24 hours of an emergency admission, using the pre-authorisation form.', plain: 'At a network hospital, tell the insurer 48 hours before a planned stay or within 24 hours of an emergency.', tags: ['cashless', 'claim', 'network', 'pre-authorisation', 'intimate', 'how to claim'] },
      { id: '4.2', title: 'Claims — Reimbursement documents', text: 'For reimbursement, submit within 30 days of discharge: duly filled claim form, discharge summary, original bills with payment receipts, investigation reports, prescriptions, KYC of the proposer and a cancelled cheque.', plain: 'If you pay first, send the claim form, discharge summary, bills and receipts, reports, prescriptions, ID and a cancelled cheque within 30 days.', tags: ['reimbursement', 'documents', 'discharge', 'bills', 'claim form', 'cheque', 'submit', 'how to claim'] },
      { id: '5.1', title: 'Renewal and portability', text: 'The policy is renewable for life. A grace period of 30 days is allowed for renewal; coverage is not available for the period of break. Continuity benefits are retained if renewed within the grace period.', plain: 'Renewable for life. You get 30 days of grace to renew; waiting-period credit is kept if you renew in that time.', tags: ['renew', 'renewal', 'grace', 'port', 'portability', 'lapse'] },
    ],
  },
  {
    id: 'doc_motor',
    kind: 'Motor policy',
    title: 'Private car package policy — Schedule',
    issuer: 'ICICI Lombard General Insurance',
    ref: 'Policy 3001/MC/224591',
    pages: 6,
    added: -358,
    fields: { 'Policy number': '3001/MC/224591', 'Vehicle': 'Hyundai Creta SX · 2022', 'Registration': 'MH02 CK 4417', 'IDV': '₹8,45,000', 'No-claim bonus': '35%', 'Expires': 'in 7 days', 'Owner': 'Vansh Momaya' },
    summary: [
      'Comprehensive cover for your Creta: damage to your car plus third-party liability.',
      'The policy expires in 7 days. Driving without third-party cover is illegal.',
      'Your 35% no-claim bonus is kept only if you renew within 90 days of expiry.',
      'Zero-depreciation is not on this policy, so plastic and rubber parts are paid at 50%.',
    ],
    keyTerms: [
      { label: 'Insured declared value', value: '₹8,45,000', tone: 'info' },
      { label: 'No-claim bonus', value: '35% (lapses 90 days after expiry)', tone: 'ok' },
      { label: 'Compulsory deductible', value: '₹1,000 per claim', tone: 'info' },
      { label: 'Zero depreciation', value: 'Not included', tone: 'warn' },
    ],
    sections: [
      { id: 'S1', title: 'Section I — Own damage', text: 'Loss of or damage to the vehicle insured by accident, fire, theft, flood or riot, subject to depreciation on parts as per the schedule and a compulsory deductible of ₹1,000.', plain: 'Damage to your car from accidents, fire, theft or floods is paid, after depreciation and a ₹1,000 deductible.', tags: ['damage', 'accident', 'flood', 'theft', 'fire', 'own damage', 'repair'] },
      { id: 'S2', title: 'Section II — Third-party liability', text: 'Legal liability for death or bodily injury to third parties and damage to third-party property up to ₹7.5 lakh, as required under the Motor Vehicles Act, 1988.', plain: 'Injury or damage you cause to others is covered, as the law requires.', tags: ['third party', 'liability', 'law', 'legal', 'injury'] },
      { id: 'S3', title: 'Depreciation on parts', text: 'Rubber, nylon and plastic parts, tyres and batteries: 50%. Fibreglass components: 30%. Metal parts per vehicle age: 5% to 50%.', plain: 'Without zero-depreciation, you pay half the cost of plastic and rubber parts yourself.', tags: ['depreciation', 'zero dep', 'parts', 'bumper', 'tyres', 'plastic'] },
      { id: 'S4', title: 'No-claim bonus', text: 'A no-claim bonus of 35% is applied on own-damage premium. The bonus is forfeited if the policy is not renewed within 90 days of expiry.', plain: 'Your 35% discount is lost if you renew more than 90 days after expiry.', tags: ['ncb', 'no claim', 'bonus', 'discount', 'renew', 'expiry'] },
      { id: 'S5', title: 'Expiry and renewal', text: 'Cover ceases at midnight on the expiry date. A vehicle inspection may be required if renewal is made after expiry.', plain: 'Cover stops at midnight on expiry. Renew late and the insurer may ask to inspect the car first.', tags: ['expire', 'expiry', 'renew', 'renewal', 'inspection', 'late', 'lapse'] },
    ],
  },
  {
    id: 'doc_kfs',
    kind: 'Loan agreement',
    title: 'Personal loan — Key Fact Statement',
    issuer: 'Partner NBFC',
    ref: 'Loan offer KFS-88213',
    pages: 4,
    added: -2,
    fields: { 'Borrower': 'Vansh Momaya', 'Loan amount': '₹1,00,000', 'Tenure': '24 months', 'Interest rate': '16% per year, reducing', 'EMI': '₹4,896', 'Processing fee': '₹2,360 incl. GST', 'APR': '18.4%' },
    summary: [
      'An offer, not an approval: ₹1 lakh over 24 months at 16% a year, EMI ₹4,896.',
      'Including the ₹2,360 processing fee, the true yearly cost (APR) is 18.4%.',
      'You can cancel within 3 days of disbursal by repaying the principal and interest for those days; the fee is not refunded.',
      'Paying off early costs 3% of the outstanding amount in the first 12 months.',
      'A late EMI costs ₹500 plus 2% a month on the overdue amount and is reported to credit bureaus.',
    ],
    keyTerms: [
      { label: 'Annual percentage rate', value: '18.4%', tone: 'warn' },
      { label: 'Processing fee', value: '₹2,360', tone: 'info' },
      { label: 'Foreclosure charge', value: '3% in first 12 months, nil after', tone: 'warn' },
      { label: 'Late payment', value: '₹500 + 2% per month on overdue', tone: 'warn' },
      { label: 'Cooling-off period', value: '3 days', tone: 'ok' },
    ],
    sections: [
      { id: 'A', title: 'Loan amount and interest', text: 'Sanctioned amount ₹1,00,000; rate of interest 16.00% per annum on reducing balance; tenure 24 months; equated monthly instalment ₹4,896 payable on the 5th of each month.', plain: '₹1 lakh at 16% a year for 24 months. EMI ₹4,896 on the 5th of each month.', tags: ['amount', 'interest', 'rate', 'emi', 'tenure', 'instalment', 'monthly'] },
      { id: 'B', title: 'Fees and charges', text: 'Processing fee: 2% of the loan amount plus GST, deducted at disbursal (₹2,360). Annual percentage rate including all charges: 18.4%.', plain: 'A ₹2,360 fee is taken from the loan when it is paid out. Counting it, the loan costs 18.4% a year.', tags: ['fee', 'fees', 'processing', 'charges', 'apr', 'cost', 'hidden', 'gst'] },
      { id: 'C', title: 'Prepayment and foreclosure', text: 'Part-prepayment is permitted after 6 EMIs. Foreclosure within 12 months attracts 3% of principal outstanding plus GST; nil thereafter.', plain: 'You can close the loan early; in the first year it costs 3% of what you still owe.', tags: ['prepay', 'prepayment', 'foreclose', 'foreclosure', 'close early', 'early'] },
      { id: 'D', title: 'Delayed payment', text: 'Delayed EMI attracts a bounce charge of ₹500 and penal charges of 2% per month on the overdue instalment. Delays are reported to credit information companies.', plain: 'A late EMI costs ₹500 plus 2% a month, and your credit score will show it.', tags: ['late', 'delay', 'missed', 'bounce', 'penal', 'penalty', 'credit score'] },
      { id: 'E', title: 'Cooling-off period', text: 'The borrower may exit the loan within 3 days of disbursal by repaying the principal and proportionate interest without any penalty. The processing fee is non-refundable.', plain: 'Changed your mind? Return the money within 3 days, paying only interest for those days. The fee is kept.', tags: ['cancel', 'cooling', 'exit', 'look-up', 'return', 'change my mind'] },
      { id: 'F', title: 'Grievance redressal', text: 'Complaints may be raised with the Grievance Redressal Officer; if unresolved in 30 days, the borrower may approach the RBI Integrated Ombudsman.', plain: 'Complain to the lender first; after 30 days you can go to the RBI Ombudsman.', tags: ['complaint', 'grievance', 'ombudsman', 'rbi', 'help'] },
    ],
  },
  {
    id: 'doc_card',
    kind: 'Card statement',
    title: 'HDFC Bank credit card — November statement',
    issuer: 'HDFC Bank',
    ref: 'Card ••4331',
    pages: 3,
    added: -4,
    fields: { 'Card': 'HDFC Bank Millennia ••4331', 'Total due': '₹18,400', 'Minimum due': '₹920', 'Due date': 'in 13 days', 'Credit limit': '₹1,50,000' },
    summary: [
      'Total due ₹18,400; minimum due ₹920.',
      'Paying only the minimum costs 3.6% a month on the unpaid balance and removes the interest-free period on new purchases.',
      'Missing the due date adds a late fee of ₹600.',
    ],
    keyTerms: [
      { label: 'Finance charge', value: '3.6% per month', tone: 'warn' },
      { label: 'Late fee (₹10,001–25,000)', value: '₹600', tone: 'warn' },
      { label: 'Interest-free period', value: 'Up to 50 days if paid in full', tone: 'ok' },
    ],
    sections: [
      { id: 'P1', title: 'Payment due', text: 'Total amount due ₹18,400.00. Minimum amount due ₹920.00. Payment due date as printed on the statement.', plain: 'Pay ₹18,400 to clear it, or at least ₹920 to avoid a late fee.', tags: ['due', 'total', 'minimum', 'pay', 'amount'] },
      { id: 'P2', title: 'Finance charges', text: 'If the total amount due is not paid in full, finance charges at 3.6% per month apply on the outstanding balance from the transaction date, and new purchases do not get an interest-free period until the balance is cleared.', plain: 'Pay less than the full amount and interest runs at 3.6% a month from the purchase date, and new spends start charging interest too.', tags: ['interest', 'finance', 'minimum', 'revolve', 'charges', 'cost'] },
      { id: 'P3', title: 'Late payment fee', text: 'Late payment charges for balances of ₹10,001 to ₹25,000: ₹600.', plain: 'Miss the due date and ₹600 is added.', tags: ['late', 'fee', 'miss', 'penalty'] },
    ],
  },
  {
    id: 'doc_aadhaar',
    kind: 'Identity',
    title: 'Aadhaar (masked)',
    issuer: 'From DigiLocker',
    ref: 'XXXX XXXX 6621',
    pages: 1,
    added: -400,
    fields: { 'Name': 'Vansh Momaya', 'Date of birth': '14 Aug 1992', 'Address': 'Flat 702, Lotus Heights, Andheri West, Mumbai 400053' },
    summary: ['Identity and address proof, fetched from DigiLocker with your consent.'],
    keyTerms: [],
    sections: [{ id: 'I1', title: 'Details', text: 'Name: Vansh Momaya. Year of birth: 1992. Address: Andheri West, Mumbai 400053.', plain: 'Your name, birth year and address.', tags: ['name', 'address', 'birth', 'id', 'kyc'] }],
  },
];

const HEALTH_SCENARIOS = [
  { id: 'dengue', label: 'Dengue, 3 nights in hospital', bill: 85000, sections: ['1.1', '3.3'], verdict: 'covered', text: 'Covered as in-patient care. Expect to pay non-medical items yourself.', outOfPocket: 3200 },
  { id: 'privateroom', label: 'Surgery in a ₹8,000/day private room', bill: 240000, sections: ['1.4'], verdict: 'partly', text: 'The room limit is ₹5,000 a day, so the whole bill is paid at 5,000 ÷ 8,000 = 62.5%.', outOfPocket: 90000 },
  { id: 'cataract', label: 'Cataract surgery for you this year', bill: 45000, sections: ['1.3', '2.2'], verdict: 'waiting', text: 'Cataract is covered as day care, but only after 24 months on the policy. Your policy turns 2 years old in April 2028.', outOfPocket: 45000 },
  { id: 'mother', label: "Mother's knee replacement", bill: 320000, sections: ['1.1'], verdict: 'not', text: 'Your mother is not an insured person on this policy, so none of this is covered.', outOfPocket: 320000 },
  { id: 'opd', label: 'Doctor visit and medicines, no admission', bill: 1800, sections: ['3.1'], verdict: 'not', text: 'Outpatient consultations are excluded.', outOfPocket: 1800 },
  { id: 'maternity', label: 'Childbirth', bill: 90000, sections: ['3.2'], verdict: 'not', text: 'Maternity is excluded unless the add-on is on your schedule. It is not.', outOfPocket: 90000 },
  { id: 'ambulance', label: 'Road ambulance in an emergency', bill: 3500, sections: ['1.5'], verdict: 'partly', text: 'Ambulance is paid up to ₹2,000 per hospitalisation.', outOfPocket: 1500 },
];

const SCHEMES = [
  { id: 'pmjjby', name: 'Pradhan Mantri Jeevan Jyoti Bima Yojana', short: 'PMJJBY', kind: 'Life cover', cover: '₹2 lakh on death, any cause', premium: '₹436 a year', ages: [18, 50], how: 'Auto-debit from your savings account. Enrol through your bank or its app.' },
  { id: 'pmsby', name: 'Pradhan Mantri Suraksha Bima Yojana', short: 'PMSBY', kind: 'Accident cover', cover: '₹2 lakh on accidental death or total disability; ₹1 lakh partial', premium: '₹20 a year', ages: [18, 70], how: 'Auto-debit from your savings account. Enrol through your bank.' },
  { id: 'pmjay', name: 'Ayushman Bharat PM-JAY', short: 'PM-JAY', kind: 'Health cover', cover: '₹5 lakh a family a year for hospital care', premium: 'Free', ages: [70, 120], how: 'Open to every citizen aged 70 or above, and to families on the eligibility list. Check at beneficiary.nha.gov.in.' },
  { id: 'apy', name: 'Atal Pension Yojana', short: 'APY', kind: 'Pension', cover: 'Guaranteed pension of ₹1,000–₹5,000 a month from age 60', premium: 'From ₹42 a month, by age at joining', ages: [18, 40], how: 'For people who do not pay income tax. Enrol through your bank.', taxpayerExcluded: true },
];

const MSME_SCHEMES = [
  { id: 'udyam', name: 'Udyam registration', what: 'Free government MSME identity. Needed for most MSME schemes and priority-sector loans.', fit: 'Recommended — not registered yet', action: 'Register at udyamregistration.gov.in with Aadhaar and PAN' },
  { id: 'mudra', name: 'PM MUDRA loans', what: 'Collateral-free business loans through banks and NBFCs: Shishu up to ₹50,000, Kishore up to ₹5 lakh, Tarun up to ₹10 lakh.', fit: 'Fits your stock-up needs (Kishore)', action: 'Apply through your bank or the JanSamarth portal' },
  { id: 'cgtmse', name: 'CGTMSE credit guarantee', what: 'A government guarantee that lets lenders give collateral-free loans to micro and small enterprises.', fit: 'Applies automatically on many MSME loans', action: 'Ask the lender whether the loan is CGTMSE-covered' },
  { id: 'pmsby_m', name: 'PMSBY accident cover', what: '₹2 lakh accident cover for ₹20 a year, for the owner and each staff member with a bank account.', fit: 'Cheap cover for you and 2 staff', action: 'Enrol through the bank' },
];

module.exports = function intel({ db, save, call }) {
  // ─── state ─────────────────────────────────────────────────────────────────
  const D = () => {
    const d = db();
    call('GET /c/mandates'); // makes sure the AutoPay mandates are seeded
    d.intel ||= {
      mode: 'auto',
      paid: {},
      answers: { motherConditions: null, smoker: false },
      taskState: {},
      activity: [
        { id: 'a1', at: iso(at(-1, 21)), text: 'Read 46 payments from the last 45 days to estimate your daily spending', kind: 'observe' },
        { id: 'a2', at: iso(at(-1, 21)), text: 'Found 9 bills and payments due in the next 30 days', kind: 'understand' },
        { id: 'a3', at: iso(at(0, 7)), text: 'Compared 3 motor renewal quotes for MH02 CK 4417', kind: 'prepare' },
        { id: 'a4', at: iso(at(0, 7)), text: 'Drafted a payment reminder for Studio Kavya invoice INV-0142 — not sent', kind: 'prepare' },
      ],
      controls: { observe: 'on', remind: 'on', prepare: 'on', contact: 'ask', money: 'ask', voice: 'on', paused: false },
      claims: [],
      docs: DOCS.map((x) => x.id),
    };
    d.mintel ||= {
      bank: 52000,
      paid: {},
      done: {},
      udhaar: [
        { id: 'u1', name: 'Sunita Iyer', amount: 1850, days: 12, phone: '+91 98200 11833' },
        { id: 'u2', name: 'Vikas Patil', amount: 3200, days: 20, phone: '+91 99671 22041' },
        { id: 'u3', name: 'Farah Khan', amount: 960, days: 6, phone: '+91 98923 55710' },
      ],
      activity: [],
    };
    return d;
  };

  const log = (text, kind = 'act') => {
    const d = D();
    d.intel.activity.unshift({ id: 'a_' + ref().slice(0, 8), at: iso(new Date()), text, kind });
  };

  // ─── customer: obligations and income ──────────────────────────────────────
  const OBLIGATIONS = [
    { id: 'ob_elec', title: 'MSEDCL electricity', amount: 2310, day: 6, kind: 'bill', category: 'Bills', essential: true, payee: { id: 'b_mseb', name: 'MSEDCL Electricity', kind: 'biller' }, monthly: true },
    { id: 'ob_rent', title: 'Rent to Himanshu Pal', amount: 22000, day: 6, kind: 'rent', category: 'Rent', essential: true, payee: { id: 'p_5', name: 'Himanshu Pal', kind: 'person' }, monthly: true },
    { id: 'ob_motor', title: 'Car insurance renewal', amount: 7499, day: 7, kind: 'insurance', category: 'Insurance', essential: true, payee: { id: 'ins_icici', name: 'ICICI Lombard', kind: 'insurer' }, note: 'MH02 CK 4417 · Creta' },
    { id: 'ob_school', title: "Aarav's school fees, term 3", amount: 15000, day: 9, kind: 'education', category: 'Education', essential: true, payee: { id: 'b_school', name: 'Podar International School', kind: 'biller' } },
    { id: 'ob_emi', title: 'Bajaj Finserv EMI · TV', amount: 4500, day: 10, kind: 'emi', category: 'EMI', essential: true, payee: { id: 'b_bajaj', name: 'Bajaj Finserv', kind: 'biller' }, monthly: true },
    { id: 'ob_card', title: 'HDFC credit card bill', amount: 18400, day: 13, kind: 'card', category: 'Credit card', essential: true, payee: { id: 'b_hdfccc', name: 'HDFC Bank Credit Card', kind: 'biller' }, minDue: 920, monthlyEstimate: 12500 },
  ];
  const INCOME = [
    { id: 'in_kavya', title: 'Studio Kavya · invoice INV-0142', amount: 45000, day: 19, lateDays: [6, 0, 14, 9], certainty: 'uncertain', monthly: true },
    { id: 'in_arora', title: 'Arora Interiors · retainer', amount: 18000, day: 33, lateDays: [0, 2, 0], certainty: 'likely', monthly: true },
  ];

  /** Average daily discretionary spending over the last 30 days, excluding rent-sized transfers. */
  const dailySpend = () => {
    const d = D();
    const from = at(-30, 0);
    const list = d.txns.filter((t) => t.direction === 'debit' && new Date(t.createdAt) >= from && t.amount < 10000 && !['Insurance', 'Bill Payments', 'Recharge'].includes(t.category));
    const total = list.reduce((s, t) => s + t.amount, 0);
    const byCat = {};
    for (const t of list) byCat[t.category] = (byCat[t.category] || 0) + t.amount;
    return { perDay: total / 30, byCat, count: list.length };
  };

  const liquidAccounts = () => D().accounts.filter((a) => a.kind === 'bank');

  /** Every dated money event in the horizon, with monthly repeats. */
  const eventsFor = (horizon) => {
    const d = D();
    const out = [];
    for (const o of OBLIGATIONS) {
      const reps = o.monthly ? [0, 30, 60] : [0];
      reps.forEach((k, i) => {
        const day = o.day + k;
        if (day > horizon) return;
        const id = i ? `${o.id}_${i}` : o.id;
        const amount = i && o.monthlyEstimate ? o.monthlyEstimate : o.amount;
        out.push({ id, base: o.id, date: iso(at(day)), day, title: o.title, amount, direction: 'out', kind: o.kind, category: o.category, certainty: i && o.monthlyEstimate ? 'estimated' : 'fixed', status: d.intel.paid[id] ? 'paid' : 'due', payable: !i, note: o.note, minDue: i ? undefined : o.minDue, essential: o.essential });
      });
    }
    for (const m of d.mandates || []) {
      if (m.status !== 'active') continue;
      const first = Math.max(0, dayIndex(m.nextDebit));
      const step = m.frequency === 'Daily' ? 1 : m.frequency === 'Quarterly' ? 91 : 30;
      if (m.frequency === 'Daily') continue; // daily SIPs are folded into spending
      for (let day = first; day <= horizon; day += step)
        out.push({ id: `${m.id}_${day}`, base: m.id, date: iso(at(day)), day, title: `${m.name} · AutoPay`, amount: m.amount, direction: 'out', kind: 'autopay', category: 'Subscriptions', certainty: 'fixed', status: 'due', payable: false, mandateId: m.id });
    }
    for (const inc of INCOME) {
      [0, 30, 60].forEach((k, i) => {
        const day = inc.day + k;
        if (day > horizon) return;
        const late = inc.lateDays.filter((x) => x > 2).length;
        const prob = 1 - late / inc.lateDays.length;
        out.push({ id: i ? `${inc.id}_${i}` : inc.id, base: inc.id, date: iso(at(day)), day, title: inc.title, amount: inc.amount, direction: 'in', kind: 'income', category: 'Income', certainty: inc.certainty, prob, lateBy: Math.max(...inc.lateDays), status: 'expected' });
      });
    }
    return out.sort((a, b) => a.day - b.day || (a.direction === 'in' ? 1 : -1));
  };

  /** Balance path under one scenario. */
  const path = (horizon, { spendMul, incomeShift, events, start, perDay }) => {
    const series = [];
    let bal = start;
    for (let day = 0; day <= horizon; day++) {
      if (day > 0) bal -= perDay * spendMul;
      for (const e of events) {
        if (e.status === 'paid') continue;
        if (e.direction === 'out' && e.day === day) bal -= e.amount;
        if (e.direction === 'in') {
          const shift = e.kind !== 'income' ? 0 : e.certainty === 'likely' ? Math.round(incomeShift / 3) : incomeShift;
          if (e.day + shift === day) bal += e.amount;
        }
      }
      series.push(bal);
    }
    return series;
  };

  const MODES = {
    normal: { label: 'Normal', spendMul: 1, text: 'Spend as you usually do.' },
    careful: { label: 'Careful', spendMul: 0.8, text: 'Trim everyday spending by a fifth until your next payment lands.' },
    saver: { label: 'Saver', spendMul: 0.65, text: 'Essentials only; the rest goes to your emergency fund.' },
  };

  const weather = (horizon = 30) => {
    const d = D();
    const H = Math.max(7, Math.min(90, Number(horizon) || 30));
    const events = eventsFor(Math.max(H, 40));
    const accs = liquidAccounts();
    const start = accs.reduce((s, a) => s + a.balance, 0);
    const sp = dailySpend();
    const autoMode = 'careful';
    const modeKey = d.intel.mode === 'auto' ? null : d.intel.mode;
    const mode = MODES[modeKey || 'normal'];
    const p50 = path(H, { spendMul: mode.spendMul, incomeShift: 0, events, start, perDay: sp.perDay });
    const p10 = path(H, { spendMul: mode.spendMul * 1.2, incomeShift: 14, events, start, perDay: sp.perDay });
    const p90 = path(H, { spendMul: mode.spendMul * 0.85, incomeShift: -1, events, start, perDay: sp.perDay });
    const series = p50.map((v, day) => ({ day, date: iso(at(day)), p10: r0(Math.min(p10[day], v)), p50: r0(v), p90: r0(Math.max(p90[day], v)) }));

    // first expected shortfall
    let shortfall = null;
    const firstNeg = series.findIndex((s) => s.p50 < 0);
    const firstRisk = series.findIndex((s) => s.p10 < 0);
    if (firstNeg >= 0 || firstRisk >= 0) {
      const day = firstNeg >= 0 ? firstNeg : firstRisk;
      // depth of the dip until the next income
      let lo = 0;
      let hi = 0;
      let mid = 0;
      for (let i = day; i < series.length && i <= day + 12; i++) {
        lo = Math.min(lo, series[i].p10);
        mid = Math.min(mid, series[i].p50);
        hi = Math.min(hi, series[i].p90);
      }
      const before = events.filter((e) => e.direction === 'out' && e.day <= day && e.status !== 'paid');
      const inc = events.find((e) => e.direction === 'in' && e.day >= day);
      const factors = [
        ...before.filter((e) => e.amount >= 2000).map((e) => ({ label: e.title, amount: e.amount, date: e.date, kind: 'out' })),
        { label: `Everyday spending · ${fmt(sp.perDay)} a day for ${day} days`, amount: r0(sp.perDay * mode.spendMul * day), kind: 'spend' },
      ];
      if (inc) factors.push({ label: `${inc.title} lands after this, on ${dmy(inc.date)}`, amount: inc.amount, date: inc.date, kind: 'in', note: `Paid late on ${inc.lateDays ? '' : ''}${INCOME.find((x) => x.id === inc.base).lateDays.filter((x) => x > 2).length} of the last ${INCOME.find((x) => x.id === inc.base).lateDays.length} invoices, by up to ${inc.lateBy} days` });
      const confidence = hi < 0 ? 'High' : firstNeg >= 0 ? 'Medium' : 'Low';
      shortfall = {
        date: series[day].date,
        day,
        amount: r0(Math.abs(mid || lo)),
        range: [r0(Math.abs(hi)), r0(Math.abs(lo))],
        confidence,
        expected: firstNeg >= 0,
        factors,
        text:
          firstNeg >= 0
            ? `Your accounts are likely to run about ${fmt(mid)} short on ${dmy(series[day].date)}, before ${inc ? inc.title.split(' · ')[0] : 'your next income'} pays.`
            : `If ${inc ? inc.title.split(' · ')[0] : 'your next payment'} is late, you could run short by up to ${fmt(lo)} around ${dmy(series[day].date)}.`,
      };
    }

    const condition = !shortfall ? 'clear' : shortfall.expected ? 'storm' : 'cloudy';
    const minBal = Math.min(...series.map((s) => s.p50));
    const nextIncome = events.find((e) => e.direction === 'in');
    const daysToIncome = nextIncome ? nextIncome.day : H;

    // actions, best first; every one says what it costs
    const card = events.find((e) => e.id === 'ob_card');
    const sub = (d.mandates || []).filter((m) => m.status === 'active' && ['Spotify', 'Netflix'].includes(m.name));
    const pp = d.accounts.find((a) => a.kind === 'postpaid');
    const gold = d.gold ? r0(d.gold.goldGrams * 7230) : 0;
    const actions = shortfall
      ? [
          { id: 'act_remind', title: 'Remind Studio Kavya about INV-0142', body: 'Assist has drafted a polite reminder with the invoice attached. You review it before it goes.', effect: 'May bring ₹45,000 forward; not guaranteed', cost: 'Free', suitability: 'good', kind: 'remind', done: !!d.intel.taskState.t_remind?.done },
          { id: 'act_rent', title: 'Ask to split rent: ₹17,000 now, ₹5,000 on 19 Dec', body: 'A message to Himanshu Pal, drafted for you to edit and send.', effect: `Covers ${fmt(5000)} of the gap if he agrees`, cost: 'Free', suitability: 'good', kind: 'split', done: !!d.intel.taskState.t_rent?.done },
          card && card.status !== 'paid'
            ? { id: 'act_card', title: 'Pay the card in full on 19 Dec, minimum ₹920 now', body: 'Keeps your record clean, but interest starts on the unpaid part.', effect: `Frees ${fmt(card.amount - card.minDue)} until 19 Dec`, cost: `About ${fmt(((card.amount - card.minDue) * 0.036 * 7) / 30 + 300)} interest, and new card spends stop being interest-free`, suitability: 'ok', kind: 'minimum' }
            : null,
          sub.length ? { id: 'act_pause', title: `Pause ${sub.map((s) => s.name).join(' and ')} this month`, body: 'You can resume any time from UPI AutoPay.', effect: `Saves ${fmt(sub.reduce((s, m) => s + m.amount, 0))}`, cost: 'Free', suitability: 'good', kind: 'pause', route: '/autopay' } : null,
          pp ? { id: 'act_postpaid', title: pp.active ? 'Use Postpaid for groceries until 19 Dec' : 'Activate Postpaid as a short bridge', body: 'Buy now, pay next month. Only worth it if you will repay by the due date.', effect: 'Covers everyday spends up to ₹5,000', cost: 'No interest if repaid by the due date; a late fee applies after', suitability: 'ok', kind: 'bridge', route: '/postpaid' } : null,
          gold > 1000 ? { id: 'act_gold', title: `Sell part of your digital gold (${fmt(gold)})`, body: 'Last resort: you sell an investment and pay the buy–sell spread.', effect: `Up to ${fmt(gold)}`, cost: 'About 3% spread', suitability: 'last', kind: 'sell', route: '/gold-locker' } : null,
        ].filter(Boolean)
      : [];

    // runway, emergency fund, adaptive budget
    const essentialsMonthly = OBLIGATIONS.filter((o) => o.monthly).reduce((s, o) => s + o.amount, 0) + 1367 + sp.perDay * 30 * 0.6;
    const runwayDays = r0(start / (essentialsMonthly / 30));
    const target = r0((essentialsMonthly * 3) / 1000) * 1000;
    const next30 = events.filter((e) => e.direction === 'out' && e.day <= 30 && e.status !== 'paid').reduce((s, e) => s + e.amount, 0);
    const emergencyNow = Math.max(0, r0(start - next30));
    const untilIncome = Math.max(1, daysToIncome);
    const outBeforeIncome = events.filter((e) => e.direction === 'out' && e.day <= untilIncome && e.status !== 'paid').reduce((s, e) => s + e.amount, 0);
    const room = start - outBeforeIncome;
    const safePerDay = Math.max(0, r0(room / untilIncome));
    const essentialPerDay = r0(sp.perDay * 0.55);
    const budgetMode = modeKey || (shortfall ? 'careful' : 'normal');
    const budgetMul = MODES[budgetMode].spendMul;
    const catBudget = Object.entries(sp.byCat)
      .filter(([name]) => name !== 'Transfers')
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([name, v]) => ({ name, usual: r0(v / 4.3), budget: r0((v / 4.3) * budgetMul) }));

    const subscriptions = (d.mandates || [])
      .filter((m) => m.status !== 'cancelled')
      .map((m) => ({
        id: m.id,
        name: m.name,
        amount: m.amount,
        frequency: m.frequency,
        status: m.status,
        nextDebit: m.nextDebit,
        usage: { Netflix: 'Used 9 times last month', Spotify: 'No streams in 41 days', 'Airtel Postpaid': 'Your phone plan', 'LIC Premium': 'Paused since August' }[m.name] || 'Recurring',
        suggestion: m.name === 'Spotify' && m.status === 'active' ? 'Pause or cancel' : null,
      }));

    const headline = {
      clear: 'Clear skies for the next ' + H + ' days',
      cloudy: 'Cloudy around ' + (shortfall ? dmy(shortfall.date) : ''),
      storm: 'Shortfall likely on ' + (shortfall ? dmy(shortfall.date) : ''),
    }[condition];

    return {
      asOf: iso(new Date()),
      horizon: H,
      condition,
      headline,
      sub: shortfall ? shortfall.text : `Lowest expected balance ${fmt(minBal)}. No bills at risk.`,
      liquid: r2(start),
      accounts: accs.map((a) => ({ id: a.id, short: a.short, bank: a.bank, balance: a.balance })),
      series,
      events: events.filter((e) => e.day <= H),
      shortfall,
      actions,
      mode: d.intel.mode,
      recommendedMode: shortfall ? autoMode : 'normal',
      modes: Object.entries(MODES).map(([id, m]) => ({ id, ...m })),
      runway: { days: runwayDays, perMonth: r0(essentialsMonthly), text: `Without new income, your money covers about ${runwayDays} days of essentials.` },
      emergency: { target, current: emergencyNow, months: r2(emergencyNow / essentialsMonthly), weekly: 1500, text: emergencyNow < target ? `After this month's bills you have ${fmt(emergencyNow)} spare. Aim for ${fmt(target)}, three months of essentials.` : 'Your emergency fund covers three months of essentials.' },
      budget: { mode: budgetMode, safePerDay, essentialPerDay, untilDate: nextIncome ? nextIncome.date : null, daysLeft: untilIncome, categories: catBudget, text: safePerDay > 0 ? `You can spend about ${fmt(safePerDay)} a day until ${nextIncome ? dmy(nextIncome.date) : 'your next income'}.` : `Bills before ${nextIncome ? dmy(nextIncome.date) : 'your next income'} exceed your balance. Essentials only: about ${fmt(essentialPerDay)} a day.` },
      subscriptions,
      spendPerDay: r0(sp.perDay),
      assumptions: [
        `Everyday spending of ${fmt(sp.perDay)} a day, from ${sp.count} payments in the last 30 days`,
        'Bills and AutoPay on their due dates; next months use your usual amounts',
        'Client payments on their expected dates in the middle line',
        'Only your bank accounts count. Postpaid and credit cards are not treated as your money.',
      ],
      uncertainty: [
        'Lower edge: client payments up to 14 days late and spending 20% higher',
        'Upper edge: payments on time and spending 15% lower',
        'Bands widen further out because small differences add up',
      ],
      simulated: true,
    };
  };

  /** Would a new monthly or one-off cost break the forecast? */
  const affordability = ({ amount = 0, monthly = 0, day = 0 }) => {
    const w = weather(60);
    const events = eventsFor(60);
    const sp = dailySpend();
    const start = w.liquid;
    const extra = events.slice();
    if (amount) extra.push({ id: 'x', day: Number(day) || 0, direction: 'out', amount: Number(amount), status: 'due' });
    if (monthly) [0, 30].forEach((k) => extra.push({ id: 'xm' + k, day: (Number(day) || 0) + k, direction: 'out', amount: Number(monthly), status: 'due' }));
    const base = path(60, { spendMul: 1, incomeShift: 0, events, start, perDay: sp.perDay });
    const withIt = path(60, { spendMul: 1, incomeShift: 0, events: extra, start, perDay: sp.perDay });
    const baseMin = Math.min(...base);
    const newMin = Math.min(...withIt);
    const firstNeg = withIt.findIndex((v) => v < 0);
    const inc = events.find((e) => e.direction === 'in');
    let verdict = 'comfortable';
    if (newMin < 0 && baseMin >= 0) verdict = 'wait';
    else if (newMin < 0) verdict = 'tight';
    else if (newMin < 5000) verdict = 'tight';
    const startAfter = inc ? inc.date : null;
    const text =
      verdict === 'comfortable'
        ? `You can afford this. Your lowest balance in the next 60 days stays around ${fmt(newMin)}.`
        : verdict === 'wait'
          ? `Buying now would push you below zero on ${dmy(iso(at(firstNeg)))}. Starting after ${startAfter ? dmy(startAfter) : 'your next income'} avoids that.`
          : `You are already short around ${w.shortfall ? dmy(w.shortfall.date) : 'mid-month'}; this adds ${fmt(amount || monthly)} to the gap. Starting after ${startAfter ? dmy(startAfter) : 'your next income'} is safer.`;
    return { verdict, text, baseMin: r0(baseMin), newMin: r0(newMin), firstNegative: firstNeg >= 0 ? iso(at(firstNeg)) : null, startAfter, simulated: true };
  };

  // ─── insurance: protection check ───────────────────────────────────────────
  const protection = () => {
    const d = D();
    const ans = d.intel.answers;
    const policies = d.policies || [];
    const hasNewHealthForMother = policies.some((p) => String(p.members || '').includes('parents'));
    const motorPaid = !!d.intel.paid.ob_motor;
    const members = [
      { id: 'self', name: 'Vansh', relation: 'You', age: 34, covered: true, cover: 'Health ₹5L floater' },
      { id: 'son', name: 'Aarav', relation: 'Son', age: 8, covered: true, cover: 'Health ₹5L floater' },
      { id: 'mother', name: 'Asha', relation: 'Mother', age: 62, covered: hasNewHealthForMother, cover: hasNewHealthForMother ? 'Health plan bought on Paytm' : 'No health cover' },
    ];
    const existing = [
      { id: 'ex_health', type: 'Health', insurer: 'HDFC ERGO', name: 'Family Health Shield', cover: '₹5 lakh floater · you and Aarav', renews: 'Apr 2027', status: 'active', docId: 'doc_health' },
      { id: 'ex_motor', type: 'Car', insurer: 'ICICI Lombard', name: 'Private car package', cover: 'MH02 CK 4417 · IDV ₹8.45 lakh', renews: motorPaid ? 'Renewed for 1 year' : 'Expires in 7 days', status: motorPaid ? 'active' : 'expiring', docId: 'doc_motor' },
      { id: 'ex_lic', type: 'Life', insurer: 'LIC', name: 'Endowment plan', cover: '₹3 lakh sum assured', renews: 'Premium paused', status: 'paused' },
    ];
    const gaps = [];
    if (!motorPaid) gaps.push({ id: 'g_motor', title: 'Car insurance expires in 7 days', severity: 'high', why: 'Driving without third-party cover is illegal, and renewing after expiry may need an inspection. Renewing on time keeps your 35% no-claim bonus.', suggestion: 'Renew the comprehensive plan', estPremium: 7499, per: 'year', route: '/insurance/motor', source: { docId: 'doc_motor', section: 'S4' } });
    if (!hasNewHealthForMother)
      gaps.push({
        id: 'g_mother',
        title: 'Your mother has no health cover',
        severity: 'high',
        why: `At 62, a single hospital stay can cost ₹2–4 lakh. Your family policy does not include her (section 1.1).${ans.motherConditions === 'yes' ? ' Her BP or diabetes will usually have a 1–3 year waiting period on a new plan; plans with shorter waits cost more.' : ''}`,
        suggestion: ans.motherConditions === 'yes' ? 'A senior plan with a 1-year pre-existing wait, ₹5 lakh' : 'A senior citizen plan, ₹5 lakh',
        estPremium: ans.motherConditions === 'yes' ? 3150 : 2480,
        per: 'month',
        route: '/insurance/health?members=parents&age=56-65',
        source: { docId: 'doc_health', section: '1.1' },
        question: ans.motherConditions === null ? { id: 'motherConditions', q: 'Does your mother have diabetes, BP or a heart condition?' } : null,
      });
    gaps.push({ id: 'g_life', title: 'No term life cover for a family that depends on you', severity: 'high', why: 'Your income supports Aarav and your mother. Your LIC plan pays ₹3 lakh, under two months of what your family spends in a year.', suggestion: '₹1 crore term cover to age 60', cover: 10000000, estPremium: 1050, per: 'month', route: '/simulate?product=insurance&amount=1050' });
    gaps.push({ id: 'g_topup', title: 'Your family cover may run out in one big claim', severity: 'medium', why: '₹5 lakh is shared by two people. A super top-up adds ₹10 lakh above it for much less than a bigger base policy.', suggestion: '₹10 lakh super top-up', estPremium: 420, per: 'month', route: '/insurance/cover?type=topup' });
    gaps.push({ id: 'g_pa', title: 'As a freelancer, an accident stops your income', severity: 'medium', why: 'No employer cover pays you if you cannot work. Personal accident cover pays a weekly benefit and a lump sum.', suggestion: 'Personal accident cover, ₹10 lakh', estPremium: 749, per: 'year', route: '/insurance/motor?type=accident' });

    const scoreRaw = 100 - gaps.reduce((s, g) => s + (g.severity === 'high' ? 18 : g.severity === 'medium' ? 8 : 4), 0);
    const score = Math.max(12, Math.min(100, scoreRaw));
    const monthlyNeeded = gaps.filter((g) => g.per === 'month').reduce((s, g) => s + g.estPremium, 0);
    const aff = affordability({ monthly: monthlyNeeded, day: 0 });
    return {
      score,
      band: score >= 75 ? 'Well protected' : score >= 50 ? 'Partly protected' : 'Under-protected',
      members,
      existing,
      gaps,
      affordability: { monthly: monthlyNeeded, ...aff, plan: `Start the two most urgent covers now (${fmt(7499)} car renewal, then your mother's plan) and the rest after ${aff.startAfter ? dmy(aff.startAfter) : 'your next payment'}.` },
      answers: ans,
      simulated: true,
    };
  };

  const schemes = () => {
    const people = [
      { name: 'You', age: 34, taxpayer: true },
      { name: 'Mother', age: 62, taxpayer: false },
    ];
    return {
      schemes: SCHEMES.map((s) => ({
        ...s,
        eligible: people.filter((p) => p.age >= s.ages[0] && p.age <= s.ages[1] && !(s.taxpayerExcluded && p.taxpayer)).map((p) => p.name),
      })).map((s) => ({ ...s, status: s.eligible.length ? `Likely eligible: ${s.eligible.join(', ')}` : s.id === 'pmjay' ? 'Your mother qualifies at 70, or earlier if your family is on the list' : 'Not eligible on age or tax status' })),
      note: 'Eligibility shown is an estimate from age and tax status. Your bank or the scheme portal decides. Figures as published by the Government of India; check before enrolling.',
    };
  };

  // ─── documents ─────────────────────────────────────────────────────────────
  const words = (s) => String(s).toLowerCase().replace(/[^a-z0-9₹%\s-]/g, ' ').split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w));
  const STOP = new Set(['the', 'and', 'for', 'are', 'what', 'does', 'this', 'that', 'with', 'from', 'will', 'how', 'can', 'get', 'any', 'have', 'has', 'into', 'your', 'you', 'mine', 'policy', 'loan', 'card', 'when', 'there', 'about', 'which', 'would', 'should', 'much', 'many', 'doc', 'document', 'tell', 'please', 'is', 'my']);
  const answer = (docId, question) => {
    const doc = DOCS.find((x) => x.id === docId);
    if (!doc) throw { code: 404, error: 'Document not found' };
    const q = words(question);
    const ql = String(question).toLowerCase();
    const scored = doc.sections
      .map((s) => {
        let score = 0;
        for (const t of s.tags) if (ql.includes(t)) score += t.includes(' ') ? 3 : 2;
        const body = words(s.title + ' ' + s.text);
        for (const w of q) if (body.includes(w)) score += 1;
        return { s, score };
      })
      .filter((x) => x.score >= 2)
      .sort((a, b) => b.score - a.score);
    if (!scored.length)
      return { found: false, answer: "This document doesn't say. I won't guess on something this important — ask the issuer, or try another question.", citations: [], docId };
    const top = scored.slice(0, scored[1] && scored[1].score >= scored[0].score - 1 ? 2 : 1);
    return {
      found: true,
      answer: top.map((x) => x.s.plain).join(' '),
      citations: top.map((x) => ({ section: x.s.id, title: x.s.title, quote: x.s.text })),
      docId,
    };
  };

  const docList = () =>
    DOCS.map((x) => ({ id: x.id, kind: x.kind, title: x.title, issuer: x.issuer, ref: x.ref, pages: x.pages, added: iso(at(x.added)), summary: x.summary[0] }));

  // claim documents checklist, ticked from the document locker
  const claimChecklist = (type = 'reimbursement') => {
    const d = D();
    const have = new Set(d.intel.docs);
    const draft = d.intel.claims.find((c) => c.status === 'draft');
    const uploaded = new Set((draft && draft.uploaded) || []);
    const list =
      type === 'cashless'
        ? [
            { id: 'policy', label: 'Policy number', have: have.has('doc_health'), from: 'Family Health Shield (auto-filled)' },
            { id: 'id', label: 'Patient ID proof', have: have.has('doc_aadhaar'), from: 'Aadhaar from DigiLocker' },
            { id: 'preauth', label: 'Pre-authorisation form', have: true, from: 'Filled by the hospital desk' },
          ]
        : [
            { id: 'form', label: 'Claim form', have: true, from: 'Auto-filled from your policy' },
            { id: 'policy', label: 'Policy copy', have: have.has('doc_health'), from: 'My Documents' },
            { id: 'id', label: 'KYC of proposer', have: have.has('doc_aadhaar'), from: 'Aadhaar from DigiLocker' },
            { id: 'discharge', label: 'Discharge summary', have: uploaded.has('discharge'), from: 'From the hospital at discharge' },
            { id: 'bills', label: 'Original bills and payment receipts', have: uploaded.has('bills'), from: 'Hospital billing desk' },
            { id: 'reports', label: 'Investigation reports and prescriptions', have: uploaded.has('reports'), from: 'Hospital or lab' },
            { id: 'cheque', label: 'Cancelled cheque', have: true, from: 'HDFC Bank ••4453 (auto-filled)' },
          ];
    return { type, items: list, missing: list.filter((x) => !x.have).map((x) => x.label), section: type === 'cashless' ? '4.1' : '4.2' };
  };

  // ─── simulator ─────────────────────────────────────────────────────────────
  const simulate = (b) => {
    const product = b.product || 'loan';
    const amount = Number(b.amount) || (product === 'postpaid' ? 8000 : product === 'card' ? 20000 : product === 'insurance' ? 1050 : 100000);
    const months = Number(b.tenure) || (product === 'postpaid' ? 1 : product === 'card' ? 6 : product === 'insurance' ? 12 : 24);
    const defaults = { loan: 16, card: 42, postpaid: 0, purchase: 15, insurance: 0 };
    const rate = b.rate !== undefined && b.rate !== '' ? Number(b.rate) : defaults[product] ?? 16;
    const feePct = product === 'loan' ? 2.36 : product === 'card' ? 1.18 : 0;
    const fee = r0((amount * feePct) / 100);
    const recurring = product === 'insurance';
    const emi = recurring ? amount : r0(emiOf(amount, rate, months));
    const totalPayable = recurring ? amount * months : emi * months;
    const totalInterest = recurring ? 0 : r0(totalPayable - amount);
    // APR including fee: solve with simple bisection
    let apr = rate;
    if (fee && !recurring) {
      let lo = rate;
      let hi = rate + 40;
      for (let i = 0; i < 40; i++) {
        const m = (lo + hi) / 2;
        if (emiOf(amount - fee, m, months) > emi) hi = m;
        else lo = m;
      }
      apr = r2((lo + hi) / 2);
    }
    const tenures = recurring ? [] : (product === 'postpaid' ? [1, 3, 6] : [6, 12, 24, 36]).map((t) => ({ months: t, emi: r0(emiOf(amount, rate, t)), interest: r0(emiOf(amount, rate, t) * t - amount) }));

    const monthlyIncome = 63000; // average of the last 6 months of client payments (synthetic)
    const existingEmi = 4500;
    const dti = (emi + existingEmi) / monthlyIncome;
    const events = eventsFor(90);
    const sp = dailySpend();
    const start = liquidAccounts().reduce((s, a) => s + a.balance, 0);
    // cash effect of each product: when money comes in (or a bill is deferred) and when repayments start
    const credit = { loan: amount - fee, card: amount, postpaid: amount }[product] || 0;
    const creditDay = { loan: 2, card: 13, postpaid: 3 }[product] ?? 0;
    const firstDue = { loan: 36, card: 43, postpaid: 36, purchase: 30, insurance: 0 }[product] ?? 36;
    const instalments = Math.min(months, 3);
    const extra = () => {
      const list = events.slice();
      if (credit) list.push({ id: 'cr', day: creditDay, direction: 'in', amount: credit, kind: 'credit', certainty: 'fixed', status: 'expected' });
      for (let k = 0; k < instalments; k++) list.push({ id: 'em' + k, day: firstDue + k * 30, direction: 'out', amount: emi, status: 'due' });
      return list;
    };
    const run = (spendMul, shift, incomeCut = 0) => {
      const ev = extra(shift).map((e) => (e.direction === 'in' && e.kind === 'income' ? { ...e, amount: e.amount * (1 - incomeCut) } : e));
      const p = path(90, { spendMul, incomeShift: shift, events: ev, start, perDay: sp.perDay });
      const min = Math.min(...p);
      const neg = p.findIndex((v) => v < 0);
      return { minBalance: r0(min), firstShort: neg >= 0 ? iso(at(neg)) : null, ok: min >= 0 };
    };
    const best = run(0.85, -1);
    const expected = run(1, 0);
    const worst = run(1.2, 14);
    const drop = run(1, 0, 0.3);
    const base = (() => {
      const p = path(90, { spendMul: 1, incomeShift: 0, events, start, perDay: sp.perDay });
      return r0(Math.min(...p));
    })();

    const scoreNow = 742;
    const hardInquiry = product === 'insurance' ? 0 : product === 'postpaid' ? -4 : -9;
    const util = product === 'card' ? -12 : 0;
    const creditScore = {
      now: scoreNow,
      after3m: scoreNow + hardInquiry + util + (product === 'insurance' ? 0 : 4),
      after12m: scoreNow + (product === 'insurance' ? 0 : product === 'card' ? 18 : 22),
      missed: scoreNow - 85,
      factors: [
        product !== 'insurance' ? { label: 'New credit enquiry', effect: hardInquiry, detail: 'A small dip that fades in 3–6 months' } : null,
        product === 'card' ? { label: 'Higher card utilisation', effect: util, detail: `Carrying ${fmt(amount)} raises how much of your limit you use` } : null,
        product !== 'insurance' ? { label: 'On-time payments for a year', effect: 26, detail: 'Builds your record steadily' } : null,
        product !== 'insurance' ? { label: 'One missed EMI', effect: -85, detail: 'Stays on your report for years' } : null,
      ].filter(Boolean),
    };

    const verdict = !expected.ok && expected.minBalance < base ? 'risky' : !expected.ok ? 'stretch' : dti > 0.4 || !worst.ok ? 'stretch' : 'fits';
    const alternatives = [];
    if (product === 'loan' || product === 'purchase') {
      alternatives.push({ title: `Borrow ${fmt(Math.round(amount * 0.6 / 5000) * 5000)} instead`, detail: `EMI ${fmt(emiOf(Math.round(amount * 0.6 / 5000) * 5000, rate, months))}; keeps the worst case above zero`, route: null });
      alternatives.push({ title: 'Wait until Studio Kavya pays on 18 Dec', detail: 'Your shortfall is short-lived; you may not need to borrow at all', route: '/money-weather' });
      alternatives.push({ title: 'Paytm Postpaid for a smaller gap', detail: 'No interest if repaid by the due date, for gaps under ₹10,000', route: '/postpaid' });
    }
    if (product === 'card') {
      alternatives.push({ title: 'Convert to EMI at 15%', detail: `Rather than revolving at 42%: about ${fmt(emiOf(amount, 15, months))} a month`, route: null });
      alternatives.push({ title: 'Pay in full after your next income', detail: 'No interest at all if cleared by the due date', route: '/money-weather' });
    }
    if (product === 'postpaid') alternatives.push({ title: 'Spend from your bank balance in Careful mode', detail: 'Money Weather shows ₹ a day you can safely spend', route: '/money-weather' });
    if (product === 'insurance') alternatives.push({ title: 'Start after 18 Dec', detail: 'The first premium then lands after your client payment', route: '/money-weather' });

    const gap = base < 0 ? Math.abs(base) : 0;
    const insight =
      (product === 'loan' || product === 'purchase') && gap && amount > gap * 3
        ? `Your expected shortfall is about ${fmt(gap)} for a few days. This loan is ${Math.round(amount / gap)}× that and costs ${fmt(totalInterest + fee)} in interest and fees.`
        : product === 'card' && rate > 30
          ? `Revolving ${fmt(amount)} at ${rate}% costs ${fmt(totalInterest)} over ${months} months.`
          : null;

    return {
      product,
      insight,
      amount,
      months,
      rate,
      fee,
      apr,
      emi,
      totalInterest,
      totalPayable: r0(totalPayable + fee),
      tenures,
      emiShare: r2(dti * 100),
      verdict,
      verdictText: {
        fits: `This fits. EMIs take ${Math.round(dti * 100)}% of your usual income and even a slow month stays above zero.`,
        stretch: !expected.ok
          ? `This doesn't add to your gap, but it doesn't close it either: you still run short around ${dmy(expected.firstShort)}.`
          : `Possible, but tight: ${!worst.ok ? `if a client pays late, you run short around ${dmy(worst.firstShort)}` : `EMIs would take ${Math.round(dti * 100)}% of your income`}.`,
        risky: `Not advisable now: it deepens your expected shortfall to ${fmt(expected.minBalance)} around ${dmy(expected.firstShort)}.`,
      }[verdict],
      scenarios: [
        { id: 'best', label: 'Best case', note: 'Clients pay on time, spending 15% lower', ...best },
        { id: 'expected', label: 'Expected', note: 'Payments on their usual dates', ...expected },
        { id: 'worst', label: 'Worst case', note: 'A client pays 2 weeks late, spending 20% higher', ...worst },
        { id: 'drop', label: 'Income drops 30%', note: 'A quieter quarter of freelance work', ...drop },
      ],
      baseMin: base,
      creditScore,
      alternatives,
      disclaimer: 'An estimate, not an offer or an approval. Lenders decide on their own checks.',
      simulated: true,
    };
  };

  // ─── Paytm Assist (always-on agent) ────────────────────────────────────────
  const STAGES = ['Observe', 'Understand', 'Predict', 'Decide', 'Prepare', 'Approve', 'Act', 'Monitor'];
  const tasks = () => {
    const d = D();
    const w = weather(30);
    const st = d.intel.taskState;
    const list = [];
    const mk = (t) => {
      const s = st[t.id] || {};
      const status = s.dismissed ? 'dismissed' : s.done || t.doneWhen ? 'done' : s.snoozed ? 'snoozed' : t.status || 'needs-approval';
      const reached = status === 'done' ? 7 : t.stage;
      list.push({ ...t, status, stages: STAGES.map((label, i) => ({ label, detail: t.trail[i] || '', state: i < reached ? 'done' : i === reached ? (status === 'done' ? 'done' : 'progress') : 'pending' })) });
    };
    mk({
      id: 't_motor',
      title: 'Renew car insurance before it lapses',
      summary: `MH02 CK 4417 expires in 7 days. Best quote ${fmt(7499)}, keeps your 35% no-claim bonus.`,
      priority: 'high',
      due: iso(at(7)),
      stage: 5,
      doneWhen: !!d.intel.paid.ob_motor,
      confidence: 'High',
      why: 'Your policy schedule shows expiry in 7 days, and lapsed cover is illegal to drive on.',
      sources: [{ label: 'Motor policy schedule, section S4 and S5', docId: 'doc_motor' }, { label: '3 quotes compared today' }],
      willDo: `Pay ${fmt(7499)} to ICICI Lombard from your HDFC account after you enter your UPI PIN.`,
      wontDo: 'It will not add zero-depreciation or any add-on you have not chosen.',
      approval: { kind: 'pay', obligationId: 'ob_motor', amount: 7499, payee: 'ICICI Lombard', title: 'Car insurance renewal · MH02 CK 4417' },
      trail: ['Read your motor policy schedule', 'Expiry in 7 days; no-claim bonus at risk', 'Renewing now costs less than after expiry', 'ICICI Lombard is cheapest for the same cover', 'Renewal ready with your details filled in', 'Waiting for your UPI PIN', '', 'Will confirm the new policy arrives'],
    });
    if (w.shortfall)
      mk({
        id: 't_shortfall',
        title: `Get ahead of a ${fmt(w.shortfall.amount)} shortfall on ${dmy(w.shortfall.date)}`,
        summary: 'Rent, school fees and your card bill all fall before Studio Kavya pays. Two free fixes are ready.',
        priority: 'high',
        due: w.shortfall.date,
        stage: 4,
        status: 'review',
        confidence: w.shortfall.confidence,
        why: 'Money Weather expects your bank balance to dip below zero before your next income arrives.',
        sources: [{ label: 'Your balances and 30 days of payments' }, { label: '6 upcoming bills and 3 AutoPay mandates' }, { label: 'Studio Kavya paid late on 3 of 4 invoices' }],
        willDo: 'Show you the options. Nothing changes until you pick one.',
        wontDo: 'It will not borrow, sell investments or move money on its own.',
        approval: { kind: 'review', route: '/money-weather' },
        trail: ['Read balances, bills and income', 'Found 6 bills before your next income', `Shortfall of ${fmt(w.shortfall.range[0])}–${fmt(w.shortfall.range[1])}`, 'Ranked fixes by cost to you', 'Drafted a rent message and a client reminder', 'Waiting for you to choose', '', 'Will re-check daily'],
      });
    mk({
      id: 't_remind',
      title: 'Send a payment reminder to Studio Kavya',
      summary: 'Invoice INV-0142 for ₹45,000 is due on 18 Dec. A friendly reminder is drafted.',
      priority: 'medium',
      due: iso(at(4)),
      stage: 5,
      confidence: 'Medium',
      why: 'This client paid 6–14 days late on 3 of the last 4 invoices, and your shortfall depends on this payment.',
      sources: [{ label: 'Payment history from Studio Kavya' }],
      willDo: 'Send the message below on WhatsApp from your number, after you approve.',
      wontDo: 'It will not follow up again without asking you.',
      draft: 'Hi Kavya, hope the launch went well! Sharing invoice INV-0142 (₹45,000) for the November work, due 18 Dec. Payment link: paytm.me/vansh-inv0142. Thank you! — Vansh',
      approval: { kind: 'send', to: 'Kavya Menon · Studio Kavya' },
      trail: ['Read past client payments', 'This client often pays late', 'A late payment widens your shortfall', 'A reminder 2 weeks ahead is polite and effective', 'Message drafted with a payment link', 'Waiting for your OK to send', '', 'Will tell you when the payment arrives'],
    });
    mk({
      id: 't_rent',
      title: 'Ask your landlord to split December rent',
      summary: '₹17,000 on 5 Dec and ₹5,000 on 19 Dec closes most of the gap.',
      priority: 'medium',
      due: iso(at(5)),
      stage: 5,
      confidence: 'Medium',
      why: 'Splitting rent is free, unlike paying the card bill late or borrowing.',
      sources: [{ label: 'Rent paid to Himanshu Pal on the 5th, 6 months running' }],
      willDo: 'Send this message to Himanshu Pal after you approve.',
      wontDo: 'It will not change the rent payment unless he agrees and you confirm.',
      draft: 'Hi Himanshu ji, a client payment lands on 18 Dec this month. Could I pay ₹17,000 on 5 Dec and the remaining ₹5,000 on 19 Dec? Thank you for understanding. — Vansh, Flat 702',
      approval: { kind: 'send', to: 'Himanshu Pal' },
      trail: ['Read your rent history', 'Rent is the largest bill before your income', 'A split costs nothing', 'Better than paying the card minimum', 'Message drafted', 'Waiting for your OK to send', '', 'Will update your forecast if he agrees'],
    });
    mk({
      id: 't_mother',
      title: "Protect your mother's health",
      summary: 'Asha (62) has no health cover. Senior plans from ₹2,480 a month.',
      priority: 'medium',
      stage: 4,
      status: 'review',
      doneWhen: (d.policies || []).some((p) => String(p.members || '').includes('parents')),
      confidence: 'High',
      why: 'Your family policy names only you and Aarav (policy section 1.1). Waiting periods start from the day a policy begins, so earlier is better.',
      sources: [{ label: 'Family Health Shield, section 1.1', docId: 'doc_health' }],
      willDo: 'Take you to a Protection check with plans compared for her age.',
      wontDo: 'It will not buy a plan or share her details with an insurer without you.',
      approval: { kind: 'review', route: '/insurance/advisor' },
      trail: ['Read your health policy', 'Your mother is not insured', 'One hospital stay at 62 costs ₹2–4 lakh', 'A senior plan is the right fit', 'Plans shortlisted', 'Waiting for you to review', '', ''],
    });
    const spotify = (d.mandates || []).find((m) => m.name === 'Spotify');
    if (spotify)
      mk({
        id: 't_spotify',
        title: 'Pause Spotify — unused for 41 days',
        summary: `${fmt(spotify.amount)} renews in ${Math.max(0, dayIndex(spotify.nextDebit))} days. You can resume any time.`,
        priority: 'low',
        due: spotify.nextDebit,
        stage: 5,
        doneWhen: spotify.status !== 'active',
        confidence: 'Medium',
        why: 'No Spotify payments or app activity linked to this mandate in 41 days.',
        sources: [{ label: 'UPI AutoPay mandate since ' + dmy(spotify.since) }],
        willDo: 'Pause this AutoPay mandate after your UPI PIN.',
        wontDo: 'It will not cancel your account or touch other subscriptions.',
        approval: { kind: 'mandate', mandateId: spotify.id, action: 'pause' },
        trail: ['Read your AutoPay mandates', 'Spotify looks unused', 'Saves ₹119 a month', 'Pausing is reversible', 'Ready to pause', 'Waiting for your UPI PIN', '', ''],
      });
    const order = { 'needs-approval': 0, review: 1, snoozed: 2, done: 3, dismissed: 4 };
    list.sort((a, b) => order[a.status] - order[b.status] || (a.priority === 'high' ? -1 : 1));
    return list;
  };

  const ask = (q) => {
    const s = String(q || '').toLowerCase();
    const w = weather(30);
    const num = Number((s.match(/₹?\s?([\d,]{3,})/) || [])[1]?.replace(/,/g, '') || 0);
    if (/afford|buy|spend\s+₹?\d|purchase/.test(s) && num) {
      const a = affordability({ amount: num });
      return { answer: a.text, sources: ['Money Weather forecast', 'Your bills and income for 60 days'], links: [{ label: 'See the forecast', route: '/money-weather' }, { label: 'Simulate an EMI instead', route: `/simulate?product=purchase&amount=${num}` }] };
    }
    if (/short|low|negative|why.*balance|12 dec|enough money|run out/.test(s)) {
      return { answer: w.shortfall ? `${w.shortfall.text} The biggest bills before then: ${w.shortfall.factors.filter((f) => f.kind === 'out').sort((a, b) => b.amount - a.amount).slice(0, 3).map((f) => `${f.label} (${fmt(f.amount)})`).join(', ')}.` : w.sub, sources: ['Money Weather forecast'], links: [{ label: 'See fixes', route: '/money-weather' }] };
    }
    if (/bill|due|upcoming|pay next|this week/.test(s)) {
      const next = w.events.filter((e) => e.direction === 'out' && e.status !== 'paid').slice(0, 3);
      return { answer: 'Next up: ' + next.map((e) => `${e.title}, ${fmt(e.amount)} on ${dmy(e.date)}`).join('; ') + '.', sources: ['Your bills, EMIs and AutoPay'], links: [{ label: 'Calendar', route: '/money-weather?tab=calendar' }] };
    }
    if (/mother|mom|maa|parent/.test(s)) return { answer: 'Your mother is not covered by your family health policy; she is only the nominee (section 1.1). A senior plan for ₹5 lakh starts around ₹2,480 a month.', sources: ['Family Health Shield, section 1.1'], links: [{ label: 'Protection check', route: '/insurance/advisor' }] };
    if (/cover|insur|claim|hospital|room/.test(s)) {
      const a = answer('doc_health', q);
      return { answer: a.answer, sources: a.citations.map((c) => `Family Health Shield, section ${c.section}`), links: [{ label: 'Is this covered?', route: '/insurance/covered' }] };
    }
    if (/subscri|netflix|spotify|autopay/.test(s)) return { answer: w.subscriptions.map((x) => `${x.name} ${fmt(x.amount)} (${x.usage.toLowerCase()})`).join('; ') + '. Spotify looks unused.', sources: ['UPI AutoPay mandates'], links: [{ label: 'Manage AutoPay', route: '/autopay' }] };
    if (/budget|spend|day/.test(s)) return { answer: w.budget.text, sources: ['Money Weather budget'], links: [{ label: 'Budget', route: '/money-weather?tab=budget' }] };
    if (/loan|emi|borrow/.test(s)) {
      const sim = simulate({ product: 'loan', amount: num || 100000 });
      return { answer: `A ${fmt(sim.amount)} loan over ${sim.months} months is about ${fmt(sim.emi)} a month. ${sim.verdictText}`, sources: ['Decision simulator'], links: [{ label: 'Simulate', route: `/simulate?product=loan&amount=${sim.amount}` }] };
    }
    if (/pay|send|transfer/.test(s)) return { answer: "I can prepare a payment, but I never send money from a message or by voice. Open Pay Anyone, or approve a prepared task with your UPI PIN.", sources: [], links: [{ label: 'Your tasks', route: '/assist' }] };
    return { answer: 'I can answer about your upcoming bills, a shortfall, what you can afford, your insurance cover, subscriptions or a loan. Try "Can I afford ₹12,000 for a phone?"', sources: [], links: [] };
  };

  // ─── merchant intelligence ─────────────────────────────────────────────────
  const mDaily = () => {
    const d = D();
    const byDay = {};
    for (const p of d.mpayments) {
      if (p.status !== 'success') continue;
      const k = ymd(new Date(p.createdAt));
      byDay[k] = (byDay[k] || 0) + p.amount;
    }
    const days = [];
    for (let i = 42; i >= 1; i--) {
      const dt = at(-i);
      days.push({ date: ymd(dt), dow: dt.getDay(), total: byDay[ymd(dt)] || 0 });
    }
    const today = byDay[ymd(new Date())] || 0;
    return { days, today };
  };
  const MEXPENSES = [
    { id: 'me_salary', title: 'Staff salaries · 2 helpers', amount: 16000, day: 2, kind: 'salary' },
    { id: 'me_hul', title: 'Distributor · HUL stock order', amount: 48000, day: 2, kind: 'stock', creditable: true },
    { id: 'me_rental', title: 'Soundbox rental', amount: 125, day: 2, kind: 'fee' },
    { id: 'me_rent', title: 'Shop rent', amount: 25000, day: 6, kind: 'rent' },
    { id: 'me_festive', title: 'Christmas and New Year stock', amount: 22000, day: 8, kind: 'stock', creditable: true },
    { id: 'me_elec', title: 'Shop electricity', amount: 4800, day: 8, kind: 'bill' },
    { id: 'me_hul2', title: 'Distributor · HUL stock order', amount: 48000, day: 9, kind: 'stock', creditable: true },
    { id: 'me_salary2', title: 'Staff salaries · 2 helpers', amount: 16000, day: 32, kind: 'salary' },
  ];

  const mWeather = (horizon = 14) => {
    const d = D();
    const H = Math.max(7, Math.min(30, Number(horizon) || 14));
    const { days, today } = mDaily();
    const dowAvg = {};
    const dowSd = {};
    for (let k = 0; k < 7; k++) {
      const v = days.filter((x) => x.dow === k).map((x) => x.total);
      const m = v.reduce((s, x) => s + x, 0) / (v.length || 1);
      dowAvg[k] = m;
      dowSd[k] = Math.sqrt(v.reduce((s, x) => s + (x - m) ** 2, 0) / (v.length || 1));
    }
    const recent = days.slice(-14).reduce((s, x) => s + x.total, 0);
    const prior = days.slice(-28, -14).reduce((s, x) => s + x.total, 0);
    const trend = prior ? recent / prior - 1 : 0;
    const growth = 1 + Math.max(-0.1, Math.min(0.1, trend)) / 2;
    const revenue = [];
    for (let i = 0; i <= H; i++) {
      const dt = at(i);
      const m = dowAvg[dt.getDay()] * growth;
      const sd = dowSd[dt.getDay()];
      revenue.push({ day: i, date: iso(dt), p10: r0(Math.max(0, m - 1.28 * sd)), p50: r0(m), p90: r0(m + 1.28 * sd), festive: [24, 25, 31].includes(dt.getDate()) && dt.getMonth() === 11 });
    }
    const unsettled = d.mpayments.filter((p) => !p.settlementId && p.status === 'success').reduce((s, p) => s + p.amount, 0);
    const split = MEXPENSES.flatMap((e) =>
      e.id === 'me_festive' && d.mintel.done.festive
        ? [{ ...e, amount: e.amount / 2, title: e.title + ' · first half' }, { ...e, id: 'me_festive_b', day: 21, amount: e.amount / 2, title: e.title + ' · second half' }]
        : [e],
    );
    const expenses = split.filter((e) => e.day <= H).map((e) => ({ ...e, date: iso(at(e.day)), status: d.mintel.paid[e.id] ? 'paid' : 'due', deferred: !!d.mintel.done['defer_' + e.id] }));
    const collected = d.mintel.udhaar.filter((u) => d.mintel.done['collect_' + u.id]).reduce((s, u) => s + u.amount, 0);
    const run = (key) => {
      let bal = d.mintel.bank;
      const out = [];
      for (let i = 0; i <= H; i++) {
        // yesterday's collections settle at 10am; today's unsettled lands tomorrow
        if (i === 1) bal += unsettled + (key === 'p10' ? collected / 2 : collected);
        if (i >= 2) bal += revenue[i - 1][key];
        for (const e of expenses) {
          if (e.status === 'paid') continue;
          const day = e.deferred ? e.day + 7 : e.day;
          if (day === i) bal -= e.amount;
        }
        out.push(bal);
      }
      return out;
    };
    const p50 = run('p50');
    const p10 = run('p10');
    const p90 = run('p90');
    const series = p50.map((v, i) => ({ day: i, date: iso(at(i)), p10: r0(p10[i]), p50: r0(v), p90: r0(p90[i]) }));
    const negDay = series.findIndex((s) => s.p50 < 0);
    const riskDay = series.findIndex((s) => s.p10 < 0);
    let shortfall = null;
    if (negDay >= 0 || riskDay >= 0) {
      const day = negDay >= 0 ? negDay : riskDay;
      const depth = Math.min(...series.slice(day, day + 5).map((s) => (negDay >= 0 ? s.p50 : s.p10)));
      shortfall = {
        day,
        date: series[day].date,
        amount: r0(Math.abs(depth)),
        expected: negDay >= 0,
        confidence: negDay >= 0 && series[day].p90 < 0 ? 'High' : negDay >= 0 ? 'Medium' : 'Low',
        text: `${negDay >= 0 ? 'Your bank balance is likely to fall' : 'On a slow week your balance could fall'} about ${fmt(depth)} short on ${dmy(series[day].date)}, when ${expenses.filter((e) => e.day <= day && e.day >= day - 1 && e.status !== 'paid' && !e.deferred && e.amount > 4000).map((e) => e.title.split(' · ')[e.title.startsWith('Distributor') ? 1 : 0]).join(', ').replace(/, ([^,]*)$/, ' and $1')} fall due together.`,
        factors: expenses.filter((e) => e.day <= day && e.status !== 'paid').map((e) => ({ label: e.title, amount: e.amount, date: e.date })),
      };
    }
    const udhaar = d.mintel.udhaar.filter((u) => !d.mintel.done['collect_' + u.id]);
    const udhaarTotal = udhaar.reduce((s, u) => s + u.amount, 0);
    const interventions = shortfall
      ? [
          { id: 'collect', title: `Collect ${fmt(udhaarTotal)} pending udhaar`, body: `${udhaar.map((u) => u.name.split(' ')[0]).join(', ')} owe you. Send each a payment link.`, effect: fmt(udhaarTotal), cost: 'Free', suitability: 'good', done: !udhaar.length },
          { id: 'defer', title: 'Ask the HUL distributor for 7 days credit', body: 'You have paid every order on time for 8 months. A message is drafted.', effect: 'Moves ₹48,000 by a week', cost: 'Free if they agree', suitability: 'good', done: !!d.mintel.done.defer_me_hul2 },
          { id: 'festive', title: 'Split the festive stock order', body: 'Buy half now and half on 20 Dec when collections pick up.', effect: 'Moves ₹11,000 later', cost: 'Small risk of running out', suitability: 'ok', done: !!d.mintel.done.festive },
          { id: 'loan', title: 'Working capital loan', body: 'Covers the gap now; repaid as a small cut of daily collections.', effect: 'Covers it fully', cost: 'Interest ~1.5% a month', suitability: 'last', route: '/loan' },
        ]
      : [];
    const avg = days.slice(-28).reduce((s, x) => s + x.total, 0) / 28;
    return {
      condition: !shortfall ? 'clear' : shortfall.expected ? 'storm' : 'cloudy',
      headline: !shortfall ? `Clear for the next ${H} days` : shortfall.expected ? `Cash short on ${dmy(shortfall.date)}` : `Tight around ${dmy(shortfall.date)}`,
      sub: shortfall ? shortfall.text : `Expected collections ${fmt(revenue.slice(1).reduce((s, x) => s + x.p50, 0))} over ${H} days.`,
      bank: d.mintel.bank,
      unsettled,
      today,
      series,
      revenue,
      expenses,
      shortfall,
      interventions,
      avgDaily: r0(avg),
      trendPct: r2(trend * 100),
      forecastTotal: r0(revenue.slice(1).reduce((s, x) => s + x.p50, 0)),
      bestDay: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][Object.entries(dowAvg).sort((a, b) => b[1] - a[1])[0][0]],
      slowDay: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][Object.entries(dowAvg).sort((a, b) => a[1] - b[1])[0][0]],
      udhaar,
      assumptions: ['Collections by weekday from the last 6 weeks, adjusted for the recent trend', 'Settlements reach your bank at 10 am the next day', 'Only collections through Paytm are counted; cash sales are not visible'],
      simulated: true,
    };
  };

  const mHealth = () => {
    const d = D();
    const { days } = mDaily();
    const last28 = days.slice(-28).map((x) => x.total);
    const mean = last28.reduce((s, x) => s + x, 0) / 28;
    const sd = Math.sqrt(last28.reduce((s, x) => s + (x - mean) ** 2, 0) / 28);
    const cv = sd / mean;
    const recent = days.slice(-14).reduce((s, x) => s + x.total, 0);
    const prior = days.slice(-28, -14).reduce((s, x) => s + x.total, 0);
    const trend = recent / prior - 1;
    const since = at(-30, 0);
    const payers = {};
    for (const p of d.mpayments) if (new Date(p.createdAt) >= since) payers[p.payerName] = (payers[p.payerName] || 0) + 1;
    const repeat = Object.values(payers).filter((n) => n > 1).length / Math.max(1, Object.keys(payers).length);
    const w = mWeather(14);
    const monthlyOut = MEXPENSES.filter((e) => e.day <= 30).reduce((s, e) => s + e.amount, 0) / 1.1;
    const bufferDays = r0(d.mintel.bank / (monthlyOut / 30));
    const comp = [
      { id: 'growth', label: 'Sales trend', score: Math.max(0, Math.min(100, r0(60 + trend * 200))), detail: `${trend >= 0 ? 'Up' : 'Down'} ${Math.abs(r0(trend * 100))}% over the last 2 weeks` },
      { id: 'steady', label: 'Steady sales', score: Math.max(0, Math.min(100, r0(100 - cv * 160))), detail: `Daily sales usually within ${r0(cv * 100)}% of your average` },
      { id: 'repeat', label: 'Repeat customers', score: Math.max(0, Math.min(100, r0(repeat * 100))), detail: `${r0(repeat * 100)}% of last month's payers came back` },
      { id: 'buffer', label: 'Cash buffer', score: Math.max(0, Math.min(100, r0(bufferDays * 9))), detail: `Bank balance covers ${bufferDays} days of expenses` },
      { id: 'credit', label: 'Bills paid on time', score: 92, detail: 'Distributor and rent paid on time for 8 months' },
    ];
    const score = r0(comp.reduce((s, c) => s + c.score, 0) / comp.length);
    const alerts = [];
    if (w.shortfall) alerts.push({ id: 'al_short', tone: 'warn', title: w.headline, body: w.shortfall.text, route: '/business-health' });
    const tax = mTax();
    alerts.push(tax.gst.monthsToThreshold === 0 ? { id: 'al_gst', tone: 'warn', title: 'You may need to register for GST', body: `Your Paytm collections alone annualise to ${fmt(tax.annualised)}, above the ₹40 lakh limit.`, route: '/tax' } : { id: 'al_gst', tone: 'info', title: `GST registration may be needed in about ${tax.gst.monthsToThreshold} months`, body: `Your Paytm collections annualise to ${fmt(tax.annualised)}.`, route: '/tax' });
    alerts.push({ id: 'al_ins', tone: 'info', title: 'Your stock is not insured', body: 'About ₹3.2 lakh of stock with no fire or theft cover.', route: '/shop-insurance' });
    if (w.udhaar.length) alerts.push({ id: 'al_udhaar', tone: 'info', title: `${fmt(w.udhaar.reduce((s, u) => s + u.amount, 0))} udhaar is pending`, body: 'Send payment links to collect it.', route: '/business-health' });
    return {
      score,
      band: score >= 75 ? 'Strong' : score >= 55 ? 'Steady' : 'Needs attention',
      components: comp,
      strengths: comp.filter((c) => c.score >= 70).map((c) => c.label),
      watch: comp.filter((c) => c.score < 55).map((c) => c.label),
      alerts,
      monthlySales: r0(mean * 30),
      simulated: true,
    };
  };

  const mLoan = () => {
    const d = D();
    const { days } = mDaily();
    const last = days.slice(-28).map((x) => x.total).sort((a, b) => a - b);
    const avg = last.reduce((s, x) => s + x, 0) / last.length;
    const slow = last[Math.floor(last.length * 0.1)];
    const monthly = avg * 30;
    const eligible = Math.min(500000, Math.round((monthly * 1.2) / 5000) * 5000);
    const comfortableDaily = slow * 0.12;
    const rate = 1.53; // per month, from the offer
    const dailyFor = (P, days = 365) => {
      const interest = P * (rate / 100) * 12 * (days / 365);
      return (P + interest) / days;
    };
    const comfortable = Math.min(eligible, Math.floor((comfortableDaily * 365) / (1 + (rate / 100) * 12) / 5000) * 5000);
    const kyc = d.merchantKyc || {};
    const checks = [
      { label: 'Business KYC', ok: kyc.business === 'done', detail: kyc.business === 'done' ? 'Verified' : 'Pending' },
      { label: 'Identity KYC', ok: kyc.identity === 'done', detail: kyc.identity === 'done' ? 'Verified' : 'Pending' },
      { label: 'Address proof', ok: kyc.address === 'done', detail: kyc.address === 'done' ? 'Verified' : 'Upload shop address proof', route: '/onboarding' },
      { label: '6 weeks of Paytm collections', ok: true, detail: `${fmt(monthly)} a month on average` },
      { label: 'No missed loan repayments', ok: true, detail: 'No active loans' },
      { label: 'Udyam registration', ok: false, detail: 'Optional; helps with MUDRA and CGTMSE', route: '/tax' },
    ];
    const readiness = r0((checks.filter((c) => c.ok).length / checks.length) * 100);
    return {
      readiness,
      eligible,
      comfortable,
      avgDaily: r0(avg),
      slowDay: r0(slow),
      checks,
      options: [50000, 100000, comfortable, 200000, eligible]
        .filter((v, i, a) => v > 0 && a.indexOf(v) === i)
        .sort((a, b) => a - b)
        .map((amount) => {
          const daily = r0(dailyFor(amount));
          const share = daily / slow;
          return { amount, daily, share: r2(share * 100), verdict: share <= 0.12 ? 'comfortable' : share <= 0.2 ? 'stretch' : 'risky' };
        }),
      disclaimer: 'Readiness is an estimate from your Paytm data. The lending partner decides approval, amount and rate.',
      simulated: true,
    };
  };

  const mTax = () => {
    const { days } = mDaily();
    const avg = days.slice(-28).reduce((s, x) => s + x.total, 0) / 28;
    const annual = r0(avg * 365);
    const threshold = 4000000;
    const monthlyGrowth = 0.012;
    let months = 0;
    let v = annual;
    while (v < threshold && months < 36) {
      v *= 1 + monthlyGrowth;
      months++;
    }
    const profit44AD = r0(annual * 0.06);
    return {
      annualised: annual,
      gst: {
        threshold,
        registered: false,
        monthsToThreshold: annual >= threshold ? 0 : months,
        status: annual >= threshold ? 'Likely required now' : `Not required yet · about ${months} months away`,
        text: `Your Paytm collections annualise to ${fmt(annual)}. For goods in Maharashtra, GST registration is required above ₹40 lakh of total turnover a year, and cash sales count too.`,
        composition: 'Once registered, the composition scheme lets a shop under ₹1.5 crore pay 1% of turnover each quarter, with simpler filing.',
      },
      incomeTax: {
        scheme: 'Presumptive taxation, section 44AD',
        text: `Declare 6% of digital receipts (8% of cash) as profit, with no books of account needed. On your UPI collections that is about ${fmt(profit44AD)} a year.`,
        profit: profit44AD,
        advance: 'Under 44AD, advance tax is paid in one instalment by 15 March.',
      },
      tds: { text: 'TDS does not apply to UPI collections from customers. It may apply if you pay rent above ₹50,000 a month or contractor fees above the limits.', applies: false },
      calendar: [
        { date: '15 Mar', title: 'Advance tax (44AD)', note: 'Single instalment' },
        { date: '31 Jul', title: 'Income tax return (ITR-4)', note: 'For FY 2025-26' },
        { date: 'On registration', title: 'GST: CMP-08 quarterly, by the 18th', note: 'If you choose the composition scheme' },
      ],
      schemes: MSME_SCHEMES,
      note: 'General guidance from public rules, not tax advice. Thresholds differ by state; confirm with a tax professional.',
      simulated: true,
    };
  };

  const mInsurance = () => ({
    stockValue: 320000,
    fixtures: 150000,
    gaps: [
      { id: 'shop', title: 'Shop insurance: fire, theft and flood', cover: 'Stock ₹3.2 lakh + fixtures ₹1.5 lakh', premium: 2150, per: 'year', why: 'Your stock is your largest asset. A single fire or break-in would wipe out about a month of sales.', severity: 'high' },
      { id: 'health', title: 'Health cover for you', cover: '₹5 lakh', premium: 690, per: 'month', why: 'A hospital stay would mean closing the shop and paying from your stock money.', severity: 'medium' },
      { id: 'pmsby', title: 'Accident cover for you and 2 staff (PMSBY)', cover: '₹2 lakh each', premium: 60, per: 'year', why: 'A government scheme: ₹20 a year a person.', severity: 'low' },
    ],
    stockEstimate: 'Estimated from 4 weeks of distributor payments and your sales. Correct it if wrong.',
    affordability: 'Paying ₹2,150 for shop insurance this week is fine; it is under a quarter of one day’s collections.',
    simulated: true,
  });

  // ─── routes ────────────────────────────────────────────────────────────────
  return {
    'GET /c/intel/weather': (q) => weather(q.days),
    'POST /c/intel/mode': (_q, b) => {
      const d = D();
      if (!['auto', 'normal', 'careful', 'saver'].includes(b.mode)) throw { code: 400, error: 'Unknown mode' };
      d.intel.mode = b.mode;
      log(`Money Weather mode set to ${b.mode === 'auto' ? 'Auto' : MODES[b.mode].label}`, 'control');
      save();
      return weather(30);
    },
    'GET /c/intel/afford': (q) => affordability({ amount: q.amount, monthly: q.monthly, day: q.day }),
    'POST /c/intel/obligation/pay': (_q, b) => {
      const d = D();
      const ob = OBLIGATIONS.find((o) => o.id === b.id);
      if (!ob) throw { code: 404, error: 'Bill not found' };
      if (d.intel.paid[ob.id]) throw { code: 400, error: 'Already paid' };
      const amount = Number(b.amount) || ob.amount;
      const acc = d.accounts.find((a) => a.id === b.accountId) || d.accounts.find((a) => a.primary);
      if (acc.balance < amount) throw { code: 400, error: `Insufficient balance in ${acc.bank}` };
      acc.balance = r2(acc.balance - amount);
      const txn = { id: 't_' + ref().slice(0, 10), direction: 'debit', amount, party: ob.payee, note: ob.note || ob.title, category: ob.category === 'Insurance' ? 'Insurance' : 'Bill Payments', accountId: acc.id, status: 'success', createdAt: iso(new Date()), upiRef: ref(), method: ob.kind === 'insurance' ? 'insurance' : 'bill' };
      d.txns.unshift(txn);
      const coins = Math.max(1, Math.round(amount / 25));
      d.user.goldCoins += coins;
      if (amount >= ob.amount) d.intel.paid[ob.id] = iso(new Date());
      if (ob.id === 'ob_motor') {
        d.policies ||= [];
        d.policies.push({ id: 'POL' + ref().slice(0, 9), planId: 'motor_renewal', insurer: 'ICICI Lombard', startsAt: iso(at(7)), members: 'MH02 CK 4417' });
      }
      log(`Paid ${fmt(amount)} for ${ob.title} after your UPI PIN`, 'act');
      save();
      return { txn, coins };
    },
    'GET /c/intel/protection': () => protection(),
    'POST /c/intel/protection/answer': (_q, b) => {
      const d = D();
      d.intel.answers[b.id] = b.answer;
      save();
      return protection();
    },
    'GET /c/intel/schemes': () => schemes(),
    'GET /c/intel/docs': () => ({ docs: docList() }),
    'GET /c/intel/doc': (q) => {
      const doc = DOCS.find((x) => x.id === q.id);
      if (!doc) throw { code: 404, error: 'Document not found' };
      return { doc: { ...doc, added: iso(at(doc.added)) }, suggested: doc.id === 'doc_health' ? ['Is my mother covered?', 'What is the room rent limit?', 'Is cataract surgery covered?', 'How do I claim?'] : doc.id === 'doc_kfs' ? ['What are the fees?', 'Can I close the loan early?', 'What if I miss an EMI?', 'Can I cancel?'] : doc.id === 'doc_motor' ? ['What happens if I renew late?', 'Is zero depreciation included?', 'Is flood damage covered?'] : ['What is the minimum due?', 'What if I pay only the minimum?'] };
    },
    'POST /c/intel/docs/ask': (_q, b) => {
      const doc = DOCS.find((x) => x.id === b.docId);
      const res = answer(b.docId, b.question);
      if (/mother|mom|parent/.test(String(b.question).toLowerCase()) && b.docId === 'doc_health')
        return { found: true, answer: 'No. The policy covers only the insured persons named in the schedule: you and Aarav. Your mother is listed only as the nominee.', citations: [{ section: '1.1', title: doc.sections[0].title, quote: doc.sections[0].text }, { section: 'Schedule', title: 'Insured members', quote: `Insured members: ${doc.fields['Insured members']}. Nominee: ${doc.fields.Nominee}.` }], docId: b.docId };
      return res;
    },
    'GET /c/intel/scenarios': () => ({ scenarios: HEALTH_SCENARIOS.map(({ id, label, bill }) => ({ id, label, bill })) }),
    'GET /c/intel/covered': (q) => {
      const s = HEALTH_SCENARIOS.find((x) => x.id === q.id);
      if (!s) throw { code: 404, error: 'Scenario not found' };
      const doc = DOCS[0];
      return { ...s, paidByInsurer: Math.max(0, s.bill - s.outOfPocket), citations: s.sections.map((id) => { const sec = doc.sections.find((x) => x.id === id); return { section: id, title: sec.title, quote: sec.text }; }), simulated: true };
    },
    'GET /c/intel/claim/checklist': (q) => claimChecklist(q.type),
    'POST /c/intel/claim/upload': (_q, b) => {
      const d = D();
      let c = d.intel.claims.find((x) => x.status === 'draft');
      if (!c) {
        c = { id: 'CLM' + ref().slice(0, 7), status: 'draft', uploaded: [], at: iso(new Date()) };
        d.intel.claims.unshift(c);
      }
      if (!c.uploaded.includes(b.item)) c.uploaded.push(b.item);
      save();
      return claimChecklist(b.type);
    },
    'POST /c/intel/claim/submit': (_q, b) => {
      const d = D();
      const list = claimChecklist(b.type);
      if (list.missing.length) throw { code: 400, error: `Still missing: ${list.missing.join(', ')}` };
      const c = d.intel.claims.find((x) => x.status === 'draft') || { id: 'CLM' + ref().slice(0, 7), uploaded: [] };
      Object.assign(c, { status: 'submitted', type: b.type, patient: b.patient, hospital: b.hospital, amount: Number(b.amount), at: iso(new Date()) });
      if (!d.intel.claims.includes(c)) d.intel.claims.unshift(c);
      log(`Submitted ${b.type} claim ${c.id} with ${list.items.length} documents`, 'act');
      save();
      return { claim: c };
    },
    'GET /c/intel/claims': () => ({ claims: D().intel.claims.filter((c) => c.status !== 'draft') }),
    'POST /c/intel/simulate': (_q, b) => simulate(b),
    'GET /c/assist': () => {
      const d = D();
      const t = tasks();
      return { tasks: t, open: t.filter((x) => ['needs-approval', 'review'].includes(x.status)).length, activity: d.intel.activity.slice(0, 30), controls: d.intel.controls };
    },
    'POST /c/assist/task': (_q, b) => {
      const d = D();
      const t = tasks().find((x) => x.id === b.id);
      if (!t) throw { code: 404, error: 'Task not found' };
      const s = (d.intel.taskState[b.id] ||= {});
      if (b.decision === 'dismiss') {
        s.dismissed = true;
        log(`You dismissed “${t.title}”`, 'control');
      } else if (b.decision === 'snooze') {
        s.snoozed = iso(at(1, 9));
        log(`Snoozed “${t.title}” until tomorrow`, 'control');
      } else if (b.decision === 'approve') {
        if (t.approval.kind === 'pay' || t.approval.kind === 'mandate') throw { code: 400, error: 'This needs your UPI PIN' };
        s.done = true;
        log(t.approval.kind === 'send' ? `Sent your message to ${t.approval.to}` : `Marked “${t.title}” as handled`, 'act');
      } else if (b.decision === 'reopen') {
        delete s.dismissed;
        delete s.snoozed;
      }
      save();
      return { ok: true };
    },
    'POST /c/assist/mandate': (_q, b) => {
      const d = D();
      const m = (d.mandates || []).find((x) => x.id === b.mandateId);
      if (!m) throw { code: 404, error: 'Mandate not found' };
      m.status = 'paused';
      log(`Paused ${m.name} AutoPay after your UPI PIN`, 'act');
      save();
      return { txn: null, mandate: m };
    },
    'POST /c/assist/control': (_q, b) => {
      const d = D();
      if (b.id === 'money') throw { code: 400, error: 'Moving money always needs your approval' };
      d.intel.controls[b.id] = b.value;
      log(`Changed permission “${b.id}” to ${b.value}`, 'control');
      save();
      return { controls: d.intel.controls };
    },
    'POST /c/assist/ask': (_q, b) => {
      const res = ask(b.q);
      log(`Answered: “${String(b.q).slice(0, 60)}”`, 'answer');
      save();
      return res;
    },

    // merchant
    'GET /m/intel/weather': (q) => mWeather(q.days),
    'GET /m/intel/health': () => mHealth(),
    'GET /m/intel/loan': () => mLoan(),
    'GET /m/intel/tax': () => mTax(),
    'GET /m/intel/insurance': () => mInsurance(),
    'POST /m/intel/action': (_q, b) => {
      const d = D();
      const m = d.mintel;
      if (b.id === 'collect') m.udhaar.forEach((u) => (m.done['collect_' + u.id] = iso(new Date())));
      else if (b.id === 'collect_one') m.done['collect_' + b.udhaarId] = iso(new Date());
      else if (b.id === 'defer') m.done.defer_me_hul2 = iso(new Date());
      else if (b.id === 'festive') m.done.festive = iso(new Date());
      else throw { code: 400, error: 'Unknown action' };
      m.activity.unshift({ at: iso(new Date()), text: b.id });
      save();
      return mWeather(14);
    },
  };
};

# Paytm concept clone — base apps

Two iOS/Android apps that recreate the current Paytm experience, as the base for the hackathon features:

- **apps/customer** — the Paytm consumer app (home, Scan & Pay, Pay Anyone, Bank Transfer, Balance & History, bills and recharge, insurance, loans, Postpaid, gold coins, profile)
- **apps/merchant** — Paytm for Business (collections, payments and settlements, My QR, Soundbox with spoken announcements in 11 languages, Business Loan, Request Money)
- **packages/ui** — shared design system: brand navy `#172B75` and cyan `#00BCF1`, Inter, Lucide line icons, a 4px grid, Indian number formatting
- **server** — a small Node server with synthetic data that links the two apps: a payment made in the customer app to Sharma Kirana Store appears in the merchant app and is announced on its Soundbox

> Independent concept prototype on synthetic data. Not affiliated with or endorsed by Paytm. No real money, bank accounts or credentials are used. The UPI PIN pad is a demo that accepts any 6 digits and sends nothing anywhere.

Built with Expo SDK 58 (React Native 0.88, Expo Router). Layouts follow screenshots of the 2025–26 Paytm apps. Craft rules (spacing grid, single icon family, quiet chrome) follow the [unslop](https://github.com/heydamir/unslop) skill by Damir Sokolovsky, CC BY 4.0. The payment chime is reused from the Paytm_hackathon repo.

## Run it

```bash
npm install            # once, from this folder
npm run server         # terminal 1 — demo data on port 4000
npm run customer       # terminal 2 — customer app on port 8081
npm run merchant       # terminal 3 — merchant app on port 8082
```

### On an iPhone (no Xcode needed)

1. Install **Expo Go** from the App Store.
2. Keep the iPhone and this Mac on the same Wi-Fi.
3. Scan the QR code printed by `npm run customer` (or `npm run merchant`) with the iPhone camera.
4. The apps reach the demo server at the Mac's LAN address on port 4000. If macOS asks whether Node may accept incoming connections, allow it.

Expo Go shows one project at a time. For the live demo, run the customer app on one phone and the merchant app on a second phone (or in the browser: press `w` in the merchant terminal).

### In the iOS Simulator

Needs Xcode (App Store). Then press `i` in either Expo terminal.

### In a browser

Press `w` in an Expo terminal. Camera scanning is not available on web; the scanner offers a "Demo: scan Sharma Kirana Store's QR" button instead.

## Demo flow

1. Merchant app → **My QR**. Customer app → **Scan any QR** → scan that QR (or use the demo button).
2. Enter an amount → **Proceed Securely** → any 6 digits.
3. The customer sees the success screen with the payment chime. Within 2–3 seconds the merchant app shows "Received ₹… on Paytm", speaks it in the Soundbox language, and today's total rises.
4. Merchant **Soundbox → Simulate payment** adds a payment from another UPI app without the customer app.
5. **Profile → Reset demo data** (either app) restores the seed data.

## What is real and what is not

| Area | What works (synthetic data) |
|---|---|
| Payments | Scan & Pay (camera and gallery), Pay Anyone chat threads, Bank Transfer, UPI Lite (PIN-free up to ₹1,000), demo UPI PIN, receipts |
| Balance & History | Accounts with check balance, Postpaid activation entry, search, filters, hide / unhide, statements |
| Bills & recharges | Mobile recharge plus 16 categories (electricity, DTH, FASTag, broadband, gas, water, credit card, loan EMI, property tax, education, cable, landline, metro, LIC, apartment), challans and parking |
| Travel | Train, flight, bus (with seat selection) and hotel search and booking |
| Wealth | Paytm Money landing, stocks watchlist and hot stocks, mutual funds, ₹21/day SIP with AutoPay mandate |
| Credit | Credit card marketplace, compare, apply and status; Link RuPay credit card to UPI; Postpaid onboarding and activation; personal loan application with KYC, agreement and e-sign; free credit score |
| Insurance | Health plans, Super Top-Up, Cancer Care, Critical Illness, compare plans; car, bike, taxi and personal accident quotes and purchase; my policies |
| Rewards & gold | Cashback hub, scratch cards, offers, gold coins, digital gold buy / sell / convert, Save in Silver |
| Settings & help | UPI AutoPay management (pause, resume, cancel), fingerprint payments (device biometric prompt), help tickets, FAQs, refer & win |
| Merchant app | Collections, payments and settlements with Settle Now, QR and payment link, Soundbox voice in 11 languages, business loan, request money, search, notifications, staff access, help tickets, QR orders, statements, onboarding and KYC, settlement bank change, card machine order |

Still a placeholder: changing the UPI PIN.

## Intelligence features (FinCognia)

Six capabilities built into the existing screens rather than a separate AI tab. They run on a deterministic engine in `server/intel.js`: forecasts and affordability are financial arithmetic on the synthetic data with explicit uncertainty bands, and document answers quote the section they come from (or say the document doesn't say). No API key is needed.

| Feature | Where it lives |
|---|---|
| Money Weather | Home card under UPI Money Transfer; "Upcoming" in Balance & History; Money Weather screen with 7/30/90-day forecast and likely range, shortfall reasons, fixes ranked by cost, calendar with Pay, runway, emergency fund, spending modes, weekly budget, subscriptions |
| Insurance journey | Protection check (family, existing cover, gaps, follow-up question, affordability from Money Weather), government schemes, "Is this covered?" with clause citations, claim assistant with document checklist, renewals in My Policies, "Before you buy" on health plans; Parents cover in the health flow |
| Decision simulator | `/simulate`, opened from personal loan, loan review, Postpaid, credit cards, credit score and health plans: EMI, fees, true yearly cost, best / expected / worst / income-drop cases, tenure table, credit-score what-if, alternatives |
| Document intelligence | Profile → My Documents: plain-language summary (English and Hindi, read aloud), fees and exclusions, autofill fields, questions answered with cited sections, full text |
| Paytm Assist | Home strip and Assist screen: tasks that show Observe → … → Monitor, what it looked at, what it will and won't do, editable drafts; Ask tab (keyboard dictation, read-aloud); activity log; permissions. Money only moves after a UPI PIN; that control cannot be turned off |
| Merchant intelligence | Business Weather card on home; Business Health (14-day cash forecast, upcoming expenses, interventions such as udhaar links and distributor credit, health score, alerts); loan readiness and affordability inside Business Loan; Tax, GST & schemes; Shop insurance |

Demo story: Vansh is a freelancer. Rent, school fees and a card bill fall before their client pays on 18 Dec, so Money Weather expects a ₹5,000 shortfall on 12 Dec; her car insurance lapses in 7 days and her mother has no health cover. Sharma Kirana Store has two distributor orders and festive stock landing together on 8 Dec.

Every simulated output is labelled as such. Nothing here is a credit, loan or claim decision.

## Check

```bash
npm run typecheck
```

## Paytm Jod — agentic commerce network

Every customer has a personal AI agent and every merchant has a business AI agent. They negotiate with each other over a structured protocol, and the deal, order, payment and fulfilment then flow through both apps live.

**Setup:** put `OPENAI_API_KEY` and `ELEVENLABS_API_KEY` in `.env` at the repo root (git-ignored). Optional: `OPENAI_MODEL` (default `gpt-5.4-mini`), `ELEVENLABS_VOICE_ID`, `JOD_TURN_GAP_MS` (pause between agent turns, default 1200). Keys stay on the demo server; the apps never see them.

**Two-phone demo**
1. Phone 1 (customer) → home → **My AI Agent** → say or type: *"I need 10 kg of basmati rice, 5 kg of sugar and 3 litres of cooking oil. Find me the best deals. My budget is ₹2,500, and I need everything today."*
2. Phone 2 (merchant, Sharma Kirana Store) announces the opportunity; **My Business Agent** shows it.
3. Both phones show the live board. The merchant phone also shows private cost, margin and policy checks under every offer.
4. Customer: **Offers** → the agent's recommendation and a comparison → choose → **Authorize** a spending limit with the UPI PIN.
5. The agent creates the order and pays (simulated). The merchant phone gets the order, the payment and a Soundbox line.
6. Merchant: **Start preparing → Out for delivery → Mark delivered**, entering the customer's 4-digit delivery code. The customer phone shows **Pakka**.
7. Exception: cancel a demo merchant's order (link on the customer order), or cancel Sharma's from the merchant phone. Zimma refunds, the agent negotiates a replacement and pays within the authorization, or asks for approval.

**How it works** (`server/jod/`)

| Piece | File |
|---|---|
| Agent runtime: OpenAI tool calling, one isolated context per agent per turn, timeouts, token accounting | `llm.js` |
| Agent instructions and tools (customer, merchant, requirement extraction, plan choice, policy proposal) | `agents.js` |
| Policy engine: prices, margins, discounts, stock, budgets, spending authorization (integer paise) | `policy.js` |
| Coordinator: registry, discovery, protocol messages, negotiation sessions, mission orchestrator, offer optimiser, orders, inventory holds, simulated payments with idempotency, Pakka checks, Zimma refunds and replanning, events, audit, restart recovery | `engine.js` |
| HTTP routes: customer views without merchant costs; merchant views without the customer budget | `routes.js` |
| WebSocket live feed, persisted events replayed on reconnect | `realtime.js` |
| ElevenLabs text-to-speech and speech-to-text proxy | `voice.js` |
| Seeded network: Sharma Kirana (phone) and four demo merchants, each with its own catalogue, costs, stock, delivery and policies | `seed.js` |
| Evaluation harness | `eval.js` |

Protocol message types: REQUEST_QUOTE, QUOTE, COUNTER_OFFER, ACCEPT_OFFER, REJECT_OFFER, REQUEST_CLARIFICATION, CLARIFICATION, PROPOSE_SUBSTITUTION, RESERVE_INVENTORY, RELEASE_INVENTORY, CREATE_ORDER, REQUEST_AUTHORIZATION, REQUEST_PAYMENT, PAYMENT_CONFIRMED, PAYMENT_FAILED, FULFILMENT_UPDATE, EXCEPTION, CANCEL_ORDER, ORDER_COMPLETED.

Safety properties: models propose and the backend disposes. Every price, acceptance and payment goes through a validating tool. Merchant floors, discount limits, stock and round limits are enforced in code, as are customer budgets, per-payment limits, expiry, revocation and the allowed-merchant list. Payments are idempotent and debit once. Messages between agents are treated as untrusted data and private figures are redacted. Voice can create a mission or a policy proposal; it never authorizes a payment.

**Evaluation**

```bash
node server/jod/eval.js            # 21 deterministic policy and security checks
node server/jod/eval.js --live 3   # plus a prompt-injection test and 3 live missions (server running)
```

Results go to `server/jod/eval-results.json`. The last live run passed 26/26: requirement extraction 100% (including a Hindi request), every agreed price within the merchant's margin policy and the customer's budget, every message delivered over the live feed, and 16–23 s and about $0.005–0.02 per mission. The cost uses assumed list prices.

**Not built yet:** merchant-to-merchant collaboration and collective buying. Demand intelligence and Meri File appear only as an unmet-demand list with a link to Business Loan.

## Paytm Saathi — voice navigation and voice assistant (both apps)

**Voice navigation:** tap the **mic** in the home header and say where you want to go, in any language: "pay Rahul 500 for lunch", "राहुल को पाँच सौ भेजने हैं", "mobile ka 349 wala recharge", "bijli ka bill", "Sunita se 1850 maangne ka link". The app opens that screen with the values filled in. Payments still need your UPI PIN.

**Voice assistant:** tap the **glowing orb** on home for a full-screen conversation. It listens, notices when you stop talking, answers out loud in an ElevenLabs voice in your language, then listens again. Tap the orb to interrupt. It answers from the app's data: a merchant can ask about today's sales, payments, who owes money, settlements, business health and Jod orders; a customer can ask about bills, recent payments, the money forecast and offers. It can also take you to any screen.

**How it works:**
1. Speech is transcribed by ElevenLabs Scribe (99 languages).
2. One OpenAI turn on the server reads the app's data through read-only tools and replies through a single `respond` tool. That reply may include a screen from a registry of about 40 customer and 20 merchant screens with typed parameters (`server/voice/assistant.js`).
3. The server validates the screen and its values (for example the contact id, the amount limit and the recharge plan) and builds the navigation target. The model never builds raw routes.
4. The reply language follows the speaker and is enforced by script check. Replies are spoken by ElevenLabs: Flash v2.5 for English, Hindi and Tamil; v3 for other Indian languages.

Conversation style: Saathi answers the exact question first, usually in one sentence with the key number ("sales are down 3% on last week"), then offers more ("want the breakdown?") instead of reading out data.

One continuous conversation across the whole app: tap the mic or the orb once and keep talking. Saathi listens until you pause for about 1.2 seconds, answers, and listens again.
- When it opens a screen, it shrinks to a floating orb that you can drag. The orb shows what's being said, and the conversation continues on the new screen. For example: "Rahul ko 500 bhejne hain" → "nahi, 700 kar do" → "ab bijli ka bill".
- Interrupting: while Saathi speaks the mic stays open. Start talking and it stops and listens; tapping the orb does the same.
- Pausing mid-sentence: if you pause, Saathi starts working, and you carry on, it drops the half question and answers the whole sentence once.
- Test: `node server/voice/voiceloop.test.js (needs puppeteer-core and Chrome)` drives a real spoken conversation on Expo web, using generated speech as the microphone. Last run passed 15/15.

Voices: six Indian voices from the ElevenLabs voice library. Tap **Voice** in the assistant to hear each one and pick. Set `ELEVENLABS_ASSISTANT_VOICE_ID` to change the default. Speech uses `eleven_multilingual_v2`, or `eleven_v3` for Bengali, Marathi, Telugu, Gujarati, Kannada, Malayalam, Punjabi and Odia. It is streamed, so playback starts in under a second.

// Real spoken conversation test on Expo web. The browser microphone is replaced by a live
// audio stream; spoken clips (ElevenLabs) are played into it exactly when a person would talk.
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const OUT = __dirname + '/out/voiceloop';
fs.mkdirSync(OUT, { recursive: true });
const SERVER = 'http://localhost:4000';
const clip = async (text, lang) => {
  const r = await fetch(`${SERVER}/jod/tts?voice=x&lang=${lang}&text=${encodeURIComponent(text)}`);
  if (!r.ok) throw new Error('tts failed ' + r.status);
  return Buffer.from(await r.arrayBuffer()).toString('base64');
};
const MIC = () => {
  const ctx = new AudioContext();
  const dest = ctx.createMediaStreamDestination();
  // a faint noise floor so the level meter behaves like a real room
  const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * 0.002;
  const n = ctx.createBufferSource();
  n.buffer = noise;
  n.loop = true;
  n.connect(dest);
  n.start();
  window.__say = async (b64) => {
    await ctx.resume();
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    const buf = await ctx.decodeAudioData(bytes.buffer);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.connect(dest);
    src.start();
    return buf.duration;
  };
  navigator.mediaDevices.getUserMedia = async () => new MediaStream(dest.stream.getAudioTracks().map((t) => t.clone()));
};

(async () => {
  const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', protocolTimeout: 90000, args: ['--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream'] });
  const errs = [];
  const results = [];
  const ok = (name, pass, detail = '') => {
    results.push([pass, name, detail]);
    console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail ? '  · ' + detail : ''}`);
  };
  const open = async (url) => {
    const p = await b.newPage();
    await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    await p.evaluateOnNewDocument(MIC);
    p.on('pageerror', (e) => errs.push(e.message));
    p.on('response', async (r) => {
      if (r.url().includes('/voice/stt')) console.log('      heard:', JSON.stringify((await r.json().catch(() => ({}))).text));
      if (r.url().includes('/voice/turn')) {
        const j = await r.json().catch(() => ({}));
        console.log('      saathi:', j.say, j.action ? `→ ${j.action.screen} amount=${j.action.params?.amount ?? '-'}` : '');
      }
    });
    // timestamped state trace
    const t0 = Date.now();
    let lastState = '';
    const timer = setInterval(async () => {
      try {
        const s = await p.evaluate(() => globalThis.__saathi && globalThis.__saathi.state);
        if (s && s !== lastState) {
          console.log(`        [${((Date.now() - t0) / 1000).toFixed(1)}s] ${lastState || '·'} → ${s}`);
          lastState = s;
        }
      } catch {}
    }, 150);
    p.on('close', () => clearInterval(timer));
    await p.goto(url, { waitUntil: 'networkidle2', timeout: 180000 });
    await wait(1500);
    return p;
  };
  // Only the Saathi panel/caption (rendered last), not the screen underneath it.
  const text = (p) => p.evaluate(() => {
    const t = document.body.innerText;
    const i = Math.max(t.lastIndexOf('Paytm Saathi ·'), t.lastIndexOf('Saathi ·'));
    return i >= 0 ? t.slice(i) : t;
  });
  const until = async (p, fn, secs = 40) => {
    for (let i = 0; i < secs * 4; i++) {
      if (await fn(await text(p))) return true;
      await wait(250);
    }
    return false;
  };
  const listening = (p, secs) => until(p, (t) => /Listening…/.test(t), secs);
  const say = async (p, b64) => {
    console.log('        >>> user starts speaking');
    return p.evaluate((x) => window.__say(x), b64);
  };
  const label = (p, l) => p.evaluate((l) => { const e = [...document.querySelectorAll(`[aria-label="${l}"]`)].filter((x) => x.getBoundingClientRect().width > 0).pop(); if (e) e.click(); return !!e; }, l);
  const bubbles = (p) => p.evaluate(() => document.body.innerText);
  const shot = (p, n) => p.screenshot({ path: `${OUT}/${n}.png` });

  console.log('Generating spoken clips…');
  const C = {
    q1: await clip('आज का धंधा कैसा रहा?', 'hi'),
    q2: await clip('और कल कितना हुआ था?', 'hi'),
    q3: await clip('Who still owes me money?', 'en'),
    long: await clip('Tell me everything about my business growth in full detail.', 'en'),
    cut: await clip('रुको रुको, बस आज के पेमेंट की गिनती बताओ।', 'hi'),
    partA: await clip('आज सबसे बड़ा पेमेंट', 'hi'),
    partB: await clip('किसने किया था?', 'hi'),
    pay: await clip('राहुल को पाँच सौ रुपये भेजने हैं', 'hi'),
    change: await clip('नहीं, सात सौ कर दो', 'hi'),
    bill: await clip('अब बिजली का बिल भरना है', 'hi'),
  };

  // ── 1. multi-turn conversation (merchant) ──────────────────────────────────
  const m = await open('http://localhost:8082/');
  await label(m, 'Open Paytm Saathi voice assistant');
  ok('Greets and starts listening by itself', await listening(m, 25));
  const t0 = Date.now();
  await say(m, C.q1);
  ok('Turn 1 (Hindi): answers after the user pauses', await until(m, (t) => /5,815|रुपये/.test(t.split('आज का धंधा कैसा रहा')[1] || ''), 30), `${((Date.now() - t0) / 1000).toFixed(1)} s from start of speech to answer`);
  ok('…and listens again on its own', await listening(m, 40));
  await say(m, C.q2);
  ok('Turn 2 (follow-up "and yesterday?") uses context', await until(m, (t) => /15,235/.test(t), 30));
  await listening(m, 40);
  await say(m, C.q3);
  for (let i = 0; i < 16; i++) {
    console.log('      t+' + (i * 0.4).toFixed(1), JSON.stringify(await m.evaluate(() => globalThis.__saathi)));
    await wait(400);
  }
  ok('Turn 3 switches to English', await until(m, (t) => /Sunita|Vikas|Farah/.test(t.split('Who still owes me money')[1] || '') && /owes|owe/i.test(t.split('Who still owes me money')[1] || ''), 30));
  await shot(m, '1_conversation');

  // ── 2. barge-in ────────────────────────────────────────────────────────────
  await listening(m, 40);
  await say(m, C.long);
  const speaking = await until(m, (t) => /Speaking/.test(t), 30);
  ok('Starts speaking a long answer', speaking);
  await wait(700);
  await say(m, C.cut);
  ok('User talks over it → Saathi stops and listens', await until(m, (t) => /Listening…|Got it…|Thinking…/.test(t) && /रुको/.test(t) === false, 6) || (await until(m, (t) => /Listening…/.test(t), 4)));
  ok('…then answers the interruption', await until(m, (t) => /रुको/.test(t) && /\d+\s*(पेमेंट|payment)/i.test(t.split('बताओ')[1] || ''), 30));
  await shot(m, '2_barge_in');

  // ── 3. pause mid-sentence, then carry on ───────────────────────────────────
  await listening(m, 40);
  const before = (await bubbles(m)).length;
  const dA = await say(m, C.partA);
  await wait(dA * 1000 + 1500); // a thinking pause longer than the 1.2 s end-of-turn
  await say(m, C.partB);
  const merged = await until(m, (t) => /सबसे बड़ा\s*(पेमेंट|payment)[.।,?]?\s*किसने/i.test(t), 30);
  ok('Pause mid-sentence then continue → one merged question', merged, merged ? '“आज सबसे बड़ा पेमेंट किसने किया था?”' : '');
  ok('…answered once with the payer', await until(m, (t) => /किसने किया था\?[\s\S]*(रुपये|₹)/.test(t), 30));
  await shot(m, '3_pause_continue');

  // ── 4. customer: conversation that moves around the app ────────────────────
  const c = await open('http://localhost:8081/');
  await label(c, 'Voice navigation');
  ok('Mic starts a floating conversation', await until(c, (t) => /Saathi · Listening/.test(t), 15));
  await say(c, C.pay);
  ok('“राहुल को पाँच सौ…” opens Rahul’s payment with ₹500', await until(c, () => false, 0) || (await (async () => { for (let i = 0; i < 120; i++) { const u = c.url(); if (/\/amount/.test(u) && /Rahul/.test(decodeURIComponent(u)) && /amount=500/.test(u)) return true; await wait(250); } return false; })()), c.url().slice(0, 60));
  await shot(c, '4a_pay_500');
  ok('Saathi stays on screen as a floating orb', await until(c, (t) => /Saathi ·/.test(t), 10));
  await listening(c, 40);
  await say(c, C.change);
  ok('“नहीं, सात सौ कर दो” changes it to ₹700', await (async () => { for (let i = 0; i < 120; i++) { if (/amount=700/.test(c.url())) return true; await wait(250); } return false; })());
  await shot(c, '4b_pay_700');
  await listening(c, 40);
  await say(c, C.bill);
  ok('“अब बिजली का बिल…” moves on to electricity bills', await (async () => { for (let i = 0; i < 120; i++) { if (/bills\/electricity/.test(c.url())) return true; await wait(250); } return false; })());
  await wait(1500);
  await shot(c, '4c_electricity');

  console.log(`\n${results.filter((r) => r[0]).length}/${results.length} passed`);
  console.log(errs.length ? 'page errors:\n' + errs.slice(0, 5).join('\n') : 'no page errors');
  await b.close();
})().catch((e) => {
  console.error('FAIL', e.message);
  process.exit(1);
});

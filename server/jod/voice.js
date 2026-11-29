// ElevenLabs voice for Jod: text-to-speech for agent announcements and the Soundbox,
// speech-to-text for spoken missions and instructions. The API key stays on this server.
const crypto = require('crypto');

const { Readable } = require('stream');

const VOICE = () => process.env.ELEVENLABS_VOICE_ID || 'JBFqnCBsd6RMkjVDRZzb';
// Paytm Saathi voices: Indian voices from the ElevenLabs voice library (IDs verified to exist).
// Names are not shown because this key cannot read voice metadata; pick by ear in the app.
const SAATHI_VOICES = ['1qEiC6qsybMkmnNdVMbK', 'mActWQg9kibLro6Z2ouY', 'ecp3DWciuUyW7BYM7II1', 'Sxk6njaoa7XLsAFT7WcN', 'zT03pEAEi0VHKciJODfn', 'm5qndnI7u4OAdXhH0Mr5'];
const ASSISTANT_VOICE = () => process.env.ELEVENLABS_ASSISTANT_VOICE_ID || SAATHI_VOICES[0];
// Multilingual v2 sounds most human for English, Hindi, Tamil and ~26 more; v3 covers the other Indian languages.
const V3_LANGS = new Set(['bn', 'mr', 'te', 'gu', 'kn', 'ml', 'pa', 'or', 'as', 'ur']);
const modelFor = (lang) => (V3_LANGS.has(lang) ? 'eleven_v3' : 'eleven_multilingual_v2');
const cache = new Map();

function voiceFor(voice) {
  if (voice && SAATHI_VOICES.includes(voice)) return voice;
  return voice === 'assistant' ? ASSISTANT_VOICE() : VOICE();
}

/** Stream speech from ElevenLabs. Calls onChunk as audio arrives; returns the full buffer (cached). */
async function ttsStream(text, { lang, voice } = {}, onChunk) {
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) throw new Error('ELEVENLABS_API_KEY is not set');
  const t = String(text || '').slice(0, 600);
  const vid = voiceFor(voice);
  const model = modelFor(lang);
  const h = crypto.createHash('sha1').update(`${vid}|${model}|${t}`).digest('hex');
  if (cache.has(h)) {
    onChunk?.(cache.get(h));
    return cache.get(h);
  }
  const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${vid}/stream?output_format=mp3_44100_64&optimize_streaming_latency=2`, {
    method: 'POST',
    headers: { 'xi-api-key': key, 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: t, model_id: model, voice_settings: { stability: 0.38, similarity_boost: 0.8, style: 0.35, use_speaker_boost: true } }),
  });
  if (!r.ok) throw new Error(`ElevenLabs TTS ${r.status}`);
  const parts = [];
  for await (const c of Readable.fromWeb(r.body)) {
    parts.push(c);
    onChunk?.(c);
  }
  const buf = Buffer.concat(parts);
  if (cache.size > 200) cache.delete(cache.keys().next().value);
  cache.set(h, buf);
  return buf;
}
const tts = (text, opts) => ttsStream(text, opts);

/** Handles /jod/tts and /jod/stt, which are not JSON routes. Returns true if handled. */
async function handle(req, res, url) {
  const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type' };
  if (url.pathname === '/jod/tts' && req.method === 'GET') {
    // Stream audio to the phone as ElevenLabs produces it, so playback starts sooner.
    let started = false;
    try {
      await ttsStream(url.searchParams.get('text'), { lang: url.searchParams.get('lang'), voice: url.searchParams.get('voice') }, (chunk) => {
        if (!started) {
          started = true;
          res.writeHead(200, { ...cors, 'Content-Type': 'audio/mpeg', 'Cache-Control': 'max-age=3600' });
        }
        res.write(chunk);
      });
      res.end();
    } catch (e) {
      if (!started) {
        res.writeHead(502, { ...cors, 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: String(e.message || e) }));
      } else res.end();
    }
    return true;
  }
  if (url.pathname === '/jod/stt' && req.method === 'POST') {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const body = Buffer.concat(chunks);
    try {
      if (body.length > 15 * 1024 * 1024) throw new Error('Recording is too long');
      // The app sends multipart form data with model_id and file; pass it through unchanged.
      const r = await fetch('https://api.elevenlabs.io/v1/speech-to-text', {
        method: 'POST',
        headers: { 'xi-api-key': process.env.ELEVENLABS_API_KEY || '', 'Content-Type': req.headers['content-type'] },
        body,
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.detail?.message || `ElevenLabs STT ${r.status}`);
      res.writeHead(200, { ...cors, 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ text: j.text || '', language: j.language_code || null }));
    } catch (e) {
      res.writeHead(502, { ...cors, 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: String(e.message || e) }));
    }
    return true;
  }
  return false;
}

module.exports = { handle, tts, SAATHI_VOICES };

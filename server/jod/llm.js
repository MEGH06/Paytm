// OpenAI tool-calling runtime for Jod agents. Each call carries only the context of the agent
// that is thinking: there is no shared conversation between agents. Keys come from .env and
// are only ever sent to api.openai.com.

const MODEL = () => process.env.OPENAI_MODEL || 'gpt-5.4-mini';
// Rough list prices per million tokens for the cost estimate shown in the evaluation (USD).
const PRICE = { input: 0.4, output: 1.6 };

const usage = { calls: 0, errors: 0, promptTokens: 0, completionTokens: 0, ms: 0 };

async function chat({ messages, tools, toolChoice = 'required', timeoutMs = 30000 }) {
  const key = process.env.OPENAI_API_KEY;
  if (!key) throw new Error('OPENAI_API_KEY is not set');
  const body = { model: MODEL(), messages, tools, tool_choice: toolChoice, parallel_tool_calls: false, max_completion_tokens: 700 };
  if (/^gpt-5/.test(MODEL())) body.reasoning_effort = 'none';
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  const t0 = Date.now();
  try {
    const r = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: ctrl.signal,
    });
    const j = await r.json();
    if (!r.ok) throw new Error(`OpenAI ${r.status}: ${j.error?.message || 'error'}`);
    usage.calls += 1;
    usage.promptTokens += j.usage?.prompt_tokens || 0;
    usage.completionTokens += j.usage?.completion_tokens || 0;
    usage.ms += Date.now() - t0;
    return { message: j.choices[0].message, usage: j.usage || {} };
  } catch (e) {
    usage.errors += 1;
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Run one agent turn: the model may call informational tools, and must finish with one
 * terminal tool. Handlers validate every call against stored state; an invalid call returns
 * an error to the model, which can correct itself within the step limit.
 * handlers[name] = async (args) => ({ ok, result?, error?, terminal? })
 */
async function runAgent({ system, user, tools, handlers, maxSteps = 5, onToolCall }) {
  const messages = [
    { role: 'system', content: system },
    { role: 'user', content: user },
  ];
  const spent = { prompt: 0, completion: 0, calls: 0 };
  for (let step = 0; step < maxSteps; step++) {
    const { message, usage: u } = await chat({ messages, tools });
    spent.prompt += u.prompt_tokens || 0;
    spent.completion += u.completion_tokens || 0;
    spent.calls += 1;
    messages.push(message);
    const calls = message.tool_calls || [];
    if (!calls.length) {
      messages.push({ role: 'user', content: 'You must respond by calling one of the tools.' });
      continue;
    }
    for (const call of calls) {
      let args = {};
      try {
        args = JSON.parse(call.function.arguments || '{}');
      } catch {
        args = {};
      }
      const h = handlers[call.function.name];
      let out;
      try {
        out = h ? await h(args) : { ok: false, error: `Unknown tool ${call.function.name}` };
      } catch (e) {
        out = { ok: false, error: String(e.error || e.message || e) };
      }
      if (onToolCall) onToolCall(call.function.name, args, out);
      messages.push({ role: 'tool', tool_call_id: call.id, content: JSON.stringify(out.ok ? { ok: true, ...(out.result || {}) } : { ok: false, error: out.error }) });
      if (out.ok && out.terminal) return { terminal: call.function.name, args, result: out.result, spent };
    }
  }
  return { terminal: null, spent };
}

const tool = (name, description, properties, required = Object.keys(properties)) => ({
  type: 'function',
  function: { name, description, parameters: { type: 'object', properties, required, additionalProperties: false } },
});

const costUsd = (p, c) => (p * PRICE.input + c * PRICE.output) / 1e6;

module.exports = { chat, runAgent, tool, usage, MODEL, costUsd };

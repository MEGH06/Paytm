// WebSocket fan-out for Jod events. Events are persisted before broadcast, so a phone that
// reconnects sends its last seen sequence number and receives everything it missed.
const { WebSocketServer } = require('ws');

module.exports = function attachRealtime(server, jod) {
  const wss = new WebSocketServer({ server, path: '/jod/ws' });
  const clients = new Set();
  const visible = (e, aud) => e.aud.includes(aud);

  wss.on('connection', (ws, req) => {
    const u = new URL(req.url, 'http://x');
    const aud = u.searchParams.get('aud') || 'customer';
    if (aud !== 'customer' && !/^merchant:m_[a-z]+$/.test(aud)) return ws.close(1008, 'unknown audience');
    const ep = u.searchParams.get('ep');
    const since = ep && ep !== jod.J().epoch ? -1 : Number(u.searchParams.get('since') ?? -1);
    const c = { ws, aud, alive: true };
    clients.add(c);
    // since < 0 means "from now": a fresh app session should not replay old notifications
    const missed = since < 0 ? [] : jod.J().events.filter((e) => e.seq > since && visible(e, aud)).slice(-300);
    ws.send(JSON.stringify({ kind: 'hello', seq: jod.J().seq, ep: jod.J().epoch, missed }));
    ws.on('pong', () => (c.alive = true));
    ws.on('close', () => clients.delete(c));
    ws.on('error', () => clients.delete(c));
  });

  const ping = setInterval(() => {
    for (const c of clients) {
      if (!c.alive) {
        c.ws.terminate();
        clients.delete(c);
        continue;
      }
      c.alive = false;
      try {
        c.ws.ping();
      } catch {}
    }
  }, 20000);
  wss.on('close', () => clearInterval(ping));

  jod.setHub({
    broadcast: (e) => {
      const s = JSON.stringify({ kind: 'event', event: e });
      for (const c of clients) if (visible(e, c.aud) && c.ws.readyState === 1) c.ws.send(s);
    },
    clients: () => clients.size,
  });
  return wss;
};

const rooms = new Map();
const codes = new Map();

function clean() {
  const now = Date.now();
  for (const [key, room] of rooms) {
    if (now - room.updated > 3600000) {
      codes.delete(room.code);
      rooms.delete(key);
    }
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/vj' && request.method === 'POST') {
      clean();
      const body = await request.json().catch(() => ({}));
      const op = body.op;
      const json = (data, status = 200) =>
        new Response(JSON.stringify(data), {
          status,
          headers: { 'Content-Type': 'application/json' }
        });

      if (op === 'new') {
        const key = crypto.randomUUID();
        let code;
        do {
          code = String(Math.floor(100000 + Math.random() * 900000));
        } while (codes.has(code));
        codes.set(code, key);
        rooms.set(key, { code, seq: 0, state: null, offer: '', answer: '', seen: Date.now(), updated: Date.now() });
        return json({ key, code });
      }

      if (op === 'join') {
        const key = codes.get(String(body.code || '').trim());
        const room = key && rooms.get(key);
        if (!room) return json({ error: 'invalid' }, 410);
        room.state = body.state;
        room.seq = 1;
        room.updated = Date.now();
        return json({ key });
      }

      const room = rooms.get(body.key);
      if (!room) return json({ error: 'gone' }, 410);
      room.updated = Date.now();

      if (op === 'set') {
        if (body.seq > room.seq) {
          room.seq = body.seq;
          room.state = body.state;
        }
        return json({ ok: true });
      }
      if (op === 'offer') {
        room.offer = body.sdp;
        return json({ ok: true });
      }
      if (op === 'answer') {
        room.answer = body.sdp;
        return json({ ok: true });
      }
      if (op === 'status') {
        return json({
          online: Date.now() - room.seen < 6000,
          seq: room.seq,
          answer: room.answer
        });
      }
      if (op === 'poll') {
        room.seen = Date.now();
        return json({
          seq: room.seq,
          state: room.state,
          offer: room.offer
        });
      }
      if (op === 'end') {
        codes.delete(room.code);
        rooms.delete(body.key);
        return json({ ok: true });
      }
    }
    return env.ASSETS.fetch(request);
  }
};

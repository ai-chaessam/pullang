import { DurableObject } from 'cloudflare:workers';
import { GameRoom, cleanSettings } from '../public/js/core/game.js';

const json = (o, s = 200) => Response.json(o, { status: s, headers: { 'cache-control': 'no-store' } });
const kst = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);

export default {
  async fetch(req, env) {
    const url = new URL(req.url), p = url.pathname;
    if (p === '/api/visit' && req.method === 'POST') return visit(env);
    if (p === '/api/room' && req.method === 'POST') {
      let body = {}; try { body = await req.json(); } catch {}
      for (let i = 0; i < 12; i++) {
        const code = String(10000 + crypto.getRandomValues(new Uint32Array(1))[0] % 90000);
        const key = await env.ROOM.get(env.ROOM.idFromName(code)).create(body.settings || {});
        if (key) return json({ code, key });
      }
      return json({ error: 'busy' }, 503);
    }
    const m = p.match(/^\/api\/room\/(\d{5})(\/ws)?$/);
    if (m) {
      const stub = env.ROOM.get(env.ROOM.idFromName(m[1]));
      if (m[2]) return req.headers.get('upgrade') === 'websocket' ? stub.fetch(req) : json({ error: 'ws' }, 426);
      return json({ ok: await stub.exists() });
    }
    if (p.startsWith('/api/')) return json({ error: 'not found' }, 404);
    return env.ASSETS.fetch(req);
  },
};

// 날짜별 입장 숫자만 저장한다
let ready;
async function visit(env) {
  try {
    ready ??= env.DB.prepare('CREATE TABLE IF NOT EXISTS visits (day TEXT PRIMARY KEY, n INTEGER NOT NULL)').run(); await ready;
    const d = kst();
    const [, r] = await env.DB.batch([
      env.DB.prepare('INSERT INTO visits (day, n) VALUES (?1, 1) ON CONFLICT(day) DO UPDATE SET n = n + 1').bind(d),
      env.DB.prepare('SELECT (SELECT n FROM visits WHERE day = ?1) AS today, (SELECT SUM(n) FROM visits) AS total').bind(d),
    ]);
    return json(r.results[0]);
  } catch (e) { ready = undefined; console.error('visit', e.message); return json({ error: 'db' }, 500); }
}

const LIFE = 6 * 3600e3;      // 방은 6시간 뒤에 사라진다
export class Room extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.socks = new Map(); this.n = 0; ctx.blockConcurrencyWhile(async () => { this.meta = await ctx.storage.get('meta'); }); }
  live() { return this.meta && Date.now() - this.meta.at < LIFE; }
  async exists() { return !!this.live(); }
  async create(settings) {
    if (this.live()) return null;
    this.stop(); this.meta = { key: crypto.randomUUID(), at: Date.now(), settings: cleanSettings(settings) };
    await this.ctx.storage.put('meta', this.meta); await this.ctx.storage.setAlarm(Date.now() + LIFE); return this.meta.key;
  }
  async alarm() { for (const ws of this.socks.values()) try { ws.close(4003, 'end'); } catch {} this.stop(); this.meta = null; await this.ctx.storage.deleteAll(); }
  stop() { clearInterval(this.iv); this.iv = null; this.game = null; }
  start() {
    this.game = new GameRoom({ settings: this.meta.settings, send: (cid, m) => { const s = JSON.stringify(m); if (cid) this.out(this.socks.get(cid), s); else for (const ws of this.socks.values()) this.out(ws, s); } });
    this.iv = setInterval(() => { try { this.game.tick(); } catch (e) { console.error('tick', e.stack); } }, 100);
  }
  out(ws, s) { try { ws?.send(s); } catch {} }
  async fetch() {
    const [client, ws] = Object.values(new WebSocketPair()); ws.accept();
    const res = new Response(null, { status: 101, webSocket: client });
    if (!this.live()) { ws.close(4004, 'no room'); return res; }
    if (this.socks.size > 60) { ws.close(4003, 'full'); return res; }
    if (!this.game) this.start();
    const cid = 'c' + ++this.n; this.socks.set(cid, ws); this.game.attach(cid);
    let budget = 60, at = Date.now();                     // 한 기기가 보낼 수 있는 양을 제한한다
    ws.addEventListener('message', e => {
      const now = Date.now(); budget = Math.min(60, budget + (now - at) / 1000 * 30); at = now; if (--budget < 0) return;
      if (typeof e.data !== 'string' || e.data.length > 24000) return;
      let m; try { m = JSON.parse(e.data); } catch { return; }
      if (m?.t === 'join') m.host = m.key === this.meta?.key;
      try { this.game?.onMsg(cid, m); } catch (err) { console.error('msg', err.stack); }
      if (m?.t === 'settings' && this.game?.clients.get(cid)?.host) { this.meta.settings = this.game.settings; this.ctx.storage.put('meta', this.meta); }
    });
    const bye = () => { if (!this.socks.delete(cid)) return; this.game?.detach(cid); if (!this.socks.size) setTimeout(() => { if (!this.socks.size) this.stop(); }, 20000); };
    ws.addEventListener('close', bye); ws.addEventListener('error', bye); return res;
  }
}

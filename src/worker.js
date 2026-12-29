import { DurableObject } from 'cloudflare:workers';
import { GameRoom, cleanSettings } from '../public/js/core/game.js';
import { db, saveLesson, sweep, LIFE } from './db.js';
import { tired } from './rest.js';
import { ban, json, readBody, classFor, setRoom, studentBy, lookNow, woodsFor } from './ban.js';
export { Woods } from './woods.js';
export { Safe } from './safe.js';
import { part } from './video.js';
import { pickQuestions } from './quiz/bank.js';
import { look, pack } from './quiz/serve.js';

const kst = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);

export default {
  async fetch(req, env) {
    const url = new URL(req.url), p = url.pathname, from = req.headers.get('origin');
    if (p.startsWith('/video/')) return part(req, await env.ASSETS.fetch(new Request(url, { method: 'GET' })));
    if (!p.startsWith('/api/')) return env.ASSETS.fetch(req);
    if (from && from !== url.origin) return json({ error: 'origin' }, 403);        // 다른 사이트가 몰래 부르지 못하게
    const room = code => env.ROOM.get(env.ROOM.idFromName(code)), woods = id => env.WOODS.get(env.WOODS.idFromName('c' + id));
    try {
      if (p === '/api/visit' && req.method === 'POST') return await visit(env);
      // 문제 보기와 혼자 하기. 문제를 통째로 긁어 가기 어렵게 한 번에 조금씩, 한 곳(IP)에서 잇달아 부르는 횟수를 막는다
      const lk = p.match(/^\/api\/look\/([\w-]{4,12})$/); if (lk || p === '/api/solo' && req.method === 'POST') {
        const ip = req.headers.get('cf-connecting-ip') || '-', lim = lk ? env.LOOKS : env.PACKS; if (lim && !(await lim.limit({ key: ip })).success) return json({ error: 'slow' }, 429);
        if (lk) { const r = look(lk[1]); return r ? json(r) : json({ error: 'none' }, 404); } return json({ qs: pack((await readBody(req, 40000)).settings) });
      }
      if (/^\/api\/shelf(\/\w+(\/use)?)?$/.test(p) && env.PACKS && !(await env.PACKS.limit({ key: 's' + (req.headers.get('cf-connecting-ip') || '-') })).success) return json({ error: 'slow' }, 429);
      if (p === '/api/room' && req.method === 'POST') {
        const body = await readBody(req, 40000); let cls = null;       // 직접 만든 퀴즈는 문제까지 담겨 온다
        if (body.cls) { cls = await classFor(env, req, body.cls); if (!cls) return json({ error: 'login' }, 401); const { room: old, ...c } = cls; cls = c; if (old) await room(old).replace(c.id); }      // 한 반에 방은 하나
        for (let i = 0; i < 12; i++) {
          const code = String(10000 + crypto.getRandomValues(new Uint32Array(1))[0] % 90000);
          const key = await room(code).create(body.settings || {}, cls);
          if (key) { if (cls) await setRoom(env, cls.id, code); return json({ code, key, cls }); }
        }
        return json({ error: 'busy' }, 503);
      }
      const m = p.match(/^\/api\/room\/(\d{5})(\/ws)?$/);
      if (m) {
        if (m[2]) return req.headers.get('upgrade') === 'websocket' ? await room(m[1]).fetch(req) : json({ error: 'ws' }, 426);
        return json(await room(m[1]).exists());
      }
      const w = p.match(/^\/api\/woods\/(\d{1,12})\/(ws|watch)$/);
      if (w) {
        if (req.headers.get('upgrade') !== 'websocket') return json({ error: 'ws' }, 426); const watch = w[2] === 'watch', c = await woodsFor(env, req, w[1], watch), h = new Headers(req.headers); h.set('x-watch', watch ? '1' : '0');
        if (c) return await woods(c.id).fetch(new Request(req, { headers: h })); const [client, ws] = Object.values(new WebSocketPair()); ws.accept(); ws.close(4005, ''); return new Response(null, { status: 101, webSocket: client });
      }
      return await ban(req, env, p, async code => (await room(code).exists()).ok, woods) || json({ error: 'not found' }, 404);
    } catch (e) { console.error(p, e.stack); return json({ error: 'server' }, 500); }
  },
  scheduled(_, env) { return sweep(env); },          // 하루 한 번, 1년 지난 기록을 지운다
};

// 날짜별 입장 숫자만 저장한다
async function visit(env) {
  const D = await db(env), d = kst();
  const [, r] = await D.batch([
    D.prepare('INSERT INTO visits (day, n) VALUES (?1, 1) ON CONFLICT(day) DO UPDATE SET n = n + 1').bind(d),
    D.prepare('SELECT (SELECT n FROM visits WHERE day = ?1) AS today, (SELECT SUM(n) FROM visits) AS total').bind(d),
  ]);
  return json(r.results[0]);
}

export class Room extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.socks = new Map(); this.n = 0; ctx.blockConcurrencyWhile(async () => { this.meta = await ctx.storage.get('meta'); }); }
  live() { return this.meta && Date.now() - this.meta.at < LIFE; }
  async exists() { return { ok: !!this.live(), cls: this.live() && this.meta.cls?.code || null }; }
  async create(settings, cls = null) {
    if (this.live()) return null;
    await this.stop(); this.meta = { key: crypto.randomUUID(), at: Date.now(), settings: cleanSettings(cls ? { ...settings, first: true } : settings), cls };
    await this.ctx.storage.put('meta', this.meta); await this.ctx.storage.setAlarm(Date.now() + LIFE); return this.meta.key;
  }
  async alarm() {
    for (const [k, r] of await this.ctx.storage.list({ prefix: 'todo:' })) try { await saveLesson(this.env, r.cls, r); await this.ctx.storage.delete(k); } catch (e) { console.error('save', e.message); if (Date.now() - r.at < 86400e3) await this.ctx.storage.setAlarm(Date.now() + 5 * 60e3); else await this.ctx.storage.delete(k); return; }
    if (this.live()) return this.ctx.storage.setAlarm(this.meta.at + LIFE);
    for (const ws of this.socks.values()) try { ws.close(4003, 'end'); } catch {} await this.stop(); this.meta = null; if (!(await this.ctx.storage.list({ prefix: 'todo:', limit: 1 })).size) await this.ctx.storage.deleteAll();
  }
  // 기록을 저장한다. 안 되면 방에 잠깐 두었다가 다시 해 본다
  async save(r) {
    r.cls = this.meta.cls.id; const k = 'todo:' + r.id;
    try { await saveLesson(this.env, r.cls, r); } catch (e) { console.error('save', e.message); await this.ctx.storage.put(k, r); await this.ctx.storage.setAlarm(Date.now() + 60e3); }
  }
  async stop() { clearInterval(this.iv); this.iv = null; const g = this.game; this.game = null; g?.leave(); await this.saving; }
  start() {
    this.game = new GameRoom({ settings: this.meta.settings, deal: pickQuestions, report: this.meta.cls ? r => { this.saving = this.save(r); this.ctx.waitUntil(this.saving); } : null, send: (cid, m) => { const s = JSON.stringify(m); if (cid) { this.out(this.socks.get(cid), s); if (m.t === 'moved') setTimeout(() => { try { this.socks.get(cid)?.close(4003, 'moved'); } catch {} }, 1000); } else for (const ws of this.socks.values()) this.out(ws, s); } });
    this.iv = setInterval(() => { try { const g = this.game, now = Date.now(); g.tick(); if (tired(g.rd, !!g.began, now - Math.max(g.rd.at || 0, this.at || 0), now - Math.max(this.say || 0, this.at || 0))) this.nap(); } catch (e) { console.error('tick', e.stack); } }, 100);
  }
  // 오래 쉰 방을 재운다. 잠든 기기는 닫혔다는 답을 안 보내서, 기다리지 않고 바로 멈춘다. 하던 판의 기록은 저장한다
  nap() { const l = [...this.socks.values()], done = this.stop(); this.socks.clear(); for (const ws of l) try { ws.close(4006, 'idle'); } catch {} this.ctx.waitUntil(done); }
  out(ws, s) { try { ws?.send(s); } catch {} }
  async fetch() {
    const [client, ws] = Object.values(new WebSocketPair()); ws.accept();
    const res = new Response(null, { status: 101, webSocket: client });
    if (!this.live()) { ws.close(4004, 'no room'); return res; }
    if (this.socks.size > 110) { ws.close(4003, 'full'); return res; }
    if (!this.game) this.start();
    this.at = Date.now(); const cid = 'c' + ++this.n; this.socks.set(cid, ws); this.game.attach(cid);
    let budget = 60, at = Date.now();                     // 한 기기가 보낼 수 있는 양을 제한한다
    ws.addEventListener('message', e => {
      const now = Date.now(); budget = Math.min(60, budget + (now - at) / 1000 * 30); at = now; if (--budget < 0) return;
      if (typeof e.data !== 'string' || e.data.length > 24000) return;
      let m; try { m = JSON.parse(e.data); } catch { return; }
      if (m?.t !== 'ping' || m.a) this.say = now;           // 누가 화면을 건드렸다
      if (m?.t === 'join') { m.host = m.key === this.meta?.key; delete m.sid; if (this.meta?.cls && m.play) return this.enter(cid, m); }
      if (m?.t === 'look' && this.meta?.cls && !this.game?.clients.get(cid)?.host) return this.dress(cid);
      if (m?.t === 'close') return this.game?.clients.get(cid)?.host ? this.shut() : null;
      try { this.game?.onMsg(cid, m); } catch (err) { console.error('msg', err.stack); }
      if (m?.t === 'settings' && this.game?.clients.get(cid)?.host) { this.meta.settings = this.game.settings; this.ctx.storage.put('meta', this.meta); }
    });
    const bye = () => { if (!this.socks.delete(cid)) return; this.game?.detach(cid); if (!this.socks.size) setTimeout(() => { if (!this.socks.size) this.stop(); }, 20000); };
    ws.addEventListener('close', bye); ws.addEventListener('error', bye); return res;
  }
  // 선생님이 방을 닫는다. 하던 판의 기록은 저장하고 끝낸다
  async shut() { for (const ws of [...this.socks.values()]) try { ws.close(4005, 'closed'); } catch {} await this.stop(); if (this.meta) { this.meta.at = 0; await this.ctx.storage.put('meta', this.meta); } if (!(await this.ctx.storage.list({ prefix: 'todo:', limit: 1 })).size) await this.ctx.storage.setAlarm(Date.now() + 1000); }
  async replace(id) { if (this.live() && this.meta.cls?.id === id) await this.shut(); }
  // 우리 반 수업: 반에 등록한 학생인지 열쇠로 확인하고 들여보낸다
  async enter(cid, m) {
    let s = null; try { s = await studentBy(this.env, this.meta.cls.id, m.skey); } catch (e) { console.error('enter', e.message); return this.socks.get(cid)?.close(1013, 'db'); }
    if (!s) return this.out(this.socks.get(cid), JSON.stringify({ t: 'stranger' }));
    this.game?.onMsg(cid, { t: 'join', play: true, sid: s.id, token: 's' + s.id, no: s.no, name: s.nick, kind: s.kind, hue: s.hue, wear: s.wear });
  }
  // 우리 반 학생이 꾸민 것을 바꿨다: 저장된 것을 읽어 입힌다. 잇달아 바꾸면 모아서 한 번만 읽는다
  dress(cid) { clearTimeout(this.wt?.[cid]); (this.wt ??= {})[cid] = setTimeout(async () => { delete this.wt[cid]; const p = this.game?.players.get(this.game.clients.get(cid)?.pid); if (!p?.sid) return; try { const s = await lookNow(this.env, p.sid); if (s) this.game?.dress(p, s); } catch (e) { console.error('dress', e.message); } }, 400); }
}

import { DurableObject } from 'cloudflare:workers';
import { Village, teacher } from '../public/js/core/village.js';
import { studentBy, lookNow } from './ban.js';
// 한 반의 숲속 마을. 선생님이 정한 시간까지만 열려 있고, 때가 되면 스스로 닫힌다. 저장하는 것은 닫는 때와 반 번호뿐이다.
export class Woods extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.socks = new Map(); this.n = 0; ctx.blockConcurrencyWhile(async () => { this.meta = await ctx.storage.get('meta'); }); }
  live() { return !!this.meta && Date.now() < this.meta.until; }
  // until 까지 연다. 이미 지난 때면 닫는다
  async open(cls, name, until) { this.meta = { cls, name, until }; if (this.village) this.village.name = name; if (!this.live()) return this.shut(); await this.ctx.storage.put('meta', this.meta); await this.ctx.storage.setAlarm(until); }
  async alarm() { if (this.live()) return this.ctx.storage.setAlarm(this.meta.until); await this.shut(); }
  async shut() { for (const ws of [...this.socks.values()]) this.end(ws, 4005); this.stop(); this.meta = null; await this.ctx.storage.deleteAlarm(); await this.ctx.storage.deleteAll(); }
  end(ws, code) { try { ws?.close(code, ''); } catch {} }
  stop() { clearInterval(this.iv); this.iv = null; this.village = null; this.socks.clear(); }
  count() { return this.village?.size || 0; }
  call(room) { return this.village?.call(room) || 0; }
  out(ws, s) { try { ws?.send(s); } catch {} }
  start() {
    this.village = new Village({ name: this.meta.name, drop: (c, why) => { const ws = this.socks.get(c); this.socks.delete(c); this.end(ws, why === 'idle' ? 4006 : 4003); }, send: (c, m) => { const s = JSON.stringify(m); if (c) this.out(this.socks.get(c), s); else for (const ws of this.socks.values()) this.out(ws, s); } });
    this.iv = setInterval(() => { try { this.village?.tick(); if (!this.live()) this.shut(); } catch (e) { console.error('woods', e.stack); } }, 100);
  }
  async fetch(req) {
    const watch = req.headers.get('x-watch') === '1', [client, ws] = Object.values(new WebSocketPair()); ws.accept(); const res = new Response(null, { status: 101, webSocket: client });
    if (!this.live()) { this.end(ws, 4005); return res; } if (this.socks.size > 70) { this.end(ws, 4003); return res; }
    if (!this.village) this.start(); const cid = 'k' + ++this.n; this.socks.set(cid, ws); let budget = 60, at = Date.now(), asked = false, lt = 0; const late = setTimeout(() => { if (!this.village?.kids.has(cid)) bye(4003); }, 10000);
    ws.addEventListener('message', async e => {
      const now = Date.now(); budget = Math.min(60, budget + (now - at) / 1000 * 25); at = now; if (--budget < 0 || typeof e.data !== 'string' || e.data.length > 1000) return; let m; try { m = JSON.parse(e.data); } catch { return; }
      if (m?.t === 'look') { clearTimeout(lt); lt = setTimeout(async () => { const k = this.village?.kids.get(cid); if (!k?.id) return; if (k.boss) return this.village.dress(cid, teacher(m)); try { const s = await lookNow(this.env, k.id); if (s) this.village?.dress(cid, s); } catch (err) { console.error('woods look', err.message); } }, 400); return; }
      if (m?.t !== 'join') { try { this.village?.onMsg(cid, m); } catch (err) { console.error('woods msg', err.stack); } return; }
      if (asked) return; asked = true; if (watch) return this.village?.join(cid, m.play ? teacher(m) : null);      // 선생님은 구경하거나 말랑이로 들어간다
      let s; try { s = await studentBy(this.env, this.meta.cls, m.key); } catch (err) { console.error('woods join', err.message); return bye(1013); }
      if (!this.socks.has(cid)) return; if (!s) { this.out(ws, JSON.stringify({ t: 'stranger' })); return bye(4003); } this.village?.join(cid, { id: s.id, no: s.no, name: s.nick, kind: s.kind, hue: s.hue, wear: s.wear });
    });
    const bye = code => { clearTimeout(late); if (typeof code === 'number') this.end(ws, code); if (!this.socks.delete(cid)) return; this.village?.leave(cid); if (!this.socks.size) this.stop(); };
    ws.addEventListener('close', () => bye()); ws.addEventListener('error', () => bye()); return res;
  }
}

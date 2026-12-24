import { GameRoom } from './core/game.js';
// 온라인 방과 혼자 하기가 같은 모양으로 움직인다: send(), onmsg, now(), close()
export class SoloNet {
  constructor(settings, onmsg) { this.onmsg = onmsg; this.g = new GameRoom({ solo: true, settings, send: (c, m) => { const s = JSON.parse(JSON.stringify(m)); queueMicrotask(() => !this.dead && this.onmsg(s)); } }); this.g.attach('me'); this.iv = setInterval(() => this.g.tick(), 100); }
  send(m) { this.g.onMsg('me', m); }
  now() { return Date.now(); }
  close() { this.dead = true; clearInterval(this.iv); }
}
export class RoomNet {
  constructor(code, hello, onmsg, onstate, path = `room/${code}/ws`) { Object.assign(this, { code, path, hello, onmsg, onstate, off: 0, rtt: 1e9, tries: 0 }); this.open(); }
  open() {
    const ws = this.ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/api/${this.path}`);
    ws.onopen = () => { this.tries = 0; this.rtt = 1e9; ws.send(JSON.stringify({ t: 'join', ...this.hello })); this.ping(); this.onstate?.('open'); };
    ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch { return; } if (m.t === 'pong') { const n = Date.now(), r = n - m.c; if (r < this.rtt + 15) { this.off = m.s + r / 2 - n; this.rtt = Math.min(r, this.rtt + 5); } return; } if (m.now && this.rtt > 1e8) this.off = m.now - Date.now(); this.onmsg(m); };
    ws.onclose = e => { clearTimeout(this.pt); if (this.dead) return; if ((e.code >= 4003 && e.code <= 4006) || this.tries > 8) { this.dead = true; return this.onstate?.({ 4004: 'none', 4005: 'closed', 4006: 'idle' }[e.code] || 'lost'); } this.onstate?.('retry'); setTimeout(() => !this.dead && this.open(), Math.min(5000, 500 * 2 ** this.tries++)); };
  }
  ping() { clearTimeout(this.pt); if (this.ws.readyState === 1) this.ws.send(JSON.stringify({ t: 'ping', c: Date.now() })); this.n = (this.n || 0) + 1; this.pt = setTimeout(() => this.ping(), this.n < 5 ? 600 : 15000); }
  send(m) { if (this.ws.readyState === 1) this.ws.send(JSON.stringify(m)); }
  now() { return Date.now() + this.off; }
  close() { this.dead = true; clearTimeout(this.pt); this.ws.close(); }
}

import { GameRoom } from './core/game.js'; import { api } from './util.js';
// 온라인 방과 혼자 하기가 같은 모양으로 움직인다: send(), onmsg, now(), close()
export class SoloNet {
  constructor(settings, onmsg) { this.onmsg = onmsg; this.qs = []; this.g = new GameRoom({ solo: true, settings, deal: () => this.qs, send: (c, m) => { const s = JSON.parse(JSON.stringify(m)); queueMicrotask(() => !this.dead && this.onmsg(s)); } }); this.g.attach('me'); this.iv = setInterval(() => this.g.tick(), 100); }
  // 문제는 서버가 한 판 치만 골라 준다. 게임은 이 기기에서 돈다
  async send(m) { if (m.t !== 'start') return this.g.onMsg('me', m); if (this.busy) return; this.busy = true; try { const { qs } = await api('solo', 'POST', { settings: this.g.settings }); this.qs = qs; if (!this.dead) this.g.onMsg('me', m); } catch (e) { if (!this.dead) this.onmsg({ t: 'nopack', slow: e.message === 'slow' }); } this.busy = false; }
  now() { return Date.now(); }
  close() { this.dead = true; clearInterval(this.iv); }
}
// 끊기면 저절로 다시 잇는다. onstate: open 이었다, retry 다시 잇는 중, wait 오래 안 되어 버튼을 기다린다, 그 밖은 끝
const QUIET = 8000, WAIT = 6000, GIVEUP = 150000;
export class RoomNet {
  constructor(code, hello, onmsg, onstate, path = `room/${code}/ws`) {
    Object.assign(this, { code, path, hello, onmsg, onstate, off: 0, rtt: 1e9, tries: 0, lostAt: 0, asked: 0, wake: () => !document.hidden && this.check(true) });
    addEventListener('online', this.wake); addEventListener('pageshow', this.wake); document.addEventListener('visibilitychange', this.wake); this.iv = setInterval(() => this.check(), 2000); this.open();
  }
  open() {
    clearTimeout(this.rt); this.rt = 0; this.paused = false; this.bornAt = this.heard = Date.now(); this.asked = 0;
    const ws = this.ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/api/${this.path}`), mine = f => e => this.ws === ws && !this.dead && f(e);
    ws.onopen = mine(() => { this.rtt = 1e9; this.n = 0; this.heard = Date.now(); ws.send(JSON.stringify({ t: 'join', ...this.hello })); this.ping(); });
    ws.onmessage = mine(e => { this.heard = Date.now(); let m; try { m = JSON.parse(e.data); } catch { return; } if (m.t === 'pong') { const n = Date.now(), r = n - m.c; if (r < this.rtt + 15) { this.off = m.s + r / 2 - n; this.rtt = Math.min(r, this.rtt + 5); } return; } if (m.now && this.rtt > 1e8) this.off = m.now - Date.now(); if (m.t === 'welcome') { this.tries = this.lostAt = 0; this.onmsg(m); return this.onstate?.('open'); } this.onmsg(m); });
    ws.onclose = mine(e => { if (e.code >= 4003 && e.code <= 4006) { this.close(); return this.onstate?.({ 4004: 'none', 4005: 'closed', 4006: 'idle' }[e.code] || 'lost'); } this.lose(); });
  }
  // 끊어졌다: 처음에는 금방, 나중에는 3초마다 다시 잇는다. 한꺼번에 몰리지 않게 조금씩 다르게 한다
  lose() { clearTimeout(this.pt); const ws = this.ws; this.ws = null; try { ws?.close(); } catch {} this.lostAt ||= Date.now(); if (Date.now() - this.lostAt > GIVEUP) { this.paused = true; return this.onstate?.('wait'); } this.onstate?.('retry'); clearTimeout(this.rt); this.rt = setTimeout(() => !this.dead && this.open(), Math.min(3000, 300 * 2 ** this.tries++) * (.7 + Math.random() * .6)); }
  // 사람이 버튼을 눌렀거나 화면이 다시 켜졌다: 기다리지 않고 바로 잇는다
  again() { if (this.dead) return; if (this.ws?.readyState === 1 && Date.now() - this.heard < QUIET) return; this.lostAt = Date.now(); this.tries = 0; const ws = this.ws; this.ws = null; try { ws?.close(); } catch {} this.onstate?.('retry'); this.open(); }
  // 소식이 뚝 끊기면 말을 걸어 보고, 답이 없으면 끊어진 것으로 본다 (와이파이가 사라지면 브라우저가 한참 모른다)
  check(woke) {
    if (this.dead || document.hidden) return; const now = Date.now(), ws = this.ws; if (!ws) { if (woke) this.again(); return; } if (ws.readyState === 0) { if (now - this.bornAt > 10000) this.lose(); return; } if (ws.readyState > 1) return this.lose();
    if (this.asked && this.heard >= this.asked) this.asked = 0; if (this.asked) { if (now - this.asked > WAIT) this.lose(); } else if (woke || now - this.heard > QUIET) { this.asked = now; this.send({ t: 'ping', c: now }); }
  }
  ping() { clearTimeout(this.pt); this.send({ t: 'ping', c: Date.now() }); this.n = (this.n || 0) + 1; this.pt = setTimeout(() => this.ping(), this.n < 5 ? 600 : 15000); }
  send(m) { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(m)); }
  now() { return Date.now() + this.off; }
  close() { this.dead = true; clearTimeout(this.pt); clearTimeout(this.rt); clearInterval(this.iv); removeEventListener('online', this.wake); removeEventListener('pageshow', this.wake); document.removeEventListener('visibilitychange', this.wake); try { this.ws?.close(); } catch {} }
}

import { GameRoom } from './core/game.js'; import { api } from './util.js'; import { PER } from './core/wear.js';
// 온라인 방과 혼자 하기가 같은 모양으로 움직인다: send(), onmsg, now(), close()
// 혼자 하기. redo 를 주면 틀린 문제 다시 풀기다: get 은 낼 문제를 받아 오고, done 은 다시 맞힌 문제의 번호(rid)를 받는다
export class SoloNet {
  constructor(settings, onmsg, redo) {
    this.onmsg = onmsg; this.redo = redo; this.qs = []; this.g = new GameRoom({ solo: true, settings, deal: () => this.qs, send: (c, m) => { const s = JSON.parse(JSON.stringify(m)); if (m.t === 'rd' && m.rd?.phase === 'end') this.tell(); queueMicrotask(() => !this.dead && this.onmsg(s)); } }); this.g.attach('me'); this.iv = setInterval(() => this.g.tick(), 100);
    if (redo) this.g.jelly = p => p.log.filter((x, k) => x && this.g.hist[k] && x[0] === this.g.hist[k].a).length * PER;      // 다시 맞힌 문제마다 받는 젤리. 진짜로 주는 것은 서버다
  }
  // 문제는 서버가 한 판 치만 골라 준다. 게임은 이 기기에서 돈다
  async send(m) {
    if (m.t !== 'start') return this.g.onMsg('me', m); if (this.busy) return; this.busy = true;
    try { await this.tell(); const { qs } = this.redo ? await this.redo.get() : await api('solo', 'POST', { settings: this.g.settings }); this.qs = qs; if (!this.dead) if (qs.length) { this.told = false; this.g.onMsg('me', m); } else this.onmsg({ t: 'nopack', none: true }); } catch (e) { if (!this.dead) this.onmsg({ t: 'nopack', slow: e.message === 'slow' }); } this.busy = false;
  }
  // 한 판이 끝나거나 도중에 나갈 때 한 번만 알린다
  async tell() { if (!this.redo || this.told || !this.g.hist?.length) return; this.told = true; const me = [...this.g.players.values()].find(p => !p.bot), ok = this.qs.filter((q, k) => this.g.hist[k] && me?.log[k]?.[0] === q.a).map(q => q.rid); if (ok.length) await this.redo.done(ok); }
  now() { return Date.now(); }
  close() { this.tell(); this.dead = true; clearInterval(this.iv); }
}
// 끊기면 저절로 다시 잇는다. onstate: open 이었다, retry 다시 잇는 중, wait 오래 안 되어 버튼을 기다린다, 그 밖은 끝
const QUIET = 8000, WAIT = 6000, GIVEUP = 150000;
// 화면을 건드렸는지 적어 두었다가 다음 ping 에 붙인다. 서버는 아무도 안 쓰는 방만 재운다(src/rest.js)
let hand = 1; for (const e of ['pointerdown', 'pointermove', 'touchmove', 'wheel', 'keydown']) globalThis.addEventListener?.(e, () => { hand = 1; }, { passive: true, capture: true }); const beat = () => { const m = { t: 'ping', c: Date.now(), ...(hand && { a: 1 }) }; hand = 0; return m; };
export class RoomNet {
  constructor(code, hello, onmsg, onstate, path = `room/${code}/ws`) {
    Object.assign(this, { code, path, hello, onmsg, onstate, off: 0, rtt: 1e9, tries: 0, lostAt: 0, asked: 0, wake: () => !document.hidden && this.check(true) });
    addEventListener('online', this.wake); addEventListener('pageshow', this.wake); document.addEventListener('visibilitychange', this.wake); this.iv = setInterval(() => this.check(), 2000); this.open();
  }
  open() {
    clearTimeout(this.rt); this.rt = 0; this.paused = false; this.bornAt = this.heard = Date.now(); this.asked = this.shutAt = 0;
    const ws = this.ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/api/${this.path}`), mine = f => e => this.ws === ws && !this.dead && f(e);
    ws.onopen = mine(() => { this.rtt = 1e9; this.n = 0; this.heard = Date.now(); ws.send(JSON.stringify({ t: 'join', ...this.hello })); this.ping(); });
    ws.onmessage = mine(e => { this.heard = Date.now(); let m; try { m = JSON.parse(e.data); } catch { return; } if (m.t === 'pong') { const n = Date.now(), r = n - m.c; if (r < this.rtt + 15) { this.off = m.s + r / 2 - n; this.rtt = Math.min(r, this.rtt + 5); } return; } if (m.now && this.rtt > 1e8) this.off = m.now - Date.now(); if (m.t === 'welcome') { this.tries = this.lostAt = 0; this.onmsg(m); this.onstate?.('open'); const l = this.nap; this.nap = null; l?.forEach(m => this.send(m)); return; } this.onmsg(m); });
    ws.onclose = mine(e => { if (e.code === 4006 && this.onstate?.('idle') === 'nap') { this.ws = null; this.nap = []; return clearTimeout(this.pt); } if (e.code === 4006) return this.close(); if (e.code >= 4003 && e.code <= 4005) { this.close(); return this.onstate?.({ 4004: 'none', 4005: 'closed' }[e.code] || 'lost'); } this.lose(); });
  }
  // 끊어졌다: 처음에는 금방, 나중에는 3초마다 다시 잇는다. 한꺼번에 몰리지 않게 조금씩 다르게 한다
  lose() { clearTimeout(this.pt); const ws = this.ws; this.ws = null; try { ws?.close(); } catch {} this.lostAt ||= Date.now(); if (Date.now() - this.lostAt > GIVEUP) { this.paused = true; return this.onstate?.('wait'); } this.onstate?.('retry'); clearTimeout(this.rt); this.rt = setTimeout(() => !this.dead && this.open(), Math.min(3000, 300 * 2 ** this.tries++) * (.7 + Math.random() * .6)); }
  // 사람이 버튼을 눌렀거나 화면이 다시 켜졌다: 기다리지 않고 바로 잇는다
  again() { if (this.dead) return; if (this.ws?.readyState === 1 && Date.now() - this.heard < QUIET) return; this.lostAt = Date.now(); this.tries = 0; const ws = this.ws; this.ws = null; try { ws?.close(); } catch {} this.onstate?.('retry'); this.open(); }
  // 소식이 뚝 끊기면 말을 걸어 보고, 답이 없으면 끊어진 것으로 본다 (와이파이가 사라지면 브라우저가 한참 모른다)
  check(woke) {
    if (this.dead || document.hidden || (this.nap && !this.ws)) return; const now = Date.now(), ws = this.ws; if (!ws) { if (woke) this.again(); return; } if (ws.readyState === 0) { if (now - this.bornAt > 10000) this.lose(); return; } if (ws.readyState > 1) { if (now - (this.shutAt ||= now) > 3000) this.lose(); return; }      // 닫히는 중이면 까닭(code)을 듣고 나서 정한다. 서둘러 다시 이으면 잠든 방을 깨운다
    if (this.asked && this.heard >= this.asked) this.asked = 0; if (this.asked) { if (now - this.asked > WAIT) this.lose(); } else if (woke || now - this.heard > QUIET) { this.asked = now; this.send(beat()); }
  }
  ping() { clearTimeout(this.pt); this.send(beat()); this.n = (this.n || 0) + 1; this.pt = setTimeout(() => this.ping(), this.n < 5 ? 600 : 15000); }
  // 잠든 방: 선생님이 단추를 누르면 다시 연다. 학생들은 이미 끊겼으니 시작하기는 빼고, 바꾼 설정만 챙겨 간다
  rise(m) { if (m.t === 'settings') this.nap.push(m); if (this.ws || m.t === 'close') return; this.lostAt = Date.now(); this.tries = 0; this.onstate?.('retry'); this.open(); }
  send(m) { if (this.nap && m.t !== 'ping') return this.rise(m); if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(m)); }
  now() { return Date.now() + this.off; }
  close() { this.dead = true; clearTimeout(this.pt); clearTimeout(this.rt); clearInterval(this.iv); removeEventListener('online', this.wake); removeEventListener('pageshow', this.wake); document.removeEventListener('visibilitychange', this.wake); try { this.ws?.close(); } catch {} }
}

// 숲속 마을에 모인 우리 반: 누가 어디 있는지 나누고, 축구공과 부르기를 다룬다. 서버(src/woods.js)와 둘러보기가 함께 쓴다.
import { R, FIELD, BALL, newBall, ballAt, goalOf, spot } from './woods.js';
import { SENT } from './physics.js';
import { cleanWear } from './wear.js';
import { KINDS, HUES } from './game.js';
export const REST = 4 * 60e3, CROWD = 50;        // 이만큼 가만히 있으면 내보낸다, 들어올 수 있는 수
const int = v => Number.isFinite(+v) ? Math.round(+v) : 0;
// 숲에 들어온 선생님. 번호는 학생 번호와 겹치지 않는다
export const teacher = (m = {}) => ({ id: 1e9, no: 0, boss: true, name: '선생님', kind: KINDS.includes(m.kind) ? m.kind : KINDS[0], hue: Math.abs(m.hue | 0) % HUES, wear: cleanWear(m.wear) });
export class Village {
  // send(누구 또는 null, 말), drop(누구, 까닭)
  constructor({ send, drop = () => {}, now = Date.now, name = '' }) { Object.assign(this, { send, drop, now, name }); this.kids = new Map(); this.ball = newBall(now()); this.goals = [0, 0]; this.moved = new Set(); }
  get size() { let n = 0; for (const k of this.kids.values()) if (!k.watch && !k.boss) n++; return n; }      // 선생님은 빼고 센다
  pub(k) { return { id: k.id, name: k.name, kind: k.kind, hue: k.hue, ...(k.boss && { boss: 1 }), ...(k.wear && { wear: k.wear }), x: k.p[0] / 100, y: k.p[1] / 100, z: k.p[2] / 100, r: k.p[3] / 100, f: k.p[4], score: 0 }; }
  rd() { return { map: 'woods', phase: 'free', n: 1, total: 1, name: this.name, ball: this.ball, goals: this.goals }; }
  // kid: { id, no, name, kind, hue }. boss 면 선생님. 없으면 구경만 한다(선생님 큰 화면)
  join(cid, kid) {
    if (kid) { for (const [c, k] of this.kids) if (k.id === kid.id && c !== cid) { this.send(c, { t: 'moved' }); this.leave(c); this.drop(c, 'moved'); } if (!kid.boss && this.size >= CROWD) { this.send(cid, { t: 'full' }); return this.drop(cid, 'full'); } }
    const [x, z] = spot(), k = kid ? { ...kid, p: [Math.round(x * 100), 900, Math.round(z * 100), 0, 0], at: this.now(), said: 0, kickAt: 0 } : { watch: true }; if (kid) this.send(null, { t: 'join', p: this.pub(k) }); this.kids.set(cid, k);
    this.send(cid, { t: 'welcome', you: kid?.id ?? null, now: this.now(), players: [...this.kids.values()].filter(k => !k.watch).map(k => this.pub(k)), rd: this.rd() });
  }
  leave(cid) { const k = this.kids.get(cid); if (!k) return; this.kids.delete(cid); this.moved.delete(k); if (!k.watch) this.send(null, { t: 'leave', id: k.id }); }
  onMsg(cid, m) {
    const k = this.kids.get(cid), now = this.now(); if (m?.t === 'ping') return this.send(cid, { t: 'pong', c: m.c, s: now }); if (!k || k.watch) return;
    if (m.t === 'm' && Array.isArray(m.p)) { const [x, y, z, r, f] = m.p.map(int), d = Math.hypot(x, z), L = R * 100; k.p = [d > L ? Math.round(x / d * L) : x, Math.max(-200, Math.min(3000, y)), d > L ? Math.round(z / d * L) : z, r % 1000000, f & SENT]; k.at = now; this.moved.add(k); }
    else if (m.t === 'emote') { if (now - k.said > 700) { k.said = k.at = now; this.send(null, { t: 'emote', id: k.id, e: Math.abs(m.e | 0) % 9 }); } }
    else if (m.t === 'hit') { const o = [...this.kids.values()].find(o => o.id === m.id); if (!o || o === k || now - (k.hitAt || 0) < 700 || Math.hypot(o.p[0] - k.p[0], o.p[2] - k.p[2]) > 420) return; k.hitAt = now; const d = Math.hypot(+m.dx, +m.dz) || 1; this.send(null, { t: 'hit', id: o.id, by: k.id, dx: (+m.dx || 0) / d * 7, dz: (+m.dz || 0) / d * 7 }); }
    else if (m.t === 'kick') {
      if (now - k.kickAt < 160) return; const b = ballAt(this.ball, now); if (b.in || Math.hypot(k.p[0] / 100 - b.x, k.p[2] / 100 - b.z) > BALL.reach) return; k.kickAt = k.at = now;
      const v = [m.vx, m.vz].map(Number), s = Math.hypot(...v); if (!Number.isFinite(s) || !s) return; const q = Math.min(1, BALL.max / s), c = (a, w, h) => Math.max(-h, Math.min(h, Math.abs((+a || 0) - w) < 2.6 ? +a || 0 : w));      // 공 자리는 찬 사람이 본 자리를 믿되, 너무 다르면 서버 자리를 쓴다
      this.ball = { x: c(m.x, b.x - FIELD.x, FIELD.hx - BALL.r), z: c(m.z, b.z - FIELD.z, FIELD.hz - BALL.r), vx: v[0] * q, vz: v[1] * q, at: now, by: k.id }; this.ball.goal = goalOf(this.ball); this.send(null, { t: 'kick', b: this.ball });
    }
  }
  tick() {
    const now = this.now(), g = this.ball.goal; if (this.moved.size) { const l = []; for (const k of this.moved) l.push(k.id, ...k.p); this.moved.clear(); this.send(null, { t: 'p', s: now, l }); }
    if (g && now > g.at && !g.done) { g.done = true; this.goals[g.side]++; this.send(null, { t: 'goal', by: this.ball.by, side: g.side, goals: this.goals }); }
    if (g && now > g.at + 2600) { this.ball = newBall(now); this.send(null, { t: 'kick', b: this.ball }); }
    for (const [c, k] of this.kids) if (!k.watch && now - k.at > REST) { this.leave(c); this.drop(c, 'idle'); }
  }
  // 꾸민 것이 바뀌었다
  dress(cid, s) { const k = this.kids.get(cid); if (!k || k.watch) return; Object.assign(k, { kind: s.kind, hue: s.hue, wear: s.wear }); k.at = this.now(); this.send(null, { t: 'join', p: this.pub(k) }); }
  // 선생님이 부른다: 모두 그 방으로 간다. 부른 수를 돌려준다
  call(room) { const n = this.size; this.send(null, { t: 'call', room }); return n; }
}

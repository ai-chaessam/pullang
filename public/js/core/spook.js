// 유령 저택 숨바꼭질의 진행: 술래 뽑기, 변신, 잡기, 사탕, 점수. game.js 의 GameRoom 이 부른다 (g)
// 잡았는지는 술래의 기기가 먼저 알고 알려 준다. 로봇 친구 것은 서버가 한다.
import * as H from './hide.js';
const here = g => [...g.players.values()].filter(p => !p.gone), r2 = v => Math.round(v * 100) / 100;
const fresh = p => Object.assign(p, { spook: 0, form: -1, left: 0, nabs: 0, sweets: 0, sec: 0, alive: false, flip: 0, lit: 0 });
export function open(g, rd) { if (!g.qi) for (const p of here(g)) p.sought = p.bot ? 0 : -.5; rd.spooks = {}; rd.forms = {}; for (const p of here(g)) { fresh(p); if (p.bot) Object.assign(p.body, { spook: 0, form: -1, flip: 0, dizzy: 0 }); } }
export function go(g, now, rd) {
  const l = here(g), n = Math.min(l.length - 1, H.seekersFor(l.length)), solo = l.filter(p => !p.bot).length === 1;
  // 술래를 덜 해 본 사람부터. 첫 문제에서 혼자 노는 사람은 숨는 것부터 해 본다
  const pick = l.map(p => [(p.sought || 0) + (!g.qi && solo && !p.bot ? 9 : 0) + Math.random() * .4, p]).sort((a, b) => a[0] - b[0]).slice(0, n).map(a => a[1]);
  Object.assign(rd, { phase: 'run', runAt: now, runEnd: now + H.RUN, spooks: {}, forms: {}, got: [], at0: {}, from: l.length - n }); g.swapAt = now + H.HIDE + 7000; g.litAt = now; let k = 0;
  for (const p of l) { fresh(p); p.good = p.side === rd.answer; p.left = H.chargesFor(p.good); const s = pick.includes(p); if (s) { p.spook = 1; p.sought = Math.floor(p.sought || 0) + 1; rd.spooks[p.id] = 1; } const [x, z] = s ? H.seekSpot(k++, n) : H.startSpot(rd); Object.assign(p, { x, y: 0, z, r: s ? 0 : Math.atan2(x, z - 1), dirty: true }); rd.at0[p.id] = [r2(x), r2(z), r2(p.r)];
    if (p.bot) { Object.assign(p.body, { x, y: 0, z, r: p.r, vx: 0, vy: 0, vz: 0, ground: true, spook: p.spook, form: -1, flip: 0, dizzy: 0, dashT: 0, ev: [] }); Object.assign(p.ai, { look: 0, run: 0, want: undefined, poke: undefined, known: 0, shiver: 0 }); H.plan(p.ai, rd); } } g.sendRd();
}
const can = (g, p) => g.rd.map === 'hide' && g.rd.phase === 'run' && !p.gone;
// 변신한다. k 는 물건 번호, -1 이면 제 모습으로
export function morph(g, p, m) {
  const rd = g.rd, k = m.k | 0; if (!can(g, p) || p.spook || k < -1 || k >= H.KINDS.length || k === p.form) return; if (k >= 0) { if (p.left <= 0) return; p.left--; } p.form = k; if (p.bot) p.body.form = k; if (k < 0) delete rd.forms[p.id]; else rd.forms[p.id] = k; g.send(null, { t: 'morph', id: p.id, k, left: p.left });
}
export function nab(g, p, m) {
  const rd = g.rd, now = g.now(), q = g.players.get(m.id); if (!can(g, p) || !p.spook || now < p.flip || now < rd.runAt + H.HIDE || now >= rd.runEnd || !q || q.spook || q.gone || now - (p.nabAt || 0) < 350 || Math.hypot(q.x - p.x, q.z - p.z) > H.NAB + 2.4) return;
  p.nabAt = now; p.nabs++; become(g, q, now, p.id);
}
function become(g, q, now, by) {
  const rd = g.rd; q.sec = Math.max(0, (now - rd.runAt - H.HIDE) / 1000); q.spook = 2; q.flip = Math.round(now + H.FLIP); q.form = -1; delete rd.forms[q.id]; rd.spooks[q.id] = 2; if (q.bot) Object.assign(q.body, { spook: 2, form: -1, flip: q.flip, dashT: 0 });
  const left = here(g).filter(o => !o.spook).length; g.send(null, { t: 'nab', id: q.id, by, flip: q.flip, left }); if (!left) rd.runEnd = Math.min(rd.runEnd, now + 2200);
}
export function sweet(g, p, m) { const rd = g.rd, i = m.i | 0, s = can(g, p) && H.houseOf(rd).sweets[i]; if (!s || p.spook || i >= H.sweetCount(rd) || rd.got.includes(i) || Math.hypot(s[0] - p.x, s[1] - p.z) > 4) return; rd.got.push(i); p.sweets++; g.send(null, { t: 'candy', i, id: p.id }); }
export function tick(g, now, rd) {
  const l = here(g), B = H.houseOf(rd); if (now >= rd.runEnd) return settle(g, now, rd, l); const dt = Math.min(.4, (now - g.litAt) / 1000); g.litAt = now; if (l.length > 1 && !l.some(p => p.spook)) { const p = l[Math.floor(Math.random() * l.length)]; become(g, p, now, 0); }      // 술래가 모두 나가면 한 명이 이어받는다
  const S = l.filter(p => p.spook && now > p.flip);
  if (!H.counting(rd, now)) for (const p of l) if (!p.spook) { const on = S.some(s => H.inBeam(B, H.beamOf(rd, s.spook === 1), s, p.x, p.z)); p.lit = on ? p.lit + dt : Math.max(0, p.lit - dt * .7); }
  if (H.gim(rd) === 'swap' && now >= g.swapAt) { g.swapAt = now + 9000; for (const p of l) if (p.form >= 0) { let k; do k = Math.floor(Math.random() * H.KINDS.length); while (k === p.form); p.form = k; if (p.bot) p.body.form = k; rd.forms[p.id] = k; g.send(null, { t: 'morph', id: p.id, k, left: p.left, magic: 1 }); } }
  rd.sweetLeft = B.sweets.slice(0, H.sweetCount(rd)).filter((_, i) => !rd.got.includes(i));
  for (const p of l) if (p.bot) { const a = p.ai; a.left = p.left; a.shiver = p.lit; if (a.want !== undefined) { morph(g, p, { k: a.want }); a.want = undefined; } if (!p.spook) B.sweets.forEach(([x, z], i) => { if (i < H.sweetCount(rd) && !rd.got.includes(i) && Math.hypot(x - p.x, z - p.z) < 1.1) sweet(g, p, { i }); }); }
}
// 로봇이 한 걸음 움직인 뒤에 부른다
export function botHit(g, p, now) { const b = p.body; if (!b.spook) return; if (b.dashT > 0 || b.knock !== undefined) { const q = H.catches(b, here(g), p.id); if (q) { b.knock = undefined; nab(g, p, { id: q.id }); return; } } if (b.knock !== undefined) { g.send(null, { t: 'thunk', id: p.id, i: b.knock }); b.knock = undefined; b.dizzy = 1; } }
export function thunk(g, p, m) { const now = g.now(); if (!can(g, p) || !p.spook || now - (p.thunkAt || 0) < 500 || !H.houseOf(g.rd).props[m.i | 0]) return; p.thunkAt = now; g.send(null, { t: 'thunk', id: p.id, i: m.i | 0 }); }
function settle(g, now, rd, l) {
  rd.live = {}; const S = l.filter(p => !p.spook), full = (H.RUN - H.HIDE) / 1000; for (const p of l) { const first = p.spook === 1; if (!p.spook) { p.alive = true; p.sec = full; } const d = H.points(first ? 0 : p.sec, p.alive, p.sweets, p.nabs, first); p.score += d; rd.live[p.id] = [d, p.score, Math.round(first ? 0 : p.sec), p.nabs, p.sweets, p.alive ? 1 : 0]; }
  const top = l.filter(p => p.nabs).sort((a, b) => b.nabs - a.nabs)[0]; rd.mvp = top?.id ?? 0; rd.stay = S.length; rd.win = (S.length ? S : l.filter(p => p.spook === 1)).map(p => p.id); rd.phase = 'rest'; rd.endAt = now; rd.nextAt = now + 6000; g.sendRd();
}
export const late = (g, p) => { fresh(p); if (g.rd.phase === 'run') { p.spook = 2; g.rd.spooks[p.id] = 2; } };      // 도중에 들어오면 꼬마 유령으로 논다

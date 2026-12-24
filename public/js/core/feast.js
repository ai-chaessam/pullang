// 꿀꺽 말랑이의 진행: 먹은 것 세기, 친구 삼키기, 펑 터지기, 점수. game.js 의 GameRoom 이 부른다 (g)
// 무엇을 먹었는지는 저마다의 기기가 먼저 알고 위치와 함께 알려 준다. 로봇 친구 것은 서버가 한다.
import * as G from './gulp.js';
const here = g => [...g.players.values()].filter(p => !p.gone), on = g => g.rd.map === 'gulp' && g.rd.phase === 'run';
const fresh = p => Object.assign(p, { w: 0, k: 1, peak: 1, pals: 0, pops: 0, safe: 0, inn: 0 });
const size = p => { p.k = G.kOf(p.w); p.peak = Math.max(p.peak, p.k); if (p.bot) p.body.k = p.k; };
export function open(g) { for (const p of here(g)) { fresh(p); if (p.bot) Object.assign(p.body, { k: 1, fly: null }); } }
export function go(g, now, rd) {
  const l = here(g), at = []; Object.assign(rd, { phase: 'run', runAt: now, runEnd: now + G.RUN, eat: {}, fat: {}, at0: {} }); g.ate = [];
  for (const p of l) { fresh(p); p.w = p.side === rd.answer ? G.GOOD : 0; size(p); const [x, z] = G.farSpot(rd, at, 1); at.push({ x, z, k: 1 }); Object.assign(p, { x, y: 0, z, r: Math.atan2(-x, -z), dirty: true, safe: now + G.SAFE }); rd.at0[p.id] = [x, z, p.r].map(v => Math.round(v * 100) / 100); rd.fat[p.id] = p.w; if (p.bot) { Object.assign(p.body, { x, y: 0, z, r: p.r, vx: 0, vy: 0, vz: 0, ground: true, dashT: 0, fly: null, honk: 0, ev: [] }); Object.assign(p.ai, { goal: -1, look: 0, hunt: 0 }); } } g.sendRd();
}
export function ate(g, p, l) {
  const rd = g.rd, now = g.now(); if (!on(g) || !Array.isArray(l) || l.length > 60 || now < p.inn) return; const C = G.cityOf(rd);
  for (const i of l) { const o = C.items[i]; if (!Number.isInteger(i) || !o || o.t.need > p.k * 1.04 || !G.up(rd, o, now + 200)) continue; if (o.car !== undefined) G.carAt(C, o, now); if (Math.hypot(o.x - p.x, o.z - p.z) > G.mouth(rd, p.k, o) + 3.4) continue; rd.eat[i] = now; p.w += o.t.w; size(p); g.ate.push(p.id, i); }
  if (p.w >= G.POP) { p.w = G.AFTER; p.pops++; size(p); p.safe = now + G.SAFE; flush(g); g.send(null, { t: 'burst', id: p.id, w: p.w, safe: p.safe }); }
}
export function chomp(g, p, m) {
  const rd = g.rd, now = g.now(), q = g.players.get(m.id); if (!on(g) || !q || q === p || q.gone || p.gone || now < q.safe || now < q.inn || now < p.inn || now >= rd.runEnd || p.k <= q.k * G.RATIO * .97 || Math.hypot(q.x - p.x, q.z - p.z) > G.BODY * (p.k + q.k) + 2.6) return;
  const to = G.farSpot(rd, here(g), 1.8).map(v => Math.round(v * 100) / 100), at = Math.round(now + G.BELLY); p.w += Math.round(4 + q.w * .3); p.pals++; q.w = Math.round(q.w * .62); size(p); size(q); q.inn = at; q.safe = at + G.FLY + G.SAFE; if (q.bot) q.body.fly = { at, to, by: p.id };
  flush(g); g.send(null, { t: 'chomp', id: q.id, by: p.id, at, to, a: p.w, b: q.w, safe: q.safe });
}
const flush = g => { if (g.ate.length) { g.send(null, { t: 'eat', l: g.ate, at: g.now() }); g.ate = []; } };
export function tick(g, now, rd) { flush(g); if (now >= rd.runEnd) settle(g, now, rd, here(g)); }
// 로봇이 한 걸음 움직인 뒤에 부른다
export function botHit(g, p, now) { const b = p.body; if (b.fly) { const e = g.players.get(b.fly.by); if (now < b.fly.at && e) { b.x = e.x; b.y = e.k * .5; b.z = e.z; } return; } const l = G.bites(b, g.rd, now); if (l.length) { p.x = b.x; p.z = b.z; ate(g, p, l); } const q = G.prey(b, here(g), p.id, now); if (q) chomp(g, p, { id: q.id }); }
function settle(g, now, rd, l) {
  rd.live = {}; for (const p of l) { const d = G.points(p.peak, p.pals, p.pops); p.score += d; rd.live[p.id] = [d, p.score, Math.round(p.peak * 100) / 100, p.pals, p.pops]; rd.fat[p.id] = p.w; }
  const top = [...l].sort((a, b) => b.pops - a.pops || b.peak - a.peak); rd.win = top.slice(0, 1).map(p => p.id); rd.top = top.slice(0, 3).map(p => p.id); rd.phase = 'rest'; rd.endAt = now; rd.nextAt = now + 6000; g.sendRd();
}
export const late = (g, p) => { fresh(p); if (g.rd.phase === 'run') { p.safe = g.now() + G.SAFE; g.rd.fat[p.id] = 0; [p.x, p.z] = G.farSpot(g.rd, here(g)); } };

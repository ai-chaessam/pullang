// 눈싸움 대작전의 진행: 편 나누기, 눈덩이와 눈사람, 왕눈덩이, 점수. game.js 의 GameRoom 이 부른다 (g)
// 던지고 맞는 것은 저마다의 기기가 먼저 알고 알려 준다. 로봇 친구 것은 서버가 한다.
import * as S from './snow.js';
const here = g => [...g.players.values()].filter(p => !p.gone), sum = (l, t) => l.reduce((n, p) => n + (p.team === t ? 1 : 0), 0);

export function seat(g, p) { const l = here(g).filter(q => q !== p && q.team !== undefined), a = sum(l, 0), b = sum(l, 1); p.team ??= a === b ? (Math.random() < .5 ? 0 : 1) : a < b ? 0 : 1; Object.assign(p, { snow: 0, safe: 0, hits: 0, saves: 0, ammo: 4 }); if (p.bot && p.body) p.body.team = p.team; }
// 첫 문제에서 편을 고루 나누고, 다음부터는 한쪽이 많아졌을 때만 옮긴다
export function sides(g) {
  const l = here(g); if (!g.qi) for (const p of l) p.team = undefined;
  if (l.some(p => p.team === undefined)) { for (const bot of [false, true]) l.filter(p => !!p.bot === bot && p.team === undefined).map(p => [Math.random(), p]).sort((a, b) => a[0] - b[0]).forEach(([, p]) => seat(g, p)); }
  for (let d; Math.abs(d = sum(l, 0) - sum(l, 1)) > 1;) { const t = d > 0 ? 0 : 1, m = l.filter(p => p.team === t), p = m.filter(p => p.bot).pop() || m.pop(); p.team = 1 - t; }
  for (const p of l) { Object.assign(p, { snow: 0, safe: 0, hits: 0, saves: 0, ammo: 0 }); if (p.bot) Object.assign(p.body, { team: p.team, snow: 0 }); }
}
export const teams = g => Object.fromEntries(here(g).map(p => [p.id, p.team]));
export const outs = (g, now) => Object.fromEntries(here(g).filter(p => p.snow > now).map(p => [p.id, p.snow]));

export function go(g, now, rd) {
  rd.phase = 'run'; rd.runAt = now; rd.runEnd = now + S.RUN; rd.sum = [0, 0]; rd.kings = []; rd.at0 = {}; g.sb = []; g.sbN = g.sbN || 0; g.kn = 0; g.seen = now; const pl = S.kingPlan(rd); g.next = pl.first < S.RUN ? now + pl.first : 0;
  for (const p of here(g)) { const [x, z] = S.homeSpot(rd, p.team); Object.assign(p, { x, y: 5, z, r: p.team ? 0 : Math.PI, snow: 0, safe: 0, hits: 0, saves: 0, good: p.side === rd.answer, dirty: true }); p.ammo = S.packOf(p.good); rd.at0[p.id] = [Math.round(x * 10) / 10, Math.round(z * 10) / 10]; if (p.bot) Object.assign(p.body, { x, y: 5, z, r: p.r, vx: 0, vy: 0, vz: 0, ground: false, snow: 0, team: p.team, ev: [] }); if (p.ai) { p.ai.look = p.ai.shoot = 0; p.ai.pal = p.ai.king = p.ai.fire = null; } }
  g.sendRd();
}
export function toss(g, p, m) {
  const rd = g.rd, now = g.now(); if (rd.map !== 'snow' || rd.phase !== 'run' || now < rd.runAt + S.READY || now >= rd.runEnd || p.team === undefined || p.snow > now || p.gone || now - (p.tossAt || 0) < S.GAP * .7) return;
  if (![m.x, m.y, m.z, m.r, m.d].every(Number.isFinite) || Math.hypot(m.x - p.x, m.z - p.z) > 4) return; p.tossAt = now;
  const o = { i: ++g.sbN, n: m.n | 0, by: p.id, team: p.team, x: r2(m.x), y: r2(Math.max(0, Math.min(6, m.y))), z: r2(m.z), r: r2(m.r), d: r2(Math.max(1.5, Math.min(S.REACH + 2, m.d))), at: Math.round(Math.max(now - 350, Math.min(now, Number.isFinite(m.at) ? m.at : now))) }; if (S.gim(rd) === 'big') o.big = 1;
  g.sb.push(S.shot({ ...o }, S.yardOf(rd))); if (g.sb.length > 160) g.sb.shift(); g.send(null, { t: 'sb', ...o });
}
const r2 = v => Math.round(v * 100) / 100;
// 맞은 사람이 알린다. 눈덩이 번호 i 또는 왕눈덩이 번호 k
export function ouch(g, p, m) {
  const rd = g.rd, now = g.now(); if (rd.map !== 'snow' || rd.phase !== 'run') return; const o = m.k !== undefined ? rd.kings.find(k => k.i === m.k && k.go) : g.sb.find(o => o.i === m.i); if (!o || o.team === p.team || o.hit?.has(p.id) || (o.hit?.size && !o.big && m.k === undefined) || now - (o.go || o.at) > 5000) return;
  if (p.snow > now || p.safe > now) return; (o.hit ??= new Set()).add(p.id); bury(g, p, o, now, m.k !== undefined);
}
function bury(g, p, o, now, king) {
  const rd = g.rd; if (p.snow > now || p.safe > now || p.team === undefined || now >= rd.runEnd) return; p.snow = Math.round(now + S.FROZEN); if (p.bot) Object.assign(p.body, { snow: p.snow, dashT: 0 }); const q = g.players.get(o.by); if (q) q.hits++; rd.sum[o.team]++; g.send(null, { t: 'snowed', id: p.id, by: o.by, until: p.snow, sum: rd.sum, ...(king ? { k: o.i } : { i: o.i }) });
}
function thaw(g, p, now, by) { p.snow = 0; p.safe = Math.round(now + S.SAFE); if (p.bot) p.body.snow = 0; if (by) by.saves++; g.send(null, { t: 'freed', id: p.id, by: by?.id ?? 0, safe: p.safe }); }
export function shoveKing(g, p, m) {
  const rd = g.rd, now = g.now(), C = S.yardOf(rd), k = rd.map === 'snow' && rd.phase === 'run' && rd.kings.find(k => k.i === m.i); if (!k || k.go || now < k.at || p.snow > now || !Number.isFinite(m.r) || Math.hypot(p.x - k.x, p.z - k.z) > 4.5) return; Object.assign(k, { go: now, r: r2(m.r), team: p.team, by: p.id }); k.T = S.rollEnd(C, k); g.send(null, { t: 'king', k: { ...k, hit: undefined } });
}
export function tick(g, now, rd, dt) {
  const C = S.yardOf(rd), l = here(g), from = g.seen; g.seen = now;
  if (now >= rd.runEnd) return settle(g, now, rd, l);
  for (const p of l) if (p.snow) { if (now >= p.snow) { thaw(g, p, now); continue; } const q = l.find(q => q !== p && q.team === p.team && !(q.snow > now) && Math.hypot(q.x - p.x, q.z - p.z) < S.SAVE && Math.abs(q.y - p.y) < 1.6); if (q) thaw(g, p, now, q); }
  // 왕눈덩이가 나타나고, 구르고, 부서진다
  if (g.next && now >= g.next) { const pl = S.kingPlan(rd), idle = rd.kings.filter(k => !k.go || now - k.go < k.T * 1000), used = new Set(idle.map(k => k.at_)); if (idle.length < pl.n && g.kn < 9) { const s = C.kings.findIndex((_, i) => !used.has(i)); if (s >= 0) { const k = { i: ++g.kn, at_: s, x: C.kings[s][0], z: C.kings[s][1], at: now + 700 }; rd.kings.push(k); if (rd.kings.length > 6) rd.kings.shift(); g.send(null, { t: 'king', k }); } } g.next = now + (rd.kings.length < pl.n ? 250 : pl.wait); }
  const bots = l.filter(p => p.bot); for (const p of bots) { const b = p.body; if (p.snow > now) { p.ai.fire = null; continue; }
    p.ammo = Math.min(S.packOf(p.good), p.ammo + dt * 1000 / (S.pileAt(rd, b.x, b.z) ? S.PILE : S.FILL)); if (S.gim(rd) === 'rapid') p.ammo = 8;
    const f = p.ai.fire; if (f) { p.ai.fire = null; b.r = f.r; p.ammo--; toss(g, p, { x: b.x, y: b.y + 1, z: b.z, r: f.r, d: f.d, at: now }); }
    for (const k of rd.kings) { if (!k.go && now > k.at && Math.hypot(k.x - b.x, k.z - b.z) < S.KING.r + .75) shoveKing(g, p, { i: k.i, r: Math.atan2((k.x - b.x) * .5 + (Math.random() - .5) * 2, k.z - b.z - (p.team ? -1 : 1) * 1.6) }); if (k.go && k.team !== p.team && b.dashT <= 0 && S.crushed(C, k, now, b)) ouch(g, p, { k: k.i }); }
    if (b.dashT <= 0 && !(p.safe > now)) for (const o of g.sb) if (o.team !== p.team && S.strikes(o, from, now, b)) { ouch(g, p, { i: o.i }); break; } }
  g.sb = g.sb.filter(o => now - o.at < 3500);
}
function settle(g, now, rd, l) {
  const [a, b] = rd.sum, w = a === b ? -1 : a > b ? 0 : 1; rd.live = {}; let top = null;
  for (const p of l) { const d = p.team === undefined ? 0 : S.points(p.hits, p.saves, w < 0 ? .5 : p.team === w ? 1 : 0); p.score += d; rd.live[p.id] = [d, p.score, p.hits, p.saves]; p.snow = 0; p.safe = now + 9e4; if (p.bot) p.body.snow = 0; if (p.hits && (!top || p.hits + p.saves * .5 > top.hits + top.saves * .5)) top = p; }
  rd.side = w; rd.win = l.filter(p => p.team === w).sort((p, q) => q.hits - p.hits).map(p => p.id); rd.mvp = top?.id ?? 0; rd.phase = 'rest'; rd.endAt = now; rd.nextAt = now + 5200; g.sendRd();
}

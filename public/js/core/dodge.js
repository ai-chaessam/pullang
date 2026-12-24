// 마지막 한 마리의 진행: 버티기, 볼풀에서 딸기 던지기, 맞혀서 되살아나기, 결과. game.js 의 GameRoom 이 부른다 (g)
// p.out 볼풀에 떨어진 시각(0 이면 케이크 위), p.upAt 케이크에 오른 시각, p.stay 앞서 버틴 시간의 합, p.hits 맞힌 수, p.backs 되살아난 수, p.good 문제를 맞혔다(큰 딸기)
import { RUN, FLY, PICK, SOLO, LEAP, TWO, Y, cakeOf, tierOf, sets, crater, reach, struck, smash, prey, perch, leap, podium } from './cake.js';
import { F } from './physics.js';
const here = g => [...g.players.values()].filter(p => !p.gone), up = g => here(g).filter(p => !p.out), REST = 4200;

export function go(g, now, rd) {
  rd.phase = 'run'; rd.runAt = now; rd.runEnd = now + RUN; rd.solo = 0; g.mel = []; g.toss = []; g.tossN = 0; const l = here(g); rd.from = rd.left = l.length;
  for (const p of g.players.values()) { p.good = p.side === rd.answer; Object.assign(p, { cush: p.good, out: 0, upAt: now, stay: 0, hits: 0, backs: 0, tossAt: 0, safe: 0 }); if (p.bot) Object.assign(p.body, { good: p.good, cush: p.good ? 1 : 0, steps: [], patch: null, splat: 0, leap: null }); }
  g.sendRd();
}
// 남은 수를 센다. 혼자 남으면 SOLO 만 더 버티면 되고, 그 사이 누가 되살아나면 다시 끝까지 간다
function count(g) {
  const rd = g.rd, now = g.now(), l = up(g), was = `${rd.left},${rd.solo}`; rd.left = l.length;
  if (!l.length) { rd.solo = 0; rd.runEnd = Math.min(rd.runEnd, now + 600); } else if (l.length === 1 && rd.from > 1) { if (!rd.solo) { rd.runEnd = Math.min(rd.runAt + RUN, now + SOLO); } rd.solo = l[0].id; } else { if (rd.solo) rd.runEnd = rd.runAt + RUN; rd.solo = 0; }
  return was !== `${rd.left},${rd.solo}`;
}
const news = rd => ({ left: rd.left, end: rd.runEnd, solo: rd.solo });
export function tick(g, now, rd) {
  if (g.mel.length) { g.send(null, { t: 'melt', l: g.mel }); g.mel = []; }
  for (const o of g.toss) if (!o.done && now >= o.at) { o.done = true; for (const p of up(g)) if (p.bot && !(p.safe > now) && !p.body.leap && struck(o, p.body)) { smash(p.body, o, rd, now); hit(g, p, o); } } g.toss = g.toss.filter(o => now < o.at + 1500);
  for (const p of here(g)) if (p.bot && p.out && now > p.loadAt && now < rd.runEnd - 300) {
    p.loadAt = now + 2700 + Math.random() * 2600 * (1.4 - p.ai.skill); const l = up(g).map(q => ({ id: q.id, x: q.x, y: q.y, z: q.z, vx: q.bot ? q.body.vx : 0, vz: q.bot ? q.body.vz : 0, no: q.safe > now + FLY })), t = prey(l.filter(() => Math.random() < .7), p, { ...rd, toss: g.toss }, now); if (!t) { p.loadAt = now + 500; continue; } const e = 2.6 * (1.25 - p.ai.skill);
    throwAt(g, p, t.id, t.k, t.x + (Math.random() - .5) * e, t.z + (Math.random() - .5) * e);
  }
  if (count(g)) g.send(null, { t: 'left', ...news(rd) }); if (now >= rd.runEnd) settle(g, now, rd);
}
// 딸기를 던진다. 떨어질 자리와 뚫릴 조각을 미리 모두에게 알린다
function throwAt(g, p, to, k, x, z) {
  const rd = g.rd, now = g.now(), R = cakeOf(rd).tiers[k].R, d = Math.hypot(x, z), at = Math.round(now + FLY), s = d > R ? R / d : 1, o = { i: ++g.tossN, by: p.id, to, k, x: Math.round(x * s * 100) / 100, z: Math.round(z * s * 100) / 100, at, big: p.good ? 1 : 0 }; p.tossAt = now;
  const l = crater(rd, k, o.x, o.z, o.big).filter(i => !(rd.fix[i] > now) && sets(rd, i, at)); for (const i of l) rd.melt[i] = at; o.got = []; g.toss.push(o); g.send(null, { t: 'toss', ...o, got: undefined, l, fx: Math.round(p.x * 100) / 100, fz: Math.round(p.z * 100) / 100 });
}
export function toss(g, p, m) {
  const rd = g.rd, now = g.now(), k = m.k; if (rd.phase !== 'run' || !p.out || now - p.tossAt < PICK || now >= rd.runEnd || ![0, 1, 2].includes(k) || !Number.isFinite(m.x) || !Number.isFinite(m.z)) return;
  if (g.toss.filter(o => o.to === m.id && o.at > now).length >= TWO) return g.send(p.cid, { t: 'again' }); throwAt(g, p, m.id | 0, k, m.x / 100, m.z / 100);
}
// 내가 맞았다고 기기가 알려 왔다
export function ouch(g, p, m) { const rd = g.rd, now = g.now(), o = g.toss?.find(o => o.i === m.i); if (rd.phase !== 'run' || !o || p.out || p.safe > now || now < o.at - 400 || o.got.includes(p.id) || Math.hypot(p.x - o.x, p.z - o.z) > reach(o.big) + 3 || Math.abs(p.y - Y[o.k]) > 5) return; hit(g, p, o); }
function hit(g, p, o) {
  const now = g.now(), t = g.players.get(o.by); o.got.push(p.id); p.safe = now + 1800; g.send(null, { t: 'juice', id: p.id, by: o.by, i: o.i }); if (!t || t === p) return; t.hits++; if (t.out && !t.gone) back(g, t, o.k);
}
// 맞힌 친구가 있던 단으로 되살아난다. 발밑에는 황금 젤리가 깔린다
function back(g, p, k) {
  const rd = g.rd, now = g.now(), s = perch(rd, k, now), at = Math.round(now + LEAP + 2600); if (!s) return; for (const i of s.l) rd.fix[i] = at; Object.assign(p, { out: 0, upAt: now, cush: false, safe: Math.round(now + LEAP + 1500) }); p.backs++; p.f &= ~F.SWIM;
  if (p.bot) leap(p.body, s.x, s.z, k); count(g); g.send(null, { t: 'back', id: p.id, x: s.x, z: s.z, k, l: s.l, at, safe: p.safe, ...news(rd) });
}
export function fell(g, p) { const rd = g.rd, now = g.now(); if (p.out || now - p.upAt < LEAP + 400) return;      // 막 뛰어올랐으면 앞서 보낸 옛 소식이다
  p.out = now; p.stay += now - p.upAt; p.loadAt = now + 1500 + Math.random() * 1800; count(g); g.send(null, { t: 'out', id: p.id, ...news(rd) }); }
// 버티는 도중에 온 친구는 볼풀에서 시작한다. 딸기로 맞히면 케이크에 오른다
export function late(g, p, left = 0) { const now = g.now(); if (p.upAt && !p.out && left) p.stay += Math.max(0, left - p.upAt); Object.assign(p, { out: now, upAt: now, stay: p.stay || 0, hits: p.hits || 0, backs: p.backs || 0, tossAt: 0, safe: 0, loadAt: now + 2000 }); }

export function stepOn(g, p, l) {                             // [조각, 사라질 시각, ...]
  const now = g.now(), rd = g.rd, T = cakeOf(rd).tiles; if (p.out || l.length > 40) return;
  for (let i = 0; i + 1 < l.length; i += 2) { const k = l[i], t = T[k]; if (!Number.isInteger(k) || !t || !Number.isFinite(l[i + 1]) || Math.hypot(t.x - p.x, t.z - p.z) > 6) continue; const at = Math.round(Math.max(now - 300, Math.min(now + 1300, l[i + 1]))); if (sets(rd, k, at)) { rd.melt[k] = at; g.mel.push(k, at); } }
}
export function patch(g, p, l) {                              // 문제를 맞힌 말랑이의 발밑에 한 번, 새 젤리를 깐다
  const rd = g.rd, T = cakeOf(rd).tiles; if (rd.phase !== 'run' || !p.cush || p.out || !Array.isArray(l)) return; l = l.filter(k => Number.isInteger(k) && T[k] && Math.hypot(T[k].x - p.x, T[k].z - p.z) < 5).slice(0, 8); if (!l.length) return;
  p.cush = false; const at = Math.round(g.now() + 2400); for (const k of l) rd.fix[k] = at; g.send(null, { t: 'fix', id: p.id, l, at });
}
// 오래 버틸수록 최고 50점, 딸기로 맞힐 때마다 5점(최고 20점), 혼자 남으면 30점 더
function settle(g, now, rd) {
  const ps = here(g), l = ps.filter(p => !p.out), end = Math.max(0, ...ps.map(p => p.out)), win = l.length ? l : ps.filter(p => p.out === end), len = Math.max(1, now - rd.runAt); rd.live = {};
  for (const p of ps) { const t = p.stay + (p.out ? 0 : now - p.upAt), d = Math.min(10, Math.floor(t / len * 10 + .01)) * 5 + Math.min(4, p.hits) * 5 + (rd.from > 1 && win.length === 1 && win[0] === p ? 30 : 0); p.score += d; rd.live[p.id] = [d, p.score, p.out ? Math.round(t / 1000) : -1, p.hits, p.backs]; }
  for (const p of l) { const s = podium(rd, p.x, p.y, p.z), at = now + 9e4; for (const k of s) rd.fix[k] = at; g.send(null, { t: 'fix', id: p.id, l: s, at }); }
  rd.win = win.map(p => p.id); rd.left = l.length; rd.phase = 'rest'; rd.endAt = now; rd.nextAt = now + REST; g.sendRd();
}

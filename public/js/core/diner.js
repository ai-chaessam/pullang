// 말랑 분식집의 진행: 손님 받기, 재료 넣고 익히기, 넘치고 타기, 냥 세기, 점수. game.js 의 GameRoom 이 부른다 (g)
// 집고 놓는 것은 저마다의 기기가 청하고(do) 서버가 정한다. 로봇 친구 것은 서버가 한다.
import * as C from './cook.js';
const here = g => [...g.players.values()].filter(p => !p.gone), on = g => g.rd.map === 'cook' && g.rd.phase === 'run', r2 = v => Math.round(v * 100) / 100;
const fresh = p => { p.hand = 0; p.did = 0; p.good = false; p.dwell = 0; if (p.bot) Object.assign(p.body, { hand: 0, good: false, oil: false }); if (p.ai) Object.assign(p.ai, { goal: -1, look: 0, say: '' }); };
const pick = l => l[Math.floor(Math.random() * l.length)], mix = l => l.map(v => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(a => a[1]);
// 가게(p.home)는 첫 문제에서 나누고 한 판 내내 그대로 간다. 가게 수(g.shops)는 늘기만 한다. 늦게 온 친구는 사람이 적은 가게로 가고, 모자란 자리만 로봇이 채운다
export function fill(g) {
  const hum = here(g).filter(p => !p.bot).length, n = Math.max(1, hum + g.settings.bots); if (!g.qi) for (const p of g.players.values()) p.home = undefined;
  g.shops = Math.max(g.qi ? g.shops || 0 : 0, C.kitsFor(n)); g.per = Math.max(g.qi ? g.per || 0 : 0, C.perOf(n)); return Math.max(0, Math.min(45, g.shops * g.per) - hum);
}
const humAt = (g, k) => here(g).filter(p => !p.bot && p.home === k).length, least = (K, n) => { let k = 0; for (let i = 1; i < K; i++) if (n(i) < n(k)) k = i; return k; };
export function open(g, rd) {
  const l = here(g), K = rd.K = g.shops, crew = rd.crew = Array.from({ length: K }, () => []), size = k => crew[k].length, put = (p, k) => { p.home = k; fresh(p); seat(g, p, k, size(k)); }, hum = l.filter(p => !p.bot), bots = l.filter(p => p.bot), has = p => p.home !== undefined && p.home < K; rd.at0 = {}; g.ck = null;
  for (const p of hum) if (has(p)) put(p, p.home); for (const p of mix(hum.filter(p => !has(p)))) put(p, least(K, size));
  for (const p of bots) if (has(p) && size(p.home) < g.per) put(p, p.home); for (const p of mix(bots.filter(p => !Object.values(crew).some(c => c.includes(p.id))))) put(p, least(K, size));
}
function seat(g, p, k, i) { const rd = g.rd, [x, z] = C.seatSpot(rd, k, i); rd.crew[k].push(p.id); p.kit = k; Object.assign(p, { x, y: 0, z, r: 0, dirty: true }); rd.at0[p.id] = [r2(x), r2(z)]; if (p.bot) Object.assign(p.body, { kit: k, x, y: 0, z, r: 0, vx: 0, vy: 0, vz: 0, ground: true, dashT: 0, swim: false, ev: [] }); }
// 하던 도중에 들어온 친구. 가게마다 사람이 다 찼으면 이번 문제만 돕고, 다음 문제에 새 가게를 연다
export function late(g, p) {
  const rd = g.rd; if (!rd.crew || (p.bot && !p.body)) return; fresh(p); for (const c of rd.crew) if (c.includes(p.id)) c.splice(c.indexOf(p.id), 1); let k = p.home;
  if (!(k < rd.K)) { k = least(rd.K, i => humAt(g, i)); if (humAt(g, k) < g.per) p.home = k; else k = least(rd.K, i => rd.crew[i].length); } seat(g, p, k, rd.crew[k].length); g.sendRd();
}
export const back = (g, p) => { if (g.rd.crew && !g.rd.crew.some(c => c.includes(p.id))) late(g, p); };      // 나갔다 돌아온 친구는 제 가게로

export function go(g, now, rd) {
  const l = here(g); Object.assign(rd, { phase: 'run', runAt: now, runEnd: now + C.RUN, kits: rd.crew.map(() => C.kitchen()), ok: rd.crew.map(() => 0) }); g.ck = new Map(); g.cid = 0; g.due = rd.kits.map(() => [0, 700, 1700].map(t => now + C.OPEN + t)); g.king = rd.kits.map(() => now + 22000 + Math.random() * 5000); if (C.gim(rd) === 'trick') { rd.box = mix([1, 2, 3, 4, 5]); g.trickAt = now + 19000; }
  for (const p of l) { fresh(p); if (p.kit === undefined || p.kit >= rd.K) { late(g, p); } p.good = p.side === rd.answer; if (p.bot) p.body.good = p.good; if (p.good) { rd.ok[p.kit]++; rd.kits[p.kit].c += 2; } }      // 맞힌 친구 한 마리마다 2냥으로 시작한다
  g.sendRd();
}
const tell = (g, k, ...e) => { if (!g.ck.has(k)) g.ck.set(k, []); if (e.length) g.ck.get(k).push(e); };
const give = (g, p, h) => { p.hand = h; if (p.bot) p.body.hand = h; };

export function act(g, p, s) {
  const rd = g.rd, now = g.now(); if (!on(g) || !Number.isInteger(s) || s < 0 || s > 10 || p.gone || now >= rd.runEnd || now < rd.runAt + 300 || now - (p.actAt || 0) < 60) return false; const k = p.kit, kit = rd.kits[k]; if (!kit) return false; const [cx, cz] = C.centerOf(rd.K, k), [a, b] = C.standAt(s, p.x - cx, p.z - cz); if (Math.hypot(p.x - cx - a, p.z - cz - b) > 3.4) return false;
  const h = p.hand || 0, w = C.can(kit, s, h, rd, now); if (!w || w === 'roll') return false; p.actAt = now;
  if (w === 'take' || w === 'swap') { give(g, p, C.boxes(rd)[s - 3]); tell(g, k, 'take', p.id, s, p.hand, p.hand); return true; }
  if (w === 'put') {
    p.did++; give(g, p, 0); tell(g, k, 'put', p.id, s, h, 0);
    if (s === 0) { const t = kit.pan; t[h === 1 ? 'a' : 'b']++; if (t.a >= 2 && t.b >= 1) Object.assign(t, { s: 1, at: now + C.cookT(rd, 'pan') }); }
    if (s === 1) { const t = kit.mat; t[h === 3 ? 'a' : 'b'] = 1; if (t.a && t.b) Object.assign(t, { s: 1, w: 0, r: 0, at: now }); }
    if (s === 2) Object.assign(kit.fry, { s: 1, at: now + C.cookT(rd, 'fry') }); return true;
  }
  if (w === 'dish') {
    const key = ['pan', 'mat', 'fry'][s], t = kit[key]; p.did++; give(g, p, 6 + s); tell(g, k, 'dish', p.id, s, 6 + s, 6 + s); if (--t.n <= 0) kit[key] = C.kitchen()[key]; else if (s !== 1) t.at = Math.min(now + C.holdT(rd, key), t.at + 2500); return true;
  }
  const i = s - 8, q = kit.q[i], fast = now - q.at < (q.till - q.at) * .45; let c = C.PRICE[h] + (fast && !q.v ? 1 : 0) + (C.gim(rd) === 'rush' ? 1 : 0); q.l.splice(q.l.indexOf(h), 1); const done = !q.l.length; if (done && q.v) c += 6; kit.c += c; kit.n++; p.did += 2; give(g, p, 0); if (done) { kit.q[i] = 0; g.due[k][i] = now + (C.gim(rd) === 'rush' ? 650 : 1300) + Math.random() * 500; } else q.till = Math.min(q.till + 3000, now + C.KING);
  tell(g, k, 'serve', p.id, s, h, 0, c, done ? q.v ? 3 : fast ? 2 : 1 : 0, q.k); return true;
}
// 새 손님. 이미 만들어 둔 음식을 찾는 일이 많다
function guest(g, now, rd, k, i) {
  const kit = rd.kits[k], w = { 6: 1.2, 7: 1, 8: 1 }; for (const [n, d] of [['pan', 6], ['mat', 7], ['fry', 8]]) if (kit[n].s === 2) w[d] += kit[n].n * .7; for (const id of rd.crew[k]) { const h = g.players.get(id)?.hand; if (h > 5) w[h] += 1.5; } for (const q of kit.q) if (q) for (const d of q.l) w[d] *= .45;
  const one = () => { let r = Math.random() * (w[6] + w[7] + w[8]); for (const d of [6, 7, 8]) if ((r -= w[d]) < 0) return d; return 8; }, v = now > g.king[k] && now < rd.runEnd - 13000 ? 1 : 0; if (v) g.king[k] = Infinity;
  const who = [0, 1, 2].filter(n => !kit.q.some(q => q && q.k === n)); kit.q[i] = { i: ++g.cid, k: v ? 3 : who[Math.floor(Math.random() * who.length)], l: v ? mix([6, 7, 8]) : [one()], at: now, till: now + (v ? C.KING : C.PATIENCE * (C.gim(rd) === 'rush' ? .8 : 1)), v }; tell(g, k, 'new', 0, 8 + i, v);
}
export function tick(g, now, rd, dt) {
  if (now >= rd.runEnd) return settle(g, now, rd, here(g)); const n = rd.crew.map(() => 0);
  for (const p of g.players.values()) { if (p.gone || p.hand || p.kit >= rd.K || rd.kits[p.kit]?.mat.s !== 1) continue; const [cx, cz] = C.centerOf(rd.K, p.kit), x = p.x - cx, z = p.z - cz; if (x < -C.HX + .9 && Math.abs(z - C.SIDE.z) < C.SIDE.hz + .8) { n[p.kit] += p.good ? 1.6 : 1; p.rolled = (p.rolled || 0) + dt; if (p.rolled > 1.2) { p.rolled = 0; p.did++; } } }
  rd.kits.forEach((kit, k) => {
    kit.q.forEach((q, i) => { if (q && now > q.till) { kit.q[i] = 0; g.due[k][i] = now + 1500; tell(g, k, 'huff', 0, 8 + i, q.k); } else if (!q && now >= g.due[k][i] && now < rd.runEnd - 4500) guest(g, now, rd, k, i); });
    { const t = kit.mat; if (t.s === 1) { t.w = Math.min(C.ROLL, t.w + t.r * dt); if (t.r !== n[k]) { t.r = n[k]; tell(g, k); } t.at = now; if (t.w >= C.ROLL) { Object.assign(t, { s: 2, n: C.PLATES.mat, r: 0 }); tell(g, k, 'done', 0, 1); } } }
    for (const [s, key] of [[0, 'pan'], [2, 'fry']]) { const t = kit[key]; if (t.s === 1 && now >= t.at) { Object.assign(t, { s: 2, n: C.PLATES[key], at: now + C.holdT(rd, key) }); tell(g, k, 'done', 0, s); } else if (t.s === 2 && now >= t.at) { kit[key] = C.kitchen()[key]; if (!s) { const a0 = Math.random() * 6.28; kit.sp = [0, 1, 2, 3].map(j => { const a = a0 + j * 1.57 + (Math.random() - .5) * .7, d = C.PAN + .9 + Math.random() * .8; return [r2(Math.sin(a) * d), r2(Math.cos(a) * d), r2(.85 + Math.random() * .45), now + C.SPILL]; }); } tell(g, k, s ? 'burn' : 'boil', 0, s); } }
    if (kit.sp.length && now > kit.sp[0][3]) kit.sp = [];
  });
  if (g.trickAt && now > g.trickAt && C.gim(rd) === 'trick') { g.trickAt = now + 19000; const old = rd.box.join(); do rd.box = mix([1, 2, 3, 4, 5]); while (rd.box.join() === old); g.send(null, { t: 'trick', box: rd.box }); }
  if (g.ck.size) { g.send(null, { t: 'cook', at: now, l: [...g.ck].map(([k, e]) => [k, rd.kits[k], e]) }); g.ck.clear(); }
}
// 로봇이 한 걸음 움직인 뒤에 부른다
export function botHit(g, p, now, inp) {
  const rd = g.rd, b = p.body, kit = rd.kits[p.kit]; if (!kit) return; const [cx, cz] = C.centerOf(rd.K, p.kit), s = C.touching(b.x - cx, b.z - cz, inp.x, inp.z), w = s >= 0 && s === p.ai.goal && C.can(kit, s, p.hand || 0, rd, now); if (!w || w === 'roll') { p.dwell = 0; return; } p.x = b.x; p.z = b.z; if (!p.dwell) p.dwell = now; if (now - p.dwell > C.HAND + (1 - p.ai.skill) * 500) { p.dwell = 0; act(g, p, s); }
}
function settle(g, now, rd, l) {
  const C1 = rd.kits.map(k => k.c); rd.rank = C1.map(c => 1 + C1.filter(v => v > c).length); rd.live = {}; let best = null;
  for (const p of l) { if (!(p.kit < rd.K)) continue; const c = C1[p.kit], d = C.points(c, rd.rank[p.kit], p.did, rd.K); p.score += d; rd.live[p.id] = [d, p.score, p.did, c, rd.rank[p.kit]]; if (!best || p.did > best.did) best = p; p.hand = 0; if (p.bot) p.body.hand = 0; }
  rd.win = l.filter(p => rd.rank[p.kit] === 1).map(p => p.id); rd.mvp = best?.id ?? 0; rd.phase = 'rest'; rd.endAt = now; rd.nextAt = now + 6200; g.sendRd();
}

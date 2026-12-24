import test from 'node:test'; import assert from 'node:assert/strict';
import { CAKES, CAKE_GIMMICKS, Y, RUN, READY, cakeOf, sizeFor, pieceAt, tierOf, goneAt, whole, delay, berry, DROPS, GROW, LAST, FLY, PICK, SOLO, TWO, sets, grown, crater, struck, smash, prey, perch, ring, leap, reach } from '../public/js/core/cake.js';
import { GameRoom, cleanSettings, gimmickOf } from '../public/js/core/game.js';
import { newBody, step } from '../public/js/core/physics.js';
const mk = s => { let now = 1e6; const out = [], g = new GameRoom({ send: (c, m) => out.push([c, m]), now: () => now, settings: { map: 'last', ...s } }); return { g, out, now: () => now, run(ms) { for (let i = 0; i < ms; i += 100) { now += 100; g.tick(); } } }; };
const until = (r, ph) => { let n = 0; while (r.g.rd.phase !== ph) { r.run(100); assert.ok(++n < 9000, ph + ' 단계가 오지 않음'); } };
const RD = o => ({ map: 'last', n: 2, total: 10, n2: 4, size: 2, gimmick: 'none', seed: 5, phase: 'run', runAt: 0, runEnd: RUN, melt: {}, fix: {}, ...o });
const spot = (rd, k = 0) => cakeOf(rd).tiles.find(t => t.k === k && t.d > 3);
const go = (rd, from, sec, inp, o = {}) => { const t = spot(rd), b = Object.assign(newBody(t.x, t.z), { y: Y[0] }, o); for (let i = 0; i < sec * 60; i++) { step(b, inp(b, i), rd, from + i * 1000 / 60, 1 / 60); if (b.swim) break; } return b; };
const still = () => ({ x: 0, z: 0 });

test('케이크는 세 단이고 아래로 갈수록 넓으며, 사람이 많으면 커진다', () => {
  for (const c of CAKES) { const n = c.tiers.map(t => t.to - t.from); assert.ok(n[0] >= 15 && n[0] < n[1] && n[1] < n[2], n + ''); c.tiles.forEach((t, i) => assert.equal(pieceAt({ size: CAKES.indexOf(c) }, t.k, t.x, t.z), i)); }
  assert.deepEqual([1, 4, 5, 11, 12, 45].map(sizeFor), [0, 0, 1, 1, 2, 2]); assert.deepEqual(Y.map(tierOf), [0, 1, 2]); assert.equal(tierOf(-6), 3);
});
test('밟은 조각은 녹고, 맞힌 말랑이의 발밑은 더 천천히 녹는다', () => {
  const rd = RD(), b = go(rd, READY + 100, .3, still), [i, at] = b.steps; assert.equal(at, rd.melt[i]); assert.ok(whole(i, rd, at - 1) && !whole(i, rd, at)); assert.ok(delay(true, 0) > delay(false, 0) * 1.8);
  const calm = RD({ phase: 'think' }); go(calm, 5000, 3, still); assert.deepEqual(calm.melt, {}, '버티기 전에는 녹지 않는다');
});
test('가만히 서 있으면 세 단을 차례로 지나 볼풀에 빠지고, 그 문제 동안은 못 돌아온다', () => {
  const rd = RD(), b = go(rd, READY + 100, 10, still); assert.ok(b.swim); assert.ok(Object.keys(rd.melt).length >= 3); for (let i = 0; i < 240; i++) step(b, still(), rd, 12000 + i * 16, 1 / 60); assert.ok(b.swim);
  step(b, still(), { ...rd, phase: 'intro' }, 30000, 1 / 60); assert.ok(!b.swim && b.y > Y[0], '다음 문제에는 맨 위로 온다');
});
test('맞힌 말랑이는 떨어질 때 한 번만 새 젤리가 받쳐 준다', () => {
  const rd = RD(), evs = []; let n = 0; const b = go(rd, READY + 100, 12, b => { for (const e of b.ev.splice(0)) if (e === 'cush') n++; return still(); }, { good: true, cush: 1 }); assert.equal(n, 1); assert.ok(b.patch.l.length >= 3 && b.patch.l.length <= 8); assert.ok(b.swim); assert.equal(evs.length, 0);
});
test('버티기 전에는 아무리 달려도 떨어지지 않는다', () => { for (const phase of ['lobby', 'intro', 'think', 'reveal']) for (const [x, z] of [[1, 0], [-1, .4], [0, 1], [.3, -1]]) { const b = go(RD({ phase }), 0, 5, (b, i) => ({ x, z, jump: i % 50 === 0, dash: i % 70 === 0 })); assert.ok(!b.swim && b.y > Y[0] - .1, phase); } });
test('장애물마다 사라지는 자리가 정해져 있고, 끝난 뒤에는 더 녹지 않는다', () => {
  for (const gimmick of Object.keys(CAKE_GIMMICKS)) { const rd = RD({ gimmick }), T = cakeOf(rd).tiles, l = T.map((_, i) => goneAt(i, rd)); assert.deepEqual(l, T.map((_, i) => goneAt(i, RD({ gimmick })))); const n = l.filter(Number.isFinite).length / T.length; if (gimmick === 'hole') assert.ok(n > .1 && n < .3); else if (gimmick === 'berry') assert.ok(n > .25); else assert.equal(n, gimmick === 'eat' ? 1 : 0);
    const end = { ...rd, phase: 'rest', endAt: 6000 }; T.forEach((_, i) => assert.equal(whole(i, end, 1e7), l[i] > 6000)); assert.ok(gimmickOf(rd).tip); }
  for (let i = 0; i < DROPS; i++) assert.ok(berry(RD({ gimmick: 'berry' }), i).land < RUN);
});
test('녹은 조각은 다시 자라지만, 뒤로 가면 더 자라지 않는다', () => {
  const rd = RD(), i = pieceAt(rd, 0, spot(rd).x, spot(rd).z); rd.melt[i] = 3000; assert.ok(whole(i, rd, 2999) && !whole(i, rd, 3000) && !whole(i, rd, 3000 + GROW - 1) && whole(i, rd, 3000 + GROW)); assert.ok(!sets(rd, i, 4000) && sets(rd, i, 2500) && sets(rd, i, 3000 + GROW + 10));
  rd.melt[i] = LAST - GROW + 1; assert.ok(!whole(i, rd, 29000) && !sets(rd, i, 29000), '마지막에는 안 자란다'); rd.melt[i] = LAST - GROW; assert.ok(grown(rd.melt[i], rd, LAST) && whole(i, rd, LAST));
});
test('볼풀에서는 케이크 둘레를 헤엄치고, 케이크 밑으로는 못 들어간다', () => {
  for (const size of [0, 1, 2]) { const rd = RD({ size }), [r0, r1] = ring(rd), b = Object.assign(newBody(1, 1), { y: -6.4, swim: true }), p = Object.assign(newBody(1, 1), { y: -6.4, swim: true }); for (let i = 0; i < 180; i++) { step(b, { x: 1, z: 0 }, rd, 9000 + i * 16, 1 / 60); step(p, { x: -Math.sign(p.x), z: -p.z }, rd, 9000 + i * 16, 1 / 60); } assert.ok(b.swim && Math.abs(Math.hypot(b.x, b.z) - r1) < .2 && b.y < -6); assert.ok(Math.hypot(p.x, p.z) > r0 - .3); }
});
test('딸기는 가까운 친구를 겨누고, 맞으면 발밑이 뚫려 떨어진다', () => {
  const rd = RD({ toss: [] }), t = spot(rd), me = { x: t.x * 3, z: t.z * 3 }, A = { id: 1, x: t.x, y: Y[0], z: t.z, vx: 0, vz: 0 }, B = { ...A, id: 2, x: -t.x, z: -t.z }; let q = prey([B, A], me, rd, 5000); assert.equal(q.id, 1); assert.equal(q.k, 0); assert.ok(prey([{ ...A, no: true }, B], me, rd, 5000).id === 2); assert.equal(prey([{ ...A, y: -6.5 }], me, rd, 5000), null);
  for (let i = 0; i < TWO; i++) rd.toss.push({ to: 1, at: 5500 }); assert.equal(prey([A, B], me, rd, 5000).id, 2, '한 친구에게 몰리지 않는다'); const f = prey([{ ...B, vx: 90 }], me, rd, 5000); assert.ok(Math.hypot(f.x, f.z) <= cakeOf(rd).tiers[0].R + .01, '케이크 밖은 안 겨눈다');
  const hole = big => cakeOf(rd).tiles.reduce((n, q) => q.k ? n : n + crater(rd, 0, q.x + .5, q.z + .3, big).length, 0); assert.ok(hole(1) > hole(0) * 1.2 && crater(rd, 0, t.x, t.z, 0).length); assert.ok(reach(1) > reach(0)); const b = Object.assign(newBody(t.x, t.z), { y: Y[0], steps: [] }), o = { x: t.x, z: t.z, k: 0, big: 0 }; assert.ok(struck(o, b) && !struck({ ...o, k: 1 }, b)); smash(b, o, rd, 5000); for (let i = 0; i < 60; i++) step(b, still(), rd, 5000 + i * 1000 / 60, 1 / 60); assert.ok(b.y < Y[0] - 1, '한 단 떨어진다'); assert.ok(!b.swim);
  const s = perch(rd, 1, 9000); assert.ok(s.l.length >= 4 && pieceAt(rd, 1, s.x, s.z) >= 0); const w = Object.assign(newBody(me.x, me.z), { y: -6.5, swim: true }); leap(w, s.x, s.z, 1); for (const i of s.l) rd.fix[i] = 13000; for (let i = 0; i < 80; i++) step(w, still(), rd, 9000 + i * 1000 / 60, 1 / 60); assert.ok(!w.swim && !w.leap && Math.abs(w.y - Y[1]) < .2, '케이크 위에 선다 ' + w.y);
});
test('한 문제의 흐름: 답 고르기, 정답, 버티기, 결과. 딸기로 되살아나기와 점수', () => {
  const r = mk({ count: 5, first: false }), { g } = r; assert.equal(g.settings.first, true); for (const c of ['a', 'b', 'c']) { g.attach(c); g.onMsg(c, { t: 'join', play: true, host: c === 'a', token: c }); } g.onMsg('a', { t: 'start' }); until(r, 'think');
  const a = g.qs[0].a, n = g.qs[0].c.length, [A, B, C] = [...g.players.values()]; g.onMsg('a', { t: 'ans', i: a }); g.onMsg('b', { t: 'ans', i: (a + 1) % n }); g.onMsg('c', { t: 'ans', i: a }); until(r, 'reveal'); assert.deepEqual([A.score, B.score, C.score], [150, 0, 150]); assert.equal(g.pubRd().answer, a); assert.equal(g.hist[0].ok, 2);
  until(r, 'run'); assert.equal(g.rd.size, 0); const T = cakeOf(g.rd).tiles, i = T.findIndex(t => t.d > 2.5), t = T[i], at = (c, y, o = {}, f = 0) => g.onMsg(c, { t: 'm', p: [t.x * 100, y * 100, t.z * 100, 0, f], ...o }), sent = k => r.out.filter(x => x[1].t === k).map(x => x[1]);
  r.out.length = 0; at('a', Y[0], { s: [i, r.now() + 900, 9999, 5, 1.5, 3] }); r.run(100); assert.deepEqual(sent('melt').map(x => x.l), [[i, r.now() - 100 + 900]]);
  const far = T.findIndex(q => Math.hypot(q.x - t.x, q.z - t.z) > 6.5); at('a', Y[0], { s: [far, r.now()] }); assert.equal(g.rd.melt[far], undefined, '먼 조각은 못 녹인다');
  g.onMsg('b', { t: 'fix', l: [i] }); assert.equal(g.rd.fix[i], undefined, '틀리면 새 젤리가 없다'); at('a', Y[0]); g.onMsg('a', { t: 'fix', l: [i] }); assert.ok(g.rd.fix[i]); const old = g.rd.fix[i]; r.run(500); g.onMsg('a', { t: 'fix', l: [i] }); assert.equal(g.rd.fix[i], old, '한 번만 깔린다');
  // 볼풀에 빠진 b 가 케이크 위의 c 에게 딸기를 던진다
  const u = T.find((q, j) => q.k === 0 && j !== i && Math.hypot(q.x - t.x, q.z - t.z) < 1.8), shot = { t: 'toss', id: C.id, k: 0, x: u.x * 100, z: u.z * 100 }; g.onMsg('b', shot); assert.equal(sent('toss').length, 0, '케이크 위에서는 못 던진다'); r.run(2500); at('b', -6.6, {}, 32); assert.ok(B.out && B.stay > 3000); assert.equal(g.rd.left, 2); at('c', Y[0]); g.onMsg('b', shot); g.onMsg('b', shot); assert.equal(sent('toss').length, 1, '잇달아는 못 던진다'); const o = sent('toss')[0]; assert.equal(o.at, r.now() + FLY); assert.ok(o.l.length); assert.equal(g.rd.melt[o.l[0]], o.at);
  g.onMsg('c', { t: 'ouch', i: o.i }); assert.equal(sent('juice').length, 0, '떨어지기 전에는 안 맞는다'); r.run(FLY + 100); g.onMsg('c', { t: 'ouch', i: o.i }); g.onMsg('c', { t: 'ouch', i: o.i }); assert.equal(sent('juice').length, 1); const k = sent('back')[0]; assert.equal(k.id, B.id); assert.equal(k.k, 0); assert.ok(!B.out && B.hits === 1 && B.backs === 1); assert.equal(g.rd.left, 3); assert.ok(k.l.every(q => g.rd.fix[q] === k.at));
  at('b', -6.6, {}, 32); assert.ok(!B.out, '올라가는 동안 온 옛 소식으로는 다시 안 떨어진다');
  // 도중에 들어온 친구는 볼풀에서 시작해 맞히면 올라간다
  g.attach('d'); g.onMsg('d', { t: 'join', play: true, token: 'd' }); const D = [...g.players.values()][3]; assert.ok(D.out); at('d', -6.6, {}, 32); g.onMsg('d', { ...shot, id: A.id }); r.run(FLY); at('a', Y[0]); g.onMsg('a', { t: 'ouch', i: sent('toss')[1].i }); assert.ok(!D.out && D.backs === 1); g.onMsg('d', { ...shot, id: D.id }); assert.equal(sent('toss').length, 2);
  // 혼자 남으면 5초만 더 버틴다. 그 사이 누가 되살아나면 다시 끝까지 간다
  r.run(3000); for (const c of 'bcd') at(c, -6.6, {}, 32); assert.equal(g.rd.left, 1); assert.equal(g.rd.solo, A.id); assert.equal(g.rd.runEnd, r.now() + SOLO); g.onMsg('c', { ...shot, id: A.id }); r.run(FLY); at('a', Y[0]); g.onMsg('a', { t: 'ouch', i: sent('toss')[2].i }); assert.equal(g.rd.left, 2); assert.equal(g.rd.solo, 0); assert.equal(g.rd.runEnd, g.rd.runAt + RUN);
  r.run(3000); at('c', -6.6, {}, 32); r.run(SOLO + 200); assert.equal(g.rd.phase, 'rest', '혼자 남으면 일찍 끝난다'); assert.deepEqual(g.rd.win, [A.id]); assert.equal(A.score, 150 + 50 + 30); assert.ok(B.score >= 20 && B.score < 50 && g.rd.live[B.id][3] === 1); assert.ok(D.score >= 5 && D.score < B.score); until(r, 'think'); assert.ok([...g.players.values()].every(p => !p.out)); assert.deepEqual(g.rd.melt, {});
});
test('로봇들이 모든 장애물에서 끝까지 놀고, 너무 쉽거나 어렵지 않다', () => {
  const r = mk({ bots: 20, count: 20, time: 12 }), { g } = r; g.attach('h'); g.onMsg('h', { t: 'join', host: true }); g.onMsg('h', { t: 'start' }); let n = 0, left = [], len = [], backs = 0;
  while (g.rd.phase !== 'end') { const p0 = g.rd.phase; r.run(100); assert.ok(++n < 16000); for (const p of g.players.values()) assert.ok(Number.isFinite(p.x + p.y + p.z)); if (g.rd.phase === 'run') for (const p of g.players.values()) assert.ok(!p.out === !p.body.swim || p.body.leap || r.now() - p.upAt < 1300, '볼풀에 있는지 서버와 몸이 다르다'); if (g.rd.phase === 'rest' && g.rd.left) for (const id of g.rd.win) assert.ok(!g.players.get(id).body.swim, '이긴 말랑이가 물에 빠졌다'); if (g.rd.phase === 'rest' && p0 === 'run') { left.push(g.rd.left); len.push(r.now() - g.rd.runAt); assert.ok(g.rd.win.length); for (const x of Object.values(g.rd.live)) { backs += x[4]; assert.ok(x[0] >= 0 && x[0] <= 100); } } }
  assert.equal(left.length, 20); const avg = l => l.reduce((a, b) => a + b, 0) / l.length; assert.ok(avg(left) < 7, '남은 수 ' + left); assert.ok(avg(len) > 20000 && Math.max(...len) <= RUN + 100, '버틴 시간 ' + len); assert.ok(backs > 60, '되살아난 수 ' + backs); assert.equal(g.end.rank.length, 20);
});
test('맵 설정: 답은 늘 먼저 고르고, 탈락 방식은 없다', () => { const s = cleanSettings({ map: 'last', mode: 'survive', first: false }); assert.equal(s.mode, 'score'); assert.equal(s.first, true); });

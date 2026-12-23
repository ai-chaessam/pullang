import test from 'node:test'; import assert from 'node:assert/strict';
import { CAKES, CAKE_GIMMICKS, Y, RUN, READY, cakeOf, sizeFor, pieceAt, tierOf, goneAt, whole, delay, berry, DROPS } from '../public/js/core/cake.js';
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
test('한 문제의 흐름: 답 고르기, 정답, 버티기, 결과. 점수와 되살아나기', () => {
  const r = mk({ count: 5, first: false }), { g } = r; assert.equal(g.settings.first, true); for (const c of ['a', 'b', 'c']) { g.attach(c); g.onMsg(c, { t: 'join', play: true, host: c === 'a', token: c }); } g.onMsg('a', { t: 'start' }); until(r, 'think');
  const a = g.qs[0].a, n = g.qs[0].c.length, [A, B, C] = [...g.players.values()]; g.onMsg('a', { t: 'ans', i: a }); g.onMsg('b', { t: 'ans', i: (a + 1) % n }); g.onMsg('c', { t: 'ans', i: a }); until(r, 'reveal'); assert.deepEqual([A.score, B.score, C.score], [150, 0, 150]); assert.equal(g.pubRd().answer, a); assert.equal(g.hist[0].ok, 2);
  until(r, 'run'); assert.equal(g.rd.size, 0); const T = cakeOf(g.rd).tiles, i = T.findIndex(t => t.d > 2.5), t = T[i], at = (c, y, o = {}, f = 0) => g.onMsg(c, { t: 'm', p: [t.x * 100, y * 100, t.z * 100, 0, f], ...o });
  r.out.length = 0; at('a', Y[0], { s: [i, r.now() + 900, 9999, 5, 1.5, 3] }); r.run(100); assert.deepEqual(r.out.filter(x => x[1].t === 'melt').map(x => x[1].l), [[i, r.now() - 100 + 900]]);
  const far = T.findIndex(q => Math.hypot(q.x - t.x, q.z - t.z) > 6.5); at('a', Y[0], { s: [far, r.now()] }); assert.equal(g.rd.melt[far], undefined, '먼 조각은 못 녹인다');
  g.onMsg('b', { t: 'fix', l: [i] }); assert.equal(g.rd.fix[i], undefined, '틀리면 새 젤리가 없다'); at('a', Y[0]); g.onMsg('a', { t: 'fix', l: [i] }); assert.ok(g.rd.fix[i]); const old = g.rd.fix[i]; r.run(500); g.onMsg('a', { t: 'fix', l: [i] }); assert.equal(g.rd.fix[i], old, '한 번만 깔린다');
  // 도중에 들어온 사람은 다음 문제부터
  g.attach('d'); g.onMsg('d', { t: 'join', play: true, token: 'd' }); const D = [...g.players.values()][3]; assert.equal(D.out, 1);
  r.run(3000); at('b', -6.6, {}, 32); assert.equal(g.rd.left, 2); r.run(4000); at('c', -6.6, {}, 32); assert.equal(g.rd.left, 1); r.run(800); assert.equal(g.rd.phase, 'rest', '혼자 남으면 일찍 끝난다');
  assert.deepEqual(g.rd.win, [A.id]); assert.deepEqual([A.score, B.score, C.score, D.score], [230, 10, 175, 0]); until(r, 'think'); assert.ok([...g.players.values()].every(p => !p.out)); assert.deepEqual(g.rd.melt, {});
});
test('로봇들이 모든 장애물에서 끝까지 놀고, 너무 쉽거나 어렵지 않다', () => {
  const r = mk({ bots: 20, count: 20, time: 12 }), { g } = r; g.attach('h'); g.onMsg('h', { t: 'join', host: true }); g.onMsg('h', { t: 'start' }); let n = 0, left = [], len = [];
  while (g.rd.phase !== 'end') { const p0 = g.rd.phase; r.run(100); assert.ok(++n < 12000); for (const p of g.players.values()) assert.ok(Number.isFinite(p.x + p.y + p.z)); if (g.rd.phase === 'rest' && g.rd.left) for (const id of g.rd.win) assert.ok(!g.players.get(id).body.swim, '이긴 말랑이가 물에 빠졌다'); if (g.rd.phase === 'rest' && p0 === 'run') { left.push(g.rd.left); len.push(r.now() - g.rd.runAt); assert.ok(g.rd.win.length); } }
  assert.equal(left.length, 20); const avg = l => l.reduce((a, b) => a + b, 0) / l.length; assert.ok(avg(left) < 9, '남은 수 ' + left); assert.ok(avg(len) > 9000, '버틴 시간 ' + len); assert.equal(g.end.rank.length, 20);
});
test('맵 설정: 답은 늘 먼저 고르고, 탈락 방식은 없다', () => { const s = cleanSettings({ map: 'last', mode: 'survive', first: false }); assert.equal(s.mode, 'score'); assert.equal(s.first, true); });

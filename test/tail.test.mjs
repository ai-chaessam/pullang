import test from 'node:test'; import assert from 'node:assert/strict';
import { YARDS, YARD_GIMMICKS, RUN, READY, GOLD, SAFE, sizeFor, floorAt, pluck, worth, drag, nearest, flyAt, flyCount, inTunnel, startSpot } from '../public/js/core/yard.js';
import { GameRoom, cleanSettings, gimmickOf } from '../public/js/core/game.js';
import { newBody, step } from '../public/js/core/physics.js';
const mk = s => { let now = 1e6; const out = [], g = new GameRoom({ send: (c, m) => out.push([c, m]), now: () => now, settings: { map: 'tail', ...s } }); return { g, out, now: () => now, run(ms) { for (let i = 0; i < ms; i += 100) { now += 100; g.tick(); } } }; };
const until = (r, ph) => { let n = 0; while (r.g.rd.phase !== ph) { r.run(100); assert.ok(++n < 9000, ph + ' 단계가 오지 않음'); } };
const RD = o => ({ map: 'tail', n: 2, total: 10, n2: 4, size: 2, gimmick: 'none', seed: 5, phase: 'run', runAt: 0, runEnd: RUN, got: [], ...o });

test('놀이터는 사람이 많을수록 넓고, 물건들이 겹치거나 울타리 밖으로 나가지 않는다', () => {
  assert.deepEqual([1, 5, 6, 12, 13, 45].map(sizeFor), [0, 0, 1, 1, 2, 2]); assert.ok(YARDS[0].R < YARDS[1].R && YARDS[1].R < YARDS[2].R);
  for (const C of YARDS) { const l = [{ x: 0, z: 0, r: C.W, n: '뺑뺑이' }, ...C.hills.map(h => ({ ...h, r: h.r * .8, n: '언덕' })), ...C.tunnels.map(t => ({ ...t, r: 2.7, n: '터널' })), ...C.pads.map(p => ({ ...p, n: '젤리' }))];
    l.forEach((a, i) => { assert.ok(Math.hypot(a.x, a.z) + a.r < C.R + .6, a.n + ' 밖'); l.slice(i + 1).forEach(b => assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > (a.r + b.r) * .92, `${C.R}: ${a.n}와 ${b.n} 겹침`)); }); }
});
test('아무리 뛰어다녀도 울타리 밖이나 땅속으로 가지 않는다', () => {
  for (const size of [0, 1, 2]) for (const gimmick of Object.keys(YARD_GIMMICKS)) { const rd = RD({ size, gimmick }), [x, z] = startSpot(rd), b = newBody(x, z); let q = 7 + size; const r = () => (q = (q * 16807) % 2147483647) / 2147483647; let ix = 1, iz = 0;
    for (let i = 0; i < 60 * 25; i++) { if (i % 40 === 0) { const a = r() * 6.28; ix = Math.cos(a); iz = Math.sin(a); } step(b, { x: ix, z: iz, jump: r() < .03, dash: r() < .02 }, rd, 1000 + i * 1000 / 60, 1 / 60); assert.ok(!b.swim && Number.isFinite(b.x + b.y + b.z)); assert.ok(Math.hypot(b.x, b.z) <= YARDS[size].R && b.y >= -.01 && b.y < 10, `${gimmick} ${b.x} ${b.y} ${b.z}`); } }
});
test('터널은 옆으로 못 뚫고, 속으로 지나가며, 통통 젤리로 뛰면 위에도 올라간다', () => {
  const rd = RD(), t = YARDS[2].tunnels[0], go = (b, x, z, sec) => { let in_ = 0; for (let i = 0; i < sec * 60; i++) { step(b, { x, z }, rd, 1000 + i * 17, 1 / 60); if (inTunnel(rd, b.x, b.z, b.y) === 0) in_++; } return in_; };
  const side = newBody(t.x - t.s * 4 * -1, t.z + t.c * 4), v = b => -(b.x - t.x) * t.s + (b.z - t.z) * t.c; side.x = t.x - t.s * 4; go(side, t.s, -t.c, 1.2); assert.ok(v(side) > 2.4, '벽에 막힌다');
  const end = newBody(t.x - t.c * 3.6, t.z - t.s * 3.6); assert.ok(go(end, t.c, t.s, 1.6) > 20, '속으로 지난다'); assert.ok((end.x - t.x) * t.c + (end.z - t.z) * t.s > 2.6);
  assert.ok(floorAt(rd, t.x, t.z, 3) > 2 && floorAt(rd, t.x, t.z, 0) < .5); const p = YARDS[2].pads[0], b = newBody(p.x, p.z); let top = 0; for (let i = 0; i < 60; i++) { step(b, { x: 0, z: 0 }, rd, 1000 + i * 17, 1 / 60); top = Math.max(top, b.y); } assert.ok(top > 3);
});
test('꼬리는 끌려오고, 가까운 꼬리만 뽑히며, 막 뽑힌 말랑이는 봐준다', () => {
  const rd = RD(), b = { x: 0, y: 0, z: 9, r: Math.PI / 2 }, ch = []; for (let i = 0; i < 120; i++) { b.x += .05; drag(ch, 5, rd, b, 1 / 60); } assert.equal(ch.length, 5); assert.ok(ch.every((p, i) => p.x < b.x - .4 - i * .5 && p.y > .3)); drag(ch, 2, rd, b, 1 / 60); assert.equal(ch.length, 2);
  const o = { id: 2, chain: ch, safe: 0 }; assert.equal(nearest([o], 1, ch[1].x, 0, ch[1].z + 1, 5)?.id, 2); assert.equal(nearest([o], 2, ch[1].x, 0, ch[1].z, 5), null); assert.equal(nearest([{ ...o, safe: 9 }], 1, ch[1].x, 0, ch[1].z, 5), null); assert.equal(nearest([o], 1, ch[1].x, 5, ch[1].z, 5), null, '하늘에서는 못 뽑는다'); assert.equal(nearest([o], 1, b.x + 2.5, 0, b.z, 5), null, '앞에서는 못 뽑는다');
  assert.deepEqual([1, 2, 3, 5, 6, 20].map(pluck), [1, 1, 2, 3, 3, 3]); assert.equal(worth([1, GOLD, 4]), 5);
});
test('한 문제의 흐름: 꼬리 나눠 받기, 뽑기, 점수', () => {
  const r = mk({ count: 5, first: false }), { g } = r; assert.equal(g.settings.first, true); for (const c of ['a', 'b', 'c']) { g.attach(c); g.onMsg(c, { t: 'join', play: true, host: c === 'a', token: c, hue: 'abc'.indexOf(c) + 1 }); } g.onMsg('a', { t: 'start' }); until(r, 'think'); assert.equal(g.pubRd().tails, undefined);
  const q = g.qs[0], [A, B, C] = [...g.players.values()]; g.onMsg('a', { t: 'ans', i: q.a }); g.onMsg('b', { t: 'ans', i: (q.a + 1) % q.c.length }); until(r, 'run'); assert.equal(g.rd.size, 0); assert.deepEqual([A.tails, B.tails, C.tails], [[1, 1], [2], [3]]); assert.deepEqual(g.pubRd().tails[A.id], [1, 1]); assert.equal(A.score, 150);
  const at = (c, x, z) => g.onMsg(c, { t: 'm', p: [x * 100, 0, z * 100, 0, 0] }), sent = t => r.out.filter(x => x[1].t === t).map(x => x[1]);
  at('a', 3, 3); at('b', 4, 3); at('c', -6, -3); g.onMsg('b', { t: 'pull', id: A.id }); assert.equal(A.tails.length, 2, '준비 시간에는 못 뽑는다'); r.run(READY + 100);
  g.onMsg('b', { t: 'pull', id: A.id }); assert.deepEqual([A.tails, B.tails], [[1], [2, 1]]); assert.equal(sent('pull')[0].n, 1); g.onMsg('c', { t: 'pull', id: B.id }); assert.equal(B.tails.length, 2, '멀면 못 뽑는다'); at('c', 4, 4); g.onMsg('c', { t: 'pull', id: A.id }); assert.equal(A.tails.length, 1, '막 뽑힌 말랑이는 봐준다');
  g.onMsg('b', { t: 'pull', id: B.id }); g.onMsg('b', { t: 'pull', id: 999 }); g.onMsg('b', { t: 'fly', i: 99 }); g.onMsg('b', { t: 'fly', i: 'x' }); assert.equal(B.tails.length, 2); r.run(SAFE); g.onMsg('c', { t: 'pull', id: A.id }); assert.deepEqual([A.tails, C.tails], [[], [3, 1]]);
  const f = flyAt(g.rd, 0, r.now()); at('a', f.x, f.z); g.onMsg('a', { t: 'fly', i: 0 }); g.onMsg('a', { t: 'fly', i: 0 }); assert.equal(A.tails.length, 1, '반딧불이는 한 번만'); assert.deepEqual(g.rd.got, [0]);
  g.attach('d'); g.onMsg('d', { t: 'join', play: true, token: 'd', hue: 7 }); const D = [...g.players.values()][3]; assert.deepEqual(D.tails, [7], '도중에 와도 바로 낀다'); const w = r.out.filter(x => x[0] === 'd' && x[1].t === 'welcome')[0][1]; assert.deepEqual(w.rd.tails[C.id], [3, 1]);
  until(r, 'rest'); assert.deepEqual(g.rd.win, [B.id, C.id]); assert.deepEqual([A, B, C, D].map(p => p.score), [160, 20, 20, 10]); assert.deepEqual(g.rd.live[B.id], [20, 20, 2]); until(r, 'think'); assert.ok([...g.players.values()].every(p => !p.tails.length));
});
test('황금 꼬리는 점수가 가장 낮은 말랑이에게 가고, 꼬리 점수는 100점까지다', () => {
  const r = mk({ count: 5, bots: 6 }), { g } = r; g.attach('h'); g.onMsg('h', { t: 'join', host: true }); g.onMsg('h', { t: 'start' }); g.gims = g.gims.map(() => 'gold'); g.rd.gimmick = 'gold'; until(r, 'reveal'); const l = [...g.players.values()]; l.forEach((p, i) => p.score = 500 + i); l[4].score = 3; until(r, 'run'); assert.deepEqual(l.map(p => p.tails.includes(GOLD)), l.map((_, i) => i === 4));
  l[0].tails = Array(30).fill(1); g.tally(r.now(), g.rd); assert.equal(g.rd.live[l[0].id][0], 100);
});
test('로봇들이 모든 규칙에서 끝까지 놀고, 꼬리가 알맞게 오간다', () => {
  const r = mk({ bots: 20, count: 10, time: 12 }), { g } = r; g.attach('h'); g.onMsg('h', { t: 'join', host: true }); g.onMsg('h', { t: 'start' }); let n = 0; const top = [], pulls = [], seen = new Set();
  while (g.rd.phase !== 'end') { const p0 = g.rd.phase; r.run(100); assert.ok(++n < 9000); const k = r.out.filter(x => x[1].t === 'pull').length; if (p0 === 'run' && g.rd.phase === 'rest') { seen.add(g.rd.gimmick); pulls.push(k); top.push(g.rd.top); assert.ok(g.rd.win.length); let all = 0; for (const p of g.players.values()) { all += p.tails.length; assert.ok(Math.hypot(p.x, p.z) < 15); } assert.ok(all >= 20, '꼬리는 사라지지 않는다'); } if (p0 !== g.rd.phase) r.out.length = 0; }
  const avg = l => l.reduce((a, b) => a + b, 0) / l.length; assert.equal(seen.size, 6); assert.ok(avg(pulls) > 12 && avg(pulls) < 90, '뽑기 ' + pulls); assert.ok(avg(top) >= 4, '꼬리왕 ' + top);
});
test('맵 설정과 안내 문구', () => { const s = cleanSettings({ map: 'tail', mode: 'survive', first: false }); assert.equal(s.mode, 'score'); assert.equal(s.first, true); for (const gimmick in YARD_GIMMICKS) assert.ok(gimmickOf({ map: 'tail', gimmick }).tip); assert.ok(flyCount(RD({ gimmick: 'fly' })) > flyCount(RD())); });

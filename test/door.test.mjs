import test from 'node:test'; import assert from 'node:assert/strict';
import { DOOR_GIMMICKS, LEN, GATE, PLAZA, courseOf, floorAt, laneOf, laneX, uOf, z0 } from '../public/js/core/door.js';
import { GameRoom, cleanSettings } from '../public/js/core/game.js';
import { newBody, step } from '../public/js/core/physics.js';
const mk = s => { let now = 1e6; const out = []; const g = new GameRoom({ send: (c, m) => out.push(m), now: () => now, settings: { map: 'door', ...s } }); return { g, out, run(ms) { for (let i = 0; i < ms; i += 100) { now += 100; g.tick(); } } }; };
const until = (r, ph) => { let n = 0; while (r.g.rd.phase !== ph) { r.run(100); assert.ok(++n < 9000, ph + ' 단계가 오지 않음'); } };

test('문 앞마당과 다음 출발 자리가 빈틈없이 이어진다', () => {
  for (const g of Object.keys(DOOR_GIMMICKS)) { const rd = { gimmick: g, n: 1 }, L = courseOf(rd); L.tiles.forEach((t, i) => assert.equal(floorAt(rd, t.x + .2, t.u - .2), i));
    const next = L.tiles.filter(t => t.k === 2).map(t => `${t.x.toFixed(2)},${(t.u - LEN).toFixed(2)}`).sort(), start = L.tiles.filter(t => t.k === 0).map(t => `${t.x.toFixed(2)},${t.u.toFixed(2)}`).sort(); assert.deepEqual(next, start, g); }
  for (const n of [2, 3, 4]) for (let i = 0; i < n; i++) assert.equal(laneOf(laneX(i, n), n), i);
});
test('로봇들이 모든 장애물을 지나 끝까지 달린다', () => {
  const by = {}; for (let k = 0; k < 3; k++) { const r = mk({ bots: 20, count: 20, time: 12 }), { g } = r; g.attach('h'); g.onMsg('h', { t: 'join', host: true }); g.onMsg('h', { t: 'start' });
    let last = 0, n = 0; while (g.rd.phase !== 'end') { r.run(100); assert.ok(++n < 9000); for (const p of g.players.values()) assert.ok(Number.isFinite(p.x + p.y + p.z) && Math.abs(p.x) < 30); if (g.rd.phase === 'reveal' && g.rd.n !== last) { last = g.rd.n; (by[g.rd.gimmick] ??= []).push(Object.values(g.res).filter(x => x[0] >= 0).length / 20); }
      if (g.rd.phase === 'think') for (const p of g.players.values()) assert.ok(uOf(g.rd, p.z) <= GATE + .1, '출발 막대를 넘었다'); }
    assert.equal(g.end.rank.length, 20); }
  for (const [k, l] of Object.entries(by)) assert.ok(l.reduce((a, x) => a + x, 0) / l.length > .7, `${k}: 문까지 가기 어렵다`);
});
test('정답 문은 뚫리고 틀린 문에는 붙었다가, 정답 문으로 돌아갈 수 있다', () => {
  const rd = { map: 'door', phase: 'reveal', n: 2, n2: 4, gimmick: 'none', seed: 1, answer: 1, decideAt: 0, lockAt: 5000, revealAt: 7600 };
  const go = (side, x, sec, inp) => { const b = newBody(x, z0(rd) - LEN + .8); b.side = side; for (let t = 0; t < sec * 60; t++) step(b, inp(b, t), rd, 7601 + t * 1000 / 60, 1 / 60); return b; }, run = () => ({ x: 0, z: -1 });
  assert.ok(uOf(rd, go(1, laneX(1, 4), 2, run).z) > LEN + 2, '정답 문을 못 지나감'); const w = go(2, laneX(2, 4), 6, run); assert.ok(uOf(rd, w.z) < LEN, '틀린 문을 지나감');
  const s = go(2, laneX(2, 4), .5, run); assert.ok(s.splat > 0 && s.y > .3, '안 붙음'); const back = go(2, laneX(2, 4), 6, (b, t) => t < 160 ? { x: 0, z: 1 } : b.x > laneX(1, 4) + .3 ? { x: -1, z: 0 } : { x: 0, z: -1 }); assert.ok(uOf(rd, back.z) > LEN + 1, '돌아서 못 지나감');
});
test('문에 일찍 닿으면 조금 더 받지만, 정답보다 크지는 않다', () => {
  const r = mk({ count: 5 }), { g } = r; for (const c of ['a', 'b', 'c']) { g.attach(c); g.onMsg(c, { t: 'join', play: true, host: c === 'a', token: c }); } g.onMsg('a', { t: 'start' }); until(r, 'think'); const a = g.qs[0].a, n = g.rd.n2, no = (a + 1) % n; for (const [c, i] of [['a', a], ['b', a], ['c', no]]) g.onMsg(c, { t: 'ans', i }); until(r, 'decide');
  const at = (c, i) => g.onMsg(c, { t: 'm', p: [laneX(i, n) * 100, 0, (z0(g.rd) - PLAZA - 3) * 100, 0, 0] }); at('a', a); at('c', no); r.run(9000); at('b', a); until(r, 'reveal'); const [A, B, C] = [...g.players.values()].map(p => p.score); assert.ok(A > B && A - B <= 30 && B >= 150 && C === 0, [A, B, C].join());
});
test('맵 설정: 모르는 맵은 기본 맵, 문 맵에는 탈락이 없다', () => {
  assert.equal(cleanSettings({ map: 'zzz' }).map, 'floor'); assert.equal(cleanSettings({ map: 'door', mode: 'survive' }).mode, 'score'); const { g, out } = mk({}); g.attach('h'); g.onMsg('h', { t: 'join', host: true }); g.onMsg('h', { t: 'settings', s: { map: 'floor' } }); assert.equal(g.rd.map, 'floor'); assert.ok(out.some(m => m.t === 'rd' && m.rd.map === 'floor'));
});

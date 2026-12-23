import test from 'node:test'; import assert from 'node:assert/strict';
import { ROLL_GIMMICKS, R, W, spin, columns, lids, bumps, walls, segOf, segX, surf, HOLE } from '../public/js/core/roll.js';
import { GameRoom, cleanSettings, gimmickOf } from '../public/js/core/game.js';
import { newBody, step } from '../public/js/core/physics.js';
const mk = s => { let now = 1e6; const g = new GameRoom({ send: () => {}, now: () => now, settings: { map: 'roll', ...s } }); return { g, run(ms) { for (let i = 0; i < ms; i += 100) { now += 100; g.tick(); } } }; };
const until = (r, ph) => { let n = 0; while (r.g.rd.phase !== ph) { r.run(100); assert.ok(++n < 9000, ph + ' 단계가 오지 않음'); } };
const RD = { map: 'roll', n: 3, total: 10, n2: 4, gimmick: 'none', seed: 5, decideAt: 0, lockAt: 16000, revealAt: 18600, phase: 'decide' };
const go = (rd, side, z, from, sec, inp) => { const b = newBody(segX(side, rd.n2), z); b.y = surf(z); b.side = side; let wet = false; for (let t = 0; t < sec * 60; t++) { step(b, inp(b, t), rd, from + t * 1000 / 60, 1 / 60); wet ||= b.swim; } return { b, wet }; };
const hold = (rd, i) => (b, t) => ({ x: 0, z: Math.max(-1, Math.min(1, -b.z * .5 - spin(rd, t * 1000 / 60, i)[1] * R / 6.6)) });

test('칸과 띠가 통 너비에 꼭 맞고, 장애물은 제 칸 안에 있다', () => {
  for (const n of [2, 3, 4]) {
    for (let i = 0; i < n; i++) assert.equal(segOf(segX(i, n), n), i); const C = columns(n); assert.ok(C.every(c => segOf(c.x - c.w / 2, n) === c.seg && segOf(c.x + c.w / 2, n) === c.seg));
    for (const o of [...lids({ n2: n }), ...bumps({ n2: n, gimmick: 'bump' }), ...walls({ n2: n, gimmick: 'wall' })]) { assert.ok(segOf(o.x - HOLE, n) === o.seg && segOf(o.x + HOLE, n) === o.seg); assert.ok(o.fix || Math.abs(o.f) > .3, '출발 자리에 장애물이 있다'); }
  }
});
test('통의 각도는 끊기지 않고 이어진다 (뛸 때 → 잠길 때 → 정답)', () => {
  for (const gimmick of Object.keys(ROLL_GIMMICKS)) for (let i = 0; i < 4; i++) { let last = null; for (let t = 0; t < 22000; t += 20) { const phase = t < 16000 ? 'decide' : t < 18600 ? 'lock' : 'reveal', [a, v] = spin({ ...RD, gimmick, phase, answer: 1 }, t, i); assert.ok(Number.isFinite(a + v)); if (last !== null) assert.ok(Math.abs(a - last) < .06, `${gimmick} ${t} 에서 튄다`); last = a; } }
});
test('반대로 걸으면 버티고, 가만히 있으면 볼풀에 빠졌다가 돌아온다', () => {
  for (const g of ['none', 'flip', 'ice']) for (let i = 0; i < 4; i++) { const rd = { ...RD, gimmick: g }; assert.equal(go(rd, i, 0, 0, 15, hold(rd, i)).wet, false, g + ' 에서 버틸 수 없다'); }
  const idle = go(RD, 2, 0, 0, 15, () => ({ x: 0, z: 0 })); assert.ok(idle.wet); assert.equal(idle.b.side, 2);
});
test('정답 칸은 그대로 서 있고, 틀린 칸은 모두 미끄러져 빠진다', () => {
  const rd = { ...RD, phase: 'reveal', answer: 1, nextAt: 25800 }; assert.equal(go(rd, 1, 1, 18600, 6, () => ({ x: 1, z: 1 })).wet, false);
  for (const i of [0, 2, 3]) for (const z of [-3, 0, 3]) assert.ok(go(rd, i, z, 18600, 5, () => ({ x: 0, z: -1, jump: true })).b.swim, '안 빠진다');
});
test('로봇들이 모든 장애물에서 끝까지 놀고, 볼풀에 안 빠지면 30점을 더 받는다', () => {
  const r = mk({ bots: 20, count: 20, time: 12 }), { g } = r; g.attach('h'); g.onMsg('h', { t: 'join', host: true }); g.onMsg('h', { t: 'start' }); let n = 0;
  while (g.rd.phase !== 'end') { r.run(100); assert.ok(++n < 9000); for (const p of g.players.values()) assert.ok(Number.isFinite(p.x + p.y + p.z) && Math.abs(p.x) <= W + 1); if (g.rd.phase === 'reveal') assert.ok(Object.values(g.res).every(x => x[0] >= 0)); } assert.equal(g.end.rank.length, 20);
  const q = mk({ count: 5 }), G = q.g; for (const c of ['a', 'b']) { G.attach(c); G.onMsg(c, { t: 'join', play: true, host: c === 'a', token: c }); } G.onMsg('a', { t: 'start' }); until(q, 'think'); const a = G.qs[0].a; for (const c of ['a', 'b']) G.onMsg(c, { t: 'ans', i: a }); until(q, 'decide');
  const at = (c, y, f = 0) => G.onMsg(c, { t: 'm', p: [segX(a, G.rd.n2) * 100, y * 100, 0, 0, f] }); at('a', 0); at('b', 0); at('b', -6.6, 32); at('b', 0); until(q, 'reveal'); const [A, B] = [...G.players.values()].map(p => p.score); assert.equal(A - B, 30); assert.equal(B, 150);
});
test('맵 설정: 구르는 통에도 탈락이 없고, 장애물 이름이 모두 있다', () => {
  assert.equal(cleanSettings({ map: 'roll', mode: 'survive' }).mode, 'score'); for (const g of Object.keys(ROLL_GIMMICKS)) assert.ok(gimmickOf({ map: 'roll', gimmick: g }).tip);
});

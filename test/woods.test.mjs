import test from 'node:test'; import assert from 'node:assert/strict';
import * as W from '../public/js/core/woods.js';
import { Village, REST } from '../public/js/core/village.js';
import { newBody, step, respawn } from '../public/js/core/physics.js';
const RD = { map: 'woods', phase: 'free', n: 1 }, walk = (b, to, sec, o = {}) => { for (let i = 0; i < sec * 60; i++) { const dx = to[0] - b.x, dz = to[1] - b.z, d = Math.hypot(dx, dz); step(b, d < .3 ? { x: 0, z: 0 } : { x: dx / d, z: dz / d, ...o }, RD, 1e6 + i * 1000 / 60, 1 / 60); if (d < .4 && !o.stay) return true; } return false; };
test('숲의 물건들이 서로 겹치지 않고 울타리 안에 있다', () => {
  const l = [{ ...W.TREE, r: W.TREE.ro, n: '나무집' }, { ...W.POND, n: '연못' }, { ...W.GUN, n: '대포' }, { ...W.STAGE, n: '그루터기' }, ...W.SHROOMS.map((m, i) => ({ ...m, n: '버섯' + i })), ...W.HUTS.map((m, i) => ({ ...m, n: '버섯집' + i })), ...W.OAKS.map((m, i) => ({ ...m, n: '나무' + i }))];
  const hedge = (x, z, r = 0) => Math.hypot((x - W.HEDGE.x) / (W.HEDGE.rx + r), (z - W.HEDGE.z) / (W.HEDGE.rz + r)) < 1; for (const a of W.HUTS) assert.ok(!hedge(a.x, a.z, 1)); for (let d = 0; d < 60; d++) for (const a of W.acorns(d)) assert.ok(!hedge(a.x, a.z, .6), '덤불 속 도토리');
  l.forEach((a, i) => { assert.ok(Math.hypot(a.x, a.z) + a.r < W.R + 1.2, a.n + ' 밖'); l.slice(i + 1).forEach(b => assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > a.r + b.r + .9, `${a.n}, ${b.n} 겹침`)); const f = W.FIELD, dx = Math.max(0, Math.abs(a.x - f.x) - f.hx), dz = Math.max(0, Math.abs(a.z - f.z) - f.hz); assert.ok(Math.hypot(dx, dz) > a.r + .4, a.n + ' 축구장 위'); });
});
test('마구 뛰어다녀도 숲 밖이나 땅속으로 가지 않고, 어디에도 끼지 않는다', () => {
  let q = 11; const r = () => (q = q * 16807 % 2147483647) / 2147483647;
  for (let k = 0; k < 24; k++) { const a = r() * 6.28, d = r() * 28, b = newBody(Math.cos(a) * d, Math.sin(a) * d); b.y = 9; let ix = 1, iz = 0, still = 0, far = 0, px = 0, pz = 0; for (let i = 0; i < 60 * 30; i++) { if (i % 50 === 0) { const w = r() * 6.28; ix = Math.cos(w); iz = Math.sin(w); if (Math.hypot(b.x - px, b.z - pz) < .15 && !b.ride) still++; px = b.x; pz = b.z; } step(b, { x: ix, z: iz, jump: r() < .03, dash: r() < .02 }, RD, 1e6 + i * 1000 / 60, 1 / 60); assert.ok(Number.isFinite(b.x + b.y + b.z) && Math.hypot(b.x, b.z) <= W.R + .01 && b.y > -1.3 && b.y < 26, `${b.x} ${b.y} ${b.z}`); } assert.ok(still < 14, '끼었다 ' + still); }
});
test('감아 오르는 길을 걸어 마루에 닿고, 미끄럼틀을 타면 연못에 빠진다', () => {
  const T = W.TREE, b = newBody(9.6, -14.4); for (let k = 0; k <= 12; k++) { const a = T.a0 + (T.a1 - T.a0) * k / 12; walk(b, [T.x + Math.cos(a) * 6.8, T.z + Math.sin(a) * 6.8], 3); } assert.ok(b.y > 5.3, '오르지 못함 ' + b.y); assert.ok(walk(b, [-2, -13.5], 4)); assert.ok(Math.abs(b.y - 6) < .05);
  const under = newBody(0, -4); walk(under, [0, -16], 3); assert.ok(under.y < 1 && under.z > -8.2, '밑으로 못 들어간다'); walk(b, [4.4, -18.6], 4); assert.equal(b.ride?.k, 'slide'); let top = 0; for (let i = 0; i < 60 * 9; i++) { step(b, { x: 0, z: 0 }, RD, 2e6 + i * 17, 1 / 60); if (b.ride) top++; } assert.ok(top > 100 && top < 400, '타는 시간 ' + top); assert.ok(W.wet(b.x, b.z) && b.y < -.25);
});
test('나무집 뒤로 떨어지면 덤불이 튕겨 내보낸다', () => { for (const x of [-4.4, -3, 3, 4.4]) { const b = newBody(x, -23); b.y = 6; for (let i = 0; i < 60 * 6; i++) step(b, { x: 0, z: 0 }, RD, 1e6 + i * 17, 1 / 60); assert.ok(b.ground && Math.hypot((b.x - W.HEDGE.x) / W.HEDGE.rx, (b.z - W.HEDGE.z) / W.HEDGE.rz) > 1, `${x}: ${b.x} ${b.y} ${b.z}`); } });
test('버섯 세 개를 차례로 밟아 마루까지 튀어 오를 수 있다', () => {
  const S = W.SHROOMS, b = newBody(-9.5, -3.6); let i = 0, t = 0; const goal = [S[0], S[1], S[2], { x: -4, z: -15 }]; while (i < 4 && t++ < 60 * 25) { const g = goal[i], dx = g.x - b.x, dz = g.z - b.z, d = Math.hypot(dx, dz) || 1; step(b, { x: d < .2 ? 0 : dx / d, z: d < .2 ? 0 : dz / d, jump: b.ground }, RD, 3e6 + t * 17, 1 / 60); if (b.ev.splice(0).includes('boing') && b.hop === i) i++; if (i === 3 && b.ground && b.y > 5.9) i++; } assert.equal(i, 4);
});
test('대포는 겨눈 곳으로 정확히 날려 보낸다', () => { W.GUN.aim.forEach((to, k) => { const t0 = W.GUN.turn * (400 + k), b = newBody(W.GUN.x, W.GUN.z + .5); let n = 0, now = t0 + 100; do { step(b, { x: 0, z: 0 }, RD, now += 1000 / 60, 1 / 60); } while (b.ride && n++ < 400); assert.ok(n < 400 && Math.hypot(b.x - to[0], b.z - to[2]) < .6 && Math.abs(b.y - to[1]) < 1, `${k}: ${b.x} ${b.y} ${b.z}`); }); });
test('공은 누구에게나 똑같이 구르고, 축구장을 벗어나지 않으며, 골을 안다', () => {
  let q = 5; const r = () => (q = q * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 300; i++) { const b = { x: (r() - .5) * 14, z: (r() - .5) * 8, vx: (r() - .5) * 36, vz: (r() - .5) * 30, at: 1000 }; for (const t of [0, 300, 900, 2500, 9000]) { const p = W.ballAt(b, 1000 + t); assert.ok(Math.abs(p.x - W.FIELD.x) <= W.FIELD.hx && Math.abs(p.z - W.FIELD.z) <= W.FIELD.hz); } }
  const g = W.goalOf({ x: 0, z: 0, vx: 16, vz: 0, at: 0 }); assert.equal(g.side, 1); assert.ok(g.at > 300 && g.at < 900); assert.equal(W.goalOf({ x: 0, z: 4, vx: 16, vz: 0, at: 0 }), null); assert.equal(W.goalOf({ x: 0, z: 0, vx: 2, vz: 0, at: 0 }), null);
});
test('황금 도토리는 날마다 다르고 모두 닿을 수 있는 곳에 있다', () => { assert.notDeepEqual(W.acorns(1), W.acorns(2)); assert.deepEqual(W.acorns(9), W.acorns(9)); for (let d = 0; d < 60; d++) for (const a of W.acorns(d)) { assert.ok(Math.hypot(a.x, a.z) < W.R - .5); for (const [x, z, s, y] of W.SOLID) assert.ok(a.y - .7 > y || Math.hypot(a.x - x, a.z - z) > s + .2, `막힘 ${a.x} ${a.z}`); } });
test('마을: 만나고, 공을 차고, 부르면 모두에게 알리고, 오래 쉬면 내보낸다', () => {
  let now = 1e6; const out = [], gone = [], v = new Village({ name: '햇살반', now: () => now, send: (c, m) => out.push([c, m]), drop: (c, w) => gone.push([c, w]) }), kid = i => ({ id: i, no: i, name: '별' + i, kind: 'star', hue: 1 }), at = (c, x, z) => v.onMsg(c, { t: 'm', p: [x * 100, 0, z * 100, 0, 0] }), got = t => out.filter(x => x[1].t === t);
  v.join('t', null); v.join('a', kid(1)); v.join('b', kid(2)); assert.equal(v.size, 2); assert.equal(got('welcome').at(-1)[1].players.length, 2); assert.equal(got('welcome').at(-1)[1].rd.map, 'woods');
  at('a', -17, 7.5); at('b', 20, 0); v.tick(); assert.equal(got('p')[0][1].l.length, 12); at('b', 99999, 0); assert.ok(Math.abs(v.kids.get('b').p[0]) <= 3000); v.onMsg('a', { t: 'm', p: ['x', null, {}, 1, 1] }); at('a', -17, 7.5);
  v.onMsg('b', { t: 'kick', x: 0, z: 0, vx: 9, vz: 0 }); assert.equal(got('kick').length, 0, '멀면 못 찬다'); v.onMsg('a', { t: 'kick', x: 0, z: 0, vx: 900, vz: 0 }); const b = got('kick')[0][1].b; assert.equal(b.vx, W.BALL.max); assert.ok(b.goal); now = b.goal.at + 50; v.tick(); v.tick(); assert.deepEqual(got('goal').map(x => x[1].goals), [[0, 1]]); now += 3000; v.tick(); assert.equal(v.ball.vx, 0);
  v.onMsg('t', { t: 'kick', x: 0, z: 0, vx: 9, vz: 0 }); v.onMsg('a', { t: 'kick', vx: NaN }); v.onMsg('zz', { t: 'm', p: [1, 2, 3, 4, 5] }); assert.equal(v.call('12345'), 2); assert.deepEqual(got('call')[0], [null, { t: 'call', room: '12345' }]);
  v.join('c', kid(1)); assert.equal(v.size, 2); assert.deepEqual(gone[0], ['a', 'moved']); now += REST - 10; at('c', 1, 1); now += 20; v.tick(); assert.deepEqual(gone.at(-1), ['b', 'idle']); assert.equal(v.size, 1);
});
test('다시 나타날 때는 가운데 풀밭에 내려앉는다', () => { for (let i = 0; i < 50; i++) { const b = newBody(); respawn(b, RD, 0); assert.ok(Math.hypot(b.x, b.z - 10) < 7); for (let k = 0; k < 120; k++) step(b, { x: 0, z: 0 }, RD, k * 17, 1 / 60); assert.ok(b.ground && !b.ride && b.y < 1); } });

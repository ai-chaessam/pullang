import test from 'node:test'; import assert from 'node:assert/strict';
import * as M from '../public/js/core/moon.js';
import { GameRoom, cleanSettings, gimmickOf } from '../public/js/core/game.js';
import { newBody, step } from '../public/js/core/physics.js';
const mk = s => { let now = 1e6; const out = [], g = new GameRoom({ send: (c, m) => out.push([c, JSON.parse(JSON.stringify(m))]), now: () => now, settings: { map: 'moon', ...s } }); return { g, out, now: () => now, run(ms) { for (let i = 0; i < ms; i += 100) { now += 100; g.tick(); } } }; };
const until = (r, ph) => { let n = 0; while (r.g.rd.phase !== ph) { r.run(100); assert.ok(++n < 9000, ph + ' 단계가 오지 않음'); } };
const sent = (r, t) => r.out.filter(x => x[1].t === t).map(x => x[1]);
const class6 = r => { for (const c of ['a', 'b', 'c', 'd', 'e', 'f']) { r.g.attach(c); r.g.onMsg(c, { t: 'join', play: true, host: c === 'a', token: c }); } r.g.onMsg('a', { t: 'start' }); return [...r.g.players.values()]; };
// p 를 (x, z) 들을 차례로 지나게 한다. 화면이 하는 것처럼 밟은 칸을 모아 위치와 함께 보낸다
const walk = (r, p, pts) => { const G = r.g.land.G, trk = p.trk0 ??= { at: -1 }; let [x, z] = [p.x, p.z]; for (const [a, b] of pts) { const n = Math.ceil(Math.hypot(a - x, b - z) / .8) || 1, [x0, z0] = [x, z]; for (let i = 1; i <= n; i++) { x = x0 + (a - x0) * i / n; z = z0 + (b - z0) * i / n; const s = M.walk(G, trk, x, z); r.g.onMsg(p.cid, { t: 'm', p: [Math.round(x * 100), 0, Math.round(z * 100), 0, 0], s }); } } };
const own = (r, p) => r.g.land.G.list.filter(i => r.g.land.own[i] === p.id).length;
// 여섯 명을 둘 자리를 정해 놓고 시작한다
const field = (o = {}) => { const r = mk({ count: 5, first: false, bots: 0, ...o }), P = class6(r); until(r, 'think'); if (o.gim) r.g.gims = r.g.gims.map(() => o.gim), r.g.rd.gimmick = o.gim; const q = r.g.qs[0]; P.forEach((p, i) => r.g.onMsg(p.cid, { t: 'ans', i: i === 1 ? q.a : (q.a + 1) % q.c.length }));
  until(r, 'run'); const L = r.g.land; L.own.fill(0); [[-12, 0], [0, -12], [12, 0], [0, 12], [-9, -12], [9, 12]].forEach((at, i) => { const p = P[i]; L.nest.set(p.id, at); for (const c of M.disc(L.G, ...at, M.NEST)) L.own[c] = p.id; Object.assign(p, { x: at[0], z: at[1] }); }); r.run(M.READY + 100); return { r, P, L, G: L.G }; };

test('칸과 선: 이어진 칸을 빠짐없이 밟고, 한 바퀴 돌면 안이 모두 내 땅이 된다', () => {
  for (const size of [0, 1, 2]) { const G = M.gridOf(size); assert.ok(G.list.length > 1300 && G.list.every(i => G.on[i])); for (const i of G.list) assert.equal(M.cellAt(G, ...M.mid(G, i)), i); const t = { at: -1 }, l = []; for (let k = 0; k < 40; k++) l.push(...M.walk(G, t, -14 + k * .7, Math.sin(k * .4) * 6)); for (let k = 1; k < l.length; k++) assert.ok(M.touch(G, l[k - 1], l[k]), '끊긴 칸'); }
  const G = M.gridOf(0), own = new Uint16Array(G.n); for (const i of M.disc(G, 0, 0, M.NEST)) own[i] = 7; const t = { at: -1 }, way = []; for (const [x, z] of [[0, 0], [6, 0], [6, 6], [0, 6], [0, 1]]) { const [a, b] = t.p || [0, 0]; for (let k = 0; k <= 20; k++) for (const i of M.walk(G, t, a + (x - a) * k / 20, b + (z - b) * k / 20)) if (own[i] !== 7) way.push(i); t.p = [x, z]; }
  const got = M.enclose(G, own, way, 7); assert.ok(got.includes(M.cellAt(G, 4, 4)), '안쪽'); assert.ok(!got.includes(M.cellAt(G, 9, 3)) && !got.includes(M.cellAt(G, -4, 0)), '바깥쪽'); assert.equal(new Set(got).size, got.length);
  const some = G.list.filter(i => i % 7 < 3); assert.deepEqual(M.unpack(M.pack(some)), some); some.forEach(i => own[i] = 3); assert.deepEqual(M.unpackAll(G, M.packAll(G, own)), own);
});
test('선을 그어 돌아오면 땅이 되고, 남의 땅도 빼앗는다', () => {
  const { r, P: [a, , , , e], G } = field(), n0 = own(r, a); assert.ok(n0 > 12); walk(r, a, [[-12, 6], [-5, 6]]); r.run(200); assert.ok(r.g.land.paths.get(a.id).length > 5); assert.equal(own(r, a), n0, '돌아오기 전에는 내 땅이 아니다'); assert.ok(sent(r, 'line').some(m => m.l.some(l => l[0] === a.id)));
  walk(r, a, [[-5, 0], [-11, 0]]); assert.ok(own(r, a) > n0 + 25); assert.ok(!r.g.land.paths.get(a.id)?.length); const m = sent(r, 'land').at(-1); assert.equal(m.id, a.id); assert.equal(own(r, a), n0 + M.unpack(m.l).filter(i => r.g.land.own[i] === a.id).length); assert.equal(r.g.land.own[M.cellAt(G, -8, 3)], a.id);
  const e0 = own(r, e); walk(r, a, [[-12, -3], [-14, -9], [-14, -11], [-8, -11], [-6, -6], [-10, 0]]); assert.ok(own(r, e) < e0 && own(r, e) > 0, '빼앗기');
});
test('선을 밟으면 끊겨 둥지로 가고, 보호막은 한 번 막아 준다', () => {
  const { r, P: [a, b, c] } = field(); assert.deepEqual([a.guard, b.guard], [0, 1]); walk(r, a, [[-12, 7], [-6, 7]]); Object.assign(c, { x: -9, z: 10 }); c.trk0 = { at: -1 }; walk(r, c, [[-9, 5]]); const m = sent(r, 'snip'); assert.equal(m.length, 1); assert.deepEqual([m[0].id, m[0].by, m[0].x, m[0].z], [a.id, c.id, -12, 0]); assert.equal(c.cuts, 1); assert.ok(!r.g.land.paths.get(a.id));
  const n = own(r, a); walk(r, a, [[-12, 6]]); assert.ok(!r.g.land.paths.get(a.id)?.length, '날아가는 동안에는 못 긋는다'); assert.equal(own(r, a), n);
  walk(r, b, [[0, -5], [5, -5]]); Object.assign(c, { x: 3, z: 0 }); c.trk0 = { at: -1 }; walk(r, c, [[3, -8]]); assert.equal(sent(r, 'guard').length, 1); assert.equal(sent(r, 'snip').length, 1); assert.ok(r.g.land.paths.get(b.id).length > 5, '선이 그대로 남는다'); walk(r, c, [[3, 0]]); assert.equal(sent(r, 'snip').length, 1, '막은 뒤 잠깐은 안전하다'); r.run(M.CALM + 100); walk(r, c, [[3, -8]]); assert.equal(sent(r, 'snip').length, 2);
});
test('엉터리로 보낸 칸은 받지 않는다', () => {
  const { r, P: [a], G } = field(), n = own(r, a); for (const s of [['x'], [-1], [1e9], [null], [1.5], 'abc', {}, G.list.slice(0, 90), [M.cellAt(G, 12, 8)]]) r.g.onMsg(a.cid, { t: 'm', p: [-1200, 0, 0, 0, 0], s }); assert.ok(!r.g.land.paths.get(a.id)?.length); assert.equal(own(r, a), n);
});
test('땅을 다 잃으면 새 둥지를 받고, 별똥별과 청소 로봇은 땅을 지운다', () => {
  const { r, P: [a, , , , e], G } = field(); walk(r, a, [[-12, -4], [-14, -4], [-14, -15.5], [-4, -17], [-4, 0], [-10, 0]]); const m = sent(r, 'land').find(m => m.nest); assert.equal(m.id, e.id); assert.ok(own(r, e) > 8, '새 둥지'); assert.ok(G.on[M.cellAt(G, ...m.nest)]);
  for (const gim of ['star', 'sweep']) { const f = field({ gim }); f.r.g.land.own.fill(f.P[0].id); const n = own(f.r, f.P[0]); f.r.run(14000); assert.ok(own(f.r, f.P[0]) < n - 20, gim); assert.ok(sent(f.r, 'wipe').length); }
  for (let seed = 1; seed < 60; seed++) for (const size of [0, 1, 2]) { const R = M.SIZE[size], rd = { map: 'moon', seed, size, n: 2, runAt: 0, phase: 'run', k: [] }; for (const s of M.stars({ ...rd, gimmick: 'star' })) { assert.ok(Math.hypot(s.x, s.z) < R); assert.ok(s.at > M.MARK && s.at < M.RUN); } for (let i = 0; i < M.sweeps({ ...rd, gimmick: 'sweep' }); i++) for (let t = 0; t < 36000; t += 900) { const o = M.sweepAt({ ...rd, gimmick: 'sweep' }, i, t); assert.ok(Math.hypot(o.x, o.z) < R); } for (let j = 0; j < M.golds({ ...rd, gimmick: 'gold' }); j++) for (const k of [0, 1, 5]) assert.ok(Math.hypot(...M.goldAt({ ...rd, gimmick: 'gold' }, j, k)) < R - 1); }
});
test('아무렇게나 달려도 달의 둘레 안에 머문다', () => {
  for (const size of [0, 1, 2]) for (const gimmick of ['none', 'fast', 'sweep']) { const rd = { map: 'moon', n: 2, n2: 4, size, seed: 5, gimmick, phase: 'run', runAt: 0, runEnd: 1e9 }, b = Object.assign(newBody(0, 0), { keen: true }); let q = 11 + size, ix = 0, iz = 0; const f = () => (q = (q * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 2400; i++) { if (i % 50 === 0) { const a = f() * 6.28; ix = Math.cos(a); iz = Math.sin(a); } step(b, { x: ix, z: iz, dash: i % 90 === 0, jump: i % 77 === 0 }, rd, 20000 + i * 17, 1 / 60); b.ev.length = 0; assert.ok(Math.hypot(b.x, b.z) <= M.SIZE[size] + .3 && b.y >= 0 && b.y < 9, `${size} ${gimmick} ${b.x} ${b.z} ${b.y}`); } }
});
test('한 판의 흐름: 땅은 다음 문제로 이어지고, 점수와 등수가 맞고, 도중에 온 친구도 논다', () => {
  assert.equal(cleanSettings({ map: 'moon', mode: 'survive', first: false }).mode, 'score'); for (const k in M.MOON_GIMMICKS) assert.ok(gimmickOf({ map: 'moon', gimmick: k }).name);
  const r = mk({ count: 5, first: false, bots: 0 }), P = class6(r), { g } = r; g.gims = g.gims.map(() => 'none'); g.rd.gimmick = 'none';      // 별똥별이나 쓸기가 우연히 등수를 바꾸지 않게 한다
  until(r, 'run'); assert.equal(g.rd.size, 0); const [a] = P; r.run(M.READY + 100); const { G } = g.land, [x, z] = g.land.nest.get(a.id); a.x = x; a.z = z; const k = Math.hypot(x, z) > 8 ? -1 : 1, d = [Math.sign(x) * k || 1, Math.sign(z) * k || 1]; walk(r, a, [[x + d[0] * 5, z], [x + d[0] * 5, z + d[1] * 5], [x, z + d[1] * 5], [x, z]]); const n = own(r, a); assert.ok(n > 30);
  g.attach('z'); g.onMsg('z', { t: 'join', play: true, token: 'z' }); const late = [...g.players.values()].at(-1); assert.ok(g.land.nest.has(late.id) && own(r, late) > 8); assert.ok(G.on[M.cellAt(G, ...g.land.nest.get(late.id))]);
  until(r, 'rest'); const L = g.rd.live[a.id]; assert.equal(L[5], 1); assert.ok(L[0] > 20 && a.score === L[1]); assert.deepEqual(g.rd.win, [a.id]); assert.equal(L[2], M.share(G, own(r, a))); assert.deepEqual([...M.unpackAll(G, g.pubRd().turf)], [...g.land.own]); until(r, 'run'); assert.ok(own(r, a) >= n - 2, '땅이 이어진다'); assert.equal(a.got, 0);
  const l = own(r, late); assert.ok(l); g.onMsg('z', { t: 'leave' }); g.detach('z'); r.run(2000); until(r, 'end'); assert.equal(g.end.rank[0].id, a.id);
});
test('로봇만 있어도 땅이 넓어지고, 여러 마리여도 소식이 무겁지 않다', () => {
  const r = mk({ count: 5, first: false, bots: 24 }); r.g.attach('h'); r.g.onMsg('h', { t: 'join', host: true }); r.g.onMsg('h', { t: 'start' }); for (let n = 0; n < 2; n++) { until(r, 'run'); r.out.length = 0; const at = r.now(); until(r, 'rest'); const sec = (r.now() - at) / 1000, b = r.out.reduce((a, [, m]) => a + JSON.stringify(m).length, 0); assert.ok(b / sec < 14000, '초당 ' + b / sec); assert.ok(JSON.stringify(r.g.pubRd()).length < 12000); }
  const sum = Object.values(r.g.rd.live).reduce((a, l) => a + l[2], 0); assert.ok(sum > 60 && sum < 101.5, '물든 땅 ' + sum); assert.ok(sent(r, 'snip').length > 3);
});

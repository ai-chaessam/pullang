import test from 'node:test'; import assert from 'node:assert/strict';
import * as G from '../public/js/core/gulp.js';
import { GameRoom, cleanSettings, gimmickOf } from '../public/js/core/game.js';
import { newBody, step } from '../public/js/core/physics.js';
const mk = s => { let now = 1e6; const out = [], g = new GameRoom({ send: (c, m) => out.push([c, m]), now: () => now, settings: { map: 'gulp', ...s } }); return { g, out, now: () => now, run(ms) { for (let i = 0; i < ms; i += 100) { now += 100; g.tick(); } } }; };
const until = (r, ph) => { let n = 0; while (r.g.rd.phase !== ph) { r.run(100); assert.ok(++n < 9000, ph + ' 단계가 오지 않음'); } };
const RD = o => ({ map: 'gulp', n: 2, total: 10, n2: 4, size: 1, gimmick: 'none', seed: 5, phase: 'run', runAt: 0, runEnd: 1e9, eat: {}, fat: {}, ...o });
const sent = (r, t) => r.out.filter(x => x[1].t === t).map(x => x[1]);
const class6 = r => { for (const c of ['a', 'b', 'c', 'd', 'e', 'f']) { r.g.attach(c); r.g.onMsg(c, { t: 'join', play: true, host: c === 'a', token: c }); } r.g.onMsg('a', { t: 'start' }); return [...r.g.players.values()]; };

test('도시: 큰 물건이 길과 광장을 막지 않고, 서로 겹치지 않고, 모든 크기에 먹을 것이 넉넉하다', () => {
  assert.deepEqual([G.kOf(0), G.kOf(G.POP) > 7], [1, true]); for (let w = 0; w < 900; w += 30) assert.ok(G.kOf(w + 30) > G.kOf(w)); assert.deepEqual(G.kgText(1), [6, 'kg']); assert.equal(G.kgText(6)[1], '톤');
  for (const size of [0, 1, 2]) for (let seed = 1; seed < 25; seed++) { const rd = RD({ size, seed }), C = G.cityOf(rd), B = C.items.filter(o => o.t.body); C.items.forEach((o, i) => { assert.equal(o.i, i); if (o.car === undefined) assert.ok(Math.hypot(o.x, o.z) < C.R, `${o.t.id} ${seed}`); });
    for (const o of B) if (o.car === undefined && !['fount'].includes(o.t.id)) assert.ok(G.roadD(C.R, o.x, o.z) > -.5 || o.t.need < 2.3, `${o.t.id} 길 위 ${size} ${seed} ${G.roadD(C.R, o.x, o.z)}`); for (const a of B) for (const b of B) if (a.i < b.i && a.t.need > 2.9 && b.t.need > 2.9 && a.car === undefined && b.car === undefined) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > (a.t.r + b.t.r) * .8, `${a.t.id} ${b.t.id} ${size} ${seed}`);
    const sum = k => C.items.filter(o => o.t.need <= k).reduce((a, o) => a + o.t.w, 0); assert.ok(sum(1) > 45 && sum(1.8) > sum(1) + 60 && sum(3) > sum(1.8) + 100, `${size} ${seed} ${sum(1)} ${sum(1.8)} ${sum(3)}`); assert.equal(G.cityOf(rd), C, '같은 도시는 다시 만들지 않는다'); }
});
test('입보다 큰 것은 못 먹고, 커지면 먹는다. 먹은 것은 시간이 지나면 다시 생긴다', () => {
  const rd = RD(), C = G.cityOf(rd), car = C.items.find(o => o.t.id === 'house'), b = k => Object.assign(newBody(car.x, car.z), { k }); assert.ok(!G.bites(b(1), rd, 9000).includes(car.i)); assert.ok(G.bites(b(3.6), rd, 9000).includes(car.i));
  rd.eat[car.i] = 9000; assert.ok(!G.up(rd, car, 9100)); const a = C.items.find(o => o.t.id === 'apple'); rd.eat[a.i] = 9000; assert.ok(!G.up(rd, a, 9100) && G.up(rd, a, 9000 + G.backOf(rd, a) + 100)); assert.ok(!G.up(rd, car, 60000), '집은 다시 생기지 않는다'); assert.ok(!G.can({ k: 1.1 }, { k: 1 }, .1) && G.can({ k: 1.4 }, { k: 1 }, .1), '조금 큰 것으로는 못 삼킨다');
});
test('아무렇게나 굴러도 도시 안에 머물고, 커져도 빠져나가지 않는다', () => {
  for (const size of [0, 1, 2]) for (const k of [1, 2.4, 5, 7.3]) { const rd = RD({ size, eat: {} }), C = G.cityOf(rd), b = Object.assign(newBody(0, 8), { k }); let q = 7 + size, ix = 0, iz = 0; const r = () => (q = (q * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 60 * 30; i++) { if (i % 40 === 0) { const a = r() * 6.28; ix = Math.cos(a); iz = Math.sin(a); } step(b, { x: ix, z: iz, dash: i % 70 === 0 }, rd, 20000 + i * 17, 1 / 60); b.ev.length = 0; assert.ok(Math.hypot(b.x, b.z) < C.R + .5 && Number.isFinite(b.x) && b.y > -.1, `${size} ${k} ${b.x} ${b.z}`); } }
});
test('한 문제의 흐름: 먹기, 삼키기, 안전한 시간, 터지기, 점수', () => {
  const r = mk({ count: 5, first: false, bots: 0 }), { g } = r, P = class6(r), q = g.qs[0]; until(r, 'think'); P.forEach((p, i) => g.onMsg(p.cid, { t: 'ans', i: i % 2 ? q.a : (q.a + 1) % q.c.length })); until(r, 'run'); P.forEach((p, i) => assert.equal(p.w, i % 2 ? G.GOOD : 0)); assert.equal(Object.keys(g.rd.at0).length, 6);
  const [a, b, c] = P, C = G.cityOf(g.rd), apple = C.items.find(o => o.t.id === 'apple'), house = C.items.find(o => o.t.id === 'house'), eat = (p, o, x = o.x, z = o.z) => g.onMsg(p.cid, { t: 'm', p: [x * 100, 0, z * 100, 0, 0], s: [o.i] });
  eat(a, apple, apple.x + 15); assert.equal(a.w, 0, '멀리 있는 것은 못 먹는다'); eat(a, house); assert.equal(a.w, 0, '너무 큰 것은 못 먹는다'); eat(a, apple); assert.equal(a.w, apple.t.w); eat(c, apple); assert.equal(c.w, 0, '이미 먹은 것은 못 먹는다'); for (const s of [['x'], [-1], [1e9], [null], [1.5], 'abc', {}]) g.onMsg(c.cid, { t: 'm', p: [0, 0, 0, 0, 0], s }); assert.equal(c.w, 0);
  Object.assign(a, { x: 0, z: 10, w: 60, k: G.kOf(60) }); Object.assign(b, { x: 1, z: 10 }); g.onMsg(a.cid, { t: 'chomp', id: b.id }); assert.equal(a.pals, 0, '시작하고 잠깐은 안전하다'); r.run(G.SAFE + 100); Object.assign(a, { x: 0, z: 10 }); Object.assign(b, { x: 20, z: -9 }); g.onMsg(a.cid, { t: 'chomp', id: b.id }); assert.equal(a.pals, 0, '멀면 못 삼킨다'); Object.assign(b, { x: 1, z: 10 }); g.onMsg(b.cid, { t: 'chomp', id: a.id }); assert.equal(b.pals, 0, '작은 말랑이는 못 삼킨다'); for (const id of [a.id, 999, null, 'x']) g.onMsg(a.cid, { t: 'chomp', id }); assert.equal(a.pals, 0);
  g.onMsg(a.cid, { t: 'chomp', id: b.id }); assert.equal(a.pals, 1); const m = sent(r, 'chomp')[0]; assert.ok(Math.hypot(...m.to) < C.R && m.b < G.GOOD); g.onMsg(a.cid, { t: 'chomp', id: b.id }); assert.equal(a.pals, 1, '튀어나온 뒤 잠깐은 안전하다'); r.run(300); const w0 = b.w; eat(b, C.items.filter(o => o.t.id === 'apple')[2]); assert.equal(b.w, w0, '배 속에서는 못 먹는다');
  a.w = G.POP - 1; a.k = G.kOf(a.w); eat(a, C.items.filter(o => o.t.id === 'apple')[3]); assert.equal(a.pops, 1); assert.ok(a.w <= G.AFTER + 5 && sent(r, 'burst').length === 1); g.attach('z'); g.onMsg('z', { t: 'join', play: true, token: 'z' }); const z = [...g.players.values()].pop(); assert.deepEqual([z.w, z.k], [0, 1]);
  until(r, 'rest'); assert.deepEqual(g.rd.win, [a.id]); assert.ok(g.rd.live[a.id][0] > g.rd.live[c.id][0]); assert.ok(Object.values(g.rd.live).every(l => l[0] >= 0 && l[0] <= 90)); until(r, 'think'); assert.ok(P.every(p => !p.w || p.w === 0));
});
test('로봇들이 모든 규칙에서 끝까지 놀고, 저마다 커진다', () => {
  for (const bots of [6, 14, 28]) { const r = mk({ bots, count: 10, time: 12 }), { g } = r; g.attach('h'); g.onMsg('h', { t: 'join', host: true }); g.onMsg('h', { t: 'start' }); let n = 0; const top = [], mid = [], seen = new Set();
    while (g.rd.phase !== 'end') { const p0 = g.rd.phase; r.run(100); assert.ok(++n < 12000); if (g.rd.phase === 'run') { const R = G.cityOf(g.rd).R; for (const p of g.players.values()) assert.ok(Number.isFinite(p.x) && Math.hypot(p.x, p.z) < R + 1); } if (g.rd.phase === 'rest' && p0 === 'run') { const k = Object.values(g.rd.live).map(l => l[2]).sort((a, b) => b - a); top.push(k[0]); mid.push(k[k.length >> 1]); seen.add(g.rd.gimmick); } }
    const av = l => l.reduce((a, b) => a + b) / l.length; if (process.env.SHOW) console.log(bots, av(top).toFixed(2), av(mid).toFixed(2)); assert.equal(top.length, 10); assert.equal(seen.size, 6); assert.ok(av(top) > 4 && av(mid) > 1.8 && av(mid) < 5.5, `${bots}: ${av(top)} ${av(mid)}`); assert.ok([...g.players.values()].every(p => p.score > 0)); }
});
test('설정과 다른 맵으로 옮기기', () => {
  assert.equal(cleanSettings({ map: 'gulp', mode: 'survive', first: false }).mode, 'score'); assert.ok(gimmickOf({ map: 'gulp', gimmick: 'rain' }).name); const r = mk({ count: 5, bots: 8 }), { g } = r; g.attach('a'); g.onMsg('a', { t: 'join', play: true, host: true, token: 'a' }); g.onMsg('a', { t: 'start' }); until(r, 'rest'); g.onMsg('a', { t: 'set', settings: { ...g.settings, map: 'floor' } }); r.run(1000);
});

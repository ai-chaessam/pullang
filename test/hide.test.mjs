import test from 'node:test'; import assert from 'node:assert/strict';
import * as H from '../public/js/core/hide.js';
import { GameRoom, cleanSettings, gimmickOf } from '../public/js/core/game.js';
import { newBody, step } from '../public/js/core/physics.js';
const mk = s => { let now = 1e6; const out = [], g = new GameRoom({ send: (c, m) => out.push([c, m]), now: () => now, settings: { map: 'hide', ...s } }); return { g, out, now: () => now, run(ms) { for (let i = 0; i < ms; i += 100) { now += 100; g.tick(); } } }; };
const until = (r, ph) => { let n = 0; while (r.g.rd.phase !== ph) { r.run(100); assert.ok(++n < 9000, ph + ' 단계가 오지 않음'); } };
const RD = o => ({ map: 'hide', n: 2, total: 10, n2: 4, size: 1, gimmick: 'none', seed: 5, phase: 'run', runAt: 0, runEnd: 1e9, spooks: {}, forms: {}, got: [], ...o });
const sent = (r, t) => r.out.filter(x => x[1].t === t).map(x => x[1]);
const walk = (b, rd, t0, ms, inp = {}) => { const ev = []; for (let t = 0; t < ms; t += 1000 / 60) { step(b, { x: 0, z: 0, ...(typeof inp === 'function' ? inp(t, b) : inp) }, rd, t0 + t, 1 / 60); ev.push(...b.ev.splice(0)); } return ev; };
const inside = (B, x, z, m = .1) => Math.abs(x) < B.X - m && Math.abs(z) < B.Z - m && !B.solids.some(s => s.rad ? Math.hypot(x - s.x, z - s.z) < s.rad + m : Math.abs(x - s.x) < s.hx + m && Math.abs(z - s.z) < s.hz + m);

test('저택: 방과 물건, 사탕이 서로 겹치지 않고, 시작 자리와 술래 자리가 비어 있다', () => {
  assert.deepEqual([1, 8, 9, 18, 19, 45].map(H.sizeFor), [0, 0, 1, 1, 2, 2]); assert.deepEqual([1, 6, 12, 24, 45].map(H.seekersFor), [1, 1, 2, 4, 6]); assert.equal(H.KINDS.length, H.NAMES.length); assert.equal(H.chargesFor(true) - H.chargesFor(false), 2);
  for (const size of [0, 1, 2]) for (let seed = 1; seed < 25; seed++) { const rd = RD({ size, seed }), B = H.houseOf(rd); assert.ok(B.props.length >= [28, 40, 50][size], `${size} ${B.props.length}`); assert.ok(B.sweets.length >= H.sweetCount(rd));
    B.props.forEach((p, i) => { assert.equal(p.i, i); assert.ok(inside(B, p.x, p.z, .4), `${size} ${seed} ${p.x} ${p.z}`); for (const q of B.props.slice(i + 1)) assert.ok(Math.hypot(p.x - q.x, p.z - q.z) > 1.3); }); assert.ok(new Set(B.props.map(p => p.k)).size >= 9); for (const [x, z] of B.sweets) assert.ok(inside(B, x, z, .2));
    for (let i = 0; i < 6; i++) { const [x, z] = H.startSpot(rd), [u, v] = H.seekSpot(i, 6); assert.ok(inside(B, x, z, .3) && inside(B, u, v, .3)); } }
});
test('모든 방은 문으로 이어진다: 큰 홀에서 어느 방이든 걸어갈 수 있다', () => {
  for (const size of [0, 1, 2]) for (const seed of [1, 7, 19]) { const B = H.houseOf(RD({ size, seed })), S = .5, key = (i, j) => i + ',' + j, free = (x, z) => inside(B, x, z, H.BODY) && !B.props.some(p => Math.hypot(p.x - x, p.z - z) < H.PROP + H.BODY * .8); let q = [], seen = new Set(); out: for (let i = -6; i < 6; i++) for (let j = -6; j < 6; j++) if (free(i * S, j * S)) { q.push([i, j]); seen.add(key(i, j)); break out; }
    while (q.length) { const [i, j] = q.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = key(i + a, j + b); if (!seen.has(k) && free((i + a) * S, (j + b) * S)) { seen.add(k); q.push([i + a, j + b]); } } } const rooms = new Set([...seen].map(k => H.roomOf(B, ...k.split(',').map(v => v * S)))); assert.equal(rooms.size, 5, `${size} ${seed} ${[...rooms]}`); }
});
test('아무렇게나 걸어도 저택 안에 머물고, 벽을 뚫지 않는다', () => {
  for (const size of [0, 1, 2]) for (const spook of [0, 1, 2]) { const rd = RD({ size }), B = H.houseOf(rd), [x, z] = H.startSpot(rd), b = Object.assign(newBody(x, z), { spook, form: -1 }); let q = 7 + size, ix = 0, iz = 0, bad = 0; const r = () => (q = (q * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 60 * 40; i++) { if (i % 40 === 0) { const a = r() * 6.28; ix = Math.cos(a); iz = Math.sin(a); } step(b, { x: ix, z: iz, dash: i % 70 === 0, jump: i % 97 === 0 }, rd, 20000 + i * 17, 1 / 60); b.ev.length = 0; b.dizzy = 0; assert.ok(Math.abs(b.x) < B.X && Math.abs(b.z) < B.Z); if (!inside(B, b.x, b.z, .15)) bad++; } assert.ok(bad < 40, `${size} ${spook} ${bad}`); }
});
test('숨는 시간에 술래는 못 움직이고, 변신하면 느려지며, 점프로 변신을 푼다', () => {
  const rd = RD(), g = Object.assign(newBody(0, 3), { spook: 1, form: -1 }); walk(g, rd, 1000, 1000, { x: 1 }); assert.ok(Math.abs(g.x) < .05); walk(g, rd, H.HIDE + 100, 600, { x: 1 }); assert.ok(g.x > 1);
  const far = form => { const b = Object.assign(newBody(-2, 3.4), { spook: 0, form }); walk(b, rd, 1000, 500, { x: 1 }); return b.x + 2; }; assert.ok(far(0) < far(-1) * .7); const b = Object.assign(newBody(0, 3), { spook: 0, form: 2 }); walk(b, rd, 1000, 100, { jump: true }); assert.ok(b.pop); assert.ok(b.y < .1, '변신한 채로는 못 뛴다');
});
test('등불은 벽과 큰 가구에 막히고, 덮치기는 가까운 앞쪽만 잡는다', () => {
  const rd = RD(), B = H.houseOf(rd), w = B.walls.find(w => w.hz > w.hx && w.hz > 1.5), s = { x: w.x - 2, z: w.z, r: Math.PI / 2 }; assert.ok(H.ray(B, s.x, s.z, s.r, 9) < 2.1); assert.ok(!H.inBeam(B, H.beamOf(rd, true), s, w.x + 2, w.z)); assert.ok(!H.clear(B, w.x - 2, w.z, w.x + 2, w.z));
  const o = { x: 0, z: 3, r: 0 }; assert.ok(H.inBeam(B, H.beamOf(rd, true), o, 0, 5.5)); assert.ok(!H.inBeam(B, H.beamOf(rd, true), o, 0, .5), '뒤는 안 비친다'); const g = Object.assign(newBody(0, 3), { spook: 1, r: 0 }), l = [{ id: 2, x: 0, z: 4.3 }, { id: 3, x: 0, z: 1, spook: 0 }]; assert.equal(H.catches(g, l, 1)?.id, 2); assert.ok(!H.catches(g, [{ id: 3, x: 0, z: -4 }], 1)); assert.ok(!H.catches(g, [{ id: 3, x: 0, z: 4, spook: 2 }], 1));
  const p = B.props.find(p => p.room === 0 && B.props.every(q => q === p || Math.hypot(q.x - p.x, q.z - p.z) > 2.6) && inside(B, p.x, p.z + 2.6, .7)); const k = Object.assign(newBody(p.x, p.z + 2.6), { spook: 1, form: -1, r: Math.PI }); walk(k, rd, 20000, 700, t => ({ z: -1, dash: t === 0 })); assert.equal(k.knock, p.i, '진짜 물건을 덮치면 헛잡은 것이다');
});
test('한 문제의 흐름: 변신, 사탕, 들킴, 점수', () => {
  const r = mk({ count: 5, first: false, bots: 0 }), { g } = r; for (const c of ['a', 'b', 'c', 'd', 'e', 'f']) { g.attach(c); g.onMsg(c, { t: 'join', play: true, host: c === 'a', token: c }); } g.onMsg('a', { t: 'start' }); const P = [...g.players.values()], q = g.qs[0]; until(r, 'think'); P.forEach((p, i) => g.onMsg(p.cid, { t: 'ans', i: i % 2 ? q.a : (q.a + 1) % q.c.length })); until(r, 'run');
  const S = P.filter(p => p.spook === 1), M = P.filter(p => !p.spook); assert.equal(S.length, 1); for (const p of P) assert.equal(p.left, H.chargesFor(p.good)); assert.deepEqual(Object.keys(g.rd.at0).length, 6); const [s] = S, [m, n, o] = M, at = (p, x, z) => g.onMsg(p.cid, { t: 'm', p: [x * 100, 0, z * 100, 0, 0] });
  const L = m.left; for (let i = 0; i < 6; i++) g.onMsg(m.cid, { t: 'morph', k: i }); assert.equal(sent(r, 'morph').length, L, '정해진 만큼만 변신한다'); g.onMsg(m.cid, { t: 'morph', k: -1 }); assert.equal(m.form, -1); g.onMsg(s.cid, { t: 'morph', k: 1 }); assert.equal(s.form, -1); for (const k of [99, 'x', {}, -5]) g.onMsg(n.cid, { t: 'morph', k });
  const c = H.houseOf(g.rd).sweets; Object.assign(n, { x: c[0][0], z: c[0][1] }); g.onMsg(n.cid, { t: 'candy', i: 0 }); g.onMsg(n.cid, { t: 'candy', i: 0 }); g.onMsg(n.cid, { t: 'candy', i: 9999 }); assert.equal(n.sweets, 1);
  Object.assign(s, { x: 0, z: 3 }); Object.assign(m, { x: 1, z: 3 }); g.onMsg(s.cid, { t: 'nab', id: m.id }); assert.equal(m.spook, 0, '세는 동안에는 못 잡는다'); r.run(H.HIDE); g.onMsg(n.cid, { t: 'nab', id: m.id }); assert.equal(m.spook, 0, '숨는 사람은 못 잡는다'); Object.assign(m, { x: 12, z: 3 }); g.onMsg(s.cid, { t: 'nab', id: m.id }); assert.equal(m.spook, 0, '멀면 못 잡는다'); Object.assign(m, { x: 1, z: 3 }); g.onMsg(s.cid, { t: 'nab', id: m.id }); assert.equal(m.spook, 2); assert.equal(sent(r, 'nab')[0].left, 4); Object.assign(o, { x: 1, z: 3 }); g.onMsg(m.cid, { t: 'nab', id: o.id }); assert.equal(o.spook, 0, '변하는 동안에는 못 잡는다'); r.run(H.FLIP + 100); g.onMsg(m.cid, { t: 'nab', id: o.id }); assert.equal(o.spook, 2);
  g.attach('z'); g.onMsg('z', { t: 'join', play: true, token: 'z' }); assert.equal([...g.players.values()].pop().spook, 2); until(r, 'rest'); assert.equal(g.rd.stay, 3); assert.equal(g.rd.live[n.id][5], 1); assert.equal(g.rd.live[n.id][4], 1); assert.equal(g.rd.live[s.id][3], 1); assert.ok(g.rd.live[n.id][0] > g.rd.live[m.id][0]); assert.ok(Object.values(g.rd.live).every(l => l[0] >= 0 && l[0] <= 90));
});
test('모두 들키면 일찍 끝나고, 술래가 나가면 다른 말랑이가 이어받는다', () => {
  const r = mk({ count: 5, first: false }), { g } = r; for (const c of ['a', 'b', 'c', 'd', 'e', 'f']) { g.attach(c); g.onMsg(c, { t: 'join', play: true, host: c === 'a', token: c }); } g.onMsg('a', { t: 'start' }); until(r, 'run'); const P = [...g.players.values()]; r.run(H.HIDE + 100); const s = P.find(p => p.spook === 1); g.detach?.(s.cid); s.gone = true; r.run(200); const t = P.filter(p => p.spook && !p.gone); assert.equal(t.length, 1);
  r.run(H.FLIP + 200); for (const p of P) if (!p.spook) { Object.assign(p, { x: t[0].x, z: t[0].z }); g.onMsg(t[0].cid, { t: 'nab', id: p.id }); r.run(400); } assert.ok(P.every(p => p.spook)); r.run(2600); assert.equal(g.rd.phase, 'rest'); assert.equal(g.rd.stay, 0);
});
test('로봇들이 모든 규칙에서 끝까지 놀고, 아슬아슬하게 들킨다', () => {
  for (const bots of [6, 12, 24]) { const r = mk({ bots, count: 10, time: 12 }), { g } = r; g.attach('h'); g.onMsg('h', { t: 'join', host: true }); g.onMsg('h', { t: 'start' }); let n = 0; const st = [], seen = new Set();
    while (g.rd.phase !== 'end') { const p0 = g.rd.phase; r.run(100); assert.ok(++n < 9000); if (g.rd.phase === 'run') { const B = H.houseOf(g.rd); for (const p of g.players.values()) assert.ok(Math.abs(p.x) < B.X && Math.abs(p.z) < B.Z && Number.isFinite(p.x)); } if (g.rd.phase === 'rest' && p0 === 'run') { st.push(g.rd.stay / g.rd.from); seen.add(g.rd.gimmick); } }
    const avg = st.reduce((a, b) => a + b) / st.length; if (process.env.SHOW) console.log(bots, avg.toFixed(2), st.map(v => v.toFixed(1)).join(' ')); assert.equal(st.length, 10); assert.equal(seen.size, 6); assert.ok(avg > .05 && avg < .8, `${bots}: ${avg}`); assert.ok([...g.players.values()].every(p => p.score > 0)); }
});
test('설정과 다른 맵으로 옮기기', () => {
  assert.equal(cleanSettings({ map: 'hide', mode: 'survive', first: false }).mode, 'score'); assert.equal(gimmickOf({ map: 'hide', gimmick: 'dark' }).name, '촛불이 꺼졌다'); const r = mk({ count: 5, bots: 8 }), { g } = r; g.attach('a'); g.onMsg('a', { t: 'join', play: true, host: true, token: 'a' }); g.onMsg('a', { t: 'start' }); until(r, 'rest'); g.onMsg('a', { t: 'set', settings: { ...g.settings, map: 'floor' } }); r.run(1000);
});

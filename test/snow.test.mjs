import test from 'node:test'; import assert from 'node:assert/strict';
import * as S from '../public/js/core/snow.js';
import { GameRoom, cleanSettings, gimmickOf } from '../public/js/core/game.js';
import { newBody, step } from '../public/js/core/physics.js';
const mk = s => { let now = 1e6; const out = [], g = new GameRoom({ send: (c, m) => out.push([c, m]), now: () => now, settings: { map: 'snow', ...s } }); return { g, out, now: () => now, run(ms) { for (let i = 0; i < ms; i += 100) { now += 100; g.tick(); } } }; };
const until = (r, ph) => { let n = 0; while (r.g.rd.phase !== ph) { r.run(100); assert.ok(++n < 9000, ph + ' 단계가 오지 않음'); } };
const RD = o => ({ map: 'snow', n: 2, total: 10, n2: 4, size: 2, gimmick: 'none', seed: 5, phase: 'run', runAt: 0, runEnd: S.RUN, ...o });
const sent = (r, t) => r.out.filter(x => x[1].t === t).map(x => x[1]);

test('마당은 사람이 많을수록 넓고, 두 편에게 똑같으며, 물건이 겹치지 않는다', () => {
  assert.deepEqual([1, 8, 9, 16, 17, 45].map(S.sizeFor), [0, 0, 1, 1, 2, 2]);
  for (const C of S.YARDS) {
    for (let x = -C.hx; x < C.hx; x += .37) for (let z = -C.hz; z < C.hz; z += .41) assert.ok(Math.abs(S.topAt(C, x, z) - S.topAt(C, -x, -z)) < 1e-6, '반 바퀴 돌려도 같다');
    const l = [...C.walls.map(w => ({ ...w, n: '눈벽' })), ...C.igloos.map(o => ({ ...o, n: '이글루' })), ...C.trees.map(o => ({ ...o, n: '나무' })), ...C.piles.map(o => ({ ...o, n: '눈 더미' })), ...C.kings.map(([x, z]) => ({ x, z, r: S.KING.r, n: '왕눈덩이' }))], pts = o => o.L ? [-1, -.5, 0, .5, 1].map(k => [o.x + o.c * o.L * k, o.z + o.s * o.L * k, o.t]) : [[o.x, o.z, o.r]];
    l.forEach((a, i) => { for (const [x, z, r] of pts(a)) assert.ok(Math.abs(x) + r < C.hx + .2 && Math.abs(z) + r < C.hz + .1, `${C.hx} ${a.n} 밖 ${x} ${z}`); l.slice(i + 1).forEach(b => { for (const [x, z, r] of pts(a)) for (const [u, v, q] of pts(b)) assert.ok(Math.hypot(x - u, z - v) > r + q + .55, `${C.hx}: ${a.n}(${a.x},${a.z})와 ${b.n}(${b.x},${b.z}) 사이가 좁다`); }); });
    for (const t of [0, 1]) for (let i = 0; i < 40; i++) { const [x, z] = S.homeSpot({ size: S.YARDS.indexOf(C) }, t); assert.ok(z * (t ? -1 : 1) > C.hz * .6 && S.free(C, x, z)); }
  }
});
test('아무리 뛰어다녀도 마당 밖이나 벽 속으로 가지 않고, 끼지 않는다', () => {
  for (const size of [0, 1, 2]) for (const gimmick of Object.keys(S.SNOW_GIMMICKS)) { const rd = RD({ size, gimmick }), C = S.YARDS[size], [x, z] = S.startSpot(rd), b = newBody(x, z); let q = 11 + size, far = 0; const r = () => (q = (q * 16807) % 2147483647) / 2147483647; let ix = 1, iz = 0;
    for (let i = 0; i < 60 * 30; i++) { if (i % 40 === 0) { const a = r() * 6.28; ix = Math.cos(a); iz = Math.sin(a); } const p = [b.x, b.z]; step(b, { x: ix, z: iz, jump: r() < .03, dash: r() < .02 }, rd, 1000 + i * 1000 / 60, 1 / 60); far += Math.hypot(b.x - p[0], b.z - p[1]); assert.ok(!b.swim && Number.isFinite(b.x + b.y + b.z)); assert.ok(Math.abs(b.x) < C.hx && Math.abs(b.z) < C.hz && b.y >= -.01 && b.y < 5, `${gimmick} ${b.x} ${b.y} ${b.z}`); if (b.y < .5) for (const w of C.walls) { const u = Math.max(-w.L, Math.min(w.L, (b.x - w.x) * w.c + (b.z - w.z) * w.s)); assert.ok(Math.hypot(b.x - w.x - w.c * u, b.z - w.z - w.s * u) > w.t + .1, '벽 속'); } } assert.ok(far > 90); }
});
test('눈벽 위로 뛰어오를 수 있고, 눈사람이 되면 못 움직인다', () => {
  const rd = RD(), w = S.YARDS[2].walls[0], b = newBody(w.x, w.z + 1.6); for (let i = 0; i < 50; i++) step(b, { x: 0, z: -1, jump: i === 1 }, rd, 1000 + i * 17, 1 / 60); assert.ok(b.y > 1 || b.z < w.z - .9, '벽을 넘는다'); const c = newBody(w.x, w.z + 1.6); for (let i = 0; i < 80; i++) step(c, { x: 0, z: -1 }, rd, 1000 + i * 17, 1 / 60); assert.ok(c.z > w.z + .8, '걸어서는 못 넘는다');
  const s = newBody(3, 0); s.snow = 9e9; for (let i = 0; i < 60; i++) step(s, { x: 1, z: 1, jump: true, dash: true }, rd, 1000 + i * 17, 1 / 60); assert.deepEqual([s.x, s.y, s.z], [3, 0, 0]);
});
test('눈덩이는 겨눈 곳에 떨어지고, 눈벽 뒤에 숨으면 막히며, 피하면 안 맞는다', () => {
  const C = S.YARDS[2], hit = (o, b) => { for (let t = 0; t < 1500; t += 50) if (S.strikes(o, t, t + 50, b)) return true; return false; };
  for (const d of [2, 5, 9, 14]) { const o = S.shot({ x: -4, y: 1, z: 0, r: Math.PI / 2, d, at: 0 }, { ...C, walls: [], igloos: [], trees: [] }), [x, y] = S.ballAt(o, d / S.SPEED * 1000); assert.ok(Math.abs(x + 4 - d) < .3 && Math.abs(y - .7) < .1, `${d}`); assert.ok(hit(o, { x: -4 + d, y: 0, z: 0 })); assert.ok(!hit(o, { x: -4 + d, y: 0, z: 2.4 }), '옆으로 피한다'); }
  const w = C.walls[4 * 0], me = { x: w.x, y: 0, z: w.z - 7 }, foe = { x: w.x, y: 0, z: w.z + 1.1 }; assert.ok(S.hidden(C, me, foe)); const o = S.shot({ x: me.x, y: 1, z: me.z, r: 0, d: 8.1, at: 0 }, C); assert.equal(o.how, 'wall'); assert.ok(!hit(o, foe)); assert.ok(!S.hidden(C, { x: 2, y: 0, z: 0 }, { x: -2, y: 0, z: 1 }));
  const big = S.shot({ x: 0, y: 1, z: 0, r: 0, d: 5, at: 0, big: 1 }, { ...C, walls: [], igloos: [], trees: [] }); assert.ok(hit(big, { x: 2, y: 0, z: 5.6 }), '큰 눈덩이는 둘레까지 퍼진다');
});
test('겨누기는 바라보는 쪽의 가까운 상대를 고르고, 우리 편과 눈사람은 겨누지 않는다', () => {
  const rd = RD(), me = { x: 0, y: 0, z: 2, r: Math.PI, team: 0 }, f = (id, x, z, o) => ({ id, x, y: 0, z, vx: 0, vz: 0, team: 1, ...o }); assert.equal(S.aim([f(1, 0, -4), f(2, 6, 2)], me, rd).id, 1); assert.equal(S.aim([f(1, 0, -4), f(2, 6, 2)], me, rd, Math.PI / 2).id, 2);
  assert.equal(S.aim([f(1, 0, -1, { team: 0 }), f(2, 0, -2, { out: true }), f(3, 0, 40)], me, rd), null); const q = S.aim([f(1, 0, -4, { vx: 6 })], me, rd); assert.ok(q.r < Math.PI && q.r > Math.PI / 2, '달리는 앞쪽을 겨눈다');
});
test('왕눈덩이는 민 쪽으로 끝까지 구르고 눈벽을 타고 넘는다', () => {
  for (const C of S.YARDS) for (let r = 0; r < 6.3; r += .37) { const k = { x: 0, z: 0, at: 0, go: 1, r }; const T = S.rollEnd(C, k); assert.ok(T > .5 && T < 4); let on = 0; for (let t = 1; t < 5000; t += 20) { const p = S.kingAt(C, k, t); if (p.on) { on++; assert.ok(Math.abs(p.x) < C.hx && Math.abs(p.z) < C.hz && p.y < 4); } } assert.ok(on > 20); }
  const C = S.YARDS[0], k = { x: 0, z: 0, at: 0, go: 1, r: 0 }; assert.ok(S.crushed(C, k, 300, { x: 0, y: 0, z: 3 })); assert.ok(!S.crushed(C, k, 300, { x: 4, y: 0, z: 3 })); assert.ok(!S.crushed(C, { ...k, go: 0 }, 300, { x: 0, y: 0, z: 0 }));
});
test('한 문제의 흐름: 편 나누기, 던지기, 눈사람, 구하기, 점수', () => {
  const r = mk({ count: 5, first: false }), { g } = r; assert.equal(g.settings.first, true); for (const c of ['a', 'b', 'c', 'd', 'e', 'f']) { g.attach(c); g.onMsg(c, { t: 'join', play: true, host: c === 'a', token: c }); } assert.equal([...g.players.values()].filter(p => p.bot).length, 0, '대기실에는 로봇이 없다'); g.onMsg('a', { t: 'start' });
  const l = [...g.players.values()]; assert.equal(l.length, 6, '여섯 명이면 로봇이 없다'); until(r, 'think'); const T = g.pubRd().team; assert.equal(Object.values(T).filter(t => t === 0).length, 3); const q = g.qs[0], red = l.filter(p => p.team === 0), blue = l.filter(p => p.team === 1), [A, A2] = red, [B, B2] = blue; g.onMsg(A.cid, { t: 'ans', i: q.a }); until(r, 'run');
  assert.equal(A.ammo, 8); assert.equal(B.ammo, 4); const at = (p, x, z) => g.onMsg(p.cid, { t: 'm', p: [x * 100, 0, z * 100, 0, 0] }), thr = (p, r, d) => g.onMsg(p.cid, { t: 'thr', x: p.x, y: 1, z: p.z, r, d, at: r.now?.() }); at(A, 2, 3); at(B, 2, -3); at(A2, -8, 9); at(B2, -8, -9); thr(A, Math.PI, 6); assert.equal(sent(r, 'sb').length, 0, '준비 시간에는 못 던진다');
  r.run(S.READY); thr(A, Math.PI, 6); thr(A, Math.PI, 6); assert.equal(sent(r, 'sb').length, 1, '너무 빨리 못 던진다'); const o = sent(r, 'sb')[0]; g.onMsg(A2.cid, { t: 'ouch', i: o.i }); assert.equal(sent(r, 'snowed').length, 0, '우리 편은 안 맞는다'); g.onMsg(B.cid, { t: 'ouch', i: o.i }); g.onMsg(B.cid, { t: 'ouch', i: o.i }); assert.equal(sent(r, 'snowed').length, 1); assert.deepEqual(g.rd.sum, [1, 0]); assert.equal(A.hits, 1); assert.ok(g.pubRd().out[B.id] > r.now());
  thr(B, 0, 6); assert.equal(sent(r, 'sb').length, 1, '눈사람은 못 던진다'); r.run(500); assert.equal(sent(r, 'freed').length, 0); at(B2, 2.5, -3.5); r.run(200); assert.deepEqual([sent(r, 'freed')[0].id, sent(r, 'freed')[0].by], [B.id, B2.id]); assert.equal(B2.saves, 1);
  thr(A, Math.PI, 6); g.onMsg(B.cid, { t: 'ouch', i: sent(r, 'sb')[1].i }); assert.equal(g.rd.sum[0], 1, '막 풀려난 말랑이는 봐준다'); at(B2, -9, -9); r.run(S.SAFE + 200); thr(A, Math.PI, 6); g.onMsg(B.cid, { t: 'ouch', i: sent(r, 'sb')[2].i }); assert.equal(g.rd.sum[0], 2); r.run(S.FROZEN + 100); assert.deepEqual([sent(r, 'freed')[1].id, sent(r, 'freed')[1].by], [B.id, 0], '혼자서도 때가 되면 풀린다');
  for (const m of [{ t: 'thr' }, { t: 'thr', x: 'a', y: 1, z: 1, r: 1, d: 1 }, { t: 'thr', x: 30, y: 1, z: 1, r: 1, d: 1 }, { t: 'ouch', i: 99 }, { t: 'ouch', k: 99 }, { t: 'king', i: 99, r: 0 }]) g.onMsg('a', m); assert.equal(sent(r, 'sb').length, 3);
  g.attach('z'); g.onMsg('z', { t: 'join', play: true, token: 'z' }); const Z = [...g.players.values()].pop(), w = r.out.filter(x => x[0] === 'z' && x[1].t === 'welcome')[0][1]; assert.ok(Z.team === 0 || Z.team === 1); assert.equal(w.players.find(p => p.id === Z.id).team, Z.team); assert.equal(w.rd.sum[0], 2);
  while (!g.rd.kings.length) r.run(100); r.run(3000); const k = g.rd.kings[0]; at(A, k.x, k.z + 2); g.onMsg(A.cid, { t: 'king', i: k.i, r: Math.PI }); assert.ok(k.go); g.onMsg(B.cid, { t: 'ouch', k: k.i }); assert.equal(g.rd.sum[0], 3); g.onMsg(A2.cid, { t: 'ouch', k: k.i }); assert.deepEqual(g.rd.sum, [3, 0]);
  until(r, 'rest'); assert.equal(g.rd.side, 0); assert.equal(g.rd.mvp, A.id); assert.deepEqual(g.rd.live[A.id].slice(2), [3, 0]); assert.equal(g.rd.live[A.id][0], 48); assert.equal(g.rd.live[B2.id][0], 6); assert.ok(g.rd.win.includes(A2.id) && !g.rd.win.includes(B.id)); const T0 = { ...T }; until(r, 'think'); for (const p of l) assert.equal(p.team, T0[p.id], '편은 한 판 내내 같다');
});
test('혼자 들어와도 두 편이 되고, 다른 맵으로 가면 로봇이 돌아간다', () => {
  const r = mk({ count: 5, bots: 0 }), { g } = r; g.attach('a'); g.onMsg('a', { t: 'join', play: true, host: true, token: 'a' }); g.onMsg('a', { t: 'start' }); assert.equal(g.players.size, 6); until(r, 'run'); r.run(3000); g.onMsg('a', { t: 'lobby' }); g.onMsg('a', { t: 'settings', s: { ...g.settings, map: 'floor' } }); assert.equal(g.players.size, 1); assert.equal([...g.players.values()].map(p => g.pub(p).team)[0], undefined);
});
test('로봇들이 모든 규칙에서 끝까지 놀고, 알맞게 맞고 구한다', () => {
  for (const bots of [8, 24]) { const r = mk({ bots, count: 10, time: 12 }), { g } = r; g.attach('h'); g.onMsg('h', { t: 'join', host: true }); g.onMsg('h', { t: 'start' }); let n = 0; const st = [], seen = new Set();
    while (g.rd.phase !== 'end') { const p0 = g.rd.phase; r.run(100); assert.ok(++n < 9000); if (p0 === 'run' && g.rd.phase === 'rest') { seen.add(g.rd.gimmick); st.push([g.rd.gimmick, ...g.rd.sum, sent(r, 'freed').filter(m => m.by).length, sent(r, 'sb').length, sent(r, 'king').filter(m => m.k.go).length]); const C = S.yardOf(g.rd); for (const p of g.players.values()) { assert.ok(Math.abs(p.x) < C.hx && Math.abs(p.z) < C.hz); assert.ok(g.rd.live[p.id][0] <= 90); } } if (p0 !== g.rd.phase) r.out.length = 0; }
    if (process.env.SHOW) console.log(bots, st.map(s => s.join(' ')).join('\n')); const avg = i => st.reduce((a, s) => a + s[i], 0) / st.length, k = avg(1) + avg(2); assert.equal(seen.size, 6); assert.ok(k > bots * .5 && k < bots * 4, '맞힌 수 ' + k); assert.ok(avg(3) > 1, '구한 수 ' + avg(3)); assert.ok(st.find(s => s[0] === 'king')[5] >= 2, '왕눈덩이'); }
});
test('맵 설정과 안내 문구', () => { const s = cleanSettings({ map: 'snow', mode: 'survive', first: false }); assert.equal(s.mode, 'score'); assert.equal(s.first, true); for (const gimmick in S.SNOW_GIMMICKS) assert.ok(gimmickOf({ map: 'snow', gimmick }).tip); assert.equal(S.points(30, 9, 1), 90); });

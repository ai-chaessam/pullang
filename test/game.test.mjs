import test from 'node:test'; import assert from 'node:assert/strict';
import { LAYOUTS, tileAt, fallTime } from '../public/js/core/layout.js';
import { GameRoom, cleanSettings, cleanName } from '../public/js/core/game.js';

const mk = s => { let now = 1e6; const out = []; const g = new GameRoom({ send: (c, m) => out.push([c, m]), now: () => now, settings: s }); return { g, out, run(ms) { for (let i = 0; i < ms; i += 100) { now += 100; g.tick(); } } }; };
const until = (r, ph) => { let n = 0; while (r.g.rd.phase !== ph) { r.run(100); assert.ok(++n < 9000, ph + ' 단계가 오지 않음'); } };
const go = (r, cid, k) => { const L = LAYOUTS[r.g.rd.n2], c = L.centers[k] || { x: 0, z: 0 }; r.g.onMsg(cid, { t: 'm', p: [Math.round(c.x * 100), 0, Math.round(c.z * 100), 0, 0] }); };

for (const n of [2, 3, 4]) test(`보기 ${n}개 섬 모양`, () => {
  const L = LAYOUTS[n]; assert.equal(L.centers.length, n);
  L.tiles.forEach((t, i) => assert.equal(tileAt(L, t.x + .3, t.z - .3), i)); assert.equal(tileAt(L, 0, 40), -1);
  const by = L.centers.map((_, k) => L.tiles.filter(t => t.zone === k).length); assert.ok(Math.max(...by) / Math.min(...by) < 1.1, '섬 크기 ' + by);
  // 가운데에서 모든 섬으로 걸어갈 수 있고, 가운데가 떨어지면 섬끼리 끊긴다
  const near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z) < 1.8;
  const reach = (from, ok) => { const seen = new Set([from]), st = [from]; while (st.length) { const a = st.pop(); for (const b of L.tiles) if (ok(b) && !seen.has(b) && near(a, b)) { seen.add(b); st.push(b); } } return seen; };
  assert.equal(reach(L.tiles.find(t => t.zone < 0), () => true).size, L.tiles.length);
  for (let k = 0; k < n; k++) for (const t of reach(L.tiles.find(t => t.zone === k), t => t.zone >= 0)) assert.equal(t.zone, k, '섬끼리 붙어 있음');
  const rd = { phase: 'lock', n2: n, decideAt: 0, lockAt: 100, gimmick: 'none', seed: 1 }; L.tiles.forEach((t, i) => assert.equal(fallTime(i, rd) < 400, t.zone < 0));
});
test('로봇만으로 한 판이 끝까지 돈다', () => { const r = mk({ bots: 20, count: 20, time: 12 }), { g, out } = r; g.attach('h'); g.onMsg('h', { t: 'join', host: true }); g.onMsg('h', { t: 'start' }); until(r, 'end');
  assert.equal(g.end.rank.length, 20); assert.ok(g.end.rank[0].score >= g.end.rank[19].score); assert.equal(g.end.hist.length, 20);
  const acc = g.end.hist.reduce((s, h) => s + h.okAll / h.nAll, 0) / 20; assert.ok(acc > .4 && acc < .95, 'acc ' + acc);
  assert.ok(new Set(g.qs.map(q => q.c.length)).size > 1, '보기 수가 섞여 나와야 한다');
  for (const [, m] of out) if (m.t === 'rd' && m.rd.phase !== 'reveal') { assert.equal(m.rd.answer, undefined, '정답이 미리 새면 안 된다'); assert.equal(m.rd.why, undefined); } });
test('마지막에 선 자리로 정답을 매긴다', () => { const r = mk({ count: 5, time: 12 }), { g } = r; g.attach('a'); g.onMsg('a', { t: 'join', host: true, play: true, name: '가', token: 't' }); g.onMsg('a', { t: 'start' });
  until(r, 'decide'); const q = g.qs[0]; go(r, 'a', (q.a + 1) % q.c.length); r.run(5000); go(r, 'a', q.a); until(r, 'reveal'); assert.equal([...g.players.values()][0].score, 100); assert.equal(g.count.by[q.a], 1);
  until(r, 'decide'); go(r, 'a', -1); until(r, 'reveal'); assert.equal([...g.players.values()][0].score, 100, '가운데에 있으면 점수가 없다'); });
test('서바이벌: 틀리면 유령, 두 번 이어 맞히면 부활', () => { const r = mk({ bots: 1, count: 5, time: 12, mode: 'survive' }), { g } = r; g.attach('a'); g.onMsg('a', { t: 'join', host: true, play: true, name: '가' }); g.onMsg('a', { t: 'start' });
  const me = [...g.players.values()].find(p => !p.bot), bot = [...g.players.values()].find(p => p.bot), gh = [];
  for (const ok of [0, 1, 1]) { until(r, 'decide'); const q = g.qs[g.qi]; go(r, 'a', ok ? q.a : (q.a + 1) % q.c.length); until(r, 'lock'); bot.body.side = bot.side = q.a; until(r, 'reveal'); gh.push(me.ghost); } assert.deepEqual(gh, [true, true, false]); });
test('다시 들어오면 점수가 이어진다', () => { const { g, run } = mk({ count: 5 }); g.attach('a'); g.onMsg('a', { t: 'join', play: true, host: true, name: '가', token: 'tok' }); g.onMsg('a', { t: 'start' }); run(4000); [...g.players.values()][0].score = 300; g.detach('a'); g.attach('b'); g.onMsg('b', { t: 'join', play: true, token: 'tok', name: '가' }); assert.equal(g.players.size, 1); assert.equal([...g.players.values()][0].score, 300); });
test('학생은 시작하거나 설정을 바꿀 수 없다', () => { const { g } = mk({}); g.attach('a'); g.onMsg('a', { t: 'join', play: true, name: '가' }); g.onMsg('a', { t: 'start' }); g.onMsg('a', { t: 'settings', s: { bots: 30 } }); assert.equal(g.rd.phase, 'lobby'); assert.equal(g.settings.bots, 0); });
test('이름과 설정 다듬기', () => { assert.equal(cleanName('  <b>철수</b> ', 'mochi'), 'b철수/b'); assert.match(cleanName('병 신', 'mochi'), /찹쌀떡$/); const s = cleanSettings({ count: 999, bots: 99, units: ['zz', 'constructor', '6-1-4'] }); assert.equal(s.bots, 30); assert.deepEqual(s.units, ['6-1-4']); });

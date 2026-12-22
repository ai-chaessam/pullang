import test from 'node:test'; import assert from 'node:assert/strict';
import { TILES, tileAt, fallTime } from '../public/js/core/layout.js';
import { PACKS, parseCustom, pickQuestions } from '../public/js/core/questions.js';
import { GameRoom, cleanSettings, cleanName } from '../public/js/core/game.js';

const mk = s => { let now = 1e6; const out = []; const g = new GameRoom({ send: (c, m) => out.push([c, m]), now: () => now, settings: s }); return { g, out, run(ms) { for (let i = 0; i < ms; i += 100) { now += 100; g.tick(); } }, t: () => now }; };

test('바닥 좌표 찾기', () => { TILES.forEach((t, i) => assert.equal(tileAt(t.x + .3, t.z - .3), i)); assert.equal(tileAt(0, 12), -1);
  assert.equal(TILES.filter(t => t.zone === 'O').length, TILES.filter(t => t.zone === 'X').length); });
test('문제 자료 검사', () => { const seen = new Set(); for (const p of PACKS) { assert.ok(p.q.length >= 20, p.id); assert.ok(p.q.filter(q => q[3] === 1).length >= 10, p.id + ' 쉬운 문제 수'); for (const q of p.q) { assert.equal(q.length, 4); assert.ok(q[0].length <= 50, q[0]); assert.ok(q[2].length <= 45, q[2]); assert.ok(!seen.has(q[0])); seen.add(q[0]); } } });
test('직접 쓴 문제 읽기', () => { const r = parseCustom('우리 반은 25명이다 / O / 맞아요\n급식은 1시다 / x\n이상한 줄'); assert.deepEqual(r[0], ['우리 반은 25명이다', 1, '맞아요', 1]); assert.equal(r[1][1], 0); assert.ok(r[2].bad); });
test('O와 X가 고르게 나온다', () => { for (let i = 0; i < 50; i++) { const q = pickQuestions({ packs: ['safe', 'word'], easy: true, count: 10 }); assert.equal(q.length, 10); const o = q.filter(x => x[1]).length; assert.ok(o >= 4 && o <= 6); } });
test('로봇만으로 한 판이 끝까지 돈다', () => { const { g, out, run } = mk({ bots: 20, count: 5, time: 9 }); g.attach('h'); g.onMsg('h', { t: 'join', host: true }); g.onMsg('h', { t: 'start' }); run(5 * 24000);
  assert.equal(g.rd.phase, 'end'); assert.equal(g.end.rank.length, 20); assert.ok(g.end.rank[0].score >= g.end.rank[19].score); assert.equal(g.end.hist.length, 5);
  const acc = g.end.hist.reduce((s, h) => s + h.okAll / h.nAll, 0) / 5; assert.ok(acc > .35 && acc < .95, 'acc ' + acc);
  for (const [, m] of out) if (m.t === 'rd' && m.rd.phase !== 'reveal') assert.equal(m.rd.answer, undefined, '정답이 미리 새면 안 된다'); });
test('사람의 자리로 정답을 매긴다', () => { const { g, run } = mk({ bots: 0, count: 5, time: 9 }); g.attach('a'); g.onMsg('a', { t: 'join', host: true, play: true, name: '가', token: 't' }); g.onMsg('a', { t: 'start' });
  run(3700); const ans = g.qs[0][1]; g.onMsg('a', { t: 'm', p: [ans ? -940 : 940, 0, 0, 0, 0] }); run(9500); g.onMsg('a', { t: 'm', p: [ans ? 940 : -940, 0, 0, 0, 0] }); run(2500);
  assert.equal(g.rd.phase, 'reveal'); assert.equal([...g.players.values()][0].score, 100); });
test('서바이벌: 틀리면 유령, 두 번 이어 맞히면 부활', () => { const { g, run } = mk({ bots: 1, count: 5, time: 9, mode: 'survive' }); g.attach('a'); g.onMsg('a', { t: 'join', host: true, play: true, name: '가' }); g.onMsg('a', { t: 'start' }); const me = [...g.players.values()].find(p => !p.bot);
  const rounds = [0, 1, 1]; const gh = []; for (const ok of rounds) { while (g.rd.phase !== 'decide') run(100); const s = (g.qs[g.qi][1] ? -1 : 1) * (ok ? 1 : -1); g.onMsg('a', { t: 'm', p: [s * 940, 0, 0, 0, 0] }); const bot = [...g.players.values()].find(p => p.bot); while (g.rd.phase !== 'lock') run(100); bot.body.side = bot.side = g.qs[g.qi][1] ? 'O' : 'X'; while (g.rd.phase !== 'reveal') run(100); gh.push(me.ghost); } assert.deepEqual(gh, [true, true, false]); });
test('다시 들어오면 점수가 이어진다', () => { const { g, run } = mk({ count: 5, time: 9 }); g.attach('a'); g.onMsg('a', { t: 'join', play: true, host: true, name: '가', token: 'tok' }); g.onMsg('a', { t: 'start' }); run(4000); [...g.players.values()][0].score = 300; g.detach('a'); g.attach('b'); g.onMsg('b', { t: 'join', play: true, token: 'tok', name: '가' }); assert.equal(g.players.size, 1); assert.equal([...g.players.values()][0].score, 300); });
test('학생은 시작하거나 설정을 바꿀 수 없다', () => { const { g } = mk({}); g.attach('a'); g.onMsg('a', { t: 'join', play: true, name: '가' }); g.onMsg('a', { t: 'start' }); g.onMsg('a', { t: 'settings', s: { bots: 30 } }); assert.equal(g.rd.phase, 'lobby'); assert.equal(g.settings.bots, 0); });
test('이름과 설정 다듬기', () => { assert.equal(cleanName('  <b>철수</b> ', 'bear'), 'b철수/b'); assert.match(cleanName('병 신', 'bear'), /곰$/); assert.equal(cleanSettings({ count: 999, bots: 99, packs: ['zz'] }).bots, 30); });
test('잠기면 가운데 다리가 떨어진다', () => { const i = TILES.findIndex(t => t.zone === 'M'); const rd = { phase: 'lock', decideAt: 0, lockAt: 100, gimmick: 'none', seed: 1 }; assert.ok(fallTime(i, rd) < 400); });

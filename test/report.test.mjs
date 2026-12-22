import test from 'node:test'; import assert from 'node:assert/strict';
import { GameRoom, cleanSettings } from '../public/js/core/game.js';
import { UNITS, build, pickQuestions } from '../public/js/core/bank.js';
import { STANDARDS } from '../public/js/core/standards.js';
import { questionStats, hardOnes, typesOf, standards, csvOf, mark } from '../public/js/core/report.js';
import { verifyGoogle } from '../src/auth.js';

const mk = s => { let now = 1e6; const out = [], rep = []; const g = new GameRoom({ send: (c, m) => out.push([c, m]), now: () => now, settings: { count: 5, time: 12, ...s }, report: r => rep.push(r) }); return { g, out, rep, run(ms) { for (let i = 0; i < ms; i += 100) { now += 100; g.tick(); } } }; };
const until = (r, ph) => { let n = 0; while (r.g.rd.phase !== ph) { r.run(100); assert.ok(++n < 9000, ph + ' 단계가 오지 않음'); } };
const come = (g, c, sid) => { g.attach(c); g.onMsg(c, { t: 'join', play: true, sid, token: 's' + sid, no: sid, name: '학생' + sid }); };
const P = (g, sid) => [...g.players.values()].find(p => p.sid === sid);

test('먼저 고른 답이 기록되고, 친구를 따라 뛴 것은 정답으로 치지 않는다', () => {
  const r = mk(), { g } = r; g.attach('h'); g.onMsg('h', { t: 'join', host: true }); come(g, 'a', 1); come(g, 'b', 2); g.onMsg('h', { t: 'start' });
  until(r, 'think'); const q = g.qs[0]; r.run(2000); g.onMsg('a', { t: 'ans', i: q.a }); g.onMsg('b', { t: 'ans', i: 99 }); assert.equal(P(g, 2).ans, -1);
  r.run(1000); g.onMsg('b', { t: 'ans', i: (q.a + 1) % q.c.length }); r.run(1400); assert.equal(g.rd.phase, 'decide', '모두 고르면 일찍 뛴다');
  g.onMsg('a', { t: 'ans', i: 0 }); g.onMsg('b', { t: 'ans', i: q.a }); P(g, 1).side = -1; P(g, 2).side = q.a; until(r, 'reveal');
  assert.equal(P(g, 1).score, 50); assert.equal(P(g, 2).score, 100); assert.equal(P(g, 1).correct, 1); assert.equal(P(g, 2).correct, 0); assert.equal(g.hist[0].ok, 1);
  until(r, 'end'); assert.equal(r.rep.length, 1); const [a, b] = r.rep[0].rows; assert.deepEqual([a.ok, b.ok], [1, 0]); assert.equal(a.ans.length, 5); assert.ok(a.ans[0][1] >= 1900 && a.ans[0][1] <= 2200); assert.equal(b.ans[1][0], -1);
  for (const [, m] of r.out) if (m.t === 'rd' && ['think', 'decide', 'lock'].includes(m.rd.phase)) assert.equal(m.rd.answer, undefined);
});
test('중간에 멈춰도 푼 데까지 저장하고, 나갔다 온 학생은 이어진다', () => {
  const r = mk(), { g } = r; g.attach('h'); g.onMsg('h', { t: 'join', host: true }); come(g, 'a', 1); g.onMsg('h', { t: 'start' });
  until(r, 'think'); g.onMsg('a', { t: 'ans', i: g.qs[0].a }); until(r, 'reveal'); g.detach('a'); g.remove(P(g, 1).id); until(r, 'think'); come(g, 'a2', 1); assert.equal(P(g, 1).correct, 1); until(r, 'reveal');
  g.onMsg('h', { t: 'lobby' }); assert.equal(r.rep.length, 1); assert.equal(r.rep[0].total, 2); assert.deepEqual(r.rep[0].rows.map(x => x.ok), [1]); g.leave(); assert.equal(r.rep.length, 1, '두 번 저장하지 않는다');
});
test('같은 학생이 두 기기로 들어오면 새 기기만 남는다', () => { const { g, out } = mk(); come(g, 'a', 1); come(g, 'b', 1); assert.equal(g.players.size, 1); assert.ok(out.some(([c, m]) => c === 'a' && m.t === 'moved')); g.detach('a'); assert.equal(g.players.size, 1); });
test('반 수업에서는 답 먼저 고르기를 끌 수 없다', () => { const { g } = mk(); g.attach('h'); g.onMsg('h', { t: 'join', host: true }); g.onMsg('h', { t: 'settings', s: { first: false } }); assert.equal(g.settings.first, true); assert.equal(cleanSettings({ first: false }).first, false); });
test('틀린 유형만 다시 낸다', () => { const types = [['5-2-1', 0], ['6-1-4', 1]], s = cleanSettings({ types: [...types, ['zz', 0], ['5-2-1', 99], 'x'], count: 5 }); assert.deepEqual(s.types, types); const l = pickQuestions(s); assert.equal(l.length, 5); for (const q of l) assert.ok(types.some(([u, i]) => q.unit === u && q.i === i)); });
test('리포트 계산', () => {
  const qs = [{ q: '{1/2}은?', c: ['1', '2', '3', '4'], a: 0, unit: '5-2-1', i: 0, code: 'A', why: '' }, { q: '=B?', c: ['O', 'X'], a: 1, unit: '5-2-1', i: 1, code: 'B', why: '' }], rows = [{ no: 1, nick: '=1+1', ok: 1, ans: [[0, 1], [0, 1]] }, { no: 2, nick: 'b', ok: 0, ans: [[2, 1], [-1, 0]] }, { no: 3, nick: 'c', ok: 0, ans: [[2, 1], null] }];
  const st = questionStats(qs, rows); assert.deepEqual(st.map(q => [q.n, q.ok, q.none]), [[3, 1, 0], [2, 0, 1]]); assert.deepEqual(st[0].miss, { i: 2, n: 2 }); assert.deepEqual(typesOf(hardOnes(st)), [['5-2-1', 1], ['5-2-1', 0]]);
  assert.deepEqual(['O', 'X', '-', ''], [[0, 1], [1, 1], [-1, 0], null].map(x => mark(x, qs[0]))); const s = standards([{ qs, ans: rows[0].ans }]); assert.deepEqual(s.map(x => [x.code, x.ok, x.n]), [['B', 0, 1], ['A', 1, 1]]);
  const csv = csvOf({ qs, rows }, n => '이름' + n); assert.ok(csv.includes("이름1,'=1+1,1,2,O,X")); assert.ok(csv.includes('1/2은?')); assert.ok(csv.includes("'=B?"));
});
test('모든 문제의 성취기준에 이름이 있다', () => { for (const u of UNITS) u.t.forEach((_, i) => { const q = build(u, i); assert.ok(STANDARDS[q.code], q.code); assert.equal(q.i, i); }); });
test('구글 증표는 서명, 받는 곳, 기한이 모두 맞아야 한다', async () => {
  const alg = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]) }, [k, k2] = await Promise.all([0, 1].map(() => crypto.subtle.generateKey(alg, true, ['sign', 'verify']))), pub = { ...await crypto.subtle.exportKey('jwk', k.publicKey), kid: 'k1' };
  const b = o => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url'), t = Math.floor(Date.now() / 1000), ok = { iss: 'https://accounts.google.com', aud: 'me', sub: '123', iat: t, exp: t + 3600 };
  const sign = async (c, key = k, h = { alg: 'RS256', kid: 'k1' }) => { const x = `${b(h)}.${b(c)}`; return x + '.' + Buffer.from(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key.privateKey, Buffer.from(x))).toString('base64url'); }, v = (x, aud = 'me') => verifyGoogle(x, aud, async () => [pub]);
  assert.equal(await v(await sign(ok)), '123'); const bad = [await sign({ ...ok, aud: 'you' }), await sign({ ...ok, exp: t - 1 }), await sign({ ...ok, iss: 'evil' }), await sign(ok, k2), await sign(ok, k, { alg: 'none', kid: 'k1' }), await sign(ok, k, { alg: 'RS256', kid: 'zz' }), 'a.b', '', null]; for (const x of bad) assert.equal(await v(x), null); assert.equal(await v(await sign(ok), ''), null);
});

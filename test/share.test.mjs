// 라이브러리(나누기, 처음부터 있는 퀴즈)와 틀린 문제 다시 풀기
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { GIFT } from '../src/quiz/gift.js'; import { unfit } from '../src/shelf.js'; import { SHELF_SUBS } from '../public/js/core/shelf.js';
import { wrongs, again } from '../src/redo.js'; import { pickQuestions } from '../src/quiz/bank.js'; import { LIM, ready } from '../public/js/core/own.js'; import { PER } from '../public/js/core/wear.js';

globalThis.location ??= { origin: 'http://localhost', pathname: '/' }; const { SoloNet } = await import('../public/js/net.js');

test('처음부터 있는 퀴즈는 모두 풀 수 있다', () => {
  assert.equal(new Set(GIFT.map(g => g.id)).size, GIFT.length);
  for (const g of GIFT) { assert.match(g.id, /^s\d+$/); assert.ok([...g.name].length <= LIM.name && SHELF_SUBS.includes(g.sub) && g.grade >= 0 && g.grade <= 6 && g.qs.length >= 10, g.name); for (const q of g.qs) { assert.ok(ready(q) && [...q.q].length <= 62 && q.c.every(c => [...c].length <= 15) && [...q.why].length <= 60, JSON.stringify(q)); assert.equal(unfit(q.q + q.c + q.why), ''); } }
});
test('나쁜 말과 연락처는 막고, 평범한 말은 막지 않는다', () => {
  for (const t of ['야 이 병신아', '존나 어려운 퀴즈', 'FUCK']) assert.equal(unfit(t), 'bad', t); for (const t of ['010-1234-5678', '01012345678 로 전화', 'abc@naver.com']) assert.equal(unfit(t), 'private', t);
  for (const t of ['역사의 시발점은 어디일까?', '유리병 신발 가게', '수입에 의존 나라', '1919년 3월 1일', '3.14 × 010', '전화번호는 119']) assert.equal(unfit(t), '', t);
});
const lesson = (id, qs, ans, done) => ({ id, at: 1, title: '수업', qs: JSON.stringify(qs), ans: JSON.stringify(ans), done });
test('틀린 문제만 모으고, 같은 문제는 하나로 묶는다', () => {
  const Q = [{ q: '가', c: ['1', '2'], a: 0 }, { q: '나', c: ['O', 'X'], a: 1 }, { q: '다', c: ['3', '4', '5'], a: 2 }, { q: '라', c: ['6', '7'], a: 0 }];
  const { list, done } = wrongs([lesson('b', Q, [[1, 9], [1, 9], [-1, 0], null], null), lesson('a', Q, [[1, 9], [0, 9], [2, 9], [1, 9]], '3')]);
  assert.deepEqual(list.map(x => x.ids), [['b.0', 'a.0'], ['b.2'], ['a.1']]); assert.equal(done, 1); assert.deepEqual(list.map(x => x.pick), [1, -1, 0]);
});
test('다시 낼 때: 숫자가 바뀌는 문제는 새로, 나머지는 같은 문제를 낸다', () => {
  for (const units of [['5-2-2'], ['5-s2-1'], ['3-k-1'], ['4-e-2'], ['5-m-3']]) for (const q of pickQuestions({ units, count: 10 })) for (let i = 0; i < 6; i++) { const n = again({ ids: ['x.1'], q: { ...q, by: [1], n: 3 } }); assert.equal(n.rid, 'x.1'); assert.equal(n.by, undefined); assert.equal(n.code, q.code); assert.ok(n.c[n.a] !== undefined && new Set(n.c).size === n.c.length); if (units[0] === '5-s2-1') { assert.equal(n.q, q.q); assert.equal(n.c[n.a], q.c[q.a]); } if (q.c[0] === 'O' && q.c.length === 2) assert.deepEqual(n.c, ['O', 'X']); }
  const own = { unit: 'my-3', i: 0, own: '우리 반', q: '짝꿍은?', c: ['가', '나', '다'], a: 1 }; const n = again({ ids: ['y.0'], q: own }); assert.equal(n.c[n.a], '나');
});
test('혼자 다시 풀면 맞힌 것만 한 번 알리고, 받는 젤리가 맞다', async () => {
  const qs = [0, 1, 2].map(k => ({ q: '물음' + k, c: ['가', '나'], a: 0, unit: '5-2-1', i: 0, code: 'x', rid: 'l.' + k })), told = [], net = new SoloNet({ map: 'floor', units: ['5-2-1'], first: true, bots: 15 }, () => {}, { key: 'k', get: async () => ({ qs }), done: async l => told.push(l) }); clearInterval(net.iv);
  let t = 1e6; net.g.now = () => t; await net.send({ t: 'join', host: true, play: true, name: '나', kind: 'star', hue: 1 }); await net.send({ t: 'start' });
  for (let i = 0; i < 3000 && net.g.rd.phase !== 'end'; i++) { t += 100; net.g.tick(); if (net.g.rd.phase === 'think') net.g.onMsg('me', { t: 'ans', i: net.g.qi === 1 ? 1 : 0 }); }
  assert.equal(net.g.rd.phase, 'end'); assert.deepEqual(told, [['l.0', 'l.2']]); assert.equal(net.g.end.rank.find(p => !p.bot).jelly, 2 * PER); net.close(); assert.equal(told.length, 1);
});
test('지울 때 복습 기록과 나눈 퀴즈도 함께 지운다', () => {
  const b = readFileSync('src/ban.js', 'utf8'), d = readFileSync('src/db.js', 'utf8'); for (const t of ['flags', 'shelf', 'quizzes']) assert.ok(b.includes(`DELETE FROM ${t} WHERE teacher = ?1`), t); assert.ok(d.includes("['results', 'reviews']")); assert.ok(b.includes("DELETE FROM reviews WHERE lesson = ?1"));
});

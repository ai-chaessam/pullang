import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fresh, again, put, cut, gone, mend, tidy, OLD } from '../public/js/core/picks.js';
import { cleanSettings } from '../public/js/core/game.js';
import { pickQuestions } from '../src/quiz/bank.js';

const own = (id, n = 5) => ({ id, name: '퀴즈 ' + id, qs: Array.from({ length: n }, (_, i) => ({ q: id + ' 문제 ' + i, c: ['정답', '가', '나', '다'], a: 0, why: '' })) }), blank = () => ({ units: [], own: [], done: 0, at: 1000, last: null });

test('한 판 한 뒤에 다시 고르러 오면 빈손이고, 지난번 퀴즈를 되살릴 수 있다', () => {
  const st = blank(); put(st, own('my-1'), true); assert.equal(fresh(st, 2000), false, '아직 안 놀았으면 그대로 둔다'); assert.deepEqual(st.units, ['my-1']);
  st.done = 1; assert.equal(fresh(st, 2000), true); assert.deepEqual([st.units, st.own, st.done], [[], [], 0]); st.units.push('5-2-1'); assert.deepEqual(st.units, ['5-2-1'], '새로 고른 것만 남는다');
  st.units = []; again(st); assert.deepEqual(st.units, ['my-1']); assert.equal(st.own[0].qs.length, 5); assert.equal(st.last, null);
  // 아무것도 안 고르고 놀 수는 없지만, 되살릴 것을 잃지는 않는다
  st.done = 1; fresh(st, 3000); st.done = 1; fresh(st, 4000); assert.deepEqual(st.last.units, ['my-1']);
});

test('지난 수업에 고르고 잊은 것도 비운다', () => {
  const st = blank(); st.units = ['5-2-1']; assert.equal(fresh(st, 1000 + OLD - 1), false); assert.equal(fresh(st, 1000 + OLD), true); assert.deepEqual(st.last.units, ['5-2-1']); assert.equal(fresh(st, 1000 + OLD * 2), false, '고른 것이 없으면 할 일도 없다');
  const past = { units: ['5-2-1'], own: [] }; assert.equal(fresh(past, OLD * 9), true, '전에 쓰던 기기처럼 시각이 없으면 지난 것으로 본다');
});

test('여러 개를 고르면 섞인다. 어느 쪽을 먼저 골라도 같다', () => {
  const st = blank(); st.units = ['5-2-2', '6-k-1']; put(st, own('my-1')); assert.deepEqual(st.units, ['5-2-2', '6-k-1', 'my-1']); put(st, own('my-1')); assert.equal(st.units.length, 3); assert.equal(st.own.length, 1);
  const l = pickQuestions(cleanSettings({ units: st.units, own: st.own, count: 15 })), n = u => l.filter(q => q.unit === u).length; assert.deepEqual(st.units.map(n), [5, 5, 5]);
  cut(st, 'my-1'); assert.deepEqual([st.units, st.own], [['5-2-2', '6-k-1'], []]);
});

test('고치거나 지운 퀴즈는 지난번 것에도 맞춘다', () => {
  const st = blank(); put(st, own('my-1')); put(st, own('my-2')); st.done = 1; fresh(st, 2000); mend(st, own('my-1', 9)); assert.equal(st.last.own[0].qs.length, 9); gone(st, 'my-1'); assert.deepEqual(st.last.units, ['my-2']); gone(st, 'my-2'); assert.equal(st.last, null); again(st); assert.deepEqual(st.units, []);
});

test('기기에 적힌 것이 이상해도 버틴다', () => {
  const known = u => u === '5-2-1'; assert.equal(tidy(null, known), null); assert.equal(tidy({ units: 'x' }, known), null);
  assert.deepEqual(tidy({ units: ['5-2-1', '9-9-9', 'my-1', 'my-2'], own: [own('my-1', 1), null, { id: 'my-3', qs: [] }, { id: 'x' }] }, known), { units: ['5-2-1', 'my-1'], own: [own('my-1', 1)] });
});

test('고르는 화면에 섞어 낼 수 있다는 안내가 있고, 아래 막대가 세 화면에 있다', () => {
  const h = readFileSync('public/index.html', 'utf8'); assert.match(h, /class="mix"><b>여러 개를 골라 섞어서<\/b>/); assert.match(h, /class="tray" id="qTray"/); for (const f of ['lib', 'make']) assert.match(readFileSync(`public/js/${f}.js`, 'utf8'), /ctx\.own\.tray\(/);
});

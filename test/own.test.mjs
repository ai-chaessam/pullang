// 선생님이 직접 만든 퀴즈: 다듬기, 뽑기, 방에서 풀기, 리포트
import test from 'node:test'; import assert from 'node:assert/strict';
import { draft, ready, lack, cleanOwn, fromTable, revive, LIM, MAX_SUM } from '../public/js/core/own.js';
import { cleanSettings, GameRoom } from '../public/js/core/game.js';
import { pickQuestions } from '../src/quiz/bank.js';
import { titleOf, typesOf, standards, csvOf, questionStats, hardOnes } from '../public/js/core/report.js';

const Q = (q, c = ['정답', '가', '나', '다'], a = 0) => ({ q, c, a, why: '풀이' }), quiz = (id, n) => ({ id, name: '퀴즈 ' + id, qs: Array.from({ length: n }, (_, i) => Q(id + ' 문제 ' + i)) });

test('덜 쓴 문제는 저장하되 게임에는 내지 않는다', () => {
  const d = draft({ name: '  이름\n줄  ', qs: [{ q: '문제', c: ['답', '', '', ''], a: 3 }, { q: '참일까요?', c: ['O', 'X'], a: 1 }, null, 'x'] });
  assert.equal(d.name, '이름 줄'); assert.equal(d.qs.length, 2); assert.deepEqual(d.qs[0], { q: '문제', c: ['답', '', '', ''], a: 0, why: '' }); assert.equal(d.qs[1].a, 1);
  assert.equal(ready(d.qs[0]), null); assert.match(lack(d.qs[0]), /오답/); assert.equal(lack(d.qs[1]), ''); assert.match(lack({ q: 'ㄱ', c: ['a', 'a', '', ''], a: 0 }), /똑같은/);
  assert.deepEqual(ready({ q: '빈칸 섞임', c: ['답', '', '오답', ''], a: 0 }), { q: '빈칸 섞임', c: ['답', '오답'], a: 0, why: '' });
  assert.ok([...draft({ qs: [Q('가'.repeat(500), ['나'.repeat(99), 'b'])] }).qs[0].q].length <= LIM.q); assert.deepEqual(draft(null), { name: '', qs: [] });
});
test('설정에 담겨 온 퀴즈를 다시 다듬는다', () => {
  const s = cleanSettings({ units: ['my-1', '5-2-1', 'my-7', '__proto__'], own: [quiz('my-1', 3), quiz('my-2', 3), { id: 'x', qs: [Q('a')] }], count: 10 });
  assert.deepEqual(s.units, ['my-1', '5-2-1']); assert.deepEqual(s.own.map(o => o.id), ['my-1']); assert.equal(s.count, 10);
  const only = cleanSettings({ units: ['my-1'], own: [quiz('my-1', 3)], count: 50 }); assert.equal(only.count, 3); assert.equal(titleOf(only), '퀴즈 my-1');
  assert.equal(cleanSettings({ units: ['5-2-1'], own: [quiz('my-1', 3)] }).own, undefined, '안 고른 퀴즈는 버린다');
  assert.equal(cleanOwn([quiz('my-1', 50), quiz('my-2', 50)], ['my-1', 'my-2']).reduce((n, o) => n + o.qs.length, 0), MAX_SUM); assert.ok(JSON.stringify(cleanSettings({ units: ['my-1', 'my-2'], own: [quiz('my-1', 50), quiz('my-2', 50)].map(o => ({ ...o, qs: o.qs.map((q, i) => ({ q: ('ㄱ' + i).repeat(99), c: ['가', '나', '다', '라'].map(x => x.repeat(30)), a: 0, why: '풀'.repeat(200) })) })) })).length < 23000, '웹소켓 한 번에 보낼 수 있다');
});
test('직접 만든 문제는 한 번씩만 나오고, 단원과 섞을 수 있다', () => {
  const own = [quiz('my-1', 7), quiz('my-2', 2)], l = pickQuestions(cleanSettings({ units: ['my-1', 'my-2'], own, count: 9 })); assert.equal(l.length, 9); assert.equal(new Set(l.map(q => q.q)).size, 9); for (const q of l) { assert.equal(q.c[q.a], '정답'); assert.equal(q.own, '퀴즈 ' + q.unit); }
  const m = pickQuestions(cleanSettings({ units: ['my-2', '5-2-1'], own, count: 10 })); assert.equal(m.length, 10); assert.equal(m.filter(q => q.own).length, 2);
  const ox = pickQuestions(cleanSettings({ units: ['my-3'], own: [{ id: 'my-3', name: 'ox', qs: [{ q: 'a', c: ['O', 'X'], a: 1 }] }] })); assert.deepEqual([ox[0].c, ox[0].a], [['O', 'X'], 1]);
  const t = pickQuestions(cleanSettings({ own, types: [['my-1', 2], ['my-1', 99], ['5-2-1', 0]], count: 5 })); assert.equal(t.length, 5); assert.equal(t.filter(q => q.own).length, 1); assert.equal(pickQuestions(cleanSettings({ own, types: [['my-1', 2], ['my-1', 3]], count: 5 })).length, 2);
});
// 맵이 저마다 싣는 정보(땅, 체력, 부엌 …)가 문제 칸을 덮어쓰면 화면에 엉뚱한 글자가 뜬다. 모든 맵, 모든 단계에서 본다
test('어느 맵에서도 문제, 보기, 단원 이름이 맵 정보와 섞이지 않는다', () => {
  for (const map of ['floor', 'door', 'roll', 'last', 'tail', 'kart', 'snow', 'octo', 'hide', 'gulp', 'cook', 'moon']) for (const mine of [true, false]) {
    let now = 1e6; const g = new GameRoom({ send() {}, now: () => now, settings: { map, first: true, count: 3, time: 12, units: [mine ? 'my-1' : '5-2-1'], ...(mine && { own: [quiz('my-1', 3)] }) } }), seen = new Set(); for (const c of ['a', 'b']) { g.attach(c); g.onMsg(c, { t: 'join', play: true, host: c === 'a', token: c }); } g.onMsg('a', { t: 'start' });
    for (let i = 0; i < 9000 && !(g.qi > 0 && seen.size > 3); i++) { now += 100; g.tick(); const r = g.pubRd(), q = g.qs[g.qi], w = `${map} ${r.phase}`; if (!q || r.phase === 'lobby') continue; seen.add(r.phase); assert.equal(r.own, r.q ? q.own : undefined, w); if (r.q) assert.deepEqual([r.q, r.c, r.unit, r.pic, r.say], [q.q, q.c, q.unit, q.pic, q.say], w); if (r.answer !== undefined) assert.deepEqual([r.answer, r.why], [q.a, q.why], w); }
    assert.ok(seen.size > 3, map + [...seen]);
  }
});
for (const map of ['floor', 'door', 'roll', 'kart']) test(`방에서 끝까지 풀고 리포트에 남는다: ${map}`, () => {
  let now = 1e6; const out = []; let rep = null; const own = [{ id: 'my-5', name: '우리 반 <퀴즈>', qs: [Q('셋 중 하나', ['정답', '가', '나']), { q: '맞나요', c: ['O', 'X'], a: 0 }] }];
  const g = new GameRoom({ now: () => now, settings: { units: ['my-5'], own, count: 99, map, time: 12, gimmick: false }, send: (c, m) => out.push([c, structuredClone(m)]), report: r => rep = r });
  g.attach('h'); g.onMsg('h', { t: 'join', host: true }); g.attach('s'); g.onMsg('s', { t: 'join', play: true, sid: 7, name: '학생', kind: 'star', hue: 1 });
  const wel = c => out.find(([x, m]) => x === c && m.t === 'welcome')[1].settings; assert.equal(wel('h').own.length, 1); assert.equal(wel('s').own, undefined, '학생에게 정답이 가면 안 된다');
  g.start(); let first = true; for (let i = 0; i < 6000 && g.rd.phase !== 'end'; i++) { now += 100; g.tick(); if (g.rd.phase === 'think' && first !== g.qi) { first = g.qi; g.onMsg('s', { t: 'ans', i: g.qi ? g.qs[g.qi].a : (g.qs[g.qi].a + 1) % g.qs[g.qi].c.length }); } }
  assert.equal(g.rd.phase, 'end'); assert.equal(rep.total, 2); assert.equal(rep.title, '우리 반 <퀴즈>'); assert.equal(rep.rows[0].ok, 1); assert.ok(out.some(([, m]) => m.rd?.own === '우리 반 <퀴즈>'));
  const wrong = hardOnes(questionStats(rep.qs, rep.rows), 20), r = revive(wrong); assert.equal(wrong.length, 1); assert.deepEqual(r.types, [['my-5', 0]]); assert.equal(cleanSettings({ types: r.types, own: r.own }).count, 1); assert.equal(typesOf(wrong).length, 1);
  const st = standards([{ qs: rep.qs, ans: rep.rows[0].ans }]); assert.equal(st.length, 1); assert.equal(st[0].own, '우리 반 <퀴즈>'); assert.match(csvOf({ qs: rep.qs, rows: rep.rows.map(x => ({ ...x, no: 1, nick: 'ㄱ' })) }), /우리 반 <퀴즈>/);
});
test('표에서 복사한 글을 읽는다', () => {
  const t = fromTable('문제\t정답\t오답\t오답\t오답\t풀이\n수도는?\t서울\t부산\t대전\t광주\t한강이 흘러요.\r\n고래는 물고기예요.\tX\t\t\t\t젖먹이예요.\n해는 동쪽에서 떠요.\tO\tX\n"두 줄\n""따옴표"""\t답\t오답\n\n빈 답\t\n');
  assert.equal(t.length, 4); assert.deepEqual(t[0], { q: '수도는?', c: ['서울', '부산', '대전', '광주'], a: 0, why: '한강이 흘러요.' }); assert.deepEqual([t[1].c, t[1].a, t[1].why], [['O', 'X'], 1, '젖먹이예요.']); assert.deepEqual([t[2].a, t[2].why], [0, '']); assert.equal(t[3].q, '두 줄\n"따옴표"'); assert.ok(t.every(ready));
  assert.equal(fromTable('| 문제 | 정답 | 오답 |\n|---|---|---|\n| 하늘 색은? | 파랑 | 빨강 |').length, 1); assert.equal(fromTable('아무 말이나 적은 글').length, 0); assert.equal(fromTable('2 + 3 = ?\t5\t0\t6').at(0).c[0], '5');
});

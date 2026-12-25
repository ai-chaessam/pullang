// 예시 반. 서버 없이 우리 반 화면을 둘러볼 때 쓴다. 여기 나오는 아이들과 기록은 모두 지어낸 것이다.
import { DEMO_QS } from './demo-qs.js';
import { KINDS, BEST_HUE } from './core/game.js';
import { titleOf } from './core/report.js';
let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const NICK = ['초록이', '번개', '구름빵', '달콩', '우주', '토리', '몽실', '라면왕', '별사탕', '콩떡', '바람개비', '두부', '꼬북', '하양이', '모찌', '감자', '호빵', '솜이', '딸기', '레몬', '방울', '보리'];
const NAME = ['가온', '나래', '다온', '라온', '마루', '바다', '사랑', '아라', '자람', '차오름', '하늘', '가람', '나무', '다솜', '로운', '미르', '보람', '새봄', '은별', '초롱', '한결', '해솔'];
const students = NICK.map((nick, i) => ({ id: i + 1, no: i + 1, nick, kind: KINDS[i % 8], hue: BEST_HUE[KINDS[i % 8]], key: 'example' + i })), skill = students.map(() => .45 + rnd() * .5);
const make = (id, days, set, qs) => {
  const hard = qs.map(() => (rnd() - .6) * .5);
  const rows = students.filter(() => rnd() < .95).map(s => { const ans = qs.map((q, k) => { const r = rnd(), ms = Math.round(3000 + rnd() * 14000); return r < skill[s.id - 1] + hard[k] ? [q.a, ms] : r > .985 ? [-1, 0] : [(q.a + 1 + Math.floor(rnd() * rnd() * (q.c.length - 1))) % q.c.length, ms]; }), ok = ans.filter((x, k) => x[0] === qs[k].a).length; return { student: s.id, no: s.no, nick: s.nick, ans, ok, score: ok * 150, done: rnd() < .55 ? ans.map((x, k) => x[0] !== qs[k].a && rnd() < .7 ? k : -1).filter(k => k >= 0) : [] }; });
  const d = new Date(); d.setDate(d.getDate() - days); d.setHours(10, 40, 0, 0); return { id, at: +d, title: titleOf(set), total: qs.length, qs, rows, n: rows.length, ok: rows.reduce((s, r) => s + r.ok, 0) };
};
const lessons = [make('example-c', 1, { units: ['5-2-2'] }, DEMO_QS[0]), make('example-b', 4, { units: ['5-2-1', '5-2-2'] }, DEMO_QS[1]), make('example-a', 8, { units: ['5-2-4'] }, DEMO_QS[2])];
const cls = { id: 'demo', name: '예시 반', code: '000000', open: true };
export const demoNames = Object.fromEntries(NAME.map((n, i) => [i + 1, n]));
export async function demoApi(path, method = 'GET') {
  if (method !== 'GET') throw new Error('demo'); const [a, id] = path.split('/');
  if (a === 'classes') return { ...cls, students, lessons: lessons.map(({ qs, rows, ...l }) => l) };
  if (a === 'lessons') return lessons.find(l => l.id === id);
  if (a === 'students') return { rows: lessons.flatMap(l => { const r = l.rows.find(r => r.student === +id); return r ? [{ id: l.id, at: l.at, title: l.title, total: l.total, qs: l.qs, ans: r.ans, ok: r.ok, score: r.score, done: r.done }] : []; }) };
}

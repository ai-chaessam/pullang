import test from 'node:test'; import assert from 'node:assert/strict';
import { UNITS as ALL, UNIT_BY_ID, build, pickQuestions } from '../public/js/core/bank.js';
import { STANDARDS } from '../public/js/core/standards.js'; import { pickName, semName } from '../public/js/core/report.js'; import { cleanSettings } from '../public/js/core/game.js';
const UNITS = ALL.filter(u => u.sub === '수학'), KOR = ALL.filter(u => u.sub === '국어');

const val = s => { s = String(s).replace(/,/g, '').trim(); let m;
  if ((m = s.match(/^\{(?:(\d+) )?(\d+)\/(\d+)\}$/))) return (+m[1] || 0) + m[2] / m[3];
  if ((m = s.match(/^(\d+(?:\.\d+)?)( ?(?:개|명|원|살|층|%|°|cm[²³]?))?$/))) return +m[1]; return null; };
// 문제 식을 따로 계산해 정답과 맞춰 본다
const calc = q => { const m = q.match(/^(.*[÷×+−].*?)(?: = \?|의 몫을 (?:분수|소수)로 나타내면\?)$/); if (!m) return null;
  const e = m[1].replace(/\{(?:(\d+) )?(\d+)\/(\d+)\}/g, (_, w, n, d) => `(${w || 0}+${n}/${d})`).replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-');
  assert.match(e, /^[\d+\-*/(). ]+$/); return Function('return ' + e)(); };

test('단원마다 문제 유형이 3개 이상이고 1~6학년 71개 단원이 있다', () => { assert.equal(UNITS.length, 71); for (const g of [1, 2, 3, 4, 5, 6]) for (const s of [1, 2]) assert.deepEqual(UNITS.filter(u => u.grade === g && u.sem === s).map(u => u.no), g === 1 && s === 1 ? [1, 2, 3, 4, 5] : [1, 2, 3, 4, 5, 6]); for (const u of UNITS) assert.ok(u.t.length >= 3, u.id); assert.equal(new Set(UNITS.map(u => u.id)).size, 71); });
test('모든 유형을 200번씩 만들어 검사한다', () => { let calcN = 0;
  for (const u of UNITS) u.t.forEach((_, i) => { for (let k = 0; k < 200; k++) { const q = build(u, i), tag = `${u.id} #${i} ${q.q} | ${q.c.join(' , ')}`;
    assert.ok(q.code.startsWith((u.grade < 3 ? 2 : u.grade < 5 ? 4 : 6) + '수0'), tag); assert.ok(q.a >= 0 && q.a < q.c.length, tag); assert.ok(q.c.length >= 2 && q.c.length <= 4, tag); assert.equal(new Set(q.c).size, q.c.length, tag);
    assert.ok([...q.q].length <= 62, '너무 긴 문제: ' + tag); assert.ok(q.why.length <= 60, '너무 긴 설명: ' + q.why); assert.doesNotMatch([q.q, ...q.c, q.why].join(' | '), /NaN|undefined|Infinity|null|\d\.\d{5}/, tag);

    if (q.c.length > 2) { const v = q.c.map(val); if (v.every(x => x !== null)) q.c.forEach((_, j) => { if (j !== q.a) assert.ok(Math.abs(v[j] - v[q.a]) > 1e-9, '정답과 값이 같은 보기: ' + tag); }); }
    const r = calc(q.q); if (r !== null) { calcN++; assert.ok(Math.abs(r - val(q.c[q.a])) < 1e-9, `계산 ${r}: ` + tag); } } }); assert.ok(calcN > 9000, '식으로 다시 계산한 문제 ' + calcN); });
test('고른 단원에서 겹치지 않게 뽑는다', () => { const q = pickQuestions({ units: ['5-2-1', '6-1-4'], count: 20 }); assert.equal(q.length, 20); assert.equal(new Set(q.map(x => x.q)).size, 20); assert.ok(q.filter(x => x.unit === '6-1-4').length >= 8); assert.deepEqual(pickQuestions({ units: [], count: 5 }), []); });

const HAND = ALL.filter(u => u.sub !== '수학'), CODE = { 국어: '국0', 사회: '사', 과학: '과' };
test('국어는 학년마다 주제가 5개이고, 사회와 과학은 3학년부터 학기마다 있다', () => { assert.equal(KOR.length, 30); assert.equal(new Set(ALL.map(u => u.id)).size, 71 + 30 + 28 + 32); assert.equal(ALL.length, 161); for (const g of [1, 2, 3, 4, 5, 6]) assert.deepEqual(KOR.filter(u => u.grade === g).map(u => u.no), [1, 2, 3, 4, 5]);
  const SOC = [2, 3, 3, 3, 3, 6, 4, 4]; for (const g of [3, 4, 5, 6]) for (const s of [1, 2]) for (const [sub, n] of [['사회', SOC[(g - 3) * 2 + s - 1]], ['과학', 4]]) assert.deepEqual(ALL.filter(u => u.sub === sub && u.grade === g && u.sem === s).map(u => u.no), [...Array(n)].map((_, i) => i + 1), sub + g + s);
  for (const u of HAND) assert.ok(u.t.reduce((n, f) => n + (f.rows ? f.rows.length : 20), 0) >= 25, u.id); });
test('손으로 쓴 문제를 한 줄씩 모두 검사한다', () => { const seen = new Set();
  for (const u of HAND) u.t.forEach((f, i) => { for (const r of f.rows || []) { const tag = `${u.id} #${i} ${r.q} | ${r.a} | ${r.w}`;
    assert.ok(r.q && r.a && r.why, tag); assert.doesNotMatch(r.q + r.a + r.w, /[@~|_{}]|undefined/, tag); assert.doesNotMatch(r.why, /[@|_{}]|undefined/, tag); assert.ok([...r.why].length <= 60, tag); if (r.a === 'O' || r.a === 'X') assert.equal(r.w.length, 0, tag); else { assert.ok(r.w.length >= 1 && r.w.every(Boolean), tag); assert.equal(new Set([r.a, ...r.w]).size, r.w.length + 1, tag); for (const c of [r.a, ...r.w]) assert.ok([...c].length <= 15, '너무 긴 보기: ' + tag); }
    const k = u.id + r.q + r.a; assert.ok(!seen.has(k), '같은 문제: ' + tag); seen.add(k); }
    for (let k = 0; k < 200; k++) { const q = build(u, i), tag = `${u.id} #${i} ${q.q} | ${q.c}`; assert.ok(q.code.startsWith((u.grade < 3 ? 2 : u.grade < 5 ? 4 : 6) + CODE[u.sub]), tag); assert.ok(STANDARDS[q.code], q.code); assert.ok(q.c.length >= 2 && q.c.length <= 4 && q.a >= 0, tag); assert.equal(new Set(q.c).size, q.c.length, tag); assert.ok([...q.q].length <= 62, '너무 긴 문제: ' + tag); assert.ok([...q.why].length <= 60, q.why); } }); assert.ok(seen.size > 2600, seen.size); });
test('국어, 사회, 과학 한 단원으로 20문제를 풀어도 같은 문제가 나오지 않는다', () => { for (const u of HAND) for (let k = 0; k < 30; k++) { const l = pickQuestions({ units: [u.id], count: 20 }); assert.equal(new Set(l.map(q => q.q + q.c[q.a])).size, 20, u.id); } });
test('속력 문제는 계산이 맞는다', () => { const u = UNIT_BY_ID['6-c1-2']; for (const i of [0, 1, 2]) for (let k = 0; k < 300; k++) { const q = build(u, i), [a, b] = i < 2 ? q.q.match(/거리 (\d+)k?m, 걸린 시간 (\d+)/).slice(1).map(Number) : q.q.match(/에 (\d+)m씩.* (\d+)초/).slice(1).map(Number); assert.equal(parseInt(q.c[q.a]), i < 2 ? a / b : a * b, q.q); } });
test('국어사전 차례 문제의 답은 정말 맨 앞이나 맨 뒤이다', () => { for (const i of [0, 1, 2]) for (let k = 0; k < 300; k++) { const q = build(UNIT_BY_ID['3-k-3'], i), s = [...q.c].sort(new Intl.Collator('ko').compare); assert.equal(q.c[q.a], q.q.includes('먼저') ? s[0] : s.at(-1), q.c.join()); } });
test('과목이 섞여도 이름과 설정이 맞는다', () => { assert.equal(semName('6-k-1'), '6학년 국어'); assert.equal(pickName(['6-k-1', '6-k-2']), '6학년 국어 속담 외 1개 주제'); assert.equal(pickName(['5-2-2', '5-2-1', '5-2-3']), '5학년 2학기 분수의 곱셈 외 2개 단원'); assert.equal(pickName(['5-s2-3', '5-s2-4']), '5학년 2학기 사회 고려 시대 사람들 외 1개 단원'); assert.equal(semName('4-c1-2'), '4학년 1학기 과학'); assert.equal(semName('5-2-1'), '5학년 2학기'); assert.equal(pickName(['5-2-2', '6-k-1']), '5학년 2학기 분수의 곱셈 외 1개'); assert.deepEqual(cleanSettings({ units: ['6-k-1', '9-k-1'] }).units, ['6-k-1']); });

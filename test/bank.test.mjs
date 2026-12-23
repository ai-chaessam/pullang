import test from 'node:test'; import assert from 'node:assert/strict';
import { UNITS, build, pickQuestions } from '../public/js/core/bank.js';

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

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

const HAND = ALL.filter(u => u.sub !== '수학'), ENG = ALL.filter(u => u.sub === '영어'), CODE = { 국어: '국0', 사회: '사', 과학: '과', 영어: '영0', 음악: '음0', 미술: '미0', 체육: '체0', 실과: '실0' }, EXTRA = { 음악: 'm', 미술: 'r', 체육: 'p', 실과: 'h' }, wide = s => [...s].reduce((n, c) => n + (c < '\u0080' ? .55 : 1), 0), CHA = ALL.filter(u => u.sub === '창체'), codeOk = (u, c) => u.sub === '창체' ? c.startsWith(u.sem === 1 ? '안전-' : '계기-') : c.startsWith((u.grade < 3 ? 2 : u.grade < 5 ? 4 : 6) + CODE[u.sub]);
test('국어는 학년마다 주제가 5개이고, 사회와 과학은 3학년부터 학기마다 있다', () => { assert.equal(KOR.length, 30); assert.equal(new Set(ALL.map(u => u.id)).size, 71 + 30 + 28 + 32 + 39 + 32 + 24 * 3 + 16); assert.equal(ALL.length, 320); for (const g of [1, 2, 3, 4, 5, 6]) assert.deepEqual(KOR.filter(u => u.grade === g).map(u => u.no), [1, 2, 3, 4, 5]);
  const SOC = [2, 3, 3, 3, 3, 6, 4, 4]; for (const g of [3, 4, 5, 6]) for (const s of [1, 2]) for (const [sub, n] of [['사회', SOC[(g - 3) * 2 + s - 1]], ['과학', 4]]) assert.deepEqual(ALL.filter(u => u.sub === sub && u.grade === g && u.sem === s).map(u => u.no), [...Array(n)].map((_, i) => i + 1), sub + g + s);
  for (const u of HAND) assert.ok(u.t.reduce((n, f) => n + (f.rows ? f.rows.length : 20), 0) >= 25, u.id); });
test('손으로 쓴 문제를 한 줄씩 모두 검사한다', () => { const seen = new Set();
  for (const u of HAND) u.t.forEach((f, i) => { for (const r of f.rows || []) { const tag = `${u.id} #${i} ${r.q} | ${r.a} | ${r.w}`;
    assert.ok(r.q && r.a && r.why, tag); assert.doesNotMatch(r.q + r.a + r.w, /[@~|_{}]|undefined/, tag); assert.doesNotMatch(r.why, /[@|_{}]|undefined/, tag); assert.ok((u.sub === '영어' ? wide(r.why) : [...r.why].length) <= 60, tag); if (!r.w.length) assert.equal(r.w.length, 0, tag); else { assert.ok(r.w.length >= 1 && r.w.every(Boolean), tag); assert.equal(new Set([r.a, ...r.w]).size, r.w.length + 1, tag); for (const c of [r.a, ...r.w]) assert.ok((u.sub === '영어' ? wide(c) : [...c].length) <= 15, '너무 긴 보기: ' + tag); }
    const k = u.id + r.q + r.a + (r.say || '') + (r.pic || ''); assert.ok(!seen.has(k), '같은 문제: ' + tag); seen.add(k); }
    for (let k = 0; k < 200; k++) { const q = build(u, i), tag = `${u.id} #${i} ${q.q} | ${q.c}`; assert.ok(codeOk(u, q.code), tag); assert.ok(STANDARDS[q.code], q.code); assert.ok(q.c.length >= 2 && q.c.length <= 4 && q.a >= 0, tag); assert.equal(new Set(q.c).size, q.c.length, tag); assert.ok((u.sub === '영어' ? wide(q.q) : [...q.q].length) <= 62, '너무 긴 문제: ' + tag); assert.ok((u.sub === '영어' ? wide(q.why) : [...q.why].length) <= 60, q.why); } }); assert.ok(seen.size > 7600, seen.size); });
test('창체는 두 학년씩 안전교육 7주제, 계기교육 6주제이고 이름과 답이 바르다', () => {
  assert.equal(CHA.length, 39); for (const g of [1, 3, 5]) for (const [s, n] of [[1, 7], [2, 6]]) assert.deepEqual(CHA.filter(u => u.grade === g && u.sem === s).map(u => u.no), [...Array(n)].map((_, i) => i + 1), g + '-a' + s);
  // 주제마다 이름은 세 학년군이 같고, 유형 하나는 한 주제만 다룬다
  for (const u of CHA) { assert.equal(u.name, UNIT_BY_ID[`1-a${u.sem}-${u.no}`].name); for (const f of u.t) assert.equal(STANDARDS[f.code], u.name, u.id); }
  // 물음이 같은데 답이 다르면 아이들이 헷갈린다. 맞으면 O 문제가 한쪽으로 쏠리지도 않는다
  for (const u of CHA) { const by = new Map(), ox = []; for (const r of u.t.flatMap(f => f.rows)) { assert.ok(!by.has(r.q), u.id + ' 같은 물음: ' + r.q); by.set(r.q, r.a); if ('OX'.includes(r.a)) ox.push(r.a); else assert.equal(r.w.length, 3, r.q); } const o = ox.filter(x => x === 'O').length; assert.equal(ox.length, 8, u.id); assert.ok(o >= 3 && o <= 5, u.id + ' O ' + o); }
  assert.equal(semName('3-a1'), '3~4학년 안전교육'); assert.equal(semName('5-a2-1'), '5~6학년 계기교육'); assert.equal(pickName(['1-a1-5', '1-a1-2']), '1~2학년 안전교육 재난 안전 외 1개 주제'); assert.equal(pickName(['3-a2-6']), '3~4학년 계기교육 명절과 절기'); assert.deepEqual(cleanSettings({ units: ['3-a1-7', '2-a1-1'] }).units, ['3-a1-7']);
});
test('손으로 쓴 한 단원으로 20문제를 풀어도 같은 문제가 나오지 않는다', () => { for (const u of HAND) for (const listen of ['영어', '음악'].includes(u.sub) ? ['me', 'off'] : ['tv']) for (let k = 0; k < 30; k++) { const l = pickQuestions({ units: [u.id], count: 20, listen }); assert.equal(new Set(l.map(q => q.q + q.c[q.a] + (q.say || '') + (q.pic || ''))).size, 20, u.id + listen); } });
test('음악, 미술, 체육은 3~6학년에 주제가 6개씩, 실과는 5~6학년에 8개씩 있다', () => {
  for (const [sub, k] of Object.entries(EXTRA)) for (const g of [1, 2, 3, 4, 5, 6]) assert.deepEqual(ALL.filter(u => u.sub === sub && u.grade === g).map(u => u.id), [...Array(g < 3 ? 0 : sub === '실과' ? g < 5 ? 0 : 8 : 6)].map((_, i) => `${g}-${k}-${i + 1}`), sub + g);
  // 물음과 그림이 같은 문제는 하나뿐이고, 맞으면 O 문제가 한쪽으로 쏠리지 않는다
  for (const u of ALL.filter(u => EXTRA[u.sub])) { const by = new Set(), ox = { O: 0, X: 0 }; for (const r of u.t.flatMap(f => f.rows || [])) { const k = r.q + (r.pic || ''); assert.ok(!by.has(k), u.id + ' 같은 물음: ' + k); by.add(k); if (r.w.length) assert.ok(r.w.length >= 2, k); else ox[r.a]++; } assert.ok(Math.abs(ox.O - ox.X) <= 2, u.id + JSON.stringify(ox)); }
  assert.equal(semName('5-h-3'), '5학년 실과'); assert.equal(pickName(['3-m-2', '3-m-1']), '3학년 음악 계이름과 음의 높낮이 외 1개 주제'); assert.deepEqual(cleanSettings({ units: ['5-h-1', '4-h-1', '2-m-1', '6-r-6'] }).units, ['5-h-1', '6-r-6']);
});
test('영어는 3~6학년에 주제가 8개씩 있고, 물음이 같은데 답이 다른 문제가 없다', () => {
  assert.equal(ENG.length, 32); for (const g of [3, 4, 5, 6]) assert.deepEqual(ENG.filter(u => u.grade === g).map(u => u.no), [1, 2, 3, 4, 5, 6, 7, 8]); assert.equal(semName('5-e-3'), '5학년 영어'); assert.equal(pickName(['5-e-3', '5-e-1']), '5학년 영어 길 찾기 외 1개 주제');
  for (const u of ENG) { const by = new Map(); for (const f of u.t) for (const r of f.rows) { const k = r.q + (r.say || ''); if (r.q.includes('나머지와 다른')) continue; assert.ok(!by.has(k), u.id + ' 같은 물음: ' + k); by.set(k, r.a); assert.equal(!!r.say, f.ear); if (r.say) assert.ok(r.q.startsWith('🔊') && /^[A-Za-z0-9 ,.?!'-]+$/.test(r.say), r.say); if (r.w.length) assert.ok(r.w.length >= 3, k); } }
});
test('영어 듣기를 빼면 듣기 문제가 나오지 않고, 넣으면 읽어 줄 말이 함께 나온다', () => {
  const units = ENG.map(u => u.id), off = pickQuestions({ units, count: 200, listen: 'off' }), on = pickQuestions({ units, count: 200, listen: 'tv' }); assert.ok(off.every(q => !q.say)); const l = on.filter(q => q.say); assert.ok(l.length > 20); for (const q of l) assert.ok(q.why.includes(q.say), q.why);
  const u = UNIT_BY_ID['4-e-3'], i = u.t.findIndex(f => f.ear); assert.ok(pickQuestions({ units: ['4-e-3'], types: [['4-e-3', i]], count: 5, listen: 'me' }).every(q => q.say)); assert.equal(pickQuestions({ units: ['4-e-3'], types: [['4-e-3', i]], count: 5, listen: 'off' }).length, 5);
  assert.equal(cleanSettings({ units: ['3-e-1'] }).listen, 'tv'); assert.equal(cleanSettings({ units: ['3-e-1'], listen: 'x' }).listen, 'tv'); assert.equal(cleanSettings({ units: ['3-e-1'], listen: 'off' }).listen, 'off');
});
test('속력 문제는 계산이 맞는다', () => { const u = UNIT_BY_ID['6-c1-2']; for (const i of [0, 1, 2]) for (let k = 0; k < 300; k++) { const q = build(u, i), [a, b] = i < 2 ? q.q.match(/거리 (\d+)k?m, 걸린 시간 (\d+)/).slice(1).map(Number) : q.q.match(/에 (\d+)m씩.* (\d+)초/).slice(1).map(Number); assert.equal(parseInt(q.c[q.a]), i < 2 ? a / b : a * b, q.q); } });
test('국어사전 차례 문제의 답은 정말 맨 앞이나 맨 뒤이다', () => { for (const i of [0, 1, 2]) for (let k = 0; k < 300; k++) { const q = build(UNIT_BY_ID['3-k-3'], i), s = [...q.c].sort(new Intl.Collator('ko').compare); assert.equal(q.c[q.a], q.q.includes('먼저') ? s[0] : s.at(-1), q.c.join()); } });
test('과목이 섞여도 이름과 설정이 맞는다', () => { assert.equal(semName('6-k-1'), '6학년 국어'); assert.equal(pickName(['6-k-1', '6-k-2']), '6학년 국어 속담 외 1개 주제'); assert.equal(pickName(['5-2-2', '5-2-1', '5-2-3']), '5학년 2학기 분수의 곱셈 외 2개 단원'); assert.equal(pickName(['5-s2-3', '5-s2-4']), '5학년 2학기 사회 고려 시대 사람들 외 1개 단원'); assert.equal(semName('4-c1-2'), '4학년 1학기 과학'); assert.equal(semName('5-2-1'), '5학년 2학기'); assert.equal(pickName(['5-2-2', '6-k-1']), '5학년 2학기 분수의 곱셈 외 1개'); assert.deepEqual(cleanSettings({ units: ['6-k-1', '9-k-1'] }).units, ['6-k-1']); });

test('늘린 수학 단원은 넉넉하고, 답을 글만 보고 다시 계산해도 맞는다', () => {
  const key = q => /\d/.test(q.q) ? q.q : q.q + [...q.c].sort().join(), num = s => (s.match(/\d+(\.\d+)?/g) || []).map(Number), G = { 삼: 3, 사: 4, 오: 5, 육: 6, 칠: 7, 팔: 8 };
  const el = (pr, k, w) => w === '면' ? k + (pr ? 2 : 1) : w === '모서리' ? k * (pr ? 3 : 2) : pr ? k * 2 : k + 1;
  // [물음에서 찾을 말, 숫자들과 물음으로 답 구하기]
  const R = {
    '1-1-2': [[/^(\D+)\n.*(상자|둥근기둥|공) 모양/, (n, q, m) => [...m[1]].filter(x => ({ 상자: '📦🎁', 둥근기둥: '🥁🥫', 공: '⚽🏀🏐' })[m[2]].includes(x)).length]],
    '1-2-3': [[/^(\D+)\n(네모|세모|동그라미)/, (n, q, m) => [...m[1]].filter(x => ({ 네모: '■□', 세모: '▲△', 동그라미: '●○' })[m[2]].includes(x)).length]],
    '2-1-2': [[/^(\D+)\n(삼각형|사각형|원)/, (n, q, m) => [...m[1]].filter(x => ({ 삼각형: '▲△▼▽', 사각형: '■□◆◇', 원: '●○' })[m[2]].includes(x)).length], [/^원 .*꼭짓점/, n => n[1] * 3 + n[2] * 4], [/나란히.*몇 층/, n => n[1] + 1], [/나란히.*모두/, n => n[0] + n[1]], [/2층 모양을/, n => n[0] - n[3]]],
    '3-2-3': [[/그리려면/, n => n[0] / 2], [/정사각형 안에.*반지름은/, n => n[0] / 2], [/정사각형 안에.*지름은/, n => n[0]], [/맞닿아/, n => n[0] + n[1]], [/차이 나요/, n => (n[0] - n[1]) * 2], [/겹쳤어요/, n => n[0] * 2 + n[0] * (n[1] - 1)]],
    '4-2-6': [[/덮으려면/, n => n[1] * n[2]], [/한 각은 \d/, (n, q) => ({ 정삼각형: 180, 정사각형: 360, 정오각형: 540, 정육각형: 720, 정팔각형: 1080 })[q.match(/^\S+형/)[0]]], [/남은 철사/, (n, q) => n[0] - n[1] * ({ 삼: 3, 사: 4, 오: 5, 육: 6, 팔: 8 })[q.match(/정(.)각형/)[1]]], [/두 대각선의 길이의 합/, n => n[0] * 2], [/꼭짓점까지는/, n => n[0] / 2], [/합이 같은/, (n, q) => { const [a, b] = [...q.matchAll(/정(.)각형/g)].map(m => G[m[1]]); return n[0] * a / b; }]],
    '6-1-2': [[/^(\S+?)[이가] \d+개인 각(기둥|뿔)이 있어요. (\S+?)[은는]/, (n, q, m) => { const pr = m[2] === '기둥'; for (let k = 3; k < 9; k++) if (el(pr, k, m[1]) === n[0]) return el(pr, k, m[3]); }], [/한 밑면이.*정(.)각형.*모든 모서리/, (n, q, m) => 2 * G[m[1]] * n[0] + G[m[1]] * n[1]], [/인 (.)각뿔이에요/, (n, q, m) => G[m[1]] * (n[0] + n[1])], [/정(.)각형인 각기둥의 전개도/, (n, q, m) => G[m[1]] * n[0]]],
    '6-1-5': [[/가운데.*몇 %/, n => n[1] / n[0] * 100], [/조사한 학생은/, n => n[1] / n[0] * 100], [/몇 배/, n => n[0] / n[1]], [/항목의 길이/, n => n[0] * n[1] / 100], [/몇 명 더/, n => n[0] * (n[1] - n[2]) / 100]],
    '6-2-5': [[/3\.1\)/, n => Math.round(n[0] * 62) / 10], [/^지름이.*넓이/, n => n[0] ** 2 / 4 * 3], [/^넓이가/, n => Math.sqrt(n[0] / 3)], [/반으로 잘랐/, n => n[0] ** 2 * 3 / 2], [/오려 냈/, n => 3 * (n[0] ** 2 - n[1] ** 2)], [/바퀴 굴렀/, n => n[0] * 3 * n[1]], [/^원주가.*넓이/, n => (n[0] / 6) ** 2 * 3]],
    '6-2-6': [[/직사각형을 세로를.*지름은/, (n, q) => /반지름은/.test(q) ? n[0] : n[0] * 2], [/직사각형을 세로를.*높이는/, n => n[1]], [/직각삼각형을 \d.*지름은/, (n, q) => /반지름은/.test(q) ? n[0] : n[0] * 2], [/직각삼각형을 \d.*높이는/, n => n[1]], [/^지름이.*구의 반지름/, n => n[0] / 2], [/^반지름이.*구의 지름/, n => n[0] * 2], [/옆면의 넓이/, n => n[0] * 6 * n[1]], [/옆면의 가로가/, n => n[0] / 6], [/앞에서 본 모양/, n => n[0] * 2 * n[1]]],
  };
  for (const [id, rules] of Object.entries(R)) { const seen = new Set(), hit = new Set();
    UNIT_BY_ID[id].t.forEach((_, i) => { for (let k = 0; k < 800; k++) { const q = build(UNIT_BY_ID[id], i); seen.add(key(q)); const j = rules.findIndex(r => r[0].test(q.q)); if (j < 0 || q.c[0] === 'O') continue; hit.add(j); assert.equal(num(q.c[q.a].replace(/²/, ''))[0], rules[j][1](num(q.q), q.q, q.q.match(rules[j][0])), `${q.q} | ${q.c} | ${q.c[q.a]}`); assert.equal(q.c.length, 4, q.q); } });
    assert.equal(hit.size, rules.length, id + ' 안 나온 유형'); assert.ok(seen.size >= 240, `${id} ${seen.size}`); for (let k = 0; k < 40; k++) assert.equal(new Set(pickQuestions({ units: [id], count: 20 }).map(key)).size, 20, id); }
});

// 브라우저가 쓸 단원 이름표(public/js/core/units.js)와 예시 반의 문제(public/js/demo-qs.js)를 만든다.
// 문제와 정답은 src/quiz 에만 있고 서버만 읽는다. 단원을 더하거나 이름을 바꾸면 다시 돌린다: npm run units
import { writeFileSync } from 'node:fs';
import { UNITS, build, pickQuestions } from '../src/quiz/bank.js';
let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
export const unitsFile = () => { seed = 7; return `// tools/units.mjs 가 만든 파일. 손으로 고치지 않는다 (npm run units). n 은 문제 유형 수, ex 는 고르는 화면에 보일 문제 하나
import { SUBS, partOf } from './subs.js';
const L = [
${UNITS.map(u => JSON.stringify([u.id, u.name, u.t.length, build(u, 0, rnd).q])).join(',\n')}
];
export const UNITS = L.map(([id, name, n, ex]) => { const p = partOf(id); return { id, name, n, ex, ...p, sub: SUBS[p.sub], no: +id.split('-')[2] }; });
export const UNIT_BY_ID = Object.fromEntries(UNITS.map(u => [u.id, u]));
`; };
export const demoFile = () => { seed = 7; const l = [['5-2-2'], ['5-2-1', '5-2-2'], ['5-2-4']].map(units => pickQuestions({ units, count: 10 }, rnd).map(({ q, c, a, why, unit, i, code }) => ({ q, c, a, why, unit, i, code }))); return `// tools/units.mjs 가 만든 파일. 예시 반의 지어낸 수업에 나오는 문제\nexport const DEMO_QS = ${JSON.stringify(l, null, 0).replace(/\},\{"q"/g, '},\n{"q"')};\n`; };
if (process.argv[1]?.endsWith('units.mjs')) { writeFileSync('public/js/core/units.js', unitsFile()); writeFileSync('public/js/demo-qs.js', demoFile()); console.log('단원', UNITS.length); }

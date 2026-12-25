// 문제와 정답이 브라우저로 통째로 새어 나가지 않는지, 배포할 파일이 제대로 묶이는지 본다
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { UNITS as BANK } from '../src/quiz/bank.js';
import { look, pack, LOOK } from '../src/quiz/serve.js';
import { UNITS } from '../public/js/core/units.js'; import { DEMO_QS } from '../public/js/demo-qs.js';
import { unitsFile } from '../tools/units.mjs';
const walk = d => readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(d + '/' + e.name) : [d + '/' + e.name]);

test('단원 이름표가 문제 은행과 같다 (다르면 npm run units)', () => {
  assert.equal(readFileSync('public/js/core/units.js', 'utf8'), unitsFile());
  assert.deepEqual(UNITS.map(u => [u.id, u.name, u.n, u.grade, u.sem, u.sub, u.no]), BANK.map(u => [u.id, u.name, u.t.length, u.grade, u.sem, u.sub, u.no])); for (const u of UNITS) assert.ok(u.ex.length > 2, u.id);
  assert.deepEqual(DEMO_QS.map(l => l.length), [10, 10, 10]);
});
test('문제 보기는 한 번에 열두 문제까지, 혼자 하기는 한 판 치만 준다', () => {
  for (const u of BANK) { const r = look(u.id); assert.equal(r.qs.length, Math.min(LOOK, r.n), u.id); for (const q of r.qs) { assert.ok(q.q && q.c.length > 1 && q.c[q.a] !== undefined && q.why && q.code, u.id + q.q); assert.equal(new Set(q.c).size, q.c.length); } }
  assert.equal(look('constructor'), null); assert.equal(look('9-9-9'), null); assert.equal(pack({ units: ['5-k-1'], count: 999 }).length, 10); assert.equal(pack(undefined).length, 10); assert.ok(pack({ units: ['5-k-1', '3-m-1'], count: 20, listen: 'off' }).length === 20);
});
test('브라우저로 가는 파일에는 문제 은행이 없다', () => {
  for (const f of walk('public/js')) for (const [, x] of readFileSync(f, 'utf8').matchAll(/from '([^']+)'|import\('([^']+)'\)/g)) assert.ok(!/src\/|quiz/.test(x || ''), f);
  execFileSync('node', ['tools/build.mjs']); const js = walk('dist/js').map(f => readFileSync(f, 'utf8')).join('\n'); let n = 0, all = 0;
  for (const u of BANK) for (const f of u.t) if (f.rows) for (const r of f.rows) if (r.q.length > 12) { all++; if (js.includes(r.q.split('\n')[0]) && js.includes(r.why)) n++; }
  assert.ok(all > 5000); assert.ok(n < all * .002, `${n}/${all}`); assert.ok(js.length < 2e6);
  const sw = readFileSync('dist/sw.js', 'utf8'); for (const f of walk('dist/js')) assert.ok(sw.includes(f.replace('dist/', '')), f); for (const f of ['index.html', '_headers', 'css/style.css', 'video/trailer.mp4', 'models/malang.glb']) assert.ok(existsSync('dist/' + f), f);
});

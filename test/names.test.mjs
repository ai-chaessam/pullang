// 학생의 진짜 이름: 잠가서 두고, 그 반 선생님에게만 내준다
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { keyOf, lock, unlock } from '../src/names.js';
const read = f => readFileSync(f, 'utf8'), raw = crypto.getRandomValues(new Uint8Array(32)); let asked = 0;
const env = { SAFE: { idFromName: n => n, get: () => ({ key: async () => { asked++; return raw; } }) } };
test('이름을 잠그고 열고, 다른 학생 자리로 옮기거나 고치면 열리지 않는다', async t => {
  t.mock.method(console, 'error', () => {}); const k = await keyOf(env), a = await lock(k, 7, '김가온'); assert.equal(await unlock(k, 7, a), '김가온'); await keyOf(env); assert.equal(asked, 1);
  assert.notEqual(a, await lock(k, 7, '김가온')); assert.ok(!Buffer.from(a, 'base64').includes('가온')); assert.equal(await unlock(k, 8, a), ''); assert.equal(await unlock(k, 7, a.slice(0, -4) + 'AAAA'), ''); assert.equal(await unlock(k, 7, '엉뚱'), '');
  assert.equal(k.extractable, false);
});
test('명렬표는 번호가 있든 없든, 엑셀에서 붙여 넣든 알아듣는다', () => {
  const src = read('public/js/our.js').match(/export function parseRoster[^\n]+/)[0].replace('export ', ''), parse = new Function(src + '; return parseRoster')();
  assert.deepEqual(parse('1 가온\n2번 나래\n3. 다온'), { 1: '가온', 2: '나래', 3: '다온' }); assert.deepEqual(parse('가온\n\n나래'), { 1: '가온', 2: '나래' });
  assert.deepEqual(parse('번호\t이름\t성별\r\n1\t가온\t남\r\n5\t마루\t여\r\n'), { 1: '가온', 5: '마루' }); assert.deepEqual(parse('1\n2'), { 1: '', 2: '' }); assert.deepEqual(parse('60 끝\n넘침\n<b>가'), { 60: '끝' });
});
test('이름은 학생이 부르는 길과 방으로 가지 않는다', () => {
  const ban = read('src/ban.js'), at = [...ban.matchAll(/unlock\(/g)]; assert.equal(at.length, 1); const line = ban.slice(ban.lastIndexOf('\n', at[0].index), at[0].index + 400); assert.ok(/name/.test(line));
  for (const f of ['src/worker.js', 'src/woods.js', 'src/shelf.js', 'src/redo.js', 'src/auth.js', 'public/js/core/game.js']) assert.ok(!/unlock\(|keyOf|\bbox\b.*names/.test(read(f)), f);
  assert.ok(!/console\.\w+\([^)]*\b(key|raw)\b/.test(read('src/names.js') + read('src/safe.js')));
});
test('이름 창고가 워커에 이어져 있고, 지울 때 이름도 지운다', () => {
  const w = read('wrangler.jsonc'); assert.ok(/"SAFE"/.test(w) && /"Safe"/.test(w)); assert.ok(/export \{ Safe \}/.test(read('src/worker.js'))); assert.ok(/DELETE FROM names/.test(read('src/ban.js'))); assert.ok(/names/.test(read('src/db.js')));
  const p = read('public/privacy.html'); assert.ok(p.includes('명렬표의 진짜 이름')); for (const f of ['public/privacy.html', 'public/js/our.js', 'public/index.html']) assert.ok(!read(f).includes('이름 비밀번호'), f);
});

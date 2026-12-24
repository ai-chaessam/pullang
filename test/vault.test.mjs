import test from 'node:test'; import assert from 'node:assert/strict'; import { weak, wrap, prove, open, seal, unseal } from '../public/js/core/vault.js';
const N = { 1: '가온', 2: '나래', 13: '다온' }, tryOpen = async (pin, s) => { const p = await prove(pin, s.salt); return { ok: p.proof === s.proof, key: await open(p.kek, s.wrap, s.kid) }; };
test('숫자 네 자리로 잠그고 다른 기기에서 연다', async () => {
  const a = await wrap('2580'), box = await seal(a.key, N, 7); assert.ok(!JSON.stringify([a.send, a.vault, box]).includes(a.key)); assert.deepEqual(Object.keys(a.vault), ['kid', 'salt']);
  const r = await tryOpen('2580', a.send); assert.ok(r.ok); assert.equal(r.key, a.key); assert.deepEqual(await unseal(r.key, box, 7), N);
  assert.deepEqual(await tryOpen('2581', a.send), { ok: false, key: null }); assert.equal(await unseal(a.key, box, 8), null, '다른 반의 이름으로 바꿔치기할 수 없다'); assert.equal(await unseal(a.key, box.slice(0, -3) + 'AAA', 7), null);
});
test('비밀번호를 바꿔도 이름은 그대로 열린다', async () => {
  const a = await wrap('2580'), box = await seal(a.key, N, 7), b = await wrap('7391', a.key, a.vault.kid);
  assert.equal(b.vault.kid, a.vault.kid); assert.equal((await tryOpen('2580', b.send)).key, null); assert.deepEqual(await unseal((await tryOpen('7391', b.send)).key, box, 7), N);
});
test('가장 긴 명렬표도 서버가 받는 크기 안이다', async () => { const { key, send } = await wrap('2580'), o = Object.fromEntries(Array.from({ length: 60 }, (_, i) => [i + 1, '가나다라마바사아자차카타'])); assert.ok((await seal(key, o, 1)).length < 6000); assert.deepEqual([send.kid, send.salt, send.proof, send.wrap].map(s => /^[\w-]+$/.test(s) && s.length), [22, 22, 43, 80]); });
test('네 자리 숫자만 받고 너무 쉬운 번호는 막는다', () => { for (const p of ['', '123', '12345', 'ab12', '0000', '1234']) assert.ok(weak(p), p); for (const p of ['2580', '0905']) assert.equal(weak(p), ''); });

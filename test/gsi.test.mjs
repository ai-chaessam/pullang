import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync } from 'node:fs';
// 구글 로그인 함수의 이름이 구글 도구(window.google)를 가려서 로그인 단추가 안 뜬 적이 있다
test('구글 도구는 꼭 window.google 로 부른다', () => {
  const dir = new URL('../public/js/', import.meta.url); let n = 0; for (const f of readdirSync(dir).filter(f => f.endsWith('.js'))) { const t = readFileSync(new URL(f, dir), 'utf8').replace(/^\s*\/\/.*$/gm, ''); n += (t.match(/window\.google\.accounts/g) || []).length; assert.ok(!/(?<!window\.)\bgoogle\??\.accounts\b/.test(t.replace(/https:\/\/\S+/g, '').replaceAll('window.google?.accounts', '')), f + ' 에서 window 없이 google 을 부른다'); }
  assert.ok(n >= 1, '로그인 단추를 그리는 곳이 없다');
});

import test from 'node:test'; import assert from 'node:assert'; import { readFileSync, readdirSync, statSync } from 'node:fs';
const R = new URL('../public/', import.meta.url), at = JSON.parse(readFileSync(new URL('audio/sfx.json', R))), names = new Set([...Object.keys(at.sfx), ...Object.keys(at.kart), ...Object.keys(at.snow), ...Object.keys(at.octo), ...Object.keys(at.hide), ...Object.keys(at.gulp), ...Object.keys(at.cook), ...Object.keys(at.moon)]);
const src = ['', 'view/', 'core/'].flatMap(d => readdirSync(new URL('js/' + d, R)).filter(f => f.endsWith('.js')).map(f => [f, readFileSync(new URL('js/' + d + f, R), 'utf8')]));
test('부르는 효과음이 모두 파일에 있다', () => {
  const miss = []; for (const [f, s] of src) { for (const m of s.matchAll(/(?:sound|Sound|snd)\.play\(([^;]*?)\)[;,\s]/g)) for (const q of m[1].matchAll(/'([a-z]\w*)'/gi)) if (!names.has(q[1]) && !['mini', 'kart', 'door', 'roll', 'last', 'tail', 'snow', 'octo', 'hide', 'gulp', 'cook', 'moon'].includes(q[1])) miss.push(f + ' ' + q[1]); for (const m of s.matchAll(/cb\?\.\('(\w+)'/g)) if (!names.has(m[1])) miss.push(f + ' ' + m[1]); }
  assert.deepEqual(miss, []);
  const own = ['splash', 'bonk', 'splat', 'burst', 'boing', 'cush', 'respawn', 'land'], ev = [...src.find(x => x[0] === 'physics.js')[1].matchAll(/ev\.push\(([^)]*)\)/g)].flatMap(m => [...m[1].matchAll(/'(\w+)'/g)].map(x => x[1])); assert.ok(ev.length > 4); assert.deepEqual(ev.filter(e => !names.has(e) && !own.includes(e)), []);
});
test('잘라 쓸 자리가 겹치지 않고, 맵마다 음악이 있다', () => {
  for (const k of ['sfx', 'kart', 'snow', 'octo', 'hide', 'gulp', 'cook', 'moon']) { const l = Object.values(at[k]).flat().sort((a, b) => a[0] - b[0]); l.forEach(([a, d], i) => { assert.ok(a >= .21 && d > .05); if (i) assert.ok(a >= l[i - 1][0] + l[i - 1][1] + .04); }); }
  const s = src.find(x => x[0] === 'audio.js')[1], tunes = [...s.match(/const TUNES = \{(.*?)\}/)[1].matchAll(/(\w+): ([\d.]+)/g)]; assert.equal(tunes.length, 15);
  for (const [, n, len] of tunes) { const z = statSync(new URL(`audio/m-${n}.mp3`, R)).size; const sec = z * 8 / 112000; assert.ok(Math.abs(sec - (+len + .45)) < .5, `${n} ${sec}`); assert.ok(z < 1.8e6); }
});

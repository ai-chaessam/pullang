import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { soloSettings } from '../public/js/core/solo.js';
import { cleanSettings } from '../public/js/core/game.js';
import { UNIT_BY_ID, UNITS, pickQuestions } from '../public/js/core/bank.js';
import { part } from '../src/video.js';

test('혼자 해 보기: 모든 학년, 학기, 맵에서 그 학년 문제만 나온다', () => {
  for (const map of ['moon', 'cook', 'gulp', 'hide', 'octo', 'snow', 'kart', 'tail', 'last', 'roll', 'door', 'floor']) for (let g = 1; g <= 6; g++) for (const half of [1, 2]) {
    const s = soloSettings(map, g, half), c = cleanSettings(s);
    assert.equal(c.map, map); assert.equal(c.bots, 15); assert.ok(c.units.length >= 5, `${g}-${half}`);
    for (const id of c.units) { const u = UNIT_BY_ID[id]; assert.equal(u.grade, g); assert.notEqual(u.sub, '창체'); assert.ok(!u.sem || u.sem === half); }
  }
});

test('소개 영상은 조각으로도 받을 수 있다', async () => {
  const get = (range, method = 'GET') => part(new Request('https://x/video/a.mp4', { method, headers: range ? { range } : {} }), new Response(new Uint8Array(100).map((_, i) => i), { headers: { 'content-type': 'video/mp4' } }));
  let r = await get('bytes=0-1'); assert.equal(r.status, 206); assert.equal(r.headers.get('content-range'), 'bytes 0-1/100'); assert.deepEqual([...new Uint8Array(await r.arrayBuffer())], [0, 1]);
  r = await get('bytes=90-'); assert.equal(r.headers.get('content-range'), 'bytes 90-99/100');
  r = await get('bytes=-5'); assert.equal(r.headers.get('content-range'), 'bytes 95-99/100');
  r = await get('bytes=0-999'); assert.equal(r.headers.get('content-length'), '100');
  assert.equal((await get('bytes=200-')).status, 416);
  r = await get(); assert.equal(r.status, 200); assert.equal(r.headers.get('accept-ranges'), 'bytes'); assert.equal((await r.arrayBuffer()).byteLength, 100);
  assert.equal((await part(new Request('https://x/video/b.mp4'), new Response('', { status: 404 }))).status, 404);
});

test('처음 화면의 그림과 파일이 모두 있고, 기기에 둘 목록에도 들어 있다', () => {
  const h = readFileSync('public/index.html', 'utf8'), sw = readFileSync('public/sw.js', 'utf8');
  for (const [, f] of h.matchAll(/(?:src|srcset|poster|href)="((?:img|css|js|icons|video)\/[^"]+)"/g)) assert.ok(existsSync('public/' + f), f);
  for (const [, f] of sw.match(/FIRST = \[(.*?)\]/s)[1].matchAll(/'([^']+)'/g)) assert.ok(f === './' || existsSync('public/' + f), f);
  for (const f of ['css/home.css', 'js/home.js', 'js/core/solo.js']) assert.ok(sw.includes(`'${f}'`), f);
});

test('처음 화면의 "5만 문제 넘게"와 띠에 흐르는 문제가 사실이다', () => {
  const s = new Set(), q = new Set(); for (const u of UNITS) for (const f of u.t) if (f.rows) f.rows.forEach(r => { s.add(r.q + '|' + r.a); q.add(r.q); }); else for (let i = 0; i < 300; i++) { const x = f(); s.add(x.q + '|' + x.a); q.add(x.q); }
  assert.ok(s.size > 50000, String(s.size)); const h = readFileSync('public/index.html', 'utf8');
  for (const [, t] of h.matchAll(/<div class="belt[^>]*>(.*?)<\/div>/g)) for (const [, x] of t.matchAll(/<span>(.*?)<\/span>/g)) if (!/\d+ [×+] \d+/.test(x)) assert.ok(q.has(x), x);
});

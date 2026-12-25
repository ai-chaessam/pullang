// 문제에 붙는 그림(악보, 색, 사진)과 악기 소리
import test from 'node:test'; import assert from 'node:assert/strict'; import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { UNITS, UNIT_BY_ID, build, pickQuestions } from '../public/js/core/bank.js'; import { parse, said, isTune } from '../public/js/core/tune.js'; import { picHTML } from '../public/js/view/pic.js'; import { GameRoom } from '../public/js/core/game.js';
const all = UNITS.flatMap(u => u.t.flatMap((f, i) => f.rows ? f.rows.map(r => ({ ...r, id: u.id })) : [...Array(120)].map(() => ({ ...build(u, i), id: u.id }))));

test('그림은 모두 그려지고, 그림 파일도 모두 있다', () => {
  const kinds = {}, files = new Set(); for (const q of all) { if (!q.pic) continue; const k = q.pic.slice(0, 2), h = picHTML(q.pic); kinds[k] = (kinds[k] || 0) + 1; assert.ok(h && !/NaN|undefined|Infinity/.test(h), q.id + q.pic); if (k === 'i:') files.add(q.pic.slice(2)); }
  for (const k of ['i:', 'c:', 'g:', 's:', 'n:']) assert.ok(kinds[k] > 5, k + kinds[k]);
  for (const f of files) assert.ok(existsSync(`public/img/q/${f}.webp`), f); assert.ok(files.size > 85, String(files.size));
  for (const f of readdirSync('public/img/q')) assert.ok(files.has(f.replace('.webp', '')), '아무 문제도 안 쓰는 그림: ' + f);
  assert.equal(picHTML(''), ''); assert.ok(!picHTML('i:"><b').includes('<b'));
});
test('들려주는 소리는 가진 악기와 음으로만 되어 있고, 글로도 읽을 수 있다', () => {
  const inst = new Set(Object.keys(JSON.parse(readFileSync('public/audio/sfx.json', 'utf8')).notes)); let n = 0;
  for (const q of all) if (q.say && isTune(q.say)) { n++; const t = parse(q.say); assert.ok(t.ev.length, q.say); assert.ok(t.end > .3 && t.end < 14, t.end + q.say); for (const x of t.ev) { assert.ok(Number.isFinite(x.t) && x.t >= 0 && x.d > 0 && x.v > 0, q.say); assert.ok(inst.has(x.inst), x.inst + ' ' + q.say); } assert.ok(said(q.say), q.say); assert.equal(q.id[2], 'm'); }
  assert.ok(n > 300, String(n));
});
test('듣기를 빼면 음악에서도 소리 문제가 안 나온다', () => {
  const units = UNITS.filter(u => u.sub === '음악').map(u => u.id), off = pickQuestions({ units, count: 200, listen: 'off' }), on = pickQuestions({ units, count: 200, listen: 'tv' }); assert.ok(off.every(q => !q.say)); assert.ok(on.filter(q => q.say).length > 20);
});
// 그림은 문제가 나올 때 함께 가고, 방 기록과 리포트에도 남는다
for (const map of ['floor', 'kart']) test(`그림 문제가 방에서 진행된다 (${map})`, () => {
  let t = 1e6; const out = [], reps = [], i = UNIT_BY_ID['5-r-1'].t.findIndex(f => !f.rows), g = new GameRoom({ now: () => t, send: (c, m) => out.push(JSON.parse(JSON.stringify(m))), report: r => reps.push(r), settings: { map, units: ['5-r-1'], types: [['5-r-1', i]], count: 5 } });
  g.attach('h'); g.onMsg('h', { t: 'join', host: true }); g.attach('a'); g.onMsg('a', { t: 'join', play: true, sid: 7, no: 1, token: 's7', name: '달콩', kind: 'star' }); g.onMsg('h', { t: 'start' });
  for (let k = 0; k < 4000 && g.rd.phase !== 'reveal'; k++) { t += 100; g.tick(); if (g.rd.phase === 'think' && g.players.values().next().value.ans < 0) g.onMsg('a', { t: 'ans', i: 0 }); }
  const rds = out.filter(m => m.t === 'rd').map(m => m.rd), th = rds.find(r => r.phase === 'think'), rv = rds.find(r => r.phase === 'reveal'), intro = rds.find(r => r.phase === 'intro');
  assert.match(th.pic, /^c:#/); assert.equal(rv.pic, th.pic); assert.equal(intro.pic, undefined); g.onMsg('h', { t: 'lobby' }); assert.equal(reps[0].qs[0].pic, th.pic);
});

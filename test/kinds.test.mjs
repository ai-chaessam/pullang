// 말랑이 종류를 더할 때 빠뜨린 것이 없는지 본다: 이름, 대표 색, 재질, 모형, 그림
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync, statSync } from 'node:fs';
import { KINDS, KIND_NAMES, BEST_HUE, HUES, GameRoom } from '../public/js/core/game.js'; import { COLORS, coat, face } from '../public/js/core/coat.js';
const src = readFileSync('public/js/view/malang.js', 'utf8'), glb = readFileSync('public/models/malang.glb'), names = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12))).nodes.map(n => n.name);
test('말랑이마다 이름, 대표 색, 재질, 얼굴, 그림이 있다', () => {
  assert.equal(KINDS.length, 20, '고르는 칸이 10칸 두 줄, 5칸 네 줄이라 스무 마리에 맞는다'); assert.equal(new Set(KINDS).size, KINDS.length); assert.equal(new Set(Object.values(KIND_NAMES)).size, KINDS.length);
  const look = src.match(/const LOOK = \{(.+)\};/)[1]; for (const k of KINDS) { assert.ok(KIND_NAMES[k], k); assert.ok(BEST_HUE[k] >= 0 && BEST_HUE[k] < HUES, k); assert.ok(look.includes(`${k}: [`), k); assert.ok(names.includes(k + '_out'), k); assert.ok(statSync(`public/img/k-${k}.webp`).size < 16e3, k); }
});
test('전에 저장한 말랑이 이름은 그대로 쓴다', () => assert.deepEqual(KINDS.slice(0, 8), ['star', 'flower', 'fish', 'mochi', 'glitter', 'cheese', 'pudding', 'slime']));
test('고른 색을 입은 그림이 모두 있고, 대표 색 그림은 따로 만들지 않는다', () => {
  assert.equal(COLORS.length, HUES); for (const k of KINDS) for (let h = 0; h < HUES; h++) { const f = face(k, h); assert.match(coat(k, h), /^#[0-9a-f]{6}$/); assert.equal(f, h === BEST_HUE[k] ? `img/k-${k}.webp` : `img/h/${k}-${h}.webp`); const n = statSync('public/' + f).size; assert.ok(n > 1e3 && n < 16e3, f + ' ' + n); }
  assert.equal(readdirSync('public/img/h').length, KINDS.length * (HUES - 1)); assert.equal(face('없는 종류', 3), 'img/k-star.webp'); assert.equal(face('fox', 99), 'img/k-fox.webp');
});
test('스무 마리 모두 방에 들어온다', () => {
  const g = new GameRoom({ send() {}, now: () => 1e6, settings: { map: 'floor', count: 5, bots: 0, time: 12 } }); KINDS.forEach((kind, i) => { g.attach('c' + i); g.onMsg('c' + i, { t: 'join', play: true, host: !i, token: 't' + i, name: '', kind, hue: 1 }); });
  const l = [...g.players.values()]; assert.deepEqual(l.map(p => p.kind), KINDS); for (const p of l) assert.ok(p.name.endsWith(KIND_NAMES[p.kind]) || p.name.length > 2, p.name);
});

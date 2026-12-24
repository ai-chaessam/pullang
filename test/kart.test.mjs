import test from 'node:test'; import assert from 'node:assert/strict';
import { L, GAP, WALL, RUN, READY, THROW, KF, KSENT, KART_GIMMICKS, ITEMS, SLOT, rowsOf, ahead, lap, road, ground, place, newKart, rolling, rubber, hurt, kflags, ride, crash, grid, START, points, roll, pilot, rock, CELLS } from '../public/js/core/kart.js';
import { wait } from '../public/js/core/race.js'; import { draft, WIND } from '../public/js/core/kart.js'; import { GOAL, LINE, TAIL, MAXFUEL, FILL, ranked } from '../public/js/core/kart.js';
import { GameRoom, cleanSettings, gimmickOf } from '../public/js/core/game.js';
const mk = s => { let now = 1e6; const out = [], g = new GameRoom({ send: (c, m) => out.push([c, m]), now: () => now, settings: { map: 'kart', first: false, ...s } }); return { g, out, now: () => now, run(ms) { for (let i = 0; i < ms; i += 100) { now += 100; g.tick(); } } }; };
const until = (r, ph) => { let n = 0; while (r.g.rd.phase !== ph) { r.run(100); assert.ok(++n < 9000, ph + ' 단계가 오지 않음'); } };
const RD = o => ({ map: 'kart', n: 2, gimmick: 'none', seed: 5, phase: 'run', runAt: 0, runEnd: 1e9, goo: [], ...o }), T0 = READY + 1000;
const drive = (b, inp, sec, rd = RD(), at = T0, each) => { for (let i = 0; i < sec * 60; i++) { const now = at + i * 1000 / 60; ride(b, typeof inp === 'function' ? inp(b, now, i) : inp, rd, now, 1 / 60); each?.(b); } return b; };

test('길은 한 바퀴 돌아 매끄럽게 이어진다', () => {
  const a = {}, b = {}, p = {}, q = {}; for (let s = 0; s < L; s += 1) { place(s, 0, a); place(s + 1, 0, b); const d = Math.hypot(a.x - b.x, a.z - b.z); assert.ok(d > .8 && d < 1.2, `${s} 에서 길이 ${d}`); if (s < GAP[0] - 3 || s > GAP[1] + 3) assert.ok(Math.abs(ground(s, 0) - ground(s + 1, 0)) < 1.2 || (s > GAP[0] - 16 && s < GAP[1] + 16), s + ' 에서 높이가 튄다'); }
  road(0, p); road(L, q); assert.ok(Math.abs(p.x - q.x) < .01 && Math.abs(p.z - q.z) < .01); assert.ok(ground((GAP[0] + GAP[1]) / 2, 0) < -40, '다리가 끊어져 있다'); assert.equal(Math.round(ahead(5, L - 5)), 10);
});
test('아무렇게나 몰아도 길 밖으로 나가거나 멈추지 않는다', () => {
  for (const gimmick of ['none', ...Object.keys(KART_GIMMICKS)]) { let q = 11; const r = () => (q = (q * 16807) % 2147483647) / 2147483647; const inp = { x: 0, hold: false, dash: false }, b = newKart(L + 4, 0); b.fuel = 3; let s0 = b.s;
    drive(b, (_, __, i) => { if (i % 25 === 0) { inp.x = r() * 2 - 1; inp.hold = r() < .4; inp.dash = r() < .1; } return inp; }, 35, RD({ gimmick }), T0, b => { assert.ok(Math.abs(b.u) <= WALL + .01 && [b.s, b.u, b.y, b.v, b.q].every(Number.isFinite), gimmick); b.ev.length = 0; }); assert.ok(b.s - s0 > 350, `${gimmick}: ${b.s - s0} m`); }
});
test('손을 놓아도 달리고, 부스터는 한 칸씩 쓰며, 쓰면 더 빠르다', () => {
  const a = drive(newKart(L + 5, 0), { x: 0 }, 2), b = newKart(L + 5, 0); b.fuel = 2; drive(b, (_, __, i) => ({ x: 0, dash: i === 10 }), 2); assert.equal(b.fuel, 1); assert.ok(b.s > a.s + 6); const c = newKart(L + 5, 0); drive(c, (_, __, i) => ({ x: 0, dash: i === 10 }), 2); assert.ok(Math.abs(c.s - a.s) < 1, '칸이 없으면 그대로');
  const w = drive(newKart(L + 5, 0), { x: 1, hold: true, dash: true }, 3, RD({ runAt: T0 + 1e5 })); assert.ok(Math.abs(w.s - L - 5) < .5, '출발 신호 앞에는 못 움직인다');
});
test('드리프트를 오래 하고 놓으면 작은 부스터가 나온다', () => {
  // 가장 굽은 곳에서 굽은 쪽으로 돌며 꾹 누르면 된다 (화면을 보고 살짝 조절하는 사람처럼)
  let top = 0, at = 0; for (let m = 60; m < GAP[0] - 60; m++) { const k = Math.abs(road(m).k); if (k > top) { top = k; at = m; } } const e = Math.sign(road(at).k), b = newKart(L + at - 34, -e * 2), ev = [], hear = b => ev.push(...b.ev.splice(0)); let best = 0;
  drive(b, b => ({ x: Math.max(-1, Math.min(1, -b.u * .1 - b.q * 1.5)) }), 1.1, RD(), T0, hear); drive(b, b => ({ x: b.held && b.drift ? (b.u * e > 3 ? -e : e) : e, hold: true }), 1.8, RD(), T0, b => { hear(b); best = Math.max(best, b.dc); }); drive(b, { x: 0, hold: false }, .1, RD(), T0, hear);
  assert.ok(best > .75, `모은 힘 ${best} (${ev.join()})`); assert.ok(ev.some(x => x === 'mini' || x === 'mini2'), ev.join()); assert.ok(b.boost > 0);
});
test('끊어진 다리는 그냥 달려도 건너고, 로봇은 한 바퀴를 무사히 돈다', () => {
  let land = 0, fall = 0; const b = newKart(GAP[0] - 90, 0); drive(b, (b, now) => { const i = { x: 0 }; pilot(b, { skill: .5 }, RD(), now, i); i.dash = false; return i; }, 6, RD(), T0, b => { for (const e of b.ev.splice(0)) { if (e === 'land') land++; if (e === 'fall') fall++; } }); assert.ok(b.s > GAP[1] + 10 && land && !fall);
  for (const skill of [.2, 1]) { const k = newKart(L, 1), i = { x: 0 }, ai = { skill }; k.fuel = 1; drive(k, (b, now) => (pilot(b, ai, RD(), now, i), i), 33, RD(), T0, b => b.ev.length = 0); assert.ok(k.s - L > 650 && k.s - L < 1200, `${skill}: ${k.s - L}`); }
  const slow = newKart(GAP[0] + 3, 0); slow.y = ground(GAP[0] - 1, 0); slow.v = 2; const ev = []; drive(slow, { x: 0 }, 5, RD(), T0, b => ev.push(...b.ev.splice(0))); assert.ok(ev.includes('fall') && ev.includes('back') && slow.s > GAP[1], '떨어지면 다리 건너편에서 다시 달린다');
});
test('부딪치면 밀리고, 방패와 로켓은 빙글빙글을 막고, 뒤처지면 조금 빨라진다', () => {
  const b = newKart(L + 50, 0); b.v = 20; const hit = crash(b, 1, [{ id: 1, s: b.s, u: 0, y: b.y, f: 0 }, { id: 2, s: b.s + .6, u: 1, y: b.y, f: 0 }], T0); assert.equal(hit?.id, 2); assert.equal(crash(newKart(L + 50, 0), 1, [{ id: 2, s: L + 50.5, u: .8, y: b.y, f: 128 }], T0), null, '자리를 비운 카트는 지나간다'); assert.equal(hurt(b), true); assert.equal(hurt(b), false, '맞은 뒤에는 잠깐 봐준다');
  for (const k of ['shield', 'rocket']) { const c = newKart(); c[k] = 2; assert.equal(hurt(c), false); assert.ok(kflags(c) & KF[k.toUpperCase()]); } assert.ok(rubber(0) === 1 && rubber(60) > 1 && rubber(1e4) < 1.14); assert.equal(KSENT & (16 | 128), 0);
});
test('용암 방울은 다리 앞뒤에는 안 떨어지고, 떨어지기 전에 먼저 알려 준다', () => {
  const rd = RD({ gimmick: 'rock' }); let warn = 0, hot = 0; for (let t = 0; t < 20000; t += 200) for (let i = 0; i < CELLS; i++) { const r = rock(rd, i, T0 + t); if (!r) continue; assert.ok(!(r.s > GAP[0] - 20 && r.s < GAP[1] + 10)); r.t < 0 ? warn++ : hot++; } assert.ok(warn > 20 && hot > 20);
});
test('줄은 겹치지 않고, 점수는 1등이 가장 많고, 아이템은 뒤쪽이 더 좋다', () => {
  for (const n of [1, 2, 16, 45]) { const l = grid(n, START()); assert.equal(l.length, n); l.forEach((a, i) => l.slice(i + 1).forEach(b => assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) > 2.6))); assert.ok(l.every(p => Math.abs(p[1]) < WALL)); assert.equal(points(1, n), n > 1 ? 100 : 50); for (let i = 2; i <= n; i++) assert.ok(points(i, n) <= points(i - 1, n) && points(i, n) >= 10); }
  const cnt = p => { const c = {}; for (let i = 0; i < 4000; i++) { const k = roll(p); assert.ok(ITEMS[k]); c[k] = (c[k] || 0) + 1; } return c; }; assert.ok((cnt(1).rocket || 0) > (cnt(0).rocket || 0) * 3);
});
test('한 문제의 흐름: 답 고르기, 달리기, 아이템, 등수 점수, 다음 줄', () => {
  const r = mk({ count: 5 }), { g } = r; for (const c of ['a', 'b', 'c']) { g.attach(c); g.onMsg(c, { t: 'join', play: true, host: c === 'a', token: c, hue: 'abc'.indexOf(c) + 1 }); } g.onMsg('a', { t: 'start' }); until(r, 'think');
  const [A, B, C] = [...g.players.values()], q = g.qs[0]; assert.equal(Object.keys(g.rd.grid).length, 3); g.onMsg('a', { t: 'ans', i: q.a }); g.onMsg('b', { t: 'ans', i: (q.a + 1) % q.c.length }); until(r, 'run'); const s0 = A.x, sent = t => r.out.filter(x => x[1].t === t), at = (c, s, u = 0) => g.onMsg(c, { t: 'm', p: [s * 100, 0, u * 100, 0, 0] });
  at('a', s0 + 900); assert.ok(A.x < s0 + 40, '순간 이동은 안 된다'); r.run(READY + 6000); const row = rowsOf(g.rd).map(s => { const k = Math.ceil((s0 + 20 - s) / L); return s + k * L; }).sort((x, y) => x - y)[0], here = Math.min(row, s0 + 200); at('a', here); at('b', here); at('c', here - 60);
  g.onMsg('a', { t: 'use' }); assert.equal(sent('use').length, 0, '없는 아이템은 못 쓴다'); g.onMsg('c', { t: 'bub' }); assert.equal(C.item, null, '방울 가까이에서만 받는다'); g.onMsg('a', { t: 'bub' }); assert.ok(ITEMS[A.item]); assert.deepEqual(sent('item').map(x => x[0]), ['a'], '아이템은 받은 사람에게만 알린다');
  A.item = 'goo'; g.onMsg('a', { t: 'use' }); const o = g.rd.goo[0]; assert.equal(o.by, A.id); g.onMsg('c', { t: 'ungoo', i: o.i }); assert.equal(g.rd.goo.length, 1, '멀리서는 못 지운다'); g.onMsg('b', { t: 'ungoo', i: o.i }); g.onMsg('b', { t: 'ungoo', i: 'x' }); assert.equal(g.rd.goo.length, 0); at('b', here + 9); C.item = 'splash'; g.onMsg('c', { t: 'use' }); const u = sent('use').at(-1)[1]; assert.equal(u.to, A.id, '바로 앞 카트에게 날아간다'); assert.equal(u.at, r.now() + THROW);
  for (const bad of [{ t: 'm', p: ['x', 1, 2, 3, 4] }, { t: 'm' }, { t: 'use', it: 'rocket' }, { t: 'ungoo' }]) g.onMsg('b', bad); assert.ok(Number.isFinite(B.x));
  until(r, 'rest'); assert.deepEqual(g.rd.win, [B.id]); assert.deepEqual([g.rd.live[B.id][2], g.rd.live[A.id][2], g.rd.live[C.id][2]], [1, 2, 3]); assert.equal(g.rd.live[B.id][0], 100); until(r, 'think'); assert.ok(B.x > A.x || B.place === 1); assert.equal(B.place, 1, '앞 문제의 등수대로 줄을 선다'); assert.ok(B.x >= Math.max(A.x, C.x));
});
test('도중에 들어온 카트는 맨 뒤에서 달리고, 맵을 바꾸면 카트에 타거나 내린다', () => {
  const r = mk({ count: 5 }), { g } = r; g.attach('a'); g.onMsg('a', { t: 'join', play: true, host: true, token: 'a', hue: 1 }); g.onMsg('a', { t: 'start' }); until(r, 'run'); r.run(READY + 3000); g.attach('b'); g.onMsg('b', { t: 'join', play: true, token: 'b', hue: 2 }); const [A, B] = [...g.players.values()]; assert.ok(B.wheels && B.x < A.x); r.run(2000); until(r, 'rest'); assert.ok(g.rd.live[B.id]);
  const x = mk({ count: 5, bots: 3 }); x.g.attach('a'); x.g.onMsg('a', { t: 'join', play: true, host: true, token: 'a', hue: 1 }); x.run(500); x.g.onMsg('a', { t: 'settings', s: { ...x.g.settings, map: 'floor' } }); x.run(1500); assert.ok([...x.g.players.values()].every(p => !p.wheels && Math.abs(p.x) < 30 && Math.abs(p.z) < 30)); x.g.onMsg('a', { t: 'settings', s: { ...x.g.settings, map: 'kart' } }); x.run(500); assert.ok([...x.g.players.values()].every(p => p.wheels && p.x > 500));
});
test('혼자와 로봇 11마리가 끝까지 달리고, 규칙이 골고루 나온다', () => {
  const r = mk({ count: 6, bots: 11 }), { g } = r, seen = new Set(); g.attach('a'); g.onMsg('a', { t: 'join', play: true, host: true, token: 'a', hue: 1 }); g.onMsg('a', { t: 'start' }); let n = 0, ph = ''; while (g.rd.phase !== 'end') { r.run(100); if (g.rd.phase !== ph) { ph = g.rd.phase; if (ph === 'run') seen.add(g.rd.gimmick); if (ph === 'rest') for (const p of g.players.values()) { assert.ok(Number.isFinite(p.score)); if (p.bot) assert.ok(p.x - p.s0 > 500, '로봇이 멈췄다'); } } assert.ok(++n < 9000); } assert.ok(seen.size >= 4, [...seen].join());
});
test('로봇 카트는 앞서 가면 사람을 기다려 주고, 한 사람에게 물풍선을 잇달아 던지지 않는다', () => {
  assert.equal(wait(0, .9), 1); assert.ok(wait(200, .5) < .8 && wait(200, .9) < .8); for (let g = 0; g < 150; g += 5) assert.ok(wait(g + 5, .7) <= wait(g, .7));
  const r = mk({ count: 3, bots: 15, time: 12 }), { g } = r; g.attach('a'); g.onMsg('a', { t: 'join', play: true, host: true, token: 'a', hue: 1 }); const id = g.clients.get('a').pid, me = g.players.get(id); g.onMsg('a', { t: 'start' });
  const gaps = [], wet = []; let n = 0, seen = 0; while (g.rd.phase !== 'end' && n++ < 9000) {       // 1초에 22미터씩 꾸준히 가는 사람 (드리프트도 부스터도 안 쓴다)
    const rd = g.rd, t = r.now() - rd.runAt - READY; if (rd.phase === 'think') g.onMsg('a', { t: 'ans', i: 0 }); if (rd.phase === 'run' && t > 0) { g.onMsg('a', { t: 'm', p: [Math.round((me.s0 + t * .022) * 100), 0, 0, 0, 0] }); if (t > 30000) gaps.push(Math.max(...[...g.players.values()].filter(p => p.bot).map(p => p.x)) - me.x); }
    r.run(100); for (; seen < r.out.length; seen++) { const m = r.out[seen][1]; if (m.t === 'use' && m.to === id && r.out[seen][0] === null) wet.push(m.at); } if (g.rd.phase === 'reveal' || g.rd.phase === 'rest') g.onMsg('a', { t: 'next' });
  }
  assert.ok(gaps.length > 50 && Math.max(...gaps) < 75, '가장 앞선 로봇 ' + Math.max(...gaps)); wet.forEach((t, i) => assert.ok(!i || t - wet[i - 1] >= 14000, '물풍선 사이 ' + (t - wet[i - 1])));
});
test('드리프트하면 부스터가 차고, 문제를 맞히면 더 빨리 찬다', () => {
  const lap = (keen, skill) => { const b = Object.assign(newKart(START(), 0), { keen }), i = { x: 0 }, ai = { skill }; let n = 0; for (let k = 0; k < 60 * 60 && b.s < GOAL; k++) { const now = T0 + k * 1000 / 60; pilot(b, ai, RD(), now, i); i.dash = b.fuel > 0; ride(b, i, RD(), now, 1 / 60); n += b.ev.filter(e => e === 'tank').length; b.ev.length = 0; assert.ok(b.fuel <= MAXFUEL && b.gas >= 0 && b.gas < 1); } return n; };
  const sum = keen => [1, 2, 3, 4, 5, 6].reduce(n => n + lap(keen, 1), 0), good = sum(true), bad = sum(false); assert.ok(bad >= 6 && good > bad * 1.3, `맞힘 ${good}, 틀림 ${bad}`); assert.ok(FILL[1] < FILL[0]); assert.equal(lap(true, 0), 0, '드리프트를 안 하면 안 찬다');
});
test('한 바퀴를 돌아 결승선을 먼저 지난 차례로 등수를 정하고, 1등이 들어오면 10초 뒤에 끝난다', () => {
  assert.ok(Math.abs(lap(GOAL) - LINE) < 1e-6 && GOAL - START() > L && GOAL - START() < L + 12); assert.deepEqual(ranked([{ id: 1, x: 9 }, { id: 2, x: 5 }, { id: 3, x: 7 }, { id: 4, x: 6 }], { 2: 90, 3: 80 }).map(p => p.id), [3, 2, 1, 4]);
  const go = n => { const r = mk({ count: 5 }), { g } = r; 'abcd'.slice(0, n).split('').forEach((c, i) => { g.attach(c); g.onMsg(c, { t: 'join', play: true, host: !i, token: c, hue: i }); }); g.onMsg('a', { t: 'start' }); until(r, 'run'); r.run(READY + 25000); return { r, g, P: [...g.players.values()], at: (c, s) => g.onMsg(c, { t: 'm', p: [Math.round(s * 100), 0, 0, 0, 0] }), fins: () => r.out.filter(x => x[1].t === 'fin').map(x => x[1]) }; };
  { const { r, g, P: [A, B, C, D], at, fins } = go(4); at('a', GOAL - 40); at('b', GOAL - 6); at('c', GOAL - 300); at('d', GOAL - 500); r.run(1000); at('b', GOAL + 3); assert.equal(fins().length, 1); assert.equal(fins()[0].id, B.id); assert.ok(fins()[0].at < r.now() && fins()[0].at > r.now() - 500, '소식이 늦은 만큼 앞당겨 적는다'); assert.equal(g.rd.runEnd, r.now() + TAIL);
    B.item = 'splash'; g.onMsg('b', { t: 'use' }); assert.equal(r.out.filter(x => x[1].t === 'use').length, 0, '골인한 뒤에는 아이템을 못 쓴다'); A.item = 'splash'; g.onMsg('a', { t: 'use' }); assert.notEqual(r.out.filter(x => x[1].t === 'use').at(-1)[1].to, B.id, '골인한 카트에게는 안 날아간다'); r.run(3000); at('a', GOAL + 1); at('b', GOAL + 90); assert.equal(fins().length, 2, '한 번만 센다'); at('d', GOAL - 100); r.run(TAIL - 3200); assert.equal(g.rd.phase, 'run'); until(r, 'rest');
    assert.deepEqual([B, A, D, C].map(p => g.rd.live[p.id][2]), [1, 2, 3, 4], '못 들어온 카트는 앞선 차례대로'); assert.ok(g.rd.live[B.id][3] > 20000 && g.rd.live[D.id][3] === 0); until(r, 'think'); assert.ok([A, B, C, D].every(p => p.x <= START() && p.x > START() - 10), '다음 문제도 출발선에서'); assert.deepEqual(g.rd.fin, {}); assert.ok(B.x >= Math.max(A.x, C.x, D.x)); }
  { const { r, g, at } = go(2); for (const c of 'ab') at(c, GOAL + 2); r.run(200); assert.ok(g.rd.runEnd <= r.now() + 2400, '모두 들어오면 금방 끝난다'); r.run(2600); assert.equal(g.rd.phase, 'rest'); }
  { const { r, g, P, at } = go(2); at('a', GOAL + 2); g.detach?.('b'); r.run(500); g.attach('c'); g.onMsg('c', { t: 'join', play: true, token: 'c', hue: 3 }); const C = [...g.players.values()].find(p => p.id !== P[0].id && p.id !== P[1].id); assert.ok(C.x < GOAL - 50, '늦게 온 카트도 결승선 앞에서 시작한다'); until(r, 'rest'); assert.ok(g.rd.live[C.id]); }
});
test('앞 카트 바로 뒤에 붙으면 바람을 타고 튀어 나간다', () => {
  const tow = (ds, du, sec, o = {}, me = {}) => { const b = Object.assign(newKart(300, 0), { v: 20 }, me); let n = 0, first = 0; for (let i = 0; i < sec * 60; i++) { draft(b, 1, [{ id: 2, s: 300 + ds, u: du, y: b.y, ...o }], 1 / 60); b.calm = Math.max(0, b.calm - 1 / 60); b.boost = 0; for (const e of b.ev.splice(0)) if (e === 'wind') { n++; first ||= i / 60; } } return { b, n, first }; };
  const a = tow(7, 0, WIND.time + 1); assert.equal(a.n, 1); assert.ok(a.first > WIND.time * .8 && a.first < WIND.time * 2.2, a.first); assert.equal(tow(7, WIND.wide + 1.5, 4).n, 0, '옆으로 벗어나면 안 찬다'); assert.equal(tow(WIND.far + 4, 0, 4).n, 0); assert.equal(tow(-7, 0, 4).n, 0, '앞에 있으면 안 찬다'); assert.equal(tow(7, 0, 4, { id: 1 }).n, 0); assert.ok(tow(7, 0, 9).n <= Math.ceil(9 / (WIND.time * .8 + WIND.rest)), '잇달아 타지는 못한다');
  const v = w => { const b = Object.assign(newKart(300, 0), { v: 20 }); drive(b, b => { b.wind = w; return { x: 0 }; }, 3); return b.v; }; assert.ok(v(1) > v(0) * 1.03, '바람을 타면 더 빠르다');
});

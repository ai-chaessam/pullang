import test from 'node:test'; import assert from 'node:assert/strict';
import { GameRoom, isArena } from '../public/js/core/game.js';
const MAPS = ['floor', 'door', 'roll', 'last', 'tail', 'kart', 'snow', 'octo', 'hide', 'gulp', 'cook', 'moon'];
const mk = map => { let now = 1e6; const out = [], g = new GameRoom({ send: (c, m) => out.push([c, JSON.parse(JSON.stringify(m))]), now: () => now, settings: { map, count: 5, bots: 3, time: 12 } }); const join = (c, t, name) => { g.attach(c); g.onMsg(c, { t: 'join', play: true, host: c === 'a', token: t, name }); }; return { g, out, join, run(ms) { for (let i = 0; i < ms; i += 100) { now += 100; g.tick(); } } }; };
const until = (r, f) => { let n = 0; while (!f(r.g.rd)) { r.run(100); assert.ok(++n < 9000); } };
for (const map of MAPS) test(`튕겼다가 돌아오기: ${map}`, () => {
  const play = isArena(map) ? 'run' : 'decide';
  // [나가는 때, 돌아오는 때, 90초 넘게 쉬는가]
  for (const [out, back] of [['think1', 'think1'], [play + 1, play + 1], ['think1', play + 1], [play + 1, 'think2'], [play + 1, play + 2], ['intro2', play + 2], [play + 1, play + 4]]) {
    const r = mk(map), { g } = r, at = s => d => d.n === +s.at(-1) && d.phase === s.slice(0, -1); r.join('a', 'A', '가'); r.join('b', 'B', '나'); r.join('c', 'C', '다'); g.onMsg('a', { t: 'start' }); until(r, d => d.phase === 'think'); const B = () => [...g.players.values()].find(p => p.token === 'B'), q = g.qs[0], tag = `${map} ${out} → ${back}`;
    if (out !== 'think1') g.onMsg('b', { t: 'ans', i: q.a }); until(r, at(out)); if (out.startsWith(play)) r.run(3000); const p0 = B(); p0.score = 777; const { home, team } = p0; g.detach('b'); assert.ok(p0.gone); until(r, at(back)); if (back.startsWith(play)) r.run(5000); r.out.length = 0; r.join('b2', 'B', '나');
    const p = B(), w = r.out.find(x => x[0] === 'b2' && x[1].t === 'welcome')[1]; assert.equal(w.you, p.id); assert.ok(p.score >= 777, `${tag} 점수 ${p.score}`); assert.equal(p.gone || 0, 0); assert.ok([p.x, p.y, p.z].every(Number.isFinite) && (map === 'kart' || Math.abs(p.x) < 60), `${tag} 자리 ${p.x} ${p.z}`); assert.equal([...g.players.values()].filter(x => x.token === 'B').length, 1); assert.equal(w.players.filter(x => x.id === p.id).length, 1);
    const run = w.rd.phase === 'run'; if (map === 'snow') { assert.ok(p.team === 0 || p.team === 1); assert.equal(p.team, team ?? p.team, tag); assert.equal(w.rd.team[p.id], p.team); } if (map === 'cook') { assert.equal(p.home, home, tag); assert.ok(w.rd.crew[p.kit].includes(p.id), tag); } if (map === 'hide' && run) assert.ok(w.rd.spooks[p.id] || out === back, tag); if (map === 'gulp' && run) assert.ok(w.rd.fat[p.id] !== undefined || out === back, tag); if (map === 'tail' && run) assert.ok(p.tails.length >= 0); if (map === 'last' && run) assert.ok(out === back || p.out > 0); if (map === 'kart') assert.ok(p.wheels);
    g.onMsg('b2', { t: 'm', p: [p.x * 100, p.y * 100, p.z * 100, 0, 0] }); until(r, d => d.phase === (isArena(map) ? 'rest' : 'reveal') && d.n >= +back.at(-1)); if (isArena(map)) assert.ok(g.rd.live[p.id], tag + ' 결과에 있다'); until(r, d => d.phase === 'end'); assert.ok(g.end.rank.some(x => x.id === p.id && x.score >= 777), tag); }
});
test('같은 이름표로 다른 창에서 들어오면 먼저 창에 알리고 하나만 남는다', () => { const r = mk('floor'), { g } = r; r.join('a', 'A', '가'); r.join('b', 'B', '나'); r.join('b2', 'B', '나'); assert.ok(r.out.some(([c, m]) => c === 'b' && m.t === 'moved')); assert.equal(g.humans, 2); g.detach('b'); assert.equal(g.humans, 2, '먼저 창이 닫혀도 그대로'); });

test('서버가 다시 켜지면 옛 문제 화면에 머물지 않고 대기실로 돌아온다', async () => {
  const { Play } = await import('../public/js/play.js'), any = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : k === Symbol.iterator ? function* () {} : any, apply: () => any, set: () => true });
  const seen = [], ui = { rd: (rd, fresh) => fresh && seen.push(rd.phase), welcome() {} }, map = new Map(), stage = new Proxy({ av: { map, clear: () => map.clear(), add: p => { const a = { ...p }; map.set(p.id, a); return a; }, label() {}, remove: id => map.delete(id) } }, { get: (t, k) => t[k] ?? any, set: () => true });
  const play = new Play(stage, any, any, ui); play.net = { now: () => Date.now(), send() {} }; const run = play.onmsg ? m => play.onmsg(m) : m => play.on(m);
  const welcome = rd => ({ t: 'welcome', you: 1, now: Date.now(), players: [{ id: 1, name: '별이', kind: 'star', hue: 4, x: 0, y: 0, z: 0, r: 0, f: 0, score: 0 }], rd });
  run(welcome({ phase: 'lobby', map: 'floor', at: 0 })); run({ t: 'rd', rd: { phase: 'intro', map: 'floor', n: 1, total: 5, at: 0 } }); run({ t: 'rd', rd: { phase: 'think', map: 'floor', n: 1, total: 5, at: 0, c: ['1', '2'] } }); assert.deepEqual(seen, ['lobby', 'intro', 'think']);
  run(welcome({ phase: 'lobby', map: 'floor', at: 0 })); assert.equal(seen.at(-1), 'lobby');
});

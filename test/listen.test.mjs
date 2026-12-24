import test from 'node:test'; import assert from 'node:assert/strict';
import { GameRoom } from '../public/js/core/game.js'; import { UNIT_BY_ID } from '../public/js/core/bank.js';
// 듣기 문제만 골라 한 문제를 진행한다. 읽어 줄 말은 문제와 함께, 정답은 정답 때만 나간다
for (const map of ['floor', 'kart']) test(`듣기 문제가 방에서 진행되고 리포트에도 들은 말이 남는다 (${map})`, () => {
  let t = 1e6; const out = [], reps = [], i = UNIT_BY_ID['4-e-3'].t.findIndex(f => f.ear), g = new GameRoom({ now: () => t, send: (c, m) => out.push(JSON.parse(JSON.stringify(m))), report: r => reps.push(r), settings: { map, units: ['4-e-3'], types: [['4-e-3', i]], count: 5, listen: 'me' } });
  g.attach('h'); g.onMsg('h', { t: 'join', host: true }); g.attach('a'); g.onMsg('a', { t: 'join', play: true, sid: 7, no: 1, token: 's7', name: '달콩', kind: 'star' }); g.onMsg('h', { t: 'start' });
  for (let k = 0; k < 4000 && g.rd.phase !== 'reveal'; k++) { t += 100; g.tick(); if (g.rd.phase === 'think' && g.players.values().next().value.ans < 0) g.onMsg('a', { t: 'ans', i: 0 }); }
  const rds = out.filter(m => m.t === 'rd').map(m => m.rd), th = rds.find(r => r.phase === 'think'), rv = rds.find(r => r.phase === 'reveal'), intro = rds.find(r => r.phase === 'intro');
  assert.ok(th.say && th.listen === 'me' && th.answer === undefined && !th.why); assert.equal(intro.say, undefined); assert.equal(rv.say, th.say); assert.ok(rv.why.includes(th.say));
  g.onMsg('h', { t: 'lobby' }); assert.equal(reps[0].qs[0].say, th.say);
});

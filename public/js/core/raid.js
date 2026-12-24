// 대왕 문어 대소동의 진행: 문어가 할 일 정하기, 박치기와 구하기, 진주, 고래, 점수. game.js 의 GameRoom 이 부른다 (g)
// 맞고 붙잡히는 것은 저마다의 기기가 먼저 알고 알려 준다. 로봇 친구 것은 서버가 한다.
import * as O from './octo.js';
const here = g => [...g.players.values()].filter(p => !p.gone), r2 = v => Math.round(v * 100) / 100;
const fresh = p => Object.assign(p, { dmg: 0, saves: 0, held: 0, bopAt: 0 });
export function open(g, rd) { if (!g.qi) g.pearls = 0; rd.hoard = g.pearls; for (const p of here(g)) { fresh(p); if (p.bot) Object.assign(p.body, { held: null, stun: 0, ink: 0 }); } }

export function go(g, now, rd) {
  const l = here(g), pro = l.some(p => !p.bot) ? l.filter(p => !p.bot) : l, acc = pro.length ? pro.filter(p => p.side === rd.answer).length / pro.length : 0;
  Object.assign(rd, { phase: 'run', runAt: now, runEnd: now + O.RUN, atk: [], hp: O.healthFor(l.length), pearl: 0, ko: 0, acc: r2(acc), nap: null }); rd.max = rd.hp; g.atN = g.atN || 0; g.naps = [now + 14500, now + 29500]; g.next = now + O.READY + 300; g.last = '';
  for (const p of l) { fresh(p); p.good = p.side === rd.answer; if (p.bot) Object.assign(p.body, { held: null, stun: 0, ink: 0, did: null, want: 0 }); if (p.ai) p.ai.look = 0; } g.sendRd();
}
const say = (g, o) => { g.rd.atk.push(o); g.send(null, { t: 'atk', o }); };
// 다리 고르기: 그쪽에 가장 가까운 놀고 있는 다리
function arm(rd, now, a) { const busy = new Set(rd.atk.filter(o => o.k !== 'ink' && (!O.over(o, now) || now - (o.end || o.at + O.stay(o)) < 500)).map(o => o.n)); let b = -1, bd = 1.0; for (let n = 0; n < 8; n++) if (!busy.has(n)) { const d = Math.abs(O.angle(O.armA(n) - a)); if (d < bd) { bd = d; b = n; } } return b; }
const crowded = (rd, now, a, m) => rd.atk.some(o => o.k !== 'ink' && !O.over(o, now) && Math.abs(O.angle(o.a - a)) < m);
function act(g, now, rd, l) {
  const C = O.seaOf(rd), G = O.gim(rd), v = G === 'fury' ? .74 : 1, at = k => Math.round(now + O.TELE[k] * v), up = l.filter(p => !p.held), who = up[Math.floor(Math.random() * up.length)], roll = Math.random(), i = () => ++g.atN;
  let k = G === 'ink' ? (roll < .42 ? 'ink' : roll < .8 ? 'slam' : 'grab') : roll < .48 ? 'slam' : roll < .68 ? 'grab' : roll < .84 ? 'sweep' : 'ink'; if (k === g.last && k !== 'slam') k = 'slam'; if (k === 'sweep' && rd.atk.some(o => o.k !== 'ink' && !O.over(o, now))) k = 'slam'; if (!who && k !== 'ink') return; g.last = k;
  if (k === 'ink') { const n = Math.round((G === 'ink' ? 6 : 4) * (1 + rd.size * .45)), L = []; for (let j = 0; j < n; j++) { const p = j < n * .6 && up[Math.floor(Math.random() * up.length)], [x, z] = p ? [p.x + (Math.random() - .5) * 2, p.z + (Math.random() - .5) * 2] : O.startSpot(rd), d = Math.hypot(x, z) || 1, m = Math.max(C.r0 + 1.6, Math.min(C.R - 1, d)) / d; L.push([r2(x * m), r2(z * m), j * 130]); } return say(g, { i: i(), k, n: -1, a: 0, at: at(k), l: L }); }
  const base = Math.atan2(who.x, who.z);
  if (k === 'grab') { const d = Math.max(C.r0 + 2.6, Math.min(C.R - 1.3, Math.hypot(who.x, who.z))), n = arm(rd, now, base); if (n < 0 || crowded(rd, now, base, .4)) return; return say(g, { i: i(), k, n, a: r2(base), d: r2(d), at: at(k), need: 2 + Math.floor(l.length / 12), hits: 0 }); }
  if (k === 'sweep') { const s = Math.random() < .5 ? 1 : -1, a = base - s * .9, n = arm(rd, now, a); if (n < 0) return; return say(g, { i: i(), k, n, a: r2(a), da: r2(s * (2.1 + Math.random() * .8)), at: at(k) }); }
  const add = a => { const n = arm(rd, now, a); if (n >= 0 && !crowded(rd, now, a, .42)) say(g, { i: i(), k: 'slam', n, a: r2(a), at: at('slam'), need: 3 + Math.floor(l.length / 5), hits: 0 }); }; const a = base + (Math.random() - .5) * .3; add(a); if (G === 'twin') add(a + (Math.random() < .5 ? 1 : -1) * (.75 + Math.random() * .5));
}
function hurt(g, now, rd, d) { rd.hp = Math.max(0, rd.hp - d); const n = O.pearlsAt(rd.hp, rd.max), got = n > rd.pearl; rd.pearl = n; if (rd.hp <= 0 && !rd.ko) { rd.ko = now; for (const o of rd.atk) letGo(g, now, rd, o, 0); rd.runEnd = Math.min(rd.runEnd, now + 4200); } return got; }
function letGo(g, now, rd, o, by) { if (o.end || (!o.id && O.over(o, now))) return; o.end = now; const p = o.id && g.players.get(o.id); if (p) { p.held = 0; if (p.bot) p.body.held = null; } g.send(null, { t: 'gone', i: o.i, at: now, by }); }
// 박치기했다고 알려 왔다: i 는 다리(하는 일의 번호), -1 이면 머리
export function bop(g, p, m) {
  const rd = g.rd, now = g.now(); if (rd.map !== 'octo' || rd.phase !== 'run' || rd.ko || p.held || p.gone || now - (p.bopAt || 0) < 480) return; const C = O.seaOf(rd), grace = now - 350; let d = O.force(p.good), o = null;
  if (m.i === -1) { if (!O.dizzy(rd, now) && !O.dizzy(rd, grace) || Math.hypot(p.x, p.z) > C.r0 + 4) return; d *= 2; }
  else { o = rd.atk.find(o => o.i === m.i); if (!o || !(O.soft(o, now) || O.soft(o, grace)) || (o.end && now - o.end > 350) || O.near(C, o, now, p.x, p.z)[0] > C.w + 3.6) return; }
  p.bopAt = now; const got0 = rd.pearl; hurt(g, now, rd, d); p.dmg += d; g.send(null, { t: 'bop', id: p.id, i: m.i, d, hp: rd.hp, ...(rd.pearl > got0 && { pearl: rd.pearl }), ...(rd.ko && { ko: rd.ko, end: rd.runEnd }) });
  if (o && !o.end && ++o.hits >= o.need) { if (o.id) p.saves++; letGo(g, now, rd, o, p.id); }
}
// 붙잡혔다고 알려 왔다. 한 다리는 한 마리만 잡는다
export function held(g, p, m) {
  const rd = g.rd, now = g.now(); if (rd.map !== 'octo' || rd.phase !== 'run' || p.held || p.gone) return; const o = rd.atk.find(o => o.i === m.i); if (!o || o.k !== 'grab' || o.id || o.end || now < o.at - 60 || now > o.at + 900 || Math.hypot(p.x - Math.sin(o.a) * o.d, p.z - Math.cos(o.a) * o.d) > O.GRAB + 2) return;
  o.id = p.id; p.held = o.i; if (p.bot) p.body.held = o; g.send(null, { t: 'held', i: o.i, id: p.id });
}
export function tick(g, now, rd) {
  const l = here(g); if (now >= rd.runEnd) return settle(g, now, rd, l);
  for (const o of rd.atk) if (o.id && !o.end && O.over(o, now)) letGo(g, now, rd, o, 0);
  for (const o of rd.atk) if (o.id && !g.players.has(o.id)) letGo(g, now, rd, o, 0);
  rd.atk = rd.atk.filter(o => now < (o.end || o.at + O.stay(o) + (o.k === 'ink' ? 1600 : 0)) + 1500);
  if (rd.ko) return;
  // 고래가 물대포를 쏘면 문어가 어질어질해진다
  if (g.naps[0] && now >= g.naps[0] - O.WHALE) { const at = Math.round(g.naps.shift()); rd.nap = { at, d: O.napFor(rd.acc), a: r2(Math.random() * 6.28) }; g.send(null, { t: 'nap', nap: rd.nap }); g.next = at + rd.nap.d + 900; }
  if (rd.nap && now >= rd.nap.at && !rd.nap.hit) { rd.nap.hit = 1; for (const o of rd.atk) letGo(g, now, rd, o, 0); }
  if (now >= g.next) { act(g, now, rd, l); g.next = now + (l.length <= 6 ? 1750 : l.length <= 12 ? 1450 : l.length <= 20 ? 1150 : 950) * (O.gim(rd) === 'fury' ? .72 : 1) * (.8 + Math.random() * .4); if (now + 1600 > g.naps[0] - O.WHALE) g.next = Infinity; }
  for (const p of l) if (p.bot) { const b = p.body; if (b.want) { held(g, p, { i: b.want }); b.want = 0; } }
}
// 로봇이 한 걸음 움직인 뒤에 부른다
export function botHit(g, p, now) { const i = O.bump(p.body, g.rd, now); if (i !== null) bop(g, p, { i }); }
function settle(g, now, rd, l) {
  rd.live = {}; let top = null; g.pearls += rd.pearl; rd.hoard = g.pearls;
  for (const p of l) { const d = O.points(p.dmg, p.saves, rd.pearl); p.score += d; rd.live[p.id] = [d, p.score, p.dmg, p.saves]; p.held = 0; if (p.bot) p.body.held = null; if (p.dmg + p.saves && (!top || p.dmg + p.saves * 2 > top.dmg + top.saves * 2)) top = p; }
  rd.win = rd.pearl ? l.map(p => p.id) : []; rd.mvp = top?.id ?? 0; rd.atk = []; rd.nap = null; rd.phase = 'rest'; rd.endAt = now; rd.nextAt = now + 5600; g.sendRd();
}

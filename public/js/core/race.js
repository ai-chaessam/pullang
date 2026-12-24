// 말랑 카트의 진행: 줄 세우기, 출발, 아이템, 결승선, 순위, 로봇 운전. game.js 의 GameRoom 이 부른다 (g)
// 자리는 다른 맵과 같은 칸에 담는다.  p.x = 달린 거리 s, p.y = 길에서 뜬 높이, p.z = 옆으로 벗어난 거리 u, p.r = 튼 각도 q
import { RUN, READY, TAIL, GOAL, MAXFUEL, L, KF, KSENT, WALL, THROW, SHIELD, START, startSpot, newKart, rolling, ride, crash, hurt, kflags, ranked, grid, points, roll, rowsOf, SLOT, ahead, level, pilot } from './kart.js';
const here = g => [...g.players.values()].filter(p => !p.gone), TOP = 46;

// 도중에 들어온 카트는 맨 뒤에서 이어 달린다
export function spot(g) { const l = g.playing ? here(g) : []; if (!l.length) return startSpot(); return [Math.min(GOAL - 60, ...l.map(p => p.x)) - 5, (Math.random() - .5) * 8]; }
// 로봇 친구는 사람보다 조금 느리다. 맨 앞의 사람보다 앞서 가면 속도를 늦춰 기다려 준다(기다리는 거리는 저마다 다르다). 한 사람에게 물풍선을 던지면 DRY 동안 쉰다
const pace = ai => .8 + .14 * ai.skill, WAIT = .26, DRY = 15000;
const part = v => Math.max(0, Math.min(1, v)); export const wait = (gap, skill) => 1 - WAIT * part((gap - 4 - (skill - .5) * 60) / 45) - .22 * part((gap - 45) / 50), LEFT = 150;      // 이보다 멀면 멈춰 있는 사람이라 기다리지 않는다
export const botBody = p => Object.assign(newKart(p.x, p.z), { mul: pace(p.ai) });
// 다른 맵에서 넘어왔으면 카트에 태운다
export function board(g) { for (const p of g.players.values()) { if (p.wheels) continue; [p.x, p.z] = startSpot(); p.y = p.r = p.f = 0; p.wheels = true; p.dirty = true; if (p.bot) p.body = botBody(p); } }

export function lineUp(g, rd) {
  const l = g.qi ? here(g).sort((a, b) => (a.place || 99) - (b.place || 99) || b.x - a.x) : here(g).map(p => [Math.random(), p]).sort((a, b) => a[0] - b[0]).map(a => a[1]), spots = grid(l.length, START()); rd.grid = {}; rd.goo = []; rd.fin = {};      // 문제마다 출발선에서 새로 달린다. 앞 문제의 등수대로 선다
  l.forEach((p, i) => { const [s, u] = spots[i]; rd.grid[p.id] = [Math.round(s * 100) / 100, u]; Object.assign(p, { x: s, y: 0, z: u, r: 0, f: 0, s0: s, item: null, place: i + 1, dirty: true }); if (p.bot) p.body = botBody(p); });
}
export function go(g, now, rd) {
  rd.phase = 'run'; rd.runAt = now; rd.runEnd = now + RUN; rd.goo = []; rd.fin = {}; g.shots = []; g.gooN = 0;
  for (const p of here(g)) { p.s0 = p.x; p.item = null; p.bubAt = 0; if (p.bot) { p.body.keen = p.side === rd.answer; p.body.fuel = p.body.keen ? 3 : 1; p.ai.look = 0; } } g.sendRd();
}
export function tick(g, now, rd) {
  for (const s of g.shots) if (!s.done && now >= s.at) { s.done = true; const p = g.players.get(s.id); if (p?.bot && !shielded(p)) hurt(p.body); } g.shots = g.shots.filter(s => !s.done);
  // 사람이 모두 들어왔으면 뒤따라오는 카트만 잠깐 보고 끝낸다
  const all = here(g), kids = all.filter(p => !p.bot); if (!rd.over && all.length && (kids.length ? kids : all).every(p => rd.fin[p.id])) { rd.over = true; if (rd.runEnd > now + 2400) { rd.runEnd = now + 2400; g.send(null, { t: 'fin', end: rd.runEnd, over: true }); } }
  if (now < rd.runEnd) return; const l = ranked(all, rd.fin), n = l.length; rd.live = {};
  l.forEach((p, i) => { const d = points(i + 1, n); p.place = i + 1; p.score += d; rd.live[p.id] = [d, p.score, i + 1, rd.fin[p.id] ? rd.fin[p.id] - rd.runAt - READY : 0]; }); rd.win = l.slice(0, 1).map(p => p.id); rd.phase = 'rest'; rd.endAt = now; rd.nextAt = now + 5200; g.sendRd();
}
// 결승선을 지났다. 맨 먼저 들어온 카트가 나오면 TAIL 뒤에 끝낸다
function arrive(g, p, late) {
  const rd = g.rd, now = g.now(), first = !Object.keys(rd.fin).length; rd.fin[p.id] = Math.round(Math.max(rd.runAt + READY + 1, now - late)); if (first) rd.runEnd = Math.min(rd.runEnd, now + TAIL); p.item = null; g.send(null, { t: 'fin', id: p.id, at: rd.fin[p.id], end: rd.runEnd });
}
const shielded = p => { if (p.body.shield > 0) { p.body.shield = 0; return true; } return false; };

export function moved(g, p, [x, y, z, r, f]) {
  const rd = g.rd; if (!['lobby', 'run', 'rest'].includes(rd.phase)) return; let s = x / 100;
  if (rd.phase === 'lobby') s = Math.max(-1e5, Math.min(1e5, s)); else s = Math.max(p.s0 - 40, Math.min(p.s0 + Math.max(0, Math.min(g.now(), rd.runEnd + 2500) - rd.runAt - READY) / 1000 * TOP + 30, s));      // 순간 이동은 받아 주지 않는다
  const now = g.now(), v = Math.max(14, Math.min(TOP, (s - p.x) * 1000 / Math.max(50, now - (p.mt || 0)))); p.mt = now; if (rd.phase === 'run' && s >= GOAL && !rd.fin[p.id]) arrive(g, p, Math.min(500, (s - GOAL) / v * 1000));      // 소식이 오기 전에 지나갔으니 그만큼 앞당겨 적는다
  p.x = s; p.y = Math.max(-12, Math.min(20, y / 100)); p.z = Math.max(-WALL, Math.min(WALL, z / 100)); p.r = Math.max(-9, Math.min(9, r / 100)); p.f = (f & KSENT) | (p.f & 128); p.dirty = true;
}
// 아이템 방울: 순위에 맞춰 하나 뽑아 준다
export function bubble(g, p) {
  const rd = g.rd, now = g.now(); if (rd.phase !== 'run' || p.item || rd.fin[p.id] || now < rd.runAt + READY || now - (p.bubAt || 0) < 900 || !rowsOf(rd).some(s => Math.abs(ahead(p.x, s)) < 14)) return; p.bubAt = now;
  const l = ranked(here(g), rd.fin), n = l.length; p.item = roll(n > 1 ? l.indexOf(p) / (n - 1) : .5); p.useAt = now + 1200 + Math.random() * 3500; if (!p.bot) g.send(p.cid, { t: 'item', it: p.item });
}
export function use(g, p) {
  const rd = g.rd, now = g.now(), it = p.item; if (rd.phase !== 'run' || !it || rd.fin[p.id] || now >= rd.runEnd) return; const m = { t: 'use', id: p.id, it }, b = p.body; p.item = null;
  if (it === 'goo') { const o = { i: ++g.gooN, s: Math.round((p.x - 3.6) * 10) / 10, u: Math.round(p.z * 10) / 10, by: p.id }; rd.goo.push(o); if (rd.goo.length > 24) rd.goo.shift(); m.goo = o; }
  if (it === 'splash') { let t = null, d = 1e9; for (const q of here(g)) { if (q === p || rd.fin[q.id] || (b && !q.bot && now < (q.dryTo || 0))) continue; const e = q.x - p.x, w = e > 0 ? e : 400 - e; if (w < d) { d = w; t = q; } } if (t) { t.dryTo = now + DRY; m.to = t.id; m.at = now + THROW; g.shots.push({ id: t.id, by: p.id, at: m.at }); } }
  if (b) { if (it === 'shield') b.shield = SHIELD / 1000; if (it === 'fuel') b.fuel = Math.min(MAXFUEL, b.fuel + 2); if (it === 'rocket') b.rocket = 3.2; }
  g.send(null, m);
}
export function wipe(g, p, i) { const rd = g.rd, k = rd.goo?.findIndex(o => o.i === i) ?? -1; if (k < 0 || Math.abs(ahead(p.x, rd.goo[k].s)) > 16) return; rd.goo.splice(k, 1); g.send(null, { t: 'ungoo', i, id: p.id }); }

export function moveBots(g, now, dt) {
  const rd = g.rd, all = here(g), bots = all.filter(p => p.bot); if (!bots.length || rd.phase === 'end') return; const run = rd.phase === 'run', live = run && now >= rd.runAt + READY, kids = all.filter(p => !p.bot), front = kids.length ? Math.min(GOAL, Math.max(...kids.map(p => p.x))) : null, lead = front ?? Math.min(GOAL, Math.max(...all.map(p => p.x)));
  const who = all.map(p => ({ id: p.id, p, s: p.x, u: p.z, y: level(p.x, p.z) + p.y, f: p.f, done: !!(run && rd.fin[p.id]) }));
  for (const p of bots) {
    const b = p.body, ai = p.ai, inp = ai.wheel ||= { x: 0, hold: false, dash: false }; b.done = run && rd.fin[p.id] || 0; b.lag = run ? lead - b.s : 0; const gap = run && front !== null && b.s - front < LEFT ? b.s - front : 0; b.mul = pace(ai) * wait(gap, ai.skill); if (gap > 5) { b.rocket = Math.min(b.rocket, .05); b.boost = Math.min(b.boost, gap > 40 ? .1 : .5); } if (b.done) { b.mul = .74; b.boost = b.rocket = 0; b.fuel = 0; } let left = dt;
    while (left > .001) { const h = Math.min(1 / 30, left), t = now - (left - h) * 1000; pilot(b, ai, rd, t, inp, rd.goo || [], p.item); ride(b, inp, rd, t, h); left -= h; } if (rolling(rd, now)) crash(b, p.id, who, now); b.ev.length = 0;
    if (live && !b.done && b.s >= GOAL) { arrive(g, p, (b.s - GOAL) / Math.max(14, b.v) * 1000); b.done = 1; }
    if (live && b.lost <= 0 && !b.done) {
      if (!p.item) for (const s of rowsOf(rd)) if (Math.abs(ahead(b.s, s)) < 2.4 && SLOT.some(u => Math.abs(u - b.u) < 1.3)) { p.x = b.s; bubble(g, p); break; }
      if (p.item && now > p.useAt) { const near = all.some(o => o !== p && b.s - o.x > 2 && b.s - o.x < 45); if (p.item !== 'goo' || near || now > p.useAt + 5000) { p.x = b.s; p.z = b.u; use(g, p); } }
      if (b.ground) for (const o of rd.goo) if ((o.by !== p.id || now > (p.useAt || 0) + 900) && Math.abs(ahead(b.s, o.s)) < 1.7 && Math.abs(b.u - o.u) < 1.5) { if (!shielded(p) && b.rocket <= 0) b.goo = 1.3; p.x = b.s; wipe(g, p, o.i); break; }
    }
    if (rd.phase === 'rest' && Math.random() < .006) g.send(null, { t: 'emote', id: p.id, e: [0, 1, 5, 3][Math.floor(Math.random() * 4)] });
    p.x = b.s; p.z = b.u; p.y = b.lost > 0 ? -9 : b.y - level(b.s, b.u); p.r = b.q; p.f = kflags(b); if (b.v > .05 || !b.ground || p.wasOn) p.dirty = true; p.wasOn = b.v > .05;
  }
}

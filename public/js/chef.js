// 말랑 분식집에서 내 기기가 하는 일: 다가가면 저절로 집고 놓기, 서버가 알려 준 부엌 소식 그리기
import * as C from './core/cook.js';
import { T } from './view/kit.js';
const RED = new T.Color('#ef3a14'), near = (p, k) => !p.me ? .35 : p.me.kit === k ? 1 : 0;
export function phase(p, rd) {
  const run = rd.phase === 'run', me = p.me, av = p.stage.av; if (rd.crew) rd.crew.forEach((l, k) => l.forEach(id => { const a = av.map.get(id); if (a) a.kit = k; }));
  if (rd.phase === 'intro' && rd.at0) for (const a of av.map.values()) { const s = rd.at0[a.id]; if (!s) continue; [a.x, a.z] = s; a.lx = a.x; a.lz = a.z; a.y = a.ly = 0; a.r = 0; a.buf.length = 0; if (a.id === p.id && me) Object.assign(me, { x: a.x, y: 0, z: a.z, r: 0, vx: 0, vy: 0, vz: 0, ground: true, swim: false }); if (a.id === p.id) p.stage.cut = true; }
  for (const a of av.map.values()) { a.good = (run || rd.phase === 'rest') && rd.res?.[a.id]?.[0] === rd.answer; hold(p, a, run ? rd.hands?.[a.id] || 0 : 0); } if (me) { me.kit = rd.K ? av.map.get(p.id)?.kit : undefined; me.oil = false; p.dwell = 0; } p.tips = null; p.stage.cook.trickT = 0; p.busy = 0;
}
export const fresh = p => { for (const a of p.stage.av.map.values()) Object.assign(a, { hand: 0, up: 0, carry: false, good: false }); if (p.me) Object.assign(p.me, { hand: 0, kit: undefined }); };
function hold(p, a, h) { a.hand = h; a.carry = !!h; a.up = h ? .75 : .45; if (a.id === p.id && p.me) p.me.hand = h; }
// 다시 들어온 때처럼 단계는 그대로인데 새 소식을 통째로 받았을 때
export function sync(p, rd) { if (rd.crew) rd.crew.forEach((l, k) => l.forEach(id => { const a = p.stage.av.map.get(id); if (a) a.kit = k; })); if (rd.phase === 'run') for (const a of p.stage.av.map.values()) hold(p, a, rd.hands?.[a.id] || 0); if (p.me && rd.K) p.me.kit = p.stage.av.map.get(p.id)?.kit; }
export function msg(p, m) {
  const { rd, stage, sound } = p, O = stage.cook, av = stage.av, fx = stage.fx; if (m.t === 'trick') { rd.box = m.box; O.trickT = O.t; if (O.at) O.at.forEach(([x, z]) => C.BOXX.forEach(q => fx.puff(x + q, .7, z + 5.4, 3, '#c9a8ff'))); sound.play('hex', .8); p.ui.cook?.(m); return; }
  if (rd.phase !== 'run' || !rd.kits) return; for (const [k, kit, ev] of m.l) {
    rd.kits[k] = kit; const v = near(p, k), [cx, cz] = C.centerOf(rd.K, k); for (const e of ev) {
      const [t, id, s, item, hand] = e, a = id && av.map.get(id), mine = id === p.id, q = C.PLACE[s] || [0, 0], head = a ? [a.x, a.y + 1.35, a.z] : [cx + q[0], 1.6, cz + q[1]], to = [cx + q[0], s === 0 ? 1.2 : s < 3 ? 1.4 : s < 8 ? .6 : 1.25, cz + q[1]]; if (a) { hold(p, a, hand || 0); a.hs = .3; av.bump(id, 3); } if (mine) { p.busy = 0; p.dwell = 0; } if (!O.ready) continue;
      if (t === 'take') sound.play('lift', mine ? 1 : v * .25);
      if (t === 'put') { O.toss(item, head, to); if (s === 0) { fx.drip(cx, 1.35, cz, '#ef4a1c', 5); sound.play('plop', mine ? 1 : v * .4); } else sound.play(s === 2 ? 'sizzle' : 'pat', mine ? 1 : v * .4); }
      if (t === 'dish') { sound.play('dish', mine ? 1 : v * .4); fx.ring(to[0], to[1] + .2, to[2], 1.3, .35, '#ffe9a0'); }
      if (t === 'done') { sound.play('ding', v * .9); fx.ring(to[0], to[1] + .3, to[2], 2.2, .5, '#ffd84a'); if (v) fx.confetti(to[0], to[1] + .6, to[2], 12, 4); }
      if (t === 'serve') { const c = e[5], end = e[6], x = to[0], z = to[2] - 1.0, seat = O.seat[k * 3 + s - 8]; if (seat) { seat.hop = 1; if (end) { seat.ok = true; seat.h = item; } } O.toss(item, head, [x, 1.35, z + .5], { d: .26 }); O.text(x, 2.7, z, 16 + Math.min(15, c), end === 3 ? 2.6 : 1.9); const A = a ? [a.x, 1.2, a.z] : [x, 1.4, z + 2]; for (let i = 0; i < Math.min(7, c); i++) O.toss(0, [x, 1.6, z + .4], [A[0] + (i % 3 - 1) * .3, A[1], A[2]], { t: -.12 - i * .055, d: .42, h: 1.4, s0: .9, s1: .55, t0: i }); sound.play('coin', mine ? 1 : v * .5); if (end === 3) { fx.confetti(x, 2.6, z, 70, 8); sound.play('good', v * .8); } else if (end) sound.play('yum', v * .6); }
      if (t === 'huff') { const seat = O.seat[k * 3 + s - 8]; if (seat) seat.ok = false; sound.play('huff', v * .8); }
      if (t === 'new') sound.play(item ? 'king' : 'bell', v * (item ? .9 : .35));
      if (t === 'boil') { const y = 1.3; for (let i = 0; i < (v ? 46 : 18); i++) { const a = Math.random() * 6.28, w = 2.5 + Math.random() * 4; fx.one(cx + Math.sin(a) * 1.2, y, cz + Math.cos(a) * 1.2, Math.sin(a) * w, 3 + Math.random() * 6, Math.cos(a) * w, .12 + Math.random() * .22, .8 + Math.random() * .5, RED, { g: 18 }); } fx.ring(cx, .2, cz, 4.4, .6, '#ff5a2a'); if (v >= 1) stage.shake = 1.6; sound.play('boil', v); }
      if (t === 'burn') { fx.puff(to[0], 1.7, to[2], 26, '#3b3440', 3.4); sound.play('fizz', v); }
      if (v || t === 'boil') p.ui.cook?.({ t, k, id, s, item, hand, c: e[5], end: e[6], mine, my: v >= 1 });
    }
  }
  p.ui.cook?.({ t: 'kits' });
}
export function frame(p, dt, now, me, a, inp) {
  const { rd, stage } = p, kit = rd.kits?.[me.kit]; p.tips = null; if (rd.phase !== 'run' || !kit || now >= rd.runEnd) { p.dwell = 0; return; } const [cx, cz] = C.centerOf(rd.K, me.kit), h = me.hand || 0, pals = []; for (const o of stage.av.map.values()) if (o !== a && o.kit === me.kit) pals.push(o.hand || 0);
  p.tips = now > rd.runAt + 400 ? C.todo(kit, h, rd, now, pals) : null; const s = C.touching(me.x - cx, me.z - cz, inp.x, inp.z), w = s >= 0 ? C.can(kit, s, h, rd, now) : ''; p.rolling = w === 'roll'; if (p.rolling && now - (p.rolledAt || 0) > 330) { p.rolledAt = now; p.sound.play('rolly', .7); stage.av.bump(p.id, 2.4); }
  if (!w || w === 'roll') { p.dwell = 0; p.at0 = -1; return; } if (s !== p.at0) { p.at0 = s; p.dwell = 0; } p.dwell = (p.dwell || 0) + dt * 1000; const need = w === 'swap' ? C.SWAP : C.HAND * (me.good ? .45 : 1); if (p.dwell > need && now - (p.busy || 0) > 420) { p.busy = now; p.net.send({ t: 'm', p: [Math.round(me.x * 100), 0, Math.round(me.z * 100), Math.round(me.r * 100), a.f & 383] }); p.net.send({ t: 'do', s }); }
}

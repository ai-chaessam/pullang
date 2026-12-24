// 말랑 카트: 내 카트를 몰고, 부딪치고, 아이템을 쓰고, 소식을 주고받는다. play.js 가 부른다 (P)
import { FULL, MAXFUEL, GOAL, byFin, draft, pilot, newKart, ride, crash, hurt, kflags, rolling, rowsOf, SLOT, ahead, place, level, startSpot, READY, RUN, THROW, SHIELD, KF, ITEMS } from './core/kart.js';
const SEND = 180;

export function seat(P, p) {              // 말랑이를 카트에 태운다
  const a = P.stage.av.map.get(p.id); if (!a) return; const me = p.id === P.id; a.buf.length = 0; a.kart = me; a.kb = [];
  if (me) a.k = P.me = Object.assign(newKart(p.x, p.z), { id: p.id }); else a.k = { s: p.x, u: p.z, h: 0, q: p.r || 0, v: 0, f: p.f | 0, y: level(p.x, p.z) };
}
export function unseat(P, a) { a.kart = false; a.k = a.kb = a.seat = null; a.big = 1; }
export function heard(a, t, x, y, z, r, f) { if (!a.kb) return; a.f = f; a.kb.push({ t, s: x / 100, h: y / 100, u: z / 100, q: r / 100, f }); if (a.kb.length > 3) a.kb.shift(); }

export function phase(P, rd) {
  const { me } = P, av = P.stage.av;
  if (rd.phase === 'intro' && rd.grid) {      // 순위대로 줄을 선다
    for (const [id, [s, u]] of Object.entries(rd.grid)) { const a = av.map.get(+id); if (!a?.k) continue; if (a.kart) Object.assign(me, newKart(s, u), { id: me.id }); else { Object.assign(a.k, { s, u, h: 0, q: 0, v: 0, f: 0, y: level(s, u) }); a.kb.length = 0; a.f = 0; } } P.stage.cut = true;
  }
  if (rd.phase === 'intro' || rd.phase === 'lobby') { P.item = null; P.race = { taken: {}, shots: [] }; }
  if (rd.phase === 'run') { rd.goo ||= []; P.race = { taken: {}, shots: [] }; P.rank = 0; rd.fin ||= {}; if (me) { const r = rd.res?.[P.id]; me.keen = !!r && r[0] === rd.answer; me.fuel = me.keen ? 3 : 1; me.gas = 0; me.done = rd.fin[P.id] || 0; } }
}
export function msg(P, m) {
  const { me, rd, stage, sound, race } = P, av = stage.av, a = av.map.get(m.id), mine = m.id === P.id;
  if (m.t === 'fin') return fin(P, m);
  if (m.t === 'item') { P.item = m.it; sound.play('item'); return; }
  if (m.t === 'ungoo') { if (rd.goo) rd.goo = rd.goo.filter(o => o.i !== m.i); if (a?.x) { stage.fx.drip(a.x, a.y + .4, a.z, '#7ddc3f', 6); if (!mine) sound.play('splat', .25); } return; }
  if (m.t !== 'use') return; if (mine) P.item = null;
  if (m.goo) { (rd.goo ||= []).push(m.goo); if (rd.goo.length > 24) rd.goo.shift(); sound.play('plop', mine ? 1 : .3, side(P, a)); }
  if (m.to) { const k = a?.k; race.shots.push({ by: m.id, id: m.to, at: m.at, s: k?.s, u: k?.u }); sound.play('toss', mine || m.to === P.id ? 1 : .25, side(P, a)); if (m.to === P.id) sound.play('warn'); if (m.to === P.id) P.ui.race?.('watch', name(P, m.id)); }
  if (m.it === 'rocket') { sound.play('rocket', mine ? 1 : .3, side(P, a)); if (a?.x) stage.fx.ring(a.x, a.y + .5, a.z, 4, .5, '#ffb04a'); }
  if (!mine) return; if (m.it === 'shield') { me.shield = SHIELD / 1000; sound.play('shield'); } if (m.it === 'fuel') { me.fuel = Math.min(MAXFUEL, me.fuel + 2); sound.play('pick'); } if (m.it === 'rocket') { me.rocket = 3.2; me.spin = me.goo = 0; stage.shake = 1; }
}
// 결승선을 지났다는 소식. 누가 처음 들어오면 끝나는 때(end)가 정해진다
function fin(P, m) {
  const { rd, stage, sound } = P; rd.runEnd = m.end; if (m.over) { rd.over = true; return; } rd.fin[m.id] = m.at; const n = Object.keys(rd.fin).length, a = stage.av.map.get(m.id), mine = m.id === P.id;
  for (const e of [-1, 1]) { place(GOAL, e * 7.4, V); stage.fx.confetti(V.x, level(GOAL, 0) + 3.4, V.z, n === 1 || mine ? 46 : 14, 7); } if (a && n <= 3) { a.emote = 5; a.emoteT = 2.4; }
  if (mine) { sound.play('finish'); P.ui.race?.('goal', '', Object.values(rd.fin).filter(t => t <= m.at).length, m.at - rd.runAt - READY); } else { if (!P.id || n === 1) sound.play(P.id ? 'horn' : 'finish', P.id ? .6 : 1); if (n === 1) P.ui.race?.('first', name(P, m.id), 0, m.at - rd.runAt - READY); }
}
const V = {}, side = (P, o) => P.me && o?.k ? Math.max(-.8, Math.min(.8, (o.k.u - P.me.u) / 9)) : 0;      // 왼쪽 소리인지 오른쪽 소리인지
const name = (P, id) => P.people.get(id)?.name || '';
const pop = (P, b, a) => { if (!(b.shield > 0)) return false; b.shield = 0; P.sound.play('unshield'); P.stage.fx.ring(a.x, a.y + .8, a.z, 3.4, .4, '#9be8ff'); P.stage.fx.puff(a.x, a.y + .8, a.z, 14, '#c8f4ff', 6); return true; };

export function frame(P, dt, now, a) {
  const { me, rd, stage, sound, race } = P, av = stage.av, inp = P.input.read(), live = rolling(rd, now), run = rd.phase === 'run', K = P.wheel ||= { x: 0, hold: false, dash: false };
  K.x = Math.max(-1, Math.min(1, inp.x)); K.hold = inp.hold || inp.jump; K.dash = inp.dash; if (inp.emote !== null) { if (rd.phase === 'think') P.ui.pick(inp.emote); else P.net.send({ t: 'emote', e: inp.emote }); }
  const all = [...av.map.values()].filter(o => o.k && !(o.f & 128)), past = o => run && !!rd.fin?.[o.id]; me.lag = run ? Math.max(0, ...all.map(o => Math.min(o.k.s, GOAL) - me.s)) : 0; if (rd.phase === 'lobby') me.fuel = Math.max(1, me.fuel);
  if (run && !me.done && me.s >= GOAL) { me.done = now; me.drift = me.dc = 0; P.item = null; stage.shake = .8; } if (run && me.done) { pilot(me, P.auto ||= { skill: .5 }, rd, now, K, [], 'x'); K.dash = false; me.mul = .74; me.boost = Math.min(me.boost, .3); }      // 골인한 뒤에는 저절로 천천히 달린다
  let left = Math.min(dt, .1); while (left > 1e-4) { const h = Math.min(1 / 60, left); ride(me, K, rd, now - (left - h) * 1000, h); K.dash = false; left -= h; }
  if (live) {
    const near = all.map(o => ({ id: o.id, s: o.k.s, u: o.k.u, y: o.k.y, f: o.f, done: past(o) })), w0 = me.wind, hit = crash(me, P.id, near, now); draft(me, P.id, near, dt); if (w0 < .25 && me.wind >= .25) sound.play('pass', .7); if (hit) { av.bump(hit.id, 4); av.bump(P.id, 4); sound.play('bump', me.done ? .2 : 1, side(P, av.map.get(hit.id))); }
    for (const o of all) { if (!o.k || o.id === P.id) continue; const d = o.k.s - me.s, was = o.gap; o.gap = d; if (was !== undefined && was * d < 0 && Math.abs(was) < 6 && Math.abs(d) < 6 && Math.abs(was - d) / Math.max(.004, dt) > 3) sound.play('pass', .9, side(P, o)); }      // 스쳐 지나갈 때
    if (run && !me.done && GOAL - me.s < 170 && P.sight !== rd.n) { P.sight = rd.n; P.ui.race?.('near'); }
    if (run && me.lost <= 0 && !me.done) {
      for (const s of rowsOf(rd)) if (Math.abs(ahead(me.s, s)) < 1.7) SLOT.forEach((u, i) => { const k = s + ',' + i; if (Math.abs(u - me.u) > 1.35 || me.y - level(me.s, me.u) > 2.4 || now - (race.taken[k] || 0) < 2900) return; race.taken[k] = now; place(s, u, a.at ||= {}); stage.fx.puff(a.at.x, me.y + 1.2, a.at.z, 16, '#fff0fb', 7); sound.play('box'); if (!P.item) P.net.send({ t: 'bub' }); });
      if (me.ground) for (const o of rd.goo || []) if (!o.hit && (o.by !== P.id || me.s - o.s < -1 || me.s - o.s > 400) && Math.abs(ahead(me.s, o.s)) < 1.7 && Math.abs(me.u - o.u) < 1.55) { o.hit = true; P.net.send({ t: 'ungoo', i: o.i }); if (me.rocket > 0 || pop(P, me, a)) continue; me.goo = 1.3; me.boost = 0; sound.play('goo'); stage.shake = .5; }
      if (inp.ball && P.item && now - (P.used || 0) > 300) { P.used = now; P.net.send({ t: 'use' }); }
    }
  }
  for (const o of race.shots) if (!o.done && now >= o.at) { o.done = true; const q = av.map.get(o.id); if (!q?.x) continue; stage.fx.drip(q.x, q.y + 1.2, q.z, '#5cc8ff', 22); stage.fx.ring(q.x, q.y + .3, q.z, 3.6, .45, '#8fe0ff'); sound.play('splash', o.id === P.id || o.by === P.id ? .8 : .2); if (o.id === P.id && !pop(P, me, a)) hurt(me); if (o.by === P.id) P.ui.race?.('hit', name(P, o.id)); }
  for (const e of me.ev.splice(0)) {
    if (e === 'boost' || e === 'pad' || e === 'mini' || e === 'mini2') { sound.play(e === 'mini' ? 'mini' : 'boost'); if (e !== 'mini') stage.shake = .5; if (e === 'mini2') stage.fx.confetti(a.x, a.y + .4, a.z, 14, 5); }
    else if (e === 'wind') { sound.play('boost'); sound.play('charge1', .6); stage.shake = .6; stage.fx.ring(a.x, a.y + .7, a.z, 3.4, .45, '#d8fbff'); P.ui.race?.('wind'); } else if (e === 'hop') sound.play('hop'); else if (e === 'trick') { sound.play('trick'); stage.fx.confetti(a.x, a.y + .8, a.z, 18, 6); } else if (e === 'wall') { sound.play('wall'); stage.shake = .7; stage.fx.puff(a.x, a.y + .5, a.z, 6); } else if (e === 'land') { sound.play('kland'); stage.shake = .5; av.bump(P.id, 7); } else if (e === 'tank') { sound.play('charge2'); sound.play('pick', .5); stage.fx.ring(a.x, a.y + .3, a.z, 2.6, .4, '#ffb31f'); } else if (e === 'fall') sound.play('fall'); else if (e === 'back') sound.play('back'); else if (e === 'spin') { sound.play('spin'); stage.shake = 1; av.bump(P.id, 8); P.ui.race?.('spin'); } 
  }
  const full = !me.drift ? 0 : me.dc > FULL[1] ? 3 : me.dc > FULL[0] ? 2 : 1; if (full > (P.full || 0) && full > 1) sound.play(full > 2 ? 'charge2' : 'charge1'); P.full = full;      // 드리프트가 한 칸씩 찰 때
  me.f = a.f = kflags(me) | (a.f & 128); sound.engine?.(live || run || me.v > 1 ? .18 + me.v / 42 : 0, me.ground ? full : 0, me.boost > 0 || me.rocket > 0 ? 1 : 0);
  const p = [me.s, me.lost > 0 ? -9 : me.y - level(me.s, me.u), me.u, me.q].map(v => Math.round(v * 100)), key = p.map(v => Math.round(v / 4)) + ',' + a.f; if (now - P.sent > SEND && key !== P.last && ['lobby', 'run', 'rest'].includes(rd.phase)) { P.sent = now; P.last = key; P.net.send({ t: 'm', p: [...p, a.f] }); }
}
// 지금 순위 (앞선 차례대로 말랑이 번호)
export function order(P) { const { rd } = P; if (rd.phase === 'rest' && rd.live) return Object.entries(rd.live).sort((a, b) => a[1][2] - b[1][2]).map(e => +e[0]); return [...P.stage.av.map.values()].filter(a => a.k && !(a.f & 128)).sort(byFin(rd.phase === 'run' && rd.fin, a => a.id, a => a.k.s)).map(a => a.id); }
export { READY, RUN, ITEMS, KF, GOAL };

// 꿀꺽 말랑이에서 내 기기가 하는 일: 먹은 것 알리기, 친구 삼키기, 배 속에 들어갔다 나오기, 몸집과 순위
import * as G from './core/gulp.js';
const near = (p, x, z, k = 1) => p.me ? Math.max(0, 1 - Math.hypot(x - p.me.x, z - p.me.z) * .045 / Math.sqrt(k)) : .3;
const fat = (a, w) => { a.w = w; a.kk = G.kOf(w); };
export function phase(p, rd) {
  const run = rd.phase === 'run', now = p.now(), me = p.me, C = G.cityOf(rd); for (const a of p.stage.av.map.values()) { a.inn = 0; a.gape = 0; if (rd.phase !== 'rest') a.belly = []; fat(a, run || rd.phase === 'rest' ? rd.fat?.[a.id] ?? a.w ?? 0 : 0);
    const s = run && now < rd.runAt + 2500 && rd.at0?.[a.id]; if (s) { [a.x, a.z, a.r] = s; a.lx = a.x; a.lz = a.z; a.y = a.ly = 0; a.buf.length = 0; if (a.id === p.id && me) Object.assign(me, { x: a.x, y: 0, z: a.z, r: a.r, vx: 0, vy: 0, vz: 0, ground: true, see: 1 }); } }
  if (run) { rd.eat ||= {}; p.pop = 0; } if (me) Object.assign(me, { k: run ? p.stage.av.map.get(p.id)?.kk || 1 : 1, fly: null, inside: 0, honk: 0, safe: now + G.SAFE }); p.ask = {}; p.fear = 0; p.warn = 0; p.stage.gulp.newT = -9; crown(p);
}
export const fresh = p => { for (const a of p.stage.av.map.values()) Object.assign(a, { size: 1, kk: 1, w: 0, gape: 0, inn: 0, belly: null }); if (p.me) Object.assign(p.me, { k: 1, fly: null, inside: 0 }); };
// 가장 큰 말랑이가 왕관을 쓴다
export function crown(p) { let b = 1.2; p.big = null; for (const a of p.stage.av.map.values()) if ((a.kk || 1) > b) { b = a.kk; p.big = a.id; } }
function grow(p, a, w) {
  const was = a.kk || 1; fat(a, w); if (a.id !== p.id || !p.me) return; p.me.k = a.kk; const s = G.STEPS.findLast(([n]) => a.kk >= n && was < n); if (s) { p.stage.gulp.newT = p.stage.gulp.t; p.stage.gulp.newN = s[0]; p.sound.play('level'); p.stage.fx.ring(a.x, .15, a.z, 2.6 * a.kk, .6, '#ffe14a'); p.ui.feast?.({ t: 'step', name: s[1] }); }
  if (a.kk > 6.3 && !p.warn) { p.warn = 1; p.sound.play('uhoh'); p.ui.feast?.({ t: 'warn' }); }
}
export function msg(p, m) {
  const { rd, stage, sound } = p, av = stage.av, fx = stage.fx, O = stage.gulp; if (rd.phase !== 'run' || !O.ready) return; const C = G.cityOf(rd);
  if (m.t === 'eat') for (let i = 0; i < m.l.length; i += 2) { const id = m.l[i], n = m.l[i + 1], a = av.map.get(id), o = C.items[n]; if (!o) continue; if (id === p.id && p.ask[n]) { delete p.ask[n]; rd.eat[n] = m.at; continue; } if (rd.eat[n] > m.at - 400) { rd.eat[n] = m.at; if (p.ask[n]) { delete p.ask[n]; const me = av.map.get(p.id); if (me) grow(p, me, Math.max(0, me.w - o.t.w)); } if (a) grow(p, a, a.w + o.t.w); continue; } rd.eat[n] = m.at; if (!a) continue; if (o.car !== undefined) G.carAt(C, o, m.at); O.suck(o, a); grow(p, a, a.w + o.t.w); if (o.t.w > 4) sound.play('swallow', near(p, o.x, o.z, a.kk) * .5); }
  if (m.t === 'chomp') { const a = av.map.get(m.by), q = av.map.get(m.id), mine = m.id === p.id, by = m.by === p.id; if (a) { a.gape = 1; grow(p, a, m.a); av.bump(m.by, -5); } if (q) { q.inn = m.at; q.by = m.by; fat(q, m.b); q.emote = 2; q.emoteT = 1.6; } if (mine && p.me) Object.assign(p.me, { k: q.kk, safe: m.safe, inside: a?.kk || 1, fly: { at: m.at, to: m.to, by: m.by } }); if (q) q.safeT = m.safe; sound.play('chomp', mine || by ? 1 : q ? near(p, q.x, q.z) * .7 : .3); if (mine) { stage.shake = 1; } if (by) stage.shake = .5; p.ui.feast?.(m); }
  if (m.t === 'burst') { const a = av.map.get(m.id), mine = m.id === p.id; if (a) { const k = a.kk; fat(a, m.w); a.belly = []; a.vsq = -9; if (mine && p.me) { p.me.k = a.kk; p.warn = 0; p.me.vy = 9; p.me.y = Math.max(.05, p.me.y); p.me.ground = false; } fx.confetti(a.x, k * .8, a.z, 150, 16); fx.ring(a.x, .2, a.z, k * 2.4, .7, '#ffe14a'); fx.ring(a.x, k * .6, a.z, k * 1.7, .5); const d = near(p, a.x, a.z, k); if (d > .3) stage.shake = 1.8 * d; sound.play('pop', mine ? 1 : Math.max(.35, d)); } p.ui.feast?.(m); }
  crown(p);
}
export function frame(p, dt, now, me, a) {
  const { rd, stage, sound } = p; if (rd.phase !== 'run' || !stage.gulp.ready) { p.fear = 0; me.k = 1; return; } const l = [...stage.av.map.values()], C = G.cityOf(rd);
  if (me.fly && now < me.fly.at) { const e = stage.av.map.get(me.fly.by); if (e) { me.x = e.x; me.y = (e.big || 1) * .3; me.z = e.z; } p.fear = 0; return; } if (me.inside) { me.inside = 0; }
  // 서버가 받아 주지 않은 것은 되돌린다
  for (const i in p.ask) if (now - p.ask[i] > 1800) { delete p.ask[i]; delete rd.eat[i]; grow(p, a, Math.max(0, a.w - C.items[i].t.w)); }
  if (!me.fly && now < rd.runEnd) { const got = G.bites(me, rd, now); if (got.length) { me.steps ||= []; let top = 0; for (const i of got) { const o = C.items[i]; rd.eat[i] = now; p.ask[i] = now; me.steps.push(i); stage.gulp.suck(o, a); a.w += o.t.w; top = Math.max(top, o.t.w); } grow(p, a, a.w); p.bite = now - (p.biteAt || 0) < 900 ? Math.min(8, (p.bite || 0) + 1) : 0; p.biteAt = now; if (top > 4) { sound.play('swallow', 1); if (top > 11) { sound.play('crunch', Math.min(1, .5 + top * .01)); stage.shake = Math.min(1, .3 + top * .008); } stage.av.bump(p.id, 3); } else sound.play('nom', .75); stage.fx.puff(a.x + Math.sin(a.r) * me.k * .6, me.k * .4, a.z + Math.cos(a.r) * me.k * .6, top > 4 ? 6 : 2); }
    const q = G.prey(me, l.map(o => ({ id: o.id, x: o.x, z: o.z, k: o.kk || 1, inn: o.inn, safe: o.safeT, ref: o })), p.id, now); if (q && now - (p.askq || 0) > 350) { p.askq = now; p.net.send({ t: 'chomp', id: q.id }); } }
  // 나를 삼킬 만큼 큰 말랑이가 가까우면 가장자리가 어두워진다
  let d = 99; if (now > (me.safe || 0) && !me.fly) for (const o of l) if (o !== a && (o.kk || 1) > me.k * G.RATIO) d = Math.min(d, Math.hypot(o.x - me.x, o.z - me.z) - G.BODY * (o.kk + me.k)); const f = Math.max(0, Math.min(1, (3.4 + me.k * .4 - d) / 3.4)) * .8; p.fear = (p.fear || 0) + (f - (p.fear || 0)) * Math.min(1, dt * 5);
}

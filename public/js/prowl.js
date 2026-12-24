// 유령 저택 숨바꼭질에서 내 기기가 하는 일: 변신하기, 덮치기, 잡은 것 알리기, 사탕 줍기, 두근거림
import * as H from './core/hide.js';
const near = (p, x, z) => p.me ? Math.max(.08, 1 - Math.hypot(x - p.me.x, z - p.me.z) * .06) : .4;
export function phase(p, rd) {
  const run = rd.phase === 'run', keep = run || rd.phase === 'rest', now = p.now(); for (const a of p.stage.av.map.values()) { a.spook = keep ? rd.spooks?.[a.id] || 0 : 0; a.form = keep ? rd.forms?.[a.id] ?? -1 : -1; if (!keep) a.flip = 0; if (run && !(a.flip > now)) a.flip = 0; a.warm = 0; a.vis = 0; a.diz = 0;
    const s = run && now < rd.runAt + 2500 && rd.at0?.[a.id]; if (s) { [a.x, a.z, a.r] = s; a.lx = a.x; a.lz = a.z; a.y = a.ly = 0; a.buf.length = 0; if (a.id === p.id && p.me) Object.assign(p.me, { x: a.x, y: 0, z: a.z, r: a.r, vx: 0, vy: 0, vz: 0, ground: true }); } }
  const g = rd.res?.[p.id]?.[0] === rd.answer; if (p.me) Object.assign(p.me, { spook: run ? rd.spooks?.[p.id] || 0 : 0, form: run ? rd.forms?.[p.id] ?? -1 : -1, flip: 0, dizzy: 0, knock: undefined, pop: false }); if (run) { p.left = rd.left0?.[p.id] ?? H.chargesFor(g); p.sweets = 0; } p.asked = {}; p.beat = 0; p.fear = 0;
}
export function msg(p, m) {
  const { rd, stage, sound } = p, av = stage.av, fx = stage.fx, a = av.map.get(m.id), mine = m.id === p.id; if (rd.phase !== 'run' || !rd.spooks) return; const O = stage.hide, seen = a && (mine || !p.me || !p.me.spook || a.spook || a.vis > .4);
  if (m.t === 'morph') { if (m.k < 0) delete rd.forms[m.id]; else rd.forms[m.id] = m.k; if (a) { a.form = m.k; a.pop = 0; if (seen) { fx.puff(a.x, .7, a.z, 10); fx.ring(a.x, .3, a.z, 1.9, .4, '#c9a6ff'); } } if (mine) { p.left = m.left; if (p.me) p.me.form = m.k; } if (mine || (seen && a)) sound.play('morph', mine ? 1 : near(p, a.x, a.z) * .5); if (mine) p.ui.spook?.(m); }
  if (m.t === 'nab') { rd.spooks[m.id] = 2; delete rd.forms[m.id]; if (a) { a.spook = 2; a.form = -1; a.flip = m.flip; a.vis = 1; fx.confetti(a.x, 1, a.z, 26, 6); fx.ring(a.x, .4, a.z, 2.8, .5, '#ffe14a'); av.bump(m.id, 9); a.emote = 2; a.emoteT = 1.5; } const b = av.map.get(m.by); if (b) { b.emote = 0; b.emoteT = 1.4; } if (mine && p.me) Object.assign(p.me, { spook: 2, form: -1, flip: m.flip, dashT: 0, vx: 0, vz: 0, frozen: 0 }); const big = mine || m.by === p.id; sound.play('nab', big ? 1 : a ? near(p, a.x, a.z) * .7 : .3); if (mine) sound.play('turn'); if (big) stage.shake = 1; p.ui.spook?.(m); }
  if (m.t === 'thunk') { const o = H.houseOf(rd).props[m.i]; if (o) { O.thunk(m.i, a?.x ?? 0, a?.z ?? 0); fx.puff(o.x, .5, o.z, 8); if (!mine) sound.play('thunk', near(p, o.x, o.z) * .6); if (a) a.diz = p.now() + 1000; } }
  if (m.t === 'candy') { rd.got?.push(m.i); const s = H.houseOf(rd).sweets[m.i]; if (s && (seen || !p.me)) fx.ring(s[0], .7, s[1], 1.6, .35, '#ffd23f'); if (mine) { sound.play('pick'); p.sweets = (p.sweets || 0) + 1; } p.ui.spook?.(m); }
}
// 버튼이 하는 일을 정한다. 숨는 말랑이의 '밀치기'는 변신, 술래의 '밀치기'는 덮치기
export function aim(p, inp, me, rd, now) {
  p.near = null; if (rd.phase !== 'run') return; const B = H.houseOf(rd);
  if (!me.spook) { const q = H.nearProp(B, me.x, me.z); p.near = q && q.k !== me.form && p.left > 0 ? q : null; if (inp.dash) { inp.dash = false; if (now - (p.asked.m || 0) > 250) { p.asked.m = now; if (p.near) p.net.send({ t: 'morph', k: p.near.k }); else p.ui.spook?.({ t: 'no', left: p.left }); } } return; }
  if (inp.dash && me.dashCd <= 0 && !(now < me.flip) && !(me.dizzy > 0) && !H.counting(rd, now)) { const q = H.pounce(B, me, [...p.stage.av.map.values()], p.id); if (q) { me.r = Math.atan2(q.x - me.x, q.z - me.z); inp.x = inp.z = 0; } p.sound.play('swoop'); }
}
export function frame(p, dt, now, me, a) {
  const { rd, stage, sound } = p; stage.hide.near = p.near; if (rd.phase !== 'run') { p.fear = 0; return; } a.spook = me.spook; const l = [...stage.av.map.values()];
  if (me.pop) { me.pop = false; if (now - (p.asked.m || 0) > 250) { p.asked.m = now; p.net.send({ t: 'morph', k: -1 }); } }
  if (me.spook && (me.dashT > 0 || me.knock !== undefined)) { const q = H.catches(me, l, p.id); if (q && now - (p.asked[q.id] || 0) > 400) { p.asked[q.id] = now; me.knock = undefined; p.net.send({ t: 'nab', id: q.id }); } }
  if (me.knock !== undefined) { const i = me.knock; me.knock = undefined; me.dizzy = 1; a.diz = now + 1000; me.vx = -Math.sin(me.r) * 5; me.vz = -Math.cos(me.r) * 5; stage.shake = .6; sound.play('thunk'); stage.av.bump(p.id, 6); stage.hide.thunk(i, me.x, me.z); p.net.send({ t: 'thunk', i }); }
  if (!me.spook) { const S = H.houseOf(rd).sweets, n = H.sweetCount(rd); for (let i = 0; i < n; i++) { const s = S[i]; if (!s || rd.got?.includes(i) || Math.abs(s[0] - me.x) > 1.3 || Math.hypot(s[0] - me.x, s[1] - me.z) > 1.3 || now - (p.asked['s' + i] || 0) < 500) continue; p.asked['s' + i] = now; p.net.send({ t: 'candy', i }); } }
  // 유령이 가까울수록 빨라지는 심장 소리
  let d = 99; if (!me.spook && !H.counting(rd, now)) for (const o of l) if (o.spook && !(now < o.flip)) d = Math.min(d, Math.hypot(o.x - me.x, o.z - me.z)); const f = Math.max(0, Math.min(1, (9.5 - d) / 8)); p.fear = (p.fear || 0) + (f - (p.fear || 0)) * Math.min(1, dt * 4); if (f > 0 && now > p.beat) { p.beat = now + 1050 - 640 * f; sound.play('heart', .35 + .65 * f); }
}

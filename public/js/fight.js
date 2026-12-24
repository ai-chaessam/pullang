// 눈싸움 대작전에서 내 기기가 하는 일: 겨누고 던지기, 내가 맞았는지 보기, 왕눈덩이 밀기, 서버가 알려 준 일 그리기
import * as S from './core/snow.js';
export const fresh = () => ({ shots: [], kings: [], aim: null, ammo: 0, pack: 0, n: 0, sum: [0, 0], at: 0, seen: 0 });
const mine = (p, id) => id === p.id;

// 편을 맞춘다. 이름표와 모자 색이 따라 바뀐다
export function teams(p, rd) { for (const [id, t] of Object.entries(rd.team || {})) { const a = p.stage.av.map.get(+id); if (a && a.team !== t) { a.team = t; p.stage.av.label(a); } if (+id === p.id && p.me) p.me.team = t; } for (const a of p.stage.av.map.values()) a.snow = rd.out?.[a.id] || 0; if (p.me) p.me.snow = rd.out?.[p.id] || 0; }
export function phase(p, rd) {
  const w = p.war; w.aim = null; if (rd.phase !== 'run') { if (rd.phase === 'intro' || rd.phase === 'lobby') p.war = fresh(); for (const a of p.stage.av.map.values()) { a.snow = a.safe = 0; if (a.emote === 2) a.emoteT = 0; } if (p.me) p.me.snow = 0; return; }
  const r = rd.res?.[p.id]; p.war = { ...fresh(), kings: (rd.kings || []).map(k => ({ ...k })), sum: rd.sum || [0, 0], pack: S.packOf(!!r && r[0] === rd.answer), seen: p.now() }; p.war.ammo = p.war.pack; const old = p.now() - rd.runAt > 1500;
  if (!old) for (const [id, [x, z]] of Object.entries(rd.at0 || {})) { const a = p.stage.av.map.get(+id); if (!a) continue; a.buf.length = 0; Object.assign(a, { x, y: 5, z, lx: x, ly: 5, lz: z, r: a.team ? 0 : Math.PI }); if (+id === p.id && p.me) Object.assign(p.me, { x, y: 5, z, r: a.r, vx: 0, vy: 0, vz: 0, ground: false, dashT: 0, frozen: 0 }); }
}
export function msg(p, m) {
  const w = p.war, av = p.stage.av, fx = p.stage.fx, a = av.map.get(m.id), snd = p.sound, near = (x, z) => p.me ? Math.max(.12, 1 - Math.hypot(x - p.me.x, z - p.me.z) * .06) : .3;
  if (m.t === 'sb') { const q = m.by === p.id && w.shots.find(o => o.n === m.n && !o.i); if (q) { q.i = m.i; return; } w.shots.push(S.shot({ ...m }, S.yardOf(p.rd))); const b = av.map.get(m.by); if (b) { b.toss = .26; if (!b.local) b.r = m.r; } snd.play('fling', near(m.x, m.z) * .5); }
  if (m.t === 'king') { const k = w.kings.find(k => k.i === m.k.i); if (k) Object.assign(k, m.k); else w.kings.push(m.k); if (m.k.go) snd.play('rumble', near(m.k.x, m.k.z)); }
  if (m.t === 'snowed' && a) {
    w.sum = m.sum; p.rd.sum = m.sum; const o = w.shots.find(o => o.i === m.i); if (o && !o.big) o.done = true; a.snow = m.until; a.snowAt = p.now(); a.safe = 0; const k = mine(p, m.id) || mine(p, m.by) ? 1 : near(a.x, a.z) * .6; p.stage.snow.burst(fx, a.x, a.y + .7, a.z, m.k ? 34 : 22, 5.5, 1.5); fx.ring(a.x, a.y + .2, a.z, 2, .4); av.bump(m.id, 8); snd.play('pow', k); if (mine(p, m.id)) snd.play('snowman');
    if (mine(p, m.id) && p.me) { Object.assign(p.me, { snow: m.until, dashT: 0, vx: 0, vz: 0 }); p.stage.shake = 1; } else if (!a.local && Math.random() < (p.me ? a.team === p.me.team ? .7 : 0 : .15)) { a.emote = 2; a.emoteT = 1.9; } p.ui.duel?.(m);
  }
  if (m.t === 'freed' && a) { a.snow = 0; a.safe = m.safe; p.stage.snow.burst(fx, a.x, a.y + .7, a.z, 26, 6, 1.5); av.bump(m.id, 7); if (mine(p, m.id) && p.me) { p.me.snow = 0; p.me.safe = m.safe; } const k = mine(p, m.id) || mine(p, m.by) ? 1 : near(a.x, a.z) * .4; snd.play('thaw', k); if (m.by) { fx.ring(a.x, a.y + .2, a.z, 2.6, .5, '#ffe14a'); } p.ui.duel?.(m); }
}
export function frame(p, dt, now, me, a, inp) {
  const { rd, war: w, stage, sound } = p, live = rd.phase === 'run' && now > rd.runAt + S.READY && now < rd.runEnd; w.aim = null; w.shots = w.shots.filter(o => now - o.at < 3500); if (!live) { w.seen = now; return; } const Y = S.yardOf(rd), out = me.snow > now, g = S.gim(rd);
  // 눈덩이 뭉치기
  if (!out) { const pile = S.pileAt(rd, me.x, me.z) && me.y < .8, old = Math.floor(w.ammo); w.ammo = g === 'rapid' ? w.pack = 8 : Math.min(w.pack, w.ammo + dt * 1000 / (pile ? S.PILE : S.FILL)); if (pile && Math.floor(w.ammo) > old) { sound.play('pack', .8); stage.fx.puff(me.x, me.y + .1, me.z, 3, '#ffffff', 1.5); } w.pile = pile; }
  const l = [...stage.av.map.values()].map(o => ({ id: o.id, x: o.x, y: o.y, z: o.z, vx: (o.pvx || 0), vz: (o.pvz || 0), team: o.team, out: o.snow > now || o.safe > now + 250 || !!(o.f & 128) })), self = { x: me.x, y: me.y, z: me.z, r: me.r, team: me.team };
  w.aim = out ? null : S.aim(l, self, rd);
  if (inp.shoot && !out && now - w.at > (g === 'rapid' ? S.GAP * .75 : S.GAP)) { w.at = now; if (w.ammo < 1) { sound.play('tap', .7); p.ui.duel?.({ t: 'empty' }); } else { w.ammo -= 1; const r = w.aim ? w.aim.r : me.r, d = w.aim ? w.aim.d : 9, y = Math.max(0, me.y) + 1, s = { x: me.x, y, z: me.z, r, d, at: Math.round(now), n: ++w.n }; me.r = r; a.toss = .26; stage.av.bump(p.id, 2); w.shots.push(S.shot({ ...s, by: p.id, team: me.team, ...(g === 'big' && { big: 1 }) }, Y)); p.net.send({ t: 'thr', ...s }); sound.play('fling'); } }
  // 내가 맞았는지
  if (!out && !(me.safe > now) && me.dashT <= 0) { for (const o of w.shots) if (o.team !== me.team && o.i && !o.asked && !(o.done && !o.big) && S.strikes(o, w.seen, now, me)) { o.asked = true; p.net.send({ t: 'ouch', i: o.i }); break; } for (const k of w.kings) if (k.go && k.team !== me.team && !k.asked && S.crushed(Y, k, now, me)) { k.asked = true; p.net.send({ t: 'ouch', k: k.i }); } }
  w.seen = now;
  // 왕눈덩이에 몸을 부딪치면 그쪽으로 굴러간다
  if (!out) for (const k of w.kings) if (!k.go && now > k.at) { const dx = k.x - me.x, dz = k.z - me.z, d = Math.hypot(dx, dz), m = S.KING.r + .55; if (d < m && me.y < 2.4 && d > .01) { me.x -= dx / d * (m - d); me.z -= dz / d * (m - d); if (now - (k.askAt || 0) > 350) { k.askAt = now; p.net.send({ t: 'king', i: k.i, r: Math.round(Math.atan2(dx, dz) * 100) / 100 }); sound.play('bonk'); stage.av.bump(p.id, 5); } } }
}

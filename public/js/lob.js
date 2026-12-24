// 마지막 한 마리에서 내 기기가 하는 일: 볼풀에서 딸기 줍기, 겨누고 던지기, 내가 맞았는지 보기, 되살아나기. play.js 가 부른다 (P)
import * as C from './core/cake.js';
export const fresh = () => ({ gem: null, has: false, aim: null, next: 0, tip: 0 });
const near = (P, x, z) => P.me ? Math.max(.12, 1 - Math.hypot(x - P.me.x, z - P.me.z) * .06) : .4;

export function phase(P, rd) { P.lob = fresh(); for (const a of P.stage.av.map.values()) a.safe = 0; if (P.me) Object.assign(P.me, { safe: 0, splat: 0, leap: null }); }
export function msg(P, m) {
  const { rd, me, stage, sound } = P, av = stage.av, a = av.map.get(m.id), mine = m.id === P.id && !!me; if (rd.phase !== 'run') return;
  if (m.t === 'again') { P.lob.has = true; return; }
  if (m.t === 'toss') { rd.toss = (rd.toss || []).filter(o => P.now() < o.at + 1200); rd.toss.push(m); for (const i of m.l) if (C.sets(rd, i, m.at)) rd.melt[i] = m.at; const b = av.map.get(m.by); if (b) { b.toss = .26; if (!b.local) b.r = Math.atan2(m.x - b.x, m.z - b.z); } if (m.by !== P.id) sound.play('throw', near(P, m.fx, m.fz) * .4); return; }
  if (m.t === 'juice') { if (a) { stage.fx.drip(a.x, a.y + .6, a.z, '#ff3b46', 14); stage.fx.ring(a.x, a.y + .2, a.z, 2.6, .4, '#ff8a92'); av.bump(m.id, 8); a.safe = P.now() + 1800; } if (mine) { me.safe = P.now() + 1800; P.ui.lob?.('ouch', m.by); } if (m.by === P.id) { sound.play('good', .7); P.ui.lob?.('hit', m.id); } return; }
  const old = rd.solo; Object.assign(rd, { left: m.left, runEnd: m.end, solo: m.solo });
  if (m.t === 'back') {
    for (const i of m.l) rd.fix[i] = m.at; if (a) { stage.fx.splash(a.x, a.z, 1.2); a.safe = m.safe; if (!mine) a.emote = 5, a.emoteT = 1.6; } sound.play('boing', mine ? 1 : near(P, m.x, m.z) * .5);
    if (mine) { C.leap(me, m.x, m.z, m.k); me.safe = m.safe; me.ev.length = 0; P.lob = fresh(); stage.shake = .6; P.ui.lob?.('back'); }
  }
  P.ui.left?.(rd); if (m.t === 'out') P.ui.out?.(m); if (m.solo && m.solo !== old) { sound.play('drum', .8); P.ui.lob?.('solo', m.solo); }
}
// 볼풀에서는 화면이 늘 케이크를 바라본다. 위쪽이 케이크 쪽이 되도록 조작을 돌리고, 단추를 누르면 던진다
export function steer(P, inp, me, rd, now) {
  if (rd.phase !== 'run' || !me.swim) return; const t = P.stage.cake.th ?? 0, s = Math.sin(t), c = Math.cos(t), { x, z } = inp, w = P.lob; inp.x = c * x + s * z; inp.z = -s * x + c * z;
  if (inp.dash || inp.jump || inp.ball) { if (w.has && w.aim) { const q = w.aim, a = P.stage.av.map.get(P.id); w.has = false; w.gem = null; w.next = now + 420; me.r = Math.atan2(q.x - me.x, q.z - me.z); if (a) a.toss = .26; P.net.send({ t: 'toss', id: q.id, k: q.k, x: Math.round(q.x * 100), z: Math.round(q.z * 100) }); P.sound.play('throw'); } else { P.sound.play('tap', .7); if (!w.has) P.ui.lob?.('none'); } }
  inp.dash = inp.jump = inp.ball = false;
}
export function frame(P, now, me, a) {
  const { rd, stage, sound } = P, w = P.lob ||= fresh(), run = rd.phase === 'run' && now < rd.runEnd; w.aim = null; if (!run) { w.gem = null; w.has = false; return; }
  // 딸기가 떨어진 자리에 내가 있는지
  for (const o of rd.toss || []) if (!o.seen && now >= o.at) { o.seen = true; if (now - o.at < 400 && !me.swim && !me.leap && !(me.safe > now) && C.struck(o, me)) { C.smash(me, o, rd, now); me.safe = now + 1800; stage.shake = 1; P.net.send({ t: 'ouch', i: o.i }); } }
  if (!me.swim) { w.gem = null; w.has = false; return; }
  // 딸기는 헤엄쳐 갈 만한 거리에 하나씩 떠오른다
  const [r0, r1] = C.ring(rd), d = Math.hypot(me.x, me.z); if (!w.has && !w.gem && d > r0 - .2 && now > w.next) { const t = Math.atan2(me.x, me.z) + (Math.random() < .5 ? -1 : 1) * (.26 + Math.random() * .2), r = r0 + .8 + Math.random() * (r1 - r0 - 1.6); w.gem = { x: Math.sin(t) * r, z: Math.cos(t) * r, at: now }; }
  if (w.gem && Math.hypot(w.gem.x - me.x, w.gem.z - me.z) < 1.5) { stage.fx.ring(w.gem.x, me.y + .6, w.gem.z, 2, .4, '#ffe14a'); w.gem = null; w.has = true; sound.play('pick'); if (!P.lobbed) { P.lobbed = true; P.ui.lob?.('got'); } }
  const l = [...stage.av.map.values()].filter(o => o.id !== P.id).map(o => ({ id: o.id, x: o.x, y: o.y, z: o.z, vx: o.pvx, vz: o.pvz, no: !!(o.f & (32 | 128)) || o.safe > now + C.FLY })); w.aim = C.prey(l, me, rd, now, w.was); w.was = w.aim?.id || 0;
}

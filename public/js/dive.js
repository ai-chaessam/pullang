// 대왕 문어 대소동에서 내 기기가 하는 일: 박치기 겨누기, 맞고 붙잡힌 것 알리기, 서버가 알려 준 문어의 움직임 받기
import * as O from './core/octo.js';
const near = (p, x, z) => p.me ? Math.max(.12, 1 - Math.hypot(x - p.me.x, z - p.me.z) * .05) : .4;
export function phase(p, rd) {
  for (const a of p.stage.av.map.values()) a.gold = rd.phase === 'run' || rd.phase === 'rest' ? rd.res?.[a.id]?.[0] === rd.answer && !!rd.res?.[a.id] : false;
  if (p.me) Object.assign(p.me, { held: null, want: 0, stun: 0, ink: 0, did: null });
  if (rd.phase !== 'run') return; rd.atk ??= []; if (p.me) p.me.held = rd.atk.find(o => o.id === p.id && !o.end) || null;
}
export function msg(p, m) {
  const { rd, stage, sound } = p, av = stage.av, fx = stage.fx, a = av.map.get(m.id), mine = m.id === p.id; if (rd.phase !== 'run') return;
  if (m.t === 'atk') { rd.atk = (rd.atk || []).filter(o => p.now() - (o.end || o.at) < 9000); rd.atk.push(m.o); }
  if (m.t === 'nap') { rd.nap = m.nap; sound.play('whale'); p.ui.raid?.(m); }
  if (m.t === 'bop') { const old = rd.pearl; rd.hp = m.hp; if (m.pearl) rd.pearl = m.pearl; if (m.ko) { rd.ko = m.ko; rd.runEnd = m.end; } if (a) { stage.octo.hit(m, a, fx, m.d, p.now()); if (!mine) sound.play('bop', near(p, a.x, a.z) * .4); } if (m.pearl > old || m.ko) { stage.octo.pearl(rd, m, fx, p.now()); sound.play(m.ko ? 'octoko' : 'pearl'); stage.shake = Math.max(stage.shake, m.ko ? 1.5 : .7); } p.ui.raid?.(m); }
  if (m.t === 'held') { const o = rd.atk?.find(o => o.i === m.i); if (o) { o.id = m.id; if (mine && p.me) { p.me.held = o; p.me.dashT = 0; stage.shake = 1; } } sound.play('grab', a ? near(p, a.x, a.z) : .4); if (a && !mine) { a.emote = 2; a.emoteT = 1.9; } p.ui.raid?.(m); }
  if (m.t === 'gone') { const o = rd.atk?.find(o => o.i === m.i); if (o) { o.end = m.at; o.by = m.by; if (m.by) { const [x, , z] = [Math.sin(o.a) * 7, 0, Math.cos(o.a) * 7]; fx.confetti(x, 1.5, z, 22, 6); sound.play('burst', near(p, x, z)); if (o.id) p.ui.raid?.({ t: 'freed', id: o.id, by: m.by }); } } }
}
// 화면이 보는 쪽에 맞춰 조작을 돌린다. 위쪽이 늘 문어 쪽이다
export function turn(p, inp) { const t = p.stage.octo.th ?? 0, s = Math.sin(t), c = Math.cos(t), { x, z } = inp; inp.x = c * x + s * z; inp.z = -s * x + c * z; }
export function aim(p, inp, me, rd, now) { p.aimed = rd.phase === 'run' && !me.held ? O.target(rd, now, me.x, me.z) : null; if (inp.dash && me.dashCd <= 0 && p.aimed) { me.r = Math.atan2(p.aimed.x - me.x, p.aimed.z - me.z); inp.x = inp.z = 0; } }
export function frame(p, now, me, a) {
  const { rd, stage, sound } = p; if (rd.phase !== 'run') return;
  const i = O.bump(me, rd, now); if (i !== null) { p.net.send({ t: 'bop', i }); const n = Math.sin(me.r), c = Math.cos(me.r); sound.play('bop'); stage.shake = Math.max(stage.shake, .35); stage.av.bump(p.id, 7); stage.octo.spark(stage.fx, me.x + n * .7, me.y + .8, me.z + c * .7, a.gold ? 16 : 9); }
  if (me.want) { p.net.send({ t: 'held', i: me.want }); me.want = 0; }
}

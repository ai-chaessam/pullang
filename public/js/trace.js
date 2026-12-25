// 달나라 땅따먹기에서 내 기기가 하는 일: 선 긋기, 땅 차지하기, 끊기고 날아가기. 땅은 내 기기가 먼저 그리고 서버 답으로 맞춘다
// p.land = { G, own: 보이는 땅, srv: 서버가 알려 준 땅, pend: 내가 먼저 차지한 칸, line, paths: 번호 → 선, nest, n: 번호 → 칸 수 }
import * as M from './core/moon.js';
const near = (p, x, z) => p.me ? Math.max(0, 1 - Math.hypot(x - p.me.x, z - p.me.z) * .05) : .35;
const view = p => p.stage.moon;
function make(p, rd) { const G = M.gridOf(rd.size ?? 0); return { G, own: new Uint16Array(G.n), srv: new Uint16Array(G.n), pend: null, line: new Uint16Array(G.n), paths: new Map(), nest: new Map(), n: new Map(), size: rd.size ?? 0 }; }
// 보이는 땅을 서버 땅 + 내가 먼저 그린 땅에 맞춘다. from 은 물결이 번지기 시작하는 칸
function show(p, from = -1, soft = 0) {
  const L = p.land, id = p.id, ch = []; for (const i of L.G.list) { const v = L.pend?.has(i) ? id : L.srv[i]; if (v !== L.own[i]) { ch.push(i, L.own[i]); L.own[i] = v; } }
  if (ch.length) { view(p).spread(L, ch, from, soft); count(p); } return ch.length / 2;
}
function count(p) { const L = p.land; L.n = M.tally(L.G, L.own); let b = 0; p.big = null; for (const [id, n] of L.n) if (n > b && p.people.has(id)) { b = n; p.big = id; } }
const rub = (p, id) => { const L = p.land, l = L.paths.get(id); if (!l) return; for (const i of l) if (L.line[i] === id) L.line[i] = 0; L.paths.delete(id); view(p).lines(L); };
const lay = (p, id, l) => { const L = p.land; let w = L.paths.get(id); if (!w) L.paths.set(id, w = []); for (const i of l) { if (w.includes(i)) continue; w.push(i); L.line[i] ||= id; } view(p).lines(L); };

// 서버가 알려 준 모양에 그대로 맞춘다. 도중에 온 친구가 있을 때도 온다
export function sync(p, rd, fresh) {
  if (!rd.turf) return; if (!p.land || p.land.size !== rd.size || fresh === 2) { p.land = make(p, rd); view(p).reset(); } const L = p.land, mine = !fresh && L.paths.get(p.id); L.srv = M.unpackAll(L.G, rd.turf); if (fresh) L.pend = null; L.nest = new Map(Object.entries(rd.nest || {}).map(([k, v]) => [+k, v])); L.line.fill(0); L.paths.clear();
  for (const [id, l] of Object.entries(rd.lines || {})) if (+id !== p.id || !mine) for (const i of (L.paths.set(+id, [...l]), l)) L.line[i] ||= +id; if (mine) { L.paths.set(p.id, mine); for (const i of mine) L.line[i] ||= p.id; } show(p, -1, 1); count(p); view(p).lines(L);
}
export function phase(p, rd) {
  const run = rd.phase === 'run', now = p.now(), me = p.me; sync(p, rd, rd.n === 1 && rd.phase === 'intro' ? 2 : 1); for (const a of p.stage.av.map.values()) { a.soar = null; const s = (run ? now < rd.runAt + 2500 : rd.phase === 'intro') && rd.at0?.[a.id]; if (s) { [a.x, a.z] = s; a.r = run ? Math.PI : 0; a.lx = a.x; a.lz = a.z; a.y = a.ly = 0; a.buf.length = 0; if (a.id === p.id && me) Object.assign(me, { x: a.x, y: 0, z: a.z, r: a.r, vx: 0, vy: 0, vz: 0, ground: true }); } a.safeT = 0; a.guard = run ? !!rd.guard?.[a.id] : false; }
  if (me) { const r = rd.res?.[p.id]; Object.assign(me, { keen: run && !!r && r[0] === rd.answer, fly: null, trk: null, bump: 0, safe: 0 }); me.steps = []; } p.fear = 0;
}
export const fresh = p => { p.land = null; p.big = null; for (const a of p.stage.av.map.values()) { a.size = 1; a.soar = null; a.guard = false; } if (p.me) Object.assign(p.me, { fly: null, trk: null }); };

export function msg(p, m) {
  const { rd, stage, sound } = p, L = p.land, O = view(p), av = stage.av, fx = stage.fx; if (!L || rd.phase !== 'run') return; const G = L.G, mine = m.id === p.id, a = av.map.get(m.id);
  if (m.t === 'line') for (const [id, ...l] of m.l) { if (id !== p.id) lay(p, id, l); }
  if (m.t === 'land') {
    const l = M.unpack(m.l); for (const i of l) L.srv[i] = m.id; if (mine) L.pend = null; else rub(p, m.id); if (m.nest) L.nest.set(m.id, m.nest); show(p, m.c); const [x, z] = M.mid(G, m.c); if (m.k) rd.k = m.k;
    if (!mine) sound.play('bloom', near(p, x, z) * Math.min(.8, .25 + l.length * .01)); else if (m.nest) { p.ui.moon?.({ t: 'nest' }); sound.play('boing'); }
    for (const j of m.g || []) { const [x, z] = O.gold(j) || [x, z]; fx.confetti(x, 1, z, mine ? 34 : 14, 6); fx.ring(x, .2, z, 2.6, .5, '#ffe14a'); } if (m.g) { sound.play('pick', mine ? 1 : .2); if (mine) p.ui.moon?.({ t: 'gold', n: m.g.length }); }
  }
  if (m.t === 'snip') {
    const by = av.map.get(m.by), [x, z] = M.mid(G, m.c), cut = m.by === p.id; O.snip(L, m.id, m.c); rub(p, m.id); if (a) { a.safeT = m.safe; a.guard = false; a.soar = { x0: a.x, z0: a.z, x: m.x, z: m.z, at: now(p) }; a.emote = 2; a.emoteT = 1.4; } if (by) { by.vsq = 5; }
    fx.ring(x, .2, z, 2.4, .4, '#ffffff'); sound.play('snip', mine || cut ? 1 : near(p, x, z) * .6); if (mine && p.me) { L.pend = null; show(p, -1, 1); M.soar(p.me, m.x, m.z); p.me.ev.pop(); p.me.steps = []; p.me.safe = m.safe; stage.shake = 1; sound.play('whee', .8); } if (cut) { stage.shake = .4; } if (mine || cut || !p.id) p.ui.moon?.(m);
  }
  if (m.t === 'guard') { const [x, z] = M.mid(G, m.c); if (a) { a.guard = false; a.safeT = m.safe; av.bump(m.id, 6); } if (mine && p.me) p.me.safe = m.safe; fx.ring(a?.x ?? x, .4, a?.z ?? z, 2.6, .5, '#8fe6ff'); fx.puff(x, .3, z, 8, '#bff3ff', 4); sound.play('guard', mine || m.by === p.id ? 1 : near(p, x, z) * .5); if (mine) p.ui.moon?.(m); }
  if (m.t === 'wipe') {
    const l = M.unpack(m.l), star = m.s !== undefined && M.stars(rd)[m.s]; for (const i of l) { L.srv[i] = 0; L.pend?.delete(i); } O.wipe(L, l); show(p, -1, 1);
    if (star) { const k = near(p, star.x, star.z); fx.puff(star.x, .3, star.z, 18, '#ffd9a0', 8); fx.confetti(star.x, .4, star.z, 26, 8); fx.ring(star.x, .15, star.z, M.stars(rd)[m.s].r * 1.5, .6, '#ffb84a'); sound.play('boom', Math.max(.25, k)); stage.shake = Math.max(stage.shake, k * 1.6); }
  }
}
const now = p => p.now();
export function frame(p, dt, t, me, a) {
  const { rd, stage, sound } = p, L = p.land; if (rd.phase !== 'run' || !L || me.fly || t < rd.runAt + M.READY || t > rd.runEnd) { me.trk = null; if (me.fly || !L) p.fear = 0; return; } const G = L.G, id = p.id;
  if (L.pend && t - L.pendAt > 1800) { L.pend = null; show(p, -1, 1); }          // 서버가 받아 주지 않은 땅은 되돌린다
  me.trk ??= { at: -1 }; const l = M.walk(G, me.trk, me.x, me.z); let my = L.paths.get(id); if (l.length) { me.steps ||= []; me.steps.push(...l); if (me.steps.length > 80) me.steps.splice(0, me.steps.length - 80); }
  for (const i of l) {
    if (L.own[i] === id) { if (my?.length) { const got = M.enclose(G, L.own, my, id); rub(p, id); my = null; if (got.length) { L.pend ??= new Set(); for (const q of got) L.pend.add(q); L.pendAt = t; show(p, i); sound.play(got.length > 24 ? 'claim2' : 'claim', Math.min(1, .55 + got.length * .012)); stage.av.bump(id, 5); if (got.length > 24) { stage.fx.confetti(me.x, 1.2, me.z, Math.min(60, got.length), 7); stage.shake = Math.min(.6, got.length * .008); } p.ui.moon?.({ t: 'got', n: got.length, of: G.list.length }); } } continue; }
    if (!my?.length) sound.play('zip', .5); lay(p, id, [i]); my = L.paths.get(id);
  }
  // 내 선 가까이에 남이 오면 화면 가장자리가 어두워지며 알려 준다
  let d = 99; if (my?.length && t > (me.safe || 0)) for (const o of stage.av.map.values()) if (o !== a && !o.soar) for (let k = 0; k < my.length; k += 2) { const [x, z] = M.mid(G, my[k]); d = Math.min(d, Math.hypot(o.x - x, o.z - z)); } const f = Math.max(0, Math.min(1, (3.6 - d) / 3)) * .75; p.fear = (p.fear || 0) + (f - (p.fear || 0)) * Math.min(1, dt * 6);
}

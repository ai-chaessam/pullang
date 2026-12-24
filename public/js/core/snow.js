// 눈싸움 대작전: 겨울 눈 마을. 빨강 편과 파랑 편이 눈덩이를 던진다. 맞으면 눈사람이 되고, 우리 편이 다가오면 풀려난다. 서버와 화면이 똑같은 계산을 쓴다.
// x 는 옆, z 는 앞뒤. 빨강 편(0)은 z 가 큰 쪽, 파랑 편(1)은 작은 쪽이 집이다. 마당은 반 바퀴 돌려도 똑같아서 두 편에게 공평하다.
import { rngFrom } from './layout.js';
export const RUN = 32000, READY = 1600, FROZEN = 5000, SAFE = 1600, SAVE = 1.75, GAP = 380;      // 노는 시간, 준비 시간, 눈사람으로 있는 시간, 풀려난 뒤 안 맞는 시간, 구하는 거리, 던지는 간격
export const TEAMS = ['빨강 편', '파랑 편'], SPEED = 18, GRAV = 16, REACH = 13, HIT = 1.05, FILL = 1700, PILE = 260;       // 눈덩이 빠르기, 무게, 닿는 거리, 맞는 반지름, 눈덩이가 저절로 하나 뭉쳐지는 시간, 눈 더미 위에서 하나 뭉치는 시간
export const KING = { r: 1.55, v: 9.5, wait: 9000 };
const rad = d => d * Math.PI / 180, side = t => t ? -1 : 1;
// 마당 크기마다 빨강 편 쪽 절반만 적고, 나머지는 반 바퀴 돌려 만든다.  눈벽[x, z, 방향, 절반 길이], 이글루[x, z], 나무[x, z], 눈 더미[x, z]
const make = (hx, hz, ice, W, I, N, P, K) => { const two = l => l.flatMap(([x, z, ...o]) => [[x, z, ...o], [-x, -z, ...o]]); return { hx, hz, ice,
  walls: two(W).map(([x, z, a, L]) => ({ x, z, a: rad(a), c: Math.cos(rad(a)), s: Math.sin(rad(a)), L, t: .5, h: 1.3 })), igloos: two(I).map(([x, z]) => ({ x, z, r: 1.75, h: 1.75 })), trees: two(N).map(([x, z]) => ({ x, z, r: .5 })), piles: two(P).map(([x, z]) => ({ x, z, r: 1.25, h: .4 })), kings: K }; };
export const YARDS = [
  make(8.4, 11.5, 2.3, [[0, 7.2, 0, 1.7], [-5.2, 4.2, 28, 1.7]], [[4.6, 3.9]], [[-6.9, 8.2]], [[3.6, 9.2]], [[0, 0], [-5.4, 0], [5.4, 0]]),
  make(10.4, 14.5, 2.8, [[-3.8, 9.6, 0, 1.7], [3.9, 9.2, 0, 1.7], [-7.6, 4.4, 32, 1.7], [0, 5.4, 0, 1.7]], [[5.6, 4.6]], [[-9, 9.6], [9, 8]], [[0, 12.1], [-9, .9]], [[0, 0], [-5.4, -.6], [5.4, .6]]),
  make(12.6, 17.5, 3.3, [[-5, 12.2, 0, 1.7], [5, 12, 0, 1.7], [0, 8.8, 0, 1.7], [-9.4, 7.6, 30, 1.7], [-2.6, 4.9, -18, 1.7], [9.6, 2.4, 90, 1.7]], [[5.4, 5.8]], [[-11.2, 11.6], [11, 9.2], [-6.6, 3.2]], [[0, 14.8], [-10.8, 3.2]], [[0, 0], [-6.4, -.4], [6.4, .4]]),
];
export const yardOf = rd => YARDS[rd?.size ?? 2] || YARDS[2], sizeFor = n => n <= 8 ? 0 : n <= 16 ? 1 : 2;

export const SNOW_GIMMICKS = {
  none:  { name: '몸풀기',       tip: '눈덩이를 던져 상대편을 눈사람으로 만들어요!' },
  king:  { name: '왕눈덩이',     tip: '커다란 눈덩이를 몸으로 밀어요. 데굴데굴 굴러가요!' },
  storm: { name: '눈보라',       tip: '앞이 잘 안 보여요. 가까이 가서 던져요!' },
  ice:   { name: '꽁꽁 얼음판',   tip: '바닥이 미끄러워요. 미리미리 방향을 바꿔요!' },
  big:   { name: '수박만 한 눈덩이', tip: '눈덩이가 커졌어요. 떨어진 곳 둘레까지 퍼져요!' },
  rapid: { name: '눈덩이 펑펑',   tip: '눈덩이가 끝없이 나와요. 마음껏 던져요!' },
};
export const gim = rd => rd && Object.hasOwn(SNOW_GIMMICKS, rd.gimmick) && rd.phase === 'run' ? rd.gimmick : 'none';
export const packOf = good => good ? 8 : 4;                      // 문제를 맞히면 눈덩이 8개, 아니면 4개까지 들고 다닌다
export const points = (hits, saves, win) => Math.min(60, hits * 6 + saves * 6) + (win === 1 ? 30 : win === .5 ? 15 : 0);

// ---- 마당의 높이와 부딪힘
const along = (w, x, z) => { const dx = x - w.x, dz = z - w.z, u = Math.max(-w.L, Math.min(w.L, dx * w.c + dz * w.s)), ex = dx - w.c * u, ez = dz - w.s * u; return [Math.hypot(ex, ez), ex, ez]; };      // 눈벽 가운데 줄까지의 거리
const dome = (o, d) => d < o.r ? o.h * Math.sqrt(1 - (d / o.r) ** 2) : 0;
// 그 자리에 서 있는 물건의 꼭대기 높이 (눈덩이가 부딪히는지 가른다)
export function topAt(C, x, z) { let g = 0; for (const w of C.walls) if (along(w, x, z)[0] < w.t) g = Math.max(g, w.h); for (const o of C.igloos) g = Math.max(g, dome(o, Math.hypot(x - o.x, z - o.z))); for (const o of C.trees) { const d = Math.hypot(x - o.x, z - o.z); if (d < 1) g = Math.max(g, d < .4 ? 4 : 3.4 - d * 2); } return g; }
export function floorAt(rd, x, z, y = 0) {
  const C = yardOf(rd); let g = 0; const on = t => { if (y > t - .55 && t > g) g = t; };
  for (const p of C.piles) { const d = Math.hypot(x - p.x, z - p.z) / p.r; if (d < 1) g = Math.max(g, p.h * (.5 + .5 * Math.cos(d * Math.PI))); }
  for (const w of C.walls) if (along(w, x, z)[0] < w.t + .12) on(w.h); for (const o of C.igloos) { const t = dome(o, Math.hypot(x - o.x, z - o.z)); if (t > .5) on(t); } return g;
}
export const onIce = (rd, x, z) => gim(rd) === 'ice' || Math.hypot(x, z) < yardOf(rd).ice;
export const pileAt = (rd, x, z) => yardOf(rd).piles.some(p => Math.hypot(x - p.x, z - p.z) < p.r + .25);
export const free = (C, x, z, m = 0) => Math.abs(x) < C.hx - .7 - m && Math.abs(z) < C.hz - .7 - m && C.walls.every(w => along(w, x, z)[0] > w.t + .7 + m) && C.igloos.every(o => Math.hypot(x - o.x, z - o.z) > o.r + .7 + m) && C.trees.every(o => Math.hypot(x - o.x, z - o.z) > 1.1 + m);
const spot = (rd, z0, z1, k = 0) => { const C = yardOf(rd); let x = 0, z = 0; for (let i = 0; i < 40; i++) { x = (Math.random() * 2 - 1) * (C.hx - 1); z = side(k) * (z0 + Math.random() * (z1 - z0)) * C.hz; if (free(C, x, z)) break; } return [x, z]; };
export const startSpot = rd => spot(rd, -.85, .85), homeSpot = (rd, team) => spot(rd, .62, .92, team), giftSpot = startSpot, sideAt = () => -1;

// ---- 몸 움직이기. physics.js 의 step 이 부른다.  b.snow: 눈사람으로 있는 때까지의 시각
export function pre(b, inp, rd, now) {
  if (b.snow > now) return { x: 0, z: 0, jump: false, dash: false, grip: onIce(rd, b.x, b.z) ? .8 : 5 };
  return { ...inp, sp: 1.02, ...(onIce(rd, b.x, b.z) && { grip: 2.1 }) };
}
export function post(b, rd, now, dt) {
  const C = yardOf(rd), was = b.ground, mx = C.hx - .6, mz = C.hz - .6;
  if (Math.abs(b.x) > mx) { b.x = Math.sign(b.x) * mx; b.vx *= -.2; } if (Math.abs(b.z) > mz) { b.z = Math.sign(b.z) * mz; b.vz *= -.2; }      // 폭신한 눈 둑
  const push = (ex, ez, d, m) => { d = d || .001; const nx = ex / d, nz = ez / d; b.x += nx * (m - d); b.z += nz * (m - d); const o = b.vx * nx + b.vz * nz; if (o < 0) { b.vx -= nx * o; b.vz -= nz * o; } };
  for (const w of C.walls) if (b.y < w.h - .55) { const [d, ex, ez] = along(w, b.x, b.z), m = w.t + .5; if (d < m) push(ex || .01, ez || side(b.z > 0 ? 0 : 1) * .01, d, m); }
  for (const o of C.igloos) { const ex = b.x - o.x, ez = b.z - o.z, d = Math.hypot(ex, ez); if (d < o.r + .35 && b.y < dome(o, Math.min(d, o.r - .1)) - .55) push(ex, ez, d, o.r + .35); }
  for (const o of C.trees) { const ex = b.x - o.x, ez = b.z - o.z, d = Math.hypot(ex, ez); if (d < o.r + .45) push(ex, ez, d, o.r + .45); }
  const g = floorAt(rd, b.x, b.z, b.y); if (b.vy <= 0 && (b.y <= g || (was && b.y - g < .4))) { if (!was) b.ev.push('land'); b.y = g; b.vy = 0; b.ground = true; } else b.ground = false;
}
export function respawnSnow(b, rd) { const [x, z] = b.team === undefined ? startSpot(rd) : homeSpot(rd, b.team); Object.assign(b, { x, z, y: 9, vx: 0, vy: 0, vz: 0, swim: false, ground: false, frozen: 0, dashT: 0 }); b.ev.push('respawn'); }

// ---- 눈덩이. 던진 자리(x, y, z), 방향 r, 겨눈 거리 d, 던진 때 at 만 있으면 누구나 똑같이 그린다
export function shot(o, C) {
  const T = Math.max(.12, o.d / SPEED), s = Math.sin(o.r), c = Math.cos(o.r), y0 = o.y; o.vy = ((o.big ? .2 : .7) - y0 + .5 * GRAV * T * T) / T; o.sx = s * SPEED; o.sz = c * SPEED;
  for (let t = .03; ; t += .02) { const y = y0 + o.vy * t - .5 * GRAV * t * t, x = o.x + o.sx * t, z = o.z + o.sz * t; if (y < topAt(C, x, z) + .1 && (y < .1 || t > .05)) { o.len = t; o.how = y < .15 ? 'ground' : 'wall'; break; } if (t > 1.8) { o.len = t; o.how = 'ground'; break; } } return o;
}
export const ballAt = (o, now) => { const t = Math.max(0, Math.min(o.len, (now - o.at) / 1000)); return [o.x + o.sx * t, o.y + o.vy * t - .5 * GRAV * t * t, o.z + o.sz * t]; };
export const flying = (o, now) => now - o.at < o.len * 1000;
// from 부터 now 까지 사이에 그 몸에 맞았는지
export function strikes(o, from, now, b) {
  const end = o.at + o.len * 1000, a = Math.max(from, o.at), z1 = Math.min(now, end); const R = HIT + (o.big ? .35 : 0);
  for (let t = a; t <= z1; t += 18) { const [x, y, z] = ballAt(o, t); if (Math.hypot(x - b.x, z - b.z) < R && Math.abs(y - b.y - .65) < 1.15) return true; }
  if (o.big && end > from && end <= now) { const [x, y, z] = ballAt(o, end); return Math.hypot(x - b.x, z - b.z) < 2.3 && Math.abs(y - b.y) < 1.6; } return false;
}
export const LAG = .22;                                                // 남이 화면에 늦게 보이는 만큼 앞을 겨눈다
// 겨눌 상대: 바라보는 쪽에 있는 가까운 상대. l = [{ id, x, y, z, vx, vz, team, out }, …]
export function aim(l, me, rd, r = me.r) {
  const C = yardOf(rd); let best = null, bs = 1e9; for (const o of l) { if (o.team === me.team || o.out) continue; const dx = o.x - me.x, dz = o.z - me.z, d = Math.hypot(dx, dz); if (d > REACH || d < .01) continue; let a = Math.abs(Math.atan2(dx, dz) - r) % 6.2832; if (a > Math.PI) a = 6.2832 - a;
    const s = d + a * (d < 4 ? 1.5 : 5) + (a > 1.5 && d > 6 ? 14 : 0) + (hidden(C, me, o) ? 6 : 0); if (s < bs) { bs = s; best = o; } }
  if (!best) return null; const t = Math.hypot(best.x - me.x, best.z - me.z) / SPEED + LAG, x = best.x + (best.vx || 0) * t, z = best.z + (best.vz || 0) * t; return { id: best.id, r: Math.atan2(x - me.x, z - me.z), d: Math.max(1.5, Math.hypot(x - me.x, z - me.z)) };
}
export function hidden(C, a, b) { const o = shot({ x: a.x, y: Math.max(0, a.y) + 1, z: a.z, r: Math.atan2(b.x - a.x, b.z - a.z), d: Math.hypot(b.x - a.x, b.z - a.z), at: 0 }, C); return o.how === 'wall' && o.len * SPEED < Math.hypot(b.x - a.x, b.z - a.z) - 1; }

// ---- 왕눈덩이: { i, x, z, at: 나타난 때, go: 구르기 시작한 때, r, team, by }
export function rollEnd(C, k) { const s = Math.sin(k.r), c = Math.cos(k.r), ex = C.hx - .6, ez = C.hz - .6; return Math.min(s ? ((s > 0 ? ex : -ex) - k.x) / s : 99, c ? ((c > 0 ? ez : -ez) - k.z) / c : 99) / KING.v; }
export function kingAt(C, k, now) {
  if (!k.go) return { x: k.x, y: KING.r * .92, z: k.z, on: now >= k.at }; const T = k.T ??= rollEnd(C, k), t = Math.max(0, (now - k.go) / 1000), x = k.x + Math.sin(k.r) * KING.v * t, z = k.z + Math.cos(k.r) * KING.v * t; let g = 0; for (let q = -1.6; q <= 1.6; q += .4) g = Math.max(g, topAt(C, x + Math.sin(k.r) * q, z + Math.cos(k.r) * q) * Math.cos(q * .85)); return { x, y: KING.r * .92 + Math.min(1.9, g), z, on: t < T, dist: KING.v * t };
}
export const crushed = (C, k, now, b) => { if (!k.go) return false; const p = kingAt(C, k, now); return p.on && Math.hypot(p.x - b.x, p.z - b.z) < KING.r + .55 && b.y < p.y + 1; };
export const kingPlan = rd => gim(rd) === 'king' ? { n: 3, first: 1800, wait: 4200 } : { n: 1, first: 9000, wait: KING.wait };

// ---- 로봇 친구가 노는 법. rd.who = 모든 말랑이, rd.me = 나, ai.fire = 이번에 던질 눈덩이
export function plan(ai, rd) { [ai.tx, ai.tz] = rd.me?.team === undefined ? startSpot(rd) : spot(rd, -.25, .8, rd.me.team); }
export function drive(b, ai, rd, now, inp) {
  const go = (x, z, v = .92) => { const dx = x - b.x, dz = z - b.z, d = Math.hypot(dx, dz); if (d < .5) inp.x = inp.z = 0; else { inp.x = dx / d * v; inp.z = dz / d * v; } return d; };
  if (rd.phase !== 'run') { if (rd.phase === 'rest' || rd.phase === 'reveal') inp.x = inp.z = 0; else go(ai.tx ?? b.x, ai.tz ?? b.z, .7); return; }
  const me = rd.me, l = rd.who, C = yardOf(rd); if (b.snow > now) { inp.x = inp.z = 0; return; }
  if (now > (ai.look || 0)) {
    ai.look = now + 900 + Math.random() * 1300; ai.pal = null; let bd = 6.5; for (const o of l) if (o !== me && o.team === me.team && o.snow > now + 700 && !o.gone) { const d = Math.hypot(o.x - b.x, o.z - b.z); if (d < bd && Math.random() < .15 + ai.skill * .4) { bd = d; ai.pal = o; } }
    if (Math.hypot((ai.tx ?? b.x) - b.x, (ai.tz ?? b.z) - b.z) < 1.4 || Math.random() < .35) plan(ai, rd);
    if (me.ammo < 1 && Math.random() < .8) { const p = [...C.piles].sort((p, q) => Math.hypot(p.x - b.x, p.z - b.z) - Math.hypot(q.x - b.x, q.z - b.z))[0]; ai.tx = p.x; ai.tz = p.z; }
    ai.king = null; for (const k of rd.kings || []) if (!k.go && now > k.at && Math.hypot(k.x - b.x, k.z - b.z) < 7 && (b.z - k.z) * side(me.team) > .3 && Math.random() < .5) ai.king = k;
  }
  if (Math.hypot((ai.tx ?? b.x) - b.x, (ai.tz ?? b.z) - b.z) < .8 && me.ammo >= 1) plan(ai, rd);
  if (now < rd.runAt + READY) return go(ai.tx ?? b.x, ai.tz ?? b.z, .5);
  if (ai.pal && ai.pal.snow > now) go(ai.pal.x, ai.pal.z, .97); else if (ai.king && !ai.king.go) go(ai.king.x, ai.king.z, .97); else go(ai.tx ?? b.x, ai.tz ?? b.z);
  // 앞이 막혔으면 옆으로 돌아간다
  if (inp.x || inp.z) { const s = Math.hypot(b.vx, b.vz); ai.stuck = s < 1 ? (ai.stuck || 0) + 1 : 0; if (ai.stuck > 4) { ai.turn = now + 500; ai.dir = Math.random() < .5 ? 1 : -1; ai.stuck = 0; if (Math.random() < .4) inp.jump = true; } if (now < (ai.turn || 0)) { const x = inp.x; inp.x = -inp.z * ai.dir; inp.z = x * ai.dir; } }
  if (me.ammo >= 1 && now > (ai.shoot || 0)) { const w = l.filter(o => !o.gone).map(o => ({ id: o.id, x: o.x, y: o.y, z: o.z, vx: 0, vz: 0, team: o.team, out: o.snow > now || o.safe > now + 300 })), q = aim(w, { x: b.x, y: b.y, z: b.z, r: b.r, team: me.team }, rd); ai.shoot = now + (gim(rd) === 'rapid' ? 600 : 1500) + Math.random() * 4200 * (1.5 - ai.skill);
    if (q && q.d < (gim(rd) === 'storm' ? 7 : 11.5)) { const e = (1.35 - ai.skill) * 1.7; ai.fire = { r: q.r + (Math.random() - .5) * e, d: q.d * (1 + (Math.random() - .5) * e) }; } }
  if (b.ground && b.dashCd <= 0) for (const o of rd.balls || []) if (o.team !== me.team && now - o.at > 120 && now - o.at < 500 && Math.random() < ai.skill * .035) { const [x, , z] = ballAt(o, now + 180); if (Math.hypot(x - b.x, z - b.z) < 2) { b.r = o.r + Math.PI / 2 * (Math.random() < .5 ? 1 : -1); inp.x = inp.z = 0; inp.dash = true; break; } }
}

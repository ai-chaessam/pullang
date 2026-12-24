// 우리 반 숲속 마을: 아침 숲에서 자유롭게 논다. 땅 모양, 탈것, 축구공 계산을 서버와 화면이 함께 쓴다.
// x 는 오른쪽, z 는 화면 앞쪽. 나무집은 뒤쪽 가운데, 축구장은 왼쪽, 연못은 오른쪽, 통나무 대포는 오른쪽 앞이다.
import { rngFrom } from './layout.js';
const rad = d => d * Math.PI / 180, sm = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
export const R = 30;                                            // 돌아다닐 수 있는 반지름
export const TREE = { x: 0, z: -16, r: 5.6, y: 6, ro: 8, a0: rad(8), a1: rad(150), a2: rad(166), tx: 0, tz: -19.4, tr: 2.7 };      // 나무집: 마루 반지름과 높이, 감아 오르는 길(a0 에서 a1 까지, a2 까지는 판판한 마루), 위로 뻗은 줄기
export const POND = { x: 15, z: 7, r: 7.2, d: .44 }, FIELD = { x: -15.5, z: 7.5, hx: 8.6, hz: 5.6, g: 2.1 };
export const HILLS = [[-21.5, -14, 8, 2.6], [24.5, -5, 5, 1.4], [-3, 17.5, 6.5, 1.8]].map(([x, z, r, h]) => ({ x, z, r, h }));
export const SHROOMS = [[-9.5, -6.5, 1.7, .95, 14.5], [-12.8, -10.8, 1.6, 2.5, 15], [-10.8, -15.6, 1.55, 4.2, 15], [3.4, 5.4, 2.4, .85, 16.5], [22.5, -14, 1.6, .95, 14.5], [-21, -2.4, 1.6, .9, 14], [8.2, 17.4, 1.7, .9, 14.5]].map(([x, z, r, h, v]) => ({ x, z, r, h, v }));      // 밟으면 튀어 오르는 버섯
export const LILIES = [[12.2, 4.6, 1.2], [16.2, 3, 1.1], [18.6, 6.8, 1.3], [14.2, 9.4, 1.25], [17.4, 11.2, 1]].map(([x, z, r]) => ({ x, z, r }));
export const HUTS = [[-22, -15.5, 2.3, 35], [21.5, -19, 2.3, -30], [9, -26, 2.2, -12], [-9, -26.5, 2.2, 14]].map(([x, z, r, t]) => ({ x, z, r, t: rad(t) }));
export const OAKS = [[-16.5, -23], [-27, -7.5], [15, -25.5], [28, -9.5], [-28.6, 1.5], [27, 12.6]].map(([x, z]) => ({ x, z, r: .8 }));
export const STAGE = { x: 3, z: -4.2, r: 2.3, h: .38 };            // 춤추는 그루터기
export const HEDGE = { x: 0, z: -26, rx: 6.6, rz: 6.6 };          // 나무집 뒤의 덤불. 카메라가 가려서 못 들어가고, 위로 떨어지면 통 튕겨 나온다
export const GUN = { x: 17.5, z: 20.5, r: 1.5, load: 1000, turn: 3600, aim: [[0, 6, -12.6], [15, -.6, 7], [-15.5, 0, 7.5], [3.4, .85, 5.4]] };      // 통나무 대포: 겨누는 곳을 돌아가며 바꾼다

// ---- 미끄럼틀: 마루에서 연못까지
const KNOT = [[4.4, 6.05, -18.6], [7.6, 5.75, -20.8], [12, 4.7, -21], [15.8, 3.55, -18], [16.6, 2.5, -13.2], [15.6, 1.65, -8.8], [15, 1.05, -4.8], [15, .95, -2.6]];
const cat = (p, u) => { const n = p.length - 1, i = Math.min(n - 1, Math.floor(u * n)), f = u * n - i, g = k => p[Math.max(0, Math.min(n, k))]; return [0, 1, 2].map(j => { const [a, b, c, d] = [g(i - 1)[j], g(i)[j], g(i + 1)[j], g(i + 2)[j]]; return .5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3); }); };
export const SLIDE = (() => { const l = []; let p = null, s = 0; for (let i = 0; i <= 400; i++) { const q = cat(KNOT, i / 400); if (p) s += Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]); l.push([s, ...q]); p = q; } return { l, L: s }; })();
export function slideAt(s) { const { l, L } = SLIDE; s = Math.max(0, Math.min(L, s)); let a = 0, b = l.length - 1; while (b - a > 1) { const m = a + b >> 1; if (l[m][0] <= s) a = m; else b = m; } const f = (s - l[a][0]) / Math.max(1e-6, l[b][0] - l[a][0]), q = [1, 2, 3].map(k => l[a][k] + (l[b][k] - l[a][k]) * f); return { x: q[0], y: q[1], z: q[2], r: Math.atan2(l[b][1] - l[a][1], l[b][3] - l[a][3]) }; }

// ---- 땅
export function ground(x, z) {
  let g = 0; for (const h of HILLS) { const d = Math.hypot(x - h.x, z - h.z) / h.r; if (d < 1) g = Math.max(g, h.h * (.5 + .5 * Math.cos(d * Math.PI))); }
  const d = Math.hypot(x, z); if (d > R - 2) g = Math.max(g, 1.7 * sm((d - R + 2) / 9));
  const p = Math.hypot(x - POND.x, z - POND.z) / POND.r; if (p < 1.12) g = Math.min(g, .0 - POND.d * sm((1.12 - p) / .42)); return g;
}
const turn = (x, z) => { let a = Math.atan2(z - TREE.z, x - TREE.x); if (a < -Math.PI / 2) a += 2 * Math.PI; return a; };
export const rampAt = (x, z) => { const d = Math.hypot(x - TREE.x, z - TREE.z), a = turn(x, z); return d >= TREE.r && d < TREE.ro && a >= TREE.a0 && a <= TREE.a2 ? TREE.y * Math.min(1, (a - TREE.a0) / (TREE.a1 - TREE.a0)) : -1; };
export const wet = (x, z) => Math.hypot(x - POND.x, z - POND.z) < POND.r * .94;
// 발밑 높이. y 는 지금 높이 (위에 올라섰는지 가른다)
export function floorAt(x, z, y = 0) {
  let g = ground(x, z); const on = (t, k = .6) => { if (y > t - k && t > g) g = t; };
  if (Math.hypot(x - TREE.x, z - TREE.z) < TREE.r) on(TREE.y); const q = rampAt(x, z); if (q >= 0) on(q);
  for (const m of SHROOMS) { const d = Math.hypot(x - m.x, z - m.z) / m.r; if (d < 1) on(ground(m.x, m.z) + m.h - .3 * d * d); }
  for (const l of LILIES) if (Math.hypot(x - l.x, z - l.z) < l.r) on(.04, .45);
  if (Math.hypot(x - STAGE.x, z - STAGE.z) < STAGE.r) on(STAGE.h); return g;
}
// 부딪히는 것들: [x, z, 반지름, 이 높이보다 낮으면 막힌다]
const { l: SL } = SLIDE, POSTS = SL.filter((p, i) => i % 25 === 0 && p[2] < 2.3).map(p => [p[1], p[3], .95, p[2] + .5]);
export const SOLID = [[TREE.tx, TREE.tz, TREE.tr, 99], ...HUTS.map(h => [h.x, h.z, h.r, 99]), ...OAKS.map(o => [o.x, o.z, o.r, 99]), ...SHROOMS.map(m => [m.x, m.z, m.r * .92, ground(m.x, m.z) + m.h - .6]), ...POSTS, ...[-1, 1].flatMap(s => [-1, 1].map(e => [FIELD.x + s * FIELD.hx, FIELD.z + e * FIELD.g, .28, 2.4]))];

// ---- 몸 움직이기. physics.js 의 step 이 부른다. 무언가를 타는 동안에는 여기서 다 움직이고 null 을 돌려준다
export const gunAim = now => Math.floor(now / GUN.turn) % GUN.aim.length;
const FLY = 1.75;               // 대포에서 날아가는 시간(초)
export function pre(b, inp, rd, now, dt) {
  const q = b.ride; if (!q) return { ...inp, sp: wet(b.x, b.z) && b.y < -.22 ? .66 : 1.06, ...(b.y > .5 && !b.ground && { g: 24 }) };
  b.dashT = 0; b.ground = false; q.t += dt;
  if (q.k === 'slide') { q.v = Math.min(13.5, q.v + (inp.z < -.3 ? 4 : 7.5) * dt); q.s += q.v * dt; const p = slideAt(q.s); b.vx = Math.sin(p.r) * q.v; b.vz = Math.cos(p.r) * q.v; Object.assign(b, { x: p.x, y: p.y, z: p.z, r: p.r, slide: true }); if (q.s >= SLIDE.L) { b.ride = null; b.slide = false; b.vy = 5.5; b.ev.push('whee'); } return null; }
  if (q.k === 'gun') {
    if (q.t < GUN.load / 1000) { b.x = GUN.x; b.z = GUN.z; b.y = .55; b.vx = b.vy = b.vz = 0; return null; }
    if (!q.to) { q.to = GUN.aim[gunAim(now)]; q.f = 0; b.ev.push('shot'); const y0 = 2.6; b.y = y0; q.vx = (q.to[0] - GUN.x) / FLY; q.vz = (q.to[2] - GUN.z) / FLY; q.vy = (q.to[1] - y0) / FLY + .5 * 20 * FLY; b.r = Math.atan2(q.vx, q.vz); }
    q.f += dt; b.x = GUN.x + q.vx * q.f; b.z = GUN.z + q.vz * q.f; b.y = 2.6 + q.vy * q.f - 10 * q.f * q.f; if (q.f >= FLY) { b.ride = null; b.vx = q.vx * .5; b.vz = q.vz * .5; b.vy = -6; } return null;
  }
  if (q.k === 'up') { b.r += dt * (4 + q.t * 9); b.y += dt * (1 + q.t * q.t * 9); return null; }      // 선생님이 불러서 빛을 타고 떠오른다
  b.ride = null; return inp;
}
export function post(b, rd, now, dt) {
  const was = b.ground, d0 = Math.hypot(b.x, b.z), max = R - .4;
  if (d0 > max) { const nx = b.x / d0, nz = b.z / d0, o = b.vx * nx + b.vz * nz; b.x = nx * max; b.z = nz * max; if (o > 0) { b.vx -= nx * o; b.vz -= nz * o; } }
  for (const [x, z, r, y] of SOLID) { if (b.y > y) continue; const dx = b.x - x, dz = b.z - z, d = Math.hypot(dx, dz) || .001, m = r + .55; if (d < m) { b.x = x + dx / d * m; b.z = z + dz / d * m; const o = (b.vx * dx + b.vz * dz) / d; if (o < 0) { b.vx -= dx / d * o; b.vz -= dz / d * o; } } }
  { const dx = (b.x - HEDGE.x) / (HEDGE.rx + .5), dz = (b.z - HEDGE.z) / (HEDGE.rz + .5), d = Math.hypot(dx, dz); if (d < 1 && b.y < 1.5) { if (b.vy < -2 || (d < .86 && b.vy <= 0)) { b.vy = 13; b.vx = (b.x < 0 ? -1 : 1) * 11; b.vz = 3; b.y = 1.5; b.ground = false; b.ev.push('boing'); } else if (b.vy <= 0) { b.x = HEDGE.x + dx / d * (HEDGE.rx + .5); b.z = HEDGE.z + dz / d * (HEDGE.rz + .5); const o = (b.vx * dx + b.vz * dz) / d; if (o < 0) { b.vx -= dx / d * o; b.vz -= dz / d * o; } } } }
  // 나무집 아래와 감아 오르는 길의 옆면은 막혀 있다. 길 위에 있으면 안쪽 벽에만 막힌다
  { const dx = b.x - TREE.x, dz = b.z - TREE.z, d = Math.hypot(dx, dz) || .001, a = turn(b.x, b.z), in_ = a >= TREE.a0 && a <= TREE.a2, top = in_ ? TREE.y * Math.min(1, (a - TREE.a0) / (TREE.a1 - TREE.a0)) : -1;
    let m = 0; if (in_ && d < TREE.ro + .5 && b.y < top - .6) m = TREE.ro + .5; else if (d < TREE.r + .5 && b.y < TREE.y - .6) m = TREE.r + .5; if (m && d < m) { b.x = TREE.x + dx / d * m; b.z = TREE.z + dz / d * m; const o = (b.vx * dx + b.vz * dz) / d; if (o < 0) { b.vx -= dx / d * o; b.vz -= dz / d * o; } } }
  const g = floorAt(b.x, b.z, b.y), low = wet(b.x, b.z) && b.y < -.22; if (low !== !!b.low) { b.low = low; if (low) b.ev.push('plop'); }
  if (b.vy <= 0 && (b.y <= g || (was && b.y - g < .5))) {
    const hard = b.vy < -3; if (!was && hard && !low) b.ev.push('land'); b.y = g; b.vy = 0; b.ground = true;
    for (const m of SHROOMS) if (g > ground(m.x, m.z) + m.h - .4 && Math.hypot(b.x - m.x, b.z - m.z) < m.r) { b.vy = m.v; b.ground = false; b.hop = SHROOMS.indexOf(m); b.ev.push('boing'); }
    if (hard && Math.abs(g - .04) < .001) for (const l of LILIES) if (Math.hypot(b.x - l.x, b.z - l.z) < l.r) { b.vy = 8.5; b.ground = false; b.ev.push('hopp'); }
  } else b.ground = false;
  const s = SLIDE.l[0]; if (b.y > TREE.y - .3 && b.y < TREE.y + 1.6 && Math.hypot(b.x - s[1], b.z - s[3]) < 1.15) { b.ride = { k: 'slide', s: 0, v: 3.5, t: 0 }; b.ev.push('slide'); }
  if (b.y < 1.8 && Math.hypot(b.x - GUN.x, b.z - GUN.z) < GUN.r + .35) { b.ride = { k: 'gun', t: 0 }; b.ev.push('gunin'); }
}
export function spot(rnd = Math.random) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * 3.2; return [-1.5 + Math.cos(a) * d, 10.4 + Math.sin(a) * d * .7]; }
export function respawnWoods(b) { const [x, z] = spot(); Object.assign(b, { x, z, y: 9, vx: 0, vy: 0, vz: 0, swim: false, ground: false, ride: null, slide: false }); b.ev.push('respawn'); }

// ---- 축구공. 찬 순간의 자리와 빠르기만 알면 누구나 똑같이 그릴 수 있어서, 찰 때만 서버에 알린다
export const BALL = { r: .85, k: .8, max: 18, reach: 3.4 };
const BX = FIELD.hx - BALL.r, BZ = FIELD.hz - BALL.r, fold = (v, L) => { const p = 4 * L; let q = ((v + L) % p + p) % p; return q > 2 * L ? 3 * L - q : q - L; };
export const newBall = (at = 0) => ({ x: 0, z: 0, vx: 0, vz: 0, at });      // 축구장 가운데가 0
const run = (b, ms) => (1 - Math.exp(-BALL.k * Math.max(0, ms) / 1000)) / BALL.k;
// 이대로 구르면 골대에 들어가는지: { at: 들어가는 때, side: 왼쪽 0, 오른쪽 1 } 또는 null
export function goalOf(b) {
  if (Math.abs(b.vx) < .3) return null; const far = Math.abs(b.vx) / BALL.k; let side = b.vx > 0 ? 1 : 0, D = side ? BX - b.x : BX + b.x;
  for (let i = 0; i < 4 && D < far * .995; i++, D += 2 * BX, side = 1 - side) { const t = -Math.log(1 - D / far) / BALL.k * 1000, z = fold(b.z + b.vz * run(b, t), BZ); if (Math.abs(z) < FIELD.g - .5) return { at: b.at + t, side, z }; } return null;
}
export function ballAt(b, now) {
  const g = b.goal; if (g && now > g.at) { const u = Math.min(1, (now - g.at) / 260), s = g.side ? 1 : -1; return { x: FIELD.x + s * (BX + u * 1.35), z: FIELD.z + g.z, y: BALL.r, v: 0, in: true }; }
  const q = run(b, now - b.at), v = Math.hypot(b.vx, b.vz) * Math.exp(-BALL.k * Math.max(0, now - b.at) / 1000), t = Math.max(0, now - b.at) / 1000, up = Math.min(2, Math.hypot(b.vx, b.vz) * .11) * Math.exp(-1.7 * t) * Math.abs(Math.sin(t * 5.2)); return { x: FIELD.x + fold(b.x + b.vx * q, BX), z: FIELD.z + fold(b.z + b.vz * q, BZ), y: BALL.r + up, v };
}
// 몸이 공에 닿았으면 차는 힘을 돌려준다
export function kick(b, ball, now) {
  const p = ballAt(ball, now); if (p.in) return null; const dx = p.x - b.x, dz = p.z - b.z, d = Math.hypot(dx, dz); if (d > BALL.r + .72 || b.y > 1.7 || d < .01) return null;
  const s = Math.hypot(b.vx, b.vz), v = Math.min(BALL.max, 3 + s * 1.45), fx = s > 1 ? b.vx / s * .55 + dx / d * .45 : dx / d, fz = s > 1 ? b.vz / s * .55 + dz / d * .45 : dz / d, l = Math.hypot(fx, fz) || 1; return { x: p.x - FIELD.x, z: p.z - FIELD.z, vx: fx / l * v, vz: fz / l * v };
}

// ---- 숨은 황금 도토리: 날마다 자리가 바뀐다. 찾은 것은 그 기기만 안다
const HIDE = [[0, -11.6, 6], [-3.6, -13.4, 6], [-10.8, -15.6, 4.2], [-22.4, -11.8, 2.4], [22, -15.6, 0], [18.6, 6.8, 0], [14.2, 9.4, 0], [-26.5, -11, 1], [-14.5, -19.4, 0], [-22.5, 17, 0], [26, 9.5, 0], [-9, 24, 0], [25.6, -5.4, 1.4], [-3, 17.5, 1.8], [12.6, -13, 0], [-13, -24.6, 0], [22, 18, 0], [12.2, -23.4, 0]];
export const ACORNS = 6;
export function acorns(day) { const r = rngFrom(day * 31 + 7), l = [...HIDE]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l.slice(0, ACORNS).map(([x, z, y]) => ({ x, z, y: floorAt(x, z, y + .5) + .75 })); }

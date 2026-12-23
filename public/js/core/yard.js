// 꼬리 뺏기: 밤의 젤리 놀이터. 친구 꼬리를 밀치기로 뽑아 내 뒤에 줄줄이 붙인다. 떨어지는 곳은 없다. 서버와 화면이 똑같은 계산을 쓴다.
// 꼬리는 원래 주인의 색 번호로 적는다(10 은 황금 꼬리). 한 말랑이의 꼬리 = [색, 색, …]
import { rngFrom } from './layout.js';
export const RUN = 20000, READY = 900, GAP = .62, SAFE = 2200, REACH = 1.6, GOLD = 10, WHEEL = 1.05;       // 노는 시간, 준비 시간, 꼬리 사이 거리, 뽑힌 뒤 안 뽑히는 시간, 뽑히는 거리, 황금 꼬리, 뺑뺑이 빠르기
const at = (deg, d) => [Math.cos(deg * Math.PI / 180) * d, Math.sin(deg * Math.PI / 180) * d];
// 놀이터 크기마다: 언덕[x, z, 반지름, 높이], 터널[x, z, 방향], 통통 젤리[x, z, 반지름]
const make = (R, W, hills, tunnels, pads) => ({ R, W, L: 2.6, ri: 1.75, ro: 2.1,
  hills: hills.map(([a, d, r, h]) => { const [x, z] = at(a, d); return { x, z, r, h }; }), tunnels: tunnels.map(([a, d, t]) => { const [x, z] = at(a, d), q = t * Math.PI / 180; return { x, z, a: q, c: Math.cos(q), s: Math.sin(q) }; }), pads: pads.map(([a, d]) => { const [x, z] = at(a, d); return { x, z, r: 1.35 }; }) });
export const YARDS = [
  make(9.4, 1.9, [[80, 5.6, 2.7, 1.2]], [[262, 5.7, 12]], [[170, 5.8], [10, 5.8]]),
  make(12, 2.3, [[72, 7.6, 3.4, 1.6], [232, 7.8, 3, 1.4]], [[292, 7.4, 28], [162, 7.7, 74]], [[118, 7.6], [8, 8]]),
  make(14.6, 2.7, [[64, 9.4, 4, 1.9], [212, 9.6, 3.8, 1.8], [318, 10, 3, 1.4]], [[265, 8.6, 8], [158, 9.4, 66], [14, 9.2, 100]], [[108, 9.2], [238, 11], [340, 6.2]]),
];
export const yardOf = rd => YARDS[rd?.size ?? 2] || YARDS[2], sizeFor = n => n <= 5 ? 0 : n <= 12 ? 1 : 2;

export const YARD_GIMMICKS = {
  none: { name: '몸풀기',         tip: '친구 꼬리 뒤에서 밀치기를 눌러요. 쏙 뽑혀요!' },
  dark: { name: '달이 잠든 밤',    tip: '아주 깜깜해요. 반짝이는 꼬리 빛을 따라가요!' },
  gold: { name: '황금 꼬리',      tip: '황금 꼬리는 꼬리 3개와 같아요. 누가 가졌는지 찾아요!' },
  fly:  { name: '반딧불이 잡기',   tip: '반딧불이에 닿으면 꼬리가 하나 늘어나요!' },
  moon: { name: '달나라 점프',     tip: '몸이 가벼워졌어요. 높이높이 뛰어요!' },
  ice:  { name: '미끌미끌 이슬',   tip: '바닥이 미끄러워요. 미리미리 방향을 바꿔요!' },
};
const gim = rd => rd && Object.hasOwn(YARD_GIMMICKS, rd.gimmick) && rd.phase === 'run' ? rd.gimmick : 'none';
export const worth = l => { let n = 0; for (const h of l || []) n += h === GOLD ? 3 : 1; return n; };
// 한 번에 뽑히는 꼬리 수: 길수록 많이, 최대 3개
export const pluck = n => Math.min(3, Math.ceil(n / 2));

// 발밑 높이. y 는 지금 높이 (터널 위에 올라섰는지 가른다)
export function floorAt(rd, x, z, y = 0) {
  const C = yardOf(rd); let g = 0;
  for (const h of C.hills) { const d = Math.hypot(x - h.x, z - h.z) / h.r; if (d < 1) g = Math.max(g, h.h * (.5 + .5 * Math.cos(d * Math.PI))); }
  const w = Math.hypot(x, z) - C.W; if (w < .3) g = Math.max(g, .16 * Math.min(1, (.3 - w) / .3));
  for (const t of C.tunnels) { const dx = x - t.x, dz = z - t.z, u = dx * t.c + dz * t.s, v = -dx * t.s + dz * t.c; if (Math.abs(u) < C.L && Math.abs(v) < C.ro) { const top = Math.sqrt(C.ro * C.ro - v * v); if (y > top - .6) g = Math.max(g, top); } }
  return g;
}
export const inTunnel = (rd, x, z, y) => { const C = yardOf(rd); return C.tunnels.findIndex(t => { const dx = x - t.x, dz = z - t.z; return Math.abs(dx * t.c + dz * t.s) < C.L + .5 && Math.abs(-dx * t.s + dz * t.c) < C.ri && y < 1.2; }); };

// 꼬리 줄: 몸 뒤에서 끌려온다. ch = [{x, y, z}, …]
export function drag(ch, n, rd, b, dt) {
  while (ch.length > n) ch.pop(); let px = b.x - Math.sin(b.r) * .5, py = b.y + .42, pz = b.z - Math.cos(b.r) * .5;
  for (let i = 0; i < n; i++) {
    const p = ch[i] || (ch[i] = { x: px - Math.sin(b.r) * .3, y: py, z: pz - Math.cos(b.r) * .3 }); p.y -= 7 * dt; const g = floorAt(rd, p.x, p.z, p.y) + .36; if (p.y < g) p.y = g;
    const dx = p.x - px, dy = p.y - py, dz = p.z - pz, d = Math.hypot(dx, dy, dz) || .001, gap = i ? GAP : .5; if (d > gap) { const k = gap / d; p.x = px + dx * k; p.y = Math.max(py + dy * k, g); p.z = pz + dz * k; }
    px = p.x; py = p.y; pz = p.z;
  }
}
// x, z 에서 가장 가까운 꼬리: [거리, 말랑이]. l = [{ id, chain, safe }, …]
export function nearest(l, self, x, y, z, now, max = REACH) {
  let best = null, bd = max; for (const o of l) { if (o.id === self || !o.chain || o.safe > now) continue; for (const q of o.chain) { if (Math.abs(q.y - y - .4) > 1.7) continue; const d = Math.hypot(q.x - x, q.z - z); if (d < bd) { bd = d; best = { id: o.id, x: q.x, z: q.z, d }; } } } return best;
}

// 반딧불이: 자리를 맴돈다
export const FLIES = [[3, 9], [5, 14], [8, 22]];             // 놀이터 크기마다: 보통 때, 반딧불이 잡기일 때
export function flyAt(rd, i, now) { const C = yardOf(rd), r = rngFrom((rd.seed || 0) * 17 + i * 733), a = r() * 6.283, d = C.W + 1.4 + Math.sqrt(r()) * (C.R - C.W - 2.8), s = .5 + r() * .5, q = now / 1000 * s + r() * 6, x = Math.cos(a) * d + Math.sin(q) * .8, z = Math.sin(a) * d + Math.cos(q * 1.3) * .8; return { x, z, y: floorAt(rd, x, z, 0) + 1 + Math.sin(q * 2.1) * .3 }; }
export const flyCount = rd => FLIES[rd.size ?? 2][rd.gimmick === 'fly' ? 1 : 0];

const open = (C, x, z, m = 0) => Math.hypot(x, z) > C.W + .8 && C.tunnels.every(t => Math.hypot(x - t.x, z - t.z) > 3.6 + m) && C.pads.every(p => Math.hypot(x - p.x, z - p.z) > 2 + m);
export const startSpot = rd => { const C = yardOf(rd); let x, z; for (let i = 0; i < 30; i++) { const a = Math.random() * 6.283, d = C.W + 1 + Math.sqrt(Math.random()) * (C.R - C.W - 2.6); x = Math.cos(a) * d; z = Math.sin(a) * d; if (open(C, x, z)) break; } return [x, z]; };
export const giftSpot = startSpot, sideAt = () => -1, free = open;

// ---- 몸 움직이기. physics.js 의 step 이 부른다.  b.good: 문제를 맞혔다, b.tn: 달고 있는 꼬리 수
export function pre(b, inp, rd) {
  if (rd.phase !== 'run') return inp; const n = b.tn || 0, g = gim(rd);
  return { ...inp, sp: (b.good ? 1.13 : 1) * (n ? 1 - Math.min(.12, n * .015) : 1.08), ...(g === 'ice' && { grip: 2.4 }), ...(g === 'moon' && { g: 11 }) };
}
export function post(b, rd, now, dt) {
  const C = yardOf(rd), was = b.ground, d0 = Math.hypot(b.x, b.z) || .001, max = C.R - .75;
  if (d0 > max) { const nx = b.x / d0, nz = b.z / d0, o = b.vx * nx + b.vz * nz; b.x = nx * max; b.z = nz * max; if (o > 0) { b.vx -= nx * o * 1.35; b.vz -= nz * o * 1.35; } }       // 말랑한 울타리
  if (d0 < 1.05 && b.y < 1.5) { b.x *= 1.05 / d0; b.z *= 1.05 / d0; }                                     // 뺑뺑이 가운데 손잡이
  else if (was && d0 < C.W + .1) { const q = WHEEL * dt, c = Math.cos(q), s = Math.sin(q), x = b.x; b.x = x * c - b.z * s; b.z = x * s + b.z * c; }
  for (const t of C.tunnels) {
    const dx = b.x - t.x, dz = b.z - t.z; let u = dx * t.c + dz * t.s, v = -dx * t.s + dz * t.c; const e = Math.abs(v); if (Math.abs(u) > C.L + .3 || e > C.ro + .55) continue;
    const top = e < C.ro ? Math.sqrt(C.ro * C.ro - v * v) : 0; if (e < C.ro && b.y > top - .6) { if (b.ground) { const p = v / C.ro * 16 * dt; b.vx -= t.s * p; b.vz += t.c * p; } continue; }
    const side = Math.sign(v) || 1; if (e < (C.ri + C.ro) / 2) { v = side * Math.min(e, C.ri - .62); const roof = Math.max(0, Math.sqrt(C.ri * C.ri - v * v) - 1.2); if (b.y > roof) { b.y = roof; b.vy = Math.min(0, b.vy); } } else v = side * Math.max(e, C.ro + .55);
    b.x = t.x + u * t.c - v * t.s; b.z = t.z + u * t.s + v * t.c;
  }
  const g = floorAt(rd, b.x, b.z, b.y);
  if (b.vy <= 0 && (b.y <= g || (was && b.y - g < .5))) {
    if (!was) b.ev.push('land'); b.y = g; b.vy = 0; b.ground = true;
    for (const p of C.pads) if (Math.hypot(b.x - p.x, b.z - p.z) < p.r) { b.vy = gim(rd) === 'moon' ? 10.5 : 13.5; b.ground = false; b.ev.push('boing'); }
  } else b.ground = false;
}
export function respawnYard(b, rd) { const [x, z] = startSpot(rd); Object.assign(b, { x, z, y: 9, vx: 0, vy: 0, vz: 0, swim: false, ground: false, frozen: 0, dashT: 0 }); b.ev.push('respawn'); }

// ---- 로봇 친구가 노는 법. rd.who = 모든 말랑이 { id, x, y, z, r, tails, chain, safe }, rd.me = 나
export function plan(ai, rd) { [ai.tx, ai.tz] = startSpot(rd); }
export function drive(b, ai, rd, now, inp) {
  const go = (x, z, v = .92) => { const dx = x - b.x, dz = z - b.z, d = Math.hypot(dx, dz); if (d < .4) inp.x = inp.z = 0; else { inp.x = dx / d * v; inp.z = dz / d * v; } return d; };
  if (rd.phase !== 'run') { if (rd.phase === 'rest' || rd.phase === 'reveal') inp.x = inp.z = 0; else go(ai.tx ?? b.x, ai.tz ?? b.z, .7); return; }
  const l = rd.who, me = rd.me, C = yardOf(rd), n = me.tails.length;
  if (now > (ai.look || 0)) {
    ai.look = now + 350 + Math.random() * 700 * (1.4 - ai.skill); ai.prey = null; ai.run = null; let best = -1e9;
    for (const o of l) { if (o === me || o.gone) continue; const d = Math.hypot(o.x - b.x, o.z - b.z), face = Math.sin(o.r) * (b.x - o.x) + Math.cos(o.r) * (b.z - o.z);
      if (n >= 2 && d < 4.2 && face > d * .5 && Math.random() < ai.skill * .75) ai.run = o;                  // 누가 나를 쫓아온다
      if (!o.tails.length || o.safe > now + 500) continue; const v = Math.min(3, worth(o.tails)) * .4 - d * .42 + Math.random() * 3; if (v > best) { best = v; ai.prey = o; } }
    if ((n > 4 && Math.random() < .6) || Math.random() < .3) ai.prey = null;                 // 많이 모았으면 지키기도 한다
    ai.fly = -1; let fd = 5; for (let i = 0; i < flyCount(rd); i++) if (!rd.got?.includes(i)) { const f = flyAt(rd, i, now), d = Math.hypot(f.x - b.x, f.z - b.z); if (d < fd) { fd = d; ai.fly = i; } }
    if (!ai.prey && Math.hypot((ai.tx ?? b.x) - b.x, (ai.tz ?? b.z) - b.z) < 2) plan(ai, rd);
  }
  if (now < rd.runAt + READY) return go(ai.tx ?? b.x, ai.tz ?? b.z, .8);
  if (ai.fly >= 0) { const f = flyAt(rd, ai.fly, now); return go(f.x, f.z); }
  if (ai.run) { const o = ai.run, dx = b.x - o.x, dz = b.z - o.z, d = Math.hypot(dx, dz) || 1, e = Math.hypot(b.x, b.z) / C.R, k = e > .7 ? (e - .7) * 5 : 0, s = ai.skill > .7 ? 1 : -1; go(b.x + dx / d * 3 - b.x * k * .5 - dz / d * s * 1.5, b.z + dz / d * 3 - b.z * k * .5 + dx / d * s * 1.5); if (b.ground && Math.random() < .02) inp.jump = true; return; }
  const o = ai.prey, q = o?.chain?.[Math.min(o.chain.length - 1, 1)]; if (!q) return go(ai.tx ?? b.x, ai.tz ?? b.z);
  const d = go(q.x + Math.sin(o.r) * .6, q.z + Math.cos(o.r) * .6, .97); if (d < 2.3 && b.ground && b.dashCd <= 0 && Math.random() < .02 + ai.skill * .07) { b.r = Math.atan2(q.x - b.x, q.z - b.z); inp.x = inp.z = 0; inp.dash = true; }
}

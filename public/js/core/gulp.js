// 꿀꺽 말랑이: 장난감 도시를 굴러다니며 사과부터 자동차, 집까지 삼켜 커진다. 서버와 화면이 똑같은 계산을 쓴다.
// 도시는 동그랗다. 가운데 분수 광장, 둘레를 도는 큰길 하나, 광장에서 뻗은 길 넷. 물건 자리는 문제마다 rd.seed 로 새로 정한다. 방향 a 는 (sin a, cos a) 쪽.
import { rngFrom } from './layout.js';
export const RUN = 50000, READY = 1200, BELLY = 1500, FLY = 1150, SAFE = 3200;      // 노는 시간, 준비 시간, 배 속에 있는 시간, 튕겨 날아가는 시간, 그 뒤 안전한 시간
export const ROAD = 2.05, PLAZA = 5.4, BODY = .62, RATIO = 1.22, POP = 900, AFTER = 230, GOOD = 9;      // 길 반쪽 너비, 광장 둘레, 크기 1일 때 몸 둘레, 이만큼 커야 친구를 삼킨다, 펑 터지는 무게, 터진 뒤 무게, 문제를 맞힌 말랑이의 처음 무게
export const kOf = w => (1 + Math.max(0, w) / 4) ** .36;            // 무게 → 크기(배)
export const kg = k => Math.round(6 * k * k * k), kgText = k => { const v = kg(k); return v < 1000 ? [v, 'kg'] : [(v / 1000).toFixed(1), '톤']; };
// r 둘레, need 삼킬 수 있는 크기, w 무게, back 다시 생기는 시간(0 이면 안 생긴다), body 부딪히는 둘레
export const KINDS = [
  { id: 'apple',   name: '사과',     r: .34, need: 1,   w: 1,   back: 6500 },
  { id: 'donut',   name: '도넛',     r: .38, need: 1,   w: 1,   back: 6500 },
  { id: 'daisy',   name: '꽃',       r: .36, need: 1,   w: 1,   back: 6500 },
  { id: 'cone',    name: '고깔',     r: .36, need: 1,   w: 1,   back: 6500 },
  { id: 'cake',    name: '황금 케이크', r: .62, need: 1, w: 14,  back: 9000 },
  { id: 'hydrant', name: '소화전',   r: .44, need: 1.5, w: 3,   back: 11000, body: .4 },
  { id: 'mail',    name: '우체통',   r: .48, need: 1.5, w: 3,   back: 11000, body: .42 },
  { id: 'bench',   name: '벤치',     r: .95, need: 1.8, w: 5,   back: 13000, body: .75 },
  { id: 'lamp',    name: '가로등',   r: .40, need: 1.8, w: 5,   back: 13000, body: .3 },
  { id: 'tree',    name: '나무',     r: 1.05, need: 2.3, w: 9,  back: 16000, body: .55 },
  { id: 'stall',   name: '과일 가판대', r: 1.35, need: 2.3, w: 12, back: 0, body: 1.2 },
  { id: 'car',     name: '자동차',   r: 1.20, need: 2.3, w: 13, back: 9000, body: 1.05 },
  { id: 'truck',   name: '아이스크림 트럭', r: 1.65, need: 3, w: 22, back: 0, body: 1.5 },
  { id: 'house',   name: '집',       r: 2.0, need: 3.3, w: 30,  back: 0, body: 1.85 },
  { id: 'villa',   name: '집',       r: 2.0, need: 3.3, w: 30,  back: 0, body: 1.85 },
  { id: 'shop',    name: '빵집',     r: 2.5, need: 4.2, w: 60,  back: 0, body: 2.3 },
  { id: 'fount',   name: '분수',     r: 2.5, need: 4.5, w: 70,  back: 0, body: 2.45 },
  { id: 'tower',   name: '시계탑',   r: 1.8, need: 5,   w: 95,  back: 0, body: 1.6 },
  { id: 'wheel',   name: '대관람차', r: 3.2, need: 5.6, w: 130, back: 0, body: 2.5 },
];
export const K = Object.fromEntries(KINDS.map((k, i) => [k.id, i])), CAR = K.car;
export const STEPS = [[1.5, '우체통'], [1.8, '벤치'], [2.3, '자동차'], [3, '트럭'], [3.3, '집'], [4.2, '빵집'], [5, '시계탑'], [5.6, '대관람차']];      // 커질 때마다 새로 먹을 수 있는 것
export const GULP_GIMMICKS = {
  none:   { name: '몸풀기',        tip: '작은 것부터 꿀꺽! 커지면 자동차도, 집도 삼켜요' },
  rain:   { name: '사과비',        tip: '먹을거리가 두 배로 나오고 금방 다시 생겨요!' },
  magnet: { name: '꿀꺽 자석',     tip: '멀리 있는 것까지 입으로 빨려 들어와요!' },
  rush:   { name: '붕붕 자동차',   tip: '자동차가 세 배로 많아졌어요. 치이지 않게 조심해요!' },
  turbo:  { name: '데굴데굴 바퀴', tip: '모두 훨씬 빨리 굴러다녀요!' },
  gold:   { name: '황금 케이크',   tip: '반짝이는 케이크를 먹으면 쑥 커져요!' },
};
export const gim = rd => rd && Object.hasOwn(GULP_GIMMICKS, rd.gimmick) && rd.phase === 'run' ? rd.gimmick : 'none';
export const sizeFor = n => n <= 8 ? 0 : n <= 18 ? 1 : 2, SIZE = [21, 27, 34];
export const points = (peak, pals, pops) => Math.min(90, Math.max(0, Math.round((peak - 1) * 10)) + pals * 5 + pops * 15);

// ---- 길
export const ringR = (R, a) => R * (.60 + .05 * Math.sin(3 * a + .6)), spoke = (R, i, d) => i * Math.PI / 2 + .42 + .34 * Math.sin(d / R * 4.2 + i * 1.9);
const wrap = d => { d %= Math.PI * 2; return d > Math.PI ? d - Math.PI * 2 : d < -Math.PI ? d + Math.PI * 2 : d; }; export { wrap as angle };
// 가장 가까운 길 가운데 줄까지의 거리에서 길 반쪽 너비를 뺀 값. 0 보다 작으면 길 위다
export function roadD(R, x, z) { const d = Math.hypot(x, z), a = Math.atan2(x, z); let m = Math.abs(d - ringR(R, a)) * .97; if (d > PLAZA - 1) for (let i = 0; i < 4; i++) m = Math.min(m, Math.abs(wrap(a - spoke(R, i, d))) * d * .93); return m - ROAD; }

// ---- 도시에 물건 놓기.  items = [{ i, k, x, z, r: 방향, s: 크기 }], solids 는 몸이 부딪히는 것
const made = new Map();
export function cityOf(rd) {
  const size = rd?.size ?? 2, seed = rd?.seed ?? 1, g = rd && Object.hasOwn(GULP_GIMMICKS, rd.gimmick) ? rd.gimmick : 'none', key = `${size}:${seed}:${g}`; let C = made.get(key); if (C) return C; if (made.size > 5) made.clear();
  const R = SIZE[size], rnd = rngFrom(seed * 7 + size), items = [], big = [], put = (id, x, z, r = 0, s = 1) => { const k = K[id], o = { i: items.length, k, x, z, r, s, t: KINDS[k] }; items.push(o); if (KINDS[k].body) big.push(o); return o; };
  const free = (x, z, r, gap = .35) => { for (const o of items) { const d = (o.t.body ? o.t.r : o.t.r * .8) + r + gap, dx = o.x - x, dz = o.z - z; if (dx * dx + dz * dz < d * d) return false; } return true; };
  // 어디쯤에: 'lot' 길 밖, 'curb' 길가, 'any' 아무 데나
  const spot = (r, where, d0 = 3.4, d1 = R - .8, gap) => { for (let n = 0; n < 60; n++) { const a = rnd() * Math.PI * 2, d = Math.sqrt(d0 * d0 + rnd() * (d1 * d1 - d0 * d0)); if (d + r > R - .3) continue; const x = Math.sin(a) * d, z = Math.cos(a) * d, w = roadD(R, x, z); if (where === 'lot' ? w < r + .35 : where === 'curb' ? w < r + .15 || w > r + .95 : false) continue; if (free(x, z, r, gap)) return [x, z]; } return null; };
  const face = (x, z) => { let b = 0, bd = 99; for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, d = roadD(R, x + Math.sin(a) * 2.4, z + Math.cos(a) * 2.4); if (d < bd) { bd = d; b = a; } } return b; };       // 가까운 길을 바라본다
  const some = (id, n, where, d0, d1, gap) => { const T = KINDS[K[id]]; for (let i = 0; i < n; i++) { const p = spot(T.r, where, d0, d1, gap); if (p) put(id, p[0], p[1], ['house', 'villa', 'shop', 'stall', 'truck', 'bench', 'mail', 'lamp'].includes(id) ? face(p[0], p[1]) : id === 'tower' || id === 'wheel' ? 0 : rnd() * 6.283, T.body ? 1 : .92 + rnd() * .22); } };
  put('fount', 0, 0); const N = [[1, 1, 1, 3, 2], [1, 1, 2, 5, 4], [1, 2, 3, 8, 7]][size], turn = rnd() * 6.283;
  // 큰 건물은 서로 멀리 떨어진 자리에 먼저 놓는다
  [['wheel', .83, 0], ['tower', .30, 2.2], ['shop', .34, 4.4]].forEach(([id, f, a0]) => { const T = KINDS[K[id]]; let best = null; for (let n = 0; n < 160; n++) { const a = turn + a0 + (rnd() - .5) * 1.7, d = Math.max(PLAZA + T.r + .2, Math.min(R - T.r - .4, f * R + (rnd() - .5) * 7)), x = Math.sin(a) * d, z = Math.cos(a) * d, w = roadD(R, x, z) - T.r; if (w > .2 && free(x, z, T.r, .5)) { best = [x, z]; break; } if (w > -.9 && free(x, z, T.r, .5) && (!best || w > best[2])) best = [x, z, w]; } if (best) put(id, best[0], best[1], id === 'shop' ? face(best[0], best[1]) : 0); });
  some('shop', N[1] - 1, 'lot', 6, R - 1); some('house', N[3], 'lot', 5.8, R - .6); some('villa', N[4], 'lot', 5.8, R - .6); some('truck', N[2], 'lot', 5.5); some('stall', N[2] + 2, 'lot', 5.5);
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + .26, x = Math.sin(a) * 4.1, z = Math.cos(a) * 4.1; put('bench', x, z, a + Math.PI); }
  const f = [.62, 1, 1.5][size]; some('tree', Math.round(17 * f), 'lot', 5, R - .6, .15); some('lamp', Math.round(12 * f), 'curb', 6, R - 1, 1.2); some('bench', Math.round(4 * f), 'curb', 6.5); some('hydrant', Math.round(9 * f), 'curb', 6); some('mail', Math.round(9 * f), 'curb', 6);
  const most = Math.round(92 * f * (g === 'rain' ? 1.8 : 1)); for (let i = 0; i < most; i++) { const id = ['apple', 'donut', 'daisy', 'cone'][i % 4]; some(id, 1, id === 'cone' ? 'any' : 'any', 3.3, R - .6, .5); } if (g === 'gold') some('cake', Math.round(7 * f), 'any', 6, R - 2, .4);
  const cars = Array.from({ length: Math.round([4, 5, 7][size] * (g === 'rush' ? 2.6 : 1)) }, (_, j, l) => { const o = put('car', 0, 0); o.car = j; o.a0 = 0; o.dir = j % 2 ? 1 : -1; o.hue = Math.floor(rnd() * 4); return o; }); cars.forEach((o, j) => { o.a0 = j / cars.length * Math.PI * 2 + rnd() * .3; });
  C = { R, size, items, cars, solids: big.filter(o => o.k !== CAR), top: Math.max(...items.map(o => o.t.r)) }; made.set(key, C); return C;
}
// 자동차는 큰길을 돈다. 오른쪽으로 다닌다
export function carAt(C, o, now) { const v = (o.dir * (3.1 + (o.car % 3) * .35)) / (C.R * .6) / 1000, a = o.a0 + (now % 1e7) * v, d = ringR(C.R, a) - o.dir * .98; o.x = Math.sin(a) * d; o.z = Math.cos(a) * d; const e = a + o.dir * .03, f = ringR(C.R, e) - o.dir * .98; o.r = Math.atan2(Math.sin(e) * f - o.x, Math.cos(e) * f - o.z); return o; }
export const cars = (C, now) => { for (const o of C.cars) carAt(C, o, now); };
export const backOf = (rd, o) => gim(rd) === 'rain' && o.t.need === 1 ? 2600 : o.t.back;
export const up = (rd, o, now) => { const t = rd.eat?.[o.i]; if (!t) return true; const b = backOf(rd, o); return b > 0 && now > t + b; };       // 지금 놓여 있는가
export const mouth = (rd, k, o) => BODY * k * .92 + o.t.r * .45 + (gim(rd) === 'magnet' ? 1 + k * .7 : 0);
// 입에 닿은 것들. 물건 번호를 돌려준다
export function bites(b, rd, now) { const C = cityOf(rd), k = b.k || 1, far = mouth(rd, k, { t: { r: C.top } }), l = []; for (const o of C.items) { if (o.t.need > k) continue; const dx = o.x - b.x, dz = o.z - b.z; if (Math.abs(dx) > far || Math.abs(dz) > far || !up(rd, o, now)) continue; const m = mouth(rd, k, o); if (dx * dx + dz * dz < m * m) l.push(o.i); } return l; }
export const can = (a, b, d) => a.k > b.k * RATIO && d < BODY * a.k * .95 + BODY * b.k * .3;        // a 가 b 를 삼킬 수 있는가
// 가까이 있는, 삼킬 수 있는 친구
export function prey(b, l, id, now) { let q = null, bd = 99; for (const o of l) { if (o.id === id || o.gone || now < (o.safe || 0) || now < (o.inn || 0)) continue; const d = Math.hypot(o.x - b.x, o.z - b.z); if (d < bd && can({ k: b.k }, { k: o.k || o.size || 1 }, d)) { bd = d; q = o; } } return q; }

// ---- 자리 잡기
const open = (C, x, z, r = BODY) => C.solids.every(o => Math.hypot(o.x - x, o.z - z) > o.t.body + r + .1) && Math.hypot(x, z) < C.R - r;
export const startSpot = rd => { const C = cityOf(rd); let x = 0, z = 4; for (let i = 0; i < 50; i++) { const a = Math.random() * 6.2832, d = 3.5 + Math.random() * 4; x = Math.sin(a) * d; z = Math.cos(a) * d; if (open(C, x, z)) break; } return [x, z]; }, giftSpot = startSpot, sideAt = () => -1;
export const farSpot = (rd, who = [], r = 1.4) => { const C = cityOf(rd); let best = [0, 5], bs = -1; for (let i = 0; i < 26; i++) { const a = Math.random() * 6.2832, d = Math.sqrt(Math.random()) * (C.R - 3), x = Math.sin(a) * d, z = Math.cos(a) * d; if (!open(C, x, z, r)) continue; const s = Math.min(9, ...who.map(o => Math.hypot(o.x - x, o.z - z) - (o.k || 1))); if (s > bs) { bs = s; best = [x, z]; } } return best; };

// ---- 움직이기.  b.k 크기(배), b.fly 배 속에 있다가 튕겨 날아가는 중 { at, to: [x, z], by }, b.honk 차에 부딪혀 쉬는 시간
export function pre(b, inp, rd, now, dt) {
  const run = rd.phase === 'run', k = run ? b.k || 1 : 1; b.honk = Math.max(0, (b.honk || 0) - dt);
  if (b.fly) {
    const f = b.fly, u = (now - f.at) / FLY; b.vx = b.vy = b.vz = 0; b.dashT = 0; b.ground = false; if (u < 0) return null;
    if (!f.from) f.from = [b.x, Math.max(1, b.y), b.z]; if (u >= 1) { b.x = f.to[0]; b.z = f.to[1]; b.y = 0; b.ground = true; b.fly = null; b.ev.push('boing'); return null; }
    const [x, y, z] = f.from; b.x = x + (f.to[0] - x) * u; b.z = z + (f.to[1] - z) * u; b.y = y * (1 - u) + Math.sin(u * Math.PI) * 9; b.r += dt * 9; return null;
  }
  if (!run) return { ...inp, sp: 1 };
  const v = k ** .2 * (gim(rd) === 'turbo' ? 1.32 : 1); if (inp.dash && b.dashCd <= 0) { const l = Math.hypot(inp.x, inp.z); if (l > .12) b.r = Math.atan2(inp.x, inp.z); b.dashT = .26; b.dashCd = 1.7; b.vx = Math.sin(b.r) * 16 * v; b.vz = Math.cos(b.r) * 16 * v; b.ev.push('dash'); }
  return { ...inp, jump: false, dash: false, sp: 1.1 * v, grip: 9 };
}
export function post(b, rd, now) {
  const C = cityOf(rd), run = rd.phase === 'run', k = run ? b.k || 1 : 1, r = BODY * k * .9, was = b.ground;
  for (const o of C.solids) { const m = o.t.body + r, dx = b.x - o.x, dz = b.z - o.z; if (Math.abs(dx) > m || Math.abs(dz) > m || (run && (k >= o.t.need || !up(rd, o, now)))) continue; const d = Math.hypot(dx, dz) || .001; if (d < m) push(b, dx / d, dz / d, m - d); }
  if (run) for (const o of C.cars) { carAt(C, o, now); if (k >= o.t.need || b.honk > 0) continue; const m = o.t.body + r, dx = b.x - o.x, dz = b.z - o.z, d = Math.hypot(dx, dz) || .001; if (d < m && up(rd, o, now)) { b.honk = .9; b.x += dx / d * (m - d); b.z += dz / d * (m - d); b.vx = dx / d * 9 + Math.sin(o.r) * 5; b.vz = dz / d * 9 + Math.cos(o.r) * 5; b.vy = 5.5; b.y = Math.max(b.y, .03); b.ground = false; b.dashT = 0; b.ev.push('honk'); } }
  const d = Math.hypot(b.x, b.z), M = C.R - r - .15; if (d > M) push(b, -b.x / d, -b.z / d, d - M);
  if (b.y <= 0 && b.vy <= 0) { if (!was && b.vy < -2.5) b.ev.push('land'); b.y = 0; b.vy = 0; b.ground = true; } else if (b.y > .02) b.ground = false;
}
function push(b, nx, nz, d) { b.x += nx * d; b.z += nz * d; const v = b.vx * nx + b.vz * nz; if (v < 0) { b.vx -= nx * v; b.vz -= nz * v; } }
export function respawnGulp(b, rd) { const [x, z] = startSpot(rd); Object.assign(b, { x, z, y: 5, vx: 0, vy: 0, vz: 0, swim: false, ground: false, frozen: 0, dashT: 0, fly: null }); b.ev.push('respawn'); }

// ---- 로봇 친구가 노는 법. rd.who = 모두, rd.me = 나
const wall = (C, rd, k, x, z, now) => { const r = BODY * k * .85; if (Math.hypot(x, z) > C.R - r) return true; for (const o of C.solids) if (o.t.need > k && Math.hypot(o.x - x, o.z - z) < o.t.body + r && up(rd, o, now)) return true; return false; };
export function plan(ai, rd) { ai.goal = -1; [ai.tx, ai.tz] = startSpot(rd); }
export function drive(b, ai, rd, now, inp) {
  inp.jump = inp.dash = false; const C = cityOf(rd), run = rd.phase === 'run', k = run ? b.k || 1 : 1; if (rd.phase === 'rest' || rd.phase === 'reveal') { inp.x = inp.z = 0; if (rd.phase === 'reveal' && Math.random() < .02) inp.jump = true; return; }
  let tx = ai.tx ?? 0, tz = ai.tz ?? 4, v = .62;
  if (!run) { if (Math.hypot(tx - b.x, tz - b.z) < .8 || Math.random() < .004) [ai.tx, ai.tz] = startSpot(rd); if (Math.random() < .004) inp.jump = true; }
  else {
    if (b.fly || now < rd.runAt + READY * (1 - ai.skill * .5)) { inp.x = inp.z = 0; return; } v = .7 + ai.skill * .32; let foe = null, fd = 99;
    for (const o of rd.who || []) { if (o === rd.me || o.gone || now < (o.inn || 0)) continue; const d = Math.hypot(o.x - b.x, o.z - b.z) - BODY * ((o.k || 1) + k); if ((o.k || 1) > k * RATIO && d < 3.4 && d < fd && !(now < (rd.me?.safe || 0))) { fd = d; foe = o; } }
    if (foe && ai.skill > .55) { const d = Math.hypot(b.x - foe.x, b.z - foe.z) || 1, w = Math.hypot(b.x, b.z) > C.R - 3 - k ? 1 : 0; tx = b.x + (b.x - foe.x) / d * 4 - w * b.x * .4; tz = b.z + (b.z - foe.z) / d * 4 - w * b.z * .4; v = 1; if (fd < 1.2 && Math.random() < .06) inp.dash = true; }
    else {
      const g = C.items[ai.goal]; if (now > (ai.look || 0) || !g || !up(rd, g, now) || g.t.need > k) { ai.look = now + 700 + Math.random() * 900; let bs = 0; ai.goal = -1; ai.hunt = 0; for (const o of C.items) { if (o.t.need > k || !up(rd, o, now)) continue; const d = Math.hypot(o.x - b.x, o.z - b.z), s = o.t.w ** .8 / (d + 1.2) * (.6 + Math.random() * .8); if (s > bs) { bs = s; ai.goal = o.i; } } if (Math.random() < .3) for (const o of rd.who || []) if (o !== rd.me && !o.gone && now > (o.safe || 0) && (o.k || 1) * RATIO < k && Math.hypot(o.x - b.x, o.z - b.z) < 5 + k) { ai.hunt = o.id; break; } }
      const h = ai.hunt && rd.who?.find(o => o.id === ai.hunt), t = h || C.items[ai.goal]; if (t) { tx = t.x; tz = t.z; if (h && Math.hypot(tx - b.x, tz - b.z) < k + 2.4 && Math.random() < .1) inp.dash = true; }
    }
  }
  const dx = tx - b.x, dz = tz - b.z, D = Math.hypot(dx, dz); if (D < .3) { inp.x = inp.z = 0; return; } const a = Math.atan2(dx, dz), side = ai.lean ||= Math.random() < .5 ? 1 : -1, s = .7 + k * .45; let go = a;
  for (const o of [0, .5, -.5, 1, -1, 1.6, -1.6, 2.3, -2.3]) { const t = a + o * side; if (!wall(C, rd, k, b.x + Math.sin(t) * s, b.z + Math.cos(t) * s, now)) { go = t; if (Math.abs(o) > .9) ai.lean = Math.sign(o * side); break; } } inp.x = Math.sin(go) * v; inp.z = Math.cos(go) * v;
}

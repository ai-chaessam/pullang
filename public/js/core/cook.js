// 말랑 분식집 대소동의 규칙: 밤에만 여는 도깨비 시장의 분식집. 네댓 마리가 한 부엌을 맡아 재료를 나르고, 끓이고, 말고, 튀겨서 손님에게 낸다.
// 자리는 부엌마다 가운데가 (0, 0) 인 좌표로 적고 centerOf 로 옮긴다. 손님은 위쪽(-z), 재료는 아래쪽(+z). 서버와 브라우저가 함께 쓴다.
import { rngFrom } from './layout.js';
export const RUN = 56000, OPEN = 1100, BODY = .65, HX = 5.45, NZ = -4.6, SZ = 4.35, PAN = 1.65, PX = 16, PZ = 20.5, MAXK = 10;
export const COOK_GIMMICKS = {
  none: { name: '가게 문 열기', tip: '재료를 날라 끓이고, 도깨비 손님에게 내요' }, rush: { name: '손님이 밀려와요', tip: '손님이 쉴 새 없이 와요. 한 그릇에 1냥씩 더 받아요' }, hot: { name: '불이 활활', tip: '두 배 빨리 익지만, 그만큼 빨리 끓어 넘쳐요' },
  oil: { name: '바닥이 미끌미끌', tip: '기름이 튀었어요. 노란 자국을 밟으면 미끄러져요' }, trick: { name: '도깨비의 장난', tip: '도깨비가 재료 상자를 마구 바꿔 놓아요. 잘 보고 집으세요' } };
export const gim = rd => rd.gimmick || 'none';
// 손에 든 것: 1~5 재료, 6~8 음식
export const FOOD = ['', '떡', '파', '김', '밥', '새우', '떡볶이', '김밥', '튀김'], PRICE = { 6: 3, 7: 3, 8: 2 }, GUESTS = ['도깨비', '달토끼', '여우', '임금 도깨비'];
export const NAMES = ['달님네', '별님네', '해님네', '구름네', '바람네', '은하네', '솔잎네', '파도네', '번개네', '무지개네'];
export const COOKT = { pan: 5000, fry: 3400 }, HOLD = { pan: 9500, fry: 8500 }, ROLL = 2.4, PLATES = { pan: 3, mat: 2, fry: 2 }, PATIENCE = 21000, KING = 27000, HAND = 200, SWAP = 750, SPILL = 7000;
const heat = rd => gim(rd) === 'hot' ? .5 : 1; export const cookT = (rd, k) => COOKT[k] * heat(rd), holdT = (rd, k) => HOLD[k] * (gim(rd) === 'hot' ? .62 : 1);

// ---- 부엌 자리.  K = 부엌 수, 한 부엌에 PER 마리
export const perOf = n => n > MAXK * 4 ? 5 : 4, kitsFor = n => Math.max(2, Math.min(MAXK, Math.ceil(n / perOf(n)))), fillTo = n => Math.min(45, kitsFor(n) * perOf(n));
export const colsOf = K => K <= 3 ? K : Math.ceil(K / 2), rowsOf = K => K <= 3 ? 1 : 2, KOF = rd => rd.K || 6;
export function centerOf(K, k) { const c = colsOf(K), r = rowsOf(K), row = Math.floor(k / c), n = row < r - 1 ? c : K - c * (r - 1); return [(k % c - (n - 1) / 2) * PX, r > 1 ? (row ? .5 : -.5) * PZ : 0]; }
export function kitAt(K, x, z) { let b = 0, bd = 1e9; for (let k = 0; k < K; k++) { const [cx, cz] = centerOf(K, k), d = Math.hypot(cx - x, cz - z); if (d < bd) { bd = d; b = k; } } return b; }
export const kitOf = (b, rd) => rd.K && b.kit !== undefined && b.kit < rd.K ? b.kit : kitAt(KOF(rd), b.x, b.z);
// 할 일이 있는 자리: 0 떡볶이 판, 1 김밥 말이, 2 튀김솥, 3~7 재료 상자, 8~10 손님
export const BOXX = [-4.8, -2.4, 0, 2.4, 4.8], SEATX = [-4, 0, 4], ST = { pan: 0, mat: 1, fry: 2, box: 3, seat: 8 }, SIDE = { x: 6.75, z: -.4, hx: .75, hz: 1.75 };
export const PLACE = [[0, 0], [-SIDE.x, SIDE.z], [SIDE.x, SIDE.z], ...BOXX.map(x => [x, 5.45]), ...SEATX.map(x => [x, -5.7])];
export const DIRS = [null, [-1, 0], [1, 0], ...BOXX.map(() => [0, 1]), ...SEATX.map(() => [0, -1])];
export const boxes = rd => rd.box || [1, 2, 3, 4, 5];
export const kitchen = () => ({ c: 0, n: 0, pan: { s: 0, a: 0, b: 0, n: 0, at: 0 }, mat: { s: 0, a: 0, b: 0, n: 0, w: 0, r: 0, at: 0 }, fry: { s: 0, n: 0, at: 0 }, q: [0, 0, 0], sp: [] });

// 그 자리에서 이 손으로 할 수 있는 일
export function can(kit, s, h, rd, now) {
  if (s === 0) { const p = kit.pan; return p.s === 0 ? (h === 1 && p.a < 2) || (h === 2 && p.b < 1) ? 'put' : '' : p.s === 2 && !h ? 'dish' : ''; }
  if (s === 1) { const p = kit.mat; return p.s === 0 ? (h === 3 && !p.a) || (h === 4 && !p.b) ? 'put' : '' : p.s === 1 ? !h ? 'roll' : '' : !h ? 'dish' : ''; }
  if (s === 2) { const p = kit.fry; return p.s === 0 ? h === 5 ? 'put' : '' : p.s === 2 && !h ? 'dish' : ''; }
  if (s < 8) { const i = boxes(rd)[s - 3]; return !h ? 'take' : h < 6 && h !== i ? 'swap' : ''; }
  const q = kit.q[s - 8]; return q && h > 5 && q.l.includes(h) && now > q.at + 350 ? 'serve' : '';
}
// 몸이 닿아 있고, 그쪽으로 다가가고 있는(또는 가만히 있는) 자리. x, z 는 부엌 좌표
export function touching(x, z, ix, iz) {
  let b = -1, bd = 9; const il = Math.hypot(ix, iz), ok = (nx, nz) => il < .15 || (ix * nx + iz * nz) / il > .38, try1 = (s, d, nx, nz) => { if (d < bd && ok(nx, nz)) { bd = d; b = s; } };
  const d = Math.hypot(x, z); if (d < PAN + BODY + .55) try1(0, d - PAN - BODY, -x / d, -z / d);
  if (Math.abs(z - SIDE.z) < SIDE.hz + .7) { const e = HX - Math.abs(x); if (e < .55) try1(x < 0 ? 1 : 2, e, Math.sign(x), 0); }
  if (z > SZ - .55) BOXX.forEach((q, i) => { const e = Math.abs(q - x); if (e < 1.05) try1(3 + i, e * .3, 0, 1); }); if (z < NZ + .55) SEATX.forEach((q, i) => { const e = Math.abs(q - x); if (e < 1.7) try1(8 + i, e * .3, 0, -1); }); return b;
}
// 지금 부엌에 도움이 되는 자리를 급한 것부터. mates 는 함께 일하는 친구들이 손에 든 것
export function todo(kit, h, rd, now, mates = []) {
  const o = [], w = { 6: 0, 7: 0, 8: 0 }, had = i => mates.filter(v => v === i).length, B = boxes(rd); for (const q of kit.q) if (q) for (const d of q.l) w[d] += 1 + Math.max(0, 1 - (q.till - now) / 9000);
  if (h > 5) { kit.q.forEach((q, i) => { if (q && q.l.includes(h)) o.push([8 + i, 9 - (q.till - now) / 4000 + (q.v ? .5 : 0)]); }); return o.sort((a, b) => b[1] - a[1]); }
  const need = {}; if (!kit.pan.s) { need[1] = 2 - kit.pan.a; need[2] = 1 - kit.pan.b; } if (!kit.mat.s) { need[3] = 1 - kit.mat.a; need[4] = 1 - kit.mat.b; } if (!kit.fry.s) need[5] = 1; const dishOf = i => i < 3 ? 6 : i < 5 ? 7 : 8;
  if (h) { if (need[h] > 0) return [[h < 3 ? 0 : h < 5 ? 1 : 2, 9]]; for (const i in need) if (need[i] - had(+i) > 0) o.push([3 + B.indexOf(+i), 2 + w[dishOf(+i)]]); return o.sort((a, b) => b[1] - a[1]); }
  [['pan', 6], ['mat', 7], ['fry', 8]].forEach(([k, d], s) => { const t = kit[k]; if (t.s === 2) { const late = s === 1 ? 0 : Math.max(0, 1 - (t.at - now) / 5000) * 3, n = w[d] - had(d); if (n > 0 || late > 1) o.push([s, 3 + Math.max(0, n) * 1.5 + late]); } }); if (kit.mat.s === 1) o.push([1, 2.6 + w[7]]);
  for (const i in need) { const n = need[i] - had(+i); if (n > 0) o.push([3 + B.indexOf(+i), 1 + w[dishOf(+i)] * 1.1 + (+i < 3 && kit.pan.a + kit.pan.b ? .8 : 0) + (+i > 2 && +i < 5 && kit.mat.a + kit.mat.b ? 1 : 0)]); } return o.sort((a, b) => b[1] - a[1]);
}
export const points = (coin, rank, did, K) => Math.min(60, Math.round(coin * .62)) + (K > 1 ? rank === 1 ? 30 : rank === 2 ? 15 : 0 : 0) + Math.min(20, did);

// ---- 미끄러운 자리: 넘친 국물(sp)과 기름
let oilKey = '', oilL = []; export function oils(rd) { if (gim(rd) !== 'oil' || rd.phase !== 'run') return []; const key = rd.seed + ''; if (key !== oilKey) { const r = rngFrom((rd.seed | 0) + 77); oilKey = key; oilL = []; for (let i = 0; i < 60 && oilL.length < 5; i++) { const x = (r() - .5) * 10.4, z = -3.9 + r() * 7.6, d = Math.hypot(x, z); if (d < 2.9 || oilL.some(o => Math.hypot(o[0] - x, o[1] - z) < 2.6)) continue; oilL.push([+x.toFixed(2), +z.toFixed(2), +(.85 + r() * .4).toFixed(2)]); } } return oilL; }
export const slick = (rd, k, x, z, now) => oils(rd).some(o => Math.hypot(o[0] - x, o[1] - z) < o[2]) || !!rd.kits?.[k]?.sp?.some(o => now < o[3] && Math.hypot(o[0] - x, o[1] - z) < o[2]);

// ---- 자리 잡기
const free = (x, z) => Math.hypot(x, z) > PAN + BODY + .1;
export function spotIn(rd, k, rnd = Math.random) { const [cx, cz] = centerOf(KOF(rd), k); let x = 0, z = 3.4; for (let i = 0; i < 30; i++) { x = (rnd() - .5) * 10.5; z = NZ + .4 + rnd() * (SZ - NZ - .8); if (free(x, z)) break; } return [cx + x, cz + z]; }
export const startSpot = rd => spotIn(rd, Math.floor(Math.random() * KOF(rd))), giftSpot = startSpot, sideAt = () => -1;
export const seatSpot = (rd, k, i) => { const [cx, cz] = centerOf(KOF(rd), k), a = [[-3.4, 2.9], [3.4, 2.9], [-3.4, -3.0], [3.4, -3.0], [0, 3.5]][i % 5]; return [cx + a[0], cz + a[1]]; };

// ---- 움직이기.  b.kit 부엌 번호, b.good 맞힌 말랑이(황금 모자), b.hand 손에 든 것
export function pre(b, inp, rd, now) { const run = rd.phase === 'run', k = kitOf(b, rd), [cx, cz] = centerOf(KOF(rd), k), oil = run && b.ground && slick(rd, k, b.x - cx, b.z - cz, now); if (oil && !b.oil && Math.hypot(b.vx, b.vz) > 4) b.ev.push('slip'); b.oil = oil; return { ...inp, sp: run ? (b.good ? 1.16 : 1) : 1, ...(oil && { grip: 1.3 }) }; }
export function post(b, rd) {
  const [cx, cz] = centerOf(KOF(rd), kitOf(b, rd)), was = b.ground; let x = b.x - cx, z = b.z - cz; const hit = (nx, nz) => { const v = b.vx * nx + b.vz * nz; if (v < 0) { b.vx -= nx * v; b.vz -= nz * v; } };
  const d = Math.hypot(x, z) || .001, m = PAN + BODY; if (d < m) { x *= m / d; z *= m / d; hit(x / m, z / m); }
  if (x < -HX) { x = -HX; hit(1, 0); } if (x > HX) { x = HX; hit(-1, 0); } if (z < NZ) { z = NZ; hit(0, 1); } if (z > SZ) { z = SZ; hit(0, -1); } b.x = cx + x; b.z = cz + z;
  if (b.y <= 0 && b.vy <= 0) { if (!was && b.vy < -2.5) b.ev.push('land'); b.y = 0; b.vy = 0; b.ground = true; } else if (b.y > .02) b.ground = false;
}
export function respawnCook(b, rd) { const [x, z] = spotIn(rd, kitOf(b, rd)); Object.assign(b, { x, z, y: 5, vx: 0, vy: 0, vz: 0, swim: false, ground: false, frozen: 0, dashT: 0 }); b.ev.push('respawn'); }

// ---- 로봇 친구가 노는 법. rd.who = 모두, rd.me = 나
export function plan(ai, rd) { ai.goal = -1; ai.stroll = [(Math.random() - .5) * 10, NZ + Math.random() * (SZ - NZ)]; }
// 자리 앞에 서는 곳
export const standAt = (s, x, z) => { if (s === 0) { const d = Math.hypot(x, z) || 1; return [x / d * (PAN + .3), z / d * (PAN + .3)]; } const [a, b] = PLACE[s], n = DIRS[s]; return n[0] ? [a, Math.max(b - 1, Math.min(b + 1, z))] : [a, b]; };
export function drive(b, ai, rd, now, inp) {
  inp.jump = inp.dash = false; inp.x = inp.z = 0; if (rd.phase === 'rest' || rd.phase === 'reveal') { if (Math.random() < .02) inp.jump = true; return; }
  const run = rd.phase === 'run', k = kitOf(b, rd), [cx, cz] = centerOf(KOF(rd), k), x = b.x - cx, z = b.z - cz, kit = rd.kits?.[k]; let tx, tz, v = .55;
  if (!run || !kit) { if (!ai.stroll) plan(ai, rd); [tx, tz] = ai.stroll; if (Math.hypot(tx - x, tz - z) < .8 || Math.random() < .004) plan(ai, rd); if (Math.random() < .003) inp.jump = true; }
  else {
    if (now < rd.runAt + OPEN) return; v = .5 + ai.skill * .3; const h = b.hand || 0, say = h + ',' + kit.pan.s + kit.mat.s + kit.fry.s;
    if (say !== ai.say) { ai.say = say; ai.look = now + 250 + (1.1 - ai.skill) * 2600 * Math.random(); ai.goal = -1; }
    if (now > (ai.look || 0)) { ai.look = now + 900 + Math.random() * 700; const pals = (rd.who || []).filter(o => o !== rd.me && o.kit === k && !o.gone), l = todo(kit, h, rd, now, pals.map(o => o.hand)); let bs = -99; ai.goal = -1; for (const [s, w] of l) { const [a, c] = PLACE[s], busy = pals.filter(o => o.ai?.goal === s).length, q = w * 1.2 - Math.hypot(a - x, c - z) * .22 - busy * (s === 1 && kit.mat.s === 1 ? .8 : 3) + Math.random() * 1.2; if (q > bs) { bs = q; ai.goal = s; } } }
    if (ai.goal < 0) { [tx, tz] = h > 5 ? [x > 0 ? 2.2 : -2.2, -3.6] : [x > 0 ? 3.4 : -3.4, 2.6]; v *= .7; } else [tx, tz] = standAt(ai.goal, x, z);
  }
  let dx = tx - x, dz = tz - z; const D = Math.hypot(dx, dz); if (D < .3) return; dx /= D; dz /= D;
  // 가운데 떡볶이 판을 돌아간다
  if (ai.goal !== 0 || !run) { const t = -(x * dx + z * dz), m = PAN + BODY + .25; if (t > 0 && t < D) { const nx = x + dx * t, nz = z + dz * t, off = Math.hypot(nx, nz); if (off < m) { const r = Math.hypot(x, z) || 1, s = Math.sign(x * dz - z * dx) || (ai.turn ||= Math.random() < .5 ? 1 : -1); const ox = x / r, oz = z / r, pull = Math.max(0, m - r) * .8; dx = -oz * s + ox * pull; dz = ox * s + oz * pull; const q = Math.hypot(dx, dz) || 1; dx /= q; dz /= q; } } }
  inp.x = dx * v; inp.z = dz * v;
}

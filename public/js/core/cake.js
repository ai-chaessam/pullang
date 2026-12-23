// 마지막 한 마리: 3단 젤리 케이크. 밟은 조각은 녹아 사라지고, 아래 단으로 떨어지며 끝까지 버틴다. 서버와 화면이 똑같은 계산을 쓴다.
// rd.melt = { 조각 번호: 사라지는 시각 }, rd.fix = { 조각 번호: 새로 깔린 조각이 사라지는 시각 }, rd.endAt = 버티기가 끝난 시각
import { HEX, SEA_Y, tileAt, rngFrom } from './layout.js';
export const Y = [5.6, 1.6, -2.4], POLE = .85, RUN = 15000, READY = 900;          // 단마다 윗면 높이, 기둥 반지름, 버티는 시간, 녹기 전 준비 시간
const DX = 1.5 * HEX, DZ = Math.sqrt(3) * HEX, SIZES = [[3.9, 4.7, 5.5], [5.4, 6.4, 7.4], [7.1, 8.5, 9.9]];      // 단마다 반지름: 적은 수, 보통, 많은 수
function make(Rs) {
  const tiles = [], tiers = Rs.map((R, k) => {
    const index = new Map(), from = tiles.length;
    for (let q = -9; q <= 9; q++) for (let r = -9; r <= 9; r++) {
      const x = q * DX, z = (r + (q & 1 ? .5 : 0)) * DZ, d = Math.hypot(x, z); if (d > R || d < .5) continue;
      const h = Math.abs(Math.sin(q * 127.1 + r * 311.7 + k * 74.7) * 43758.5453) % 1; index.set(q * 100 + r, tiles.length); tiles.push({ x, z, d, h, k, R });
    }
    return { R, index, from, to: tiles.length };
  });
  return { tiles, tiers };
}
export const CAKES = SIZES.map(make), cakeOf = rd => CAKES[rd?.size ?? 2] || CAKES[2];
export const sizeFor = n => n <= 4 ? 0 : n <= 11 ? 1 : 2;
export const pieceAt = (rd, k, x, z) => tileAt(cakeOf(rd).tiers[k], x, z);
// 몸이 있는 단: 0 맨 위 ~ 2 맨 아래, 3 이면 볼풀로 떨어지는 중
export const tierOf = y => y > Y[0] - .75 ? 0 : y > Y[1] - .75 ? 1 : y > Y[2] - .75 ? 2 : 3;

export const CAKE_GIMMICKS = {
  none:  { name: '몸풀기',            tip: '밟은 자리는 녹아요. 계속 움직여요!' },
  bar:   { name: '빙글빙글 과자 막대', tip: '막대가 오면 폴짝 뛰어넘어요!' },
  hole:  { name: '구멍 난 케이크',    tip: '처음부터 군데군데 비어 있어요. 발밑을 봐요!' },
  berry: { name: '하늘에서 딸기 쿵',   tip: '동그란 그림자를 피해요. 딸기가 바닥을 뚫어요!' },
  eat:   { name: '야금야금 케이크',    tip: '가장자리부터 사라져요. 가운데로 모여요!' },
  ice:   { name: '미끌미끌 시럽',     tip: '바닥이 미끄러워요. 미리미리 움직여요!' },
};
const gim = rd => rd && Object.hasOwn(CAKE_GIMMICKS, rd.gimmick) ? rd.gimmick : 'none';

// 딸기: i 번째가 떨어지는 자리와 시각 (시각은 뛰기 시작한 때부터 잰 밀리초)
export const DROPS = 13, BERRY_FALL = 1400, BERRY_R = 1.75;
export function berry(rd, i) { const r = rngFrom((rd.seed || 0) * 31 + i * 977), a = r() * 6.283, d = 1.6 + Math.sqrt(r()) * (cakeOf(rd).tiers[1].R - 2.2); return { x: Math.cos(a) * d, z: Math.sin(a) * d, land: 2400 + i * 900 }; }
// 장애물 때문에 사라지는 시각. 방마다 따로 셈해 두고 다시 쓴다
const memo = new Map();
function planned(rd) {
  const g = gim(rd); if (g !== 'hole' && g !== 'berry' && g !== 'eat') return null;
  const key = `${g}:${rd.seed}:${rd.size}`; let l = memo.get(key); if (l) return l;
  const { tiles } = cakeOf(rd), r = rngFrom(rd.seed || 0);
  l = tiles.map(t => g === 'hole' ? (r() < .2 ? 200 + t.h * 500 : Infinity) : g === 'eat' ? 1800 + (1 - t.d / t.R) * 17000 + t.h * 900 : Infinity);
  if (g === 'berry') for (let i = 0; i < DROPS; i++) { const p = berry(rd, i); tiles.forEach((t, j) => { if (Math.hypot(t.x - p.x, t.z - p.z) < BERRY_R) l[j] = Math.min(l[j], p.land + t.k * 190); }); }
  if (memo.size > 30) memo.delete(memo.keys().next().value); memo.set(key, l); return l;
}
const live = rd => rd && (rd.phase === 'run' || rd.phase === 'rest');
export function goneAt(i, rd) {
  if (!live(rd)) return Infinity; const g = rd.fix?.[i] || Math.min(rd.melt?.[i] ?? Infinity, rd.runAt + (planned(rd)?.[i] ?? Infinity));
  return rd.phase === 'rest' && g > rd.endAt ? Infinity : g;        // 끝난 뒤에는 더 녹지 않는다
}
export const whole = (i, rd, now) => i >= 0 && now < goneAt(i, rd);
// 밟은 뒤 녹을 때까지 걸리는 시간. 문제를 맞힌 말랑이의 발밑은 더 천천히 녹는다
export const delay = (good, t) => good ? (t < 6000 ? 1150 : 900) : 560;

export const barTurn = (rd, now, k) => { const t = Math.max(0, now - rd.runAt - 900) / 1000; return (k % 2 ? -1 : 1) * (t * (1.25 + (rd.seed || 0) % 5 * .06) + t * t * .02) + k * 1.1; };
export const barOn = (rd, now) => gim(rd) === 'bar' && rd.phase === 'run' && now > rd.runAt + 900;

export const startSpot = rd => { const R = cakeOf(rd).tiers[0].R, a = Math.random() * 6.283, d = 1.9 + Math.sqrt(Math.random()) * (R - 2.9); return [Math.cos(a) * d, Math.sin(a) * d]; };
export const giftSpot = startSpot, sideAt = () => -1, TOP = Y[0];

// ---- 몸 움직이기. physics.js 의 step 이 부른다.  b.good: 문제를 맞혔다, b.cush: 새 젤리를 깔 수 있다, b.steps: 방금 밟은 조각
export function pre(b, inp, rd) {
  if (!live(rd) && b.y < Y[0] - 1.6) { respawnCake(b, rd); return null; }              // 새 문제가 나오면 모두 맨 위로
  return gim(rd) === 'ice' && rd.phase === 'run' ? { ...inp, grip: 2.3 } : inp;
}
export function post(b, rd, now) {
  const C = cakeOf(rd), run = rd.phase === 'run', d0 = Math.hypot(b.x, b.z) || .001, wide = C.tiers[0].R;
  if (!live(rd) && b.y > Y[0] - 1 && d0 > wide - 1) { if (d0 > wide) { b.x *= wide / d0; b.z *= wide / d0; } for (let i = 0; i < 20 && pieceAt(rd, 0, b.x, b.z) < 0; i++) { b.x *= .985; b.z *= .985; } }       // 버티기 전에는 떨어지지 않는다
  if (b.y > Y[2] - 1.5 && d0 < POLE + .5) { const s = (POLE + .5) / d0; b.x *= s; b.z *= s; }
  if (barOn(rd, now) && b.barCd <= 0) {
    const k = tierOf(b.y), h = b.y - Y[k], d = Math.hypot(b.x, b.z); if (k < 3 && h < .75 && h > -.5 && d < C.tiers[k].R + .3) {
      const a = barTurn(rd, now, k), c = Math.cos(a), s = Math.sin(a); if (Math.abs(-b.x * s + b.z * c) < .62) { const w = (k % 2 ? -1 : 1) * Math.sign(b.x * c + b.z * s || 1), p = 5.5 + d * .35; b.vx = -s * w * p; b.vz = c * w * p; b.vy = 6; b.ground = false; b.barCd = .7; b.ev.push('bonk'); }
    }
  }
  if (rd.phase === 'rest' && b.y < Y[2]) { const R = C.tiers[2].R - 1; b.y = Y[2]; b.vy = Math.min(0, b.vy); if (d0 > R) { b.x *= R / d0; b.z *= R / d0; } }      // 다 버텼으면 이제 빠지지 않는다
  let on = false;
  for (let k = 0; k < 3; k++) {
    if (b.vy > 0 || b.y > Y[k] || b.y < Y[k] - .7) continue; const i = pieceAt(rd, k, b.x, b.z); if (!whole(i, rd, now)) continue;
    if (!b.ground) b.ev.push('land'); b.y = Y[k]; b.vy = 0; b.ground = on = true; b.tier = k;
    if (run && now > rd.runAt + READY && rd.melt && !rd.melt[i] && !rd.fix?.[i]) { const at = Math.round(now + delay(b.good, now - rd.runAt)); rd.melt[i] = at; (b.steps ??= []).push(i, at); }
    break;
  }
  if (on) return; b.ground = false;
  // 문제를 맞혔으면 한 번, 떨어지려는 순간 발밑에 새 젤리가 깔린다
  const k = b.tier; if (run && b.cush && k >= 0 && b.vy < 0 && b.y < Y[k] - .8 && b.y > Y[k] - 2 && Math.hypot(b.x, b.z) < C.tiers[k].R + .6) {
    const l = []; for (let i = C.tiers[k].from; i < C.tiers[k].to; i++) if (Math.hypot(C.tiles[i].x - b.x, C.tiles[i].z - b.z) < 1.9) l.push(i);
    if (l.length) { const at = Math.round(now + 2400); b.cush = 0; b.patch = { l, at }; for (const i of l) (rd.fix ??= {})[i] = at; b.y = Y[k]; b.vy = 8.5; b.ev.push('cush'); }
  }
}
// 끝까지 버틴 말랑이가 축하받을 자리: 발밑에 있는 단의 조각들
export function podium(rd, x, y, z) { const C = cakeOf(rd), k = Math.max(0, Y.findIndex(h => h <= y + .3)), low = y < Y[2] - .3 ? 2 : k, R = C.tiers[low].R - 1, d = Math.hypot(x, z), s = d > R ? R / d : 1, l = []; for (let i = C.tiers[low].from; i < C.tiers[low].to; i++) if (Math.hypot(C.tiles[i].x - x * s, C.tiles[i].z - z * s) < 1.9) l.push(i); return l.slice(0, 8); }
export function respawnCake(b, rd) {
  const [x, z] = startSpot(rd); Object.assign(b, { x, z, y: Y[0] + 8, vx: 0, vy: 0, vz: 0, swim: false, ground: false, frozen: 0, dashT: 0, tier: 0 }); b.ev.push('respawn');
}

// ---- 로봇 친구가 버티는 법
export function plan(ai, rd) { [ai.tx, ai.tz] = startSpot(rd); }
export function drive(b, ai, rd, now, inp) {
  const go = (x, z, v = .92) => { const dx = x - b.x, dz = z - b.z, d = Math.hypot(dx, dz); if (d < .35) inp.x = inp.z = 0; else { inp.x = dx / d * v; inp.z = dz / d * v; } return d; };
  if (rd.phase !== 'run') { if (rd.phase === 'rest' || rd.phase === 'reveal') inp.x = inp.z = 0; else go(ai.tx ?? b.x, ai.tz ?? b.z, .7); return; }
  const C = cakeOf(rd), k = Math.min(2, tierOf(b.y)), T = C.tiers[k], here = pieceAt(rd, k, b.x, b.z), left = i => goneAt(i, rd) - now;
  if (now > (ai.look || 0) && b.ground) {                 // 가까운 조각 가운데 오래 남을 곳을 고른다
    ai.look = now + 160 + Math.random() * 420 * (1.3 - ai.skill); let best = -1e9;
    for (let i = T.from; i < T.to; i++) { const t = C.tiles[i], d = Math.hypot(t.x - b.x, t.z - b.z); if (d > 5.2 || i === here) continue; const l = left(i); if (l < 300 + d * 130) continue;
      let near = 0; for (let a = 0; a < 6; a++) { const n = pieceAt(rd, k, t.x + Math.cos(a * 1.047 + .52) * DZ, t.z + Math.sin(a * 1.047 + .52) * DZ); if (n >= 0 && left(n) > 1500) near++; }
      const v = (l > 5000 ? 3 : 0) + near * .55 * ai.skill - Math.abs(d - 1.6) * .8 + Math.random() * (2.4 - ai.skill * 1.6); if (v > best) { best = v; ai.tx = t.x; ai.tz = t.z; } }
  }
  const d = go(ai.tx ?? b.x, ai.tz ?? b.z); if (!b.ground) return;
  const n = pieceAt(rd, k, b.x + inp.x * 1.1, b.z + inp.z * 1.1); if (d > 1.2 && (n < 0 || left(n) < 120) && Math.random() < ai.skill) inp.jump = true;
  if (barOn(rd, now)) { const a = barTurn(rd, now + 180, k); if (Math.abs(-b.x * Math.sin(a) + b.z * Math.cos(a)) < 1.2 && Math.random() < ai.skill * .6) inp.jump = true; }
}

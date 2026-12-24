// 마지막 한 마리: 3단 젤리 케이크. 밟은 조각은 녹아 사라지고, 아래 단으로 떨어지며 끝까지 버틴다. 서버와 화면이 똑같은 계산을 쓴다.
// 피구처럼 논다: 볼풀에 떨어지면 딸기를 주워 던지고, 케이크 위의 친구를 맞히면 다시 올라간다. 진행은 dodge.js
// 녹은 조각은 GROW 뒤에 다시 자란다. LAST 부터는 더 자라지 않아서 케이크가 점점 없어진다
// rd.melt = { 조각 번호: 사라지는 시각 }, rd.fix = { 조각 번호: 새로 깔린 조각이 사라지는 시각 }, rd.endAt = 버티기가 끝난 시각
import { HEX, SEA_Y, tileAt, rngFrom } from './layout.js';
export const FLY = 1000, PICK = 1100, SOLO = 5000, LEAP = 800, TWO = 2;      // 딸기가 나는 시간, 다시 던지기까지 가장 짧은 시간, 혼자 남은 뒤 버틸 시간, 케이크로 뛰어오르는 시간, 한 마리에게 한꺼번에 날아가는 딸기 수
export const Y = [5.6, 1.6, -2.4], POLE = .85, RUN = 30000, READY = 900, GROW = 6500, LAST = 12000;          // 단마다 윗면 높이, 기둥 반지름, 버티는 시간, 녹기 전 준비 시간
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
  none:  { name: '몸풀기',            tip: '떨어져도 괜찮아요. 딸기를 던져 맞히면 다시 올라가요!' },
  bar:   { name: '빙글빙글 과자 막대', tip: '막대가 오면 폴짝 뛰어넘어요!' },
  hole:  { name: '구멍 난 케이크',    tip: '처음부터 군데군데 비어 있어요. 발밑을 봐요!' },
  berry: { name: '하늘에서 딸기 쿵',   tip: '동그란 그림자를 피해요. 딸기가 바닥을 뚫어요!' },
  eat:   { name: '야금야금 케이크',    tip: '가장자리부터 사라져요. 가운데로 모여요!' },
  ice:   { name: '미끌미끌 시럽',     tip: '바닥이 미끄러워요. 미리미리 움직여요!' },
};
const gim = rd => rd && Object.hasOwn(CAKE_GIMMICKS, rd.gimmick) ? rd.gimmick : 'none';

// 딸기: i 번째가 떨어지는 자리와 시각 (시각은 뛰기 시작한 때부터 잰 밀리초)
export const DROPS = 18, BERRY_FALL = 1400, BERRY_R = 1.75;
export function berry(rd, i) { const r = rngFrom((rd.seed || 0) * 31 + i * 977), a = r() * 6.283, d = 1.6 + Math.sqrt(r()) * (cakeOf(rd).tiers[1].R - 2.2); return { x: Math.cos(a) * d, z: Math.sin(a) * d, land: 2400 + i * 1400 }; }
// 장애물 때문에 사라지는 시각. 방마다 따로 셈해 두고 다시 쓴다
const memo = new Map();
function planned(rd) {
  const g = gim(rd); if (g !== 'hole' && g !== 'berry' && g !== 'eat') return null;
  const key = `${g}:${rd.seed}:${rd.size}`; let l = memo.get(key); if (l) return l;
  const { tiles } = cakeOf(rd), r = rngFrom(rd.seed || 0);
  l = tiles.map(t => g === 'hole' ? (r() < .2 ? 200 + t.h * 500 : Infinity) : g === 'eat' ? 4000 + (1 - t.d / t.R) * 46000 + t.h * 1200 : Infinity);
  if (g === 'berry') for (let i = 0; i < DROPS; i++) { const p = berry(rd, i); tiles.forEach((t, j) => { if (Math.hypot(t.x - p.x, t.z - p.z) < BERRY_R) l[j] = Math.min(l[j], p.land + t.k * 190); }); }
  if (memo.size > 30) memo.delete(memo.keys().next().value); memo.set(key, l); return l;
}
const live = rd => rd && (rd.phase === 'run' || rd.phase === 'rest');
// 녹은 조각이 다시 자랐는가
export const grown = (at, rd, now) => now >= at + GROW && at + GROW <= rd.runAt + LAST;
// i 조각이 at 에 녹는다는 소식을 적을 것인가 (먼저 녹을 것이면 앞당기고, 다시 자란 조각이면 새로 적는다)
export const sets = (rd, i, at) => { const m = rd.melt[i]; return !(m <= at) || grown(m, rd, at); };
export function goneAt(i, rd, now = 0) {
  if (!live(rd)) return Infinity; const f = rd.fix?.[i], m = rd.melt?.[i], g = f && !grown(f, rd, now) ? f : Math.min(m === undefined || grown(m, rd, now) ? Infinity : m, rd.runAt + (planned(rd)?.[i] ?? Infinity));
  return rd.phase === 'rest' && g > rd.endAt ? Infinity : g;        // 끝난 뒤에는 더 녹지 않는다
}
export const whole = (i, rd, now) => i >= 0 && now < goneAt(i, rd, now);
// 밟은 뒤 녹을 때까지 걸리는 시간. 문제를 맞힌 말랑이의 발밑은 더 천천히 녹는다
export const delay = (good, t) => good ? (t < 6000 ? 1150 : 900) : 560;

export const barTurn = (rd, now, k) => { const t = Math.max(0, now - rd.runAt - 900) / 1000; return (k % 2 ? -1 : 1) * (t * (1.25 + (rd.seed || 0) % 5 * .06) + t * t * .02) + k * 1.1; };
export const barOn = (rd, now) => gim(rd) === 'bar' && rd.phase === 'run' && now > rd.runAt + 900;

export const startSpot = rd => { const R = cakeOf(rd).tiers[0].R, a = Math.random() * 6.283, d = 1.9 + Math.sqrt(Math.random()) * (R - 2.9); return [Math.cos(a) * d, Math.sin(a) * d]; };
export const giftSpot = startSpot, sideAt = () => -1, TOP = Y[0];

// ---- 몸 움직이기. physics.js 의 step 이 부른다.  b.good: 문제를 맞혔다, b.cush: 새 젤리를 깔 수 있다, b.steps: 방금 밟은 조각
export function pre(b, inp, rd, now, dt) {
  if (!live(rd) && b.y < Y[0] - 1.6) { respawnCake(b, rd); return null; }              // 새 문제가 나오면 모두 맨 위로
  if (b.leap) {                        // 볼풀에서 케이크로 뛰어오르는 중
    const l = b.leap, u = l.t = Math.min(1, l.t + dt * 1000 / LEAP), e = u * u * (3 - 2 * u); b.x = l.x0 + (l.x - l.x0) * e; b.z = l.z0 + (l.z - l.z0) * e; b.y = l.y0 + (l.y - l.y0) * e + Math.sin(u * Math.PI) * 4.6; b.vx = b.vy = b.vz = 0; b.ground = false; if (u < 1) return null; b.leap = null; b.y = l.y + .3; b.vy = -2; b.tier = l.k; return { x: 0, z: 0 };
  }
  if (b.splat > 0) { b.splat -= dt; return { x: 0, z: 0 }; }              // 딸기에 맞아 납작해졌다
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
    if (run && now > rd.runAt + READY && rd.melt && !(rd.melt[i] > now) && !(rd.fix?.[i] > now) && sets(rd, i, now)) { const at = Math.round(now + delay(b.good, now - rd.runAt)); rd.melt[i] = at; (b.steps ??= []).push(i, at); }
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
  const [x, z] = startSpot(rd); Object.assign(b, { x, z, y: Y[0] + 8, vx: 0, vy: 0, vz: 0, swim: false, ground: false, frozen: 0, dashT: 0, tier: 0, splat: 0, leap: null }); b.ev.push('respawn');
}

// ---- 볼풀: 케이크를 빙 두른 자리를 헤엄치며 딸기를 던진다
export const ring = rd => { const R = cakeOf(rd).tiers[2].R; return [R + 2, R + 6]; };
export function swim(b, inp, rd, now, dt) {
  if (rd.phase !== 'run') return false; const [r0, r1] = ring(rd), k = Math.min(1, dt * 6), l = Math.max(1, Math.hypot(inp.x, inp.z)); b.vx += (inp.x / l * 7 - b.vx) * k; b.vz += (inp.z / l * 7 - b.vz) * k; b.x += b.vx * dt; b.z += b.vz * dt;
  const d = Math.hypot(b.x, b.z) || .001, e = d < r0 ? Math.min(r0, d + dt * 13) : Math.min(r1, d); b.x *= e / d; b.z *= e / d; b.y += (SEA_Y - .25 - b.y) * Math.min(1, dt * 5); if (Math.hypot(inp.x, inp.z) > .12) b.r = Math.atan2(inp.x, inp.z); return true;      // 케이크 밑으로 떨어졌으면 공들 사이로 쑥 밀려 나온다
}
export const reach = big => big ? 2.4 : 1.9;                // 딸기에 맞는 거리
// 딸기가 떨어져 뚫리는 조각들
export function crater(rd, k, x, z, big) { const C = cakeOf(rd), l = []; for (let i = C.tiers[k].from; i < C.tiers[k].to; i++) if (Math.hypot(C.tiles[i].x - x, C.tiles[i].z - z) < (big ? 1.5 : 1.1)) l.push(i); return l; }
export const struck = (o, b) => Math.hypot(o.x - b.x, o.z - b.z) < reach(o.big) && Math.abs(b.y - Y[o.k]) < 1.7;
// 딸기에 맞았다: 납작해지고 발밑이 뚫린다
export function smash(b, o, rd, now) {
  const dx = b.x - o.x, dz = b.z - o.z, d = Math.hypot(dx, dz) || 1; Object.assign(b, { splat: .8, vx: dx / d * 2.4, vz: dz / d * 2.4, vy: Math.min(0, b.vy), dashT: 0 }); b.ev.push('juice');
  const i = pieceAt(rd, o.k, b.x, b.z), at = Math.round(now + 80); if (i >= 0 && !(rd.fix?.[i] > now) && sets(rd, i, at)) { rd.melt[i] = at; (b.steps ??= []).push(i, at); }
}
// 겨눌 친구: 가장 가까운 말랑이. 벌써 딸기가 두 개 날아가고 있으면 다른 친구를 고른다. l = [{ id, x, y, z, vx, vz, no }], was 방금까지 겨누던 친구
export function prey(l, b, rd, now, was = 0) {
  let q = null, best = 1e9; for (const o of l) { if (o.no || tierOf(o.y) > 2 || (rd.toss || []).filter(t => t.to === o.id && t.at > now).length >= TWO) continue; const d = Math.hypot(o.x - b.x, o.z - b.z) - (o.id === was ? 1.6 : 0); if (d < best) { best = d; q = o; } } if (!q) return null;
  const k = tierOf(q.y), R = cakeOf(rd).tiers[k].R, s = FLY / 1000 * .62; let x = q.x + (q.vx || 0) * s, z = q.z + (q.vz || 0) * s; const d = Math.hypot(x, z); if (d > R) { x *= R / d; z *= R / d; } return { id: q.id, k, x, z, y: Y[k] };       // 가던 쪽으로 조금 앞을 겨눈다
}
// 되살아날 자리: 그 단에서 빈 데가 적은 곳. l 은 새로 깔릴 황금 젤리
export function perch(rd, k, now) {
  const C = cakeOf(rd), T = C.tiers[k]; let best = -1, o = null; for (let n = 0; n < 12; n++) { const a = Math.random() * 6.283, d = 2.2 + Math.sqrt(Math.random()) * Math.max(.1, T.R - 3.7), x = Math.cos(a) * d, z = Math.sin(a) * d, i = pieceAt(rd, k, x, z); if (i < 0) continue; const c = C.tiles[i], l = []; let v = Math.random(); for (let j = T.from; j < T.to; j++) if (Math.hypot(C.tiles[j].x - c.x, C.tiles[j].z - c.z) < 1.9) { l.push(j); if (whole(j, rd, now + 2500)) v++; } if (v > best) { best = v; o = { x: c.x, z: c.z, l }; } } return o;
}
export function leap(b, x, z, k) { Object.assign(b, { leap: { x0: b.x, y0: b.y, z0: b.z, x, z, y: Y[k], k, t: 0 }, swim: false, ground: false, vx: 0, vy: 0, vz: 0, splat: 0, dashT: 0, cush: 0 }); b.ev.push('leap'); }

// ---- 로봇 친구가 버티는 법
export function plan(ai, rd) { [ai.tx, ai.tz] = startSpot(rd); }
export function drive(b, ai, rd, now, inp) {
  const go = (x, z, v = .92) => { const dx = x - b.x, dz = z - b.z, d = Math.hypot(dx, dz); if (d < .35) inp.x = inp.z = 0; else { inp.x = dx / d * v; inp.z = dz / d * v; } return d; };
  if (b.swim && rd.phase === 'run') { if (!ai.go || now > (ai.look || 0)) { ai.look = now + 900 + Math.random() * 1500; ai.go = Math.random() < .5 ? -1 : 1; } const d = Math.hypot(b.x, b.z) || 1, v = .55 * ai.go; inp.x = -b.z / d * v; inp.z = b.x / d * v; return; }      // 볼풀에서는 케이크를 빙 돈다
  if (rd.phase !== 'run') { if (rd.phase === 'rest' || rd.phase === 'reveal') inp.x = inp.z = 0; else go(ai.tx ?? b.x, ai.tz ?? b.z, .7); return; }
  const C = cakeOf(rd), k = Math.min(2, tierOf(b.y)), T = C.tiers[k], here = pieceAt(rd, k, b.x, b.z), left = i => goneAt(i, rd, now) - now, rain = (rd.toss || []).filter(o => o.at > now && o.k === k && Math.hypot(o.x - b.x, o.z - b.z) < 5), near = (o, x, z) => Math.hypot(o.x - x, o.z - z) < reach(o.big) + .5;
  for (const o of rain) if (ai.saw !== o.i && near(o, b.x, b.z)) { ai.saw = o.i; if (Math.random() < ai.skill * .75) ai.look = now + 120; else ai.off = o.i; }        // 그림자를 보면 피한다. 못 볼 때도 있다
  if (now > (ai.look || 0) && b.ground) {                 // 가까운 조각 가운데 오래 남을 곳을 고른다
    ai.look = now + 160 + Math.random() * 420 * (1.3 - ai.skill); let best = -1e9;
    for (let i = T.from; i < T.to; i++) { const t = C.tiles[i], d = Math.hypot(t.x - b.x, t.z - b.z); if (d > 5.2 || i === here) continue; const l = left(i); if (l < 300 + d * 130) continue;
      let soft = 0; for (let a = 0; a < 6; a++) { const n = pieceAt(rd, k, t.x + Math.cos(a * 1.047 + .52) * DZ, t.z + Math.sin(a * 1.047 + .52) * DZ); if (n >= 0 && left(n) > 1500) soft++; }
      const v = (l > 5000 ? 3 : 0) + soft * .55 * ai.skill - Math.abs(d - 1.6) * .8 - (rain.some(o => o.i !== ai.off && near(o, t.x, t.z)) ? 5 : 0) + Math.random() * (2.4 - ai.skill * 1.6); if (v > best) { best = v; ai.tx = t.x; ai.tz = t.z; } }
  }
  const d = go(ai.tx ?? b.x, ai.tz ?? b.z); if (!b.ground) return;
  const n = pieceAt(rd, k, b.x + inp.x * 1.1, b.z + inp.z * 1.1); if (d > 1.2 && (n < 0 || left(n) < 120) && Math.random() < ai.skill) inp.jump = true;
  if (barOn(rd, now)) { const a = barTurn(rd, now + 180, k); if (Math.abs(-b.x * Math.sin(a) + b.z * Math.cos(a)) < 1.2 && Math.random() < ai.skill * .6) inp.jump = true; }
}

// 구르는 통 건너기: 통이 도는 각도, 구멍과 혹과 담장, 미끄러지는 몸. 서버와 화면이 똑같은 계산을 쓴다.
// 통은 옆으로 누워 있다. 축은 x, 맨 위가 (y 0, z 0) 이고 각도 f 는 맨 위에서 화면 앞쪽(+z)으로 돌아간 정도다.
import { SEA_Y } from './layout.js';
export const R = 9, W = 12, PADS = 18, EDGE = .48, HOLE = 1.05;       // 통 반지름, 반 너비, 둘레의 방석 수, 칸 어깨 너비, 구멍 반지름
const TAU = Math.PI * 2, PAD = TAU / PADS, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = f => { f = (f + Math.PI) % TAU; return (f < 0 ? f + TAU : f) - Math.PI; };
export const surf = z => Math.abs(z) < R ? Math.sqrt(R * R - z * z) - R : -99, tilt = z => Math.asin(clamp(z / R, -1, 1));
export const segOf = (x, n) => clamp(Math.floor((x + W) / (2 * W / n)), 0, n - 1), segX = (i, n) => -W + (i + .5) * 2 * W / n;

export const ROLL_GIMMICKS = {
  none: { name: '몸풀기',          tip: '통이 굴러가요. 반대로 걸으며 버텨요!' },
  hole: { name: '구멍 숭숭',       tip: '뚜껑이 열려요. 구멍에 쏙 빠지지 않게 피해요!' },
  bump: { name: '졸린 젤리 혹',    tip: '자고 있는 젤리 혹에 부딪히지 않게 걸어요!' },
  wall: { name: '꽈배기 담장',     tip: '담장이 다가오면 폴짝 뛰어넘어요!' },
  flip: { name: '갈팡질팡 통',     tip: '도는 방향이 자꾸 바뀌어요. 잘 보고 걸어요!' },
  ice:  { name: '미끌미끌 비눗물', tip: '통이 미끄러워요. 미리미리 움직여요!' },
};
const gim = rd => rd && Object.hasOwn(ROLL_GIMMICKS, rd.gimmick) ? rd.gimmick : 'none';

// ---- 통이 도는 각도
const LOCK = 2600, FLIP = 6.4;
const speed = (rd, i) => {                 // 칸마다 방향이 엇갈리고 빠르기도 다르다. 뒤 문제일수록 조금씩 빨라진다
  const s = rd.seed || 0, late = rd.total > 1 ? ((rd.n || 1) - 1) / (rd.total - 1) : 0, g = gim(rd);
  return ((s + i) % 2 ? 1 : -1) * (2 + ((s >> 3) + i * 2) % 3 * .28) * (1 + late * .35) * (g === 'none' ? .85 : g === 'ice' ? .8 : g === 'flip' ? 1.35 : 1) / R;
};
export function spin(rd, now, i) {         // [각도, 1초에 도는 각도]
  const ph = rd.phase, t0 = now / 1000 % 1e4;
  if (ph === 'lobby' || ph === 'end') return [.2 * Math.sin(t0 * .7 + i * 1.7), .14 * Math.cos(t0 * .7 + i * 1.7)];
  if (ph === 'intro' || ph === 'think') return [.022 * Math.sin(t0 * 1.6 + i * 1.7), .035 * Math.cos(t0 * 1.6 + i * 1.7)];     // 구를랑 말랑
  const w = speed(rd, i), T = (rd.lockAt - rd.decideAt) / 1000, run = t => {
    if (gim(rd) === 'flip') { const q = TAU / FLIP; return [w / q * Math.sin(t * q), w * Math.cos(t * q)]; }
    return t < 1.2 ? [w * t * t / 2.4, w * t / 1.2] : [w * (t - .6), w];
  };
  if (now < rd.lockAt && ph === 'decide') return run(Math.max(0, (now - rd.decideAt) / 1000));
  const [a, v] = run(T), t = Math.max(0, now - rd.lockAt) / 1000, d = Math.min(t, .7), L = LOCK / 1000, k = Math.min(t, L) / L, stop = a + v * (d - d * d / 1.4);
  if (ph === 'lock' || now < rd.revealAt) return [stop + .03 * k * Math.sin(t * 21 + i), v * Math.max(0, 1 - t / .7)];         // 멈출랑 말랑
  const e = (now - rd.revealAt) / 1000; if (i === rd.answer) return [stop + .06 * Math.sin(e * 13) * Math.exp(-e * 4), 0];
  const g = Math.min(e, 1.4); return [stop + .85 * g * g + 2.38 * (e - g), 1.7 * g];
}

// ---- 구멍, 혹, 담장. 띠(col)는 방석 18개를 두른 한 줄이고 칸마다 2줄이나 4줄이 들어간다
const COLS = { 2: 4, 3: 2, 4: 2 }, SPOT = [3, 7, 11, 15];
export const columns = n => { const c = COLS[n] || 2, s = 2 * W / n, w = (s - 2 * EDGE) / c, l = []; for (let i = 0; i < n; i++) for (let k = 0; k < c; k++) l.push({ seg: i, x: -W + i * s + EDGE + (k + .5) * w, w, turn: k % 2 * 2 }); return l; };
const LIDS = Object.fromEntries([2, 3, 4].map(n => [n, columns(n).flatMap((c, k) => SPOT.map(p => ({ ...c, col: k, f: wrap((p + c.turn) * PAD) })).map(h => ({ ...h, fix: Math.abs(h.f) < .6 })))]));
export const lids = rd => LIDS[rd.n2] || LIDS[4];                       // fix: 출발 자리라서 열리지 않는 뚜껑
export const opening = (rd, now) => gim(rd) !== 'hole' ? 0 : rd.phase === 'decide' ? clamp((now - rd.decideAt - 500) / 500, 0, 1) : rd.phase === 'lock' ? clamp(1 - (now - rd.lockAt) / 300, 0, 1) : 0;
export const BUMP = .95, WALLH = .85, wallLen = n => ({ 2: 9.6, 3: 6.2, 4: 4.4 })[n] || 4.4;
const BUMPS = Object.fromEntries([2, 3, 4].map(n => { const l = [], s = 2 * W / n; for (let i = 0; i < n; i++) for (let k = 0; k < 7; k++) for (const o of n === 2 ? [-.27, .23] : [0]) l.push({ seg: i, x: segX(i, n) + (o + (k % 2 ? .23 : -.23) * (n === 2 ? .55 : 1)) * s, f: wrap(.95 + k * .74) }); return [n, l]; }));
const WALLS = Object.fromEntries([2, 3, 4].map(n => { const l = []; for (let i = 0; i < n; i++) for (const d of [70, 145, 215, 290]) l.push({ seg: i, x: segX(i, n), f: wrap(d * Math.PI / 180) }); return [n, l]; }));
export const bumps = rd => gim(rd) === 'bump' ? BUMPS[rd.n2 || 4] : [], walls = rd => gim(rd) === 'wall' ? WALLS[rd.n2 || 4] : [];
// 장애물은 뛸 때만 솟아 있다
export const risen = (rd, now) => rd.phase === 'decide' ? clamp((now - rd.decideAt - 200) / 500, 0, 1) : rd.phase === 'lock' ? clamp(1 - (now - rd.lockAt) / 300, 0, 1) : 0;

const rnd = a => (Math.random() - .5) * 2 * a;
export const startSpot = () => [rnd(W - 1.6), rnd(1.6)], giftSpot = () => [rnd(W - 2), rnd(1.8)];
export const sideAt = (rd, x, y, z) => y > surf(z) - 1.2 ? segOf(x, rd.n2 || 4) : -1;
export const slips = (rd, side) => rd.phase === 'reveal' && side !== rd.answer;

// ---- 몸 움직이기. physics.js 의 step 이 부른다
export function pre(b, inp, rd, now, dt) {
  const n = rd.n2 || 4, i = segOf(b.x, n), v = spin(rd, now, i)[1];
  if (b.hole > 0) {                        // 구멍 속에서 통과 함께 돌다가 뿅 튀어나온다
    b.hole -= dt; b.f = clamp(b.f + v * dt, -1.1, 1.1); const r = R - 2.1 * Math.min(1, (.95 - b.hole) / .22); b.y = r * Math.cos(b.f) - R; b.z = r * Math.sin(b.f); b.vx = b.vy = b.vz = 0; b.ground = false;
    if (b.hole > 0 && rd.phase !== 'intro') return null;
    b.hole = 0; b.y = surf(b.z = R * Math.sin(b.f)) + .3; b.vy = 11.5; b.vx = rnd(2.5); b.vz = -b.f * 7; b.barCd = .5; b.ev.push('boing'); return null;
  }
  b.slide = false; if (!b.ground) return b.y < surf(b.z) - .1 ? { x: 0, z: 0 } : inp;
  const f = tilt(b.z), a = Math.abs(f), s = Math.sign(f), ice = gim(rd) === 'ice' && rd.phase === 'decide';
  if (slips(rd, b.side)) {                 // 발을 동동 구르다가 앞으로 주르륵
    b.sl ??= .8 + Math.random() * .8; const t = (now - rd.revealAt) / 1000 - b.sl; if (t < 0) { b.r = Math.PI; return { x: 0, z: 0, carry: Math.sin(now * .02 + b.x) * .8 }; }
    b.slide = true; b.r = rnd(.2); return { x: 0, z: 0, carry: (2.5 + t * 9) * Math.cos(f), grip: 9 };
  }
  b.sl = undefined; if (a > .72) { b.slide = true; return { x: inp.x * .4, z: 0, carry: s * 9 * Math.cos(f), grip: 5 }; }   // 너무 내려가면 못 버틴다
  const hold = rd.phase === 'lock' || rd.phase === 'reveal'; return { ...inp, ...(hold && { x: inp.x * .6, z: inp.z * .6 }), carry: v * R * Math.cos(f) + (hold ? -b.z : s * Math.max(0, a - .28) * 8), grip: ice ? 3 : 11 };
}
export function post(b, rd, now, dt) {
  const n = rd.n2 || 4, ph = rd.phase, s = surf(b.z), deep = b.y < s - 1.2, live = ph === 'decide';
  if (!deep) {
    b.x = clamp(b.x, .55 - W, W - .55);
    if ((ph === 'lock' || ph === 'reveal') && b.side >= 0) { const c = segX(b.side, n), w = W / n - .7; b.x = clamp(b.x, c - w, c + w); }
    if (ph === 'reveal' && b.side === rd.answer) b.z = clamp(b.z, -4.5, 4.5);
  } else if (Math.abs(b.z) < R + .6 && b.y < -3) b.z = Math.sign(b.z || 1) * (R + .6);
  const h = b.y - s, i = segOf(b.x, n);
  if (live && !deep) {
    const a = spin(rd, now, i)[0], up = risen(rd, now), f = tilt(b.z);
    if (up > .6) for (const o of bumps(rd)) {
      if (o.seg !== i) continue; const dx = b.x - o.x, du = wrap(f - o.f - a) * R, d = Math.hypot(dx, du); if (d > BUMP + .62 || h > 1.15) continue;
      if (h > .45 && b.vy < 0) { b.vy = 10.5; b.ground = false; b.ev.push('boing'); }
      else if (b.barCd <= 0) { const p = b.giant > 0 ? 3.5 : 7.5; b.vx = dx / (d || 1) * p; b.vz = du / (d || 1) * p; b.vy = 4.5; b.ground = false; b.barCd = .4; b.ev.push('bonk'); }
    }
    if (up > .6) for (const o of walls(rd)) {
      if (o.seg !== i || Math.abs(b.x - o.x) > wallLen(n) / 2 + .35) continue; const du = wrap(f - o.f - a) * R; if (Math.abs(du) > .95 || h > WALLH) continue;
      if (h > .5 && b.vy < 0) { b.vy = 6; b.ground = false; b.ev.push('boing'); }
      else { b.z += Math.sign(du || 1) * (.95 - Math.abs(du)) * .6; if (b.barCd <= 0) { b.vz = Math.sign(du || 1) * (b.giant > 0 ? 3 : 5.5); b.vy = 4; b.ground = false; b.barCd = .5; b.ev.push('bonk'); } }
    }
    if (b.ground && opening(rd, now) > .7 && !(b.giant > 0)) for (const o of lids(rd)) {
      if (o.seg !== i || o.fix) continue; const du = wrap(f - o.f - a) * R; if (Math.hypot((b.x - o.x) / (o.w / 3), du) > HOLE - .2) continue;
      b.hole = .95; b.f = f; b.ground = false; b.ev.push('drop'); return;
    }
  }
  const y = surf(b.z); if (b.vy <= 0 && y > SEA_Y - .6 && (b.ground ? b.y - y < .5 : b.y <= y) && b.y > y - 1.2) {
    if (!b.ground) b.ev.push('land'); b.y = y; b.vy = 0; b.ground = true; if (live || ph === 'lobby') b.side = i;
  } else b.ground = false;
}
export function respawnRoll(b, rd) {
  const n = rd.n2 || 4, stay = b.side >= 0 && (rd.phase === 'decide' || rd.phase === 'lock'); let [x, z] = startSpot(); if (stay) x = segX(b.side, n) + rnd(W / n - 1.1);
  Object.assign(b, { x, z, y: 8, vx: 0, vy: 0, vz: 0, swim: false, ground: false, frozen: 0, dashT: 0, hole: 0, slide: false, sl: undefined }); b.ev.push('respawn');
}

// ---- 로봇 친구가 버티는 법
export function plan(ai, rd, i) { const n = rd.n2 || 4; ai.to = i; ai.tx = segX(i, n) + rnd(W / n - 1.4); ai.tz = rnd(1.8); }
export function drive(b, ai, rd, now, inp) {
  const n = rd.n2 || 4, i = segOf(b.x, n), [a, v] = spin(rd, now, i); inp.x = clamp(((ai.tx ?? b.x) - b.x) * .8, -.9, .9); inp.z = clamp(((ai.tz ?? 0) - b.z) * .45 - v * R / 6.6, -1, 1);
  if (rd.phase !== 'decide' || !b.ground) return;
  const f = tilt(b.z), dodge = (o, w) => { const du = wrap(f - o.f - a) * R, dx = b.x - o.x; if (o.seg !== i || Math.abs(du) > 2.6 || Math.abs(dx) > w || Math.random() > ai.skill + .25) return; inp.x = (dx || 1) > 0 ? .95 : -.95; if (Math.abs(b.x + inp.x - segX(i, n)) > W / n - .6) inp.x *= -1; if (Math.abs(du) < 1.75 && Math.random() < .25) inp.jump = true; };
  if (gim(rd) === 'hole') for (const o of lids(rd)) if (!o.fix) dodge(o, 1.3);
  for (const o of bumps(rd)) dodge(o, 1.6);
  for (const o of walls(rd)) { const du = wrap(f - o.f - a) * R; if (o.seg === i && Math.abs(du) < 1.9 && Math.abs(du) > .9 && Math.random() < ai.skill * .75) inp.jump = true; }
}

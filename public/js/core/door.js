// 문 뚫고 달리기: 길 모양, 장애물, 젤리 문. 서버와 화면이 똑같은 계산을 쓴다.
// 문제마다 길 한 토막(길이 LEN)을 달린다. u 는 그 토막의 출발선에서 앞으로 간 거리이고, 앞쪽이 -z 다.
import { HEX, SEA_Y, rngFrom } from './layout.js';
const DX = 1.5 * HEX, DZ = Math.sqrt(3) * HEX, R = .7;
export const LEN = 24 * DZ, W = 8, GATE = 9, PLAZA = 33, WALL = 1.7;      // 문까지 거리, 길 반 너비, 출발 막대, 문 앞마당, 칸막이 길이
const BACK = LEN - PLAZA, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const z0 = rd => -((rd?.n || 1) - 1) * LEN, uOf = (rd, z) => z0(rd) - z;
export const laneOf = (x, n) => clamp(Math.floor((x + W) / (2 * W / n)), 0, n - 1), laneX = (i, n) => -W + (i + .5) * 2 * W / n;

export const DOOR_GIMMICKS = {
  none:   { name: '몸풀기',          tip: '정답이라고 생각하는 문으로 달려요!' },
  spin:   { name: '빙글빙글 막대',   tip: '막대가 오면 뛰어넘어요!' },
  gap:    { name: '징검다리',        tip: '끊어진 길을 폴짝 뛰어넘어요!' },
  slide:  { name: '왔다 갔다 젤리',  tip: '움직이는 젤리 사이로 지나가요!' },
  bounce: { name: '통통 발판',       tip: '노란 발판을 밟고 멀리 날아가요!' },
  ice:    { name: '미끌미끌 길',     tip: '길이 미끄러워요. 떨어지지 않게 가요!' },
  wind:   { name: '쌩쌩 바람',       tip: '바람에 밀리지 않게 달려요!' },
};
const gim = rd => rd && Object.hasOwn(DOOR_GIMMICKS, rd.gimmick) ? rd.gimmick : 'none';

// ---- 바닥: 육각 발판. 어느 토막이든 출발 자리와 문 앞마당은 모양이 같아 이어 붙는다
const STONES = [[-4, 9], [0, 9], [4, 9], [-2, 12], [2, 12]].map(([q, r]) => ({ x: q * DX, u: r * DZ })), BRIDGE = 3.56;
const MID = {
  none: () => true, spin: () => true, slide: () => true, ice: x => Math.abs(x) < 6.4, wind: x => Math.abs(x) < 6.4,
  bounce: (x, u) => u < 17.4 || u > 21.8,
  gap: (x, u) => u < 11.6 || (u > 22.6 && u < 26) || u > 30.4 || STONES.some(s => Math.hypot(x - s.x, u - s.u) < 1.8) || (u > 25 && Math.abs(Math.abs(x) - BRIDGE) < 1),
};
const key = (q, r) => q * 1000 + r;
function make(g) {
  const tiles = [], index = new Map();
  for (let q = -5; q <= 5; q++) for (let r = -5; r <= 31; r++) {
    const x = q * DX, u = (r + (q & 1 ? .5 : 0)) * DZ, k = u >= -BACK - .01 && u < 10 ? 0 : u >= PLAZA - .01 && u < LEN + 10 ? 2 : u >= 10 && u < PLAZA && MID[g](x, u) ? 1 : -1;
    if (k < 0) continue; index.set(key(q, r), tiles.length); tiles.push({ x, u, k, r, h: Math.abs(Math.sin(q * 127.1 + r * 311.7) * 43758.5453) % 1 });
  }
  return { tiles, index };
}
const COURSE = Object.fromEntries(Object.keys(DOOR_GIMMICKS).map(g => [g, make(g)]));
export const courseOf = rd => COURSE[gim(rd)];
export function floorAt(rd, x, u) {
  const L = courseOf(rd), q0 = Math.round(x / DX); let best = -1, bd = 1e9;
  for (let q = q0 - 1; q <= q0 + 1; q++) { const off = q & 1 ? .5 : 0, r = Math.round(u / DZ - off), d = (x - q * DX) ** 2 + (u - (r + off) * DZ) ** 2; if (d < bd) { bd = d; best = L.index.get(key(q, r)) ?? -1; } }
  return best;
}

// ---- 장애물. 출발하기 전에는 멈춰 있다
const time = (rd, now) => rd.phase === 'lobby' ? now / 1000 % 1e4 : Math.max(0, now - rd.decideAt) / 1000;
const SPIN = [{ x: 0, u: 16, L: 6.8, s: 1 }, { x: -4, u: 26.5, L: 3.3, s: -1 }, { x: 4, u: 26.5, L: 3.3, s: 1 }];
export const spinners = rd => gim(rd) === 'spin' ? SPIN : [];
export const spinAngle = (rd, now, i) => SPIN[i].s * time(rd, now) * (i ? 1.9 : 1.35 + (rd.seed % 5) * .06) + i * 1.1;
export const BLOCK = { hx: 1.7, hu: .8, h: 1.5 };
export function blocks(rd, now) {
  const g = gim(rd), rows = g === 'slide' ? [14.5, 20.5, 26.5] : g === 'ice' ? [21] : [], t = time(rd, now), l = [];
  rows.forEach((u, k) => { const s = Math.sin(t * (1.35 + k * .15) + k * 2.1 + (rd.seed || 0) % 6) * 2.7; l.push({ x: -4.3 + s, u }, { x: 4.3 - s, u }); }); return l;
}
export const TRAMP = 1.5;
const T = { none: [-4.3, 0, 4.3].map(x => ({ x, u: 20 })), bounce: [-4.3, 0, 4.3].map(x => ({ x, u: 15.2 })) };
export const tramps = rd => T[gim(rd)] || [];
// 문이 뒤로 늘어난 정도. 잠기면 뚫릴랑 말랑 점점 늘어난다
export const stretch = (rd, now) => rd.phase === 'lock' ? .25 + 1.45 * clamp((now - rd.lockAt) / (rd.revealAt - rd.lockAt), 0, 1) ** .7 : .25;
export const opened = (rd, now) => rd.phase === 'reveal' && now >= rd.revealAt;
export function giftSpot(rd) { for (let k = 0; k < 20; k++) { const x = (Math.random() - .5) * 12, u = 19 + Math.random() * 12; if (floorAt(rd, x, u) >= 0) return [x, z0(rd) - u]; } return [0, z0(rd) - 32]; }
export const startSpot = rd => [(Math.random() - .5) * 12, z0(rd) - 1 - Math.random() * 6.5];
export const sideAt = (rd, x, y, z) => y > -1 && uOf(rd, z) >= PLAZA && uOf(rd, z) < LEN + .3 ? laneOf(x, rd.n2 || 4) : -1;

// ---- 몸 움직이기. physics.js 의 step 이 부른다
export const SPLAT = 2.2;
// 움직이기 전: 쓸 조작을 돌려준다. null 이면 이번에는 움직이지 않는다
export function pre(b, inp, rd, now, dt) {
  if (b.splat > 0) {                       // 틀린 문에 철퍼덕 붙어 주르륵 흘러내린다
    b.splat -= dt; b.vx = b.vz = b.vy = 0; const k = 1 - b.splat / SPLAT; if (k > .22) b.y = Math.max(0, b.y - dt * (1 + k * 1.6)); b.ground = false;
    if (rd.phase !== 'reveal') b.splat = 0; if (b.splat > 0) return null;
    b.vz = 3; b.vy = 3;
  }
  return rd.phase === 'lock' && b.side >= 0 ? { x: inp.x * .4, z: -1 } : inp;
}
export function post(b, rd, now) {
  const ph = rd.phase, n = rd.n2 || 4, o = z0(rd), wait = ph === 'intro' || ph === 'think', open = opened(rd, now); let u = o - b.z; const to = v => { u = v; b.z = o - v; };
  if (wait) {
    b.side = -1; b.done = 0; if (b.y < .1 && (u < -BACK - 1 || u > GATE + .6)) return respawnDoor(b, rd);
    if (u > GATE - R && b.y < 3) { to(GATE - R); if (b.vz < 0) b.vz *= -.4; }
  } else {
    if (open && b.done !== rd.n) {
      b.done = rd.n; const c = laneX(b.side, n), w = W / n - .9;
      if (b.side === rd.answer) { b.x = clamp(b.x, c - w, c + w); to(Math.max(u, LEN - R)); b.vx *= .3; b.vz = -(14 + Math.random() * 4); b.vy = 8 + Math.random() * 3.5; b.ground = false; b.ev.push('burst'); }
      else if (b.side >= 0) { b.x = clamp(b.x, c - w, c + w); to(LEN - .72); b.splat = SPLAT; b.y = .9 + Math.random() * 1.7; b.r = 0; b.vx = b.vy = b.vz = 0; b.ground = false; b.ev.push('splat'); return; }
    }
    if (u > LEN + GATE - R) { to(LEN + GATE - R); if (b.vz < 0) b.vz *= -.35; }
    if (ph === 'lock' && b.side >= 0) { const c = laneX(b.side, n), w = W / n - .75; b.x = clamp(b.x, c - w, c + w); }
    if (u > LEN - WALL && u < LEN + .5) { for (let i = 1; i < n; i++) { const dx = b.x - (-W + i * 2 * W / n), m = .35 + R * .6; if (Math.abs(dx) < m) { b.x += (dx < 0 ? -1 : 1) * (m - Math.abs(dx)); b.vx *= .3; } } b.x = clamp(b.x, -W + .7, W - .7); }
    if (u <= LEN + .3 && !(open && laneOf(b.x, n) === rd.answer)) {
      const max = LEN - R + stretch(rd, now);
      if (u > max) { to(max); if (b.vz < -9 && ph !== 'lock') { b.vz = 7.5; b.vy = 5; b.dashT = 0; b.ground = false; b.ev.push('boing'); } else if (b.vz < 0) b.vz = 0; }
    }
    if (ph === 'lobby' || ph === 'decide') b.side = ph === 'decide' ? sideAt(rd, b.x, b.y, b.z) : -1;
  }
  if (ph === 'decide' || ph === 'lobby') hazards(b, rd, now, u);
  u = o - b.z; const solid = floorAt(rd, b.x, u) >= 0;
  if (solid && b.y <= 0 && b.y > -.7 && b.vy <= 0) {
    if (!b.ground) b.ev.push('land'); b.y = 0; b.vy = 0; b.ground = true; b.fu = u;
    if (ph === 'decide' || ph === 'lobby') for (const t of tramps(rd)) if (Math.hypot(b.x - t.x, u - t.u) < TRAMP) { b.vy = 16; b.vz = -12; b.ground = false; b.ev.push('boing'); }
  } else if (b.y < -.02 || !solid) b.ground = false;
}
function hazards(b, rd, now, u) {
  if (b.y < -.6) return;
  spinners(rd).forEach((o, i) => {
    const dx = b.x - o.x, dz = o.u - u, d = Math.hypot(dx, dz);           // dz 는 화면의 z 방향
    if (b.barCd <= 0 && d < o.L + .4 && b.y < .75) {
      const a = spinAngle(rd, now, i), c = Math.cos(a), s = Math.sin(a);
      if (Math.abs(-dx * s + dz * c) < R * .55 + .28) { const dir = o.s * (d < .5 ? 1 : Math.sign(dx * c + dz * s)), p = b.giant > 0 ? 4 : 7 + d * .7; b.vx = -s * dir * p + dx / (d || 1) * 2; b.vz = c * dir * p + dz / (d || 1) * 2; b.vy = 6; b.ground = false; b.barCd = .7; b.ev.push('bonk'); }
    }
    if (d < .95 && b.y < 2) { b.x = o.x + dx / (d || 1) * .95; b.z = z0(rd) - o.u + dz / (d || 1) * .95; }
  });
  for (const o of blocks(rd, now)) {
    const dx = b.x - o.x, dz = o.u - u, px = BLOCK.hx + .5 - Math.abs(dx), pz = BLOCK.hu + .5 - Math.abs(dz); if (px <= 0 || pz <= 0 || b.y > BLOCK.h - .1) continue;
    if (b.y > .7 && b.vy < 0) { b.vy = 9.5; b.ev.push('boing'); continue; }
    if (px < pz) { b.x += Math.sign(dx) * px; b.vx = Math.sign(dx) * 7; } else { b.z += Math.sign(dz) * pz; b.vz = Math.sign(dz) * 5; }
    if (b.barCd <= 0) { b.barCd = .5; b.ev.push('bonk'); }
  }
}
export function respawnDoor(b, rd) {
  const wait = rd.phase === 'intro' || rd.phase === 'think', f = wait ? 0 : b.fu || 0; let [x, z] = startSpot(rd);
  if (f > 22) { x = (Math.random() - .5) * 9; z = z0(rd) - (f > LEN ? LEN + 3 : f > PLAZA ? PLAZA + 1.5 : 24.4); }
  Object.assign(b, { x, z, y: 9, vx: 0, vy: 0, vz: 0, swim: false, ground: false, frozen: 0, dashT: 0, splat: 0 }); b.ev.push('respawn');
}

// ---- 로봇 친구가 달리는 법. 가끔은 떨어지고 부딪혀야 재미있다
export function plan(ai, rd, i) { ai.lx = (Math.random() - .5) * 2 * (W / (rd.n2 || 4) - 1); ai.tx = (Math.random() - .5) * 11; ai.tu = rd.phase === 'lobby' ? 2 + Math.random() * (LEN - 4) : 1 + Math.random() * 7; ai.to = i; }
export function drive(b, ai, rd, now, inp) {
  const n = rd.n2 || 4, u = uOf(rd, b.z), ph = rd.phase, near = l => l.reduce((a, c) => Math.abs(c.x - b.x) < Math.abs(a.x - b.x) ? c : a); let tx = ai.tx ?? 0, tu = ai.tu ?? 4;
  if (ph === 'decide') { tx = laneX(ai.to ?? 0, n) + (ai.lx || 0); tu = LEN; }
  if (ph === 'reveal') { const a = rd.answer; if (u > LEN + .4) tu = LEN + 2 + ((ai.tu ?? 3) % 6); else if (laneOf(b.x, n) === a) { tx = laneX(a, n); tu = LEN + 4; } else if (u > LEN - WALL - .8) { tx = b.x; tu = LEN - 5; } else { tx = laneX(a, n); tu = LEN - 3.4; } }
  if ((ph === 'decide' || ph === 'lobby') && u < PLAZA - 2 && tu > u) {
    const g = gim(rd); let w = null;
    if (g === 'gap') w = u < 11 && u > 7 ? near(STONES.slice(0, 3)) : u >= 11 && u < 17 ? near(STONES.slice(3)) : u >= 17 && u < 22 ? { x: b.x, u: 24.4 } : u >= 22 && u < 29.5 ? { x: Math.sign(b.x || 1) * BRIDGE, u: u < 25 ? 25.6 : 32 } : null;
    if (g === 'bounce' && u < 15) w = { ...near(T.bounce), u: 16 };
    if (w) { tx = w.x; tu = Math.max(w.u, u + .8); }
  }
  const dx = tx - b.x, du = tu - u, d = Math.hypot(dx, du); if (d < .5) { inp.x = inp.z = 0; } else { inp.x = dx / d * .95; inp.z = -du / d * .95; }
  if (!b.ground || ph === 'reveal' || ph === 'lock') return;
  const hx = inp.x * 1.05, hu = -inp.z * 1.05; if (d > 1 && floorAt(rd, b.x + hx, u + hu) < 0) { if (Math.random() < .9) inp.jump = true; }
  for (const o of blocks(rd, now)) if (o.u > u && o.u - u < 2.6 && Math.abs(o.x - b.x) < 2.5) { inp.x += b.x < o.x ? -.6 : .6; if (o.u - u < 2 && Math.random() < .2) inp.jump = true; }
  spinners(rd).forEach((o, i) => { const ex = b.x - o.x, ez = o.u - u, a = spinAngle(rd, now + 170, i); if (Math.hypot(ex, ez) < o.L + .6 && Math.abs(-ex * Math.sin(a) + ez * Math.cos(a)) < 1.25 && Math.random() < ai.skill * .8) inp.jump = true; });
}

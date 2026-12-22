// 경기장 모양과 바닥 상태. 서버와 화면이 똑같은 계산을 쓴다.
export const HEX = 0.95;                    // 육각 바닥 반지름
const DX = 1.5 * HEX, DZ = Math.sqrt(3) * HEX;
export const SIDE_X = 9.4, SIDE_R = 7.9;    // O, X 섬의 중심과 반지름
export const SEA_Y = -2.6;
export const MID_X = 2.15;                  // 이 안쪽은 가운데 다리

export const TILES = [];
const index = new Map();
const key = (q, r) => q * 100 + r;
for (let q = -13; q <= 13; q++) for (let r = -7; r <= 7; r++) {
  const x = q * DX, z = (r + (q & 1 ? .5 : 0)) * DZ;
  const s = Math.sign(q) || 1;
  let zone = null, d = 0;
  if (Math.abs(q) <= 1) { if (Math.abs(z) < 4.2) { zone = 'M'; d = Math.abs(z); } }
  else { d = Math.hypot(x - s * SIDE_X, z); if (d < SIDE_R) zone = s < 0 ? 'O' : 'X'; }
  if (!zone) continue;
  // 0~1 사이의 고정된 무작위 값 (무너지는 순서를 조금씩 흩는다)
  const h = Math.abs(Math.sin(q * 127.1 + r * 311.7) * 43758.5453) % 1;
  index.set(key(q, r), TILES.length);
  TILES.push({ x, z, zone, d, h });
}

export function tileAt(x, z) {
  const q0 = Math.round(x / DX);
  let best = -1, bd = 1e9;
  for (let q = q0 - 1; q <= q0 + 1; q++) {
    const off = q & 1 ? .5 : 0, r = Math.round(z / DZ - off);
    const dx = x - q * DX, dz = z - (r + off) * DZ, d = dx * dx + dz * dz;
    if (d < bd) { bd = d; const i = index.get(key(q, r)); best = i === undefined ? -1 : i; }
  }
  return best;
}

export function rngFrom(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export const GIMMICKS = {
  none:  { name: '몸풀기',        tip: '맞다고 생각하는 쪽으로 달려가요!' },
  bar:   { name: '빙글빙글 막대', tip: '막대가 오면 뛰어넘어요!' },
  ice:   { name: '미끌미끌 얼음', tip: '바닥이 미끄러워요. 미리 멈춰요!' },
  rain:  { name: '눈덩이 비',     tip: '동그란 그림자를 피해요!' },
  wind:  { name: '쌩쌩 바람',     tip: '바람에 밀리지 않게 버텨요!' },
  holes: { name: '구멍 난 바닥',  tip: '흔들리는 바닥에서 비켜요!' },
  night: { name: '깜깜한 밤',     tip: '빛나는 바닥을 보고 찾아가요!' },
};

// 라운드 정보 rd: {phase, at, dur, decideAt, lockAt, revealAt, answer, gimmick, seed}
let holeSeed = null, holeSet = new Set();
export function holesOf(seed) {
  if (seed === holeSeed) return holeSet;
  const r = rngFrom(seed); holeSet = new Set(); holeSeed = seed;
  TILES.forEach((t, i) => { const v = r(); if (t.zone !== 'M' && t.d > 1.2 && v < .2) holeSet.add(i); });
  return holeSet;
}
export const HOLE_WARN = 1800, HOLE_OPEN = 3400;

// 바닥이 떨어지기 시작하는 시각 (안 떨어지면 Infinity)
export function fallTime(i, rd) {
  const t = TILES[i];
  if (!rd || rd.phase === 'lobby' || rd.phase === 'intro' || rd.phase === 'end') return Infinity;
  let f = Infinity;
  if (rd.gimmick === 'holes' && holesOf(rd.seed).has(i)) f = rd.decideAt + HOLE_OPEN + t.h * 500;
  if (t.zone === 'M') f = Math.min(f, rd.lockAt + t.h * 180);
  else if (rd.phase === 'reveal' && t.zone !== (rd.answer ? 'O' : 'X')) f = Math.min(f, rd.revealAt + 120 + (SIDE_R - t.d) * 95 + t.h * 380);
  return f;
}
export const solidAt = (i, rd, now) => i >= 0 && now < fallTime(i, rd);

// 회전 막대: 섬마다 하나씩
export const BAR_LEN = 6.6;
export function barAngle(rd, now, side) {
  const t = Math.max(0, now - rd.decideAt) / 1000;
  const sp = 1.15 + (rd.seed % 5) * .07;
  return side * (t * sp + t * t * .018) + (side > 0 ? 0 : 1.3);
}
export const barOn = (rd, now) => rd && rd.gimmick === 'bar' && rd.phase === 'decide' && now > rd.decideAt + 900;

// 눈덩이 비: i 번째 눈덩이
export const RAIN_GAP = 300, RAIN_FALL = 1500, RAIN_R = 1.7;
export function rainDrop(rd, i) {
  const r = rngFrom(rd.seed * 31 + i * 977);
  const s = r() < .5 ? -1 : 1, a = r() * 6.283, d = Math.sqrt(r()) * 7;
  const land = rd.decideAt + 1500 + i * RAIN_GAP + RAIN_FALL;
  return { x: s * SIDE_X + Math.cos(a) * d, z: Math.sin(a) * d, land };
}

export function windAt(rd, now) {
  if (!rd || rd.gimmick !== 'wind' || rd.phase !== 'decide') return 0;
  const t = (now - rd.decideAt) / 1000;
  return Math.sin(t * .95 + (rd.seed % 7)) * Math.min(1, Math.max(0, t - .6));
}

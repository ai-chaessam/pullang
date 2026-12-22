// 경기장 모양과 바닥 상태. 서버와 화면이 똑같은 계산을 쓴다.
// 보기가 2, 3, 4개일 때 섬이 그 수만큼 생기고, 가운데(zone -1)에서 갈라진다.
export const HEX = 0.95;                    // 육각 바닥 반지름
const DX = 1.5 * HEX, DZ = Math.sqrt(3) * HEX;
export const SEA_Y = -6.4;                  // 볼풀 높이
const key = (q, r) => q * 100 + r;
const at = (deg, d) => [Math.cos(deg * Math.PI / 180) * d, Math.sin(deg * Math.PI / 180) * d];

// z가 작을수록 화면 위쪽. 보기 순서는 왼쪽 위부터 오른쪽 아래로 읽는 순서다.
const SHAPES = {
  2: { R: 7.9, hub: 4.2, c: [[-9.4, 0], [9.4, 0]] },
  3: { R: 6.9, hub: 4.2, c: [at(210, 9.8), at(330, 9.8), at(90, 9.8)] },
  4: { R: 6.1, hub: 4.8, c: [[-7.9, -6.9], [7.9, -6.9], [-7.9, 6.9], [7.9, 6.9]] },
};
function make(n) {
  const { R, hub, c } = SHAPES[n], tiles = [], index = new Map();
  for (let q = -14; q <= 14; q++) for (let r = -9; r <= 9; r++) {
    const x = q * DX, z = (r + (q & 1 ? .5 : 0)) * DZ;
    let zone = c.findIndex(([a, b]) => Math.hypot(x - a, z - b) < R), d;
    if (zone < 0) { d = Math.hypot(x, z); if (d >= hub) continue; } else d = Math.hypot(x - c[zone][0], z - c[zone][1]);
    // 0~1 사이의 고정된 무작위 값 (무너지는 순서를 조금씩 흩는다)
    const h = Math.abs(Math.sin(q * 127.1 + r * 311.7) * 43758.5453) % 1;
    index.set(key(q, r), tiles.length); tiles.push({ x, z, zone, d, h });
  }
  return { n, R, bar: R - 1.3, tiles, index, centers: c.map(([x, z]) => ({ x, z })) };
}
export const LAYOUTS = { 2: make(2), 3: make(3), 4: make(4) };
export const layoutOf = rd => LAYOUTS[rd?.n2] || LAYOUTS[4];   // rd.n2: 보기 수

export function tileAt(L, x, z) {
  const q0 = Math.round(x / DX);
  let best = -1, bd = 1e9;
  for (let q = q0 - 1; q <= q0 + 1; q++) {
    const off = q & 1 ? .5 : 0, r = Math.round(z / DZ - off);
    const dx = x - q * DX, dz = z - (r + off) * DZ, d = dx * dx + dz * dz;
    if (d < bd) { bd = d; const i = L.index.get(key(q, r)); best = i === undefined ? -1 : i; }
  }
  return best;
}

export function rngFrom(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export const GIMMICKS = {
  none:  { name: '몸풀기',        tip: '맞다고 생각하는 곳으로 달려가요!' },
  bar:   { name: '빙글빙글 막대', tip: '막대가 오면 뛰어넘어요!' },
  ice:   { name: '미끌미끌 바닥', tip: '바닥이 미끄러워요. 미리 멈춰요!' },
  rain:  { name: '하늘에서 쿵',   tip: '동그란 그림자를 피해요!' },
  wind:  { name: '쌩쌩 바람',     tip: '바람에 밀리지 않게 버텨요!' },
  holes: { name: '구멍 난 바닥',  tip: '흔들리는 바닥에서 비켜요!' },
  night: { name: '깜깜한 밤',     tip: '빛나는 바닥을 보고 찾아가요!' },
};

let holeKey = null, holeSet = new Set();
export function holesOf(rd) {
  const L = layoutOf(rd), k = rd.seed + ':' + L.n; if (k === holeKey) return holeSet;
  const r = rngFrom(rd.seed); holeSet = new Set(); holeKey = k;
  L.tiles.forEach((t, i) => { const v = r(); if (t.zone >= 0 && t.d > 1.2 && v < .2) holeSet.add(i); });
  return holeSet;
}
export const HOLE_WARN = 1800, HOLE_OPEN = 3400;

// 바닥이 떨어지기 시작하는 시각 (안 떨어지면 Infinity)
export function fallTime(i, rd) {
  if (!rd || rd.phase === 'lobby' || rd.phase === 'intro' || rd.phase === 'think' || rd.phase === 'end') return Infinity;
  const L = layoutOf(rd), t = L.tiles[i];
  let f = Infinity;
  if (rd.gimmick === 'holes' && holesOf(rd).has(i)) f = rd.decideAt + HOLE_OPEN + t.h * 500;
  if (t.zone < 0) f = Math.min(f, rd.lockAt + t.h * 180);
  else if (rd.phase === 'reveal' && t.zone !== rd.answer) f = Math.min(f, rd.revealAt + 120 + (L.R - t.d) * 95 + t.h * 380);
  return f;
}
export const solidAt = (i, rd, now) => i >= 0 && now < fallTime(i, rd);

// 회전 막대: 섬마다 하나씩
export function barAngle(rd, now, k) {
  const t = Math.max(0, now - rd.decideAt) / 1000, sp = 1.15 + (rd.seed % 5) * .07;
  return (k % 2 ? 1 : -1) * (t * sp + t * t * .018) + k * 1.3;
}
export const barOn = (rd, now) => rd && rd.gimmick === 'bar' && rd.phase === 'decide' && now > rd.decideAt + 900;

// 하늘에서 떨어지는 것: i 번째
export const RAIN_GAP = 300, RAIN_FALL = 1500, RAIN_R = 1.7;
export function rainDrop(rd, i) {
  const L = layoutOf(rd), r = rngFrom(rd.seed * 31 + i * 977), c = L.centers[Math.floor(r() * L.n)];
  const a = r() * 6.283, d = Math.sqrt(r()) * (L.R - .9);
  return { x: c.x + Math.cos(a) * d, z: c.z + Math.sin(a) * d, land: rd.decideAt + 1500 + i * RAIN_GAP + RAIN_FALL };
}

export function windAt(rd, now) {
  if (!rd || rd.gimmick !== 'wind' || rd.phase !== 'decide') return 0;
  const t = (now - rd.decideAt) / 1000;
  return Math.sin(t * .95 + (rd.seed % 7)) * Math.min(1, Math.max(0, t - .6));
}

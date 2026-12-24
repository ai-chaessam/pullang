// 말랑 카트: 노을 화산섬을 도는 경주. 서버와 화면이 똑같은 계산을 쓴다.
// 자리는 x, z 대신 길을 따라 잰다.  s = 달린 거리(바퀴가 쌓인다), u = 길 가운데에서 오른쪽으로 벗어난 거리, q = 길 방향에서 오른쪽으로 튼 각도
import { rngFrom } from './layout.js';
export const RUN = 50000, READY = 3200, TAIL = 10000;            // 아무리 길어도 끝나는 시간(셋 세기 포함), 셋 세는 시간, 1등이 들어온 뒤 기다려 주는 시간
export const MAXFUEL = 4, FILL = [2.6, 1.5];       // 부스터를 담는 칸, 드리프트로 한 칸을 채우는 시간(틀렸을 때, 맞혔을 때)
export const N = 800, WALL = 8.3, LANE = 7.2, G = 24, BASE = 23, FAST = 34, ROCKET = 42, FULL = [.75, 1.6];      // 길을 나눈 수, 벽까지 거리, 길 너비의 반, 당기는 힘, 빠르기 셋, 드리프트가 차는 시간
const PTS = [[-40, 2.4, 118], [0, 2.4, 114], [46, 2.6, 106], [86, 3, 87], [110, 4, 56], [112, 6, 20], [97, 8.5, -10], [70, 11, -27], [59, 14, -52], [66, 17, -80], [46, 20, -106], [12, 22, -110], [-14, 23, -98], [-42, 24, -90], [-74, 25, -100], [-105, 25.4, -88], [-121, 25.4, -58], [-123, 19.6, -24], [-116, 14, 6], [-92, 11.5, 25], [-64, 9.5, 31], [-46, 7.6, 52], [-60, 5.6, 72], [-88, 4.2, 77], [-112, 3.1, 92], [-110, 2.6, 114], [-82, 2.4, 124]];
const cr = (a, b, c, d, t) => .5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3);
function even(d) { const m = d.length, a = [0]; for (let i = 0; i < m; i++) { const p = d[i], q = d[(i + 1) % m]; a.push(a[i] + Math.hypot(q[0] - p[0], q[2] - p[2])); } const o = []; let j = 0; for (let i = 0; i < N; i++) { const s = a[m] * i / N; while (a[j + 1] < s) j++; const t = (s - a[j]) / (a[j + 1] - a[j] || 1), q = d[(j + 1) % m]; o.push(d[j].map((v, k) => v + (q[k] - v) * t)); } return [o, a[m]]; }
const soft = (l, n) => { for (; n--;) l = l.map((v, i) => (l[(i + N - 1) % N] + 2 * v + l[(i + 1) % N]) / 4); return l; };
let line = []; PTS.forEach((_, i) => { const P = [-1, 0, 1, 2].map(k => PTS[(i + k + PTS.length) % PTS.length]); for (let j = 0; j < 60; j++) line.push([0, 1, 2].map(k => cr(...P.map(p => p[k]), j / 60))); });
let [P, L] = even(line); for (let r = 0; r < 60; r++) P = P.map((q, i) => q.map((v, k) => (P[(i + N - 1) % N][k] + 2 * v + P[(i + 1) % N][k]) / 4)); [P, L] = even(P);
export { L }; const DS = L / N, mod = s => ((s % L) + L) % L; export const lap = mod;
export const LINE = 12.3, GOAL = L * 2 + LINE;      // 출발 문이 선 곳. 한 바퀴를 돌아 이 문을 다시 지나면 골인 (모두 L 을 조금 지난 곳에서 출발한다)
// 점마다: 방향(이어진 각도), 굽은 정도(오른쪽으로 굽으면 +), 기울기, 옆으로 누운 정도
const H = P.map((_, i) => { const a = P[(i + N - 1) % N], b = P[(i + 1) % N]; return Math.atan2(b[0] - a[0], b[2] - a[2]); }); for (let i = 1; i < N; i++) { while (H[i] - H[i - 1] > Math.PI) H[i] -= 2 * Math.PI; while (H[i] - H[i - 1] < -Math.PI) H[i] += 2 * Math.PI; } const TURN = Math.round((H[N - 1] - H[0]) / 6.2832) * 2 * Math.PI;
const K = soft(H.map((h, i) => { let e = H[(i + 2) % N] - H[(i + N - 2) % N]; e = Math.atan2(Math.sin(e), Math.cos(e)); return -e / (4 * DS); }), 24), BANK = soft(K.map(k => Math.max(-.17, Math.min(.17, k * 5.2))), 30);
// ---- 길 위의 것들
export const GAP = [566, 586], RAMP = 13;          // 끊어진 다리, 그 앞의 오르막
export const HUMPS = [{ s: 74, l: 7, h: 1.25 }];                 // 모래 언덕
const BUMPS = [34, 128, 176, 226, 392, 452, 626, 662, 752].map(s => ({ s, l: 4.2, h: .95 }));                       // 젤리 언덕(특별 규칙)
export const humpsOf = rd => rd?.gimmick === 'bump' && rd.phase === 'run' ? [...HUMPS, ...BUMPS] : HUMPS;
const PADS = [[112, 3.6], [206, -3.4], [357, -3], [430, 3.2], [500, -3.6], [646, 0], [742, 3.2], [856, -3]], MORE = [[24, -3.5], [48, 3.5], [150, -3.6], [252, 3.2], [298, -3], [402, 0], [470, 3.4], [616, -3.4], [672, 3.2], [770, -3.2]];
export const padsOf = rd => rd?.gimmick === 'pads' && rd.phase === 'run' ? [...PADS, ...MORE] : PADS; export const PADW = 1.9, PADL = 3.4;
const ROWS = [58, 160, 278, 378, 516, 652, 758], FEAST = [18, 104, 216, 330, 440, 606, 838]; export const SLOT = [-5.6, -2.8, 0, 2.8, 5.6];
export const rowsOf = rd => rd?.gimmick === 'feast' && rd.phase === 'run' ? [...ROWS, ...FEAST] : ROWS;
export const CAVE = [244, 338];

export const KART_GIMMICKS = {
  none:  { name: '몸풀기',        tip: '앞 카트 바로 뒤에 붙으면 바람을 타고 튀어 나가요!' },
  ash:   { name: '화산재 구름',    tip: '앞이 뿌예요. 길가의 불빛을 따라가요!' },
  rock:  { name: '콜록콜록 화산',  tip: '용암 방울이 떨어져요. 바닥의 동그라미를 피해요!' },
  pads:  { name: '부스터 길',      tip: '빠른 발판이 두 배로 늘었어요. 콕콕 밟고 가요!' },
  bump:  { name: '젤리 언덕',      tip: '통통 튀어 오를 때 드리프트를 누르면 재주를 넘어요!' },
  feast: { name: '아이템 잔치',    tip: '아이템 방울이 두 배로 떠다녀요!' },
};
export const ITEMS = { goo: '끈적 젤리', splash: '물풍선', shield: '방울 방패', fuel: '부스터 두 칸', rocket: '젤리 로켓' };
export const KF = { BOOST: 1, SPIN: 2, ROCKET: 4, SHIELD: 8, LEFT: 32, AIR: 64, RIGHT: 256, GOO: 512 }, KSENT = 879;          // 기기가 알리는 상태 (16 유령, 128 자리 비움은 서버가 붙인다)

// 길 가운데의 자리와 방향
export function road(s, o = {}) {
  const t = mod(s) / DS, i = Math.floor(t) % N, j = (i + 1) % N, f = t - Math.floor(t), a = P[i], b = P[j]; o.x = a[0] + (b[0] - a[0]) * f; o.y = a[1] + (b[1] - a[1]) * f; o.z = a[2] + (b[2] - a[2]) * f;
  o.r = H[i] + ((j ? H[j] : H[0] + TURN) - H[i]) * f; o.k = K[i] + (K[j] - K[i]) * f; o.b = BANK[i] + (BANK[j] - BANK[i]) * f; o.p = (b[1] - a[1]) / DS; return o;
}
const T = {};
// 땅의 높이. 끊어진 곳은 아주 낮다
export function ground(s, u, rd) {
  const m = mod(s), t = m / DS, i = Math.floor(t) % N, j = (i + 1) % N, f = t - Math.floor(t); let y = P[i][1] + (P[j][1] - P[i][1]) * f - u * (BANK[i] + (BANK[j] - BANK[i]) * f);
  if (m > GAP[0] && m < GAP[1]) return -99; const r = m - GAP[0] + RAMP; if (r > 0 && r <= RAMP + .01) y += 2.6 * (r / RAMP) ** 2;
  for (const h of humpsOf(rd)) { let d = Math.abs(m - h.s); if (d > L / 2) d = L - d; if (d < h.l) y += h.h * (.5 + .5 * Math.cos(d / h.l * Math.PI)); }
  return y;
}
// 다리가 끊어진 곳에서도 이어지는 길의 높이
export const level = (s, u) => { road(s, T); return T.y - u * T.b; };
export function place(s, u, o = {}) { road(s, T); o.x = T.x - Math.cos(T.r) * u; o.z = T.z + Math.sin(T.r) * u; o.r = T.r; return o; }
// 두 자리 사이의 거리(바퀴는 세지 않는다). a 가 b 보다 앞이면 +
export const ahead = (a, b) => { let d = mod(a - b); return d > L / 2 ? d - L : d; };

// ---- 용암 방울: 길을 40미터씩 나눠 저마다 떨어진다. t < 0 은 떨어지는 중(-1 → 0), 0~1 은 바닥에서 부글부글
export const CELLS = Math.floor(L / 40), FALL = 1400, HOT = 1500; const CYCLE = 4400;
export function rock(rd, i, now) {
  if (rd.gimmick !== 'rock' || rd.phase !== 'run') return null; const q = now - rd.runAt - READY + i * 1171, n = Math.floor(q / CYCLE), e = q - n * CYCLE; if (e > FALL + HOT || now < rd.runAt + READY) return null;
  const r = rngFrom((rd.seed || 0) * 31 + i * 977 + n * 7919), s = (i + r()) * L / CELLS, u = (r() - .5) * 12; if (s > GAP[0] - 26 && s < GAP[1] + 16) return null; return { s, u, t: e < FALL ? e / FALL - 1 : (e - FALL) / HOT };
}

export const newKart = (s = L, u = 0) => ({ s, u, q: 0, v: 0, y: ground(s, u), vy: 0, ground: true, st: 0, boost: 0, fuel: 0, spin: 0, safe: 0, rocket: 0, drift: 0, dc: 0, held: false, goo: 0, big: false, trick: 0, air: 0, lost: 0, shield: 0, lag: 0, mul: 1, bump: 0, gas: 0, keen: false, done: 0, wind: 0, calm: 0, tow: 0, ev: [] });
export const rolling = (rd, now) => rd.phase === 'lobby' || (rd.phase === 'run' && now >= rd.runAt + READY && now < rd.runEnd);
export const rubber = lag => 1 + .13 * (1 - Math.exp(-Math.max(0, lag) / 110));         // 뒤처질수록 조금 빨라진다
export function hurt(b, t = 1.15) { if (b.done || b.safe > 0 || b.rocket > 0 || b.shield > 0 || b.lost > 0) return false; b.spin = t; b.safe = t + 1.6; b.drift = b.dc = b.boost = 0; b.ev.push('spin'); return true; }
export const kflags = b => (b.boost > 0 ? KF.BOOST : 0) | (b.spin > 0 ? KF.SPIN : 0) | (b.rocket > 0 ? KF.ROCKET : 0) | (b.shield > 0 ? KF.SHIELD : 0) | (b.drift < 0 ? KF.LEFT : b.drift > 0 ? KF.RIGHT : 0) | (b.ground ? 0 : KF.AIR) | (b.goo > 0 ? KF.GOO : 0);

// 카트를 dt 초만큼 움직인다. inp: { x 좌우, hold 드리프트를 누르고 있음, dash 부스터 }
export function ride(b, inp, rd, now, dt) {
  for (const k of ['boost', 'spin', 'safe', 'goo', 'shield', 'bump', 'trick', 'calm']) if (b[k] > 0) b[k] -= dt;
  if (b.lost > 0) { b.lost -= dt; if (b.lost <= 0) { b.s = Math.floor(b.s / L) * L + GAP[1] + 7; b.u = 0; b.q = 0; b.v = 14; b.y = ground(b.s, 0, rd) + 5; b.vy = 0; b.safe = 2; b.ev.push('back'); } return; }
  const go = rolling(rd, now), press = inp.hold && !b.held; b.held = !!inp.hold; road(b.s, T); const k = T.k;
  let x = go && b.spin <= 0 ? Math.max(-1, Math.min(1, inp.x || 0)) : 0;
  if (go && inp.dash && b.fuel > 0 && b.spin <= 0 && b.boost < .9) { b.fuel--; b.boost = 1.5; b.ev.push('boost'); }
  // 드리프트: 꾹 누르고 돌면 차오르고, 떼면 튀어 나간다
  if (go && b.spin <= 0 && press && b.ground && Math.abs(x) > .25 && b.v > 13) { b.drift = Math.sign(x); b.dc = 0; b.vy = 3.2; b.y += .05; b.ground = false; b.big = false; b.ev.push('hop'); }
  if (press && !b.ground && b.big && b.trick <= 0) { b.trick = .5; b.tricked = true; b.ev.push('trick'); }
  if (b.drift && (!inp.hold || b.v < 9 || b.spin > 0 || !go)) { if (go && b.spin <= 0 && b.dc > FULL[0]) { b.boost = Math.max(b.boost, b.dc > FULL[1] ? 1.6 : .85); b.ev.push(b.dc > FULL[1] ? 'mini2' : 'mini'); } b.drift = 0; b.dc = 0; }
  if (b.drift && b.ground) {
    const f = .35 + .5 * Math.min(1, Math.abs(k) * 40) + .35 * Math.max(0, x * b.drift); b.dc += dt * f;
    if (b.fuel < MAXFUEL && (b.gas += dt * f / FILL[+!!b.keen]) >= 1) { b.gas = 0; b.fuel++; b.ev.push('tank'); }       // 부스터 게이지: 굽은 길에서 안쪽으로 파고들수록 빨리 찬다
  }
  b.st += (x - b.st) * Math.min(1, dt * 11);
  // 빠르기
  let top = BASE * b.mul * (go ? rubber(b.lag) : 1); if (b.wind > 0) top *= 1 + .08 * b.wind; if (b.drift) top *= .97; if (Math.abs(b.u) > LANE) top *= .8; if (b.boost > 0) top = Math.max(top, FAST * (b.mul > 1 ? 1 : .5 + b.mul / 2)); if (b.goo > 0) top *= .5; if (b.spin > 0) top = 4; if (b.rocket > 0) { b.rocket -= dt; top = ROCKET; if (b.rocket <= 0) b.boost = .6; } if (!go) top = 0;
  b.v += (top - b.v) * Math.min(1, dt * (b.v > top ? (b.spin > 0 ? 3.4 : b.goo > 0 ? 5 : go ? 1.5 : 2.4) : b.boost > 0 || b.rocket > 0 ? 4.5 : 1.7)); if (!go && b.v < .15) b.v = 0;
  // 방향: 길이 굽은 만큼 절반쯤은 저절로 따라 돈다
  const ds0 = b.v * Math.cos(b.q) / Math.max(.45, 1 - k * b.u), quick = Math.min(1, b.v / 12); let w = b.st * 1.2 * quick + k * ds0 * .58; if (b.drift) w = k * ds0 + b.drift * (.65 * b.st * b.drift - .18) - b.q * 1.5;      // 드리프트하면 길에 착 붙어 돈다: 안쪽을 누르면 파고들고, 놓으면 바깥으로 흐른다
  if (b.rocket > 0) { w = k * ds0; b.q -= b.q * Math.min(1, dt * 5); b.u -= b.u * Math.min(1, dt * 1.4); } else if (Math.abs(x) < .1 && !b.drift) b.q -= b.q * Math.min(1, dt * 1.7);
  b.q = Math.max(-.95, Math.min(.95, b.q + (w - k * ds0) * dt));
  const g0 = b.ground ? ground(b.s, b.u, rd) : 0, s0 = b.s; b.s += b.v * Math.cos(b.q) / Math.max(.45, 1 - k * b.u) * dt; b.u += b.v * Math.sin(b.q) * dt;
  if (Math.abs(b.u) > WALL) { const e = Math.sign(b.u), hit = b.q * e; b.u = e * WALL; if (hit > 0) { if (hit > .3 && b.bump <= 0) { b.v *= 1 - Math.min(.32, hit * .4); b.bump = .35; b.ev.push('wall'); b.q = -e * .12; b.drift = 0; b.dc = 0; } else b.q = -e * .02; } }
  // 오르내리기와 뛰기
  let g = ground(b.s, b.u, rd); b.vy -= G * dt; const y = b.y + b.vy * dt;
  if (g > -50 && (y <= g || (b.ground && y - g < .14)) && (b.ground || y > g - 1.6)) {
    if (!b.ground) { b.ev.push(b.big ? 'land' : 'touch'); if (b.tricked) { b.boost = Math.max(b.boost, .8); b.ev.push('mini'); } b.tricked = false; b.big = false; b.vy = 0; }
    else b.vy = Math.min(15, (g - g0) / dt); b.y = g; b.ground = true; b.air = 0;
  } else { if (b.ground) b.big = b.vy > 2.5 || g < -50; b.ground = false; b.y = y; b.air += dt; }
  if (b.y < road(b.s, T).y - 9) { b.lost = 1.1; b.drift = 0; b.dc = 0; b.ev.push('fall'); return; }
  if (!go || b.spin > 0) return;
  // 밟은 것들
  const m = mod(b.s), m0 = mod(s0); if (b.ground) for (const [s, u] of padsOf(rd)) if (Math.abs(ahead(b.s, s)) < PADL && Math.abs(b.u - u) < PADW + .5 && b.pad !== s) { b.pad = s; b.padT = now; b.boost = Math.max(b.boost, .95); b.ev.push('pad'); } if (b.pad && now - b.padT > 700) b.pad = 0;
  if (m > GAP[0] - RAMP && m < GAP[0] && b.ground && !b.ramp) { b.ramp = true; b.boost = Math.max(b.boost, .9); b.v = Math.max(b.v, 27); b.ev.push('pad'); } else if (m > GAP[1] || m < GAP[0] - RAMP) b.ramp = false;
  if (rd.gimmick === 'rock') for (let c = 0, i = Math.floor(m / L * CELLS); c < 3; c++) { const o = rock(rd, (i + c - 1 + CELLS) % CELLS, now); if (o && o.t >= -.04 && Math.hypot(ahead(b.s, o.s), b.u - o.u) < (o.t < .12 ? 2.9 : 1.9) && b.y - g < 1.5) hurt(b); }
}
// 카트끼리 부딪치기. l = [{ id, s, u, y, f }, …]
export function crash(b, id, l, now) {
  if (b.lost > 0 || b.rocket > 0) return null; let hit = null;
  for (const o of l) { if (o.id === id || !o.done !== !b.done || o.f & 128) continue;      // 골인한 카트와 아직 달리는 카트는 서로 지나간다
    const ds = ahead(b.s, o.s), du = b.u - o.u; if (Math.abs(ds) > 2.5 || Math.abs(du) > 1.9 || Math.abs(b.y - o.y) > 1.4) continue; if (o.f & KF.ROCKET) { if (hurt(b, .9)) hit = o; continue; } const e = du || (id > o.id ? .1 : -.1), push = (1.9 - Math.abs(du)) * .5; b.u = Math.max(-WALL, Math.min(WALL, b.u + Math.sign(e) * push * .6)); b.q += Math.sign(e) * .05; if (ds < 0) b.v *= .99; if (b.bump <= 0) { b.bump = .4; b.ev.push('bonk'); hit = o; } }
  return hit;
}

// 바람 타기: 바로 앞 카트의 뒤에 붙어 달리면 바람이 모이고(b.wind 0 → 1), 다 모이면 튀어 나간다. l 은 crash 와 같은 목록, b.tow 는 끌어 주는 카트의 번호
export const WIND = { near: 2.6, far: 16, wide: 2, time: 1.1, boost: 1.3, rest: 1.8 };
export function draft(b, id, l, dt) {
  let o = null, best = WIND.far; if (b.v > 14 && b.spin <= 0 && b.goo <= 0 && b.rocket <= 0 && b.lost <= 0 && b.boost <= 0 && !(b.calm > 0) && !b.done) for (const q of l) { const d = ahead(q.s, b.s); if (q.id !== id && !q.done && !(q.f & 128) && d > WIND.near && d < best && Math.abs(q.u - b.u) < WIND.wide && Math.abs(q.y - b.y) < 3) { best = d; o = q; } }
  b.tow = o ? o.id : 0; if (!o) { b.wind = Math.max(0, b.wind - dt * 1.4); return; }
  b.wind += dt / WIND.time; if (b.wind >= 1) { b.wind = 0; b.tow = 0; b.calm = WIND.rest; b.boost = Math.max(b.boost, WIND.boost); b.ev.push('wind'); }
}

// ---- 순위와 줄 세우기
// 결승선을 지난 차례(fin 은 지난 시각), 못 지났으면 앞선 차례
export const byFin = (fin, id, at) => (a, b) => { const p = fin?.[id(a)] || 0, q = fin?.[id(b)] || 0; return p && q ? p - q : p ? -1 : q ? 1 : at(b) - at(a); };
export const ranked = (ps, fin) => [...ps].sort(byFin(fin, p => p.id, p => p.x));
export const COLS = [-4.8, -1.6, 1.6, 4.8], ROWGAP = 4.4;
// 앞선 차례대로 네 줄로 세운다. 맨 앞은 제자리, 뒤처진 카트는 바짝 당겨 온다
export function grid(n, base) {
  const back = Math.ceil(n / 4) * ROWGAP + 4, m = mod(base); if (m > GAP[0] - RAMP - 34 && m < GAP[1] + 22 + back) base += GAP[1] + 22 + back - m;
  return Array.from({ length: n }, (_, i) => [base - Math.floor(i / 4) * ROWGAP - (i % 4) * .9, COLS[[1, 2, 0, 3][i % 4]]]);
}
export const START = () => L + 8;
export const startSpot = () => [L + 6 - Math.random() * 34, (Math.random() - .5) * 11];
export const points = (rank, n) => n < 2 ? 50 : Math.round(10 + 9 * (n - rank) / (n - 1)) * 10 - 90;     // 1등 100점 … 꼴찌 10점

// ---- 아이템: 앞선 카트는 지키는 것, 뒤처진 카트는 따라잡는 것이 잘 나온다. f = 0 맨 앞, 1 맨 뒤
const ODDS = { goo: [5, 1.5, .3], shield: [4, 1.5, .5], fuel: [2, 3, 3], splash: [0, 4, 3], rocket: [0, .3, 3.4] };
export function roll(f, r = Math.random()) { const w = Object.entries(ODDS).map(([k, [a, b, c]]) => [k, f < .5 ? a + (b - a) * f * 2 : b + (c - b) * (f * 2 - 1)]); let t = r * w.reduce((n, x) => n + x[1], 0); for (const [k, v] of w) if ((t -= v) < 0) return k; return 'fuel'; }
export const THROW = 1100, SHIELD = 7000;          // 물풍선이 나는 시간, 방패가 버티는 시간

// ---- 로봇 친구가 모는 법
export function pilot(b, ai, rd, now, inp, goos = [], item = null) {
  inp.dash = false; road(b.s + Math.max(5, b.v * .32), T); const k = T.k; if (now > (ai.look || 0)) {
    ai.look = now + 500 + Math.random() * 900; const m = b.s; ai.tu = Math.max(-5.5, Math.min(5.5, k * 95 + (Math.random() - .5) * 6)); let best = 34;
    if (!item) for (const s of rowsOf(rd)) { const d = ahead(s, m); if (d > 3 && d < best) { best = d; ai.tu = SLOT.reduce((a, c) => Math.abs(c - b.u) < Math.abs(a - b.u) ? c : a); } }
    if (Math.random() < ai.skill) for (const [s, u] of padsOf(rd)) { const d = ahead(s, m); if (d > 4 && d < best) { best = d; ai.tu = u; } }
    ai.slide = Math.random() < ai.skill;
  }
  let tu = ai.tu || 0; for (const o of goos) { const d = ahead(o.s, b.s); if (d > 0 && d < 16 && Math.abs(o.u - b.u) < 2.2 && ai.skill > .6) tu = o.u + (b.u > o.u || o.u < -4 ? 4 : -4); }
  if (rd.gimmick === 'rock') for (let i = 0; i < 2; i++) { const o = rock(rd, (Math.floor(mod(b.s) / L * CELLS) + i) % CELLS, now); if (o) { const d = ahead(o.s, b.s); if (d > 0 && d < 20 && Math.abs(o.u - tu) < 3.2 && ai.skill > .55) tu = o.u > 0 ? o.u - 4.4 : o.u + 4.4; } }
  const w = k * b.v * .42 + (Math.max(-.5, Math.min(.5, (tu - b.u) * .1)) - b.q) * 2.6, bend = Math.abs(k) > .021 && b.v > 15;
  inp.hold = b.drift ? Math.abs(k) > .012 && b.dc < 2.2 : bend && ai.slide && Math.sign(w) === Math.sign(k); if (!b.ground && b.big && b.air > .1 && ai.slide) inp.hold = !b.held;
  inp.x = Math.max(-1, Math.min(1, b.drift ? (((w - k * b.v * .42 + b.q * 1.5) * b.drift + .18) / .65) * b.drift : w / 1.2)); if (inp.hold && !b.drift) inp.x = Math.sign(k);
  if (b.fuel > 0 && Math.abs(k) < .02 && Math.random() < .012 + .012 * ai.skill) inp.dash = true;
}

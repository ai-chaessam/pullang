// 달나라 땅따먹기: 작은 달 위를 달려 선을 긋고, 내 땅으로 돌아오면 선 안쪽이 모두 내 땅이 된다. 서버와 화면이 똑같은 계산을 쓴다.
// 자리 (x, z) 는 달 꼭대기에서 겉을 따라 잰 거리다. 규칙은 평평한 판처럼 셈하고, 화면에 그릴 때만 둥근 달 위에 올린다(view/moon.js 의 bend).
// 땅은 한 칸 1미터짜리 바둑판이다. own 은 칸의 주인(말랑이 번호), line 은 지금 그어져 있는 선의 주인이다.
import { rngFrom } from './layout.js';
export const RUN = 36000, READY = 1200, FLY = 1000, CALM = 2500, SAFE = 2500;      // 노는 시간, 준비 시간, 둥지로 날아가는 시간, 보호막이 깨진 뒤와 둥지에 온 뒤 안전한 시간
export const SIZE = [22, 29, 36], sizeFor = n => n <= 7 ? 0 : n <= 16 ? 1 : 2, NEST = 2.3;      // 노는 곳의 둘레, 처음 땅의 둘레
export const MOON_GIMMICKS = {
  none:  { name: '몸풀기',      tip: '내 땅에서 나가 한 바퀴 돌아오면 안쪽이 모두 내 땅!' },
  star:  { name: '별똥별',      tip: '별똥별이 떨어진 자리는 빈 땅이 돼요. 동그라미를 피해요!' },
  gold:  { name: '황금 별',     tip: '황금 별이 있는 땅을 차지하면 5점씩 더 받아요!' },
  sweep: { name: '청소 로봇',   tip: '청소 로봇이 땅을 지우며 다녀요. 선에 닿으면 끊겨요!' },
  dark:  { name: '달그림자',    tip: '달이 어두워졌어요. 내 둘레와 빛나는 땅만 보여요!' },
  fast:  { name: '로켓 신발',   tip: '모두 훨씬 빨리 달려요. 크게 돌아 봐요!' },
};
export const gim = rd => rd && Object.hasOwn(MOON_GIMMICKS, rd.gimmick) && rd.phase === 'run' ? rd.gimmick : 'none';

// ---- 바둑판
const made = new Map();
export function gridOf(size) {
  let G = made.get(size); if (G) return G; const R = SIZE[size] ?? SIZE[2], c = Math.ceil(R), N = 2 * c + 1, on = new Uint8Array(N * N), list = [];
  for (let i = 0; i < N * N; i++) if (Math.hypot(i % N - c, (i / N | 0) - c) <= R - .2) { on[i] = 1; list.push(i); } G = { R, c, N, n: N * N, on, list }; made.set(size, G); return G;
}
export const cellAt = (G, x, z) => { const i = Math.round(x) + G.c, j = Math.round(z) + G.c; return i < 0 || j < 0 || i >= G.N || j >= G.N ? -1 : G.on[j * G.N + i] ? j * G.N + i : -1; };
export const mid = (G, i) => [i % G.N - G.c, (i / G.N | 0) - G.c];
export const touch = (G, a, b) => Math.abs(a % G.N - b % G.N) + Math.abs((a / G.N | 0) - (b / G.N | 0)) === 1;
// 지나간 칸들. 비스듬히 넘어가도 옆 칸을 하나 끼워 빈틈이 없게 한다 (그래야 선을 몰래 못 넘는다).  t = { at: 마지막 칸, x, z }
export function walk(G, t, x, z) {
  const out = []; if (!(t.at >= 0) || Math.hypot(x - t.x, z - t.z) > 6) { t.at = cellAt(G, x, z); t.x = x; t.z = z; return t.at >= 0 ? [t.at] : out; }
  const d = Math.hypot(x - t.x, z - t.z), n = Math.max(1, Math.ceil(d / .2)); for (let k = 1; k <= n; k++) {
    const px = t.x + (x - t.x) * k / n, pz = t.z + (z - t.z) * k / n, i = cellAt(G, px, pz); if (i < 0 || i === t.at) continue;
    if (!touch(G, i, t.at)) { const [ax, az] = mid(G, t.at), [bx, bz] = mid(G, i), a = cellAt(G, ax, bz), b = cellAt(G, bx, az), da = Math.hypot(px - ax, pz - bz), db = Math.hypot(px - bx, pz - az), m = a < 0 ? b : b < 0 || da < db ? a : b; if (m >= 0) out.push(m); } out.push(i); t.at = i;
  } t.x = x; t.z = z; return out;
}
// id 의 땅과 선 way(칸 목록)로 둘러싸인 칸을 모두 찾는다 (선이 지나간 칸도 함께). 바깥에서 물을 부어 안 닿는 곳이 안쪽이다
const wet = new Uint8Array(75 * 75), pile = new Int32Array(75 * 75);
export function enclose(G, own, way, id) {
  const { N, n } = G; wet.fill(0, 0, n); for (const i of way) wet[i] = 2; let p = 0; pile[p++] = 0; wet[0] = 1; const dry = i => own[i] !== id;
  while (p) { const i = pile[--p], x = i % N; if (x > 0 && !wet[i - 1] && dry(i - 1)) { wet[i - 1] = 1; pile[p++] = i - 1; } if (x < N - 1 && !wet[i + 1] && dry(i + 1)) { wet[i + 1] = 1; pile[p++] = i + 1; } if (i >= N && !wet[i - N] && dry(i - N)) { wet[i - N] = 1; pile[p++] = i - N; } if (i + N < n && !wet[i + N] && dry(i + N)) { wet[i + N] = 1; pile[p++] = i + N; } }
  const l = []; for (const i of G.list) if (wet[i] !== 1 && own[i] !== id) l.push(i); return l;
}
export const disc = (G, x, z, r) => { const l = []; for (let j = Math.ceil(z - r); j <= z + r; j++) for (let i = Math.ceil(x - r); i <= x + r; i++) if (Math.hypot(i - x, j - z) <= r) { const c = cellAt(G, i, j); if (c >= 0) l.push(c); } return l; };
// 보내기 좋게 줄이기: 칸 목록은 [처음, 이어진 수, …], 판 전체는 [주인, 이어진 수, …]
export const pack = l => { const o = []; for (const i of [...l].sort((a, b) => a - b)) if (o.length && o.at(-2) + o.at(-1) === i) o[o.length - 1]++; else o.push(i, 1); return o; };
export const unpack = o => { const l = []; for (let i = 0; i + 1 < o.length; i += 2) for (let k = 0; k < o[i + 1]; k++) l.push(o[i] + k); return l; };
export const packAll = (G, own) => { const o = []; for (const i of G.list) if (o.length && o.at(-2) === own[i]) o[o.length - 1]++; else o.push(own[i], 1); return o; };
export const unpackAll = (G, o) => { const own = new Uint16Array(G.n); let k = 0; for (let i = 0; i + 1 < o.length; i += 2) for (let j = 0; j < o[i + 1] && k < G.list.length; j++) own[G.list[k++]] = o[i]; return own; };
export const tally = (G, own) => { const m = new Map(); for (const i of G.list) if (own[i]) m.set(own[i], (m.get(own[i]) || 0) + 1); return m; };
export const share = (G, n) => Math.round(n / G.list.length * 1000) / 10;
// 점수: 이번에 새로 차지한 땅(한 사람 몫만큼이면 20점, 최고 50점), 끊은 선 5점씩(최고 20점), 황금 별 5점씩(최고 30점), 땅이 가장 넓으면 20점
export const points = (got, fair, cuts, gold, king) => Math.min(50, Math.round(got / Math.max(1, fair) * 20)) + Math.min(4, cuts) * 5 + Math.min(6, gold) * 5 + (king ? 20 : 0);

// ---- 장애물
// 별똥별: [{ i, x, z, at: 떨어지는 때(시작부터 ms), r }]
const MARK = 2300, HOLE = 3.1; export { MARK };
const seeds = new Map(), keep = (k, f) => { let v = seeds.get(k); if (!v) { if (seeds.size > 12) seeds.clear(); seeds.set(k, v = f()); } return v; };
export const stars = rd => keep(`s${rd.seed}:${rd.size}`, () => { const r = rngFrom(rd.seed + 11), R = SIZE[rd.size], l = []; for (let k = 0, at = 5200; at < RUN - 2500; k++, at += 3300) for (let j = 0; j <= rd.size; j++) { const a = r() * 6.2832, d = Math.sqrt(r()) * (R - 2.5); l.push({ i: l.length, x: Math.sin(a) * d, z: Math.cos(a) * d, at: at + j * 650, r: HOLE }); } return l; });
// 황금 별: j 번째 자리에 k 번째로 나온 별
export const golds = rd => [6, 9, 13][rd.size], goldAt = (rd, j, k) => { const r = rngFrom(rd.seed * 3 + j * 97 + k * 1009 + 5); for (let n = 0; n < 4; n++) r(); const R = SIZE[rd.size], a = r() * 6.2832, d = Math.sqrt(r()) * (R - 2.5); return [Math.round(Math.sin(a) * d), Math.round(Math.cos(a) * d)]; };
// 청소 로봇: 달을 구불구불 돌아다닌다
export const sweeps = rd => gim(rd) === 'sweep' ? rd.size + 1 : 0, BOT = 1.35;
export function sweepAt(rd, i, now) { const t = Math.max(0, now - rd.runAt - READY) / 1000, R = SIZE[rd.size] - 2.2, p = rd.seed % 628 / 100 + i * 2.1, w = 3.6 / R, f = u => { const d = R * (.52 + .46 * Math.sin(u * 1.37 + p * 1.7)), a = u + p + .5 * Math.sin(u * .83 + p); return [Math.sin(a) * d, Math.cos(a) * d]; }, u = t * w * (i % 2 ? -1 : 1), [x, z] = f(u), [nx, nz] = f(u + (i % 2 ? -.02 : .02)); return { x, z, r: Math.atan2(nx - x, nz - z) }; }

// ---- 자리 잡기
export const nests = (size, n) => { const R = SIZE[size] - 3.2, l = []; for (let i = 0; i < n; i++) { const d = n < 4 ? R * .55 : R * Math.sqrt((i + .5) / n), a = i * 2.39996; l.push([Math.round(Math.sin(a) * d), Math.round(Math.cos(a) * d)]); } return l; };
export const startSpot = rd => { const a = Math.random() * 6.2832, d = 2 + Math.sqrt(Math.random()) * (SIZE[rd?.size] ?? 21) * .4; return [Math.sin(a) * d, Math.cos(a) * d]; }, giftSpot = startSpot, sideAt = () => -1;
// 빈 땅이 많고 남의 둥지에서 먼 곳
export function freeSpot(G, own, who = []) { let best = [0, 0], bs = -1e9; for (let n = 0; n < 30; n++) { const a = Math.random() * 6.2832, d = Math.sqrt(Math.random()) * (G.R - 3.5), x = Math.round(Math.sin(a) * d), z = Math.round(Math.cos(a) * d); let s = Math.min(8, ...who.map(o => Math.hypot(o[0] - x, o[1] - z))); for (const i of disc(G, x, z, NEST)) if (!own[i]) s += .4; if (s > bs) { bs = s; best = [x, z]; } } return best; }
// 내 땅 가운데 깊숙한 자리. 둥지가 아직 내 땅이면 둥지로 간다
export function home(G, own, id, nest) { if (nest) { const i = cellAt(G, ...nest); if (i >= 0 && own[i] === id) return nest; } let best = null, bs = -1; for (const i of G.list) { if (own[i] !== id) continue; let s = Math.random(); for (const q of [i - 1, i + 1, i - G.N, i + G.N, i - G.N - 1, i - G.N + 1, i + G.N - 1, i + G.N + 1]) if (own[q] === id) s++; if (s > bs) { bs = s; best = i; } } return best === null ? null : mid(G, best); }

// ---- 움직이기.  b.keen 문제를 맞혔다, b.fly 둥지로 날아가는 중 { x0, z0, x, z, t }
export const speed = (b, rd) => rd.phase === 'run' ? (b.keen ? 1.36 : 1.2) * (gim(rd) === 'fast' ? 1.32 : 1) : 1;
export function soar(b, x, z) { Object.assign(b, { fly: { x0: b.x, z0: b.z, x, z, t: 0 }, vx: 0, vy: 0, vz: 0, dashT: 0, ground: false, trk: null }); b.ev.push('leap'); }
export function pre(b, inp, rd, now, dt) {
  if (b.fly) { const f = b.fly, u = f.t = Math.min(1, f.t + dt * 1000 / FLY), e = u * u * (3 - 2 * u); b.x = f.x0 + (f.x - f.x0) * e; b.z = f.z0 + (f.z - f.z0) * e; b.y = Math.sin(u * Math.PI) * (3 + Math.hypot(f.x - f.x0, f.z - f.z0) * .16); b.r += dt * 11; b.vx = b.vy = b.vz = 0; b.ground = false; if (u >= 1) { b.fly = null; b.y = 0; b.ground = true; b.ev.push('boing'); } return null; }
  if (rd.phase === 'run' && now < rd.runAt + READY) return { ...inp, x: 0, z: 0, jump: false, dash: false };
  return { ...inp, sp: speed(b, rd), g: 13 };
}
export function post(b, rd, now) {
  const was = b.ground, M = (SIZE[rd.size] ?? 21) - .75, d = Math.hypot(b.x, b.z); if (d > M) { const nx = b.x / d, nz = b.z / d, v = b.vx * nx + b.vz * nz; b.x = nx * M; b.z = nz * M; if (v > 0) { b.vx -= nx * v; b.vz -= nz * v; } }
  for (let i = sweeps(rd) - 1; i >= 0; i--) { const o = sweepAt(rd, i, now), dx = b.x - o.x, dz = b.z - o.z, q = Math.hypot(dx, dz) || .001; if (q < BOT + .55 && b.y < 1.3) { b.x = o.x + dx / q * (BOT + .56); b.z = o.z + dz / q * (BOT + .56); b.vx = dx / q * 8; b.vz = dz / q * 8; b.vy = 4.5; b.y = Math.max(b.y, .03); b.ground = false; b.dashT = 0; if (!(now < (b.bump || 0))) b.ev.push('bonk'); b.bump = now + 500; } }
  if (b.y <= 0 && b.vy <= 0) { if (!was && b.vy < -2.5) b.ev.push('land'); b.y = 0; b.vy = 0; b.ground = true; } else if (b.y > .02) b.ground = false;
}
export function respawnMoon(b, rd) { const [x, z] = startSpot(rd); Object.assign(b, { x, z, y: 5, vx: 0, vy: 0, vz: 0, swim: false, ground: false, frozen: 0, dashT: 0, fly: null, trk: null }); b.ev.push('respawn'); }

// ---- 로봇 친구가 노는 법. rd.land = { G, own, line, paths }, rd.me = 나, rd.who = 모두
export function plan(ai, rd) { [ai.tx, ai.tz] = rd.me?.nest || startSpot(rd); ai.tx += (Math.random() - .5) * 5; ai.tz += (Math.random() - .5) * 5; }
const nearOwn = (G, own, id, x, z) => { let b = -1, bd = 1e9; for (const i of G.list) if (own[i] === id) { const d = Math.hypot(i % G.N - G.c - x, (i / G.N | 0) - G.c - z); if (d < bd) { bd = d; b = i; } } return [b, bd]; };
export function drive(b, ai, rd, now, inp) {
  roam(b, ai, rd, now, inp); if (!rd.kind?.size || rd.phase !== 'run' || !rd.land || b.fly || !(inp.x || inp.z)) return;
  // 사람 친구의 선은 웬만하면 비켜 간다. 갇히지 않게 한 번에 1.2초까지만
  const { G, line } = rd.land, q = Math.hypot(inp.x, inp.z), hot = [.9, 1.9].some(d => { const i = cellAt(G, b.x + inp.x / q * d, b.z + inp.z / q * d); return i >= 0 && rd.kind.has(line[i]); }); if (!hot) return;
  if (now > (ai.shy || 0) + 2600) { ai.shy = now; ai.nice = Math.random() < .86; ai.veer = Math.random() < .5 ? 1 : -1; } if (!ai.nice || now > ai.shy + 1200) return;
  inp.dash = false; ai.prey = -1; for (const a of [1, -1, 1.8, -1.8, 2.6, -2.6, 3.14]) { const c = Math.cos(a * ai.veer), n = Math.sin(a * ai.veer), x = inp.x * c - inp.z * n, z = inp.x * n + inp.z * c; if ([.9, 1.9].every(d => { const i = cellAt(G, b.x + x / q * d, b.z + z / q * d); return i >= 0 && !rd.kind.has(line[i]); })) { inp.x = x; inp.z = z; return; } } inp.x = inp.z = 0;
}
function roam(b, ai, rd, now, inp) {
  inp.jump = inp.dash = false; inp.x = inp.z = 0; if (rd.phase === 'rest' || rd.phase === 'reveal') { if (rd.phase === 'reveal' && Math.random() < .02) inp.jump = true; return; }
  const to = (x, z, v) => { const dx = x - b.x, dz = z - b.z, d = Math.hypot(dx, dz); if (d > .3) { inp.x = dx / d * v; inp.z = dz / d * v; } return d; };
  if (rd.phase !== 'run' || !rd.land) { if (to(ai.tx ?? 0, ai.tz ?? 0, .6) < .8 && Math.random() < .01) inp.jump = true; return; } if (b.fly || now < rd.runAt + READY + (1 - ai.skill) * 900) { ai.way = null; return; }
  const { G, own, line, paths } = rd.land, id = rd.me.id, at = cellAt(G, b.x, b.z), my = paths.get(id) || [], out = my.length > 0, v = .68 + ai.skill * .18;
  // 내 선 가까이에 남이 오면 서둘러 돌아간다
  if (out && now > (ai.peek || 0)) { ai.peek = now + 260 + (1 - ai.skill) * 500; let d = 99; for (const o of rd.who) if (o.id !== id && !o.gone) for (let k = 0; k < my.length; k += 2) { const [x, z] = mid(G, my[k]); d = Math.min(d, Math.hypot(o.x - x, o.z - z)); } const [h, hd] = nearOwn(G, own, id, b.x, b.z); ai.home = h; if (d < 2.5 + ai.skill * 3 && hd < 12 && Math.random() < ai.skill) ai.way = null; if (my.length > 16 + ai.skill * 22) ai.way = null; }
  if (out && !ai.way) { const h = ai.home >= 0 && own[ai.home] === id ? ai.home : nearOwn(G, own, id, b.x, b.z)[0]; ai.home = h; if (h < 0) { to(0, 0, v); return; } to(...mid(G, h), v); return; }
  // 가까이에 남의 선이 있으면 가끔 끊으러 간다
  if (now > (ai.look || 0)) { ai.look = now + 700 + Math.random() * 900; ai.prey = -1; if (Math.random() < ai.skill * .5) { let bd = out ? 3.5 : 6.5; for (const [o, l] of paths) { if (o === id || (rd.kind?.has(o) && Math.random() < .8)) continue; for (let k = 0; k < l.length; k += 2) { const [x, z] = mid(G, l[k]), d = Math.hypot(x - b.x, z - b.z); if (d < bd) { bd = d; ai.prey = l[k]; } } } } }
  if (ai.prey >= 0 && line[ai.prey] && line[ai.prey] !== id) { const d = to(...mid(G, ai.prey), Math.min(1, v + .12)); if (d < 2.4 && Math.random() < .04) inp.dash = true; return; }
  if (!ai.way || !ai.way.length) {          // 새 길 짜기: 가장자리로 나가 옆으로 돌아 들어온다
    let c = -1, bs = -1e9; const [cx, cz] = [b.x, b.z]; for (let n = 0; n < 40; n++) { const i = G.list[Math.floor(Math.random() * G.list.length)]; if (own[i] === id) continue; const [x, z] = mid(G, i), d = Math.hypot(x - cx, z - cz), s = -Math.abs(d - 3.4 - ai.skill * 2.4) + (own[i] ? 0 : 1.4) + Math.random() * 2; if (s > bs) { bs = s; c = i; } } if (c < 0) return;
    const [x, z] = mid(G, c), dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz) || 1, w = (2 + Math.random() * 3 + ai.skill) * (Math.random() < .5 ? -1 : 1), k = G.R - 1.4, fix = (x, z) => { const q = Math.hypot(x, z); return q > k ? [x / q * k, z / q * k] : [x, z]; }; ai.way = [fix(x, z), fix(x - dz / d * w, z + dx / d * w)];
  }
  const [x, z] = ai.way[0]; if (to(x, z, v) < .9) { ai.way.shift(); if (!ai.way.length) ai.way = null; }
  if (at < 0) ai.way = null;
}

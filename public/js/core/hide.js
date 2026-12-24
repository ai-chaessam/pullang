// 유령 저택 숨바꼭질: 밤의 저택에서 물건으로 변신해 숨고, 술래 유령은 등불로 찾는다. 서버와 화면이 똑같은 계산을 쓴다.
// 저택은 다섯 칸이다: 큰 홀(가운데), 서재(왼쪽 위), 온실(왼쪽 아래), 식당(오른쪽 위), 창고(오른쪽 아래). 물건 자리는 문제마다 rd.seed 로 새로 정한다.
export const RUN = 50000, HIDE = 9500, FLIP = 1500;                 // 노는 시간, 그 가운데 숨는 시간, 잡혀서 유령이 되는 시간
export const BODY = .62, PROP = .74, NEAR = 3.4, NAB = 1.55, LIT = 1.25;      // 몸 둘레, 물건 둘레, 흉내 낼 수 있는 거리, 잡는 거리, 빛을 이만큼(초) 쬐면 움찔한다
export const KINDS = ['pumpkin', 'pot', 'barrel', 'chair', 'sofa', 'trunk', 'lamp', 'vase', 'books', 'cauldron', 'clock', 'armor'];
export const NAMES = ['호박', '화분', '나무통', '의자', '소파', '보물 상자', '등잔', '꽃병', '책 더미', '마법 솥', '괘종시계', '갑옷'];
export const ROOMS = ['큰 홀', '서재', '온실', '식당', '창고'];
export const HIDE_GIMMICKS = {
  none:    { name: '몸풀기',       tip: '물건 옆에서 변신하고 가만히 숨어요. 유령은 등불로 찾아요!' },
  dark:    { name: '촛불이 꺼졌다', tip: '저택이 깜깜해졌어요. 등불 빛을 잘 봐요!' },
  thunder: { name: '우르릉 번개',  tip: '번개가 치면 숨은 말랑이가 깜짝 놀라 눈을 떠요!' },
  swap:    { name: '뒤죽박죽 마법', tip: '가끔 변신한 모습이 저절로 바뀌어요!' },
  sweet:   { name: '사탕 파티',    tip: '유령 사탕이 두 배로 나왔어요!' },
  quick:   { name: '날쌘 유령',    tip: '유령이 빨라졌어요. 꼭꼭 숨어요!' },
};
export const gim = rd => rd && Object.hasOwn(HIDE_GIMMICKS, rd.gimmick) && rd.phase === 'run' ? rd.gimmick : 'none';
export const sizeFor = n => n <= 8 ? 0 : n <= 18 ? 1 : 2, seekersFor = n => Math.max(1, Math.min(6, Math.round(n / 6)));
export const chargesFor = good => good ? 4 : 2;                   // 문제를 맞히면 변신을 두 번 더 할 수 있다
export const points = (sec, alive, sweets, nabs, first) => Math.min(90, Math.round(sec * .7) + (alive ? 25 : 0) + sweets * 4 + nabs * 14 + (first ? 20 : 0));
export const beamOf = (rd, first) => { const d = gim(rd) === 'dark' ? .86 : 1; return first ? { R: 9.6 * d, a: .44 } : { R: 7 * d, a: .40 }; };     // 등불이 닿는 거리와 반쪽 각도
export const flashAt = (rd, now) => { if (gim(rd) !== 'thunder') return 0; const t = now - rd.runAt - HIDE - 2500; if (t < 0) return 0; const u = t % 7000; return u < 900 ? 1 - u / 900 : 0; };

// ---- 저택의 생김새
const rng = s => () => { s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const K = [.76, .88, 1], COUNT = [32, 44, 58], SWEETS = [8, 11, 14], GAP = 2.3, TH = .28;
const LIKE = [[11, 1, 10, 4, 7], [8, 4, 6, 10, 8, 7], [0, 1, 2, 0, 1, 7], [3, 7, 6, 9, 3, 2], [2, 5, 9, 0, 2, 11, 5]];       // 칸마다 잘 어울리는 물건
export function house(size) {
  const k = K[size] ?? 1, X = 23 * k, Z = 16 * k, h = 7.6 * k, rooms = [[-h, -Z, h, Z], [-X, -Z, -h, 0], [-X, 0, -h, Z], [h, -Z, X, -k], [h, -k, X, Z]];
  const doors = [{ x: -h, z: -7 * k, v: 1, a: 0, b: 1 }, { x: -h, z: 9 * k, v: 1, a: 0, b: 2 }, { x: h, z: -5.6 * k, v: 1, a: 0, b: 3 }, { x: h, z: 8 * k, v: 1, a: 0, b: 4 }, { x: -16.4 * k, z: 0, v: 0, a: 1, b: 2 }, { x: 17 * k, z: -k, v: 0, a: 3, b: 4 }], walls = [], big = [];
  // 문이 난 벽을 토막 낸다
  const run = (v, at, from, to) => { const cut = doors.filter(d => d.v === v && Math.abs((v ? d.x : d.z) - at) < .01).map(d => v ? d.z : d.x).filter(c => c > from && c < to).sort((a, b) => a - b); let s = from; for (const c of [...cut, null]) { const e = c === null ? to : c - GAP; if (e - s > .3) walls.push(v ? { x: at, z: (s + e) / 2, hx: TH, hz: (e - s) / 2 } : { x: (s + e) / 2, z: at, hx: (e - s) / 2, hz: TH }); s = c + GAP; } };
  run(1, -h, -Z, Z); run(1, h, -Z, Z); run(0, 0, -X, -h); run(0, -k, h, X);
  // 큰 가구. t 는 모양, tall 이면 빛을 막는다
  const box = (t, x, z, hx, hz, tall = 1, r = 0) => big.push({ t, x, z, hx, hz, tall, r }), round = (t, x, z, rad, tall = 0) => big.push({ t, x, z, rad, tall });
  box('stairs', 0, -Z + 2.5, 3.5, 2.5); for (const s of [-1, 1]) for (const z of [-3.4 * k, 12.6 * k]) round('column', s * (h - 1.5), z, .62, 1);
  const shelf = 2.1; for (let x = -X + 2.6; x < -h - 2.4; x += shelf * 2 + .1) box('shelf', x, -Z + .62, shelf, .62); box('shelf2', -15.2 * k - .4, -8.4 * k, 2.5, .78); box('fire', -X + .8, -4.6 * k, .8, 1.7, 1, Math.PI / 2);
  box('table', 15.4 * k, -8.8 * k, 3.7, 1.25, 0); box('board', X - .75, -4.4 * k, .7, 1.7, 1, -Math.PI / 2);
  round('fountain', -15.2 * k, 8 * k, 1.75); for (const [x, z] of [[-20 * k, 4.2 * k], [-11 * k, 13 * k]]) box('bed', x, z, 1.9, .85, 0);
  box('crates', 20 * k, 12.4 * k, 1.35, 1.35); box('crates', 11.6 * k, 3 * k, 1.35, 1.35); box('robe', X - .75, 4 * k, .7, 1.5, 1, -Math.PI / 2); box('piano', -4.3 * k - .4, 6.2 * k, 1.35, 1.15, 0);
  return { k, X, Z, h, rooms, doors, walls, big, tall: [...walls, ...big.filter(b => b.tall)] };
}
const gapTo = (s, x, z) => s.rad ? Math.hypot(x - s.x, z - s.z) - s.rad : Math.hypot(Math.max(0, Math.abs(x - s.x) - s.hx), Math.max(0, Math.abs(z - s.z) - s.hz));
export const roomOf = (H, x, z) => { for (let i = 0; i < 5; i++) { const [a, b, c, d] = H.rooms[i]; if (x >= a && x <= c && z >= b && z <= d) return i; } return 0; };
const HOUSES = [0, 1, 2].map(house), memo = new Map();
export const plain = rd => HOUSES[rd?.size ?? 2] || HOUSES[2];
// 물건 자리까지 놓인 저택. props = [{ x, z, k, r, room }], nooks = 숨기 좋은 빈자리, sweets = 사탕 자리
export function houseOf(rd) {
  const size = rd?.size ?? 2, seed = rd?.seed ?? 1, key = size + ':' + seed; let H = memo.get(key); if (H) return H; const B = HOUSES[size] || HOUSES[2], r = rng(seed * 7 + size), L = [], solids = [...B.walls, ...B.big], N = COUNT[size] ?? 58;
  const free = (x, z, m, gap) => Math.abs(x) < B.X - m - .1 && Math.abs(z) < B.Z - m - .1 && solids.every(s => gapTo(s, x, z) > m) && B.doors.every(d => Math.hypot(x - d.x, z - d.z) > 2.7) && Math.hypot(x, z - 1) > 3.2 && L.every(p => Math.hypot(p.x - x, p.z - z) > gap);
  const area = B.rooms.map(([a, b, c, d]) => (c - a) * (d - b)), sum = area.reduce((a, b) => a + b); const want = area.map((a, i) => Math.round((N + 18) * (i ? a * 1.12 : a * .72) / sum));
  B.rooms.forEach(([a, b, c, d], i) => { const bag = []; for (let n = 0, t = 0; n < want[i] && t < 900; t++) { let x = a + r() * (c - a), z = b + r() * (d - b); if (r() < .55) { const w = Math.floor(r() * 4), m = 1.0 + r() * .3; if (w === 0) x = a + m + TH; else if (w === 1) x = c - m - TH; else if (w === 2) z = b + m + TH; else z = d - m - TH; } if (!free(x, z, .95, 2.05)) continue; if (!bag.length) bag.push(...LIKE[i].map(k => [r(), k]).sort((p, q) => p[0] - q[0]).map(p => p[1])); L.push({ x, z, k: bag.pop(), r: (r() - .5) * .9, room: i, q: r() }); n++; } });
  L.sort((p, q) => p.q - q.q); const props = L.slice(0, N), nooks = L.slice(N); props.forEach((p, i) => p.i = i); const sweets = []; for (let t = 0; sweets.length < (SWEETS[size] ?? 14) * 2 && t < 3000; t++) { const x = (r() * 2 - 1) * B.X, z = (r() * 2 - 1) * B.Z; if (free(x, z, .9, 1.25) && sweets.every(s => Math.hypot(s[0] - x, s[1] - z) > 3)) sweets.push([x, z]); }
  H = { ...B, size, props, nooks, sweets, solids }; if (memo.size > 24) memo.delete(memo.keys().next().value); memo.set(key, H); return H;
}
export const sweetCount = rd => (SWEETS[rd.size] ?? 14) * (gim(rd) === 'sweet' ? 2 : 1);

// ---- 빛과 눈
const cut = (s, x, z, dx, dz) => {                                // 빛줄기가 가구나 벽에 닿는 거리
  if (s.rad) { const ex = s.x - x, ez = s.z - z, b = ex * dx + ez * dz, c = ex * ex + ez * ez - s.rad * s.rad, D = b * b - c; if (D < 0 || c < 0) return Infinity; const t = b - Math.sqrt(D); return t > 0 ? t : Infinity; }
  const ax = (s.x - s.hx - x) / dx, bx = (s.x + s.hx - x) / dx, az = (s.z - s.hz - z) / dz, bz = (s.z + s.hz - z) / dz, a = Math.max(Math.min(ax, bx), Math.min(az, bz)), b = Math.min(Math.max(ax, bx), Math.max(az, bz)); return a <= b && b > 0 ? Math.max(0, a) : Infinity;
};
export function ray(H, x, z, a, max) { const dx = Math.sin(a) || 1e-6, dz = Math.cos(a) || 1e-6; let d = max; for (const s of H.tall) { const t = cut(s, x, z, dx, dz); if (t < d) d = t; } return d; }
export const clear = (H, x, z, tx, tz) => { const d = Math.hypot(tx - x, tz - z); return d < .5 || ray(H, x, z, Math.atan2(tx - x, tz - z), d) >= d - .3; };
export const angle = d => { d %= Math.PI * 2; return d > Math.PI ? d - Math.PI * 2 : d < -Math.PI ? d + Math.PI * 2 : d; };
export function inBeam(H, B, s, x, z) { const dx = x - s.x, dz = z - s.z, d = Math.hypot(dx, dz); return d < B.R && (d < 1.4 || Math.abs(angle(Math.atan2(dx, dz) - s.r)) < B.a) && clear(H, s.x, s.z, x, z); }

// ---- 자리 잡기
export const startSpot = rd => { const H = rd && houseOf(rd); let x, z; for (let i = 0; i < 40; i++) { const a = Math.random() * 6.2832, d = 3.4 + Math.random() * 1.6; x = Math.sin(a) * d; z = 1 + Math.cos(a) * d * .8; if (!H || (H.solids.every(s => s.rad ? Math.hypot(x - s.x, z - s.z) > s.rad + BODY : Math.abs(x - s.x) > s.hx + BODY || Math.abs(z - s.z) > s.hz + BODY) && H.props.every(p => Math.hypot(p.x - x, p.z - z) > PROP + BODY))) break; } return [x, z]; }, giftSpot = startSpot, sideAt = () => -1;
export const seekSpot = (i, n) => { const a = i / Math.max(1, n) * 6.2832, d = n > 1 ? 1.5 : 0; return [Math.sin(a) * d, 1 + Math.cos(a) * d]; };
export const nearProp = (H, x, z, max = NEAR) => { let b = null, bd = max; for (const p of H.props) { const d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; b = p; } } return b; };
export const counting = (rd, now) => rd.phase === 'run' && now < rd.runAt + HIDE;

// ---- 움직이기.  b.ghost_ 0 말랑이, 1 처음 술래, 2 잡혀서 된 꼬마 유령.  b.form 변신한 물건(-1 없음), b.flip 유령이 되고 있는 끝 시각, b.dizzy 헛잡아 어지러운 시간(초)
export function pre(b, inp, rd, now, dt) {
  b.dizzy = Math.max(0, (b.dizzy || 0) - dt); const g = b.spook || 0, stop = rd.phase === 'run' && (g === 1 && counting(rd, now) || now < (b.flip || 0) || b.dizzy > 0); if (stop) return { ...inp, x: 0, z: 0, jump: false, dash: false, sp: 1 };
  const hid = rd.phase === 'run' && !g; let { jump, dash } = inp; if (hid) dash = false; if (g) jump = false; if (b.form >= 0) { if (jump) { b.pop = true; } jump = false; }
  return { ...inp, jump, dash, sp: b.form >= 0 ? .5 : g === 1 ? gim(rd) === 'quick' ? 1.16 : 1.02 : g ? gim(rd) === 'quick' ? 1.1 : .97 : 1 };
}
export function post(b, rd, now) {
  const H = houseOf(rd), was = b.ground, mx = H.X - BODY - .1, mz = H.Z - BODY - .1; for (let pass = 0; pass < 2; pass++) {
    for (const s of H.solids) { if (s.rad) { const dx = b.x - s.x, dz = b.z - s.z, d = Math.hypot(dx, dz) || .001, m = s.rad + BODY; if (d < m) push(b, dx / d, dz / d, m - d); continue; } const cx = Math.max(s.x - s.hx, Math.min(s.x + s.hx, b.x)), cz = Math.max(s.z - s.hz, Math.min(s.z + s.hz, b.z)), dx = b.x - cx, dz = b.z - cz, d = Math.hypot(dx, dz); if (d >= BODY) continue;
      if (d > .001) push(b, dx / d, dz / d, BODY - d); else { const px = s.hx - Math.abs(b.x - s.x), pz = s.hz - Math.abs(b.z - s.z); if (px < pz) push(b, Math.sign(b.x - s.x) || 1, 0, px + BODY); else push(b, 0, Math.sign(b.z - s.z) || 1, pz + BODY); } }
    for (const p of H.props) { const dx = b.x - p.x, dz = b.z - p.z, m = PROP + BODY * .8; if (Math.abs(dx) > m || Math.abs(dz) > m) continue; const d = Math.hypot(dx, dz) || .001; if (d < m) { if (b.dashT > 0 && b.spook && rd.phase === 'run' && !pass && Math.abs(angle(Math.atan2(-dx, -dz) - b.r)) < 1) { b.knock = p.i; b.dashT = 0; } push(b, dx / d, dz / d, m - d); } } }
  b.x = Math.max(-mx, Math.min(mx, b.x)); b.z = Math.max(-mz, Math.min(mz, b.z)); if (b.y <= 0 && b.vy <= 0) { if (!was && b.vy < -2.5) b.ev.push('land'); b.y = 0; b.vy = 0; b.ground = true; } else if (b.y > .02) b.ground = false;
}
function push(b, nx, nz, d) { b.x += nx * d; b.z += nz * d; const v = b.vx * nx + b.vz * nz; if (v < 0) { b.vx -= nx * v; b.vz -= nz * v; } }
export function respawnHide(b, rd) { const [x, z] = startSpot(rd); Object.assign(b, { x, z, y: 5, vx: 0, vy: 0, vz: 0, swim: false, ground: false, frozen: 0, dashT: 0, dizzy: 0 }); b.ev.push('respawn'); }
// 몸을 던진 유령이 잡은 말랑이.  l = [{ id, x, z, spook }]
export function catches(b, l, id) { let q = null, bd = NAB; for (const o of l) { if (o.id === id || o.spook) continue; const d = Math.hypot(o.x - b.x, o.z - b.z); if (d < bd && (d < .9 || Math.abs(angle(Math.atan2(o.x - b.x, o.z - b.z) - b.r)) < 1.15)) { bd = d; q = o; } } return q; }
// 덮칠 만한 것: 물건이든 말랑이든 가리지 않고 앞에 있는 가장 가까운 것
export function pounce(H, b, l, id, max = 3.7) { let q = null, bs = 9; const see = (x, z, k) => { const d = Math.hypot(x - b.x, z - b.z), a = Math.abs(angle(Math.atan2(x - b.x, z - b.z) - b.r)), s = d + a * 1.3; if (d < max && a < .95 && s < bs) { bs = s; q = { x, z, k }; } }; for (const p of H.props) see(p.x, p.z, p.i); for (const o of l) if (o.id !== id && !o.spook) see(o.x, o.z, -1); return q; }

// ---- 로봇 친구가 노는 법. rd.who = 모두, rd.me = 나
function route(H, b, x, z) {                                      // 다음에 갈 곳: 같은 칸이면 바로, 아니면 문으로
  const a = roomOf(H, b.x, b.z), c = roomOf(H, x, z); if (a === c) return [x, z]; const from = new Map([[a, null]]), Q = [a]; while (Q.length && !from.has(c)) { const r = Q.shift(); for (const d of H.doors) { const o = d.a === r ? d.b : d.b === r ? d.a : -1; if (o >= 0 && !from.has(o)) { from.set(o, [r, d]); Q.push(o); } } }
  let r = c, d = null; while (from.get(r)) { d = from.get(r)[1]; r = from.get(r)[0]; } if (!d) return [x, z]; const s = d.v ? Math.sign(b.x - d.x) || 1 : Math.sign(b.z - d.z) || 1, off = Math.abs(d.v ? b.z - d.z : b.x - d.x), e = off > 1.5 ? 1.5 * s : -1.8 * s; return d.v ? [d.x + e, d.z] : [d.x, d.z + e];
}
const blocked = (H, x, z, skip) => H.solids.some(s => gapTo(s, x, z) < BODY + .02) || H.props.some(p => p.i !== skip && Math.hypot(p.x - x, p.z - z) < PROP + BODY * .8) || Math.abs(x) > H.X - BODY || Math.abs(z) > H.Z - BODY;
function walk(H, b, ai, x, z, inp, v = .95, skip) {
  const D = Math.hypot(x - b.x, z - b.z); if (D < .35) { inp.x = inp.z = 0; return D; } const [tx, tz] = route(H, b, x, z), a = Math.atan2(tx - b.x, tz - b.z), w = ai.lean ||= Math.random() < .5 ? 1 : -1; let go = a;
  for (const o of [0, .5, -.5, 1, -1, 1.6, -1.6, 2.3, -2.3]) { const t = a + o * w; if (!blocked(H, b.x + Math.sin(t) * .8, b.z + Math.cos(t) * .8, skip)) { go = t; if (Math.abs(o) > .9) ai.lean = Math.sign(o * w); break; } } inp.x = Math.sin(go) * v; inp.z = Math.cos(go) * v; return D;
}
export function plan(ai, rd) { const H = houseOf(rd), n = H.nooks[Math.floor(Math.random() * H.nooks.length)] || { x: 0, z: 4 }; ai.tx = n.x; ai.tz = n.z; }
export function drive(b, ai, rd, now, inp) {
  const H = houseOf(rd); inp.jump = inp.dash = false; if (rd.phase === 'rest' || rd.phase === 'reveal') { inp.x = inp.z = 0; if (rd.phase === 'rest' && Math.random() < .03) inp.jump = true; return; }
  if (rd.phase !== 'run') { if (walk(H, b, ai, ai.hx ?? 0, ai.hz ?? 3, inp, .55) < .8 || Math.random() < .004) [ai.hx, ai.hz] = startSpot(rd); if (Math.random() < .004) inp.jump = true; return; }
  if (now < (b.flip || 0)) { inp.x = inp.z = 0; return; }
  if (!b.spook) {                                                 // 숨는 말랑이
    const danger = (rd.who || []).filter(q => q.spook && Math.hypot(q.x - b.x, q.z - b.z) < 4.2 && clear(H, b.x, b.z, q.x, q.z)); if (b.form >= 0) { inp.x = inp.z = 0; if (counting(rd, now)) return; if (danger.length && ai.shiver > LIT && Math.random() < .012) { ai.want = -1; plan(ai, rd); ai.run = now + 3500; } else if (now > (ai.look || 0)) { ai.look = now + 4000 + Math.random() * 9000; if (Math.random() < .35 && !danger.length) { ai.want = -1; plan(ai, rd); const s = rd.sweetLeft?.[0]; if (s && Math.random() < .7) [ai.tx, ai.tz] = s; } } return; }
    if (danger.length && ai.run > now) { const q = danger[0]; if (Math.random() < .3) { const far = H.nooks.filter(n => (n.x - b.x) * (q.x - b.x) + (n.z - b.z) * (q.z - b.z) < 0); const n = far[Math.floor(Math.random() * far.length)]; if (n && Math.random() < .1) { ai.tx = n.x; ai.tz = n.z; } } }
    const d = walk(H, b, ai, ai.tx ?? 0, ai.tz ?? 5, inp); if (d < .6) { const p = nearProp(H, b.x, b.z); if (p && ai.left > 0) ai.want = p.k; else plan(ai, rd); } return;
  }
  if (b.spook === 1 && counting(rd, now) || b.dizzy > 0) { inp.x = inp.z = 0; return; }
  // 술래: 눈에 보이면 쫓고, 아니면 물건을 하나씩 살펴본다
  const B = beamOf(rd, b.spook === 1); let q = null, bd = 99; for (const o of rd.who || []) if (!o.spook && !(now < (o.flip || 0))) { const d = Math.hypot(o.x - b.x, o.z - b.z); if (d >= bd || !inBeam(H, B, b, o.x, o.z)) continue; if (o.form >= 0 && !(ai.known === o.id && now < ai.knownTo)) { if (!(o.lit > LIT) && !(flashAt(rd, now) > .2) || Math.random() > .05 + ai.skill * .06) continue; ai.known = o.id; ai.knownTo = now + 5000; } q = o; bd = d; }
  if (q) { ai.known = q.id; ai.knownTo = now + 2500; walk(H, b, ai, q.x, q.z, inp, 1); if (bd < 3 && b.dashCd <= 0 && Math.random() < .14 + ai.skill * .2) { b.r = Math.atan2(q.x - b.x, q.z - b.z); inp.x = inp.z = 0; inp.dash = true; } return; }
  if (ai.poke === undefined || now > (ai.pokeTo || 0) || !H.props[ai.poke]) { const l = H.props, here = roomOf(H, b.x, b.z), pick = () => Math.floor(Math.random() * l.length); ai.poke = pick(); if (Math.random() < .6) for (let i = 0; i < 6 && l[ai.poke].room !== here; i++) ai.poke = pick(); ai.pokeTo = now + 6500; }
  const p = H.props[ai.poke], d = walk(H, b, ai, p.x, p.z, inp, .92, p.i); if (d < 3) { if (Math.random() < .1) { if (b.dashCd <= 0 && Math.random() < .3) { b.r = Math.atan2(p.x - b.x, p.z - b.z); inp.x = inp.z = 0; inp.dash = true; } ai.pokeTo = 0; } }
}

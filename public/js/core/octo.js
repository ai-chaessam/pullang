// 대왕 문어 대소동: 바닷속 옛 왕국. 반 모두가 힘을 합쳐 대왕 문어에게서 진주를 되찾는다. 서버와 화면이 똑같은 계산을 쓴다.
// 문어는 가운데(0, 0)에 있고 둘레는 동그란 광장이다. 방향 a 는 (sin a, cos a) 쪽. 문어가 하는 일은 서버가 정해서 rd.atk 로 알려 주고, 맞았는지는 저마다의 기기가 본다.
export const RUN = 42000, READY = 2400, PEARLS = 3;      // 노는 시간, 준비 시간, 한 번에 되찾을 수 있는 진주
export const TELE = { slam: 1350, grab: 1250, sweep: 1200, ink: 1300 }, DOWN = 2900, STUCK = 2500, HOLD = 5200, SWEEP = 2300, WHALE = 1500;       // 미리 알려 주는 시간, 내려친 다리가 누워 있는 시간, 헛잡은 다리가 박혀 있는 시간, 붙잡고 있는 시간, 휩쓰는 시간, 고래가 오는 시간
export const GRAB = 1.9, INK = 1.8, TOP = 5.6, STUN = .85, REACH = 4.6;     // 잡는 넓이, 먹물 넓이, 가장 높이 헤엄치는 높이, 어지러운 시간(초), 박치기가 저절로 겨누는 거리
export const SEAS = [11.6, 14, 17].map(R => ({ R, k: R / 14, r0: 3.1 * R / 14, L: R - 1.1, w: .78 * Math.sqrt(R / 14), vents: Array.from({ length: 5 }, (_, i) => { const a = i / 5 * Math.PI * 2 + .3; return { x: Math.sin(a) * R * .74, z: Math.cos(a) * R * .74, r: 1.15 }; }) }));
export const seaOf = rd => SEAS[rd?.size ?? 2] || SEAS[2], sizeFor = n => n <= 8 ? 0 : n <= 18 ? 1 : 2;
export const armA = n => (n + .5) * Math.PI / 4;
export const OCTO_GIMMICKS = {
  none:  { name: '몸풀기',        tip: '문어 다리가 바닥에 닿으면 박치기! 진주를 되찾아요' },
  ink:   { name: '먹물 소나기',   tip: '까만 동그라미를 피해요. 먹물이 쏟아져요!' },
  twin:  { name: '쌍다리 쿵쿵',   tip: '다리 두 개가 한꺼번에 내려와요!' },
  swirl: { name: '소용돌이',      tip: '바닷물이 빙글빙글 돌아요. 떠내려가지 않게 헤엄쳐요!' },
  fury:  { name: '화난 문어',     tip: '문어가 빨라졌어요. 잘 보고 피해요!' },
  dark:  { name: '깜깜한 바다',   tip: '바다가 어두워졌어요. 빛나는 곳을 잘 봐요!' },
};
export const gim = rd => rd && Object.hasOwn(OCTO_GIMMICKS, rd.gimmick) && rd.phase === 'run' ? rd.gimmick : 'none';
export const force = good => good ? 2 : 1;                       // 문제를 맞히면 박치기가 두 배로 세다
export const healthFor = n => Math.round(4 + n * 9.5 + n * n * .07);
export const pearlsAt = (hp, max) => hp <= 0 ? 3 : hp <= max / 3 ? 2 : hp <= max * 2 / 3 ? 1 : 0;
export const points = (dmg, saves, pearls) => Math.min(60, dmg * 3 + saves * 8) + pearls * 10;
export const napFor = acc => Math.round(3600 + 3800 * acc);       // 우리 반이 많이 맞힐수록 문어가 오래 어질어질하다

// ---- 문어 다리.  o = { i, k: 하는 일, n: 다리 번호, a: 방향, at: 닿는 때, … , end: 물러난 때 }
const angle = d => { d %= Math.PI * 2; return d > Math.PI ? d - Math.PI * 2 : d < -Math.PI ? d + Math.PI * 2 : d; }; export { angle };
export const stay = o => o.k === 'slam' ? DOWN : o.k === 'sweep' ? SWEEP : o.k === 'grab' ? (o.id ? HOLD : STUCK) : 200;
export const over = (o, now) => o.end ? now >= o.end : now > o.at + stay(o);
export const active = (o, now) => now >= o.at && !over(o, now);
export const sweepA = (o, now) => { const u = Math.max(0, Math.min(1, (now - o.at) / SWEEP)); return o.a + o.da * (u * u * (3 - 2 * u)); };
export const dirOf = (o, now) => o.k === 'sweep' ? sweepA(o, now) : o.a;
// 바닥에 누운 부분이 어디까지인지. 붙잡고 있을 때는 앞쪽 절반만 바닥에 있다
export const reach = (C, o) => o.k === 'grab' ? (o.id ? Math.max(C.r0 + 2.2, o.d * .62) : o.d + .3) : C.L;
export const lying = (o, now) => o.k !== 'ink' && active(o, now), soft = (o, now) => (o.k === 'slam' || o.k === 'grab') && active(o, now);      // soft: 박치기가 통하는 다리
// 누운 다리 가운데 줄까지의 거리 [거리, 밀려날 쪽 x, z]
export function near(C, o, now, x, z) { const a = dirOf(o, now), s = Math.sin(a), c = Math.cos(a), u = Math.max(C.r0 * .6, Math.min(reach(C, o), x * s + z * c)), ex = x - s * u, ez = z - c * u; return [Math.hypot(ex, ez), ex, ez]; }
// 붙잡힌 말랑이가 매달려 있는 자리
export function hang(o, now) { const t = (now - o.at) / 1000, u = Math.min(1, t / .7), e = u * u * (3 - 2 * u), d = o.d * (1 - .2 * e), a = o.a + Math.sin(t * 1.7) * .10 * e; return [Math.sin(a) * d, .2 + e * 4.4 + Math.sin(t * 3.1) * .35 * e, Math.cos(a) * d]; }
export const dizzy = (rd, now) => !!rd.nap && now >= rd.nap.at && now < rd.nap.at + rd.nap.d || !!rd.ko;
export const dizzySoon = (rd, now) => dizzy(rd, now) || !!rd.nap && now >= rd.nap.at - WHALE && now < rd.nap.at;
// 박치기할 곳: 가까운 누운 다리, 어질어질할 때는 머리  → { i, x, z, d } (i 가 -1 이면 머리)
export function target(rd, now, x, z, max = REACH) {
  const C = seaOf(rd); let best = null; const put = (i, tx, tz, d) => { if (d < max && (!best || d < best.d)) best = { i, x: tx, z: tz, d }; };
  if (dizzy(rd, now) && !rd.ko) { const d = Math.hypot(x, z) || 1; put(-1, 0, 0, Math.max(0, d - C.r0) - .6); }
  for (const o of rd.atk || []) if (soft(o, now)) { const [d, ex, ez] = near(C, o, now, x, z); put(o.i, x - ex, z - ez, d - C.w); }
  return best;
}

// ---- 자리 잡기
const ring = (rd, a, b) => { const C = seaOf(rd), t = Math.random() * 6.2832, d = C.R * (a + Math.random() * (b - a)); return [Math.sin(t) * d, Math.cos(t) * d]; };
export const startSpot = rd => ring(rd, .55, .88), giftSpot = startSpot, sideAt = () => -1;
export const ventAt = (C, x, z) => C.vents.findIndex(v => Math.hypot(x - v.x, z - v.z) < v.r);

// ---- 물속에서 움직이기.  b.held 붙잡고 있는 다리, b.stun 어지러운 시간, b.ink 먹물이 묻은 시간(초), b.did 이미 맞은 것들
export function pre(b, inp, rd, now, dt) {
  b.stun = Math.max(0, (b.stun || 0) - dt); b.ink = Math.max(0, (b.ink || 0) - dt);
  if (b.held) { const o = b.held; if (rd.phase === 'run' && !over(o, now)) { [b.x, b.y, b.z] = hang(o, now); b.vx = b.vz = b.vy = 0; b.ground = false; b.dashT = 0; b.r = o.a + Math.PI; return null; } b.held = null; b.vy = 1; b.vx = Math.sin(o.a) * 5; b.vz = Math.cos(o.a) * 5; }
  const i = b.stun > 0 ? { x: 0, z: 0, jump: false, dash: false } : { ...inp }, sp = b.ink > 0 ? .62 : 1.06;
  if (i.jump && now - (b.kick || 0) > 240) { b.kick = now; b.vy = Math.max(b.vy, 0) * .35 + 5.1; b.ground = false; b.ev.push('swim'); }
  const v = ventAt(seaOf(rd), b.x, b.z); if (v >= 0 && b.stun <= 0) { b.vy += (6.4 - b.vy) * Math.min(1, dt * 4) * (b.y < TOP - 1 ? 1 : .1); if (b.ground) { b.ev.push('bubble'); b.ground = false; } }
  return { ...i, jump: false, sp, grip: 6.5, g: 8.6 };
}
export function post(b, rd, now, dt) {
  const C = seaOf(rd), was = b.ground, run = rd.phase === 'run'; let d = Math.hypot(b.x, b.z) || .001;
  if (gim(rd) === 'swirl' && b.stun <= 0) { const v = 3.1 * dt, x = b.x, z = b.z; b.x += z / d * v; b.z -= x / d * v; }
  if (!b.ground && !run) b.vy *= 1 - dt * .6; b.vx *= 1 - dt * (was ? 0 : .35); b.vz *= 1 - dt * (was ? 0 : .35);
  const out = C.R - .55; if (d > out) { const nx = b.x / d, nz = b.z / d, v = b.vx * nx + b.vz * nz; b.x = nx * out; b.z = nz * out; if (v > 0) { b.vx -= nx * v * 1.2; b.vz -= nz * v * 1.2; } }
  d = Math.hypot(b.x, b.z) || .001; const inn = C.r0 + .55; if (d < inn) { const nx = d < .01 ? 0 : b.x / d, nz = d < .01 ? 1 : b.z / d, v = b.vx * nx + b.vz * nz; b.x = nx * inn; b.z = nz * inn; if (v < -4 && now - (b.boingAt || 0) > 400) { b.boingAt = now; if (!dizzy(rd, now) || rd.ko) b.ev.push('boing'); b.vx = nx * 7; b.vz = nz * 7; b.vy = Math.max(b.vy, 3); b.ground = false; b.dashT = 0; } else if (v < 0) { b.vx -= nx * v; b.vz -= nz * v; } }
  if (b.y > TOP) { b.y = TOP; b.vy = Math.min(0, b.vy); }
  if (run) for (const o of rd.atk || []) {
    if (o.k === 'ink') { (b.did ??= new Set()); o.l.forEach(([x, z, dl], q) => { const at = o.at + dl, id = o.i + q / 100; if (now >= at && now < at + 160 && !b.did.has(id) && b.y < 4 && Math.hypot(b.x - x, b.z - z) < INK) { b.did.add(id); b.ink = 2.6; b.ev.push('ink'); } }); continue; }
    if (!lying(o, now)) continue; const fresh = now - o.at; const did = (b.did ??= new Set()); if (did.size > 60) did.clear();
    if (o.k === 'grab' && fresh < 170) { if (!did.has(o.i)) { did.add(o.i); if (Math.hypot(b.x - Math.sin(o.a) * o.d, b.z - Math.cos(o.a) * o.d) < GRAB && b.y < 3.4 && b.stun <= 0) b.want = o.i; } continue; }
    const [e, ex, ez] = near(C, o, now, b.x, b.z), m = C.w + .5; if (e >= m) continue; const nx = e > .01 ? ex / e : Math.cos(o.a), nz = e > .01 ? ez / e : -Math.sin(o.a);
    if (o.k === 'sweep') { if (b.y < 1.25 && !did.has(o.i)) { did.add(o.i); const a = sweepA(o, now), s = Math.sign(o.da); bonk(b, Math.cos(a) * s * 9, -Math.sin(a) * s * 9, 6); } continue; }
    if (o.k === 'slam' && fresh < 170 && !did.has(o.i) && b.y < 1.6) { did.add(o.i); bonk(b, nx * 9, nz * 9, 5.5); b.ev.push('squash'); continue; }
    if (b.y < 1.05) { b.x += nx * (m - e); b.z += nz * (m - e); const v = b.vx * nx + b.vz * nz; if (v < 0) { b.vx -= nx * v; b.vz -= nz * v; } } else if (b.y < 1.5 && b.vy <= 0 && e < C.w) { b.y = 1.3; b.vy = 0; b.ground = true; return; }
  }
  d = Math.hypot(b.x, b.z); if (d > out) { b.x *= out / d; b.z *= out / d; }      // 누운 다리 끝에 밀려도 광장 밖으로는 안 나간다
  if (b.y < 0) b.y = 0; if (b.y <= 0 && b.vy <= 0) { if (!was && b.vy < -2.5) b.ev.push('land'); b.y = 0; b.vy = 0; b.ground = true; } else if (b.y > .02) b.ground = false;
}
export function bonk(b, vx, vz, vy) { Object.assign(b, { vx, vz, vy, ground: false, stun: STUN, dashT: 0 }); b.ev.push('bonk'); }
export function respawnOcto(b, rd) { const [x, z] = startSpot(rd); Object.assign(b, { x, z, y: 5, vx: 0, vy: 0, vz: 0, swim: false, ground: false, frozen: 0, dashT: 0, held: null, stun: 0, ink: 0 }); b.ev.push('respawn'); }
// 몸을 던져 부딪쳤는지. 맞았으면 튕겨 나온다 → 부딪친 것의 번호
export function bump(b, rd, now) {
  if (b.dashT <= 0 || b.held || b.stun > 0) return null; const C = seaOf(rd), t = target(rd, now, b.x, b.z, 1.0); if (!t || b.y > (t.i < 0 ? 5 : 2.4)) return null; const dx = b.x - t.x, dz = b.z - t.z, d = Math.hypot(dx, dz) || 1;
  Object.assign(b, { vx: dx / d * 6.5, vz: dz / d * 6.5, vy: 3.6, ground: false, dashT: 0, dashCd: .62 }); return t.i;
}

// ---- 로봇 친구가 노는 법. rd.me = 나
export function plan(ai, rd) { [ai.tx, ai.tz] = ring(rd, .5, .86); }
export function drive(b, ai, rd, now, inp) {
  const go = (x, z, v = .92) => { const dx = x - b.x, dz = z - b.z, d = Math.hypot(dx, dz); if (d < .4) inp.x = inp.z = 0; else { inp.x = dx / d * v; inp.z = dz / d * v; } return d; }, C = seaOf(rd);
  if (rd.phase === 'rest' || rd.phase === 'reveal' || b.held) { inp.x = inp.z = 0; return; } const orbit = (x, z, v) => { const a = Math.atan2(b.x, b.z), t = Math.atan2(x, z), e = angle(t - a), r = Math.hypot(b.x, b.z); if (Math.abs(e) > .9) { const q = a + Math.sign(e) * .5, m = Math.max(r, C.R * .62); go(Math.sin(q) * m, Math.cos(q) * m, v); return 99; } return go(x, z, v); };        // 문어를 돌아서 간다
  if (rd.phase !== 'run') { orbit(ai.tx ?? b.x, ai.tz ?? b.z, .6); if (rd.phase !== 'end' && Math.random() < .004) inp.jump = true; return; }
  if (now < rd.runAt + READY * .7) { inp.x = inp.z = 0; return; }
  if (now > (ai.look || 0)) { ai.look = now + 500 + Math.random() * 900; ai.mind = Math.random() < ai.skill + .12; if (Math.random() < .3) plan(ai, rd); }
  // 피하기
  if (ai.mind) for (const o of rd.atk || []) { const left = o.at - now; if (over(o, now)) continue;
    if (o.k === 'ink') { for (const [x, z, dl] of o.l) { const l = left + dl, dx = b.x - x, dz = b.z - z, d = Math.hypot(dx, dz) || .1; if (l > -100 && l < 900 && d < INK + .5) { inp.x = dx / d; inp.z = dz / d; return; } } continue; }
    if (o.k === 'sweep') { const a = Math.atan2(b.x, b.z), e = angle(a - sweepA(o, now)) * Math.sign(o.da), r = Math.hypot(b.x, b.z); if (left < 150 && e > -.05 && e < 1.1 && e * r < 4.6) { if (b.y < 1.7) inp.jump = true; } continue; }
    if (left > 0 && left < 1000) { const [d, ex, ez] = o.k === 'grab' ? [Math.hypot(b.x - Math.sin(o.a) * o.d, b.z - Math.cos(o.a) * o.d), b.x - Math.sin(o.a) * o.d, b.z - Math.cos(o.a) * o.d] : near(C, o, now, b.x, b.z), m = o.k === 'grab' ? GRAB + .4 : C.w + 1; if (d < m) { inp.x = d > .05 ? ex / d : Math.cos(o.a); inp.z = d > .05 ? ez / d : -Math.sin(o.a); return; } } }
  // 박치기하러 가기
  let q = target(rd, now, b.x, b.z, C.R * 1.1); if (q && q.i >= 0 && ai.mind) { const g = (rd.atk || []).find(o => o.k === 'grab' && o.id && soft(o, now)); if (g && Math.random() < .5) { const [d, ex, ez] = near(C, g, now, b.x, b.z); q = { i: g.i, x: b.x - ex, z: b.z - ez, d }; } }
  if (q && (ai.mind || q.d < 5)) { const d = q.i < 0 ? q.d + 1.2 : q.d + C.w; orbit(q.x || b.x * .3, q.z || b.z * .3, .97); if (d < 2.7 && b.dashCd <= 0 && Math.random() < .12 + ai.skill * .3) { b.r = Math.atan2(q.x - b.x, q.z - b.z); inp.x = inp.z = 0; inp.dash = true; } return; }
  if (orbit(ai.tx ?? b.x, ai.tz ?? b.z) < .8) plan(ai, rd); if (Math.random() < .012) inp.jump = true;
}

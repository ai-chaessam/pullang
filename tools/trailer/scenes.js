// 새 맵 여섯 개의 장면. 말랑이를 하나하나 무대 감독처럼 움직인다 (게임 서버는 멈춰 두고, 화면은 진짜 게임 그대로)
import * as O from '/js/core/octo.js'; import * as G from '/js/core/gulp.js'; import * as H from '/js/core/hide.js'; import * as C from '/js/core/cook.js'; import * as M from '/js/core/moon.js'; import * as S from '/js/core/snow.js';
export const BEAT = 13 / 30; const base = { units: ['5-2-1'], count: 5, time: 12, first: true };
export const ease = t => (t = Math.max(0, Math.min(1, t)), t * t * (3 - 2 * t)); const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), { sin, cos, PI, hypot, atan2, min, max, abs } = Math, lerp = (a, b, k) => a + (b - a) * k, clamp = v => max(0, min(1, v));
const QQ = { q: '7 × 8 = ?', c: ['54', '56', '48', '63'], a: 1, unit: '5-2-1', why: '' };
export const gim = (A, g, q) => { A.g.start(); A.g.qi = -1; A.g.gims = Array(9).fill(g); A.g.qs = A.g.qs.map(o => ({ ...o, ...QQ, ...q })); A.g.nextQ(); };
// 서버를 멈추고 말랑이를 손에 넣는다. s0 초 앞에서부터 연기를 시작한다
const take = (A, s0 = -.5) => { A.g.tick = () => {}; A.s = s0; A.go = 1; A.cue = {}; const l = A.av(); for (const a of l) { a.local = true; a.f = 0; a.buf.length = 0; a.emoteT = 0; a.seen = 0; } A.cast = l; return l; };
const say = (A, m) => A.play.on(m), once = (A, k, at, f) => { if (A.s >= at && !A.cue[k]) { A.cue[k] = 1; f(); } };
const put = (a, x, y, z, r, f = 0) => { if (!a.seen) { a.seen = 1; Object.assign(a, { lx: x, ly: y, lz: z, pvx: 0, pvz: 0, sp: 0 }); } Object.assign(a, { x, y, z, r, f }); };
const away = (a) => put(a, 0, -60, 0, 0);
// 폴짝: t 초에 뛰어 높이 h 로 d 초 동안
const hop = (s, t, h = 1.6, d = .62) => { const u = (s - t) / d; return u > 0 && u < 1 ? 4 * h * u * (1 - u) : 0; };
const act = f => ({ each: (A, h) => { if (!A.go) return; A.s += h; f(A, A.s, h); } });
const kind = (A, i, k, h) => { const a = A.cast[i]; a.kind = k; a.hue = h; a.col = A.stage.av.map.get(a.id)?.col; };

// ---- 눈싸움 대작전
const TREE = [-9, 0, 0];
const snow = (o, g = 'none') => ({ set: { ...base, map: 'snow', bots: 15 }, seed: 5, far: 500, prep: A => { gim(A, g); A.until('run', 2.2); A.stage.snow.help.material.visible = false; const l = take(A); for (const a of l) a.snow = 0; A.red = l.filter(a => a.team === 0); A.blue = l.filter(a => a.team === 1); A.play.war.shots = []; A.play.war.kings = []; A.play.rd.runEnd += 6e4; o.init?.(A); A.run(.5); }, ...act(o.act) });
let shotN = 900; const fling = (A, a, x, z, big = 0, far = 0) => { const dx = x - a.x, dz = z - a.z, r = atan2(dx, dz); a.r = r; say(A, { t: 'sb', i: ++shotN, by: a.id, team: a.team, x: a.x, y: a.y + 1.1, z: a.z, r, d: far || hypot(dx, dz), at: A.now(), ...(big && { big: 1 }) }); return shotN; };
const hitS = (A, a, by) => say(A, { t: 'snowed', id: a.id, by: by.id, until: A.now() + 5000, sum: [0, 0], i: -1 });
// 두 편이 마주 보고 눈덩이를 퍼붓는다. 가운데로 낮게 파고드는 카메라
const s1 = snow({
  init: A => { const P = (l, s) => l.slice(0, 7).map((a, i) => ({ a, x: 4.4 - i * 1.9 + (i % 2) * .5, z: s * (3.6 + (i % 3) * 1.25), q: i * .137 % .45 })); A.pr = P(A.red, 1); A.pb = P(A.blue, -1); for (const a of [...A.red.slice(7), ...A.blue.slice(7)]) away(a); },
  act: (A, s) => {
    const go = (l, sg, foe) => l.forEach((o, i) => { const run = ease((s + .5) / 2.2), z = o.z * (1 - run * .28), y = hop(s, .05 + o.q * 1.5, 1.2) + hop(s, .95 + o.q, 1.5), a = o.a; if (a.snow) return; put(a, o.x - run * .5, y, z, a.toss > 0 ? a.r : sg > 0 ? PI + .15 : .15, y > .05 ? 64 : 0);
      for (const k of [0, 1, 2]) once(A, `${sg}${i}${k}`, -.45 + o.q + k * .62, () => { const t = foe[(i + k * 2) % foe.length].a; fling(A, a, t.x + (k - 1) * .8, t.z, (i + k) % 2); }); });
    go(A.pr, 1, A.pb); go(A.pb, -1, A.pr); once(A, 'h1', .62, () => hitS(A, A.pb[1].a, A.pr[0].a)); once(A, 'h2', 1.0, () => hitS(A, A.pr[3].a, A.pb[0].a)); once(A, 'lens', 1.28, () => { const a = A.pr[1].a; fling(A, a, 5.9, .1, 1, 9.5); });
  } });
// 집채만 한 눈덩이가 굴러온다! 카메라 쪽으로 달아난다
const s2 = snow({
  init: A => { S.KING.r = 2.7; say(A, { t: 'king', k: { i: 77, x: -10.4, z: .1, at: A.now() - 3000, r: PI / 2, team: 0, go: A.now() + 500 - 200, T: 9 } }); const l = [...A.red.slice(0, 4), ...A.blue.slice(0, 4)]; A.run8 = l.map((a, i) => ({ a, x: -4.4 + (i % 4) * 1.2, z: [-1.1, 1.2, -2.6, 2.7, .2, -1.9, 2.0, -.4][i], v: 5.6 + (i * .37 % 1) * 1.5, q: i * .29 % 1 })); for (const a of [...A.red.slice(4), ...A.blue.slice(4)]) away(a); },
  act: (A, s) => { for (const o of A.run8) { const x = o.x + max(-.3, s) * o.v, y = hop((s + o.q * .7) % .72, 0, 1.0, .66); if (o.a.snow) continue; const k = S.kingAt(A.stage.snow.Y, A.play.war.kings[0], A.now()); if (hypot(k.x - x, k.z - o.z) < 2.9 && s > .9 && o.v < 6) { hitS(A, o.a, A.red[0]); continue; } put(o.a, x, y, o.z + sin(s * 6 + o.q * 6) * .12, PI / 2, y > .05 ? 64 : 0); } } });

// ---- 대왕 문어
const octo = (o, g = 'none') => ({ set: { ...base, map: 'octo', bots: 15 }, seed: 5, far: 500, prep: A => { gim(A, g); A.until('run', 2.2); const l = take(A), rd = A.play.rd; rd.atk = []; rd.nap = null; rd.runEnd += 6e4; o.init?.(A, l, rd); A.run(.5); }, ...act(o.act) });
const at = (a, r) => [sin(a) * r, cos(a) * r];
// 붙잡힌 친구가 버둥거리고, 커다란 다리가 옆을 내려친다
const o1 = octo({
  init: (A, l, rd) => { const n = A.now(); A.hold = { i: 501, k: 'grab', n: 6, a: -.92, d: 10.6, at: n - 1500, id: l[0].id, hits: 0, need: 9 }; rd.atk.push(A.hold); rd.atk.push({ i: 502, k: 'slam', n: 0, a: .42, at: n + 500 + 780, hits: 0, need: 99 }); l[0].size = 1.35; A.pos = l.slice(1, 11).map((a, i) => ({ a, an: [.24, .56, .06, -.12, .72, -.62, -.8, .18, .95, -1.0][i], r: [9.6, 8.4, 8.2, 7.4, 10.2, 8.8, 9.6, 6.4, 9.0, 8.2][i], q: i * .31 % 1 })); l.slice(11).forEach(away); },
  act: (A, s) => { const n = A.now(), a0 = A.cast[0], [x, y, z] = O.hang(A.hold, n); put(a0, x + .35, y + .1, z + .8, A.hold.a + sin(s * 9) * .5, 64); a0.vsq += sin(s * 21) * .8; const hit = .78;
    for (const o of A.pos) { const side = o.an > .42 ? 1 : -1, near = abs(o.an - .42) < .45, u = ease((s - hit + .30) / .5), an = o.an + (near ? side * u * .34 : sin(s * 1.5 + o.q * 6) * .02), y = near ? hop(s, hit - .28 + o.q * .1, side > 0 ? 1.9 : 1.0, side > 0 ? .85 : .6) : hop(s, .1 + o.q * .9, 1.2, .7), [x, z] = at(an, o.r); put(o.a, x, y, z, near && s > hit - .25 ? atan2(x, z) + side * .5 : atan2(-x, -z), y > .05 ? 64 : 0); } } });
// 고래의 물대포! 어질어질한 문어에게 모두 박치기, 진주를 되찾는다
const o2 = octo({
  init: (A, l, rd) => { rd.nap = { at: A.now() + 500 + 90, d: 9000, a: 0, hit: 1 }; rd.hp = 40; rd.max = 60; A.stage.octo.wa = 1.5; A.pos = l.slice(0, 13).map((a, i) => ({ a, an: (i - 6) * .23 + (i % 2) * .08, r0: 11.8 - (i % 3) * 1.3, q: i * .37 % 1 })); l.slice(13).forEach(away); },
  act: (A, s) => { for (const [i, o] of A.pos.entries()) { const t0 = .42 + o.q * .55, u = (s - t0) / .34, k = clamp(u), back = clamp((u - 1) / 1.6), r = lerp(lerp(o.r0, 4.3, k * k), 7.0, ease(back)), y = u < 0 ? hop(s, -.35 + o.q * .4, .9, .5) : u < 1 ? .3 + k * 1.4 : 1.7 * (1 - back) + sin(back * PI) * 1.1, [x, z] = at(o.an, r); put(o.a, x, max(0, y), z, atan2(-x, -z), u > 0 && u < 1 ? 1 : y > .05 ? 64 : 0);
    once(A, 'b' + i, t0 + .34, () => say(A, { t: 'bop', id: o.a.id, i: -1, d: 2, hp: 20, ...(i === 6 && { pearl: 2 }) })); } } });

// ---- 유령 저택
const hide = (o, g = 'none') => ({ set: { ...base, map: 'hide', bots: 15 }, seed: 5, far: 300, prep: A => { gim(A, g); A.until('run', 11); const l = take(A), rd = A.play.rd; rd.runEnd += 6e4; for (const a of l) { a.spook = 0; a.flip = 0; a.form = -1; a.me = false; a.warm = 0; } A.B = H.houseOf(rd); o.init?.(A, l, rd); A.run(.6); }, ...act(o.act) });
const morph = (a, k) => { a.form = k; a.pop = 1; a.me = true; a.eye = 1; };
// 숨죽인 호박과 꽃병 뒤로, 등불 든 유령이 스윽
const h1 = hide({
  init: (A, l) => { A.sp = l[0]; A.sp.spook = 1; A.sp.gc = null; A.ph = [[1, 0, 1.15, 5.6], [2, 7, -1.35, 5.2], [3, 1, 3.3, 4.4], [4, 5, -3.3, 4.0]].map(([i, k, x, z]) => (morph(l[i], k), { a: l[i], x, z })); l.slice(5).forEach(away); },
  act: (A, s) => { const u = (s + .5) / 2.3, x = lerp(-5.4, 4.6, u), z = 1.6 + sin(u * PI) * .5, look = ease((s - .55) / .3) * (1 - ease((s - 1.25) / .3)); put(A.sp, x, 0, z, lerp(PI / 2, .25, look), 0); for (const o of A.ph) { put(o.a, o.x, 0, o.z, .1); o.a.warm = s > .4 ? 2 : o.a.warm; } } });
// 번쩍! 번개에 모두의 눈이 드러나고, 우르르 달아난다
const h2 = hide({
  init: (A, l, rd) => { rd.gimmick = 'thunder'; rd.runAt = A.now() + 500 - H.HIDE - 2500 + 330; const S = [[0, -4.4, -1.5], [1, 5.2, -.5]]; for (const [i] of S) { l[i].spook = 1; l[i].gc = null; } A.gs = S.map(([i, x, z]) => ({ a: l[i], x, z })); const K = [0, 7, 2, 1, 5, 8, 9, 3, 0, 10, 2, 11], P = [[-1.5, 5.4], [1.7, 5.7], [.2, 3.4], [-3.7, 4.3], [3.9, 4.5], [-2.2, 1.6], [2.4, 2.0], [-5.6, 2.6], [5.7, 2.9], [-.4, -.6], [1.7, -1.5], [-2.9, -1.8]]; A.ph = P.map(([x, z], i) => { const a = l[i + 2]; morph(a, K[i]); a.me = false; a.eye = 0; return { a, x, z, q: i * .37 % 1, d: atan2(x * .9, 3 + abs(z)) }; }); l.slice(14).forEach(away); },
  act: (A, s) => { for (const [i, o] of A.gs.entries()) { const u = ease((s - .55) / .9), x = lerp(o.x, i ? 2.2 : -1.6, u), z = lerp(o.z, 3.6, u); put(o.a, x, 0, z, atan2(i ? -.5 : .4, 1), s > .75 ? 1 : 0); } for (const o of A.ph) { const t0 = .62 + o.q * .25, u = max(0, s - t0); if (u > 0 && !o.go) { o.go = 1; o.a.me = true; } put(o.a, o.x + sin(o.d) * u * 7.4, hop(s, t0 - .12, .7, .4), o.z + cos(o.d) * u * 7.4, s > t0 ? o.d : .1); } } });

// ---- 꿀꺽 말랑이
const gulp = (o, g = 'none') => ({ set: { ...base, map: 'gulp', bots: 13 }, seed: 5, far: 500, prep: A => { gim(A, g); A.until('run', .6); const l = take(A), rd = A.play.rd; rd.runEnd += 6e4; rd.eat = {}; A.city = G.cityOf(rd); for (const a of l) { a.kk = 1; a.w = 0; a.belly = []; a.inn = 0; a.safeT = 0; } o.init?.(A, l, rd); A.run(.5); }, ...act(o.act) });
const eat = (A, a, o) => { if (A.play.rd.eat[o.i]) return; A.play.rd.eat[o.i] = A.now(); if (o.car !== undefined) G.carAt(A.city, o, A.now()); A.stage.gulp.suck(o, a); a.w += o.t.w; A.stage.av.bump(a.id, 2); };
const big = (a, k) => { a.kk = k; a.size = k; a.big = k; };

const ZR = -2.6, gone = (A, f) => { for (const o of A.city.items) if (f(o)) A.play.rd.eat[o.i] = A.now() + 1e6; };
const use = (A, o, x, z, r = o.r) => { delete A.play.rd.eat[o.i]; return Object.assign(o, { x, z, r }); };
// 자동차는 큰길에서 내려 원하는 자리에 세운다
const park = A => { const l = A.city.cars; A.city.cars = []; for (const o of l) { o.car = undefined; A.play.rd.eat[o.i] = A.now() + 1e6; } return l; };
// 큰길을 굴러 오며 과일을 냠냠. 먹을수록 커진다
const g1 = gulp({
  init: (A, l) => { const cars = park(A); gone(A, o => o.i && o.x > 3 && o.x < 19 && abs(o.z - ZR) < 3.4); const small = A.city.items.filter(o => ['apple', 'donut', 'cone', 'daisy'].includes(o.t.id)); use(A, cars[0], 6.6, 2.4, PI / 2 - .2); use(A, cars[1], 9.6, -7.4, -PI / 2); A.food = small.slice(0, 27).map((o, i) => { const lane = i / 9 | 0; o.s = 1.15; return use(A, o, 5.4 + (i % 9) * 1.02 + lane * .3, ZR + [0, -1.85, 1.8][lane]); }); A.run3 = l.slice(0, 3).map((a, i) => ({ a, z: ZR + [0, -1.85, 1.8][i], x: 3.6 - i * .9, v: [4.1, 3.4, 3.7][i], k: 1 })); l.slice(3).forEach((a, i) => i < 5 ? put(a, 1.6 - i * 1.1, 0, [4.6, -5.6, 5.4, -6.4, 6.9][i], PI / 2) : away(a)); },
  act: (A, s) => { for (const [i, o] of A.run3.entries()) { const x = o.x + (s + .5) * o.v; for (const f of A.food) if (!A.play.rd.eat[f.i] && hypot(f.x - x - .5, f.z - o.z) < .55 + o.k * .3) { eat(A, o.a, f); o.k += i ? .10 : .16; o.a.vsq += 3.5; } o.a.kk = o.a.size = o.k; put(o.a, x, hop((s + 5 + i * .23) % .74, .1, .35, .5), o.z, PI / 2); if (!i) o.a.gape = max(o.a.gape, .3); } } });
// 분수도 집도 자동차도 한입에! 거대한 말랑이가 카메라까지 꿀꺽
const g2 = gulp({
  init: (A, l) => { const I = A.city.items, by = id => I.filter(o => o.t.id === id), cars = park(A); gone(A, o => o.i && o.x > 1 && o.x < 24 && abs(o.z - ZR) < 9); A.meal = [I[0], use(A, by('house')[0], 6.2, -7.2, .5), use(A, by('villa')[0], 8.6, 2.2, PI + .5), use(A, by('truck')[0], 10.4, -6.0, 1.2), use(A, by('lamp')[0], 9.2, -5.0), use(A, by('lamp')[1], 11.2, -.3), use(A, by('tree')[0], 13.2, -6.4), use(A, by('mail')[0], 12.4, -4.4), use(A, by('bench')[0], 7.4, -.6), use(A, cars[0], 5.4, -.4, 1.2), use(A, cars[1], 12.6, 1.0, 1.9)];
    A.boss = l[4]; A.boss.belly = ['house', 'apple', 'bench', 'tree'].map((k, i) => ({ k: G.K[k], hue: 0, q: i + 1 })); A.flee = [0, 1, 2, 3, 5, 6, 7].map((i, j) => ({ a: l[i], x: [7.0, 8.6, 9.8, 6.0, 10.4, 7.8, 11.0][j], z: ZR + [-2.4, 2.3, -3.2, 1.5, 3.0, 3.6, -1.7][j], v: 3.4 + j * .37 % 1.4, q: j * .31 % 1 })); l.slice(8).forEach(away); },
  act: (A, s) => { const k = 5.0 + ease((s + .3) / 1.8) * 1.2, x = -3.4 + (s + .5) * 7.2, b = A.boss; b.kk = b.size = k; if (s < -.4) b.big = k; put(b, x, abs(sin(s * 7)) * .35, ZR, PI / 2 + sin(s * 5) * .12); for (const f of A.meal) if (!A.play.rd.eat[f.i] && f.x - x < k * .62 + f.t.r * .6) { eat(A, b, f); b.vsq += 2; A.stage.shake = .8; } b.gape = max(b.gape, .45 + ease((s - .9) / .5) * .5);
    for (const o of A.flee) { const X = o.x + (s + .5) * o.v; if (!o.in && X - x < k * .55) { o.in = 1; say(A, { t: 'chomp', id: o.a.id, by: b.id, at: A.now() + 9000, to: [0, 0], a: 700, b: 0, safe: 0 }); o.a.size = 1; } if (!o.in) put(o.a, X, hop((s + 5 + o.q) % .6, 0, .7, .52), o.z, PI / 2, 64); } } });

// ---- 말랑 분식집
const cook = (o, g = 'none') => ({ set: { ...base, map: 'cook', bots: 15 }, seed: 5, far: 500, prep: A => { gim(A, g); A.until('run', 3); const l = take(A), rd = A.play.rd; rd.runEnd += 6e4; A.stage.cook.sign.add = () => {}; o.init?.(A, l, rd); A.run(.5); }, ...act(o.act) });

const [KX, KZ] = [-8, -10.25], kc = (A, kit, ev = []) => say(A, { t: 'cook', l: [[0, kit, ev]] });
const crew = (A, l, n) => { l.forEach((a, i) => i < n || away(a)); A.kit = JSON.parse(JSON.stringify(A.play.rd.kits[0])); };
const order = (A, l) => { const n = A.now(); A.kit.q = l.map(([k, d], i) => ({ i: 70 + i, k, l: d, at: n - 9000, till: n + 26000, v: k === 3 ? 1 : 0 })); };
// 떡볶이가 부글부글, 넘칠랑 말랑… 펑!
const k1 = cook({
  init: (A, l) => { crew(A, l, 4); order(A, [[0, [6]], [3, [6]], [1, [7]]]); A.kit.pan = { s: 2, a: 0, b: 0, n: 3, at: A.now() + 5000 }; A.kit.fry = { s: 1, n: 0, at: A.now() + 2500 }; kc(A, A.kit); },
  act: (A, s) => { const P = A.play.rd.kits[0].pan, late = clamp(.52 + (s + .5) / 1.9 * .48); if (P.s === 2) P.at = A.now() + 9500 * (1 - late); const l = A.cast, r = (i, x, z, f = 0, y = 0) => put(l[i], KX + x, y, KZ + z, f, y > .05 ? 64 : 0), j = (q, h = .8) => hop((s + 5 + q) % .5, 0, h * ease((s + .1) / .6), .44);
    r(0, -2.9 + sin(s * 9) * .12, -.9, 1.2, j(0)); r(1, 2.9 + sin(s * 8) * .12, -1.2, -1.2, j(.2)); r(2, lerp(4.6, 2.2, ease(s / 1.2)), -3.4, -PI / 2 - .4, j(.1)); r(3, -4.2 + s * .8, -3.2, .9, j(.35)); once(A, 'boil', 9, () => { A.kit.pan = { s: 0, a: 0, b: 0, n: 0, at: 0 }; A.kit.sp = [[1.6, 1.9, 1.1, A.now() + 7000], [-1.9, 1.5, .9, A.now() + 7000]]; A.kit.q = A.play.rd.kits[0].q; kc(A, A.kit, [['boil', 0, 0, 0, 0]]); A.stage.shake = 1.6; for (const a of l.slice(0, 4)) A.stage.av.bump(a.id, 9); }); } });
// 떡볶이 나왔습니다! 임금 도깨비가 덩실덩실, 엽전이 와르르
const k2 = cook({
  init: (A, l) => { crew(A, l, 4); order(A, [[0, [6]], [3, [6]], [1, [7]]]); kc(A, A.kit); l[0].hand = 6; l[1].hand = 7; l[2].hand = 6; for (const a of l.slice(0, 3)) a.carry = true; },
  act: (A, s) => { const l = A.cast, go = (i, x0, z0, x1, z1, t0, t1) => { const u = clamp((s - t0) / (t1 - t0)), x = lerp(x0, x1, u), z = lerp(z0, z1, u), y = u > 0 && u < 1 ? hop((s - t0) % .36, 0, .5, .34) : hop(s, t1 + .12, 1.3, .55); put(l[i], KX + x, y, KZ + z, u < 1 ? atan2(x1 - x0, z1 - z0) : PI, y > .05 ? 64 : 0); };
    go(0, 5.6, .6, .1, -3.9, -.5, .42); go(1, -5.6, 1.4, -.0 + 3.8, -3.9, -.4, .95); go(2, 1.8, 3.6, -3.9, -3.9, -.3, .72); go(3, -5.6, 2.4, -5.4, -2.6, 0, .9);
    const serve = (k, i, seat, t, item, c, end) => once(A, k, t, () => { A.kit = { ...A.play.rd.kits[0], c: A.play.rd.kits[0].c + c }; const q = [...A.kit.q]; kc(A, { ...A.kit, q }, [['serve', l[i].id, 8 + seat, item, 0, c, end]]); l[i].carry = false; const o = A.stage.cook.seat[seat]; if (o) o.party = 1; });
    serve('a', 0, 1, .46, 6, 7, 3); serve('b', 2, 0, .76, 6, 5, 1); serve('c', 1, 2, 1.0, 7, 5, 1); for (let i = 0; i < 3; i++) { const o = A.stage.cook.seat[i]; if (o?.party) o.hop = max(o.hop, .3 + abs(sin(s * 4))); } once(A, 'more', 1.05, () => A.stage.fx.confetti(KX, 3.4, KZ - 6, 60, 9)); } });

// ---- 달나라
const moon = (o, g = 'none') => ({ set: { ...base, map: 'moon', bots: 15 }, seed: 5, far: 1200, prep: A => { gim(A, g); A.until('run', 7); const l = take(A), rd = A.play.rd; rd.runEnd += 6e4; A.L = A.play.land; A.G = A.L.G; for (const a of l) { a.guard = false; a.safeT = 0; } o.init?.(A, l); A.run(.5); }, ...act(o.act) });
const wipeAll = (A, f = () => true) => { const L = A.L, l = A.G.list.filter(i => L.own[i] && f(...M.mid(A.G, i))); if (l.length) say(A, { t: 'wipe', l: M.pack(l), at: A.now() }); A.stage.moon.puffs = []; for (const id of [...L.paths.keys()]) say(A, { t: 'land', id, c: -1, l: [] }); };
const plant = (A, id, x, z, l) => say(A, { t: 'land', id, c: M.cellAt(A.G, Math.round(x), Math.round(z)), l: M.pack(l), at: A.now() });
const blob = (G, x, z, R, w = 0) => M.disc(G, x, z, R * 1.3).filter(i => { const [a, b] = M.mid(G, i), t = atan2(a - x, b - z); return hypot(a - x, b - z) < R * (1 + .16 * sin(t * 3 + w) + .09 * sin(t * 5 + w * 2)); });
// 둥근 달을 한 바퀴. 여기저기서 꽃밭이 팡팡 핀다
const m1 = moon({
  init: (A, l) => { A.pt = [[0, 2, 10, 5.6, .16], [3, -10, 4, 5.2, .46], [1, 11, 0, 5.4, .76], [6, -2, -7, 6.0, 1.02], [4, 5, 20, 5.0, 1.24], [2, -13, 16, 5.2, 1.42]]; A.w = l.map((a, i) => ({ a, an: i * 2.4, d: 6 + i % 5 * 4.2, v: (i % 2 ? 1 : -1) * 7 })); },
  act: (A, s) => { for (const o of A.w) { const an = o.an + s * o.v / o.d; put(o.a, sin(an) * o.d, 0, cos(an) * o.d, an + (o.v > 0 ? PI / 2 : -PI / 2)); once(A, 'n' + o.a.id, -.45, () => 0); const c = M.cellAt(A.G, o.a.x, o.a.z); if (c >= 0 && c !== o.c) { o.c = c; say(A, { t: 'line', l: [[o.a.id, c]] }); const w = A.L.paths.get(o.a.id); if (w?.length > 12) { A.L.line[w.shift()] = 0; } } }
    for (const [i, x, z, R, t] of A.pt) once(A, 'p' + i, t, () => { plant(A, A.cast[i].id, x, z, blob(A.G, x, z, R, i)); const p = A.stage.moon.on3(x, 1.5, z); }); } });
// 빛나는 선을 끌며 달려와 한 바퀴를 닫으면, 꽃밭이 파도처럼
const RC = [0, -5.2, 4.9], ringAt = a => [RC[0] + sin(a) * RC[2] * 1.12, RC[1] + cos(a) * RC[2]], SHUT = .92;
const m2 = moon({
  init: (A, l) => { wipeAll(A, (x, z) => hypot(x, z + 5) < 11.5); const a = A.hero = l[1]; A.a0 = .25 + 2 * PI * .56; const way = []; for (let k = 0; k <= 300; k++) { const an = .25 + 2 * PI - (2 * PI * k / 300); if (an < A.a0) break; const [x, z] = ringAt(an), c = M.cellAt(A.G, x, z); if (way.at(-1) !== c) way.push(c); } say(A, { t: 'line', l: [[a.id, ...way]] }); A.mate = [l[0], ...l.slice(2, 6)]; l.slice(6).forEach(away); },
  act: (A, s) => { const u = clamp((s + .5) / (SHUT + .5)), an = lerp(A.a0, .25, u), [x, z] = ringAt(an), [x2, z2] = ringAt(an - .03), a = A.hero; put(a, x, s > SHUT ? hop(s, SHUT + .04, 1.7, .72) : 0, z, s > SHUT ? lerp(atan2(x2 - x, z2 - z), .35, ease((s - SHUT) / .2)) : atan2(x2 - x, z2 - z), 0); if (s <= SHUT) { const c = M.cellAt(A.G, x, z), w = A.L.paths.get(a.id); if (w && !w.includes(c)) say(A, { t: 'line', l: [[a.id, c]] }); }
    once(A, 'shut', SHUT, () => { const l = A.G.list.filter(i => { const [p, q] = M.mid(A.G, i); return hypot((p - RC[0]) / 1.12, q - RC[1]) < RC[2] + .5; }); plant(A, a.id, x, z, l); A.stage.fx.confetti(x, 1, z, 50, 8); });
    A.mate.forEach((b, i) => { const t = s * (i % 2 ? 1 : -1) * .8 + i * 1.3, X = [-9.5, 9.2, -6.5, 7.5, 0][i] + sin(t) * 1.4, Z = [-4, -7, 2.2, 1.5, -13][i] + cos(t) * 1.2; put(b, X, hop((s + 5 + i * .17) % .7, .05, .8, .5), Z, t + (i % 2 ? PI / 2 : -PI / 2)); }); } });

// 펑! 너무 커진 말랑이가 색종이로 터진다
const g3 = gulp({
  init: (A, l) => { park(A); gone(A, o => o.i && o.x > 1 && o.x < 18 && abs(o.z - ZR) < 4); A.boss = l[4]; A.boss.belly = ['house', 'tree', 'bench', 'truck'].map((k, i) => ({ k: G.K[k], hue: 0, q: i + 1 })); A.ring = l.filter((a, i) => i !== 4).slice(0, 9); l.slice(10).forEach(a => a !== A.boss && away(a)); },
  act: (A, s) => { const b = A.boss, q = clamp((s + .4) / .62), k = 5 + q * 1.5 + sin(s * 46) * .18 * q; if (s < .2) { b.kk = b.size = k; put(b, 8, 0, ZR, PI / 2 + sin(s * 30) * .06); } once(A, 'pop', .2, () => { say(A, { t: 'burst', id: b.id, w: 6, safe: 0 }); for (let i = 0; i < 4; i++) A.stage.fx.confetti(8 + (i % 2 - .5) * 3, 3 + i * .5, ZR + (i > 1 ? 1.5 : -1.5), 70, 11); A.stage.shake = 2; }); A.ring.forEach((a, i) => { const an = i / 9 * 2 * PI + .3, u = clamp((s - .2) / .5), d = 5.6 + ease(u) * 3.4; put(a, 8 + sin(an) * d, hop(s, .2, 2.6, .8), ZR + cos(an) * d, an + PI, s > .2 ? 64 : 0); }); } });
// 짧은 컷: 같은 무대의 한순간을 다른 자리에서
const cut = (o, t0, cam) => ({ ...o, dur: .5, prep: A => { o.prep(A); if (t0 > 0) A.run(t0); }, cam });

const RS = 34;
export const NEW = {
  mo1: { ...m1, dur: 4 * BEAT, cam: t => { const k = ease(t / 1.8), a = -.85 + k * 1.5, e = .80 + k * .06, d = RS * (2.75 - k * .60); return { p: [sin(a) * cos(e) * d, sin(e) * d - RS, cos(a) * cos(e) * d], l: [sin(a - PI / 2) * 11, -RS * .52, cos(a - PI / 2) * 11], fov: 44, dof: 0, bloom: .35, earth: [sin(a + PI + .60), -.62, cos(a + PI + .60), .17], ring: [sin(a + PI - .50), -.52, cos(a + PI - .50), .05] }; } },
  mo2: { ...m2, dur: 4 * BEAT, cam: t => { const k = ease(t / 1.8); return { near: true, mid: { x: 0, z: -4 }, p: [3.6 - k * 2.9, 2.5 + k * 1.1, 4.6 + k * .7], l: [1.5 - k * 1.6, .3 + k * .2, -3.2], fov: 52, dof: 4, bloom: .35, shake: t > SHUT && t < SHUT + .2 ? 1 : .2, earth: [.30 - k * .1, -.13, -1, .20], ring: [-.62, -.05, -1, .045], f: [0, 1, 0] }; } },
  g1: { ...g1, dur: 4 * BEAT, cam: t => ({ p: [10.6 + t * 3.0, 1.05 + t * .25, ZR + 1.9 - t * .8], l: [4 + t * 3.6, 1.3 + t * .3, ZR + .1], fov: 48, dof: 7, bloom: .2, mb: .6, shake: .3, f: [5.6 + t * 4.1, .7, ZR] }) },
  g2: { ...g2, dur: 4 * BEAT, cam: t => { const k = ease(t / 1.7); return { p: [16.2 + k * .5, .9 + k * .3, ZR + .9 - k * .8], l: [4 + k * 2, 3.4 + k * .4, ZR], fov: 60, dof: 4, bloom: .2, mb: .6, shake: .5 + t, f: [11, 1, ZR] }; } },
  kk1: { ...k1, dur: 4 * BEAT, cam: t => { const k = ease(t / 1.5); return { p: [KX - 1.4 + k * 1.4, 2.7 - k * .15, KZ + 6.0 - k * 1.1], l: [KX, 2.15, KZ - 3], fov: 50, dof: 5, bloom: .3, shake: .3 + t * t * .9, f: [KX, 1.3, KZ], ex: 1.05 }; } },
  kk2: { ...k2, dur: 4 * BEAT, cam: t => { const k = ease(t / 1.5); return { p: [KX + 4.4 - k * 3.6, 1.6 + k * .5, KZ + .4 - k * .8], l: [KX - .3 + k * .2, 1.9 + k * .35, KZ - 5.8 - k * .6], fov: 50 - k * 4, dof: 6, bloom: .32, shake: .5, f: [KX, 1.3, KZ - 5.2], ex: 1.05 }; } },
  s1: { ...s1, dur: 4 * BEAT, cam: t => { const k = ease(t / 1.9); return { p: [9.2 - k * 3.4, 1.0 + k * .35, .4 - k * .3], l: [-3, 1.75, .1], fov: 52, dof: 5, bloom: .22, mb: .7, shake: .5, f: [2.5, 1, 0], ex: 1.02 }; } },
  s2: { ...s2, dur: 4 * BEAT, cam: t => { const k = ease(t / 1.7); return { p: [7.2 + k * 4.6, 2.5 - k * .9, 3.4 - k * 1.6], l: [-3 + k * 5, 1.5 + k * .5, -.3], fov: 54, dof: 5, bloom: .22, mb: .7, shake: .5 + t * 1.4, f: [-1 + t * 5, 1, 0], ex: 1.02 }; } },
  o1: { ...o1, dur: 4 * BEAT, cam: t => { const k = ease(t / 2); return { p: [.9 - k * 1.5, 1.0 + k * .5, 15.4 - k * 1.7], l: [-.6, 4.3, 0], fov: 56, dof: 4, bloom: .25, ex: .94, sat: 1.2, shake: t > .76 && t < 1.2 ? 2.4 : .3, f: [0, 2, 8] }; } },
  o2: { ...o2, dur: 4 * BEAT, cam: t => { const k = ease(t / 1.9); return { p: [-6.5 + k * 3, 2.4 + k * .4, 16.6 - k * 2.4], l: [3.6 - k * 2.6, 4.9, 0], fov: 58, ex: .94, sat: 1.2, dof: 4, bloom: .28, shake: t > .05 && t < 1.1 ? 1.5 : .4, f: [0, 3, 5] }; } },
  h1: { ...h1, dur: 4 * BEAT, cam: t => { const k = ease(t / 1.9); return { p: [.3 - k * .5, 1.25 - k * .1, 9.4 - k * .7], l: [0, 1.15, 2], fov: 40, dof: 11, bloom: .45, sharp: .08, f: [0, .8, 5.4], ex: 1.25, sat: 1.15 }; } },
  h2: { ...h2, dur: 4 * BEAT, cam: t => { const k = ease(t / 1.9); return { p: [0, 3.9 - k * 1.6, 13.4 - k * 1.2], l: [0, 1.6, 0], fov: 50, dof: 4, bloom: .42, shake: t > .3 && t < .7 ? 1.4 : .4, f: [0, 1, 5 + k * 2], ex: 1.25, sat: 1.15 }; } },
  ns1: cut(s1, .30, t => ({ p: [2.6 - t * 1.2, 1.9, 8.6 - t * 1.6], l: [.2, 1.1, -3], fov: 56, dof: 5, bloom: .22, mb: .7, shake: .8 })),
  ns2: cut(s2, .55, t => ({ p: [7.4 + t * 5, .55, 2.0 - t], l: [-1 + t * 5, 2.0, 0], fov: 62, dof: 4, bloom: .22, mb: .7, shake: 1.4 })),
  no1: cut(o1, .55, t => ({ p: [10.4 - t * 2, 1.4, 11.2], l: [2.2, 2.6, 3.4], fov: 58, dof: 4, bloom: .25, shake: t > .2 ? 2.6 : .3, ex: .94, sat: 1.2 })),
  no2: cut(o2, .62, t => ({ p: [2.6 - t * 2, 3.4, 9.6 - t], l: [.2, 3.3, 0], fov: 56, dof: 5, bloom: .25, shake: 1, ex: .94, sat: 1.2 })),
  nh1: cut(h2, .85, t => ({ p: [0, 1.0, 12.4 - t], l: [0, 1.0, 3], fov: 60, dof: 5, bloom: .42, shake: .9, mb: .6, ex: 1.25, sat: 1.15 })),
  nh2: cut(h1, .55, t => ({ p: [.8 - t, 1.0, 5.4 - t * .6], l: [-.3 + t, 1.25, 1.6], fov: 46, dof: 9, bloom: .5, ex: 1.25, sat: 1.15, f: [0, 1, 2] })),
  ng1: cut(g1, .55, t => ({ p: [11.4 + t * 3.6, .75, ZR + .5], l: [7 + t * 4, 1.35, ZR], fov: 58, dof: 6, bloom: .2, mb: .6, shake: .6 })),
  ng2: cut(g3, 0, t => ({ p: [17.6 - t * .6, 2.0, ZR + 2], l: [8, 3.2, ZR], fov: 54, dof: 3, bloom: .22, shake: t > .18 ? 2 : .5 })),
  nk1: cut(k2, 1.0, t => ({ p: [KX + 1.5 - t, 2.2, KZ - 2.6 - t], l: [KX, 2.45, KZ - 6.6], fov: 50, dof: 6, bloom: .32, shake: .8, ex: 1.05 })),
  nk2: cut(k1, .9, t => ({ p: [KX + 1 - t * 1.5, 7.2 - t * 1.6, KZ + 2.6], l: [KX, .8, KZ - .2], fov: 52, dof: 4, bloom: .3, shake: .6, roll: .12, ex: 1.05 })),
  nm1: cut(m2, 1.12, t => ({ near: true, mid: { x: 0, z: -4 }, p: [-2.6 + t * 1.5, 1.5 + t * .6, 2.6], l: [.6, .9, -3.4], fov: 56, dof: 5, bloom: .35, earth: [.12, .02, -1, .24], ring: [-.62, .12, -1, .045] })),
  nm2: cut(m1, .9, t => { const a = 1.9 + t * .7, d = RS * 1.78; return { p: [sin(a) * cos(1.0) * d, sin(1.0) * d - RS, cos(a) * cos(1.0) * d], l: [0, -RS * .16, 0], fov: 46, dof: 0, bloom: .35, roll: .1, earth: [sin(a + PI + .5), -1.3, cos(a + PI + .5), .15] }; }),
};

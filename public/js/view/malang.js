// 말랑이들. 모양은 블렌더에서 만든 models/malang.glb, 찌그러짐과 흔들림은 여기서 계산한다.
import { T, U, inst, mat, whole, Billboards, canvas, clamp, lerp, damp, mtx, lean } from './kit.js';
import { F } from '../core/physics.js';
import { SEA_Y } from '../core/layout.js';
import { Wear } from './wear.js';

export const COLORS = ['#f4483c', '#ffb730', '#f7d51d', '#7ccb35', '#1fbd96', '#3da5f5', '#5a6cf0', '#ff86b4', '#a052dc', '#fbeee0'];
// 겉면: [불투명도, 무늬]  무늬 0 맑은 젤리, 1 반짝이, 2 소용돌이, 3 가루 묻은 떡, 4 속이 안 비침
const LOOK = { star: [.16, 0], flower: [.14, 0], fish: [.14, 0], mochi: [1, 3], glitter: [.72, 1], cheese: [1, 4], pudding: [1, 4], slime: [1, 2] };
const GEL = { star: 1, flower: 1, fish: 1, glitter: 1 };   // 속이 비쳐서 안쪽 면도 그리는 말랑이
const MAW = .27, FLAT = [0, 0], MAX = 60, GREY = new T.Color('#9fb2b6'), PALE = new T.Color('#eafcff');
export const EMOTE_TEXT = ['하하!', '좋아!', '도와줘~', '메롱~', '미안!', '최고야!', '안녕!', '이리 와!', '같이 놀자!'];

// 말랑이 재질. aJel = (옆 흔들림, 앞뒤 흔들림, 불투명도, 무늬)
// part: 'shell' 안쪽 젤리(불투명), 'in' 몸속 장식, 'body' 겉면, 'out' 얼굴과 귀
const VERT = `
  vO = position; vJ = aJel; float code = 1. - uv.y;
  if (code > .05) { transformed.y += sin(uT * 1.5 + code * 2.3) * .022; transformed.x += cos(uT * 1.1 + code * 3.1) * .016; }        // 둥둥 떠다니기
  if (code < -.05) { float q = float(gl_InstanceID) * 1.37, bl = smoothstep(.965, .985, sin(uT * (1.1 + fract(q) * .5) + q * 5.)); transformed.y = mix(transformed.y, -code, bl * .9); }   // 눈 깜빡이기
  float hh = max(0., position.y); transformed.xz += aJel.xy * hh * hh * .5; transformed.y -= dot(aJel.xy, aJel.xy) * hh * .14;`;
const FRAG = {
  shell: `
    float up = smoothstep(0., 1.1, vO.y), ed = 1. - clamp(abs(dot(normalize(vViewPosition), normal)), 0., 1.);
    outgoingLight = diffuseColor.rgb * mix(1.08, .74, up) + mix(diffuseColor.rgb, vec3(1.), .45) * .30 * smoothstep(.5, 0., vO.y) + mix(diffuseColor.rgb, vec3(1.), .4) * ed * ed * .22;
    float sh = hs(floor(vO * 19.)); outgoingLight += step(.955, sh) * smoothstep(.34, .1, length(fract(vO * 19.) - .5)) * .28;`,
  in: `outgoingLight = outgoingLight * .42 + diffuseColor.rgb * .85;`,
  out: `if (abs(vJ.w) > 5.) { vec2 q = vec2(vO.x + sign(vJ.w) * .3, vO.z + vJ.z) / vec2(.8, .63); if (dot(q, q) < .74) discard; }   // 비치는 몸 안에 묻힌 발은 안 그린다
    outgoingLight = outgoingLight * .55 + diffuseColor.rgb * .28; { vec3 n = normalize(normal); outgoingLight += smoothstep(.93, .985, dot(n, normalize(vec3(-.4, .7, .6)))) * .32; }`,
  body: `
    vec3 V = normalize(vViewPosition); float fr = pow(1. - clamp(dot(V, normal), 0., 1.), 2.2), soft = 1. - vJ.z; vec3 col = diffuseColor.rgb; outgoingLight *= .60;
    float spot = smoothstep(.90, .97, dot(normal, normalize(vec3(-.44, .66, .62)))) * .55 + smoothstep(.955, .985, dot(normal, normalize(vec3(.52, .62, .6)))) * .4;   // 스튜디오 조명이 비친 자국
    if (vJ.w > 2.5 && vJ.w < 3.5) {                                          // 찹쌀떡: 보송한 가루
      float n1 = hs(floor(vO * 46.)), n2 = hs(floor(vO * 23. + 9.)); float pw = smoothstep(.55, 1.05, vO.y + (n2 - .5) * .35);
      outgoingLight = mix(outgoingLight * 1.35, col * (.80 + .16 * vO.y), .62) * (.955 + .06 * n1); outgoingLight = mix(outgoingLight, vec3(1.02), pw * (.45 + .4 * n1)); outgoingLight += fr * .10; spot = 0.;
    } else {
      if (vJ.w > 1.5 && vJ.w < 2.5) { float s = sin(dot(vO, vec3(4.6, 7., 2.4)) + 1.5 * sin(vO.x * 3.6 - vO.y * 2.6 + 1.) + 1.2 * sin(vO.z * 4. + vO.x * 2.)); vec3 c2 = mix(col, vec3(1., .86, .03), .8); float lit = dot(outgoingLight, vec3(.33)) / max(.05, dot(col, vec3(.33))); outgoingLight = mix(outgoingLight, c2 * lit * .95, smoothstep(.0, .16, s)); }
      outgoingLight += col * (.16 + .20 * soft) * smoothstep(1., 0., vO.y);
      outgoingLight = mix(outgoingLight, col * .8 + .24, fr * (vJ.w > 3.5 ? .22 : .6)); outgoingLight += spot * (vJ.w > 3.5 ? .45 : 1.);
    }
    if (vJ.w > .5 && vJ.w < 1.5) for (int k = 0; k < 2; k++) {                 // 반짝이 두 겹
      float z = k == 0 ? 10. : 21.; vec3 g = vO * z + float(k) * 5., id = floor(g), f = fract(g) - .5; float h = hs(id); vec3 o = (vec3(hs(id + 2.), hs(id + 5.), hs(id + 8.)) - .5) * .4;
      float tw = step(k == 0 ? .5 : .4, h) * smoothstep(.34, .24, length(f - o)) * (.3 + .7 * abs(sin(uT * 1.6 + h * 80. + dot(V, vec3(9., 7., 0.))))); vec3 hue = .62 + .38 * cos(6.28 * (h * 7. + vec3(0., .33, .67))); outgoingLight = mix(outgoingLight, hue * 1.25, tw * .8); }
    diffuseColor.a = clamp(vJ.z + fr * .45 + spot * .6, 0., 1.);`,
};
function jelly(part) {
  const body = part === 'body', m = new T.MeshStandardMaterial({ vertexColors: true, roughness: body ? .13 : part === 'out' ? .32 : .5, envMapIntensity: body ? .85 : .5, transparent: body, side: part === 'shell' ? T.BackSide : body ? T.FrontSide : T.DoubleSide });
  m.onBeforeCompile = s => {
    s.uniforms.uT = U.time;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aJel; varying vec4 vJ; varying vec3 vO; uniform float uT;').replace('#include <begin_vertex>', '#include <begin_vertex>' + VERT)
      .replace('#include <color_vertex>', 'vColor.rgb = mix(color.rgb * instanceColor.rgb, color.rgb, uv.x);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vJ; varying vec3 vO; uniform float uT; float hs(vec3 p){ return fract(sin(dot(p, vec3(12.98, 78.23, 37.72))) * 43758.5); }').replace('#include <opaque_fragment>', FRAG[part] + '\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'malang-' + part; return m;
}
// 같은 모양을 한꺼번에 그리는 묶음
class Layer {
  constructor(scene, g, m, n = MAX, cast = false) { g = g.clone(); this.n = 0; this.jel = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.jel.setUsage(T.DynamicDrawUsage); g.setAttribute('aJel', this.jel); this.m = inst(g, m, n, { cast }); this.m.instanceColor = lean(this.m, new T.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3)); lean(this.m, this.jel); scene.add(this.m); }
  put(M, c, x = 0, z = 0, op = 1, mode = 0) { const i = this.n++; this.m.setMatrixAt(i, M); this.m.setColorAt(i, c); this.jel.setXYZW(i, x, z, op, mode); }
  end() { const m = this.m; m.count = this.n; m.visible = this.n > 0; this.n = 0; if (m.visible) m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = this.jel.needsUpdate = true; }
}

export class Malangs {
  constructor(scene, S) {
    this.map = new Map(); const add = (g, m, n = MAX) => { const i = inst(g, m, n, { cast: false }); scene.add(i); return i; };
    const mt = Object.fromEntries(['shell', 'in', 'body', 'out'].map(p => [p, jelly(p)])), L = (k, p, n, cast) => S[k] && new Layer(scene, S[k], mt[p], n, cast);
    this.L = { shell: L('body', 'shell'), body: L('body', 'body', MAX, true), cheese: L('cheese_body', 'body', MAX, true), foot: L('foot', 'out', MAX * 2, true), arm: L('arm', 'out', MAX * 2, true) }; this.L.body.m.renderOrder = this.L.cheese.m.renderOrder = 2;
    this.in = {}; this.out = {}; for (const k in LOOK) { this.in[k] = L(k + '_in', 'in'); this.out[k] = L(k + '_out', 'out', MAX, true); }
    this.crown = add(S.crown.clone().scale(1.5, 1.5, 1.5), new T.MeshStandardMaterial({ color: '#ffd021', roughness: .25, emissive: '#ff9d00', emissiveIntensity: .35 }), 1);
    this.ice = add(new T.IcosahedronGeometry(1, 1), new T.MeshStandardMaterial({ color: '#dff6ff', roughness: .1, transparent: true, opacity: .55 })); this.ice.renderOrder = 4;
    this.shade = add(new T.CircleGeometry(1, 20).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#10333a', transparent: true, opacity: .2, depthWrite: false }));
    this.ring = new T.Mesh(new T.RingGeometry(1, 1.2, 40).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .95, depthWrite: false })); this.ring.visible = false; scene.add(this.ring);
    this.lab = canvas(1024, 1024); this.lg = this.lab.getContext('2d'); this.labels = new Billboards(this.lab, 4, 16, MAX); scene.add(this.labels.mesh); this.cells = Array.from({ length: 64 }, (_, i) => i);
    const ec = canvas(768, 384); this.eg = ec.getContext('2d'); this.bub = new Billboards(ec, 3, 3, 24, 12); scene.add(this.bub.mesh); this.redraw();
    this.wear = new Wear(scene); this.M = new T.Matrix4(); this.R = new T.Matrix4(); this.c = new T.Color();
  }
  // 꿀꺽 말랑이의 크게 벌린 입: 몸 앞면의 굴곡에 맞춰 붙인다
  mouth(g) {
    if (this.L.maw) return; const b = this.L.body.m.geometry, P = b.attributes.position, ix = b.index?.array, n = ix ? b.userData.low?.[0] ?? ix.length : P.count, at = i => ix ? ix[i] : i, face = (x, y) => { let z = 0; for (let i = 0; i < n; i += 3) { const a = at(i), c = at(i + 1), d = at(i + 2), ax = P.getX(a), ay = P.getY(a), bx = P.getX(c) - ax, by = P.getY(c) - ay, cx = P.getX(d) - ax, cy = P.getY(d) - ay, k = bx * cy - cx * by; if (Math.abs(k) < 1e-9) continue; const u = ((x - ax) * cy - cx * (y - ay)) / k, v = (bx * (y - ay) - (x - ax) * by) / k; if (u < -.001 || v < -.001 || u + v > 1.001) continue; z = Math.max(z, P.getZ(a) * (1 - u - v) + P.getZ(c) * u + P.getZ(d) * v); } return z; };
    g = whole(g.clone()); const q = g.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i) * .27, y = MAW + q.getY(i) * .20; q.setXYZ(i, x, y - MAW, face(x, y) + .022 + q.getZ(i) * .3); } g.setAttribute('uv', new T.BufferAttribute(new Float32Array(q.count * 2).fill(1), 2)); g.computeVertexNormals(); this.L.maw = new Layer(this.labels.mesh.parent, g, this.L.foot.m.material, MAX);
  }
  redraw() {
    const g = this.eg; g.clearRect(0, 0, 768, 384); EMOTE_TEXT.forEach((s, i) => { const x = i % 3 * 256, y = (i / 3 | 0) * 128; g.fillStyle = '#fff'; g.beginPath(); g.roundRect(x + 14, y + 10, 228, 82, 40); g.fill(); g.beginPath(); g.moveTo(x + 108, y + 88); g.lineTo(x + 128, y + 122); g.lineTo(x + 146, y + 88); g.fill(); g.fillStyle = '#17434b'; g.font = "50px Jalnan, Pretendard, sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x + 128, y + 54, 206); }); this.bub.tex.needsUpdate = true;
    for (const a of this.map.values()) this.label(a);
  }
  label(a) { const g = this.lg, x = a.cell % 4 * 256, y = (a.cell / 4 | 0) * 64; g.clearRect(x, y, 256, 64); g.font = '700 32px Pretendard, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = a.team === undefined ? a.boss ? '#c23a10' : 'rgba(12,54,62,.9)' : ['#b3211a', '#1450b8'][a.team]; g.strokeText(a.name, x + 128, y + 33, 236); g.fillStyle = a.me ? '#ffe14d' : '#fff'; g.fillText(a.name, x + 128, y + 33, 236); this.labels.tex.needsUpdate = true; }
  add(p, me) {
    let a = this.map.get(p.id); if (!a) { a = { id: p.id, x: p.x, y: p.y, z: p.z, r: p.r, f: p.f | 0, buf: [], walk: 0, sp: 0, sq: 0, vsq: 0, wx: 0, wz: 0, vwx: 0, vwz: 0, pvx: 0, pvz: 0, lean: 0, big: 1, emoteT: 0, froz: 0, gh: 0, cell: this.cells.pop() ?? 63, seed: Math.random() * 10 }; this.map.set(p.id, a); }
    Object.assign(a, { team: p.team, name: p.name, kind: p.kind, hue: p.hue, bot: p.bot, boss: !!p.boss, me: !!me, score: p.score || 0, ghost: !!p.ghost, wear: p.wear || null, col: new T.Color(COLORS[p.hue]) }); this.label(a); return a;
  }
  remove(id) { const a = this.map.get(id); if (a) { this.cells.push(a.cell); this.map.delete(id); } }
  clear() { for (const id of [...this.map.keys()]) this.remove(id); }
  // 남의 위치는 조금 늦게, 부드럽게 이어 그린다
  interp(t, dt) {
    for (const a of this.map.values()) { if (a.local) continue; const b = a.buf; if (!b.length) continue;
      while (b.length > 2 && b[1].t <= t) b.shift();
      const p = b[0], q = b[1]; if (!q || t <= p.t) { a.tx = p.x; a.ty = p.y; a.tz = p.z; a.tr = p.r; a.f = p.f; }
      else { const k = clamp((t - p.t) / (q.t - p.t)); if (Math.hypot(q.x - p.x, q.z - p.z) > 5 || q.y - p.y > 4) { a.tx = q.x; a.ty = q.y; a.tz = q.z; if (k > .5) { a.x = q.x; a.y = q.y; a.z = q.z; a.lx = a.x; a.lz = a.z; a.ly = a.y; } } else { a.tx = lerp(p.x, q.x, k); a.ty = lerp(p.y, q.y, k); a.tz = lerp(p.z, q.z, k); } a.tr = q.r; a.f = k > .5 ? q.f : p.f; }
      a.x = damp(a.x, a.tx, 22, dt); a.y = damp(a.y, a.ty, 26, dt); a.z = damp(a.z, a.tz, 22, dt); let d = (a.tr - a.r) % 6.2832; if (d > 3.1416) d -= 6.2832; if (d < -3.1416) d += 6.2832; a.r += d * (1 - Math.exp(-14 * dt)); }
  }
  bump(id, k = 6) { const a = this.map.get(id); if (a) a.vsq -= k; }

  update(dt, now, { leader, party, names = true, near = null, solo = false, floor = null, flow = null, hide = null, eye = null, far = 7.5, bare = null, strip = null, bend = null, tag = 1 }) {       // bend: 둥근 땅 위로 올리는 것(view/moon.js), tag: 이름표 크기.  bare: 0 그대로, 1 몸은 다른 데서 그린다(이름과 그림자만), 2 아예 안 그린다.  strip: 이 맵에서 잠깐 벗는 자리(view/wear.js)
    const t = U.time.value, { M, R, c } = this; dt = Math.max(dt, .001); let i = 0, ic = 0, sh = 0, cr = 0; const L = this.L;
    this.labels.begin(); this.bub.begin(); this.ring.visible = false;
    let all = this.map.values(); if (this.L.maw) { all = [...all]; if (all.some(a => a.inn)) all.sort((a, b) => (b.inn ? 1 : 0) - (a.inn ? 1 : 0)); }      // 배 속에 든 말랑이를 먼저 그려야 비쳐 보인다
    for (const a of all) { if (i >= MAX) break;
      let vx = (a.x - (a.lx ?? a.x)) / dt, vz = (a.z - (a.lz ?? a.z)) / dt, vy = (a.y - (a.ly ?? a.y)) / dt; a.lx = a.x; a.ly = a.y; a.lz = a.z; const tele = Math.hypot(vx, vz) > 45 || Math.abs(vy) > 60; if (tele) vx = vz = vy = 0;
      const seat = a.seat, af = seat ? a.f & (F.AIR | F.GHOST | F.AWAY) : a.f, sp = seat ? 0 : Math.hypot(vx, vz), swim = af & F.SWIM, splat = af & F.SPLAT, air = af & (F.AIR | F.SPLAT), dash = af & F.DASH, froz = af & F.FROZEN, away = af & F.AWAY, dance = party && !swim;
      a.sp = damp(a.sp, flow && !air && !swim ? Math.min(13, Math.hypot(vx, vz - flow(a))) : sp, 12, dt); const [fy, ft] = floor ? floor(a.x, a.z, a.y) : FLAT;
      // 위아래로 찌그러지기 (용수철)
      if (a.wasAir && !air && !swim) a.vsq = -7.5; if (!a.wasAir && air) a.vsq = 5; a.wasAir = air;
      const soft = a.kind === 'cheese' ? 130 : a.kind === 'mochi' ? 170 : 210, rest = air ? clamp(vy * .022, -.12, .3) : 0;
      for (let k = 0; k < 2; k++) { const h = dt / 2; a.vsq += (-(a.sq - rest) * soft - a.vsq * 9.5) * h; a.sq = clamp(a.sq + a.vsq * h, -.48, .5);
        // 머리가 늦게 따라오는 흔들림
        const ax = clamp((vx - a.pvx) / dt, -90, 90), az = clamp((vz - a.pvz) / dt, -90, 90); a.vwx += (-a.wx * 150 - a.vwx * 8 - ax * 1.15) * h; a.vwz += (-a.wz * 150 - a.vwz * 8 - az * 1.15) * h; a.wx = clamp(a.wx + a.vwx * h, -.42, .42); a.wz = clamp(a.wz + a.vwz * h, -.42, .42); }
      a.pvx = damp(a.pvx, vx, 18, dt); a.pvz = damp(a.pvz, vz, 18, dt);
      a.walk += a.sp * dt * 2.1 / Math.max(1, a.big * .8); a.spl = damp(a.spl || 0, splat ? 1 : 0, splat ? 30 : 9, dt); const skin = bare ? bare(a) : 0; if (seat === 'off' || skin === 2) { a.emoteT -= dt; continue; } a.big = damp(a.big, (af & F.GIANT ? 1.9 : 1) * (a.size || 1), 7, dt); a.clear = damp(a.clear || 0, a.size > 1.35 && !bend ? 1 : 0, 5, dt); a.gh = damp(a.gh, a.ghost ? 1 : 0, 4, dt); a.froz = damp(a.froz, froz ? 1 : 0, 14, dt); a.lean = damp(a.lean, dash ? 1.25 : a.sp * .03, 14, dt);
      const w = Math.min(1, a.sp / 4), bob = air || swim ? 0 : Math.abs(Math.sin(a.walk)) * .16 * w * a.big, idle = Math.sin(t * 2.4 + a.seed) * .025 * (1 - w), hop = dance ? Math.abs(Math.sin(t * 6 + a.seed)) * .6 : 0;
      const B = a.big, sy = 1 + a.sq + idle + (air || swim ? 0 : Math.sin(a.walk * 2) * .05 * w), sx = 1 / Math.sqrt(Math.max(.4, sy));
      let y = a.y + bob + hop; if (swim) y = SEA_Y - .15 + Math.sin(t * 2.4 + a.seed) * .12;
      const roll = (air || swim ? Math.sin(t * 5 + a.seed) * .16 : Math.sin(a.walk) * .16 * w) + (dance ? Math.sin(t * 6 + a.seed) * .16 : 0);
      M.copy(mtx(a.x, y + .045, a.z, 1, 1, 1, 0, a.r)).multiply(mtx(0, dash ? .2 : 0, 0, sx * B * (1 + a.spl * .38), sy * B * (1 + a.spl * .2), sx * B * (1 - a.spl * .68), splat ? 0 : a.lean, 0, splat ? Math.sin(a.seed * 9) * .3 : roll)); if (seat) M.copy(seat).multiply(mtx(0, hop * .4, 0, sx, sy, sx)); const W = bend ? bend.bend(a.x, a.z, this.W ??= new T.Matrix4()) : null, lay = m => W ? m.premultiply(W) : m; if (W) M.premultiply(W); (a.Mx ??= new T.Matrix4()).copy(M); a.toss = Math.max(0, (a.toss || 0) - dt);      // 카트에 탄 말랑이는 자리에 붙어 다닌다
      const cs = Math.cos(a.r), sn = Math.sin(a.r), jx = a.wx * cs - a.wz * sn, jz = a.wx * sn + a.wz * cs, [op, mode] = LOOK[a.kind] || LOOK.star, k = LOOK[a.kind] ? a.kind : 'star', al = lerp(lerp(op, .3, a.gh), .13, a.clear);
      c.copy(a.col); if (away) c.lerp(GREY, .7); if (a.gh > .01) c.lerp(PALE, a.gh * .6);
      if (!skin) { if ((GEL[k] || a.clear > .05) && a.gh < .5) L.shell.put(M, c, jx, jz); (k === 'cheese' ? L.cheese : L.body).put(M, c, jx, jz, al, mode); if (a.clear < .5) this.in[k]?.put(M, c, jx, jz); if (a.gape > .05 && L.maw) { const g = .55 + .5 * Math.sin(Math.min(1, a.gape * 1.25) * Math.PI * .5); L.maw.put(R.multiplyMatrices(M, mtx(0, MAW, 0, g, g, 1)), c, jx, jz); } this.out[k].put(M, c, jx, jz);
      const see = GEL[k] ? 9 : 0; for (const s of [-1, 1]) { if (seat) { const up = air || dance ? 2.3 + Math.sin(t * 20 + s) * .3 : 1.0; L.arm.put(R.multiplyMatrices(M, mtx(s * .76 + jx * .2, .60, .20 + jz * .2, 1, 1, 1, air || dance ? 0 : -1.25, 0, s * up)), c); continue; } const ph = a.walk + (s > 0 ? Math.PI : 0); const fz = lerp(.45, .2, Math.max(w, air ? 1 : 0)) + Math.cos(ph) * .3 * w; L.foot.put(R.multiplyMatrices(M, mtx(s * .3, .1 + (air ? -.07 : Math.max(0, Math.sin(ph)) * .17 * w), fz, 1, 1, 1, air ? .5 : 0)), c, 0, 0, fz, s * see);
        const up = a.carry ? 2.55 + Math.sin(t * 9 + s) * .06 : air || dance || swim ? 2.35 + Math.sin(t * 20 + s) * .3 : dash ? 2.8 : .42 + Math.sin(t * 2 + a.seed) * .07; L.arm.put(R.multiplyMatrices(M, mtx(s * .81 + jx * .2, .53, .04 + jz * .2, 1, 1, 1, a.toss > 0 && s > 0 ? -2.4 + (1 - a.toss / .26) * 3 : Math.sin(ph) * .8 * w * (air ? 0 : 1), 0, a.toss > 0 && s > 0 ? .5 : s * up)), c); } }
      const off = a.wear && strip ? strip(a) : 0, hatUp = a.wear && !skin ? this.wear.put(a, M, c, jx, jz, dt, off, !!(air || dash || swim)) * B : 0; if (a.wear?.[3] && !skin && !(off & 8) && !tele && !a.inn) this.wear.trail(a, seat ? M.elements[12] : a.x, seat ? M.elements[13] : y, seat ? M.elements[14] : a.z, vx * dt, vz * dt, dt, a.mill || 0);
      if (a.froz > .03) this.ice.setMatrixAt(ic++, lay(mat(a.x, y + .55 * B, a.z, 1.08 * B * a.froz, .95 * B * a.froz, 1.08 * B * a.froz, a.seed, a.seed)));
      if (a.id === leader) this.crown.setMatrixAt(cr++, R.multiplyMatrices(M, mtx(jx, (a.team === undefined ? 1.48 : 1.78) + hatUp / B + Math.sin(t * 3) * .05, jz, 1 / Math.sqrt(Math.max(1, B)), undefined, undefined, 0, t * 2)));
      const over = !seat && !swim && y > fy - .4; if (over) { const k = B * .86 * clamp(1 - (y - fy) * .09, .3, 1); if (!W) this.shade.setMatrixAt(sh++, mtx(a.x, fy + .035, a.z, k, 1, k, ft)); }
      if (a.me && over && !party) { this.ring.visible = true; this.ring.position.set(a.x, fy + .06, a.z); this.ring.rotation.x = ft; const s = B * (1 + Math.sin(t * 5) * .05); this.ring.scale.set(s, 1, s); if (W) { this.ring.position.y = .09; this.ring.position.applyMatrix4(W); this.ring.quaternion.setFromRotationMatrix(W); } else if (this.bent) this.ring.quaternion.identity(); this.bent = !!W; }
      let hx = seat ? M.elements[12] : a.x, hz = seat ? M.elements[14] : a.z; const cd = seat && eye ? clamp(Math.hypot(hx - eye.x, hz - eye.z) / 13, .3, 1) : 1, top = (seat ? M.elements[13] : y) + 1.36 * B * sy + (a.team === undefined ? 0 : .3) + (a.id === leader ? .45 : 0) + hatUp + (a.up || 0); let head = top; if (W) { const v = (this.v ??= new T.Vector3()).set(a.x, top, a.z).applyMatrix4(W); hx = v.x; head = v.y; hz = v.z; } const close = !near || a.me ? 1 : solo ? 0 : clamp(((seat ? 30 : far) - Math.hypot(a.x - near.x, a.z - near.z, (a.y - near.y) * 2)) / 1.5); if (names && close > .02 && (a.me || !hide?.(a))) this.labels.add(hx + a.wx * .4, head, hz, (a.me ? 2.6 : 2) * cd * tag, (a.me ? .65 : .5) * cd * tag, a.cell, (a.me ? 1 : .8) * close);
      a.emoteT -= dt; if (a.emoteT > 0) { const q = clamp((1.9 - a.emoteT) * 6); this.bub.add(hx, head + (names ? .6 : .1), hz, 2.3 * cd, 1.15 * cd, a.emote, clamp(a.emoteT * 4), q < 1 ? q * 1.15 : 1); }
      i++;
    }
    for (const o of [L, this.in, this.out]) for (const k in o) o[k]?.end();
    for (const [m, n] of [[this.ice, ic], [this.shade, sh], [this.crown, cr]]) { m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true; }
    this.wear.end(dt); this.labels.end(); this.bub.end();
  }
}

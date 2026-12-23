// 구르는 통 건너기의 화면: 방석 통, 뚜껑, 졸린 혹, 꽈배기 담장, 미끌미끌 슬라임. 모양은 블렌더에서 만든 models/roll.glb
import { T, U, inst, mat, vinyl, Billboards, loadShapes, clamp, damp, backOut, CHOICE } from './kit.js';
import { R, W, PADS, EDGE, spin, columns, lids, opening, bumps, walls, wallLen, risen, segOf, segX, surf, tilt } from '../core/roll.js';
import { SEA_Y } from '../core/layout.js';
const PAD = Math.PI * 2 / PADS, SLIME = '#7a35e8', NAP = ['#ff9ec4', '#8fd8ff', '#ffd76a', '#a5e887', '#c9a6ff'].map(c => new T.Color(c));

// 방석 재질. 점 색 = (그늘, 밝은 방석, 구멍 속), aSt = (슬라임 퍼진 정도, 칸 무늬, 통 각도, 반짝임)
function cushion() {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .3, envMapIntensity: .75 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uT: U.time, uS: { value: new T.Color(SLIME) } });
    s.vertexShader = 'attribute vec4 aSt; varying vec4 vS; varying vec3 vK; varying vec2 vP;\n' + s.vertexShader
      .replace('#include <color_vertex>', 'vColor.rgb = instanceColor.rgb; vK = color.rgb; vS = aSt;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        { vec4 w = instanceMatrix * vec4(position, 1.); vP = vec2(w.x, atan(w.z, w.y + ${R}.) * ${R}.); float up = smoothstep(${R - 1.2}, ${R - .6}, length(position.yz)); transformed.yz *= 1. + up * clamp(aSt.x * 1.6 - .3, 0., 1.) * .014; }`);
    s.fragmentShader = `uniform float uT; uniform vec3 uS; varying vec4 vS; varying vec3 vK; varying vec2 vP; float gSl;
      float h2(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
      float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
      float goo(vec2 p){ p.y -= uT * .9; return vn(p * .75 + vS.y) * .6 + vn(p * 1.9 + 7.) * .28 + vn(p * 4.1) * .12; }\n` + s.fragmentShader
      .replace('#include <color_fragment>', `{ vec3 c = vColor.rgb; c = mix(c, mix(c, vec3(1.), .5), vK.g); c *= mix(vec3(1.), c * .55 + .45, 1. - vK.r) * (.34 + .66 * vK.r); c = mix(c, vColor.rgb * .10, vK.b * .92);
        float g = goo(vP); gSl = smoothstep(.0, .09, vS.x * 1.25 - g) * (1. - vK.b) * step(.001, vS.x); float rimS = gSl * (1. - smoothstep(.09, .26, vS.x * 1.25 - g));
        diffuseColor.rgb = mix(c, mix(uS, uS * 1.5 + .16, smoothstep(.45, .75, g)) * (.72 + .28 * vK.r), gSl); diffuseColor.rgb *= 1. - rimS * .35; }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .06, gSl);')
      .replace('#include <normal_fragment_maps>', `if (gSl > .01) { float e = .12; vec2 d = vec2(goo(vP + vec2(e, 0.)) - goo(vP - vec2(e, 0.)), goo(vP + vec2(0., e)) - goo(vP - vec2(0., e))) / (2. * e); float a = vP.y / ${R}.; vec3 tx = vec3(1., 0., 0.), ty = vec3(0., -sin(a), cos(a)); normal = normalize(normal - mat3(viewMatrix) * (tx * d.x + ty * d.y) * .85 * gSl); }`)
      .replace('#include <opaque_fragment>', `{ vec3 V = normalize(vViewPosition); float f = pow(1. - clamp(dot(V, normal), 0., 1.), 2.6); outgoingLight += (diffuseColor.rgb * .6 + .35) * f * .34 * vK.r * (1. - vK.b); outgoingLight += vColor.rgb * vS.w * (.35 + .35 * sin(vP.y * 1.2 - uT * 9.)) * vK.r;
        vec3 L = normalize(mat3(viewMatrix) * vec3(-.35, .8, .5)); outgoingLight += gSl * smoothstep(.93, .985, dot(normal, L)) * .55; }\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'cushion'; return m;
}
// 제 색과 입힌 색이 섞인 재질 (uv.x = 1 이면 제 색)
function toy(o) { const m = vinyl(o, .45), f = m.onBeforeCompile; m.onBeforeCompile = s => { f(s); s.vertexShader = 'attribute vec2 uv1x;\n' + s.vertexShader.replace('#include <color_vertex>', 'vColor.rgb = mix(color.rgb * instanceColor.rgb, color.rgb, uv1x.x);'); }; m.customProgramCacheKey = () => 'toy'; return m; }
const colored = (g, m, n, o) => { if (g.attributes.uv) { g.setAttribute('uv1x', g.attributes.uv); g.deleteAttribute('uv'); } const i = inst(g, m, n, o); i.instanceColor = new T.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); return i; };

export class Drum {
  constructor(scene, cv) {
    this.g = new T.Group(); this.g.visible = false; scene.add(this.g); this.signs = new Billboards(cv, 2, 4, 4, 9); this.g.add(this.signs.mesh);
    this.seg = Array.from({ length: 4 }, () => ({ a: 0, off: 0, slime: 0, glow: 0, pop: 1 })); this.t = 0; this.spray = 0; this.M = new T.Matrix4(); this.c = new T.Color(); this.bz = new Map();
  }
  // 이 맵을 처음 열 때만 모형을 받아 온다
  load(url = 'models/roll.glb') {
    return this.wait ??= loadShapes(url).then(S => {
      const cm = cushion(), st = n => { const a = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4); a.setUsage(T.DynamicDrawUsage); return a; }, G = this.g, V = (g, m, n, o) => { const i = colored(g, m, n, o); G.add(i); return i; };
      this.col = V(S.col, cm, 8, { receive: true }); S.col.setAttribute('aSt', this.cs = st(8)); this.edge = V(S.edge, cm, 8, { receive: true, cast: false }); S.edge.setAttribute('aSt', this.es = st(8));
      const tm = toy({ roughness: .24, envMapIntensity: .8 }); this.lid = V(S.lid, tm, 40, { cast: false, receive: true }); this.bump = V(S.bump, tm, 32, { receive: true }); this.wall = Object.fromEntries([2, 3, 4].map(n => [n, V(S['wall' + n], tm, 16, { receive: true })]));
      this.candy = V(S.candy, tm, 2, { receive: true }); this.beads = V(S.beads, tm, 5, { receive: true }); this.ready = true;
    });
  }
  // 말랑이가 선 자리의 높이와 기울기, 발밑이 움직이는 빠르기
  floor(x, z) { return [Math.max(SEA_Y - 2, surf(z)), Math.abs(z) < R * .97 ? tilt(z) : 0]; }
  flow(a, rd, now) { return spin(rd, now, segOf(a.x, rd.n2 || 4))[1] * R; }
  update(dt, now, rd, bodies, fx, cb, focus, me, world) {
    this.t += dt; if (!this.ready) { this.load(); return; }
    const n = rd.n2 || 4, ph = rd.phase, t = this.t, key = n + ':' + (rd.n || 0), M = this.M, c = this.c, wide = 2 * W / n; if (key !== this.key) { this.key = key; this.seg.forEach(s => { s.pop = 0; }); }
    const open = ph === 'reveal' && now >= rd.revealAt, C = columns(n), lock = ph === 'lock' ? clamp((now - rd.lockAt) / 260) : ph === 'reveal' ? 1 - clamp((now - rd.revealAt) / 400) : 0;
    this.seg.forEach((s, i) => {
      if (i >= n) return; const [a, v] = spin(rd, now, i), jump = a - s.a; if (Math.abs(jump) > .5) s.off += -((jump % (2 * PAD) + 3 * PAD) % (2 * PAD) - PAD); s.a = a; s.v = v; s.off = damp(s.off, 0, 7, dt); s.pop = Math.min(1, s.pop + dt * 2.2 / (1 + i * .25));
      const bad = open && i !== rd.answer; s.slime = damp(s.slime, bad ? 1 : 0, bad ? 2.6 : 5, dt); s.glow = damp(s.glow, open && !bad ? 1 : 0, 6, dt);
      // 볼풀과 닿은 곳에서는 공이 출렁이고, 슬라임이 튄다
      if (Math.random() < dt * Math.min(9, Math.abs(v) * R * 1.6)) world.poke(segX(i, n) + (Math.random() - .5) * wide, (Math.random() < .5 ? -1 : 1) * 8.9, .05 + Math.min(.4, Math.abs(v) * .22));
      if (bad && Math.random() < dt * 26 * (1 - clamp((now - rd.revealAt) / 5000))) { const z = -3 + Math.random() * 8; fx.drip(segX(i, n) + (Math.random() - .5) * wide * .9, surf(z) + .3, z, SLIME, 1); }
    });
    if (open && this.done !== rd.revealAt) { this.done = rd.revealAt; if (now - rd.revealAt < 1500) { const x = segX(rd.answer, n); fx.confetti(x, 1.5, -1, 90, 11); fx.ring(x, .4, 0, wide * .8, .8, '#ffffff'); } }
    const turn = i => this.seg[i].a + this.seg[i].off, pop = i => .94 + .06 * backOut(this.seg[i].pop), paint = (m, k, i) => m.setColorAt(k, c.set(CHOICE[i])), state = (b, k, i) => { const s = this.seg[i]; b.setXYZW(k, s.slime, i * 3.7, 0, s.glow); };
    C.forEach((q, k) => { const p = pop(q.seg); this.col.setMatrixAt(k, mat(q.x, -R, 0, q.w / 3, p, p, turn(q.seg) + q.turn * PAD)); paint(this.col, k, q.seg); state(this.cs, k, q.seg); }); this.col.count = C.length;
    for (let i = 0; i < n; i++) for (const s of [0, 1]) { const k = i * 2 + s, x = -W + i * wide + (s ? wide - EDGE : EDGE), p = pop(i); this.edge.setMatrixAt(k, mat(x, -R, 0, 1, p, p, turn(i), s ? 0 : Math.PI)); paint(this.edge, k, i); state(this.es, k, i); } this.edge.count = n * 2; this.cs.needsUpdate = this.es.needsUpdate = true;
    // 통 겉면의 자리 (각도 f, 높이 h)
    const on = (x, f, h, sx, sy = sx, sz = sx, ry = 0) => M.copy(mat(x, -R, 0, 1, 1, 1, f)).multiply(mat(0, R + h, 0, sx, sy, sz, 0, ry));
    const op = opening(rd, now); let m = 0; for (const o of lids(rd)) { const k = o.fix ? 0 : op, s = Math.max(.001, 1 - k * k); this.lid.setMatrixAt(m, on(o.x, o.f + turn(o.seg), -.06 - k * 1.9 + (k > 0 && k < .35 ? .35 * Math.sin(k / .35 * 3.14) : 0), s * o.w / 3, s, s, k * 5)); this.lid.setColorAt(m++, c.set('#ffffff')); } this.lid.count = m;
    const up = risen(rd, now), grow = Math.max(.001, backOut(up)); m = 0;
    bumps(rd).forEach((o, i) => { const f = o.f + turn(o.seg), y = surf(R * Math.sin(f)); let hit = this.bz.get(i) || 0; for (const a of bodies) if (Math.cos(f) > 0 && Math.hypot(a.x - o.x, a.z - R * Math.sin(f)) < 1.75 && Math.abs(a.y - y) < 1.4) hit = Math.max(hit, .8); hit = damp(hit, 0, 3, dt); this.bz.set(i, hit);
      const b = Math.sin(t * 2.2 + i) * .05 + Math.sin(t * 26) * hit * .16; this.bump.setMatrixAt(m, on(o.x, f, -.08, grow * (1 - b * .6), grow * (1 + b), grow * (1 - b * .6), Math.sin(i * 7) * .4)); this.bump.setColorAt(m++, NAP[i % 5]); }); this.bump.count = m;
    for (const k in this.wall) { const w = this.wall[k]; m = 0; if (+k === n) for (const o of walls(rd)) { w.setMatrixAt(m, on(o.x, o.f + turn(o.seg), -.08, grow, grow, grow)); w.setColorAt(m++, c.set('#ffffff')); } w.count = m; }
    [-1, 1].forEach((s, i) => this.candy.setMatrixAt(i, mat(s * (W + .62), -R, 0, 1, 1, 1, turn(i ? n - 1 : 0) * .5))); this.candy.count = 2;
    m = 0; for (let i = 1; i < n; i++) { const p = 1 + lock * .075; this.beads.setMatrixAt(m++, mat(-W + i * wide, -R, 0, 1 + lock * .5, p, p, t * .1)); } this.beads.count = m;
    for (const q of [this.col, this.edge, this.lid, this.bump, this.candy, this.beads, ...Object.values(this.wall)]) { q.visible = q.count > 0; if (q.visible) q.instanceMatrix.needsUpdate = q.instanceColor.needsUpdate = true; }
    // 보기 표지판
    this.signs.begin(); if (rd.c && ['decide', 'lock', 'reveal'].includes(ph)) rd.c.forEach((_, i) => { const e = (now - rd.decideAt) / 1000 - i * .08, p = clamp(e / .35), good = open && i === rd.answer, bad = open && !good, w = Math.min(5, wide - .8), far = 1 + .75 * (clamp(Math.hypot(focus.y + 1, focus.z + 7.6) / 17, .7, 2.6) - 1), keep = Math.min(1, (wide - .35) / (w * far)); this.signs.add(segX(i, n), -1.3 + (good ? Math.abs(Math.sin(t * 6)) * .5 : 0), -7.6, w, w / 2, i, bad ? .35 : 1, (p < 1 ? backOut(p) : good ? 1.12 : 1) * keep); }); this.signs.end();
  }
}

// 꼬리 뺏기의 화면: 밤의 젤리 놀이터와 반짝이는 꼬리 줄. 모양은 블렌더에서 만든 models/yard.glb
import { T, inst, mat, vinyl, colored, loadShapes, canvas, clamp, damp, lerp, mtx, lean } from './kit.js';
import { YARDS, yardOf, floorAt, inTunnel, drag, flyAt, flyCount, free, GOLD, WHEEL } from '../core/yard.js';
import { rngFrom } from '../core/layout.js';
import { COLORS } from './malang.js';
const HUE = [...COLORS, '#ffd21e'].map(c => new T.Color(c).lerp(new T.Color('#fff'), .12)), WHITE = new T.Color('#fff'), WARM = new T.Color('#ffc45e'), MINT = new T.Color('#7dffd8'), FLY = new T.Color('#e8ff7a');
const JELLY = ['#7c6bff', '#23c7b4', '#ff8a4c'].map(c => new T.Color(c)), PADS = ['#ffc02e', '#38b6ff', '#8be04e'].map(c => new T.Color(c)), LAMPS = [152, 196, 236, 278, 318, 358, 32], SHOW = 16, BEADS = 420;

// 스스로 빛나는 곳이 있는 재질 (uv.x: 1 제 색, 0 입힌 색, 2 제 색으로 빛남, -1 입힌 색으로 빛남)
export function lit(o) {
  const m = vinyl(o, .45), f = m.onBeforeCompile; m.onBeforeCompile = s => { f(s); s.vertexShader = 'attribute vec2 uv1x; varying float vG;\n' + s.vertexShader.replace('#include <color_vertex>', 'vColor = vec4(mix(color.rgb * instanceColor.rgb, color.rgb, clamp(uv1x.x, 0., 1.)), 1.); vG = step(1.5, uv1x.x) + step(.5, -uv1x.x);');
    s.fragmentShader = 'varying float vG;\n' + s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight, diffuseColor.rgb * (.78 + .34 * clamp(dot(normalize(vViewPosition), normal), 0., 1.)) + vec3(.22) * rimF, clamp(vG, 0., 1.));\n#include <opaque_fragment>'); };
  m.customProgramCacheKey = () => 'lit'; return m;
}
// 빛 번짐: 카메라를 보는 것(flat 0)과 바닥에 깔리는 것(flat 1)
export class Glow {
  constructor(max, flat) {
    const g = new T.PlaneGeometry(1, 1); this.a = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4); this.b = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4); for (const x of [this.a, this.b]) x.setUsage(T.DynamicDrawUsage); g.setAttribute('aPos', this.a); g.setAttribute('aCol', this.b); this.max = max; this.n = 0;
    this.mesh = new T.InstancedMesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: `attribute vec4 aPos; attribute vec4 aCol; varying vec2 q; varying vec4 c; void main(){ q = position.xy * 2.; c = aCol; ${flat ? 'vec4 p = viewMatrix * vec4(aPos.xyz + vec3(position.x, 0., -position.y) * aPos.w, 1.);' : 'vec4 p = viewMatrix * vec4(aPos.xyz, 1.); p.xy += position.xy * aPos.w;'} gl_Position = projectionMatrix * p; ${flat ? '' : 'vec4 f = projectionMatrix * (p + vec4(0., 0., min(aPos.w * .8, 1.8), 0.)); gl_Position.z = f.z / f.w * gl_Position.w;'} }`,
      fragmentShader: `varying vec2 q; varying vec4 c; void main(){ float d = clamp(1. - length(q), 0., 1.); gl_FragColor = vec4(c.rgb * d * d * ${flat ? '1.' : '(1. + 1.6 * d * d * d)'} * c.a, 1.); }` }), max); this.mesh.frustumCulled = false; this.mesh.renderOrder = flat ? 1 : 5; lean(this.mesh, this.a, this.b);
  }
  add(x, y, z, s, c, a) { if (this.n >= this.max) return; this.a.setXYZW(this.n, x, y, z, s); this.b.setXYZW(this.n++, c.r, c.g, c.b, a); }
  end() { this.mesh.count = this.n; this.mesh.visible = this.n > 0; this.a.needsUpdate = this.b.needsUpdate = true; this.n = 0; }
}

export class Yard {
  constructor(scene) { this.g = new T.Group(); this.g.visible = false; scene.add(this.g); this.t = 0; this.size = -1; this.sq = [0, 0, 0].map(() => ({ y: 0, v: 0 })); this.fade = [1, 1, 1]; this.lands = {}; }
  // 이 맵을 처음 열 때만 모형을 받아 온다
  load(world, url = 'models/yard.glb') {
    return this.wait ??= loadShapes(url).then(S => {
      const m = this.m = lit({ roughness: .3, envMapIntensity: .8 }), add = (g, n, o, mt = m) => { const i = colored(g.clone(), mt, n, o); this.g.add(i); return i; };
      this.star = add(S.star, BEADS, { cast: false }); this.wheel = add(S.wheel, 1, { receive: true }); this.pad = add(S.pad, 3, { receive: true }); this.post = add(S.post, 60, { receive: true }); this.lamp = add(S.lamp, LAMPS.length); this.grass = add(S.grass, 90, { cast: false, receive: true });
      this.tunnel = [0, 1, 2].map(() => { const mt = lit({ roughness: .14, envMapIntensity: 1, transparent: true, opacity: .6, depthWrite: false, side: T.DoubleSide }), i = add(S.tunnel, 1, { receive: true }, mt); i.renderOrder = 3; return i; });
      this.moonM = lit({ roughness: .6 }); this.moon = colored(S.moon.clone(), this.moonM, 1, { cast: false }); this.moon.setMatrixAt(0, mtx()); this.moon.count = 1; this.moon.scale.setScalar(1.75); this.moon.position.set(.6, -6.6, 0); world.claw.add(this.moon);
      this.line = inst(new T.CylinderGeometry(.045, .045, 1, 6).translate(0, .5, 0), new T.MeshBasicMaterial({ transparent: true, opacity: .55 }), BEADS, { cast: false }); this.line.instanceColor = new T.InstancedBufferAttribute(new Float32Array(BEADS * 3).fill(1), 3); this.g.add(this.line);
      this.halo = new Glow(620, 0); this.pool = new Glow(420, 1); this.g.add(this.halo.mesh, this.pool.mesh); this.ready = true;
    });
  }
  // 땅: 언덕이 솟은 둥근 젤리. 무늬와 등불 빛은 그림으로 그려 입힌다
  land(k) {
    if (this.lands[k]) return this.lands[k]; const C = YARDS[k], rd = { size: k }, E = C.R + .55, A = 150, B = 70, pos = [], uv = [], ix = [], put = (x, y, z) => { pos.push(x, y, z); uv.push(.5 + x / E / 2.04, .5 - z / E / 2.04); };
    for (let j = 0; j <= B + 6; j++) for (let i = 0; i <= A; i++) { const a = i / A * 6.28319, e = j - B, r = j <= B ? C.R * j / B : [0, C.R + .3, C.R + .5, C.R + .55, C.R + .5, C.R + .2, C.R - .6][e], x = Math.cos(a) * r, z = Math.sin(a) * r; let y = j <= B ? (r < C.W + .3 ? 0 : floorAt(rd, x, z)) : [0, -.06, -.28, -.75, -1.2, -1.45 - .5 * Math.max(0, Math.sin(a * 23) + .6 * Math.sin(a * 41)), -1.5][e]; put(x, y, z); }
    for (let j = 0; j < B + 6; j++) for (let i = 0; i < A; i++) { const p = j * (A + 1) + i, q = p + A + 1; ix.push(p, p + 1, q, q, p + 1, q + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
    const N = 1024, a = canvas(N, N), b = canvas(N, N), p = a.getContext('2d'), q = b.getContext('2d'), u = N / E / 2.04, X = x => N / 2 + x * u, r = rngFrom(77 + k), dot = (c, x, z, s, col) => { c.fillStyle = col; c.beginPath(); c.arc(X(x), X(z), s * u, 0, 7); c.fill(); }, soft = (c, x, z, s, col, o = 'lighter') => { const h = c.createRadialGradient(X(x), X(z), 0, X(x), X(z), s * u); h.addColorStop(0, col); h.addColorStop(1, 'rgba(0,0,0,0)'); c.globalCompositeOperation = o; c.fillStyle = h; c.fillRect(0, 0, N, N); c.globalCompositeOperation = 'source-over'; };
    const f = p.createRadialGradient(N / 2, N / 2, 0, N / 2, N / 2, N / 2); f.addColorStop(0, '#3fb0ab'); f.addColorStop(.6, '#358ec0'); f.addColorStop(1, '#4a6fd0'); p.fillStyle = f; p.fillRect(0, 0, N, N);
    for (let i = 0; i < 260; i++) { const d = Math.sqrt(r()) * E, w = r() * 6.283; dot(p, Math.cos(w) * d, Math.sin(w) * d, .15 + r() * .75, i % 2 ? 'rgba(120,235,215,.10)' : 'rgba(30,50,140,.10)'); }
    // 뺑뺑이에서 뻗은 구불구불한 길
    p.lineCap = 'round'; for (const [w, col] of [[1.9, 'rgba(255,255,255,.16)'], [1.55, '#7fd8cf']]) { p.lineWidth = w * u; p.strokeStyle = col; for (const o of [...C.tunnels, ...C.pads]) { const d = Math.hypot(o.x, o.z), n = -o.z / d, m = o.x / d; p.beginPath(); p.moveTo(N / 2, N / 2); p.quadraticCurveTo(X(o.x * .5 + n * 2), X(o.z * .5 + m * 2), X(o.x), X(o.z)); p.stroke(); } p.beginPath(); p.arc(N / 2, N / 2, (C.W + .8) * u, 0, 7); p.stroke(); }
    for (const h of C.hills) for (let i = 5; i > 0; i--) dot(p, h.x, h.z, h.r * i / 5.2, i % 2 ? '#8f7df0' : '#a99bff'); for (const h of C.hills) { p.fillStyle = '#ffe27a'; p.beginPath(); for (let i = 0; i < 10; i++) { const w = i * .6283 - 1.571, s = (i % 2 ? .3 : .62) * u; p.lineTo(X(h.x) + Math.cos(w) * s, X(h.z) + Math.sin(w) * s); } p.fill(); }
    q.fillStyle = '#000'; q.fillRect(0, 0, N, N); for (let i = 0; i < 170; i++) { const d = Math.sqrt(r()) * C.R, w = r() * 6.283; dot(q, Math.cos(w) * d, Math.sin(w) * d, .035 + r() * .05, ['#bff6ff', '#fff0b0', '#c6ffdf'][i % 3]); }
    this.lampAt(C).forEach(l => soft(q, l.bx, l.bz, 5.2, 'rgba(255,176,84,.52)')); soft(q, 0, 0, C.W + 2.6, 'rgba(255,196,110,.42)'); C.pads.forEach((o, i) => soft(q, o.x, o.z, 3, `rgba(${['255,190,60', '60,170,255', '140,230,90'][i]},.45)`)); C.tunnels.forEach((o, i) => { for (const s of [-1, 1]) soft(q, o.x + o.c * s * 3, o.z + o.s * s * 3, 2.6, `rgba(${['120,100,255', '40,210,190', '255,140,80'][i]},.6)`); });
    const tex = c => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }, m = new T.Mesh(g, new T.MeshStandardMaterial({ map: tex(a), emissiveMap: tex(b), emissive: '#fff', emissiveIntensity: .8, roughness: .42, envMapIntensity: .6 })); m.receiveShadow = true; this.g.add(m);
    const rail = new T.Mesh(new T.TorusGeometry(C.R, .115, 8, 130).rotateX(Math.PI / 2), vinyl({ vertexColors: false, color: '#fff3dc', roughness: .3 }, .4)); rail.position.y = .56; this.g.add(rail);
    return this.lands[k] = [m, rail];
  }
  lampAt(C) { return LAMPS.map(d => { const a = d * Math.PI / 180, x = Math.cos(a), z = Math.sin(a), R = C.R + .15; return { x: x * R, z: z * R, r: Math.PI - a, bx: x * (R - 1.9), bz: z * (R - 1.9) }; }); }
  build(k) {
    this.size = k; const C = this.C = YARDS[k]; this.land(k); for (const i in this.lands) for (const o of this.lands[i]) o.visible = +i === k;
    const n = Math.round(C.R * 2.6), posts = this.posts = []; for (let i = 0; i < n; i++) { const a = (i + .5) / n * 6.28319; posts.push({ x: Math.cos(a) * C.R, z: Math.sin(a) * C.R, c: [WARM, MINT, PADS[1]][i % 3] }); this.post.setMatrixAt(i, mtx(posts[i].x, 0, posts[i].z)); this.post.setColorAt(i, posts[i].c); } this.post.count = n;
    this.lamps = this.lampAt(C); this.lamps.forEach((l, i) => this.lamp.setMatrixAt(i, mtx(l.x, 0, l.z, 1, 1, 1, 0, l.r))); this.lamp.count = LAMPS.length;
    const r = rngFrom(9 + k); let m = 0; for (let i = 0; i < 400 && m < 34 + k * 24; i++) { const a = r() * 6.283, d = C.W + 1 + Math.sqrt(r()) * (C.R - C.W - 1.5), x = Math.cos(a) * d, z = Math.sin(a) * d; if (!free(C, x, z, -.5)) continue; this.grass.setMatrixAt(m, mtx(x, floorAt({ size: k }, x, z), z, .8 + r() * .5, .8 + r() * .5, .8 + r() * .5, 0, r() * 6)); this.grass.setColorAt(m++, [MINT, FLY, PADS[1]][m % 3]); } this.grass.count = m;
    this.tunnel.forEach((t, i) => { const o = C.tunnels[i]; t.count = o ? 1 : 0; if (o) { t.setMatrixAt(0, mtx(o.x, 0, o.z, 1, 1, 1, 0, -o.a)); t.setColorAt(0, JELLY[i]); } });
    C.pads.forEach((o, i) => this.pad.setColorAt(i, PADS[i])); this.pad.count = C.pads.length; this.wheel.count = 1;
    for (const o of [this.post, this.lamp, this.grass, ...this.tunnel, this.pad]) { o.visible = o.count > 0; o.instanceMatrix.needsUpdate = o.instanceColor.needsUpdate = true; }
  }
  floor(rd, x, z, y) { return [floorAt(rd, x, z, y), 0]; }
  // tails: Map(번호 → { h: [색], chain: [자리], safe })
  update(dt, now, rd, bodies, fx, cb, me, world, tails) {
    this.t += dt; if (!this.ready) { this.load(world); return; } const t = this.t, k = rd.size ?? 2, H = this.halo, L = this.pool, dark = rd.gimmick === 'dark' && rd.phase === 'run'; if (k !== this.size) this.build(k); const C = this.C;
    // 뺑뺑이는 규칙(core)과 같은 빠르기로 돈다
    this.wheel.setMatrixAt(0, mtx(0, 0, 0, C.W, 1, C.W, 0, -(this.spin = ((this.spin || 0) + dt * WHEEL) % 6.28319))); this.wheel.instanceMatrix.needsUpdate = true; H.add(0, .82, 0, 2.6, WARM, .8);
    C.pads.forEach((p, i) => { const s = this.sq[i], on = bodies.find(a => Math.hypot(a.x - p.x, a.z - p.z) < p.r + .1 && a.y < .5); if (on && !s.on) { s.v = -9; fx.ring(p.x, .5, p.z, 2.6, .5, '#fff3b0'); } s.on = !!on; s.v += (-s.y * 190 - s.v * 8) * Math.min(dt, .03); s.y = clamp(s.y + s.v * Math.min(dt, .03), -.6, .6); this.pad.setMatrixAt(i, mtx(p.x, 0, p.z, 1 - s.y * .15, 1 + s.y, 1 - s.y * .15, 0, i)); H.add(p.x, .5, p.z, 3.6, PADS[i], .28 + .08 * Math.sin(t * 2 + i)); }); this.pad.instanceMatrix.needsUpdate = true;
    const here = me ? inTunnel(rd, me.x, me.z, me.y) : -1; this.tunnel.forEach((o, i) => { this.fade[i] = damp(this.fade[i], i === here ? .2 : .62, 9, dt); o.material.opacity = this.fade[i]; });
    this.lamps.forEach((l, i) => { const f = (dark ? .3 : 1) * (.94 + .06 * Math.sin(t * 3 + i * 9)); H.add(l.bx, 3.7, l.bz, 5.4, WARM, .42 * f); }); this.posts.forEach((p, i) => H.add(p.x, 1.2, p.z, 1.3, p.c, .34 + .14 * Math.sin(t * 2.2 - i * .8)));
    const lum = dark ? .16 : 1; this.moonK = damp(this.moonK ?? 1, lum, 3, dt); this.moonM.color.setScalar(this.moonK); this.moon.rotation.set(0, Math.sin(t * .5) * .35, Math.sin(t * .8) * .08); const w = world.claw.position; if (this.moonK > .3) H.add(w.x - .6, w.y - 7, w.z - .5, 13, WARM, .22 * this.moonK);
    for (const o of this.lands[k]) if (o.material.emissiveMap) o.material.emissiveIntensity = lerp(.25, .8, this.moonK);
    // 반딧불이
    if (rd.phase === 'run') for (let i = 0; i < flyCount(rd); i++) if (!rd.got?.includes(i)) { const f = flyAt(rd, i, now), b = .7 + .3 * Math.sin(t * 5 + i * 3); H.add(f.x, f.y, f.z, 1.5 * b, FLY, 1); H.add(f.x, f.y, f.z, .5, WHITE, 1); L.add(f.x, floorAt(rd, f.x, f.z) + .08, f.z, 2.4, FLY, .28 * b); }
    // 꼬리 줄
    let n = 0, m = 0; for (const a of bodies) { const q = tails?.get(a.id); if (!q || !q.h.length) continue; drag(q.chain, q.h.length, rd, a, Math.min(dt, .05)); const calm = q.safe > now, blink = calm ? .55 + .45 * Math.sin(now * .025) : 1; let px = a.x - Math.sin(a.r) * .55, py = a.y + .4, pz = a.z - Math.cos(a.r) * .55;
      for (let i = 0; i < q.h.length && i < SHOW && n < BEADS; i++) {
        const p = q.chain[i], c = HUE[q.h[i]] || HUE[0], gold = q.h[i] === GOLD; p.s = Math.min(1, (p.s ?? 0) + dt * 3.4); let { x, y, z } = p; if (p.from) { p.ft = Math.min(1, (p.ft || 0) + dt * 2.6); const u = 1 - (1 - p.ft) ** 2; x = lerp(p.from.x, x, u); z = lerp(p.from.z, z, u); y = lerp(p.from.y, y, u) + Math.sin(p.ft * Math.PI) * 1.7; if (p.ft >= 1) p.from = null; }
        const s = (gold ? .62 : .46) * (1 + .3 * Math.sin(p.s * Math.PI)) * p.s, wob = t * 2.4 + i * .9 + a.seed; this.star.setMatrixAt(n, mtx(x, y + Math.sin(wob) * .05, z, s, s, s, -.62, Math.sin(wob * .7) * .45, Math.sin(wob) * .22)); this.star.setColorAt(n, c); H.add(x, y, z, gold ? 2.9 : 1.75, c, (gold ? .62 : .5) * blink * p.s); L.add(x, floorAt(rd, x, z, y) + .07, z, gold ? 4 : 2.7, c, .34 * blink * p.s);
        if (!p.from) { const dx = x - px, dy = y - py, dz = z - pz, d = Math.hypot(dx, dy, dz) || .001; this.line.setMatrixAt(m, M.compose(P.set(px, py, pz), Q.setFromUnitVectors(UP, V.set(dx / d, dy / d, dz / d)), Z.set(1, d, 1))); this.line.setColorAt(m++, c); } px = x; py = y; pz = z; n++;
      } }
    this.star.count = n; this.line.count = m; for (const o of [this.star, this.line]) { o.visible = o.count > 0; o.instanceMatrix.needsUpdate = o.instanceColor.needsUpdate = true; }
    H.end(); L.end();
  }
}
const Q = new T.Quaternion(), V = new T.Vector3(), UP = new T.Vector3(0, 1, 0), P = new T.Vector3(), Z = new T.Vector3(), M = new T.Matrix4();

import { T, U, paint, mat, merge, ball, ballLo, vinyl, inst, damp, clamp, lerp } from './kit.js';
import { SIDE_X, SEA_Y, rngFrom } from '../core/layout.js';

const col = c => ({ value: new T.Color(c) });
const SKY = `
  uniform float time, night; uniform vec3 top, mid, low, nTop, nLow, sunC; uniform vec3 sunD;
  float h1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h1(i), h1(i+vec2(1,0)), f.x), mix(h1(i+vec2(0,1)), h1(i+vec2(1,1)), f.x), f.y); }
  vec3 skyCol(vec3 d){
    float y = max(d.y, 0.0);
    vec3 c = mix(low, mid, smoothstep(0.0, .22, y)); c = mix(c, top, smoothstep(.16, .75, y));
    float s = max(dot(d, sunD), 0.0); c += sunC * (pow(s, 6.0) * .16 + pow(s, 60.0) * .35); c = mix(c, vec3(1.0,.98,.9), smoothstep(.9965, .998, s));
    if (night > .001) {
      vec3 n = mix(nLow, nTop, smoothstep(0.0, .5, y));
      vec2 q = d.xz / (d.y + .28);
      float st = step(.9975, h1(floor(d.xy * 190.0) + floor(d.z * 190.0))) * smoothstep(.08, .3, y) * (.55 + .45 * sin(time * 2.0 + h1(floor(d.xy * 190.0)) * 40.0));
      float w = q.x * .8 + ns(q * 1.1 + time * .05) * 1.9; float band = pow(.5 + .5 * sin(w * 2.1 + time * .12), 5.0) * smoothstep(.06, .3, y) * smoothstep(1.0, .35, y) * (.6 + .4 * ns(vec2(q.x * 9.0, time * .4)));
      n += st * .9 + mix(vec3(.05,.95,.62), vec3(.55,.25,1.0), clamp(y * 2.2 + .15 * sin(q.x * 2.), 0., 1.)) * band * .75;
      c = mix(c, n, night);
    }
    return c;
  }`;

export class World {
  constructor(scene) {
    this.scene = scene;
    const sunD = new T.Vector3(-.45, .5, -.74).normalize();
    this.skyU = { time: U.time, night: U.night, top: col('#3aa7f2'), mid: col('#a5defc'), low: col('#ffe7cf'), nTop: col('#0a1440'), nLow: col('#2d3f8f'), sunC: col('#ffd59a'), sunD: { value: sunD } };
    this.sky = new T.Mesh(new T.SphereGeometry(400, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: this.skyU,
      vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0); gl_Position = p.xyww; }',
      fragmentShader: SKY + 'varying vec3 vD; void main(){ gl_FragColor = vec4(skyCol(normalize(vD)), 1.0);\n#include <colorspace_fragment>\n}' }));
    this.sky.frustumCulled = false; this.sky.renderOrder = -10; scene.add(this.sky);

    // 바다
    const sea = new T.Mesh(new T.CircleGeometry(300, 72, 0, Math.PI * 2).rotateX(-Math.PI / 2), new T.ShaderMaterial({
      uniforms: { ...this.skyU, deep: col('#0b84b5'), shal: col('#4fdccf'), foam: col('#ffffff'), nDeep: col('#0b1c55'), nShal: col('#1f5fa8'), sx: { value: SIDE_X }, shake: this.shake = { value: 0 } },
      vertexShader: 'varying vec3 vW; void main(){ vW = (modelMatrix * vec4(position,1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vW,1.0); }',
      fragmentShader: SKY + `uniform vec3 deep, shal, foam, nDeep, nShal; uniform float sx, shake; varying vec3 vW;
        vec2 h2(vec2 p){ return fract(sin(vec2(dot(p,vec2(127.1,311.7)), dot(p,vec2(269.5,183.3)))) * 43758.5453); }
        float cell(vec2 p, float t){ vec2 i = floor(p), f = fract(p); float a = 8., b = 8.; for (int y=-1;y<=1;y++) for (int x=-1;x<=1;x++){ vec2 g = vec2(x,y); vec2 o = .5 + .42 * sin(t + 6.283 * h2(i+g)); float d = length(g + o - f); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return b - a; }
        void main(){
          vec2 p = vW.xz; float dist = length(cameraPosition - vW), T0 = time;
          p += vec2(sin(p.y * .32 + T0 * .8), cos(p.x * .27 + T0 * .65)) * .5;
          float isl = min(length(p - vec2(sx, 0.)), length(p + vec2(sx, 0.))) - 8.2; isl = min(isl, max(abs(p.x) - 3., abs(p.y) - 4.6));
          float far = smoothstep(18., 95., length(p));
          vec3 c = mix(shal, deep, smoothstep(0., 24., isl)); c = mix(c, deep, far * .6);
          vec3 cn = mix(nShal, nDeep, smoothstep(0., 24., isl)); c = mix(c, cn, night * .92);
          float detail = smoothstep(120., 25., dist);
          float e = cell(p * .42, T0 * .9); float line = smoothstep(.11, .03, e) * detail;
          c += line * mix(.20, .10, far) * mix(vec3(1.), vec3(.5,.8,1.), night);
          float ring = sin(isl * 2.3 - T0 * 1.7 + ns(p * .6) * 2.4); float fo = smoothstep(.62, .82, ring) * smoothstep(4.5, .4, isl) + smoothstep(.75, .25, isl + ns(p * 1.6 + T0 * .3) * .5);
          c = mix(c, mix(foam, vec3(.55,.75,1.), night), clamp(fo, 0., 1.) * .82);
          vec3 v = normalize(vW - cameraPosition); float fr = pow(1. - abs(v.y), 5.0);
          vec3 r = reflect(v, normalize(vec3(ns(p * .5 + T0 * .4) - .5, 5., ns(p * .5 - T0 * .3) - .5))); c = mix(c, skyCol(normalize(vec3(r.x, abs(r.y), r.z))), fr * .55);
          c += sunC * pow(max(dot(r, sunD), 0.), 90.) * .55 * (1. - night) * step(.35, e);
          vec3 hz = mix(low, nLow, night); c = mix(c, hz, smoothstep(70., 280., dist) * .92);
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }` }));
    sea.position.y = SEA_Y; scene.add(sea);

    // 빛
    this.hemi = new T.HemisphereLight('#cdeaff', '#ffd9b8', 1.15); scene.add(this.hemi);
    this.sun = new T.DirectionalLight('#fff1d6', 2.5); this.sun.position.set(-13, 25, 11); this.sun.target.position.set(0, 0, 0);
    this.sun.castShadow = true; const s = this.sun.shadow; s.mapSize.set(2048, 1024); Object.assign(s.camera, { left: -21, right: 21, top: 13, bottom: -13, near: 4, far: 60 }); s.bias = -.0006; s.normalBias = .035; s.radius = 4;
    scene.add(this.sun, this.sun.target);

    this.scenery(); this.clouds(); this.snow(); this.referee(); this.whale();
  }

  scenery() {
    const r = rngFrom(20), P = [], G = [];           // G: 밤에 빛나는 창문
    const cone = new T.ConeGeometry(1, 1.5, 7), cyl = new T.CylinderGeometry(1, 1, 1, 10), box = new T.BoxGeometry(1, 1, 1), roof = new T.ConeGeometry(.82, .7, 4).rotateY(Math.PI / 4);
    const tree = (x, y, z, s) => { P.push(paint(cyl, '#8a5a3c', mat(x, y + .3 * s, z, .16 * s, .7 * s, .16 * s))); for (let i = 0; i < 3; i++) { const k = 1 - i * .24; P.push(paint(cone, ['#2f9e74', '#38ad7f', '#46bd8c'][i], mat(x, y + (1.1 + i * .72) * s, z, .98 * k * s, .8 * s, .98 * k * s, 0, i))); P.push(paint(cone, '#ffffff', mat(x, y + (1.38 + i * .72) * s, z, .62 * k * s, .5 * s, .62 * k * s, 0, i))); } };
    const house = (x, y, z, s, c, ry) => { const R = new T.Matrix4().makeRotationY(ry).setPosition(x, y, z), at = (px, py, pz, a, b, d) => R.clone().multiply(mat(px * s, py * s, pz * s, a * s, b * s, d * s));
      P.push(paint(box, c, at(0, .6, 0, 1.5, 1.3, 1.3)), paint(roof, '#ffffff', at(0, 1.62, 0, 1.75, 1.3, 1.6)), paint(roof, '#e4574c', at(0, 1.5, 0, 1.9, 1.1, 1.75)), paint(box, '#9a5b3b', at(0, .36, .66, .4, .8, .06)), paint(box, '#b5654a', at(.45, 1.95, 0, .26, .7, .26)));
      for (const k of [-.48, .48]) G.push(paint(box, '#ffd56b', at(k, .8, .66, .34, .36, .06))); };
    const land = (x, z, R, h, seed) => { const q = rngFrom(seed); P.push(paint(ball, '#ffffff', mat(x, SEA_Y - .2, z, R, h, R * .8)), paint(ball, '#d9efff', mat(x + R * .5, SEA_Y - .2, z + R * .1, R * .7, h * .55, R * .6)), paint(ball, '#ffe6bd', mat(x, SEA_Y - .3, z, R * 1.12, .8, R * .93)));
      const top = (px, pz) => { const u = 1 - ((px - x) / R) ** 2 - ((pz - z) / (R * .8)) ** 2; return u > 0 ? SEA_Y - .2 + h * Math.sqrt(u) : -99; };
      const n = Math.round(R * 1.3); for (let i = 0; i < n; i++) { const a = q() * 6.28, d = Math.sqrt(q()) * R * .82, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d * .8, y = top(px, pz); if (y > -2) tree(px, y - .25, pz, .8 + q() * .8); }
      return top; };
    const hx = ['#ffcf70', '#8fd3ff', '#ffb3a7', '#b9e58c'];
    [[-46, -34, 13, 7], [-19, -58, 17, 10], [28, -52, 15, 8], [54, -26, 13, 6.5], [-58, 6, 10, 5], [60, 14, 9, 4.5], [4, -88, 26, 17], [-38, 40, 9, 4], [40, 42, 10, 4]].forEach(([x, z, R, h], i) => {
      const top = land(x, z, R, h, i + 3); const k = i < 5 ? 3 : 1; for (let j = 0; j < k; j++) { const a = 1.0 + j * .75 + i, px = x + Math.cos(a) * R * .55, pz = z + Math.abs(Math.sin(a)) * R * .5, y = top(px, pz); if (y > -2) house(px, y - .2, pz, 1.5, hx[(i + j) % 4], (r() - .5) * .8); } });
    // 등대
    const lx = 33, lz = -30; P.push(paint(ball, '#8d9bb5', mat(lx, SEA_Y, lz, 4, 1.6, 3.4)), paint(ball, '#ffffff', mat(lx, SEA_Y + .6, lz, 3.3, 1.3, 2.7)));
    for (let i = 0; i < 5; i++) P.push(paint(new T.CylinderGeometry(1.25 - i * .13 - .13, 1.25 - i * .13, 1.7, 18), i % 2 ? '#ffffff' : '#ff5a4f', mat(lx, -.4 + i * 1.7, lz)));
    P.push(paint(cyl, '#33476b', mat(lx, 7.45, lz, 1, .25, 1)), paint(cone, '#ff5a4f', mat(lx, 9.4, lz, 1.05, .9, 1.05))); G.push(paint(cyl, '#fff0a8', mat(lx, 8.2, lz, .6, 1.3, .6)));
    // 물 위의 얼음 조각
    for (let i = 0; i < 16; i++) { const a = r() * 6.28, d = 21 + r() * 26, s = .7 + r() * 1.9; P.push(paint(new T.IcosahedronGeometry(1, 0), i % 3 ? '#f3fbff' : '#bfe9ff', mat(Math.cos(a) * d, SEA_Y, Math.sin(a) * d * .85, s * 1.3, s * .55, s, r(), r() * 6, r() * .4))); }
    const m = new T.Mesh(merge(P), vinyl({ roughness: .85, flatShading: false }, .15)); this.scene.add(m);
    this.glowMat = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); this.scene.add(new T.Mesh(merge(G), this.glowMat));
    const beam = new T.Mesh(new T.ConeGeometry(5, 46, 20, 1, true).rotateZ(Math.PI / 2).translate(23, 0, 0), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { night: U.night },
      vertexShader: 'varying float vX; void main(){ vX = position.x / 46.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }', fragmentShader: 'uniform float night; varying float vX; void main(){ gl_FragColor = vec4(vec3(1.,.93,.65) * pow(1.-vX, 1.6) * (.05 + night * .4), 1.); }' }));
    beam.position.set(lx, 8.2, lz); this.beam = beam; this.scene.add(beam);
    // 열기구
    this.balloons = [['#ff6b57', '#fff3d6', -26, 15, -44, 1], ['#5b7cfa', '#ffd23f', 24, 20, -62, 1.3], ['#2fb67c', '#ffffff', 45, 13, -38, .8]].map(([a, b, x, y, z, s]) => {
      const L = []; for (let i = 0; i < 12; i++) L.push(paint(new T.SphereGeometry(3, 3, 16, i * Math.PI / 6, Math.PI / 6), i % 2 ? a : b, mat(0, 0, 0, 1, 1.12, 1)));
      L.push(paint(new T.CylinderGeometry(1.1, .55, 1.2, 14), a, mat(0, -3.5, 0)), paint(box, '#a9683f', mat(0, -5.4, 0, 1.1, .8, 1.1))); for (const k of [-1, 1]) for (const j of [-1, 1]) L.push(paint(cyl, '#7d5233', mat(k * .45, -4.6, j * .45, .035, 1.3, .035)));
      const g = new T.Mesh(merge(L), vinyl({ roughness: .55 }, .25)); g.position.set(x, y, z); g.scale.setScalar(s); g.userData = { y, x }; this.scene.add(g); return g; });
  }

  clouds() {
    const r = rngFrom(5), L = []; for (const [x, y, z, s] of [[0, 0, 0, 2.4], [2.3, -.3, .3, 1.8], [-2.4, -.35, .1, 1.7], [1, 1, -.2, 1.6], [-1.1, .8, .3, 1.5], [3.9, -.75, 0, 1.05], [-3.9, -.8, 0, 1]]) L.push(paint(ballLo, '#ffffff', mat(x, y, z, s, s * .82, s)));
    this.cloudMat = new T.MeshLambertMaterial({ vertexColors: true, emissive: '#9ec9ea', emissiveIntensity: .55 });
    this.cloud = inst(merge(L), this.cloudMat, 18, { cast: false }); this.cloud.count = 18;
    this.cl = Array.from({ length: 18 }, (_, i) => ({ x: (r() - .5) * 260, y: 22 + r() * 30, z: -60 - r() * 90, s: 1.4 + r() * 2.4, v: .5 + r() * .8 })); this.scene.add(this.cloud);
  }
  snow() {
    const n = 700, p = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) p[i] = Math.random();
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3));
    const m = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { time: U.time, px: this.px = { value: 1 }, wind: this.wind = { value: 0 } },
      vertexShader: 'uniform float time, px, wind; varying float a; void main(){ vec3 q = position; vec3 w = vec3((q.x + wind) * 60. + sin(time * .7 + q.z * 40.) * .8, (q.y - time * (.045 + q.x * .03)) * 26., q.z * 50.); w = mod(w - cameraPosition + vec3(30., 9., 40.), vec3(60., 26., 50.)) + cameraPosition - vec3(30., 9., 40.); vec4 v = viewMatrix * vec4(w, 1.); gl_Position = projectionMatrix * v; gl_PointSize = min(9. * px, (34. + 40. * q.y) * px / -v.z); a = smoothstep(2., 6., -v.z) * .85; }',
      fragmentShader: 'varying float a; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(1.,1.,1., a * smoothstep(.5, .25, d)); }' })); m.frustumCulled = false; m.renderOrder = 5; this.scene.add(m);
  }

  // 심판 펭귄: 깃발을 들어 정답을 알린다
  referee() {
    const g = this.ref = new T.Group(); g.position.set(0, SEA_Y - 1.2, -21.5); g.scale.setScalar(6.6);
    const prof = [[0, 0], [.4, .01], [.58, .16], [.65, .42], [.63, .72], [.53, 1.04], [.42, 1.28], [.25, 1.46], [0, 1.54]].map(p => new T.Vector3(p[0], p[1], 0)), c = new T.CatmullRomCurve3(prof).getPoints(26).map(p => new T.Vector2(Math.max(0, p.x), p.y));
    const L = [paint(new T.LatheGeometry(c, 36), '#27407e'), paint(ball, '#fffaf0', mat(0, .52, .13, .53, .56, .56)), paint(ball, '#fffaf0', mat(-.15, 1.1, .2, .24, .24, .25)), paint(ball, '#fffaf0', mat(.15, 1.1, .2, .24, .24, .25)), paint(new T.ConeGeometry(.12, .26, 14).rotateX(Math.PI / 2), '#ff9f2e', mat(0, .98, .52, 1.15, .7, 1)),
      paint(ball, '#ffb3b3', mat(-.29, .97, .33, .08, .055, .05)), paint(ball, '#ffb3b3', mat(.29, .97, .33, .08, .055, .05)),
      // 심판 모자와 나비넥타이
      paint(new T.CylinderGeometry(.27, .3, .2, 24), '#e8433f', mat(0, 1.53, 0)), paint(new T.CylinderGeometry(.42, .42, .035, 28), '#c22f2c', mat(0, 1.44, .06)), paint(ball, '#ffd23f', mat(0, 1.53, .29, .06, .06, .03)),
      paint(new T.ConeGeometry(.12, .2, 12).rotateZ(Math.PI / 2), '#e8433f', mat(.1, .8, .6)), paint(new T.ConeGeometry(.12, .2, 12).rotateZ(-Math.PI / 2), '#e8433f', mat(-.1, .8, .6)), paint(ball, '#ffd23f', mat(0, .8, .63, .05))];
    const m = this.refMat = vinyl({}, .3); const body = new T.Mesh(merge(L), m); g.add(body);
    this.eyes = [-.15, .15].map(x => { const e = new T.Mesh(merge([paint(ball, '#1b1b2a', mat(0, 0, 0, .062, .085, .04)), paint(ball, '#ffffff', mat(.018, .035, .032, .02))]), m); e.position.set(x, 1.13, .41); g.add(e); return e; });
    this.arms = [-1, 1].map(s => {
      const a = new T.Group(); a.position.set(s * .5, .92, .05); const blue = s < 0, C = blue ? '#2f7bff' : '#ff4d4d';
      const L2 = [paint(ball, '#27407e', mat(s * .22, 0, 0, .3, .11, .17)), paint(new T.CylinderGeometry(.018, .018, .95, 8), '#fff', mat(s * .47, .36, .05)), paint(ball, '#ffd23f', mat(s * .47, .85, .05, .035)), paint(new T.BoxGeometry(.56, .42, .025, 1, 1, 1), C, mat(s * .76, .6, .05))];
      if (blue) L2.push(paint(new T.TorusGeometry(.12, .035, 10, 26), '#fff', mat(s * .76, .6, .065, 1, 1, .5))); else for (const k of [-1, 1]) L2.push(paint(new T.BoxGeometry(.3, .065, .03), '#fff', mat(s * .76, .6, .066, 1, 1, 1, 0, 0, k * Math.PI / 4)));
      const me = new T.Mesh(merge(L2), m); a.add(me); g.add(a); a.userData.k = 0; return a; });
    this.scene.add(g); this.refPose = [0, 0];
  }
  whale() {
    const g = this.wh = new T.Group(), L = [paint(ball, '#3f73c9', mat(0, 0, 0, 1.5, 1.25, 2.6)), paint(ball, '#eaf5ff', mat(0, -.32, .3, 1.38, 1.0, 2.35)), paint(ball, '#3f73c9', mat(0, .2, -2.4, .5, .42, 1.3)), paint(ball, '#3f73c9', mat(.75, .55, -3.7, .95, .16, .5, 0, .5)), paint(ball, '#3f73c9', mat(-.75, .55, -3.7, .95, .16, .5, 0, -.5)), paint(ball, '#335fae', mat(1.6, -.5, .6, .9, .14, .42, 0, -.5, -.5)), paint(ball, '#335fae', mat(-1.6, -.5, .6, .9, .14, .42, 0, .5, .5)), paint(ball, '#15203a', mat(1.18, .1, 1.45, .13)), paint(ball, '#15203a', mat(-1.18, .1, 1.45, .13))];
    g.add(new T.Mesh(merge(L), vinyl({}, .3))); g.scale.setScalar(1.7); this.scene.add(g); this.whT = -1;
  }

  // 심판 자세: 'idle' | 'think' | 0(X) | 1(O)
  update(dt, t, { pose = 'idle', night = 0, wind = 0, onSplash } = {}) {
    U.time.value = t; const n = U.night.value = damp(U.night.value, night, 1.8, dt);
    this.sun.intensity = lerp(2.5, .5, n); this.sun.color.set('#fff1d6').lerp(new T.Color('#8fb0ff'), n); this.hemi.intensity = lerp(1.15, .5, n); this.scene.environmentIntensity = lerp(1, .3, n);
    this.cloudMat.emissiveIntensity = lerp(.55, .08, n); this.glowMat.color.setScalar(lerp(.95, 1.5, n)); this.beam.rotation.y = t * .5; this.wind.value += wind * dt * .22;
    const m = new T.Matrix4(); this.cl.forEach((c, i) => { c.x += c.v * dt * (1 + Math.abs(wind) * 4); if (c.x > 140) c.x = -140; m.makeScale(c.s, c.s, c.s).setPosition(c.x, c.y, c.z); this.cloud.setMatrixAt(i, m); }); this.cloud.instanceMatrix.needsUpdate = true;
    this.balloons.forEach((b, i) => { b.position.y = b.userData.y + Math.sin(t * .5 + i * 2) * 1.2; b.position.x = b.userData.x + Math.sin(t * .13 + i) * 3; b.rotation.y = t * .1; });
    // 심판
    const think = pose === 'think', L = pose === 1 ? 1 : think ? .28 + .3 * Math.max(0, Math.sin(t * 6)) : pose === 'party' ? .6 + .4 * Math.sin(t * 7) : 0, R = pose === 0 ? 1 : think ? .28 + .3 * Math.max(0, -Math.sin(t * 6)) : pose === 'party' ? .6 - .4 * Math.sin(t * 7) : 0;
    [L, R].forEach((v, i) => { const a = this.arms[i], s = i ? 1 : -1; a.userData.k = damp(a.userData.k, v, 9, dt); a.rotation.z = s * lerp(-.62, .5, a.userData.k) + Math.sin(t * 8) * .06 * a.userData.k; a.rotation.x = lerp(.15, 0, a.userData.k); });
    const g = this.ref; g.rotation.z = damp(g.rotation.z, pose === 1 ? .08 : pose === 0 ? -.08 : think ? Math.sin(t * 3) * .05 : 0, 6, dt); g.rotation.y = damp(g.rotation.y, think ? Math.sin(t * 3) * .35 : pose === 1 ? -.18 : pose === 0 ? .18 : Math.sin(t * .4) * .12, 6, dt);
    g.position.y = SEA_Y - 1.2 + Math.sin(t * 1.3) * .14; const bl = (t % 3.7) < .13 ? .1 : 1; this.eyes.forEach(e => e.scale.y = bl);
    // 가끔 뛰어오르는 고래
    this.whT -= dt; if (this.whT < -14) { this.whT = 3.2; this.whS = Math.random() < .5 ? -1 : 1; this.whHit = 0; }
    const w = this.wh; if (this.whT > 0) { const k = 1 - this.whT / 3.2, a = k * Math.PI; w.visible = true; w.position.set(this.whS * lerp(38, 22, k), SEA_Y - 3.5 + Math.sin(a) * 9.5, -15 + k * 4); w.rotation.set(-Math.cos(a) * 1.0, -this.whS * 1.4, 0); if (this.whHit === 0 && k > .17) { this.whHit = 1; onSplash?.(w.position.x, w.position.z, 2.4); } if (this.whHit === 1 && k > .85) { this.whHit = 2; onSplash?.(w.position.x, w.position.z, 3); } } else w.visible = false;
  }
}

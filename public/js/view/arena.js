import { T, U, paint, mat, merge, ball, vinyl, inst, canvas, damp, clamp, lerp, backOut } from './kit.js';
import { TILES, HEX, SIDE_X, SIDE_R, SEA_Y, MID_X, fallTime, holesOf, HOLE_OPEN, HOLE_WARN, BAR_LEN, barAngle, barOn, rainDrop, RAIN_FALL, RAIN_GAP, RAIN_R } from '../core/layout.js';

const W = 38, D = 19;    // 바닥 그림이 덮는 넓이
function paintFloor() {
  const S = 54, c = canvas(W * S, D * S), g = c.getContext('2d'); g.scale(S, S); g.translate(W / 2, D / 2);
  const disc = (x, r, f) => { g.fillStyle = f; g.beginPath(); g.arc(x, 0, r, 0, 7); g.fill(); };
  g.fillStyle = '#9fdcff'; g.fillRect(-W / 2, -D / 2, W / 2, D); g.fillStyle = '#ffb9ad'; g.fillRect(0, -D / 2, W / 2, D);
  for (const s of [-1, 1]) {
    const x = s * SIDE_X, A = s < 0 ? ['#f6fcff', '#cdeeff', '#e6f7ff'] : ['#fffaf7', '#ffd9d0', '#ffece6'];
    disc(x, 8.6, A[0]); disc(x, 7.35, A[1]); disc(x, 6.7, A[2]);
    g.save(); g.translate(x, 0); for (let i = 0; i < 24; i++) { g.rotate(Math.PI / 12); g.fillStyle = i % 2 ? A[1] : A[0]; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 6.3, 0, Math.PI / 12); g.fill(); } g.restore();
    if (s < 0) { g.lineWidth = 1.9; g.strokeStyle = '#ffffff'; g.beginPath(); g.arc(x, 0, 3.9, 0, 7); g.stroke(); g.lineWidth = 1.35; g.strokeStyle = '#2f7bff'; g.beginPath(); g.arc(x, 0, 3.9, 0, 7); g.stroke(); }
    else { g.lineCap = 'round'; for (const [w, f] of [[2.1, '#ffffff'], [1.5, '#ff4d4d']]) { g.lineWidth = w; g.strokeStyle = f; for (const k of [-1, 1]) { g.beginPath(); g.moveTo(x - 3.1, -3.1 * k); g.lineTo(x + 3.1, 3.1 * k); g.stroke(); } } }
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + .26; g.fillStyle = s < 0 ? '#5aa2ff' : '#ff8478'; g.beginPath(); g.arc(x + Math.cos(a) * 7.02, Math.sin(a) * 7.02, .2, 0, 7); g.fill(); }
  }
  g.fillStyle = '#ffd45e'; g.fillRect(-2.25, -D / 2, 4.5, D); g.fillStyle = '#ffe79c'; for (let i = -9; i < 9; i += 2) g.fillRect(-2.25, i, 4.5, 1);
  g.fillStyle = '#fff'; for (const s of [-1, 1]) for (const z of [-2, 0, 2]) { g.beginPath(); g.moveTo(s * 1.75, z); g.lineTo(s * .7, z - .55); g.lineTo(s * .7, z + .55); g.fill(); }
  return c;
}

export class Arena {
  constructor(scene) {
    this.scene = scene;
    const pts = [[0, 0], [HEX * .87, 0], [HEX * .955, -.05], [HEX * .985, -.16], [HEX * .985, -.62], [HEX * .93, -.66], [HEX * .93, -1.5], [HEX * .8, -3.4], [0, -3.5]].map(p => new T.Vector2(p[0], p[1])).reverse();
    let g = new T.LatheGeometry(pts, 6, Math.PI / 2).toNonIndexed(); g.computeVertexNormals(); g.deleteAttribute('uv');
    this.home = new T.InstancedBufferAttribute(new Float32Array(TILES.length * 2), 2); TILES.forEach((t, i) => this.home.setXY(i, t.x, t.z)); g.setAttribute('aHome', this.home);
    const tex = new T.CanvasTexture(paintFloor()); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8; this.tex = tex;
    const m = new T.MeshStandardMaterial({ roughness: .62, envMapIntensity: .5 });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, { floorMap: { value: tex }, night: U.night, ice: U.ice });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aHome; varying vec2 vF; varying vec3 vL; varying float vTop; varying vec2 vH;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvL = position; vH = aHome; vTop = step(.9, normal.y); vF = aHome + position.xz;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D floorMap; uniform float night, ice; varying vec2 vF; varying vec3 vL; varying float vTop; varying vec2 vH;')
        .replace('#include <color_fragment>', `#include <color_fragment>
          vec2 fuv = vec2(vF.x / ${W}. + .5, .5 - vF.y / ${D}.); vec3 pm = texture2D(floorMap, fuv).rgb;
          vec3 zone = abs(vH.x) < ${MID_X} ? vec3(1.,.60,.10) : vH.x < 0. ? vec3(.10,.36,.95) : vec3(1.,.13,.12);
          vec3 sd = vL.y > -.63 ? vec3(1.) : mix(zone * .75 + .08, zone * .32, clamp((-vL.y - .6) / 2.4, 0., 1.));
          vec3 iceC = mix(pm, vec3(.62,.90,1.), .55) + .12 * smoothstep(.93, 1., sin(vF.x * 1.7 + vF.y * 2.9 + 2. * sin(vF.y * .8)));
          vec3 tp = mix(pm, iceC, ice); diffuseColor.rgb *= vL.y > -.17 ? tp : sd;`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .08, ice * step(-.17, vL.y));')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * night * (vL.y > -.17 ? .62 : .18);');
    };
    this.mesh = inst(g, m, TILES.length, { cast: true, receive: true }); this.mesh.count = TILES.length;
    this.mesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(TILES.length * 3).fill(1), 3); scene.add(this.mesh);
    this.vis = TILES.map(() => ({ up: 1, was: false }));

    // 회전 막대
    const stripe = []; const n = 11; for (let i = 0; i < n; i++) stripe.push(paint(new T.CylinderGeometry(.27, .27, BAR_LEN * 2 / n, 14).rotateZ(Math.PI / 2), i % 2 ? '#ffffff' : '#ff4f6d', mat(-BAR_LEN + (i + .5) * BAR_LEN * 2 / n, .5, 0)));
    for (const s of [-1, 1]) stripe.push(paint(ball, '#ffd23f', mat(s * BAR_LEN, .5, 0, .42)));
    const post = merge([paint(new T.CylinderGeometry(.5, .72, 1.1, 20), '#ffd23f', mat(0, .5, 0)), paint(ball, '#ff4f6d', mat(0, 1.18, 0, .5))]); const bm = vinyl({}, .3);
    this.bars = [-1, 1].map(s => { const h = new T.Group(), a = new T.Mesh(merge(stripe), bm), b = new T.Mesh(post, bm); a.castShadow = b.castShadow = true; h.add(a, b); h.position.x = s * SIDE_X; h.visible = false; h.userData.a = a; h.userData.k = 0; scene.add(h); return h; });

    // 눈덩이 비
    this.drops = inst(merge([paint(ball, '#ffffff')]), vinyl({ roughness: .8 }, .2), 12); scene.add(this.drops);
    this.marks = inst(new T.CircleGeometry(1, 32).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#1d2b56', transparent: true, opacity: .34, depthWrite: false }), 12, { cast: false }); scene.add(this.marks);

    // 선물 상자
    const box = new T.RoundedBoxGeometry(.9, .8, .9, 3, .1); const rb = (sx, sy, sz, y = 0) => paint(new T.BoxGeometry(sx, sy, sz), '#ffd23f', mat(0, y, 0));
    this.gift = inst(merge([paint(box, '#ff4f8b'), rb(.94, .82, .2), rb(.2, .82, .94), paint(new T.TorusGeometry(.17, .06, 8, 16), '#ffd23f', mat(-.17, .5, 0, 1, 1, 1, 0, .5)), paint(new T.TorusGeometry(.17, .06, 8, 16), '#ffd23f', mat(.17, .5, 0, 1, 1, 1, 0, -.5))]), vinyl({}, .4), 8); scene.add(this.gift);

    // 잠겼을 때의 빛 벽
    const wm = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { time: U.time, k: this.wallK = { value: 0 } }, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: 'uniform float time, k; varying vec2 v; void main(){ float l = smoothstep(.42,.5,abs(fract(v.x*9.+v.y*2.-time*.6)-.5)); float a = (1.-v.y)*(.32+l*.4)*smoothstep(0.,.04,v.x)*smoothstep(1.,.96,v.x); gl_FragColor = vec4(1.,.95,.62, a*k); }' });
    this.walls = [-1, 1].map(s => { const w = new T.Mesh(new T.PlaneGeometry(13, 3.4).rotateY(Math.PI / 2).translate(s * (MID_X + .05), 1.6, 0), wm); w.visible = false; scene.add(w); return w; });

    // 섬 뒤에 떠 있는 커다란 O, X
    const om = new T.MeshStandardMaterial({ color: '#2f7bff', roughness: .22, envMapIntensity: 1.1, emissive: '#2f7bff', emissiveIntensity: .18 }), xm = om.clone(); xm.color.set('#ff4545'); xm.emissive.set('#ff4545');
    const O = new T.Mesh(new T.TorusGeometry(1.35, .5, 20, 48), om), X = new T.Group(); for (const k of [-1, 1]) { const c = new T.Mesh(new T.CapsuleGeometry(.5, 2.7, 8, 18), xm); c.rotation.z = k * Math.PI / 4; X.add(c); }
    this.signs = [O, X]; [O, X].forEach((o, i) => { o.traverse(c => c.castShadow = true); o.position.set((i ? 1 : -1) * SIDE_X, 3.4, -9.6); scene.add(o); });
    this.m = new T.Matrix4(); this.q = new T.Quaternion(); this.e = new T.Euler(); this.v = new T.Vector3(); this.s = new T.Vector3(); this.c = new T.Color();
  }

  update(dt, now, rd, gifts, fx, cb) {
    const { m, q, e, v, s, c } = this, t = U.time.value;
    U.ice.value = damp(U.ice.value, rd.gimmick === 'ice' && rd.phase !== 'reveal' ? 1 : 0, 4, dt);
    const holes = rd.gimmick === 'holes' && rd.phase === 'decide' ? holesOf(rd.seed) : null, won = rd.phase === 'reveal' ? (rd.answer ? 'O' : 'X') : null;
    TILES.forEach((tl, i) => {
      const V = this.vis[i], ft = fallTime(i, rd), ago = now - ft; let y = 0, rx = 0, rz = 0, k = 1, br = 1, bg = 1, bb = 1;
      if (ago > 0) {
        if (!V.was) { V.was = true; if (ago < 600) cb.crumble(tl, i); }
        V.up = 0; const a = ago / 1000; y = -a * a * 15; rx = a * (tl.h - .5) * 5; rz = a * (((tl.h * 7) % 1) - .5) * 5; k = clamp(1.4 - a * .5, 0, 1); if (y < SEA_Y - 5) k = 0;
        if (k && y < SEA_Y && V.was === true) { V.was = 2; if (tl.h > .45) fx.splash(tl.x, tl.z, .7); }
      } else {
        V.was = false; if (V.up < 1) { V.up = Math.min(1, V.up + dt * (1.5 + tl.h)); y = (backOut(V.up) - 1) * 6; }
        const near = -ago;                         // 곧 떨어질 바닥은 떨린다
        const warn = holes?.has(i) && now > rd.decideAt + HOLE_WARN || tl.zone === 'M' && (rd.phase === 'decide' && rd.lockAt - now < 3000) || rd.phase === 'reveal' && ft < Infinity && near < 700;
        if (warn) { y += Math.sin(now * .05 + tl.h * 40) * .05; rx = Math.sin(now * .043 + i) * .05; const f = .5 + .5 * Math.sin(now * .016); bg = bb = 1 - .5 * f; br = 1.05; }
        if (won === tl.zone) { const a = (now - rd.revealAt) / 1000 - tl.d * .07; if (a > 0) { y += Math.sin(Math.min(a * 7, Math.PI * 3)) * .22 * Math.exp(-a * 1.6); const f = .16 * Math.exp(-a * .5) * (1 + Math.sin(a * 9)); br += f; bg += f; bb += f * .4; } }
      }
      m.compose(v.set(tl.x, y, tl.z), q.setFromEuler(e.set(rx, 0, rz)), s.set(k, k, k)); this.mesh.setMatrixAt(i, m); this.mesh.setColorAt(i, c.setRGB(br, bg, bb));
    });
    this.mesh.instanceMatrix.needsUpdate = this.mesh.instanceColor.needsUpdate = true;

    this.bars.forEach((h, i) => { const on = rd.gimmick === 'bar' && rd.phase === 'decide'; h.userData.k = damp(h.userData.k, on ? 1 : 0, on ? 5 : 10, dt); h.visible = h.userData.k > .02; h.position.y = (h.userData.k - 1) * 2.2; if (on) h.userData.a.rotation.y = -barAngle(rd, now, i ? 1 : -1); });

    let n = 0; if (rd.gimmick === 'rain' && rd.phase === 'decide') {
      const base = now - rd.decideAt - 1500, i0 = Math.floor((base - RAIN_FALL - 250) / RAIN_GAP);
      for (let i = Math.max(0, i0); i <= base / RAIN_GAP && n < 12; i++) { const p = rainDrop(rd, i), left = (p.land - now) / 1000, k = clamp(1 - left / 1.5);
        if (left < 0) { if ((this.lastDrop ?? -1) < i && p.land > rd.decideAt) { this.lastDrop = i; if (left > -.4) cb.drop(p); } continue; }
        this.drops.setMatrixAt(n, mat(p.x, 1 + left * left * 9 + left * 2, p.z, .95, .95, .95, t * 3 + i)); this.marks.setMatrixAt(n, mat(p.x, .03, p.z, RAIN_R * (.35 + .65 * k), 1, RAIN_R * (.35 + .65 * k))); n++; }
    } else this.lastDrop = -1;
    this.drops.count = this.marks.count = n; this.drops.instanceMatrix.needsUpdate = this.marks.instanceMatrix.needsUpdate = true;

    gifts.forEach((g, i) => { g.k = Math.min(1, (g.k || 0) + dt * 2.2); if (i < 8) this.gift.setMatrixAt(i, mat(g.x, .75 + Math.sin(t * 3 + i) * .12 + (1 - backOut(g.k)) * 7, g.z, 1, 1, 1, 0, t * 1.4 + i)); }); this.gift.count = Math.min(8, gifts.length); this.gift.instanceMatrix.needsUpdate = true;

    const wall = rd.phase === 'lock' ? 1 : 0; this.wallK.value = damp(this.wallK.value, wall, 6, dt); this.walls.forEach(w => w.visible = this.wallK.value > .02);
    this.signs.forEach((o, i) => { const side = i ? 0 : 1, rev = rd.phase === 'reveal' && now > rd.revealAt, good = rev && rd.answer === side, bad = rev && !good, dec = rd.phase === 'decide' || rd.phase === 'lock';
      const S = good ? 1.75 : bad ? .01 : dec ? 1.12 : 1; o.scale.setScalar(damp(o.scale.x, S, 7, dt)); o.position.y = damp(o.position.y, good ? 5 + Math.sin(t * 6) * .4 : bad ? -2 : 3.4 + Math.sin(t * 1.6 + i * 2) * .25, 6, dt); o.rotation.y = good ? Math.sin(t * 4) * .6 : Math.sin(t * .9 + i) * .28; });
  }
}

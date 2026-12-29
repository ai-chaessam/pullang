// 거대한 뽑기 기계 안: 볼풀, 유리벽, 집게, 바깥의 오락실 불빛
import { T, U, paint, mat, mtx, merge, vinyl, inst, lean, damp, clamp, LATE, sky as back } from './kit.js';
import { SEA_Y, layoutOf } from '../core/layout.js';
import { LEN, laneX } from '../core/door.js';
import { segX } from '../core/roll.js';
const RED = '#ef4b3f', WHITE = '#fffaf0', YEL = '#ffc52e', BALLS = ['#ff5b4d', '#ffbf1f', '#12b58c', '#2f86ff', '#ffffff', '#ff9ac0'];
const W = 23, B = -19, H = 17, ON = new T.Color('#fff6c9'), DIM = new T.Color('#ffb01f');
export class Machine {
  constructor(scene) {
    this.scene = scene; scene.fog = new T.Fog('#bfeee4', 60, 150);
    this.sky = new T.Mesh(new T.SphereGeometry(140, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { t: U.time, dark: U.night, yard: U.yard },
      vertexShader: 'varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec3 p; uniform float t; uniform float dark, yard; float h(vec2 v){ return fract(sin(dot(v, vec2(41.3, 289.1))) * 43758.5); }
        void main(){ vec3 c = mix(vec3(.36,.78,.74), vec3(.86,.97,.90), smoothstep(-.35, .5, p.y)); vec2 uv = vec2(atan(p.x, -p.z) * 5.2, p.y * 6.5);
          for (int k = 0; k < 2; k++) { vec2 g = uv * (k == 0 ? 1. : 1.9) + float(k) * 7.; vec2 id = floor(g); vec2 f = fract(g) - .5; float r = h(id + float(k)); vec2 o = (vec2(h(id + 3.), h(id + 9.)) - .5) * .5; float d = length(f - o), R = .13 + r * .2; float a = smoothstep(R, R - .05, d) * (.16 + .13 * sin(t * (.6 + r) + r * 40.)) * step(.35, r); vec3 q = r > .8 ? vec3(1.,.86,.45) : r > .6 ? vec3(1.,.66,.55) : vec3(1.); c = mix(c, q, a); }
          c = mix(c, c * vec3(.10,.2,.34), dark); c = mix(c, mix(vec3(.055,.06,.25), vec3(.010,.014,.075), smoothstep(-.35, .5, p.y)) + c * vec3(.05,.05,.07), yard); c *= 1. - .7 * yard * smoothstep(.76, .96, dark); vec2 sg = vec2(atan(p.x, -p.z) * 26., p.y * 30.), si = floor(sg); float sh = h(si); c += dark * step(.93, sh) * smoothstep(.16, .02, length(fract(sg) - .5)) * (.5 + .5 * sin(t * 2. + sh * 900.)); gl_FragColor = vec4(c, 1.);
          #include <colorspace_fragment>
        }` })); back(this.sky); scene.add(this.sky);
    this.hemi = new T.HemisphereLight('#f5fffb', '#6fc9b8', 1.35); scene.add(this.hemi);
    const s = this.sun = new T.DirectionalLight('#fff3dc', 2.5); s.position.set(-13, 30, 17); s.target.position.set(0, 0, 0); s.castShadow = true; s.shadow.mapSize.set(2048, 2048); Object.assign(s.shadow.camera, { left: -21, right: 21, top: 20, bottom: -20, near: 5, far: 65 }); s.shadow.bias = -.0006; s.shadow.normalBias = .03; scene.add(s, s.target);
    // 뼈대
    const rb = (w, h, d, r = .5) => new T.RoundedBoxGeometry(w, h, d, 4, r), P = [], add = (g, c, ...m) => P.push(paint(g, c, mat(...m)));
    for (const x of [-W, W]) { add(rb(2.2, 40, 2.2, .9), RED, x, H - 18, B); add(rb(2.2, 40, 2.2, .9), RED, x, H - 18, 21); add(rb(1.7, 1.7, 40, .8), WHITE, x, H - .4, 1); add(rb(2.6, 3, 40, .9), RED, x, SEA_Y - .8, 1); }
    add(rb(W * 2 + 3, 4.6, 2.6, 1.1), RED, 0, H + .6, B); add(rb(W * 2 - 4, 2.7, .7, .3), WHITE, 0, H + .6, B + 1.3); add(rb(W * 2, 3, 2.4, .9), RED, 0, SEA_Y - .8, B); add(rb(W * 2, 3.2, 2.4, .9), RED, 0, SEA_Y - 1.4, 21);
    const fr = this.frame = new T.Mesh(merge(P), vinyl({ roughness: .28, envMapIntensity: .9 }, .4)); fr.receiveShadow = true; scene.add(fr);
    // 전구
    this.bulbs = inst(new T.SphereGeometry(.34, 14, 10), new T.MeshBasicMaterial(), 60, { cast: false }); this.bulbs.instanceColor = new T.InstancedBufferAttribute(new Float32Array(180), 3); this.bn = 0; const bp = (x, y, z) => this.bulbs.setMatrixAt(this.bn++, mtx(x, y, z)); for (let i = 0; i < 20; i++) { const x = -W + 3 + i * (W * 2 - 6) / 19; bp(x, H + 2.35, B + 1.25); bp(x, H - 1.15, B + 1.25); } for (let i = 0; i < 8; i++) for (const x of [-W, W]) bp(x, H - 3 - i * 2.2, B + 1.2); this.bulbs.count = this.bn; scene.add(this.bulbs); this.glass = [];
    // 유리: 뒤와 옆, 비스듬한 빛줄기만 보인다
    const glass = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 v; void main(){ float s = v.x * 1.6 + v.y * .7; float a = smoothstep(.42,.44,s) * smoothstep(.60,.58,s) + .6 * smoothstep(.66,.67,s) * smoothstep(.70,.69,s) + .7 * smoothstep(1.5,1.52,s) * smoothstep(1.64,1.62,s); gl_FragColor = vec4(1., 1., 1., .05 + a * .17); }' });
    const gb = new T.Mesh(new T.PlaneGeometry(W * 2, H - SEA_Y), glass); gb.position.set(0, (H + SEA_Y) / 2, B); scene.add(gb); this.glass.push(gb); for (const x of [-W, W]) { const g = new T.Mesh(new T.PlaneGeometry(40, H - SEA_Y), glass); g.rotation.y = Math.PI / 2; g.position.set(x, (H + SEA_Y) / 2, 1); scene.add(g); this.glass.push(g); }
    // 볼풀
    const bs = []; for (let z = B + 1 + 1.34 * Math.floor((20 - B) / 1.34 - 1e-9); z > B + .9; z -= 1.34) for (let x = -W + 1; x < W; x += 1.42) bs.push({ x: x + (Math.random() - .5) * .8, z: z + (Math.random() - .5) * .8, y: SEA_Y - .8 + Math.random() * .5, v: 0, o: 0 }); this.pit = bs; this.row = bs.length / 30; this.span = Math.ceil((21 - B - 1) / 1.34) * 1.34;
    // 카메라에 보이는 공만 추려 그린다: 가까운 공은 balls, 작게 보이는 먼 공은 면이 적은 far
    const bare = g => { g = g.toNonIndexed?.() ?? g; g.deleteAttribute('uv'); return g; }, bm = vinyl({ vertexColors: false, roughness: .25, envMapIntensity: .8 }, .35), c = new T.Color(); this.balls = inst(bare(new T.SphereGeometry(.88, 11, 8)), bm, bs.length * 2, { cast: false, receive: true }); this.far = inst(new T.IcosahedronGeometry(.9, 1), bm, bs.length * 2, { cast: false, receive: true }); this.far.geometry.deleteAttribute('uv'); this.balls.renderOrder = this.far.renderOrder = LATE.pit; scene.add(this.balls, this.far);
    // 색 두 벌: 앞은 볼풀, 뒤는 길 맵에서 멀리까지 이어지는 볼풀
    this.tint = new Float32Array(bs.length * 6); for (let i = 0; i < bs.length * 2; i++) c.set(BALLS[Math.random() * 6 | 0]).lerp(new T.Color('#0c7f79'), i < bs.length ? .42 + Math.random() * .12 : .45).toArray(this.tint, i * 3); for (const m of [this.balls, this.far]) m.instanceColor = lean(m, new T.InstancedBufferAttribute(new Float32Array(bs.length * 6), 3)); this.seen = new T.Matrix4(); this.fr = Array.from({ length: 5 }, () => [0, 0, 0, 0]); this.pv = new T.Matrix4();
    const base = this.base = new T.Mesh(new T.PlaneGeometry(W * 2, 42).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ color: '#0f8f7c' })); base.position.set(0, SEA_Y - 1.1, 1); base.renderOrder = LATE.land; scene.add(base);
    // 집게
    const steel = new T.MeshStandardMaterial({ color: '#e9eef2', metalness: .85, roughness: .22 }), claw = this.claw = new T.Group(), cable = this.cable = new T.Mesh(new T.CylinderGeometry(.13, .13, 1, 10).translate(0, .5, 0), steel), hub = new T.Mesh(paint(new T.CapsuleGeometry(1.05, .8, 8, 24), RED), vinyl({ roughness: .25 }, .5)); hub.castShadow = true;
    const cv = new T.CatmullRomCurve3([[0, -.6, 0], [1.6, -.7, 0], [2.35, -2.1, 0], [1.9, -3.6, 0], [.75, -4.5, 0]].map(p => new T.Vector3(...p))); this.arms = [0, 1, 2].map(i => { const h = new T.Group(), m = new T.Mesh(new T.TubeGeometry(cv, 26, .24, 10), steel), tip = new T.Mesh(new T.SphereGeometry(.42, 16, 12), hub.material); tip.geometry = paint(tip.geometry, YEL); tip.position.set(.75, -4.5, 0); m.castShadow = true; h.add(m, tip); h.rotation.y = i / 3 * 6.283 + .5; const g = new T.Group(); g.add(h); h.inner = [m, tip]; claw.add(h); return h; });
    claw.add(cable, hub); scene.add(claw); this.rail = new T.Mesh(paint(rb(W * 2, .8, .8, .3), WHITE), vinyl({}, .3)); scene.add(this.rail); claw.position.set(0, 13, -9); this.cx = 0; this.cy = 13; this.cz = -9; this.open = .25;
  }
  // 길 맵: 기계 틀을 감추고, 볼풀과 하늘과 해가 카메라를 따라간다
  follow(door, z) {
    const flip = door !== this.door; if (flip) { this.door = door; this.wide = door ? 1.55 : 1; for (const o of [this.frame, this.bulbs, this.rail, ...this.glass]) o.visible = !door; this.scene.fog.near = door ? 28 : 60; this.scene.fog.far = door ? 66 : 150; if (!door) z = 0; }
    if (!door) z = 0; const top = door ? z + 12 : 21, S = this.span; let moved = flip; for (const b of this.pit) { const o = b.z; while (b.z > top) b.z -= S; while (b.z <= top - S) b.z += S; if (b.z !== o || flip) { moved = true; b.o = b.v = 0; } } if (moved) this.dirty = true;
    this.sky.position.z = this.base.position.z = z; this.base.scale.set(door ? 5 : 1, 1, door ? 6 : 1); const q = door ? z - 9 : 0; this.sun.position.z = 17 + q; this.sun.target.position.z = q;
  }
  poke(x, z, k = 1) { for (const b of this.pit) { const d = Math.hypot(b.x * this.wide - x, b.z - z); if (d < 4.2) b.v += (d < 1.4 ? -9 : 7) * (1 - d / 4.4) * k; } }
  // 그리기 바로 앞에 부른다. 카메라가 움직였거나 공이 튀었을 때만 다시 추린다
  show(cam) {
    if (!this.balls.visible) return; cam.updateMatrixWorld(); const V = this.pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); if (!this.dirty && this.seen.equals(V)) return; this.seen.copy(V); this.dirty = false;
    // 화면의 왼쪽, 오른쪽, 아래, 위, 앞을 막는 다섯 면
    const P = this.fr, v = V.elements; for (let q = 0; q < 5; q++) { const s = q & 1 ? -1 : 1, o = q >> 1, L = P[q]; for (let i = 0; i < 4; i++) L[i] = v[i * 4 + 3] + s * v[i * 4 + o]; const l = Math.hypot(L[0], L[1], L[2]); for (let i = 0; i < 4; i++) L[i] /= l; }
    const k = this.wide ** .7, r = .9 * k, e = cam.matrixWorld.elements, lim = (1.76 * k * innerHeight / 2 / Math.tan(cam.fov * Math.PI / 360) / 42) ** 2, A = this.balls.instanceMatrix.array, B = this.far.instanceMatrix.array, Ac = this.balls.instanceColor.array, Bc = this.far.instanceColor.array, C = this.tint, n = this.pit.length; let a = 0, f = 0, at = 0; for (let i = 1; i < n; i++) if (this.pit[i].z > this.pit[at].z) at = i; at -= at % this.row;      // 가장 가까운 줄부터 담는다: 앞의 공에 가린 공은 색칠하지 않는다
   
    for (let two = 0; two < (this.door ? 2 : 1); two++) for (let c0 = 0; c0 < n; c0++) { const i = (c0 + at) % n, b = this.pit[i], x = b.x * this.wide, y = b.y + b.o * (two ? 0 : 1), z = b.z - two * this.span; let q = 0; while (q < 5 && P[q][0] * x + P[q][1] * y + P[q][2] * z + P[q][3] > -r) q++; if (q < 5) continue;
      const big = (x - e[12]) ** 2 + (y - e[13]) ** 2 + (z - e[14]) ** 2 < lim, M = big ? A : B, K = big ? Ac : Bc, j = big ? a++ : f++, m = j * 16, c = (two * n + i) * 3; M[m] = M[m + 5] = M[m + 10] = k; M[m + 12] = x; M[m + 13] = y; M[m + 14] = z; M[m + 15] = 1; K[j * 3] = C[c]; K[j * 3 + 1] = C[c + 1]; K[j * 3 + 2] = C[c + 2]; }
    for (const [m, n] of [[this.balls, a], [this.far, f]]) { m.count = n; if (n) m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; }
  }
  update(dt, t, now, rd) {
    const step = Math.floor(t * 3); if (step !== this.step && this.bulbs.visible) { this.step = step; for (let i = 0; i < this.bn; i++) this.bulbs.setColorAt(i, (step + i) % 3 === 0 ? ON : DIM); this.bulbs.instanceColor.needsUpdate = true; }
    for (const b of this.pit) { if (Math.abs(b.v) < .02 && Math.abs(b.o) < .004) continue; this.dirty = true; b.v += (-b.o * 60 - b.v * 4.5) * dt; b.o = clamp(b.o + b.v * dt, -.9, 1.6); }
    // 집게: 고르는 동안 어슬렁거리다가, 잠기면 멈칫, 정답 섬 위로 가서 활짝 연다
    let x = Math.sin(t * .5) * 11, y = 13.2, z = -10 + Math.sin(t * .33) * 2, o = .22 + Math.sin(t * 1.4) * .08, k = 1.8;
    if (rd.map === 'door') { x = Math.sin(t * .7) * 5; y = 11.5; z = -((rd.n || 1) * LEN) - 5; if (rd.phase === 'lock') { x = Math.sin(t * 3.2) * 6; o = .1; k = 5; } else if (rd.phase === 'reveal') { x = laneX(rd.answer, rd.n2); o = .75; k = 4; } } else if (rd.map === 'last') { x = Math.sin(t * .4) * 13; y = 13.6; z = -13.5; if (rd.phase === 'rest') { o = .7; y += Math.sin(t * 5) * .3; } } else if (rd.map === 'tail') { x = Math.sin(t * .22) * 6; y = 13 + Math.sin(t * .9) * .25; z = -15; o = -.12; } else if (rd.map === 'roll' && rd.phase === 'reveal') { x = segX(rd.answer, rd.n2 || 4); z = -7; y = 11.5 + Math.sin(t * 5) * .3; o = .75; k = 4; } else if (rd.phase === 'lock') { x = Math.sin(t * 3.2) * 8; z = -7; y = 12.4; o = .1; k = 5; } else if (rd.phase === 'reveal') { const q = layoutOf(rd).centers[rd.answer]; x = q.x; z = q.z - 3.5; y = 11 + Math.sin(t * 5) * .3; o = .75; k = 4; } else if (rd.phase === 'end') { x = 0; z = -6; y = 12; o = .6; }
    const px = this.cx; this.cx = damp(this.cx, x, k, dt); this.cy = damp(this.cy, y, k, dt); this.cz = damp(this.cz, z, k, dt); this.open = damp(this.open, o, 6, dt); const v = (this.cx - px) / Math.max(dt, .001);
    this.claw.position.set(this.cx, this.cy, this.cz); this.claw.rotation.z = damp(this.claw.rotation.z, -v * .02, 5, dt); this.cable.scale.y = Math.max(.1, H + 3 - this.cy); this.rail.position.set(0, H + .4, this.cz); for (const a of this.arms) for (const m of a.inner) m.rotation.z = this.open, m.position.set(m === a.inner[1] ? .75 * Math.cos(this.open) + 4.5 * Math.sin(this.open) : 0, m === a.inner[1] ? .75 * Math.sin(this.open) - 4.5 * Math.cos(this.open) : 0, 0);
    const yard = rd.map === 'tail', n = yard ? (rd.gimmick === 'dark' && rd.phase === 'run' ? .97 : .74) : rd.gimmick === 'night' && ['intro', 'think', 'decide', 'lock'].includes(rd.phase) ? 1 : 0; U.night.value = damp(U.night.value, n, 3, dt); U.yard.value = damp(U.yard.value, yard ? 1 : 0, 3, dt); this.hemi.intensity = 1.35 - U.night.value * 1.05; this.sun.intensity = 2.5 - U.night.value * 2.1; this.scene.environmentIntensity = 1 - U.night.value * .75; if (yard) { const d = 1 - .68 * Math.min(1, Math.max(0, (U.night.value - .76) / .2)); this.hemi.intensity *= d; this.sun.intensity *= d; this.scene.environmentIntensity *= d; } if (yard !== this.yard) { this.yard = yard; this.sun.color.set(yard ? '#a8c2ff' : '#fff3dc'); this.hemi.color.set(yard ? '#c3d4ff' : '#f5fffb'); this.hemi.groundColor.set(yard ? '#3c4fa8' : '#6fc9b8'); this.scene.fog.color.set(yard ? '#223a63' : '#bfeee4'); }
  }
}

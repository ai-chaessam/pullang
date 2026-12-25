// 옷장 무대: 내 말랑이가 단상 위에서 갈아입는다. 방과 같은 캔버스, 같은 그리기 도구(Stage)를 빌려 쓴다. 모형은 tools/blender/closet.py
import { T, U, toy, colored, mat, loadShapes, damp, clamp, mtx } from './kit.js';
import { Malangs, COLORS } from './malang.js';
import { Fx } from './fx.js';
import { loadWear } from './wear.js';
import { ITEMS } from '../core/wear.js';
const TURN = [.25, .1, 2.75, 1.35, .2];           // 자리마다 보기 좋은 쪽: 머리, 얼굴, 등, 발자취, 말랑이
export class Closet {
  constructor(stage) {
    const s = this.scene = new T.Scene(); this.stage = stage; s.background = new T.Color('#0f5a63'); s.fog = new T.Fog('#0f5a63', 9, 22); s.environment = stage.scene.environment; this.cam = new T.PerspectiveCamera(30, 1, .1, 60);
    s.add(new T.HemisphereLight('#fff6e2', '#1b7f80', 1.15)); const k = this.key = new T.DirectionalLight('#fff0d2', 2.5); k.position.set(-2.6, 6, 5.4); k.castShadow = stage.r.shadowMap.enabled; k.shadow.mapSize.set(1024, 1024); Object.assign(k.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 1, far: 16 }); k.shadow.bias = -.0012; k.shadow.normalBias = .03; s.add(k); const b = new T.DirectionalLight('#8fe9ff', 1.1); b.position.set(3.4, 3, -4); s.add(b);
    this.av = new Malangs(s, stage.shapes); this.fx = new Fx(s, null); this.fx.one = (f => (x, y, z, vx, vy, vz, sz, life, col, o) => f.call(this.fx, x, y, z, vx, vy, vz, sz * .55, life, col, o))(this.fx.one); this.a = null; this.t = 0; this.yaw = TURN[0]; this.spin = 0; this.slot = 0; this.set = null; loadWear(); this.hang = ITEMS.filter(i => !i.slot).sort(() => Math.random() - .5).slice(0, 3).map((i, k) => [{ wear: [i.id, 0, 0, 0], sp: 0 }, mat(...[[2.2, 2.02, -2.0], [1.58, 1.26, -1.84], [2.82, 1.26, -1.84]][k], .62, .62, .62, 0, -.35)]); this.felt = new T.Color('#ffd98a');
    // 빛줄기와 떠다니는 반짝이
    const cone = new T.Mesh(new T.CylinderGeometry(.55, 2.3, 7, 40, 1, true).translate(0, 3, 0), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: 'varying vec3 n, v; varying float h; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); n = normalMatrix * normal; v = -p.xyz; h = uv.y; gl_Position = projectionMatrix * p; }', fragmentShader: 'varying vec3 n, v; varying float h; void main(){ float f = pow(abs(dot(normalize(n), normalize(v))), 2.); gl_FragColor = vec4(1., .92, .68, f * .16 * smoothstep(0., .5, h)); }' })); cone.renderOrder = 6; s.add(cone);
    this.dust = Array.from({ length: 26 }, () => [Math.random() * 6 - 3, Math.random() * 4, Math.random() * 3 - 2, Math.random() * 6]); this.spark = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), new T.MeshBasicMaterial({ color: '#ffe9a0', transparent: true, opacity: .85 }), 26); this.spark.frustumCulled = false; s.add(this.spark);
  }
  async load() {
    if (this.set) return; const S = await loadShapes('models/closet.glb'), one = (n, o) => { const m = colored(S[n], this.mt ??= toy({ roughness: .55, side: T.DoubleSide }), 1, o); m.setMatrixAt(0, mtx()); m.count = 1; m.instanceMatrix.needsUpdate = true; this.scene.add(m); return m; };
    this.set = ['drape', 'swag', 'floor', 'stand', 'mirror', 'rack'].map(n => one(n, { cast: n === 'stand', receive: n === 'floor' || n === 'stand' }));
  }
  // 내 말랑이 바꾸기. pop 이면 반짝이며 짠!
  show(look, slot, pop) {
    const p = { id: 1, name: '', kind: look.kind, hue: look.hue, wear: look.wear, x: 0, y: .02, z: 0, r: this.yaw }; if (!this.a) { this.a = this.av.add(p, false); this.a.local = true; this.a.f = 0; } else Object.assign(this.a, { wear: look.wear, kind: look.kind, hue: look.hue, col: new T.Color(COLORS[look.hue]) });
    if (slot !== undefined && slot !== this.slot) { this.slot = slot; this.spin = 0; } if (pop) { this.a.vsq = 8; this.fx.ring(0, .06, 0, 1.6, .5, '#fff3b0'); if (pop > 1) { this.fx.confetti(0, 1.5, .3, 70, 5); this.a.hop = .55; } else this.fx.confetti(0, 1.3, .2, 14, 3); }
  }
  // dx 만큼 손가락으로 돌린다
  drag(dx) { this.spin += dx; this.idle = 0; }
  frame(dt) {
    const st = this.stage, w = innerWidth, h = innerHeight, tall = w / h < 1, a = this.a, c = this.cam; this.t += dt; U.time.value = this.t; this.idle = (this.idle || 0) + dt;
    // 화면에서 옷 고르는 판이 가리지 않는 곳 가운데에 세운다
    const box = this.view ?? { x: 0, y: 0, w: tall ? w : w * .5, h: tall ? h * .42 : h }; c.aspect = w / h; const fit = clamp(Math.min(box.h / 3.5, box.w / 3.6) / (h / 3.5), .12, 2); c.fov = 30; const d = 3.5 / 2 / Math.tan(Math.PI / 12) / fit; c.position.set(Math.sin(this.t * .22) * .22, 1.55, d); c.lookAt(0, .92, 0); c.setViewOffset(w, h, w / 2 - (box.x + box.w / 2), h / 2 - (box.y + box.h / 2), w, h);
    this.scene.fog.near = d + 1.5; this.scene.fog.far = d + 15;
    if (a) { const run = a.wear?.[3] && this.slot === 3; if (this.idle > 6) this.spin += dt * .35; this.yaw = damp(this.yaw, TURN[this.slot] + this.spin, 9, dt); a.r = this.yaw; a.mill = run ? 3.4 : 0; if (run) { a.walk += dt * 9; } a.hop = Math.max(0, (a.hop || 0) - dt); a.y = .02 + (a.hop ? Math.sin((.55 - a.hop) / .55 * Math.PI) * .7 : 0); a.f = a.hop ? 64 : 0; }
    for (const [a, M] of this.hang) this.av.wear.put(a, M, this.felt, 0, 0, dt);
    this.av.update(dt, Date.now(), { names: false }); this.fx.update(dt, 0, [], 0, 0); this.dust.forEach((q, i) => { q[1] += dt * .12; if (q[1] > 4) q[1] = -.3; const s = .016 + .012 * Math.sin(this.t * 2.4 + q[3]); this.spark.setMatrixAt(i, mtx(q[0] + Math.sin(this.t * .5 + q[3]) * .2, q[1], q[2], s, s * 1.6, s, 0, this.t + q[3])); }); this.spark.instanceMatrix.needsUpdate = true;
    st.r.render(this.scene, c);
  }
}

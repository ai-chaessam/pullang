// 말랑이가 입은 것 그리기: 모자, 얼굴, 등은 몸과 같은 자리에 겹쳐 그리고(models/wear.glb), 발자취는 지나간 자리에 뿌린다
import { T, U, inst, mat, loadShapes, clamp, mtx, lean } from './kit.js';
import { ITEM } from '../core/wear.js';
const MAX = 60, BITS = 260, MODE = { propel: 1, butterfly: 2, dragon: 2, windup: 3 }, RAIN = ['#ff4b3a', '#ff9d1f', '#ffe02e', '#4fd05a', '#2f9df5', '#8a5cf0'].map(c => new T.Color(c)), GOLD = ['#ffd21f', '#fff0a0', '#ffb01f'].map(c => new T.Color(c)), BLUE = ['#5cc8ff', '#9be4ff', '#3a9df5'].map(c => new T.Color(c));
const KIND = { 22: 'drop', 23: 'star', 24: 'jelly' };
// 움직이는 곳(uv.y 가 0)은 aJel.z 만큼 돌린다. aJel.w: 1 프로펠러, 2 날갯짓, 3 태엽.  나머지는 몸이 흔들리는 만큼 함께 흔들린다
const TURN = `vec3 trn(vec3 p, float o) { float a = aJel.z, m = aJel.w; if (uv.y > .5 || m < .5) return p; if (m > 1.5 && m < 2.5) { a *= sign(position.x); p.z += .60 * o; } if (m > 2.5) p.y -= .60 * o; float c = cos(a), s = sin(a);
  if (m > 2.5) { p.xy = mat2(c, s, -s, c) * p.xy; p.y += .60 * o; } else { p.xz = mat2(c, -s, s, c) * p.xz; if (m > 1.5) p.z -= .60 * o; } return p; }`;
function cloth() {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .6, envMapIntensity: .6, side: T.DoubleSide });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aJel; varying float vG;\n' + TURN).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = trn(objectNormal, 0.);')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = trn(transformed, 1.); vG = uv.x; float hh = max(0., transformed.y); transformed.xz += aJel.xy * hh * hh * .5; transformed.y -= dot(aJel.xy, aJel.xy) * hh * .14;')
      .replace('#include <color_vertex>', 'vColor.rgb = mix(color.rgb * instanceColor.rgb, color.rgb, clamp(uv.x, 0., 1.));');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vG;').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nfloat gls = smoothstep(2.3, 2.7, vG); roughnessFactor = mix(.62, .22, gls);')
      .replace('#include <opaque_fragment>', `float fr = pow(1. - clamp(abs(dot(normalize(vViewPosition), normal)), 0., 1.), 2.6); outgoingLight = outgoingLight * .82 + diffuseColor.rgb * .16; outgoingLight += (diffuseColor.rgb * .5 + .2) * fr * .4; outgoingLight += gls * smoothstep(.94, .985, dot(normalize(normal), normalize(vec3(-.4, .72, .6)))) * .5; if (vG > 1.5 && vG < 2.5) outgoingLight = diffuseColor.rgb * 1.1;
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'wear'; return m;
}
let shapes = null, asked = null;
export const loadWear = () => asked ??= loadShapes('models/wear.glb').then(s => shapes = s).catch(e => { console.error('wear', e); setTimeout(() => { asked = null; }, 8000); });
export class Wear {
  constructor(scene) { this.scene = scene; this.L = {}; this.top = {}; this.bits = {}; }
  layer(key) {
    if (this.L[key]) return this.L[key]; const s = shapes[key]; if (!s) return null; this.mt ??= cloth(); const g = s.clone(), jel = new T.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); jel.setUsage(T.DynamicDrawUsage); g.setAttribute('aJel', jel);
    const m = inst(g, this.mt, MAX, { cast: true }); m.instanceColor = lean(m, new T.InstancedBufferAttribute(new Float32Array(MAX * 3).fill(1), 3)); lean(m, jel); this.scene.add(m); g.computeBoundingBox(); this.top[key] = g.boundingBox.max.y; return this.L[key] = { m, jel, n: 0 };
  }
  // off: 이 맵에서 잠깐 벗는 자리(1 머리, 2 얼굴, 4 등, 8 발자취).  돌려주는 값은 이름표를 올릴 높이
  put(a, M, c, jx, jz, dt, off = 0, air = false) {
    if (!shapes) { loadWear(); return 0; } let up = 0;
    for (let s = 0; s < 3; s++) { const id = a.wear[s]; if (!id || off >> s & 1) continue; const key = ITEM[id].key, l = this.layer(key); if (!l || l.n >= MAX) continue; const mode = MODE[key] || 0; let g = 0;
      if (mode === 1 || mode === 3) g = a.spinW = ((a.spinW || 0) + dt * (mode === 1 ? 3 + a.sp * 2.2 + (air ? 16 : 0) : 1.6 + a.sp * .9)) % 6.2832; if (mode === 2) { a.flap = (a.flap || 0) + dt * (air ? 26 : 3 + a.sp * 1.5); g = (key === 'dragon' ? .18 : .30) + Math.sin(a.flap) * (air ? .62 : .26); }
      l.m.setMatrixAt(l.n, M); l.m.setColorAt(l.n, c); l.jel.setXYZW(l.n++, jx, jz, g, mode); if (!s) up = Math.max(0, this.top[key] - 1.26); }
    return up;
  }
  // 지나간 만큼 뿌린다. drift 는 제자리에서 뛰는 척할 때 뒤로 흘려보내는 빠르기
  trail(a, x, y, z, dx, dz, dt, drift = 0) {
    const k = KIND[a.wear[3]]; if (!k || !shapes) return; const d = drift ? drift * dt : Math.hypot(dx, dz); if (d > 6) return; a.trod = (a.trod || 0) + d; const gap = k === 'jelly' ? .34 : k === 'star' ? .5 : .55; if (a.trod < gap) return; a.trod = Math.min(a.trod - gap, gap);
    const o = this.bits[k] ??= this.pool(k), p = o.l[o.i = (o.i + 1) % BITS], r = () => Math.random() - .5, b = a.big || 1, sn = Math.sin(a.r), cs = Math.cos(a.r); a.hueN = ((a.hueN || 0) + 1) % 6;
    Object.assign(p, { x: x - sn * .5 * b + r() * (k === 'jelly' ? .08 : .7) * b, y: y + (k === 'jelly' ? .02 : .25 + Math.random() * .5 * b), z: z - cs * .5 * b + r() * (k === 'jelly' ? .08 : .7) * b, vx: -sn * drift + r() * (k === 'jelly' ? 0 : 1), vz: -cs * drift + r() * (k === 'jelly' ? 0 : 1), vy: k === 'drop' ? 2 + Math.random() * 1.6 : k === 'star' ? .8 : 0, g: k === 'drop' ? 9 : k === 'star' ? .4 : 0, y0: y, t: 0, d: k === 'jelly' ? 1.25 : k === 'star' ? 1.1 : .75, s: (k === 'jelly' ? .23 : k === 'star' ? .15 + Math.random() * .1 : .10 + Math.random() * .08) * Math.min(b, 2.2), q: Math.random() * 6, c: k === 'jelly' ? RAIN[a.hueN] : k === 'star' ? GOLD[a.hueN % 3] : BLUE[a.hueN % 3] });
  }
  pool(k) {
    const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .2, envMapIntensity: .8, ...(k === 'star' ? { emissive: '#ffb01f', emissiveIntensity: .55 } : k === 'jelly' ? { transparent: true, opacity: .82 } : { transparent: true, opacity: .8 }) }), g = shapes['bit_' + k].clone(); g.deleteAttribute('uv');
    const i = inst(g, m, BITS, { cast: false }); i.instanceColor = lean(i, new T.InstancedBufferAttribute(new Float32Array(BITS * 3).fill(1), 3)); this.scene.add(i); return { m: i, i: 0, l: Array.from({ length: BITS }, () => ({ t: 9, d: 1 })) };
  }
  end(dt) {
    if (shapes && !this.all) { this.all = true; for (const k of Object.values(KIND)) if (k) this.bits[k] ??= this.pool(k); this.fresh = Object.values(this.bits).map(o => o.m); }      // 발자취는 모두 미리 만들어 둔다 (노는 도중에 걸리지 않게)
    for (const k in this.L) { const l = this.L[k], m = l.m; m.count = l.n; m.visible = l.n > 0; l.n = 0; if (m.visible) m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = l.jel.needsUpdate = true; }
    for (const k in this.bits) { const o = this.bits[k]; let n = 0; for (const p of o.l) { if ((p.t += dt) >= p.d) continue; const u = p.t / p.d; p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (k === 'drop' && p.y < p.y0) { p.y = p.y0; p.vy = 0; p.vx = p.vz = 0; }
      const s = p.s * clamp(p.t * 14) * clamp((1 - u) * (k === 'jelly' ? 1.7 : 2.4)); if (k === 'jelly') { const j = 1 + .3 * Math.sin(p.t * 17) * Math.exp(-p.t * 4); o.m.setMatrixAt(n, mtx(p.x, p.y, p.z, s / Math.sqrt(j), s * j, s / Math.sqrt(j), 0, p.q)); } else if (k === 'star') o.m.setMatrixAt(n, mtx(p.x, p.y, p.z, s, s, s, 0, p.q + p.t * 5, p.q)); else o.m.setMatrixAt(n, mtx(p.x, p.y, p.z, s, p.vy ? s : s * .4, s)); o.m.setColorAt(n++, p.c); }
      o.m.count = n; o.m.visible = n > 0; if (n) o.m.instanceMatrix.needsUpdate = o.m.instanceColor.needsUpdate = true; }
  }
}
